/* Algorithm · WFC Terrain 2D — grass / dirt / stone collapse, top-down */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function render(ctx, W, H, p, seed) {
    var N = Math.round(p.size);
    var grid = window.ALGO.wfc.solveTerrain(N, seed + 31, p.stone);
    var S = Math.floor(Math.min((W - 22) / N, (H - 22) / N));
    var ox = Math.round((W - N * S) / 2);
    var oy = Math.round((H - N * S) / 2);

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c1118');
    bg.addColorStop(1, '#080b10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (!grid) {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '12px monospace';
      ctx.fillText('collapse failed — reroll the seed', 12, 20);
      return;
    }

    var faces = {
      grass: U.face('grass-block', 'top'),
      dirt: U.face('dirt', 'top'),
      stone: U.face('stone', 'top')
    };
    var rnd = U.rng(seed + 909);

    for (var gz = 0; gz < N; gz++) {
      for (var gx = 0; gx < N; gx++) {
        var kind = grid[gz][gx];
        var px = ox + gx * S, py = oy + gz * S;
        ctx.drawImage(faces[kind] || faces.grass, px, py, S, S);
        ctx.fillStyle = kind === 'stone' ? 'rgba(0,0,0,' + (0.04 + rnd() * 0.08).toFixed(2) + ')'
          : 'rgba(255,255,255,' + (rnd() * 0.05).toFixed(2) + ')';
        ctx.fillRect(px, py, S, S);
        if (kind === 'stone' && S > 6) {
          ctx.strokeStyle = 'rgba(20,24,30,0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
        }
      }
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox - 0.5, oy - 0.5, N * S + 1, N * S + 1);
  }

  window.ALGO.register({
    id: 'wfc-2d',
    file: 'js/algos/wfc2d.js',
    name: 'WFC Terrain 2D',
    badge: 'WFC',
    kind: 'generation',
    tags: ['wfc', 'terrain', 'top-down'],
    description: 'Top-down terrain collapse with only three modules: grass, dirt and stone. Three weighted modules collapse into organic grass, dirt and stone patches.',
    params: [
      { key: 'size', label: 'Grid', min: 12, max: 32, step: 1, value: 20 },
      { key: 'stone', label: 'Stone amount', min: 0, max: 1, step: 0.02, value: 0.45 }
    ],
    render: render
  });
})();
