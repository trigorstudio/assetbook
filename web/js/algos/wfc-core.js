/* Shared wave-function-collapse solver for the Algorithms tab. */
(function () {
  'use strict';
  var ALGO = window.ALGO = window.ALGO || { types: [] };
  var U = ALGO.util;

  function solveTerrain(N, seed, stoneBias) {
    var mods = [
      { id: 'grass', w: 2.0 },
      { id: 'dirt', w: 1.4 },
      { id: 'stone', w: 0.6 + Math.max(0, Math.min(1, stoneBias)) * 2.6 }
    ];
    var adj = {
      grass: { grass: 1, dirt: 1, stone: 1 },
      dirt: { grass: 1, dirt: 1, stone: 1 },
      stone: { grass: 1, dirt: 1, stone: 1 }
    };

    for (var attempt = 0; attempt < 5; attempt++) {
      var rnd = U.rng(seed + attempt * 613);
      var dom = [];
      var ok = true;
      for (var z = 0; z < N; z++) {
        var row = [];
        for (var x = 0; x < N; x++) row.push([0, 1, 2]);
        dom.push(row);
      }

      function propagate(sx, sz) {
        var queue = [[sx, sz]];
        var guard = 0;
        while (queue.length && guard++ < 12000) {
          var c = queue.shift();
          var cur = dom[c[1]][c[0]];
          if (cur.length !== 1) continue;
          var a = mods[cur[0]].id;
          var dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
          for (var d = 0; d < 4; d++) {
            var nx = c[0] + dirs[d][0], nz = c[1] + dirs[d][1];
            if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
            var list = dom[nz][nx];
            var keep = [];
            for (var k = 0; k < list.length; k++) if (adj[a][mods[list[k]].id]) keep.push(list[k]);
            if (!keep.length) { ok = false; return; }
            if (keep.length !== list.length) {
              dom[nz][nx] = keep;
              queue.push([nx, nz]);
            }
          }
        }
      }

      for (var it = 0; it < N * N * 3 && ok; it++) {
        var best = null, bestLen = 9;
        for (var z2 = 0; z2 < N; z2++) {
          for (var x2 = 0; x2 < N; x2++) {
            var l = dom[z2][x2].length;
            if (l > 1 && l < bestLen) { bestLen = l; best = [x2, z2]; }
          }
        }
        if (!best) break;
        var list2 = dom[best[1]][best[0]];
        var pref = {
          'grass|grass': 2.1, 'dirt|dirt': 2.1, 'stone|stone': 2.3,
          'dirt|grass': 1.25, 'dirt|stone': 1.1,
          'grass|stone': 0.22
        };
        function affinity(a, b) {
          var k = a < b ? a + '|' + b : b + '|' + a;
          return pref[k] || 0.4;
        }
        function scoreOf(idx) {
          var id = mods[idx].id;
          var sum = 0, n = 0;
          var nb = [[best[0] + 1, best[1]], [best[0] - 1, best[1]], [best[0], best[1] + 1], [best[0], best[1] - 1]];
          for (var q = 0; q < 4; q++) {
            var nx2 = nb[q][0], nz2 = nb[q][1];
            if (nx2 < 0 || nz2 < 0 || nx2 >= N || nz2 >= N) continue;
            var d2 = dom[nz2][nx2];
            if (d2.length !== 1) continue;
            sum += affinity(id, mods[d2[0]].id);
            n++;
          }
          return mods[idx].w * (n ? Math.pow(sum / n, 2.0) : 1);
        }
        var total = 0;
        var scores = [];
        for (var w = 0; w < list2.length; w++) {
          var sc = scoreOf(list2[w]);
          scores.push(sc);
          total += sc;
        }
        var pick = rnd() * total, acc = 0, chosen = list2[0];
        for (var w2 = 0; w2 < list2.length; w2++) {
          acc += scores[w2];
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
          gr.push(mods[dom[zz][xx][0]].id);
        }
        if (!solved) break;
        grid.push(gr);
      }
      if (solved) return grid;
    }
    return null;
  }

  ALGO.wfc = { solveTerrain: solveTerrain };
})();
