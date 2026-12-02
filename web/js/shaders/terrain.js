/* Shader · Terrain — heightmap lighting with biome palette */
(function () {
  'use strict';
  var U = window.SHADER.util;

  function render(ctx, W, H, p, seed, time) {
    var bw = 300, bh = 168;
    var buf = U.buffer(bw, bh);
    var img = buf.g.createImageData(bw, bh);
    var d = img.data;
    var n = U.noise2(seed + 11);
    var t = time * p.speed * 0.02;

    var water = U.hex('#2f5f78'), sand = U.hex('#c9b179'), grass = U.hex('#4f7d3a');
    var rock = U.hex('#777b80'), snow = U.hex('#eef3f6');

    function height(x, y) {
      return U.fbm(n, x / bw * p.scale + t, y / bh * p.scale * 1.15, 4) * 0.5 + 0.5;
    }

    var steps = 1.4;
    var L = [-0.62, -0.68, 0.42];
    var ll = Math.sqrt(L[0] * L[0] + L[1] * L[1] + L[2] * L[2]);
    L = [L[0] / ll, L[1] / ll, L[2] / ll];

    for (var y = 0; y < bh; y++) {
      for (var x = 0; x < bw; x++) {
        var h = height(x, y);
        var hx = height(x + 1, y) - h;
        var hy = height(x, y + 1) - h;
        var nx = -hx * 220 * p.relief;
        var ny = -hy * 220 * p.relief;
        var nz = 1;
        var nlen = Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx /= nlen; ny /= nlen; nz /= nlen;
        var diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
        var light = 0.52 + diff * 0.65;

        var col;
        var sea = 0.40;
        var snowLine = 0.62 + (1 - p.snow) * 0.28;
        if (h < sea) col = water;
        else if (h < sea + 0.05) col = sand;
        else if (h < 0.52) col = grass;
        else if (h < snowLine) col = rock;
        else col = snow;

        // banded transitions for a cleaner stylised look
        var shade = U.clamp(light, 0.35, 1.25);
        var i = (y * bw + x) * 4;
        d[i] = U.clamp(col[0] * shade, 0, 255);
        d[i + 1] = U.clamp(col[1] * shade, 0, 255);
        d[i + 2] = U.clamp(col[2] * shade, 0, 255);
        d[i + 3] = 255;
      }
    }
    buf.g.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(buf.c, 0, 0, bw, bh, 0, 0, W, H);
  }

  window.SHADER.register({
    id: 'terrain',
    file: 'js/shaders/terrain.js',
    name: 'Terrain',
    badge: 'HEIGHT',
    kind: 'surface',
    tags: ['terrain', 'lighting', 'biomes'],
    description: 'Heightmap shading: fBm elevation with per-pixel normals, a directional light and a biome palette (water, sand, grass, rock, snow).',
    params: [
      { key: 'scale', label: 'Scale', min: 1, max: 8, step: 0.2, value: 3 },
      { key: 'relief', label: 'Relief', min: 0.2, max: 2.2, step: 0.05, value: 1 },
      { key: 'snow', label: 'Snow line', min: 0, max: 1, step: 0.02, value: 0.55 },
      { key: 'speed', label: 'Morph', min: 0, max: 2, step: 0.05, value: 0.4 }
    ],
    render: render
  });
})();
