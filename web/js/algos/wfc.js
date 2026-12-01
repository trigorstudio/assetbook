/* Algorithm · Wave Function Collapse — road-module city (marian42-style) */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function popcount(m) { var n = 0; for (var i = 0; i < 4; i++) if (m & (1 << i)) n++; return n; }
  function open(m, d) { return (m & (1 << d)) ? 1 : 0; }
  function compatible(a, b, d) { return open(a, d) === open(b, (d + 2) % 4); }

  function solve(N, seed, bias) {
    for (var attempt = 0; attempt < 4; attempt++) {
      var rnd = U.rng(seed + attempt * 977);
      var dom = [];
      var ok = true;
      for (var z = 0; z < N; z++) {
        var row = [];
        for (var x = 0; x < N; x++) {
          var list = [];
          for (var m = 0; m < 16; m++) list.push(m);
          row.push(list);
        }
        dom.push(row);
      }

      function weight(m) {
        var bits = popcount(m);
        if (bits === 0) return 1.6 + (1 - bias) * 2.2;
        if (bits === 1) return 0.25;
        if (bits === 2) return 0.6 + bias * 1.6;
        if (bits === 3) return 0.35 + bias * 0.5;
        return 0.2 + bias * 0.4;
      }

      function propagate(startX, startZ) {
        var queue = [[startX, startZ]];
        var guard = 0;
        while (queue.length && guard++ < 9000) {
          var c = queue.shift();
          var val = dom[c[1]][c[0]];
          if (val.length !== 1) continue;
          var v = val[0];
          var dirs = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]];
          for (var i = 0; i < 4; i++) {
            var nx = c[0] + dirs[i][0], nz = c[1] + dirs[i][1], d = dirs[i][2];
            if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
            var cur = dom[nz][nx];
            var keep = [];
            for (var k = 0; k < cur.length; k++) if (compatible(v, cur[k], d)) keep.push(cur[k]);
            if (!keep.length) { ok = false; return; }
            if (keep.length !== cur.length) {
              dom[nz][nx] = keep;
              queue.push([nx, nz]);
            }
          }
        }
      }

      for (var it = 0; it < N * N * 2 && ok; it++) {
        var best = null, bestLen = 99;
        for (var z2 = 0; z2 < N; z2++) {
          for (var x2 = 0; x2 < N; x2++) {
            var l = dom[z2][x2].length;
            if (l > 1 && l < bestLen) { bestLen = l; best = [x2, z2]; }
          }
        }
        if (!best) break;
        var list2 = dom[best[1]][best[0]];
        var total = 0;
        for (var w = 0; w < list2.length; w++) total += weight(list2[w]);
        var pick = rnd() * total, acc = 0, chosen = list2[0];
        for (var w2 = 0; w2 < list2.length; w2++) {
          acc += weight(list2[w2]);
          if (pick <= acc) { chosen = list2[w2]; break; }
        }
        dom[best[1]][best[0]] = [chosen];
        propagate(best[0], best[1]);
      }

      if (!ok) continue;
      var grid = [];
      var solved = true;
      for (var zz = 0; zz < N; zz++) {
        var gr = [];
        for (var xx = 0; xx < N; xx++) {
          if (dom[zz][xx].length !== 1) { solved = false; break; }
          gr.push(dom[zz][xx][0]);
        }
        if (!solved) break;
        grid.push(gr);
      }
      if (solved) return grid;
    }
    return null;
  }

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
    var grid = solve(N, seed + 17, p.density);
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
    id: 'wfc',
    name: 'Wave Function Collapse',
    badge: 'WFC',
    kind: 'generation',
    tags: ['wfc', 'city', 'roads'],
    description: 'Road modules with N/E/S/W connectors collapsed by min-entropy, then filled with glass-banded blocks, plazas and parks — a compact take on marian42’s infinite city.',
    params: [
      { key: 'size', label: 'Grid', min: 12, max: 28, step: 1, value: 20 },
      { key: 'density', label: 'Road density', min: 0, max: 1, step: 0.02, value: 0.6 }
    ],
    render: render
  });
})();
