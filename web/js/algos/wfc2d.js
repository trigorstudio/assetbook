/* Algorithm · WFC 2D (overlap) — learn NxN patterns from a sample bitmap, then generate.
   Inspired by mxgmn/WaveFunctionCollapse's overlapping model. */
(function () {
  'use strict';
  var U = window.ALGO.util;

  var PALETTE = {
    g: '#5c9349',
    d: '#7a5433',
    s: '#8d9297'
  };

  function makeSample(seed, stoneBias) {
    var S = 18;
    var n = U.noise2(seed + 5);
    var n2 = U.noise2(seed + 91);
    var rows = [];
    for (var y = 0; y < S; y++) {
      var row = [];
      for (var x = 0; x < S; x++) {
        var v = U.fbm2(n, x * 0.18, y * 0.18, 3);
        var rock = U.fbm2(n2, x * 0.11 + 7, y * 0.11 + 3, 2);
        var c;
        if (rock > 0.24 - stoneBias * 0.3 && v < 0.32) c = 's';
        else if (v > 0.02) c = 'g';
        else c = 'd';
        row.push(c);
      }
      rows.push(row);
    }
    return rows;
  }

  function buildPatterns(input, N) {
    var H = input.length, W = input[0].length;
    var map = {}, list = [];
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var key = '';
        var rows = [];
        for (var dy = 0; dy < N; dy++) {
          var row = [];
          for (var dx = 0; dx < N; dx++) {
            var c = input[(y + dy) % H][(x + dx) % W];
            key += c;
            row.push(c);
          }
          rows.push(row);
        }
        if (!(key in map)) { map[key] = list.length; list.push({ rows: rows, count: 0 }); }
        list[map[key]].count++;
      }
    }
    return list;
  }

  function shiftMatch(a, b, dir, N) {
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        if (dir === 'right' && c > 0 && a.rows[r][c] !== b.rows[r][c - 1]) return false;
        if (dir === 'left' && c < N - 1 && a.rows[r][c] !== b.rows[r][c + 1]) return false;
        if (dir === 'down' && r > 0 && a.rows[r][c] !== b.rows[r - 1][c]) return false;
        if (dir === 'up' && r < N - 1 && a.rows[r][c] !== b.rows[r + 1][c]) return false;
      }
    }
    return true;
  }

  function solve(patterns, N, M, seed) {
    var P = patterns.length;
    var dirs = ['right', 'left', 'down', 'up'];
    var dx = [1, -1, 0, 0], dy = [0, 0, 1, -1];

    var allow = [];
    for (var d0 = 0; d0 < 4; d0++) allow.push([]);
    for (var d1 = 0; d1 < 4; d1++) {
      for (var p1 = 0; p1 < P; p1++) {
        var arr = [];
        for (var q1 = 0; q1 < P; q1++) if (shiftMatch(patterns[p1], patterns[q1], dirs[d1], N)) arr.push(q1);
        allow[d1][p1] = arr;
      }
    }

    var revCount = [];
    for (var d2 = 0; d2 < 4; d2++) {
      var rc = new Int32Array(P);
      for (var p2 = 0; p2 < P; p2++) {
        var list = allow[d2][p2];
        for (var i2 = 0; i2 < list.length; i2++) rc[list[i2]]++;
      }
      revCount.push(rc);
    }

    for (var attempt = 0; attempt < 8; attempt++) {
      var rnd = U.rng(seed + attempt * 733);
      var total = M * M;
      var allowed = new Uint8Array(total * P);
      allowed.fill(1);
      var counts = new Int32Array(total);
      counts.fill(P);
      var supp = new Int32Array(total * 4 * P);

      for (var cy = 0; cy < M; cy++) {
        for (var cx = 0; cx < M; cx++) {
          var ci = cy * M + cx;
          for (var d3 = 0; d3 < 4; d3++) {
            var nx = cx + dx[d3], ny = cy + dy[d3];
            if (nx < 0 || ny < 0 || nx >= M || ny >= M) continue;
            var ni = ny * M + nx;
            var base = (ni * 4 + (d3 ^ 1)) * P;
            for (var q3 = 0; q3 < P; q3++) supp[base + q3] = revCount[d3][q3];
          }
        }
      }

      var ok = true;
      var stack = [];

      function ban(cell, p) {
        if (!allowed[cell * P + p]) return;
        allowed[cell * P + p] = 0;
        counts[cell]--;
        if (counts[cell] === 0) { ok = false; return; }
        stack.push(cell, p);
      }

      function drain() {
        var guard = 0;
        while (stack.length && ok) {
          if (guard++ > 500000) { ok = false; return; }
          var pp = stack.pop();
          var cc = stack.pop();
          var cx2 = cc % M, cy2 = (cc / M) | 0;
          for (var d4 = 0; d4 < 4; d4++) {
            var nx2 = cx2 + dx[d4], ny2 = cy2 + dy[d4];
            if (nx2 < 0 || ny2 < 0 || nx2 >= M || ny2 >= M) continue;
            var ni2 = ny2 * M + nx2;
            var b2 = (ni2 * 4 + (d4 ^ 1)) * P;
            var list2 = allow[d4][pp];
            for (var j = 0; j < list2.length; j++) {
              var q4 = list2[j];
              supp[b2 + q4]--;
              if (supp[b2 + q4] === 0 && allowed[ni2 * P + q4]) ban(ni2, q4);
            }
          }
        }
      }

      for (var it = 0; it < M * M * 2 && ok; it++) {
        var best = -1, bestLen = P + 1;
        for (var c5 = 0; c5 < total; c5++) {
          var l5 = counts[c5];
          if (l5 > 1 && l5 < bestLen) { bestLen = l5; best = c5; }
        }
        if (best < 0) break;

        var opts = [];
        var tot = 0;
        for (var q5 = 0; q5 < P; q5++) {
          if (allowed[best * P + q5]) { opts.push(q5); tot += patterns[q5].count; }
        }
        var pick = rnd() * tot, acc = 0, chosen = opts[0];
        for (var o = 0; o < opts.length; o++) {
          acc += patterns[opts[o]].count;
          if (pick <= acc) { chosen = opts[o]; break; }
        }
        for (var o2 = 0; o2 < opts.length; o2++) {
          if (opts[o2] !== chosen) ban(best, opts[o2]);
        }
        drain();
      }

      if (!ok) continue;
      var out = [];
      var solved = true;
      for (var yy = 0; yy < M; yy++) {
        var orow = [];
        for (var xx = 0; xx < M; xx++) {
          var cell2 = yy * M + xx;
          if (counts[cell2] !== 1) { solved = false; break; }
          var idx = -1;
          for (var q6 = 0; q6 < P; q6++) if (allowed[cell2 * P + q6]) { idx = q6; break; }
          orow.push(patterns[idx].rows[0][0]);
        }
        if (!solved) break;
        out.push(orow);
      }
      if (solved) return out;
    }
    return null;
  }

  function drawGrid(ctx, grid, ox, oy, size) {
    var H = grid.length, W = grid[0].length;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        g.fillStyle = PALETTE[grid[y][x]] || '#888';
        g.fillRect(x, y, 1, 1);
      }
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, 0, 0, W, H, ox, oy, size, size);
  }

  var outCache = { key: '', grid: null };

  function render(ctx, W, H, p, seed) {
    var N = Math.round(p.pattern || 3);
    var M = Math.round(p.output);
    var sample = makeSample(seed, p.stone);
    var cacheKey = seed + '|' + N + '|' + M + '|' + p.stone;
    var result;
    if (outCache.key === cacheKey) {
      result = outCache.grid;
    } else {
      var patterns = buildPatterns(sample, N);
      result = solve(patterns, N, M, seed + 13);
      outCache = { key: cacheKey, grid: result };
    }

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c1118');
    bg.addColorStop(1, '#080b10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var pad = Math.round(W * 0.035);
    var labelH = Math.max(12, Math.round(H * 0.07));
    var avail = H - pad * 2 - labelH;
    var inSize = Math.min(avail, Math.round(W * 0.27));
    var outSize = Math.min(avail, Math.round(W * 0.52));
    var totalW = inSize + outSize + pad;
    var startX = Math.round((W - totalW) / 2);
    var top = pad + labelH;

    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(200,208,220,0.55)';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('INPUT', startX, pad + 9);
    ctx.fillText('RESULT', startX + inSize + pad, pad + 9);

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(startX - 2, top - 2, inSize + 4, inSize + 4);
    drawGrid(ctx, sample, startX, top, inSize);

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(startX - 0.5, top - 0.5, inSize + 1, inSize + 1);

    var outX = startX + inSize + pad;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(outX - 2, top - 2, outSize + 4, outSize + 4);
    if (result) {
      drawGrid(ctx, result, outX, top, outSize);
    } else {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText('contradiction — reroll the seed', outX + 6, top + 18);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.strokeRect(outX - 0.5, top - 0.5, outSize + 1, outSize + 1);
  }

  window.ALGO.register({
    id: 'wfc-2d',
    file: 'js/algos/wfc2d.js',
    name: 'WFC 2D',
    badge: 'WFC',
    kind: 'overlap',
    tags: ['wfc', 'overlap', 'sample'],
    description: 'Overlapping model: an input bitmap is scanned for 3×3 patterns, then a larger output is collapsed from those patterns. Same idea as mxgmn/WaveFunctionCollapse — left is the sample, right is the result.',
    params: [
      { key: 'pattern', label: 'Pattern N', min: 2, max: 3, step: 1, value: 3 },
      { key: 'output', label: 'Output', min: 20, max: 44, step: 1, value: 28 },
      { key: 'stone', label: 'Rock in sample', min: 0, max: 1, step: 0.02, value: 0.45 }
    ],
    render: render
  });
})();
