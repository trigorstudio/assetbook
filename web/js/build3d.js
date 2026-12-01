/* ASSET BOOK · procedural 3D buildings
   Castles, temples, houses and towers assembled from coherent module sets.
   Rendered with a tiny painter's-algorithm 3D engine on Canvas 2D. No deps. */
(function () {
  'use strict';

  var W = 640, H = 360;

  /* ---------------------------------------------------------------- rng -- */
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

  function css(c) {
    return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
  }

  function shade(hex, f) {
    var c = rgb(hex);
    return 'rgb(' + Math.min(255, c[0] * f | 0) + ',' + Math.min(255, c[1] * f | 0) + ',' + Math.min(255, c[2] * f | 0) + ')';
  }

  /* -------------------------------------------------------------- model -- */
  function mesh() { return { faces: [], bounds: null }; }

  function track(m, pts) {
    if (!m.bounds) m.bounds = { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9, minZ: 1e9, maxZ: -1e9 };
    var b = m.bounds;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (p[0] < b.minX) b.minX = p[0];
      if (p[0] > b.maxX) b.maxX = p[0];
      if (p[1] < b.minY) b.minY = p[1];
      if (p[1] > b.maxY) b.maxY = p[1];
      if (p[2] < b.minZ) b.minZ = p[2];
      if (p[2] > b.maxZ) b.maxZ = p[2];
    }
  }

  function face(m, v, color, tag) {
    if (typeof color === 'string' && color.charAt(0) === '#') color = shade(color, 1);
    m.faces.push({ v: v, c: color, tag: tag || null });
    track(m, v);
    return m;
  }

  function box(m, x, y, z, w, h, d, color, tag) {
    var x1 = x + w, y1 = y + h, z1 = z + d;
    var v = [
      [x, y, z], [x1, y, z], [x1, y1, z], [x, y1, z],
      [x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]
    ];
    face(m, [v[4], v[5], v[6], v[7]], color, tag);           // +z
    face(m, [v[1], v[0], v[3], v[2]], shade(color, 0.92), tag); // -z
    face(m, [v[5], v[1], v[2], v[6]], shade(color, 0.86), tag); // +x
    face(m, [v[0], v[4], v[7], v[3]], shade(color, 0.80), tag); // -x
    face(m, [v[3], v[7], v[6], v[2]], shade(color, 1.06), tag); // +y
    face(m, [v[0], v[1], v[5], v[4]], shade(color, 0.62), tag); // -y
    return m;
  }

  // triangular prism / gable roof: ridge along X
  function gable(m, x, y, z, w, d, h, color) {
    var x1 = x + w, z1 = z + d, zc = z + d / 2, y1 = y + h;
    face(m, [[x, y, z1], [x1, y, z1], [x1, y1, zc], [x, y1, zc]], shade(color, 1.02));
    face(m, [[x1, y, z], [x, y, z], [x, y1, zc], [x1, y1, zc]], shade(color, 0.84));
    face(m, [[x, y, z], [x, y, z1], [x, y1, zc]], shade(color, 0.74));
    face(m, [[x1, y, z1], [x1, y, z], [x1, y1, zc]], shade(color, 0.9));
    return m;
  }

  // pyramid roof: 4-sided hip
  function pyramid(m, x, y, z, w, d, h, color) {
    var x1 = x + w, z1 = z + d, xc = x + w / 2, zc = z + d / 2, y1 = y + h;
    face(m, [[x, y, z1], [x1, y, z1], [xc, y1, zc]], shade(color, 1.0));
    face(m, [[x1, y, z], [x, y, z], [xc, y1, zc]], shade(color, 0.82));
    face(m, [[x, y, z], [x, y, z1], [xc, y1, zc]], shade(color, 0.74));
    face(m, [[x1, y, z1], [x1, y, z], [xc, y1, zc]], shade(color, 0.9));
    return m;
  }

  function cyl(m, cx, y, cz, r, h, sides, color) {
    for (var s = 0; s < sides; s++) {
      var a0 = (s / sides) * Math.PI * 2;
      var a1 = ((s + 1) / sides) * Math.PI * 2;
      var p0 = [cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r];
      var p1 = [cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r];
      face(m, [p0, p1, [p1[0], y + h, p1[2]], [p0[0], y + h, p0[2]]], shade(color, 0.8 + 0.18 * Math.cos(a0)));
    }
    // cap
    var capVerts = [];
    for (var i = 0; i < sides; i++) {
      var a = (i / sides) * Math.PI * 2;
      capVerts.push([cx + Math.cos(a) * r, y + h, cz + Math.sin(a) * r]);
    }
    face(m, capVerts, shade(color, 1.06));
    return m;
  }

  /* ----------------------------------------------------------- palettes -- */
  var PAL = {
    castle: { stone: '#b7a98d', stone2: '#9a8c70', trim: '#d9c9a4', roof: '#6b5a49', accent: '#4f9d95', path: '#c7b492', grass: '#78985c' },
    temple: { stone: '#d9cfad', stone2: '#b9ab86', trim: '#eadcb4', roof: '#4e918a', accent: '#2f6f6a', path: '#d6c69f', grass: '#82a166' },
    house:  { stone: '#d8c5a0', stone2: '#b49d76', trim: '#6f4a2f', roof: '#a4553f', accent: '#e3bd7c', path: '#c9b690', grass: '#7c9b5e' },
    tower:  { stone: '#c7d1d7', stone2: '#9aa6ae', trim: '#eef4f6', roof: '#6a777f', accent: '#a9d9e8', path: '#c2bcae', grass: '#7c9b5e' }
  };

  /* ------------------------------------------------------------- ground -- */
  function ground(m, rnd, pal) {
    box(m, -28, -0.5, -28, 56, 0.5, 56, pal.grass, 'ground');
    // scattered flat stones so the ground is not a perfect plate
    for (var i = 0; i < 6; i++) {
      var gx = -18 + rnd() * 36, gz = -18 + rnd() * 36;
      box(m, gx, 0.0, gz, 1 + rnd() * 2, 0.06, 0.8 + rnd() * 1.6, shade(pal.grass, 0.94), 'ground');
    }
  }

  function path(m, rnd, x, z0, z1, width, color) {
    var z = z0;
    while (z < z1) {
      var len = Math.min(1.0, z1 - z);
      var zz = z + len * 0.94;
      var c = shade(color, 1.0 + rnd() * 0.06);
      // flat quad instead of a box: no self-overlap on the ground
      face(m, [
        [x - width / 2, 0.18, zz],
        [x + width / 2, 0.18, zz],
        [x + width / 2, 0.18, z],
        [x - width / 2, 0.18, z]
      ], c);
      z += 1.1;
    }
  }

  function steps(m, cx, z, width, rise, count, color) {
    for (var i = 0; i < count; i++) {
      box(m, cx - width / 2 + i * 0.18, 0, z + i * 0.55, width - i * 0.36, rise * (count - i), 0.6, shade(color, 0.9 + i * 0.02));
    }
  }

  function crenellations(m, x, y, z, w, d, size, color) {
    var t = size;
    var n = Math.max(2, Math.round(w / (t * 2)));
    for (var i = 0; i < n; i++) {
      box(m, x + (i / n) * w, y, z, t, t, t, color);
      box(m, x + (i / n) * w, y, z + d - t, t, t, t, color);
    }
    var nd = Math.max(2, Math.round(d / (t * 2)));
    for (var j = 0; j < nd; j++) {
      box(m, x, y, z + (j / nd) * d, t, t, t, color);
      box(m, x + w - t, y, z + (j / nd) * d, t, t, t, color);
    }
  }

  function windowGrid(m, x, y, z, w, h, rows, cols, color) {
    var ww = w / (cols * 2.5), hh = h / (rows * 3.0);
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var wx = x + w * (0.18 + c * (0.64 / Math.max(1, cols - 1)));
        var wy = y + h * (0.16 + r * (0.68 / Math.max(1, rows - 1)));
        box(m, wx - ww / 2, wy, z, ww, hh, 0.1, color);
      }
    }
  }

  /* -------------------------------------------------------------- perlin -- */
  function makePerlin(seed) {
    var r = rng(seed);
    var perm = [];
    for (var i = 0; i < 256; i++) perm[i] = i;
    for (var j = 255; j > 0; j--) {
      var k = Math.floor(r() * (j + 1));
      var t = perm[j]; perm[j] = perm[k]; perm[k] = t;
    }
    var p = perm.concat(perm);
    function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    function lerp2(a, b, t) { return a + (b - a) * t; }
    function grad(h, x, y) {
      switch (h & 3) {
        case 0: return x + y;
        case 1: return -x + y;
        case 2: return x - y;
        default: return -x - y;
      }
    }
    return function (x, y) {
      var X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
      var xf = x - Math.floor(x), yf = y - Math.floor(y);
      var u = fade(xf), v = fade(yf);
      var aa = p[p[X] + Y], ab = p[p[X] + Y + 1];
      var ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
      return lerp2(
        lerp2(grad(aa, xf, yf), grad(ba, xf - 1, yf), u),
        lerp2(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u),
        v
      );
    };
  }

  function fbm2(noise, x, y) {
    var v = 0, amp = 0.5, f = 1;
    for (var o = 0; o < 3; o++) {
      v += noise(x * f, y * f) * amp;
      f *= 2;
      amp *= 0.5;
    }
    return v;
  }

  /* --------------------------------------------------------------- house -- */
  function house(p, rnd) {
    var pal = PAL.house, m = mesh();
    ground(m, rnd, pal);
    var w = p.width, d = p.depth, f = p.floors;
    var bodyH = 1.4 + f * 2.1;
    var wall = shade(pal.stone, 0.98 + rnd() * 0.05);

    box(m, -w / 2 - 0.2, 0, -d / 2 - 0.2, w + 0.4, 0.45, d + 0.4, pal.stone2);
    box(m, -w / 2, 0.45, -d / 2, w, bodyH, d, wall);

    // corner timber posts
    box(m, -w / 2, 0.45, d / 2 - 0.18, 0.32, bodyH, 0.32, pal.trim);
    box(m, w / 2 - 0.32, 0.45, d / 2 - 0.18, 0.32, bodyH, 0.32, pal.trim);

    // windows (front + back), door on the front
    var rows = Math.max(1, f), cols = Math.max(2, Math.round(w / 2.2));
    if (p.detail > 1) {
      windowGrid(m, -w / 2, 1.2, d / 2 + 0.02, w, bodyH - 1.3, rows, cols, '#b7d9e4');
      windowGrid(m, -w / 2, 1.2, -d / 2 - 0.12, w, bodyH - 1.3, rows, cols, '#a3c9d6');
    }
    box(m, -0.85, 0.45, d / 2 - 0.05, 1.7, 2.2, 0.16, pal.trim);
    box(m, -0.55, 0.9, d / 2 + 0.1, 1.1, 1.7, 0.06, '#8a5a33');

    // roof + chimney
    var roofH = 1.4 + Math.min(1.8, w * 0.12);
    gable(m, -w / 2 - 0.55, 0.45 + bodyH, -d / 2 - 0.55, w + 1.1, d + 1.1, roofH, pal.roof);
    if (p.detail > 2) {
      var chx = w / 2 - 1.4;
      box(m, chx, 0.45 + bodyH + roofH * 0.4, -0.5, 0.7, roofH * 1.1, 0.7, pal.stone2);
    }

    steps(m, 0, d / 2 + 0.5, 2.0, 0.16, 2, pal.stone2);
    if (!p.inLevel) path(m, rnd, 0, d / 2 + 1.6, d / 2 + 8.5, 1.5, pal.path);

    // fence posts when detailed
    var fence = 0;
    if (p.detail > 4) {
      for (var i = 0; i < 6; i++) {
        var fx = -w / 2 - 2 + i * 1.2;
        box(m, fx, 0, d / 2 + 2.5, 0.18, 0.9, 0.18, pal.trim);
        fence++;
      }
    }
    return { m: m, elements: { walls: 1, roofs: 1, windows: rows * cols * 2, props: fence + 2, path: 1 } };
  }

  /* -------------------------------------------------------------- castle -- */
  function castle(p, rnd) {
    var pal = PAL.castle, m = mesh();
    ground(m, rnd, pal);
    var w = p.width, d = p.depth, f = p.floors;
    var wallH = 1.4 + f * 1.9;
    var tw = 2.2 + p.detail * 0.05, th = wallH + 1.6;

    // curtain walls with a gate gap at the front
    box(m, -w / 2, 0, -d / 2 - 0.4, w, wallH * 0.82, 0.8, pal.stone);
    box(m, -w / 2 - 0.4, 0, -d / 2, 0.8, wallH * 0.82, d, pal.stone);
    box(m, w / 2 - 0.4, 0, -d / 2, 0.8, wallH * 0.82, d, pal.stone);
    box(m, -w / 2, 0, d / 2 - 0.4, w * 0.28, wallH * 0.82, 0.8, pal.stone);
    box(m, w / 2 - w * 0.28, 0, d / 2 - 0.4, w * 0.28, wallH * 0.82, 0.8, pal.stone);
    crenellations(m, -w / 2, wallH * 0.82, -d / 2 - 0.4, w, 0.8, 0.42, pal.stone2);

    // gate arch frame
    box(m, -1.1, 0, d / 2 - 0.5, 2.2, 2.4, 0.9, pal.trim);
    box(m, -0.7, 0.05, d / 2 - 0.08, 1.4, 2.0, 0.12, '#7a5632');

    // corner towers
    var towers = [[-w / 2 + 0.4, -d / 2 + 0.4], [w / 2 - 0.4, -d / 2 + 0.4], [-w / 2 + 0.4, d / 2 - 0.4], [w / 2 - 0.4, d / 2 - 0.4]];
    for (var t = 0; t < towers.length; t++) {
      var tx = towers[t][0], tz = towers[t][1];
      box(m, tx - tw / 2, 0, tz - tw / 2, tw, th, tw, t === 2 ? shade(pal.stone, 0.97) : pal.stone);
      crenellations(m, tx - tw / 2, th, tz - tw / 2, tw, tw, 0.3, pal.stone2);
      if (p.detail > 3 && t < 2) {
        box(m, tx - 0.06, th, tz - 0.06, 0.12, 1.6, 0.12, pal.trim);
        box(m, tx + 0.06, th + 1.2, tz - 0.06, 1.2, 0.6, 0.06, pal.accent);
      }
    }

    // central keep
    var kw = Math.max(3, w * 0.34), kd = Math.max(3, d * 0.34), kh = th + f * 0.55;
    box(m, -kw / 2, 0, -kd / 2, kw, kh, kd, shade(pal.stone, 1.02));
    crenellations(m, -kw / 2, kh, -kd / 2, kw, kd, 0.34, pal.stone2);
    windowGrid(m, -kw / 2, kh * 0.32, kd / 2 + 0.02, kw, kh * 0.5, Math.max(1, f - 1), 2, '#a9c9d5');
    box(m, -0.65, 0, kd / 2 - 0.02, 1.3, 2.1, 0.1, '#7a5632');

    steps(m, 0, d / 2 + 0.5, 2.2, 0.15, 2, pal.stone2);
    if (!p.inLevel) path(m, rnd, 0, d / 2 + 1.4, d / 2 + 9, 1.6, pal.path);

    return { m: m, elements: { walls: 5, roofs: 4, towers: 4, windows: f * 2, props: 2, path: 1 } };
  }

  /* -------------------------------------------------------------- temple -- */
  function temple(p, rnd) {
    var pal = PAL.temple, m = mesh();
    ground(m, rnd, pal);
    var w = p.width, d = p.depth, f = p.floors;

    // stepped platform
    var tiers = 2 + Math.min(2, Math.round(p.detail / 4));
    for (var i = 0; i < tiers; i++) {
      var inset = i * 0.55;
      box(m, -w / 2 - 1.2 + inset, i * 0.45, -d / 2 - 1.2 + inset, w + 2.4 - inset * 2, 0.45, d + 2.4 - inset * 2, i % 2 ? pal.stone2 : pal.stone);
    }
    var baseY = tiers * 0.45;

    // cella
    var cw = w * 0.55, cd = d * 0.6, ch = 2.2 + f * 1.25;
    box(m, -cw / 2, baseY, -cd / 2, cw, ch, cd, shade(pal.stone, 0.99));
    box(m, -0.9, baseY, cd / 2 - 0.04, 1.8, ch * 0.6, 0.12, '#8a5a33');

    // colonnade around the cella
    var cols = Math.max(2, Math.round(w / 1.6));
    for (var c = 0; c < cols; c++) {
      var cx = -w / 2 + 0.6 + (c / Math.max(1, cols - 1)) * (w - 1.2);
      box(m, cx - 0.22, baseY, d / 2 - 0.6, 0.44, ch, 0.44, pal.stone);
      box(m, cx - 0.22, baseY, -d / 2 + 0.16, 0.44, ch, 0.44, pal.stone);
    }
    for (var s = 0; s < Math.max(2, Math.round(d / 2)); s++) {
      var cz = -d / 2 + 0.6 + (s / Math.max(1, Math.round(d / 2) - 1)) * (d - 1.2);
      box(m, -w / 2 + 0.16, baseY, cz - 0.22, 0.44, ch, 0.44, pal.stone);
      box(m, w / 2 - 0.6, baseY, cz - 0.22, 0.44, ch, 0.44, pal.stone);
    }

    // entablature + pediments
    box(m, -w / 2 - 0.5, baseY + ch, -d / 2 - 0.5, w + 1.0, 0.6, d + 1.0, pal.trim);
    var roofH = 1.5 + Math.min(1.4, d * 0.1);
    gable(m, -w / 2 - 1.0, baseY + ch + 0.6, -d / 2 - 0.5, w + 2.0, d + 1.0, roofH, pal.roof);

    // wide stairs at the front
    steps(m, 0, d / 2 + 1.3, 4.2, 0.2, Math.max(2, tiers), pal.stone2);
    if (!p.inLevel) path(m, rnd, 0, d / 2 + 2.2, d / 2 + 9, 2.0, pal.path);

    // braziers
    if (p.detail > 3) {
      box(m, -2.6, 0, d / 2 + 2.6, 0.5, 1.0, 0.5, pal.stone2);
      box(m, 2.1, 0, d / 2 + 2.6, 0.5, 1.0, 0.5, pal.stone2);
    }

    return { m: m, elements: { walls: 1, roofs: 1, columns: cols * 2 + 4, props: 2, path: 1 } };
  }

  /* --------------------------------------------------------------- tower -- */
  function tower(p, rnd) {
    var pal = PAL.tower, m = mesh();
    ground(m, rnd, pal);
    var w = p.width * 0.9, d = p.depth * 0.9, f = p.floors;
    var fh = 2.0;

    // podium
    box(m, -w / 2 - 1.4, 0, -d / 2 - 1.4, w + 2.8, 1.1, d + 2.8, pal.stone2);
    box(m, -w / 2 - 0.9, 1.1, -d / 2 - 0.9, w + 1.8, 0.25, d + 1.8, pal.trim);

    // shaft
    var total = f * fh;
    box(m, -w / 2, 1.35, -d / 2, w, total, d, shade(pal.stone, 0.98));

    // window bands + balcony ledges
    var bands = Math.max(1, f);
    for (var b = 0; b < bands; b++) {
      var y = 1.35 + 0.6 + b * fh;
      box(m, -w / 2 + 0.3, y, d / 2 + 0.01, w - 0.6, 0.9, 0.08, pal.accent);
      box(m, -w / 2 + 0.3, y, -d / 2 - 0.09, w - 0.6, 0.9, 0.08, shade(pal.accent, 0.85));
      if (b % 3 === 2 && p.detail > 2) {
        box(m, -w / 2 - 0.5, y + 1.2, -d / 2 - 0.5, w + 1.0, 0.18, d + 1.0, pal.trim);
      }
    }

    // vertical mullions
    var mull = Math.max(2, Math.round(w / 1.6));
    for (var i = 0; i < mull; i++) {
      var mx = -w / 2 + (i / Math.max(1, mull - 1)) * w;
      box(m, mx - 0.12, 1.35, d / 2, 0.24, total, 0.12, pal.trim);
    }

    // entrance canopy + path
    box(m, -1.4, 0, d / 2 + 0.4, 2.8, 0.25, 1.6, pal.roof);
    box(m, -1.2, 0, d / 2 + 0.3, 0.22, 1.0, 0.22, pal.trim);
    box(m, 0.98, 0, d / 2 + 0.3, 0.22, 1.0, 0.22, pal.trim);
    box(m, -0.9, 0.9, d / 2 + 0.02, 1.8, 2.0, 0.1, '#b9e4ef');
    steps(m, 0, d / 2 + 1.4, 2.6, 0.14, 2, pal.stone2);
    if (!p.inLevel) path(m, rnd, 0, d / 2 + 2.4, d / 2 + 9, 1.8, pal.path);

    // parapet + antenna
    var top = 1.35 + total;
    crenellations(m, -w / 2, top, -d / 2, w, d, 0.28, pal.stone2);
    if (p.detail > 2) {
      box(m, -0.08, top, -0.08, 0.16, 2.6, 0.16, pal.trim);
      box(m, -0.5, top + 2.4, -0.02, 1.0, 0.08, 0.08, pal.accent);
    }

    return { m: m, elements: { walls: 1, roofs: 1, windows: f * mull, props: 3, path: 1 } };
  }

  var GEN = { house: house, castle: castle, temple: temple, tower: tower };

  var TYPES = [
    { id: 'castle', name: 'Castle', desc: 'Keep, curtain walls, four corner towers, gate and approach path.', accent: '#c9b48a' },
    { id: 'temple', name: 'Temple', desc: 'Stepped platform, colonnade, entablature and pediment roof.', accent: '#7fd7c4' },
    { id: 'house', name: 'House', desc: 'Timber-framed body, gable roof, chimney and garden path.', accent: '#e0a373' },
    { id: 'tower', name: 'Tower / Office', desc: 'Stacked floors, glass bands, balconies and a parapet roof.', accent: '#8fbfd6' }
  ];

  var DEFAULTS = { house: { width: 7, depth: 6, floors: 2 }, castle: { width: 11, depth: 9, floors: 2 }, temple: { width: 10, depth: 8, floors: 2 }, tower: { width: 6, depth: 6, floors: 6 } };

  /* ------------------------------------------------------------- perlin level -- */
  var T_ROAD = 0, T_GRASS = 1, T_TREE = 2, T_ROCK = 3, T_LAMP = 4;
  var RULES = [
    [0, 1, 4],       // road: road, grass, lamp
    [0, 1, 2, 3, 4], // grass: anything
    [2, 1],          // tree: tree, grass
    [3, 1],          // rock: rock, grass
    [4, 0, 1]        // lamp: lamp, road, grass
  ];

  function compat(a, b) {
    return RULES[a].indexOf(b) >= 0 && RULES[b].indexOf(a) >= 0;
  }

  function mergeModel(dst, src, dy) {
      for (var i = 0; i < src.faces.length; i++) {
        var f = src.faces[i];
        var v = [];
        for (var k = 0; k < f.v.length; k++) v.push([f.v[k][0], f.v[k][1] + dy, f.v[k][2]]);
        face(dst, v, f.c, f.tag);
      }
    }

    /* Perlin massing + WFC module layout for the building itself */
    function buildPerlinMass(type, opts) {
      var pal = PAL[type];
      var rnd = rng(opts.seed + 53);
      var noise = makePerlin(opts.seed + 211);
      var GX = Math.max(4, Math.min(7, Math.round(opts.width / 1.7)));
      var GZ = Math.max(4, Math.min(7, Math.round(opts.depth / 1.7)));
      var BC = 1.35;
      var floorH = 1.9;
      var m = mesh();

      // footprint from Perlin, with a guaranteed solid core
      var mask = [], heights = [], levels = [];
      var cxg = (GX - 1) / 2, czg = (GZ - 1) / 2;
      for (var z = 0; z < GZ; z++) {
        var mr = [], hr = [], lr = [];
        for (var x = 0; x < GX; x++) {
          var dx = (x - cxg) / Math.max(1, cxg), dz = (z - czg) / Math.max(1, czg);
          var ellipse = dx * dx + dz * dz;
          var f = fbm2(noise, x * 0.62 + 4.7, z * 0.62 + 9.1);
          var solid = ellipse <= 1.15 && (f > -0.16 || ellipse < 0.35);
          if (Math.abs(x - cxg) <= 1 && Math.abs(z - czg) <= 1) solid = true;
          mr.push(solid);
          var hf = fbm2(noise, x * 0.9 + 31.4, z * 0.9 + 17.2);
          var fl = 1 + Math.round((hf * 0.5 + 0.5) * (opts.floors - 1) * 0.6);
          fl = Math.max(1, Math.min(opts.floors + 1, fl));
          lr.push(fl);
          hr.push(1.2 + fl * floorH);
        }
        mask.push(mr); heights.push(hr); levels.push(lr);
      }

      // WFC over the footprint: solid roof block / open courtyard / tower
      var SOLID = 0, COURT = 1, TWR = 2;
      var M_RULES = [[0, 1, 2], [1, 0], [2, 0]];
      function mCompat(a, b) { return M_RULES[a].indexOf(b) >= 0 && M_RULES[b].indexOf(a) >= 0; }

      var dom = [], isEdge = [];
      for (var z2 = 0; z2 < GZ; z2++) {
        var dr = [], er = [];
        for (var x2 = 0; x2 < GX; x2++) {
          var edge = false;
          if (mask[z2][x2]) {
            if (x2 === 0 || z2 === 0 || x2 === GX - 1 || z2 === GZ - 1) edge = true;
            else if (!mask[z2 - 1][x2] || !mask[z2 + 1][x2] || !mask[z2][x2 - 1] || !mask[z2][x2 + 1]) edge = true;
          }
          er.push(edge);
          if (!mask[z2][x2]) dr.push([]);
          else if (edge) dr.push([SOLID, TWR]);
          else dr.push([SOLID, COURT]);
        }
        dom.push(dr);
        isEdge.push(er);
      }
      dom[Math.floor(GZ / 2)][Math.floor(GX / 2)] = [SOLID];

      var guard = 0;
      while (guard++ < 3000) {
        var best = null, bl = 9;
        for (var gz = 0; gz < GZ; gz++) {
          for (var gx = 0; gx < GX; gx++) {
            var l = dom[gz][gx].length;
            if (l > 1 && l < bl) { bl = l; best = [gx, gz]; }
          }
        }
        if (!best) break;
        var px = best[0], pz = best[1];
        var options = dom[pz][px];
        var w = { 0: 0.6, 1: 0.33, 2: 0.07 };
        var tot = 0;
        for (var oi = 0; oi < options.length; oi++) tot += w[options[oi]];
        var pick = rnd() * tot, acc = 0, chosen = options[0];
        for (var oj = 0; oj < options.length; oj++) {
          acc += w[options[oj]];
          if (pick <= acc) { chosen = options[oj]; break; }
        }
        dom[pz][px] = [chosen];

        var nb = [[px - 1, pz], [px + 1, pz], [px, pz - 1], [px, pz + 1]];
        for (var ni = 0; ni < nb.length; ni++) {
          var nx = nb[ni][0], nz = nb[ni][1];
          if (nx < 0 || nz < 0 || nx >= GX || nz >= GZ) continue;
          if (dom[nz][nx].length <= 1) continue;
          var keep = [];
          for (var fi = 0; fi < dom[nz][nx].length; fi++) {
            if (mCompat(chosen, dom[nz][nx][fi])) keep.push(dom[nz][nx][fi]);
          }
          if (keep.length) dom[nz][nx] = keep;
        }
      }

      // render blocks
      var counts = { blocks: 0, courtyards: 0, towers: 0, roofs: 0 };
      var doorX = 0, doorZ = null, doorCellZ = -1;

      for (var bz = 0; bz < GZ; bz++) {
        for (var bx = 0; bx < GX; bx++) {
          if (!mask[bz][bx]) continue;
          var wx = (bx - cxg) * BC;
          var wz = (bz - czg) * BC;
          var tile = dom[bz][bx][0];
          var h = heights[bz][bx];

          if (tile === COURT) {
            face(m, [
              [wx - BC / 2, 0.14, wz + BC / 2],
              [wx + BC / 2, 0.14, wz + BC / 2],
              [wx + BC / 2, 0.14, wz - BC / 2],
              [wx - BC / 2, 0.14, wz - BC / 2]
            ], pal.path);
            counts.courtyards++;
            if (opts.detail > 5) {
              box(m, wx - 0.12, 0.14, wz - 0.12, 0.24, 1.0, 0.24, '#6b4a2f');
              box(m, wx - 0.5, 0.14 + 0.95, wz - 0.5, 1.0, 0.45, 1.0, '#4f7f45');
            }
            continue;
          }

          var isTower = tile === TWR;
          if (isTower) h += BC * 1.6;
          box(m, wx - BC / 2, 0, wz - BC / 2, BC, h, BC, pal.stone);
          counts.blocks++;
          if (isTower) counts.towers++;

          // roof
          if (type === 'house' && !isTower) {
            pyramid(m, wx - BC / 2 - 0.1, wz - BC / 2 - 0.1, h + 0.45, BC + 0.2, BC + 0.2, 0.8, pal.roof);
          } else if (isTower) {
            pyramid(m, wx - BC / 2 - 0.05, wz - BC / 2 - 0.05, h + 0.45, BC + 0.1, BC + 0.1, 1.5, pal.roof);
          } else {
            box(m, wx - BC / 2 - 0.06, h + 0.45, wz - BC / 2 - 0.06, BC + 0.12, 0.16, BC + 0.12, pal.roof);
            counts.roofs++;
            if (type === 'castle' && isEdge[bz][bx]) {
              box(m, wx - BC / 2, h + 0.61, wz + BC / 2 - 0.24, 0.38, 0.4, 0.38, pal.stone2);
              box(m, wx + BC / 2 - 0.38, h + 0.61, wz + BC / 2 - 0.24, 0.38, 0.4, 0.38, pal.stone2);
            } else if (type === 'temple') {
              box(m, wx - 0.16, h + 0.61, wz - 0.16, 0.32, 1.6, 0.32, pal.trim);
            } else if (type === 'tower' && isEdge[bz][bx] && rnd() < 0.4) {
              box(m, wx - 0.07, h + 0.61, wz - 0.07, 0.14, 1.8, 0.14, pal.trim);
            }
          }

          // windows on outward faces
          if (opts.detail > 1 && dom[bz][bx].length === 1) {
            var glass = '#b7d9e4';
            var rows = Math.max(1, Math.round(h / 3.2));
            for (var r = 0; r < rows; r++) {
              var wy = 1.6 + r * 2.1;
              if (wy + 0.6 > h) break;
              if (bz === GZ - 1 || !mask[bz + 1][bx]) box(m, wx - 0.32, wy, wz + BC / 2 + 0.01, 0.64, 0.62, 0.06, glass);
              if (bz === 0 || !mask[bz - 1][bx]) box(m, wx - 0.32, wy, wz - BC / 2 - 0.06, 0.64, 0.62, 0.06, glass);
              if (bx === 0 || !mask[bz][bx - 1]) box(m, wx - BC / 2 - 0.06, wy, wz - 0.32, 0.06, 0.62, 0.64, glass);
              if (bx === GX - 1 || !mask[bz][bx + 1]) box(m, wx + BC / 2 + 0.01, wy, wz - 0.32, 0.06, 0.62, 0.64, glass);
            }
          }

          // remember the southern solid cell for the door
          if (isEdge[bz][bx] && bz > doorCellZ && !(bz === GZ - 1 && false)) {
            doorCellZ = bz;
            doorX = wx;
            doorZ = wz + BC / 2;
          }
        }
      }

      if (doorZ === null) {
        doorZ = BC / 2;
        doorX = 0;
      }
      box(m, doorX - 0.6, 0, doorZ + 0.01, 1.2, 2.1, 0.1, '#6b4a2f');

      return { m: m, doorX: doorX, doorZ: doorZ, elements: counts, half: (Math.max(GX, GZ) * BC) / 2 };
    }

  function buildLevel(type, opts) {
    var roomy = type === 'castle' || type === 'temple';
    return roomy ? buildRoomLevel(type, opts) : buildBiomeLevel(type, opts);
  }

  /* ---------------------------------------------------------- room level -- */
  function buildRoomLevel(type, opts) {
    var pal = PAL[type];
    var rnd = rng(opts.seed + 91);
    var N = Math.max(12, Math.min(22, 12 + Math.round(opts.width * 0.6)));
    var cell = 1.25;
    var m = mesh();
    var floorMap = [], wallH = 1.15;

    for (var z0 = 0; z0 < N; z0++) {
      var fr = [];
      for (var x0 = 0; x0 < N; x0++) fr.push(false);
      floorMap.push(fr);
    }

    // BSP rooms
    var rooms = [];
    (function split(x, z, w, h, depth) {
      if (depth <= 0 || w < 6 || h < 6) { rooms.push({ x: x, z: z, w: w, h: h }); return; }
      if (w >= h) {
        var cut = 3 + Math.floor(rnd() * (w - 5));
        if (cut < 3 || w - cut < 3) { rooms.push({ x: x, z: z, w: w, h: h }); return; }
        split(x, z, cut, h, depth - 1);
        split(x + cut, z, w - cut, h, depth - 1);
      } else {
        var cutz = 3 + Math.floor(rnd() * (h - 5));
        if (cutz < 3 || h - cutz < 3) { rooms.push({ x: x, z: z, w: w, h: h }); return; }
        split(x, z, w, cutz, depth - 1);
        split(x, z + cutz, w, h - cutz, depth - 1);
      }
    })(0, 0, N, N, 3);

    rooms.forEach(function (r) {
      for (var z = r.z + 1; z < r.z + r.h - 1; z++) {
        for (var x = r.x + 1; x < r.x + r.w - 1; x++) floorMap[z][x] = true;
      }
    });

    function carve(x, z) {
      if (x > 0 && z > 0 && x < N - 1 && z < N - 1) floorMap[z][x] = true;
    }
    function carveCorridor(a, b) {
      var x = a.x, z = a.z;
      while (x !== b.x) { carve(x, z); x += x < b.x ? 1 : -1; }
      while (z !== b.z) { carve(x, z); z += z < b.z ? 1 : -1; }
    }
    for (var ri = 1; ri < rooms.length; ri++) {
      var A = rooms[ri - 1], B = rooms[ri];
      carveCorridor(
        { x: A.x + (A.w >> 1), z: A.z + (A.h >> 1) },
        { x: B.x + (B.w >> 1), z: B.z + (B.h >> 1) }
      );
    }

    var floorCount = 0, pillarCount = 0, torchCount = 0;
    var floorCol = pal.path, wallCol = pal.stone, trimCol = pal.trim;

    // floor tiles
    for (var z1 = 0; z1 < N; z1++) {
      for (var x1 = 0; x1 < N; x1++) {
        if (!floorMap[z1][x1]) continue;
        var wx = (x1 - (N - 1) / 2) * cell;
        var wz = (z1 - (N - 1) / 2) * cell;
        var c = shade(floorCol, 0.94 + (x1 + z1) % 2 * 0.06);
        face(m, [
          [wx - cell / 2, 0.03, wz + cell / 2],
          [wx + cell / 2, 0.03, wz + cell / 2],
          [wx + cell / 2, 0.03, wz - cell / 2],
          [wx - cell / 2, 0.03, wz - cell / 2]
        ], c);
        floorCount++;
      }
    }

    // walls on every floor/non-floor edge
    for (var z2 = 0; z2 < N; z2++) {
      for (var x2 = 0; x2 < N; x2++) {
        if (!floorMap[z2][x2]) continue;
        var wx2 = (x2 - (N - 1) / 2) * cell;
        var wz2 = (z2 - (N - 1) / 2) * cell;
        if (z2 === 0 || !floorMap[z2 - 1][x2]) box(m, wx2 - cell / 2, 0.03, wz2 - cell / 2 - 0.08, cell, wallH, 0.16, wallCol);
        if (z2 === N - 1 || !floorMap[z2 + 1][x2]) box(m, wx2 - cell / 2, 0.03, wz2 + cell / 2 - 0.08, cell, wallH, 0.16, wallCol);
        if (x2 === 0 || !floorMap[z2][x2 - 1]) box(m, wx2 - cell / 2 - 0.08, 0.03, wz2 - cell / 2, 0.16, wallH, cell, wallCol);
        if (x2 === N - 1 || !floorMap[z2][x2 + 1]) box(m, wx2 + cell / 2 - 0.08, 0.03, wz2 - cell / 2, 0.16, wallH, cell, wallCol);
      }
    }

    // pillars inside larger rooms, torches along walls
    rooms.forEach(function (r) {
      var rw = r.w - 2, rh = r.h - 2;
      if (rw >= 4 && rh >= 4) {
        var px = r.x + 2, pz = r.z + 2;
        [[px, pz], [px + rw - 3, pz], [px, pz + rh - 3], [px + rw - 3, pz + rh - 3]].forEach(function (pp) {
          if (!floorMap[pp[1]] || !floorMap[pp[1]][pp[0]]) return;
          var wx3 = (pp[0] - (N - 1) / 2) * cell;
          var wz3 = (pp[1] - (N - 1) / 2) * cell;
          box(m, wx3 - 0.16, 0.03, wz3 - 0.16, 0.32, wallH + 0.25, 0.32, trimCol);
          pillarCount++;
        });
      }
      for (var tz = r.z + 2; tz < r.z + r.h - 2; tz += 3) {
        for (var tx = r.x + 2; tx < r.x + r.w - 2; tx += 4) {
          if (!floorMap[tz] || !floorMap[tz][tx]) continue;
          if ((tx + tz) % 5 !== 0) continue;
          var wx4 = (tx - (N - 1) / 2) * cell;
          var wz4 = (tz - (N - 1) / 2) * cell;
          box(m, wx4 - 0.05, 0.03, wz4 - 0.05, 0.1, 1.15, 0.1, '#4a4238');
          box(m, wx4 - 0.14, 1.18, wz4 - 0.14, 0.28, 0.22, 0.28, '#ffd48a');
          torchCount++;
          if (opts.detail > 5) {
            box(m, wx4 - 0.24, 1.45, wz4 - 0.02, 0.48, 0.06, 0.06, trimCol);
          }
        }
      }
    });

    // south entrance: carve an opening and add steps
    var entranceX = Math.floor(N / 2), entranceZ = -1;
    for (var ez = N - 1; ez >= 0; ez--) {
      if (floorMap[ez] && floorMap[ez][entranceX]) { entranceZ = ez; break; }
    }
    if (entranceZ >= 0) {
      var ex = (entranceX - (N - 1) / 2) * cell;
      var ez2 = (entranceZ - (N - 1) / 2) * cell + cell / 2;
      box(m, ex - 0.6, 0.03, ez2 - 0.02, 1.2, 1.9, 0.12, '#5d4226', 'ground');
      box(m, ex - 0.9, 0, ez2 + 0.2, 1.8, 0.18, 0.7, trimCol);
    }

    var size = N * cell;
    return {
      m: m,
      fit: size * 0.72,
      level: true,
      kind: 'room',
      viewPitch: 0.95,
      elements: { rooms: rooms.length, floor: floorCount, pillars: pillarCount, torches: torchCount }
    };
  }

  /* --------------------------------------------------------- biome level -- */
  function buildBiomeLevel(type, opts) {
    var pal = PAL[type];
    var rnd = rng(opts.seed + 71);
    var N = Math.max(12, Math.min(22, 12 + Math.round(opts.width * 0.6)));
    var cell = 1.3;
    var m = mesh();
    var noise = makePerlin(opts.seed + 23);
    var moist = makePerlin(opts.seed + 41);

    var WATER = 0, SAND = 1, GRASS = 2, ROCK = 3, PATH = 4;
    var tiles = [];
    for (var z = 0; z < N; z++) {
      var row = [];
      for (var x = 0; x < N; x++) {
        var h = fbm2(noise, x * 0.22 + 5, z * 0.22 + 2);
        var mo = fbm2(moist, x * 0.18 + 11, z * 0.18 + 7);
        var t = h < -0.28 ? WATER : h < -0.12 ? SAND : h > 0.34 ? ROCK : GRASS;
        if (t === GRASS && mo < -0.35) t = SAND;
        row.push(t);
      }
      tiles.push(row);
    }

    // main path from the centre to the south edge
    var cx0 = Math.floor(N / 2);
    for (var pz = cx0; pz < N; pz++) {
      var jitter = Math.round(Math.sin(pz * 0.7) * 1.2);
      var px = Math.max(1, Math.min(N - 2, cx0 + jitter));
      if (tiles[pz][px] === WATER) tiles[pz][px] = SAND;
      tiles[pz][px] = PATH;
    }

    var counts = { water: 0, grass: 0, sand: 0, rock: 0, trees: 0, rocks: 0, reeds: 0 };
    var colors = { 0: '#2f7f9e', 1: '#d9c393', 2: '#6f9a4f', 3: '#8d8f8a', 4: '#c9b08a' };

    for (var z2 = 0; z2 < N; z2++) {
      for (var x2 = 0; x2 < N; x2++) {
        var tile = tiles[z2][x2];
        if (tile === WATER) counts.water++;
        else if (tile === GRASS) counts.grass++;
        else if (tile === SAND) counts.sand++;
        else if (tile === ROCK) counts.rock++;

        var wx = (x2 - (N - 1) / 2) * cell;
        var wz = (z2 - (N - 1) / 2) * cell;
        var col = shade(colors[tile], 0.95 + ((x2 * 7 + z2 * 3) % 5) * 0.015);
        var y = tile === WATER ? 0.01 : 0.04;
        face(m, [
          [wx - cell / 2, y, wz + cell / 2],
          [wx + cell / 2, y, wz + cell / 2],
          [wx + cell / 2, y, wz - cell / 2],
          [wx - cell / 2, y, wz - cell / 2]
        ], col);

        // props with simple biome constraints (no trees in water/on paths, etc.)
        if (tile === GRASS && rnd() < 0.12 + opts.detail * 0.01 && !(x2 === cx0 && z2 > N * 0.5)) {
          box(m, wx - 0.1, 0.04, wz - 0.1, 0.2, 0.9, 0.2, '#6b4a2f');
          box(m, wx - 0.5, 0.9, wz - 0.5, 1.0, 0.55, 1.0, '#4f7f45');
          box(m, wx - 0.32, 1.4, wz - 0.32, 0.64, 0.4, 0.64, '#5d9450');
          counts.trees++;
        } else if (tile === ROCK && rnd() < 0.2) {
          box(m, wx - 0.25, 0.04, wz - 0.2, 0.5, 0.32, 0.4, '#8d8f8a');
          counts.rocks++;
        } else if (tile === SAND && rnd() < 0.1 + opts.detail * 0.005) {
          box(m, wx - 0.03, 0.04, wz - 0.03, 0.06, 0.8, 0.06, '#6f7f3f');
          counts.reeds++;
        }
      }
    }

    // stone plaza at the centre
    var plaza = 2;
    for (var pz2 = -plaza; pz2 <= plaza; pz2++) {
      for (var px2 = -plaza; px2 <= plaza; px2++) {
        var wx2 = px2 * cell, wz2 = pz2 * cell;
        face(m, [
          [wx2 - cell / 2, 0.06, wz2 + cell / 2],
          [wx2 + cell / 2, 0.06, wz2 + cell / 2],
          [wx2 + cell / 2, 0.06, wz2 - cell / 2],
          [wx2 - cell / 2, 0.06, wz2 - cell / 2]
        ], pal.stone2);
      }
    }

    var size = N * cell;
    return {
      m: m,
      fit: size * 0.74,
      level: true,
      kind: 'biome',
      viewPitch: 0.72,
      elements: { grass: counts.grass, sand: counts.sand, water: counts.water, rock: counts.rock, trees: counts.trees, rocks: counts.rocks, reeds: counts.reeds }
    };
  }

  function build(type, opts) {
    var t = null;
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === type) t = TYPES[i];
    if (!t) t = TYPES[0];
    var d = DEFAULTS[t.id];
    var params = {
      seed: opts.seed || 1,
      width: opts.width || d.width,
      depth: opts.depth || d.depth,
      floors: opts.floors || d.floors,
      detail: opts.detail === undefined ? 6 : opts.detail
    };
    var rnd = rng(params.seed);
    var res = GEN[t.id](params, rnd);
    res.params = params;
    res.type = t;
    var maxY = res.m.bounds ? res.m.bounds.maxY : 6;
    res.fit = Math.max(params.width + 3, params.depth + 3, maxY * 0.85);
    return res;
  }

  /* ------------------------------------------------------------ renderer -- */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  function Renderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = canvas.width / W;
    this.yaw = 0.65;
    this.pitch = 0.34;
    this.zoom = 1;
  }

  Renderer.prototype.camera = function (target, dist) {
    var cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    var dir = [Math.sin(this.yaw) * cp, sp, Math.cos(this.yaw) * cp];
    var pos = [target[0] + dir[0] * dist, target[1] + dir[1] * dist, target[2] + dir[2] * dist];
    var fwd = norm(sub(target, pos));
    var right = norm(cross(fwd, [0, 1, 0]));
    var up = cross(right, fwd);
    return { pos: pos, fwd: fwd, right: right, up: up };
  };

  Renderer.prototype.render = function (model, opts) {
    opts = opts || {};
    var ctx = this.ctx;
    var s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = true;

    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#16233a');
    sky.addColorStop(0.55, '#0d1726');
    sky.addColorStop(1, '#080d16');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    var sun = ctx.createRadialGradient(470, 64, 3, 470, 64, 90);
    sun.addColorStop(0, 'rgba(255,224,168,0.45)');
    sun.addColorStop(1, 'rgba(255,200,130,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,236,206,0.75)';
    ctx.beginPath();
    ctx.arc(470, 64, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(220,232,250,0.07)';
    for (var c = 0; c < 4; c++) {
      var cx = 40 + c * 160, cy = 52 + (c % 2) * 24;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 20, cy - 4, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    var b = model.m.bounds;
    var cx = (b.minX + b.maxX) / 2;
    var cz = (b.minZ + b.maxZ) / 2;
    var maxY = Math.max(3, b.maxY);
    var size = model.fit || Math.max(b.maxX - b.minX, b.maxZ - b.minZ, maxY * 1.2, 6);
    var target = [cx, maxY * 0.42, cz];
    var dist = (size * 2.0 + 5) / (opts.zoom || 1);
    var cam = this.camera(target, dist);
    var focal = 560;

    // ground shadow
    var gp = this.project([cx, 0.02, cz], cam, focal);
    if (gp) {
      var rr = size * 9 * (focal / dist) / s;
      ctx.beginPath();
      ctx.ellipse(gp[0], gp[1] + 2, Math.min(170, rr), Math.min(28, rr * 0.16), 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fill();
    }

    var light = norm([0.45, 0.95, 0.4]);
    var list = [];
    var base = [];
    for (var i = 0; i < model.m.faces.length; i++) {
      var f = model.m.faces[i];
      var n = norm(cross(sub(f.v[1], f.v[0]), sub(f.v[2], f.v[0])));
      var cen = [0, 0, 0];
      for (var k = 0; k < f.v.length; k++) {
        cen[0] += f.v[k][0]; cen[1] += f.v[k][1]; cen[2] += f.v[k][2];
      }
      cen[0] /= f.v.length; cen[1] /= f.v.length; cen[2] /= f.v.length;
      if (dot(n, sub(cam.pos, cen)) <= 0) continue;

      // camera-space polygon with near-plane clipping so big ground faces never vanish
      var poly = [], needClip = false;
      for (var p = 0; p < f.v.length; p++) {
        var cv = this.toCam(f.v[p], cam);
        poly.push(cv);
        if (cv[2] < 0.12) needClip = true;
      }
      if (needClip) poly = clipNear(poly);
      if (poly.length < 3) continue;

      var pts = [], depth = 0;
      for (var pp = 0; pp < poly.length; pp++) {
        var pr = this.projCam(poly[pp], focal);
        pts.push(pr);
        depth += pr[2];
      }
      var lit = 0.78 + 0.28 * Math.max(0, dot(n, light));
      if (!isFinite(lit)) lit = 0.8;
      var item = { pts: pts, depth: depth / poly.length, y: cen[1], color: f.c, lit: lit };
      if (f.tag === 'ground') base.push(item); else list.push(item);
    }
    base.sort(function (a, b) { return b.depth - a.depth; });
    list.sort(function (a, b) {
      if (Math.abs(a.depth - b.depth) < 0.25) return a.y - b.y;
      return b.depth - a.depth;
    });
    var ordered = base.concat(list);

    for (var q = 0; q < ordered.length; q++) {
      var it = ordered[q];
      // multiply stored rgb() colour by the lighting factor
      var mcol = it.color.match(/\d+(\.\d+)?/g);
      if (!mcol || mcol.length < 3) continue;
      var col = 'rgb(' + Math.min(255, mcol[0] * it.lit | 0) + ',' + Math.min(255, mcol[1] * it.lit | 0) + ',' + Math.min(255, mcol[2] * it.lit | 0) + ')';
      ctx.beginPath();
      ctx.moveTo(it.pts[0][0], it.pts[0][1]);
      for (var v = 1; v < it.pts.length; v++) ctx.lineTo(it.pts[v][0], it.pts[v][1]);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = 'rgba(12,14,18,0.18)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.0);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  };

  Renderer.prototype.project = function (p, cam, focal) {
    var d = sub(p, cam.pos);
    var x = dot(d, cam.right);
    var y = dot(d, cam.up);
    var z = dot(d, cam.fwd);
    if (z <= 0.08) return null;
    return [W / 2 + (x * focal) / z, H / 2 - (y * focal) / z, z];
  };

  Renderer.prototype.toCam = function (p, cam) {
    var d = sub(p, cam.pos);
    return [dot(d, cam.right), dot(d, cam.up), dot(d, cam.fwd)];
  };

  Renderer.prototype.projCam = function (c, focal) {
    var z = Math.max(0.12, c[2]);
    return [W / 2 + (c[0] * focal) / z, H / 2 - (c[1] * focal) / z, z];
  };

  function clipNear(poly) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length];
      var ain = a[2] >= 0.12, bin = b[2] >= 0.12;
      if (ain) out.push(a);
      if (ain !== bin) {
        var t = (0.12 - a[2]) / (b[2] - a[2]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.12]);
      }
    }
    return out;
  }

  /* ----------------------------------------------------------------- ui -- */
  var types = TYPES;
  var cards = [];
  var mounted = false;
  var active = false;
  var open = false;
  var currentType = null;
  var renderer = null;
  var params = null;
  var mode = 'simple';
  try { if (localStorage.getItem('assetbook:build3d:mode') === 'perlin') mode = 'perlin'; } catch (e) {}
  var seed = 1;
  var model = null;
  var raf = null;
  var last = 0;
  var lastRender = 0;
  var dragging = false;
  var dragX = 0, dragY = 0;

  function el(id) { return document.getElementById(id); }

  function renderCard(type) {
    var m = build(type.id, { seed: 1337 + type.id.length * 91, width: DEFAULTS[type.id].width, depth: DEFAULTS[type.id].depth, floors: DEFAULTS[type.id].floors, detail: 6 });
    return m;
  }

  function buildCards() {
    var grid = el('three-grid');
    if (!grid) return;
    grid.innerHTML = '';
    cards = [];
    types.forEach(function (t) {
      var card = document.createElement('article');
      card.className = 'card voxel-card';
      card.innerHTML =
        '<div class="card__stage"><canvas width="640" height="360" aria-hidden="true"></canvas>' +
          '<div class="card__badges"><span class="badge badge--cat" style="--c:' + t.accent + '"><i class="dot" style="--c:' + t.accent + '"></i>3D</span><span class="badge badge--dur">PROCEDURAL</span></div>' +
        '</div>' +
        '<div class="card__body"><h3 class="card__name">' + t.name + '</h3>' +
        '<p class="card__id">' + t.id + '</p>' +
        '<p class="card__tags"><span>procedural</span><span>modules</span><span>canvas 2d</span></p></div>';
      grid.appendChild(card);
      var canvas = card.querySelector('canvas');
      var r = new Renderer(canvas);
      r.yaw = 0.55 + Math.random() * 0.4;
      r.pitch = 0.33;
      var md = renderCard(t);
      r.render(md);
      cards.push({ type: t, renderer: r, model: md });
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', 'Open ' + t.name + ' generator');
      card.addEventListener('click', function () { openType(t.id); });
      card.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openType(t.id); }
      });
    });
    var count = el('three-count');
    if (count) count.textContent = types.length + ' generators · infinite variations';
    var rail = el('nav-3d-count');
    if (rail) rail.textContent = String(types.length);
  }

  function updateParamsUI() {
    if (!params) return;
    var set = function (id, val) { var e = el(id); if (e) e.textContent = val; };
    set('t-floors-v', params.floors);
    set('t-width-v', params.width);
    set('t-depth-v', params.depth);
    set('t-detail-v', params.detail);
    var fe = el('t-floors'); if (fe) fe.value = params.floors;
    var we = el('t-width'); if (we) we.value = params.width;
    var de = el('t-depth'); if (de) de.value = params.depth;
    var xe = el('t-detail'); if (xe) xe.value = params.detail;
    var modeBtns = document.querySelectorAll('#t-mode button');
    for (var mi = 0; mi < modeBtns.length; mi++) modeBtns[mi].classList.toggle('is-on', modeBtns[mi].dataset.mode === params.mode);
    var sd = el('t-seed'); if (sd) sd.textContent = 'seed ' + seed;
  }

  function rebuild() {
    if (!currentType || !renderer) return;
    var opts = { seed: seed, width: params.width, depth: params.depth, floors: params.floors, detail: params.detail };
    model = params.mode === 'perlin' ? buildLevel(currentType, opts) : build(currentType, opts);
    if (model.viewPitch) renderer.pitch = model.viewPitch;
    updateParamsUI();
    var f = el('t-elements');
    if (f && model.elements) {
      var parts = [];
      for (var k in model.elements) parts.push(model.elements[k] + ' ' + k);
      f.textContent = parts.join(' · ');
    }
    var lay = el('t-layout');
    if (lay) lay.textContent = params.mode === 'perlin' ? (model.kind === 'room' ? 'Room level · WFC' : 'Biome level · WFC') : 'Simple';
    renderer.render(model);
  }

  function openType(id) {
    var t = null;
    for (var i = 0; i < types.length; i++) if (types[i].id === id) t = types[i];
    if (!t) return;
    currentType = t.id;
    seed = (Date.now() % 100000) + Math.floor(Math.random() * 9999);
    var d = DEFAULTS[t.id];
    params = { floors: d.floors, width: d.width, depth: d.depth, detail: 6, mode: mode };
    var el2 = el('tdrawer');
    el('t-cat').textContent = 'PROCEDURAL 3D';
    el('t-name').textContent = t.name;
    el('t-desc').textContent = t.desc;
    var canvas = el('t-canvas');
    renderer = new Renderer(canvas);
    renderer.yaw = 0.6;
    renderer.pitch = 0.33;
    open = true;
    el2.classList.add('is-open');
    el2.setAttribute('aria-hidden', 'false');
    el('tscrim').hidden = false;
    document.body.classList.add('no-scroll');
    rebuild();
    el2.focus({ preventScroll: true });
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }

  function closeType() {
    if (!open) return;
    open = false;
    var el2 = el('tdrawer');
    el2.classList.remove('is-open');
    el2.setAttribute('aria-hidden', 'true');
    el('tscrim').hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function loop(now) {
    raf = null;
    if (!open) return;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (renderer && model && !dragging && now - lastRender > 33) {
      renderer.yaw += dt * 0.12;
      renderer.render(model);
      lastRender = now;
    }
    raf = requestAnimationFrame(loop);
  }

  function wire() {
    var close = el('t-close');
    if (close) close.addEventListener('click', closeType);
    var scrim = el('tscrim');
    if (scrim) scrim.addEventListener('click', closeType);
    var reroll = el('t-reroll');
    if (reroll) reroll.addEventListener('click', function () {
      seed = Math.floor(Math.random() * 1e9);
      rebuild();
    });
    var reset = el('t-reset');
    if (reset) reset.addEventListener('click', function () {
      var d = DEFAULTS[currentType];
      params = { floors: d.floors, width: d.width, depth: d.depth, detail: 6, mode: mode };
      rebuild();
    });
    var modeBox = el('t-mode');
    if (modeBox) {
      var modeBtns = modeBox.querySelectorAll('button');
      for (var mb = 0; mb < modeBtns.length; mb++) {
        modeBtns[mb].addEventListener('click', function () {
          var next = this.dataset.mode;
          if (next === params.mode) return;
          params.mode = next;
          mode = next;
          try { localStorage.setItem('assetbook:build3d:mode', mode); } catch (e) {}
          rebuild();
        });
      }
    }
    ['floors', 'width', 'depth', 'detail'].forEach(function (key) {
      var input = el('t-' + key);
      if (!input) return;
      input.addEventListener('input', function () {
        params[key] = Number(this.value);
        rebuild();
      });
    });

    var canvas = el('t-canvas');
    if (canvas) {
      canvas.addEventListener('pointerdown', function (ev) {
        dragging = true;
        dragX = ev.clientX;
        dragY = ev.clientY;
        canvas.setPointerCapture(ev.pointerId);
      });
      canvas.addEventListener('pointermove', function (ev) {
        if (!dragging) return;
        renderer.yaw -= (ev.clientX - dragX) * 0.01;
        renderer.pitch = Math.max(0.08, Math.min(1.15, renderer.pitch + (ev.clientY - dragY) * 0.006));
        dragX = ev.clientX;
        dragY = ev.clientY;
        renderer.render(model);
      });
      var up = function (ev) {
        dragging = false;
        try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
      };
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        renderer.zoom = Math.max(0.6, Math.min(2.2, renderer.zoom * (ev.deltaY > 0 ? 0.92 : 1.08)));
        renderer.render(model);
      }, { passive: false });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && open) closeType();
    });
  }

  function repaintCards() {
    for (var i = 0; i < cards.length; i++) cards[i].renderer.render(cards[i].model);
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    buildCards();
    wire();
    // Chrome can drop the initial paint of canvases built in a hidden view
    requestAnimationFrame(function () { requestAnimationFrame(repaintCards); });
    setTimeout(repaintCards, 120);
  }

  function setActive(on) {
    active = on;
    if (on) {
      mount();
      repaintCards();
      setTimeout(repaintCards, 120);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (location.hash === '#/3d') {
      setActive(true);
      if (window.ASSETBOOK && window.ASSETBOOK.setView) window.ASSETBOOK.setView('3d');
    }
  });

  window.BuildLab = { mount: mount, setActive: setActive, types: function () { return types; } };
})();
