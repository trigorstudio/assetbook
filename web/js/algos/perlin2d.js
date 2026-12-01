/* Algorithm · 2D Perlin — fBm heightmap island rendered with voxel block textures */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function generate(p, seed) {
    var N = 26;
    var n = U.noise2(seed + 11);
    var cells = [];
    var sea = p.sea;
    for (var gz = 0; gz < N; gz++) {
      for (var gx = 0; gx < N; gx++) {
        var dx = (gx - (N - 1) / 2) / (N / 2);
        var dz = (gz - (N - 1) / 2) / (N / 2);
        var d = Math.sqrt(dx * dx + dz * dz);
        var raw = U.fbm2(n, gx * p.scale / N, gz * p.scale / N, p.octaves);
        var h = (raw * 0.5 + 0.5) * 1.15 + 0.5 - d * 0.95;
        h = Math.max(0, Math.min(1, h));
        var kind, top;
        if (h < sea) { kind = 'water'; top = 1; }
        else if (h < sea + 0.07) { kind = 'sand'; top = 1; }
        else if (h < 0.78) { kind = 'grass'; top = 1 + Math.round((h - sea) * 8); }
        else if (h < 0.9) { kind = 'rock'; top = 1 + Math.round((h - sea) * 8); }
        else { kind = 'snow'; top = 1 + Math.round((h - sea) * 8); }
        cells.push({ gx: gx, gz: gz, h: top, kind: kind });
      }
    }
    return { cells: cells, N: N };
  }

  function render(ctx, W, H, p, seed) {
    var model = generate(p, seed);
    var S = W / 30;
    var ox = W / 2 + S / 2;
    var oy = H * 0.2;
    var mats = {
      water: U.mat('water', 'water'),
      sand: U.mat('sand', 'sand'),
      grass: U.mat('grass-block', 'dirt'),
      rock: U.mat('stone', 'stone'),
      snow: U.mat('snow', 'stone')
    };

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0d1520');
    bg.addColorStop(1, '#090c12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    model.cells.sort(function (a, b) { return (a.gx + a.gz) - (b.gx + b.gz) || a.gx - b.gx; });
    for (var i = 0; i < model.cells.length; i++) {
      var c = model.cells[i];
      var m = mats[c.kind];
      var sx = ox + (c.gx - c.gz) * S / 2;
      var sy = oy + (c.gx + c.gz) * S / 4;
      U.isoColumn(ctx, sx, sy, S, c.h, m.top, m.left, m.right);
    }
  }

  window.ALGO.register({
    id: 'perlin-2d',
    file: 'js/algos/perlin2d.js',
    name: 'Perlin 2D',
    badge: 'NOISE',
    kind: 'noise',
    tags: ['perlin', 'heightmap', 'terrain'],
    description: 'Fractal Brownian motion on a 26×26 grid with an island falloff. Every column is drawn with the voxel block textures — grass, sand, stone, snow and water.',
    params: [
      { key: 'scale', label: 'Scale', min: 1.5, max: 9, step: 0.5, value: 4 },
      { key: 'octaves', label: 'Octaves', min: 1, max: 5, step: 1, value: 3 },
      { key: 'sea', label: 'Sea level', min: 0.15, max: 0.55, step: 0.01, value: 0.32 }
    ],
    render: render
  });
})();
