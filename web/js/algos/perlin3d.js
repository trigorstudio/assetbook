/* Algorithm · Perlin 3D — true perspective voxel volume (GLB-style rasterizer) */
(function () {
  'use strict';
  var U = window.ALGO.util;
  var texCache = {};
  var modelCache = { key: '', model: null };

  function tex(id, side) {
    var key = id + '|' + side;
    if (texCache[key]) return texCache[key];
    var canvas = U.face(id, side);
    var c = document.createElement('canvas');
    c.width = canvas.width; c.height = canvas.height;
    var g = c.getContext('2d');
    g.drawImage(canvas, 0, 0);
    var data = g.getImageData(0, 0, c.width, c.height).data;
    var t = { data: data, w: c.width, h: c.height };
    texCache[key] = t;
    return t;
  }

  function generate(p, seed) {
    var N = 14, Y = 9;
    var n = U.noise3(seed + 29);
    var solid = {};
    var key = function (x, y, z) { return x + ',' + y + ',' + z; };
    var cells = [];

    for (var gy = 0; gy < Y; gy++) {
      for (var gz = 0; gz < N; gz++) {
        for (var gx = 0; gx < N; gx++) {
          var dx = (gx - (N - 1) / 2) / (N / 2);
          var dz = (gz - (N - 1) / 2) / (N / 2);
          var radial = 1 - Math.sqrt(dx * dx + dz * dz) * 0.85;
          var mid = 1 - Math.abs(gy - Y * 0.45) / (Y * 0.8);
          var v = U.fbm3(n, gx * p.scale / N, gy * p.scale / N * 1.3, gz * p.scale / N, p.octaves);
          var d = v * 1.1 + radial * 0.5 + mid * 0.5 - 0.55;
          if (d > p.threshold) { solid[key(gx, gy, gz)] = 1; cells.push([gx, gy, gz]); }
        }
      }
    }
    return { N: N, Y: Y, solid: solid, cells: cells };
  }

  function buildModel(p, seed) {
    var cacheKey = seed + '|' + p.scale + '|' + p.octaves + '|' + p.threshold;
    if (modelCache.key === cacheKey) return modelCache.model;

    var data = generate(p, seed);
    var solid = data.solid;
    var is = function (x, y, z) { return solid[x + ',' + y + ',' + z] ? 1 : 0; };

    var topGrass = tex('grass-block', 'top'), sideGrass = tex('grass-block', 'right');
    var topDirt = tex('dirt', 'top'), sideDirt = tex('dirt', 'right');
    var topStone = tex('stone', 'top'), sideStone = tex('stone', 'right');

    var tris = [];
    var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];

    function quad(v0, v1, v2, v3, t) {
      var uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      tris.push({ p: [v0, v1, v2], uv: [uv[0], uv[1], uv[2]], tex: t, tint: [255, 255, 255] });
      tris.push({ p: [v0, v2, v3], uv: [uv[0], uv[2], uv[3]], tex: t, tint: [255, 255, 255] });
      [v0, v1, v2, v3].forEach(function (v) {
        for (var a = 0; a < 3; a++) {
          if (v[a] < min[a]) min[a] = v[a];
          if (v[a] > max[a]) max[a] = v[a];
        }
      });
    }

    var S = 0.94;

    for (var i = 0; i < data.cells.length; i++) {
      var c = data.cells[i];
      var x = c[0], y = c[1], z = c[2];
      var above = is(x, y + 1, z);
      var top = above ? topStone : topGrass;
      var side = sideGrass;
      var x0 = x, x1 = x + S, y0 = y, y1 = y + S, z0 = z, z1 = z + S;

      if (!is(x, y + 1, z)) quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], top);
      if (!is(x, y - 1, z)) quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], sideDirt);
      if (!is(x + 1, y, z)) quad([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0], side);
      if (!is(x - 1, y, z)) quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], side);
      if (!is(x, y, z + 1)) quad([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], side);
      if (!is(x, y, z - 1)) quad([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0], side);
    }

    var center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    var radius = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2;
    var model = { tris: tris, center: center, radius: radius };
    modelCache = { key: cacheKey, model: model };
    return model;
  }

  function render(ctx, W, H, p, seed, view) {
    var model = buildModel(p, seed);
    ctx.fillStyle = '#080b10';
    ctx.fillRect(0, 0, W, H);
    if (!window.GLB || !window.GLB.render) return;

    var yaw = view ? view.yaw : 0.7;
    var pitch = view ? view.pitch : 0.5;
    var zoom = view ? view.zoom : 1;
    window.GLB.render(ctx.canvas, model, {
      yaw: yaw,
      pitch: pitch,
      dist: model.radius * 4.3 / zoom
    });
  }

  window.ALGO.register({
    id: 'perlin-3d',
    name: 'Perlin 3D',
    badge: 'NOISE',
    kind: 'noise',
    tags: ['perlin', 'volume', 'voxels'],
    description: '3D fBm sampled on a 14×14×9 volume, built as a real voxel mesh and rendered in perspective with a z-buffer — every exposed face is textured, so you can orbit around actual 3D blocks.',
    orbit: true,
    params: [
      { key: 'scale', label: 'Scale', min: 1.2, max: 5, step: 0.2, value: 2.8 },
      { key: 'octaves', label: 'Octaves', min: 1, max: 5, step: 1, value: 3 },
      { key: 'threshold', label: 'Density', min: -0.25, max: 0.4, step: 0.01, value: 0.06 }
    ],
    render: render
  });
})();
