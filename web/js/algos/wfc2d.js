/* Algorithm · WFC 2D — top-down city map from the same road modules */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function render(ctx, W, H, p, seed) {
    var N = Math.round(p.size);
    var grid = window.ALGO.wfc.solve(N, seed + 31, p.density);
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

    var rnd = U.rng(seed + 808);
    var roofs = [U.face('bricks', 'top'), U.face('terracotta', 'top'), U.face('stone', 'top'), U.face('marble', 'top')];
    var grass = U.face('grass-block', 'top');
    var plaza = U.face('stone', 'top');
    var yard = U.face('dirt', 'top');
    var roofTint = ['rgba(180,70,55,0.5)', 'rgba(120,130,145,0.45)', 'rgba(140,100,70,0.45)', 'rgba(95,125,120,0.45)'];

    for (var gz = 0; gz < N; gz++) {
      for (var gx = 0; gx < N; gx++) {
        var px = ox + gx * S, py = oy + gz * S;
        var mask = grid[gz][gx];

        if (mask > 0) {
          ctx.fillStyle = '#2b2e33';
          ctx.fillRect(px, py, S, S);
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.fillRect(px, py, S, 1);
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(px, py + S - 1, S, 1);
          var dash = Math.max(1, Math.round(S * 0.16));
          var step = Math.max(3, S / 3);
          ctx.fillStyle = 'rgba(226,222,206,0.7)';
          if (mask & (1 | 4)) {
            for (var dy = S * 0.16; dy < S - dash; dy += step) ctx.fillRect(px + S / 2 - dash / 2, py + dy, dash, dash * 1.6);
          }
          if (mask & (2 | 8)) {
            for (var dx = S * 0.16; dx < S - dash; dx += step) ctx.fillRect(px + dx, py + S / 2 - dash / 2, dash * 1.6, dash);
          }
          continue;
        }

        var roll = rnd();
        if (roll < 0.56) {
          var idx = (rnd() * roofs.length) | 0;
          ctx.fillStyle = '#151a20';
          ctx.fillRect(px + 1, py + 2, S - 1, S - 1);
          ctx.drawImage(roofs[idx], px + 1, py + 1, S - 2, S - 2);
          ctx.fillStyle = roofTint[idx];
          ctx.fillRect(px + 1, py + 1, S - 2, S - 2);
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 1.5, py + 1.5, S - 3, S - 3);
          if (S > 10 && rnd() < 0.6) {
            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.fillRect(px + S * 0.28, py + S * 0.28, S * 0.22, S * 0.22);
          }
        } else if (roll < 0.74) {
          ctx.drawImage(grass, px, py, S, S);
          for (var t = 0; t < 2; t++) {
            if (rnd() < 0.5) continue;
            var tx = px + S * (0.25 + rnd() * 0.5), ty = py + S * (0.25 + rnd() * 0.5);
            ctx.fillStyle = 'rgba(30,60,30,0.55)';
            ctx.beginPath();
            ctx.arc(tx + 1, ty + 1, S * 0.16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(90,150,80,0.9)';
            ctx.beginPath();
            ctx.arc(tx, ty, S * 0.15, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (roll < 0.9) {
          ctx.drawImage(plaza, px, py, S, S);
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          ctx.fillRect(px, py, S, S);
        } else {
          ctx.drawImage(yard, px, py, S, S);
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(px, py, S, S);
        }
      }
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox - 0.5, oy - 0.5, N * S + 1, N * S + 1);
  }

  window.ALGO.register({
    id: 'wfc-2d',
    name: 'WFC City 2D',
    badge: 'WFC',
    kind: 'generation',
    tags: ['wfc', 'city', 'top-down'],
    description: 'Top-down map built from the same 16 road modules: asphalt with lane markings, roof tiles, parks and plazas. Readable as a minimap or a tilemap export.',
    params: [
      { key: 'size', label: 'Grid', min: 10, max: 30, step: 1, value: 16 },
      { key: 'density', label: 'Road density', min: 0, max: 1, step: 0.02, value: 0.28 }
    ],
    render: render
  });
})();
