/* Algorithm · Wave Function Collapse — road-module city (marian42-style) */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function diamond(ctx, cx, cy, w, h, color) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h / 2);
    ctx.lineTo(cx + w / 2, cy);
    ctx.lineTo(cx, cy + h / 2);
    ctx.lineTo(cx - w / 2, cy);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function render(ctx, W, H, p, seed) {
    var N = Math.round(p.size);
    var grid = window.ALGO.wfc.solve(N, seed + 17, p.density);
    var S = W / (N + 6);
    var ox = W / 2;
    var oy = H * 0.18;

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#101827');
    bg.addColorStop(0.65, '#0b1018');
    bg.addColorStop(1, '#080b10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (!grid) {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '12px monospace';
      ctx.fillText('collapse failed — reroll the seed', 12, 20);
      return;
    }

    var rnd = U.rng(seed + 4242);
    var mats = {
      grass: U.mat('grass-block', 'dirt'),
      marble: U.mat('marble', 'stone'),
      brick: U.mat('bricks', 'bricks'),
      stone: U.mat('stone', 'stone'),
      glass: U.mat('glass', 'glass'),
      log: U.mat('oak-log', 'oak-log'),
      leaf: U.mat('oak-leaves', 'oak-leaves')
    };

    var cells = [];
    for (var gz = 0; gz < N; gz++) for (var gx = 0; gx < N; gx++) cells.push({ gx: gx, gz: gz, mask: grid[gz][gx] });
    cells.sort(function (a, b) { return (a.gx + a.gz) - (b.gx + b.gz) || a.gx - b.gx; });

    function screen(c) {
      return { x: ox + (c.gx - c.gz) * S / 2, y: oy + (c.gx + c.gz) * S / 4 };
    }

    // ground pass
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      var pos = screen(c);
      if (c.mask > 0) {
        U.texFace(ctx, U.face('gravel', 'top'), pos.x, pos.y - S / 2, S / 2, S / 4, -S / 2, S / 4);
        diamond(ctx, pos.x, pos.y, S, S / 2, 'rgba(32,35,40,0.92)');
        if (c.mask & (1 | 4)) {
          diamond(ctx, pos.x, pos.y - S * 0.2, S * 0.16, S * 0.08, 'rgba(232,230,214,0.75)');
          diamond(ctx, pos.x, pos.y + S * 0.2, S * 0.16, S * 0.08, 'rgba(232,230,214,0.75)');
        }
        if (c.mask & (2 | 8)) {
          diamond(ctx, pos.x - S * 0.2, pos.y, S * 0.16, S * 0.08, 'rgba(232,230,214,0.75)');
          diamond(ctx, pos.x + S * 0.2, pos.y, S * 0.16, S * 0.08, 'rgba(232,230,214,0.75)');
        }
      } else {
        U.texFace(ctx, mats.grass.top, pos.x, pos.y - S / 2, S / 2, S / 4, -S / 2, S / 4);
        c.build = rnd();
        c.seed = rnd();
      }
    }

    // props pass
    for (var j = 0; j < cells.length; j++) {
      var cell = cells[j];
      if (cell.mask > 0) continue;
      var sp = screen(cell);
      if (cell.build < 0.16) {
        // park / tree
        U.isoCube(ctx, sp.x, sp.y - S * 0.5, S * 0.6, mats.log.top, mats.log.left, mats.log.right);
        U.isoCube(ctx, sp.x, sp.y - S * 1.15, S, mats.leaf.top, mats.leaf.left, mats.leaf.right);
      } else if (cell.build < 0.26) {
        // plaza block
        U.isoCube(ctx, sp.x, sp.y, S * 0.85, mats.stone.top, mats.stone.left, mats.stone.right);
      } else {
        var floors = 2 + ((cell.seed * 4) | 0);
        var wall = cell.seed > 0.62 ? mats.brick : mats.marble;
        for (var f = 0; f < floors; f++) {
          var isGlass = f > 0 && f % 2 === 0;
          U.isoCube(ctx, sp.x, sp.y - f * S * 0.92, S * 0.92,
            wall.top,
            isGlass ? mats.glass.left : wall.left,
            isGlass ? mats.glass.right : wall.right);
        }
        U.isoCube(ctx, sp.x, sp.y - floors * S * 0.92, S * 0.92, mats.stone.top, mats.stone.left, mats.stone.right);
      }
    }
  }

  window.ALGO.register({
    id: 'wfc-3d',
    name: 'WFC City 3D',
    badge: 'WFC',
    kind: 'generation',
    tags: ['wfc', 'city', 'isometric'],
    description: 'Road modules with N/E/S/W connectors collapsed by min-entropy, then filled with glass-banded blocks, plazas and parks — the isometric take on marian42’s infinite city.',
    params: [
      { key: 'size', label: 'Grid', min: 12, max: 28, step: 1, value: 20 },
      { key: 'density', label: 'Road density', min: 0, max: 1, step: 0.02, value: 0.6 }
    ],
    render: render
  });
})();
