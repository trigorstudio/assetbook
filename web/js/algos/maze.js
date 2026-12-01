/* Algorithm · Maze — recursive backtracker with optional braiding */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function generate(p, seed) {
    var n = Math.round(p.size);
    var m = n * 2 + 1;
    var g = [];
    for (var y = 0; y < m; y++) {
      var row = [];
      for (var x = 0; x < m; x++) row.push(1);
      g.push(row);
    }
    var rnd = U.rng(seed + 7);
    var visited = {};
    var stack = [[0, 0]];
    visited['0,0'] = 1;
    g[1][1] = 0;

    function key(x, y) { return x + ',' + y; }

    while (stack.length) {
      var cur = stack[stack.length - 1];
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      var options = [];
      for (var i = 0; i < 4; i++) {
        var nx = cur[0] + dirs[i][0], ny = cur[1] + dirs[i][1];
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        if (visited[key(nx, ny)]) continue;
        options.push([nx, ny]);
      }
      if (!options.length) { stack.pop(); continue; }
      var pick = options[(rnd() * options.length) | 0];
      var cx = cur[0] * 2 + 1, cy = cur[1] * 2 + 1;
      var nx2 = pick[0] * 2 + 1, ny2 = pick[1] * 2 + 1;
      g[(cy + ny2) / 2][(cx + nx2) / 2] = 0;
      g[ny2][nx2] = 0;
      visited[key(pick[0], pick[1])] = 1;
      stack.push(pick);
    }

    // braiding: open dead ends so the maze has loops
    var braid = Math.max(0, Math.min(1, p.braid));
    for (var gy = 1; gy < m; gy += 2) {
      for (var gx = 1; gx < m; gx += 2) {
        if (rnd() > braid) continue;
        var walls = [];
        if (g[gy - 1][gx] === 1) walls.push([gx, gy - 1]);
        if (g[gy + 1] && g[gy + 1][gx] === 1) walls.push([gx, gy + 1]);
        if (g[gy][gx - 1] === 1) walls.push([gx - 1, gy]);
        if (g[gy][gx + 1] === 1) walls.push([gx + 1, gy]);
        if (walls.length > 1) {
          var w = walls[(rnd() * walls.length) | 0];
          if (w[0] > 0 && w[0] < m - 1 && w[1] > 0 && w[1] < m - 1) g[w[1]][w[0]] = 0;
        }
      }
    }
    // shortest path from start to end
    var sx = 1, sy = 1, ex = m - 2, ey = m - 2;
    var prev = {};
    var q = [[sx, sy]];
    prev[sx + ',' + sy] = null;
    var head = 0;
    while (head < q.length) {
      var cur = q[head++];
      if (cur[0] === ex && cur[1] === ey) break;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var di = 0; di < 4; di++) {
        var nx = cur[0] + dirs[di][0], ny = cur[1] + dirs[di][1];
        if (nx < 0 || ny < 0 || nx >= m || ny >= m) continue;
        if (g[ny][nx] !== 0) continue;
        var key = nx + ',' + ny;
        if (key in prev) continue;
        prev[key] = cur[0] + ',' + cur[1];
        q.push([nx, ny]);
      }
    }
    var path = [];
    var walk = ex + ',' + ey;
    while (walk) {
      var parts = walk.split(',');
      path.push([Number(parts[0]), Number(parts[1])]);
      walk = prev[walk];
    }
    path.reverse();

    return { g: g, m: m, start: [1, 1], end: [m - 2, m - 2], path: path };
  }

  function render(ctx, W, H, p, seed) {
    var model = generate(p, seed);
    var S = Math.floor(Math.min((W - 24) / model.m, (H - 24) / model.m));
    S = Math.max(4, S);
    var ox = (W - model.m * S) / 2;
    var oy = (H - model.m * S) / 2 + 2;

    var floor = U.face('oak-planks', 'top');
    var wallTop = U.face('dungeon-brick', 'top');
    var wallSide = U.face('dungeon-brick', 'right');

    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(0, 0, W, H);

    for (var y = 0; y < model.m; y++) {
      for (var x = 0; x < model.m; x++) {
        var px = ox + x * S, py = oy + y * S;
        if (model.g[y][x] === 0) {
          ctx.drawImage(floor, px, py, S, S);
        } else {
          var nearFloor = false;
          for (var dy = -1; dy <= 1 && !nearFloor; dy++) {
            for (var dx = -1; dx <= 1; dx++) {
              var yy = y + dy, xx = x + dx;
              if (yy >= 0 && yy < model.m && xx >= 0 && xx < model.m && model.g[yy][xx] === 0) { nearFloor = true; break; }
            }
          }
          if (nearFloor) {
            ctx.drawImage(wallSide, px, py + 2, S, S);
            ctx.drawImage(wallTop, px, py, S, S);
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.fillRect(px, py + S - 1, S, 1);
          } else {
            ctx.fillStyle = '#07090d';
            ctx.fillRect(px, py, S, S);
          }
        }
      }
    }

    // solution path
    ctx.save();
    for (var pi = 0; pi < model.path.length; pi++) {
      var pc = model.path[pi];
      var px2 = ox + pc[0] * S, py2 = oy + pc[1] * S;
      ctx.fillStyle = 'rgba(204, 40, 40, 0.66)';
      ctx.fillRect(px2, py2, S, S);
      ctx.fillStyle = 'rgba(255, 150, 140, 0.9)';
      ctx.fillRect(px2 + S * 0.38, py2 + S * 0.38, Math.max(1, S * 0.24), Math.max(1, S * 0.24));
    }
    ctx.restore();

    function marker(mx, my, col) {
      var cx = ox + mx * S + S / 2, cy = oy + my * S + S / 2;
      ctx.save();
      ctx.shadowColor = col;
      ctx.shadowBlur = S * 1.2;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, S * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    marker(model.start[0], model.start[1], '#7fe3a1');
    marker(model.end[0], model.end[1], '#e7c37d');
  }

  window.ALGO.register({
    id: 'maze',
    file: 'js/algos/maze.js',
    name: 'Maze',
    badge: 'GRID',
    kind: 'layout',
    tags: ['recursive backtracker', 'maze', 'grid'],
    description: 'Recursive backtracker carving a perfect maze, then optional braiding removes dead ends to create loops. Rendered with the cobblestone and plank voxel tiles.',
    params: [
      { key: 'size', label: 'Cells', min: 6, max: 20, step: 1, value: 13 },
      { key: 'braid', label: 'Loops', min: 0, max: 1, step: 0.02, value: 0.25 }
    ],
    render: render
  });
})();
