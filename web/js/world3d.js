/* ASSET BOOK · WFC world viewer
   Infinite walkable city generated from road-module wave function collapse.
   Canvas 2D painter renderer, no dependencies. */
(function () {
  'use strict';

  var W = 640, H = 360;
  var CHUNK = 4, CELL = 2.8;

  /* ------------------------------------------------------------------ math -- */
  function hash(a, b, c) {
    var h = 2166136261;
    var s = a + '|' + b + '|' + c;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rgb(hex) {
    if (typeof hex === 'string' && hex.indexOf('rgb') === 0) {
      var m = hex.match(/\d+(\.\d+)?/g) || [0, 0, 0];
      return [Number(m[0]) || 0, Number(m[1]) || 0, Number(m[2]) || 0];
    }
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) n = 0x808080;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function shade(hex, f) {
    var c = rgb(hex);
    return 'rgb(' + Math.min(255, c[0] * f | 0) + ',' + Math.min(255, c[1] * f | 0) + ',' + Math.min(255, c[2] * f | 0) + ')';
  }

  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  /* ---------------------------------------------------------------- meshes -- */
  function newMesh() { return { faces: [] }; }

  function pushFace(m, v, color) {
    if (typeof color === 'string' && color.charAt(0) === '#') color = shade(color, 1);
    m.faces.push({ v: v, c: color });
  }

  function addBox(m, x, y, z, w, h, d, color) {
    var x1 = x + w, y1 = y + h, z1 = z + d;
    var v = [
      [x, y, z], [x1, y, z], [x1, y1, z], [x, y1, z],
      [x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]
    ];
    pushFace(m, [v[4], v[5], v[6], v[7]], color);
    pushFace(m, [v[1], v[0], v[3], v[2]], shade(color, 0.9));
    pushFace(m, [v[5], v[1], v[2], v[6]], shade(color, 0.84));
    pushFace(m, [v[0], v[4], v[7], v[3]], shade(color, 0.78));
    pushFace(m, [v[3], v[7], v[6], v[2]], shade(color, 1.05));
    pushFace(m, [v[0], v[1], v[5], v[4]], shade(color, 0.6));
  }

  function addQuad(m, x, z, w, d, y, color) {
    pushFace(m, [
      [x - w / 2, y, z + d / 2],
      [x + w / 2, y, z + d / 2],
      [x + w / 2, y, z - d / 2],
      [x - w / 2, y, z - d / 2]
    ], color);
  }

  /* ----------------------------------------------------------------- chunk -- */
  var ROAD = '#2f3136', WALK = '#9aa0a5', WALL = '#c4ccd2', GLASS = '#9fd6e8', ROOF = '#7c858c', LANE = '#e8e6d8';

  function openBit(mask, dir) { return (mask & (1 << dir)) ? 1 : 0; }
  function opposite(dir) { return (dir + 2) % 4; }
  function compatible(a, b, dir) { return openBit(a, dir) === openBit(b, opposite(dir)); }

  function genChunk(seed, cx, cz) {
    var rnd = rng(hash(seed, cx, cz));
    var N = CHUNK;
    var dom = [];
    for (var z = 0; z < N; z++) {
      var row = [];
      for (var x = 0; x < N; x++) {
        var list = [];
        for (var mi = 0; mi < 16; mi++) list.push(mi);
        row.push(list);
      }
      dom.push(row);
    }
    // connect chunks: mid points on each border are through-roads
    var mid = N >> 1;
    dom[0][mid] = [5]; dom[N - 1][mid] = [5];
    dom[mid][0] = [10]; dom[mid][N - 1] = [10];
    dom[mid][mid] = [15];

    function weights(mask) {
      var bits = 0;
      for (var b = 0; b < 4; b++) if (mask & (1 << b)) bits++;
      return bits === 0 ? 3.0 : bits === 1 ? 0.25 : bits === 2 ? 0.8 : bits === 3 ? 0.4 : 0.2;
    }

    function collapse(px, pz, value) {
      dom[pz][px] = [value];
      var stack = [[px, pz]];
      var guard = 0;
      while (stack.length && guard++ < 2000) {
        var c = stack.pop();
        var val = dom[c[1]][c[0]][0];
        var dirs = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]];
        for (var di = 0; di < 4; di++) {
          var nx = c[0] + dirs[di][0], nz = c[1] + dirs[di][1], d = dirs[di][2];
          if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
          if (dom[nz][nx].length === 1) continue;
          var keep = [];
          for (var ki = 0; ki < dom[nz][nx].length; ki++) {
            if (compatible(val, dom[nz][nx][ki], d)) keep.push(dom[nz][nx][ki]);
          }
          if (keep.length && keep.length !== dom[nz][nx].length) {
            dom[nz][nx] = keep;
            stack.push([nx, nz]);
          }
        }
      }
    }

    var guard2 = 0;
    while (guard2++ < 400) {
      var best = null, bestLen = 17;
      for (var sz = 0; sz < N; sz++) {
        for (var sx = 0; sx < N; sx++) {
          var l = dom[sz][sx].length;
          if (l > 1 && l < bestLen) { bestLen = l; best = [sx, sz]; }
        }
      }
      if (!best) break;
      var list2 = dom[best[1]][best[0]];
      var tot = 0;
      for (var li = 0; li < list2.length; li++) tot += weights(list2[li]);
      var pick = rnd() * tot, acc = 0, chosen = list2[0];
      for (var lj = 0; lj < list2.length; lj++) {
        acc += weights(list2[lj]);
        if (pick <= acc) { chosen = list2[lj]; break; }
      }
      collapse(best[0], best[1], chosen);
    }

    var m = newMesh();
    var ox = cx * N * CELL, oz = cz * N * CELL;
    var roads = 0, buildings = 0;

    for (var gz = 0; gz < N; gz++) {
      for (var gx = 0; gx < N; gx++) {
        var mask = dom[gz][gx][0];
        var wx = ox + (gx - (N - 1) / 2) * CELL;
        var wz = oz + (gz - (N - 1) / 2) * CELL;

        addQuad(m, wx, wz, CELL, CELL, 0.02, WALK);

        if (mask > 0) {
          addQuad(m, wx, wz, CELL, CELL, 0.04, ROAD);
          if (mask & (1 | 4)) {
            for (var dz = -0.6; dz <= 0.6; dz += 0.6) addBox(m, wx - 0.22, 0.05, wz + dz - 0.04, 0.44, 0.02, 0.08, LANE);
          }
          if (mask & (2 | 8)) {
            for (var dx = -0.6; dx <= 0.6; dx += 0.6) addBox(m, wx + dx - 0.04, 0.05, wz - 0.22, 0.08, 0.02, 0.44, LANE);
          }
          roads++;
          continue;
        }

        var floors = 1 + Math.round(rnd() * 4) + (rnd() < 0.18 ? 3 : 0);
        var fh = 2.2;
        var h = floors * fh;
        var w = CELL * 0.72, d = CELL * 0.72;
        addBox(m, wx - w / 2, 0.04, wz - d / 2, w, h, d, WALL);
        addBox(m, wx - w / 2 + 0.2, 0.55, wz + d / 2 + 0.01, w - 0.4, Math.max(1.2, h - 1.1), 0.05, GLASS);
        addBox(m, wx - w / 2 + 0.2, 0.55, wz - d / 2 - 0.06, w - 0.4, Math.max(1.2, h - 1.1), 0.05, shade(GLASS, 0.85));
        addBox(m, wx - w / 2 - 0.06, 0.55, wz - d / 2 + 0.2, 0.05, Math.max(1.2, h - 1.1), d - 0.4, shade(GLASS, 0.9));
        addBox(m, wx - w / 2 - 0.1, h + 0.04, wz - d / 2 - 0.1, w + 0.2, 0.22, d + 0.2, ROOF);
        if (rnd() < 0.4) addBox(m, wx - 0.25, h + 0.26, wz - 0.25, 0.5, 0.5, 0.5, shade(WALL, 0.92));
        buildings++;
      }
    }

    return { faces: m.faces, roads: roads, buildings: buildings };
  }

  /* --------------------------------------------------------------- renderer -- */
  function Camera(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = canvas.width / W;
    this.yaw = 0.7;
    this.pitch = 0.42;
    this.dist = 34;
  }

  Camera.prototype.basis = function (target) {
    var cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    var dir = [Math.sin(this.yaw) * cp, sp, Math.cos(this.yaw) * cp];
    var pos = [target[0] + dir[0] * this.dist, target[1] + dir[1] * this.dist, target[2] + dir[2] * this.dist];
    var fwd = norm(sub(target, pos));
    var right = norm(cross(fwd, [0, 1, 0]));
    var up = cross(right, fwd);
    return { pos: pos, right: right, up: up, fwd: fwd };
  };

  function clipNear(poly) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length];
      var ain = a[2] >= 0.15, bin = b[2] >= 0.15;
      if (ain) out.push(a);
      if (ain !== bin) {
        var t = (0.15 - a[2]) / (b[2] - a[2]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.15]);
      }
    }
    return out;
  }

  Camera.prototype.render = function (faces, target) {
    var ctx = this.ctx, s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);

    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1a2740');
    sky.addColorStop(0.55, '#0e1724');
    sky.addColorStop(1, '#080d14');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    var sun = ctx.createRadialGradient(470, 60, 3, 470, 60, 90);
    sun.addColorStop(0, 'rgba(255,220,160,0.4)');
    sun.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);

    var cam = this.basis(target);
    var light = norm([0.45, 0.95, 0.4]);
    var focal = 560;
    var list = [];

    for (var i = 0; i < faces.length; i++) {
      var f = faces[i];
      var n = norm(cross(sub(f.v[1], f.v[0]), sub(f.v[2], f.v[0])));
      var cen = [0, 0, 0];
      for (var k = 0; k < f.v.length; k++) { cen[0] += f.v[k][0]; cen[1] += f.v[k][1]; cen[2] += f.v[k][2]; }
      cen[0] /= f.v.length; cen[1] /= f.v.length; cen[2] /= f.v.length;
      if (dot(n, sub(cam.pos, cen)) <= 0) continue;

      var poly = [], needClip = false;
      for (var p = 0; p < f.v.length; p++) {
        var dv = sub(f.v[p], cam.pos);
        var cv = [dot(dv, cam.right), dot(dv, cam.up), dot(dv, cam.fwd)];
        poly.push(cv);
        if (cv[2] < 0.15) needClip = true;
      }
      if (needClip) poly = clipNear(poly);
      if (poly.length < 3) continue;

      var pts = [], depth = 0;
      for (var pp = 0; pp < poly.length; pp++) {
        var zc = Math.max(0.15, poly[pp][2]);
        pts.push([W / 2 + poly[pp][0] * focal / zc, H / 2 - poly[pp][1] * focal / zc, zc]);
        depth += poly[pp][2];
      }
      var lit = 0.62 + 0.4 * Math.max(0, dot(n, light));
      list.push({ pts: pts, depth: depth / poly.length, y: cen[1], color: f.c, lit: lit });
    }

    list.sort(function (a, b) {
      if (Math.abs(a.depth - b.depth) < 0.2) return a.y - b.y;
      return b.depth - a.depth;
    });

    for (var q = 0; q < list.length; q++) {
      var it = list[q];
      var col = it.color.match(/\d+(\.\d+)?/g);
      if (!col || col.length < 3) continue;
      ctx.beginPath();
      ctx.moveTo(it.pts[0][0], it.pts[0][1]);
      for (var v = 1; v < it.pts.length; v++) ctx.lineTo(it.pts[v][0], it.pts[v][1]);
      ctx.closePath();
      ctx.fillStyle = 'rgb(' + Math.min(255, col[0] * it.lit | 0) + ',' + Math.min(255, col[1] * it.lit | 0) + ',' + Math.min(255, col[2] * it.lit | 0) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,16,0.15)';
      ctx.lineWidth = 0.4;
      ctx.stroke();
    }

    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  };

  /* ---------------------------------------------------------------- viewer -- */
  var el = function (id) { return document.getElementById(id); };
  var canvas, cam, target = [0, 3, 0];
  var seed = 1337;
  var mode = 'infinite';
  var size = 3;
  var chunks = {};
  var faces = [];
  var windowKey = '';
  var keys = {};
  var opened = false;
  var timer = null;
  var last = 0;
  var dragging = false, dx0 = 0, dy0 = 0;
  var mounted = false;

  function inWindow(cx, cz) {
    if (mode === 'fixed') {
      var h = Math.floor(size / 2);
      return cx >= -h && cx < size - h && cz >= -h && cz < size - h;
    }
    var ccx = Math.round(target[0] / (CHUNK * CELL));
    var ccz = Math.round(target[2] / (CHUNK * CELL));
    return Math.abs(cx - ccx) <= 1 && Math.abs(cz - ccz) <= 1;
  }

  function rebuild() {
    var key = mode + ':' + size + ':' + Math.round(target[0] / (CHUNK * CELL)) + ':' + Math.round(target[2] / (CHUNK * CELL));
    if (key === windowKey) return;
    windowKey = key;
    faces = [];
    var h = Math.floor(size / 2);
    var ccx = Math.round(target[0] / (CHUNK * CELL));
    var ccz = Math.round(target[2] / (CHUNK * CELL));
    for (var z = -1; z <= 1; z++) {
      for (var x = -1; x <= 1; x++) {
        var cx = ccx + x;
        var cz = ccz + z;
        if (mode === 'fixed' && (cx < -h || cx > size - 1 - h || cz < -h || cz > size - 1 - h)) continue;
        var k = seed + ':' + cx + ':' + cz;
        if (!chunks[k]) chunks[k] = genChunk(seed, cx, cz);
        faces = faces.concat(chunks[k].faces);
      }
    }
    var hud = el('w-hud');
    if (hud) hud.textContent = 'seed ' + seed + ' · ' + mode + (mode === 'fixed' ? ' ' + size + '×' + size : '');
    var coords = el('w-coords');
    if (coords) coords.textContent = 'x ' + Math.round(target[0]) + ' · z ' + Math.round(target[2]) + ' · ' + faces.length + ' faces';
  }

  function frame() {
    if (!opened) return;
    var now = performance.now();
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;

    var speed = 14 * dt;
    var fwd = [Math.sin(cam.yaw), 0, Math.cos(cam.yaw)];
    var right = [-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)];
    var mx = 0, mz = 0;
    if (keys.w || keys.arrowup) { mx -= fwd[0]; mz -= fwd[2]; }
    if (keys.s || keys.arrowdown) { mx += fwd[0]; mz += fwd[2]; }
    if (keys.a || keys.arrowleft) { mx += right[0]; mz += right[2]; }
    if (keys.d || keys.arrowright) { mx -= right[0]; mz -= right[2]; }
    if (mx || mz) {
      target[0] += mx * speed;
      target[2] += mz * speed;
      if (mode === 'fixed') {
        var lim = size * CHUNK * CELL / 2 - CELL;
        target[0] = Math.max(-lim, Math.min(lim, target[0]));
        target[2] = Math.max(-lim, Math.min(lim, target[2]));
      }
      rebuild();
    }

    cam.render(faces, target);
    var coords = el('w-coords');
    if (coords) coords.textContent = 'x ' + Math.round(target[0]) + ' · z ' + Math.round(target[2]) + ' · ' + faces.length + ' faces';
  }

  function start() {
    if (timer) return;
    last = performance.now();
    rebuild();
    timer = setInterval(frame, 33);
  }

  function openWorld() {
    canvas = el('t-canvas');
    cam = new Camera(canvas);
    cam.yaw = 0.7;
    cam.pitch = 0.42;
    cam.dist = 34;
    target = [0, 3, 0];
    seed = Number((el('w-seed') || {}).value) || 1337;
    mode = 'infinite';
    size = 3;
    chunks = {};
    windowKey = '';
    opened = true;
    var drawer = el('tdrawer');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('tscrim').hidden = false;
    document.body.classList.add('no-scroll');
    paintModeUI();
    start();
    drawer.focus({ preventScroll: true });
  }

  function closeWorld() {
    opened = false;
    if (timer) clearInterval(timer);
    timer = null;
    var drawer = el('tdrawer');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('tscrim').hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function paintModeUI() {
    var btns = document.querySelectorAll('#w-mode button');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('is-on', btns[i].dataset.mode === mode);
    var wrap = el('w-size-wrap');
    if (wrap) wrap.hidden = mode !== 'fixed';
    var sv = el('w-size-v');
    if (sv) sv.textContent = size;
    var si = el('w-size');
    if (si) si.value = size;
  }

  function buildCard() {
    var grid = el('three-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var card = document.createElement('article');
    card.className = 'card voxel-card';
    card.innerHTML =
      '<div class="card__stage"><canvas width="640" height="360" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:#8fbfd6"><i class="dot" style="--c:#8fbfd6"></i>WFC</span><span class="badge badge--dur">CITY</span></div>' +
      '</div>' +
      '<div class="card__body"><h3 class="card__name">WFC City</h3><p class="card__id">infinite-city</p>' +
      '<p class="card__tags"><span>wave function collapse</span><span>walkable</span></p></div>';
    grid.appendChild(card);
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Open the WFC city viewer');
    card.addEventListener('click', openWorld);
    card.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openWorld(); }
    });

    var c = card.querySelector('canvas');
    var preview = new Camera(c);
    var previewFaces = genChunk(4242, 0, 0).faces;
    preview.pitch = 0.5;
    preview.dist = 40;
    preview.render(previewFaces, [0, 2, 0]);

    var count = el('three-count');
    if (count) count.textContent = '1 world · infinite city';
    var rail = el('nav-3d-count');
    if (rail) rail.textContent = '1';
  }

  function wire() {
    var close = el('t-close');
    if (close) close.addEventListener('click', closeWorld);
    var scrim = el('tscrim');
    if (scrim) scrim.addEventListener('click', closeWorld);

    var modeBox = el('w-mode');
    if (modeBox) {
      var btns = modeBox.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
          mode = this.dataset.mode;
          windowKey = '';
          target = [0, 3, 0];
          paintModeUI();
          rebuild();
        });
      }
    }

    var seedInput = el('w-seed');
    if (seedInput) seedInput.addEventListener('change', function () {
      seed = Number(this.value) || 1337;
      chunks = {};
      windowKey = '';
      rebuild();
    });
    var random = el('w-random');
    if (random) random.addEventListener('click', function () {
      seed = Math.floor(Math.random() * 1e6);
      if (seedInput) seedInput.value = seed;
      chunks = {};
      windowKey = '';
      rebuild();
    });
    var sizeInput = el('w-size');
    if (sizeInput) sizeInput.addEventListener('input', function () {
      size = Number(this.value);
      windowKey = '';
      target = [0, 3, 0];
      paintModeUI();
      rebuild();
    });

    function applyCanvasSize(big) {
      var cv2 = el('t-canvas');
      if (!cv2) return;
      cv2.width = big ? 1600 : 960;
      cv2.height = big ? 900 : 540;
      if (cam) {
        cam.scale = cv2.width / W;
        if (faces.length) cam.render(faces, target);
      }
    }

    var fullBtn = el('w-full');
    if (fullBtn) fullBtn.addEventListener('click', function () {
      var prev = document.querySelector('#tdrawer .drawer__preview');
      if (!prev) return;
      if (prev.classList.contains('is-fullscreen')) {
        prev.classList.remove('is-fullscreen');
        applyCanvasSize(false);
      } else {
        prev.classList.add('is-fullscreen');
        applyCanvasSize(true);
      }
    });

    var cv = el('t-canvas');
    if (cv) {
      cv.addEventListener('pointerdown', function (ev) {
        dragging = true;
        dx0 = ev.clientX; dy0 = ev.clientY;
        cv.setPointerCapture(ev.pointerId);
      });
      cv.addEventListener('pointermove', function (ev) {
        if (!dragging) return;
        cam.yaw -= (ev.clientX - dx0) * 0.008;
        cam.pitch = Math.max(0.12, Math.min(1.2, cam.pitch + (ev.clientY - dy0) * 0.005));
        dx0 = ev.clientX; dy0 = ev.clientY;
      });
      var up = function (ev) { dragging = false; try { cv.releasePointerCapture(ev.pointerId); } catch (e) {} };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        cam.dist = Math.max(14, Math.min(70, cam.dist * (ev.deltaY > 0 ? 1.08 : 0.92)));
      }, { passive: false });
    }

    document.addEventListener('keydown', function (ev) {
      if (!opened) return;
      var k = ev.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) {
        keys[k] = 1;
        ev.preventDefault();
      }
      if (ev.key === 'Escape') {
        var prev = document.querySelector('#tdrawer .drawer__preview');
        if (document.fullscreenElement) return;
        if (prev && prev.classList.contains('is-fullscreen')) {
          prev.classList.remove('is-fullscreen');
          applyCanvasSize(false);
          return;
        }
        closeWorld();
      }
    });
    document.addEventListener('keyup', function (ev) { keys[ev.key.toLowerCase()] = 0; });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    buildCard();
    wire();
  }

  function setActive(on) {
    if (on) mount();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (location.hash === '#/3d') {
      setActive(true);
      if (window.ASSETBOOK && window.ASSETBOOK.setView) window.ASSETBOOK.setView('3d');
    }
  });

  window.BuildLab = { mount: mount, setActive: setActive, open: openWorld };
})();
