/* Shared wave-function-collapse solver for the Algorithms tab. */
(function () {
  'use strict';
  var ALGO = window.ALGO = window.ALGO || { types: [] };
  var U = ALGO.util;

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
        if (bits === 0) return 9 + (1 - bias) * 5;
        if (bits === 1) return 0.2;
        if (bits === 2) return 0.45 + bias * 1.1;
        if (bits === 3) return 0.25 + bias * 0.4;
        return 0.15 + bias * 0.3;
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

  ALGO.wfc = { solve: solve };
})();
