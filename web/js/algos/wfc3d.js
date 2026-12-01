/* Algorithm · WFC Terrain 3D — grass / dirt / stone collapse, isometric blocks */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function render(ctx, W, H, p, seed) {
    var N = Math.round(p.size);
    var grid = window.ALGO.wfc.solveTerrain(N, seed + 53, p.stone);
    var S = W / (N + 7);
    var ox = W / 2;
    var oy = H * 0.2;

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#101827');
    bg.addColorStop(0.7, '#0a0e15');
    bg.addColorStop(1, '#070a0f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (!grid) {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '12px monospace';
      ctx.fillText('collapse failed — reroll the seed', 12, 20);
      return;
    }

    var mats = {
      grass: U.mat('grass-block', 'dirt'),
      dirt: U.mat('dirt', 'dirt'),
      stone: U.mat('stone', 'stone')
    };
    var rnd = U.rng(seed + 77);

    var cells = [];
    for (var gz = 0; gz < N; gz++) {
      for (var gx = 0; gx < N; gx++) {
        var kind = grid[gz][gx];
        var height = kind === 'stone' ? 2 : 1;
        cells.push({ gx: gx, gz: gz, kind: kind, h: height });
      }
    }
    cells.sort(function (a, b) { return (a.gx + a.gz) - (b.gx + b.gz) || a.gx - b.gx; });

    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      var m = mats[c.kind];
      var sx = ox + (c.gx - c.gz) * S / 2;
      var sy = oy + (c.gx + c.gz) * S / 4;
      U.isoColumn(ctx, sx, sy, S, c.h, m.top, m.left, m.right);
    }
  }

  window.ALGO.register({
    id: 'wfc-3d',
    file: 'js/algos/wfc3d.js',
    name: 'WFC Terrain 3D',
    badge: 'WFC',
    kind: 'generation',
    tags: ['wfc', 'terrain', 'isometric'],
    description: 'The same grass / dirt / stone collapse, extruded into voxel columns. Stone forms two-block cliffs while grass and dirt stay low.',
    params: [
      { key: 'size', label: 'Grid', min: 10, max: 26, step: 1, value: 16 },
      { key: 'stone', label: 'Stone amount', min: 0, max: 1, step: 0.02, value: 0.45 }
    ],
    render: render
  });
})();
