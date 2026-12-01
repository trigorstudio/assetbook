/* Algorithm · 3D Perlin — floating voxel mass carved by 3D fBm */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function generate(p, seed) {
    var N = 14, Y = 9;
    var n = U.noise3(seed + 29);
    var solid = {};
    var cells = [];
    var id = function (x, y, z) { return x + ',' + y + ',' + z; };

    for (var gy = 0; gy < Y; gy++) {
      for (var gz = 0; gz < N; gz++) {
        for (var gx = 0; gx < N; gx++) {
          var dx = (gx - (N - 1) / 2) / (N / 2);
          var dz = (gz - (N - 1) / 2) / (N / 2);
          var radial = 1 - Math.sqrt(dx * dx + dz * dz) * 0.85;
          var mid = 1 - Math.abs(gy - Y * 0.45) / (Y * 0.8);
          var v = U.fbm3(n, gx * p.scale / N, gy * p.scale / N * 1.3, gz * p.scale / N, p.octaves);
          var d = v * 1.1 + radial * 0.5 + mid * 0.5 - 0.55;
          if (d > p.threshold) { solid[id(gx, gy, gz)] = 1; cells.push({ gx: gx, gy: gy, gz: gz }); }
        }
      }
    }

    var visible = [];
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      var open = 0;
      if (!solid[id(c.gx + 1, c.gy, c.gz)]) open++;
      if (!solid[id(c.gx - 1, c.gy, c.gz)]) open++;
      if (!solid[id(c.gx, c.gy + 1, c.gz)]) open++;
      if (!solid[id(c.gx, c.gy - 1, c.gz)]) open++;
      if (!solid[id(c.gx, c.gy, c.gz + 1)]) open++;
      if (!solid[id(c.gx, c.gy, c.gz - 1)]) open++;
      if (open) { c.top = !solid[id(c.gx, c.gy + 1, c.gz)]; visible.push(c); }
    }
    return { cells: visible, N: N, Y: Y };
  }

  function render(ctx, W, H, p, seed, view) {
    var model = generate(p, seed);
    var yaw = view ? view.yaw : 0.7;
    var pitch = view ? view.pitch : 0.5;
    var zoom = view ? view.zoom : 1;
    var S = (W / 22) * zoom;
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var stone = U.mat('stone', 'stone');
    var grass = U.mat('grass-block', 'dirt');
    var snow = U.mat('snow', 'stone');

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b1119');
    bg.addColorStop(0.7, '#0a0e15');
    bg.addColorStop(1, '#070a0f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var pts = [];
    var mid = (model.N - 1) / 2;
    for (var i = 0; i < model.cells.length; i++) {
      var c = model.cells[i];
      var wx = c.gx - mid, wy = c.gy, wz = c.gz - mid;
      var x1 = wx * cy - wz * sy;
      var z1 = wx * sy + wz * cy;
      pts.push({
        cell: c,
        x: x1 * S,
        y: (z1 * sp - wy * cp) * S,
        depth: z1 * cp + wy * sp
      });
    }

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var k = 0; k < pts.length; k++) {
      if (pts[k].x < minX) minX = pts[k].x;
      if (pts[k].x > maxX) maxX = pts[k].x;
      if (pts[k].y < minY) minY = pts[k].y;
      if (pts[k].y > maxY) maxY = pts[k].y;
    }
    var ox = W / 2 - (minX + maxX) / 2;
    var oy = H / 2 - (minY + maxY) / 2 + S * 0.2;

    pts.sort(function (a, b) { return a.depth - b.depth; });

    for (var n = 0; n < pts.length; n++) {
      var pt = pts[n];
      var cc = pt.cell;
      var m = cc.top ? (cc.gy > model.Y * 0.86 ? snow : grass) : stone;
      U.isoCube(ctx, ox + pt.x, oy + pt.y, S, m.top, m.left, m.right);
    }
  }

  window.ALGO.register({
    id: 'perlin-3d',
    file: 'js/algos/perlin3d.js',
    name: 'Perlin 3D',
    badge: 'NOISE',
    kind: 'noise',
    tags: ['perlin', 'volume', 'caves'],
    description: '3D fBm sampled on a 14×14×9 volume, biased into a floating island. Only exposed cubes are drawn, grass on top and stone inside. Drag to orbit around it.',
    orbit: true,
    params: [
      { key: 'scale', label: 'Scale', min: 1.2, max: 5, step: 0.2, value: 2.8 },
      { key: 'octaves', label: 'Octaves', min: 1, max: 5, step: 1, value: 3 },
      { key: 'threshold', label: 'Density', min: -0.25, max: 0.4, step: 0.01, value: 0.06 }
    ],
    render: render
  });
})();
