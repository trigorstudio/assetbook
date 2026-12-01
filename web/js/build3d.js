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
    if (!p.noGround) ground(m, rnd, pal);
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
    if (!p.noGround) ground(m, rnd, pal);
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
    if (!p.noGround) ground(m, rnd, pal);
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
    if (!p.noGround) ground(m, rnd, pal);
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

  function miniHouse(m, x, z, y, size, rnd) {
    var pal = PAL.house;
    var w = size, d = size * 0.86, h = size * 0.78;
    var wall = shade(pal.stone, 0.94 + rnd() * 0.12);
    box(m, x - w / 2, y, z - d / 2, w, h, d, wall);
    var roofCol = shade(pal.roof, 0.9 + rnd() * 0.25);
    gable(m, x - w / 2 - 0.22, y + h, z - d / 2 - 0.18, w + 0.44, d + 0.36, size * 0.62, roofCol);
    box(m, x - 0.28, y, z + d / 2 - 0.02, 0.56, 1.0, 0.08, '#6b4a2c');
    box(m, x - w * 0.28, y + h * 0.45, z + d / 2 + 0.01, 0.34, 0.34, 0.06, '#b7d9e4');
    if (rnd() < 0.55) box(m, x + w * 0.22, y + h + size * 0.3, z - d * 0.15, 0.3, size * 0.7, 0.3, pal.stone2);
  }

  var STYLE = {
    tower: { road: '#2f3136', walk: '#a7adb2', curb: '#d9dee0', lane: '#e8e6d8', glass: '#9fd6e8', wall: '#c4ccd2', roof: '#7c858c', lamp: '#bfe9ff' },
    castle: { road: '#46413a', walk: '#b9ac93', curb: '#d8c9ac', lane: '#e2d7b8', glass: '#a9c9d5', wall: '#b7a98d', roof: '#6b5a49', lamp: '#ffd48a' },
    temple: { road: '#5a5348', walk: '#d3c8ad', curb: '#eadcb4', lane: '#efe4c6', glass: '#b7d9e4', wall: '#d9cfad', roof: '#4e918a', lamp: '#ffe6b0' },
    house: { road: '#4d483f', walk: '#c0b7a2', curb: '#ded3ba', lane: '#e8ddc2', glass: '#a3c9d6', wall: '#d8c5a0', roof: '#a4553f', lamp: '#ffd48a' }
  };

  function buildLevel(type, opts) {
    var pal = PAL[type];
    var sty = STYLE[type] || STYLE.castle;
    var rnd = rng(opts.seed + 91);
    var m = mesh();
    var N = 9, cell = 2.3;
    var cellRoad = {};

    // --- WFC over 16 road masks (N/E/S/W connectors) -----------------------
    function open(mask, dir) { return (mask & (1 << dir)) ? 1 : 0; }
    function opposite(dir) { return (dir + 2) % 4; }
    function compatible(a, b, dir) { return open(a, dir) === open(b, opposite(dir)); }

    var weights = [];
    for (var mask = 0; mask < 16; mask++) {
      var bits = 0;
      for (var b = 0; b < 4; b++) if (mask & (1 << b)) bits++;
      weights.push(bits === 0 ? 0.07 : bits === 1 ? 0.22 : bits === 2 ? 1.7 : bits === 3 ? 0.9 : 0.55);
    }

    var dom = [];
    for (var z0 = 0; z0 < N; z0++) {
      var row = [];
      for (var x0 = 0; x0 < N; x0++) {
        var optsM = [];
        for (var mi = 0; mi < 16; mi++) optsM.push(mi);
        row.push(optsM);
      }
      dom.push(row);
    }
    for (var xi = 0; xi < N; xi++) {
      dom[0][xi] = dom[0][xi].filter(function (v) { return !open(v, 0); });
      dom[N - 1][xi] = dom[N - 1][xi].filter(function (v) { return !open(v, 2); });
    }
    for (var zi = 0; zi < N; zi++) {
      dom[zi][0] = dom[zi][0].filter(function (v) { return !open(v, 3); });
      dom[zi][N - 1] = dom[zi][N - 1].filter(function (v) { return !open(v, 1); });
    }

    function collapse(cx2, cz2, value) {
      dom[cz2][cx2] = [value];
      var stack = [[cx2, cz2]];
      var guard = 0;
      while (stack.length && guard++ < 6000) {
        var c = stack.pop();
        var cx3 = c[0], cz3 = c[1];
        var val = dom[cz3][cx3][0];
        var dirs = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]];
        for (var di = 0; di < dirs.length; di++) {
          var nx = cx3 + dirs[di][0], nz = cz3 + dirs[di][1], d = dirs[di][2];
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

    var mid = N >> 1;
    for (var ai = 0; ai < N; ai++) {
      dom[mid][ai] = [10];
      dom[ai][mid] = [5];
    }
    dom[mid][mid] = [15];

    var guard2 = 0;
    while (guard2++ < 800) {
      var best = null, bestLen = 17;
      for (var sz = 0; sz < N; sz++) {
        for (var sx = 0; sx < N; sx++) {
          var l = dom[sz][sx].length;
          if (l > 1 && l < bestLen) { bestLen = l; best = [sx, sz]; }
        }
      }
      if (!best) break;
      var bx = best[0], bz = best[1];
      var list = dom[bz][bx];
      var tot = 0;
      for (var li = 0; li < list.length; li++) tot += weights[list[li]];
      var pick = rnd() * tot, acc = 0, chosen = list[0];
      for (var lj = 0; lj < list.length; lj++) {
        acc += weights[list[lj]];
        if (pick <= acc) { chosen = list[lj]; break; }
      }
      collapse(bx, bz, chosen);
    }

    for (var cz4 = 0; cz4 < N; cz4++) {
      for (var cx4 = 0; cx4 < N; cx4++) cellRoad[cz4 * N + cx4] = dom[cz4][cx4][0];
    }
    if (cellRoad[mid * N + mid] === 0) {
      dom[mid][mid] = [15];
      cellRoad[mid * N + mid] = 15;
    }
    function isRoad(x, z) {
      if (x < 0 || z < 0 || x >= N || z >= N) return false;
      return cellRoad[z * N + x] > 0;
    }
    function roadDir(x, z) {
      var dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      for (var d = 0; d < 4; d++) if (isRoad(x + dirs[d][0], z + dirs[d][1])) return d;
      return -1;
    }

    // --- base plate --------------------------------------------------------
    box(m, -N * cell / 2, -0.35, -N * cell / 2, N * cell, 0.35, N * cell, sty.walk, 'ground');

    var roads = 0, buildings = 0, parks = 0, floorsTotal = 0, bridges = 0, cars = 0, lamps = 0;
    var houseWalls = ['#e3d3ac', '#d7c6a4', '#cfd8c4', '#e0c6b1', '#d9c3a0'];

    function building(wx, wz, w, d, floors, faceDir, y0) {
      var H = floors * 2.15;
      var wall = type === 'house' ? houseWalls[Math.floor(rnd() * houseWalls.length)] : sty.wall;
      wall = shade(wall, 0.94 + rnd() * 0.12);

      box(m, wx - w / 2 - 0.16, y0, wz - d / 2 - 0.16, w + 0.32, 0.35, d + 0.32, pal.stone2);
      var by = y0 + 0.35;
      box(m, wx - w / 2, by, wz - d / 2, w, H, d, wall);

      // glass bands + mullions on every floor
      for (var f = 0; f < floors; f++) {
        var wy = by + 0.85 + f * 2.15;
        box(m, wx - w / 2 + 0.18, wy, wz - d / 2 - 0.02, w - 0.36, 0.85, 0.06, sty.glass);
        box(m, wx - w / 2 + 0.18, wy, wz + d / 2 - 0.04, w - 0.36, 0.85, 0.06, shade(sty.glass, 0.9));
        box(m, wx - w / 2 - 0.02, wy, wz - d / 2 + 0.18, 0.06, 0.85, d - 0.36, shade(sty.glass, 0.95));
        box(m, wx + w / 2 - 0.04, wy, wz - d / 2 + 0.18, 0.06, 0.85, d - 0.36, shade(sty.glass, 0.85));
        if (type === 'tower' && f % 2 === 1) {
          box(m, wx - w / 2 - 0.22, wy - 0.1, wz - d / 2 - 0.1, w + 0.44, 0.12, d + 0.44, pal.trim);
        }
      }
      // vertical mullions on the road-facing face
      var mulls = Math.max(2, Math.round(w / 0.8));
      for (var mm = 1; mm < mulls; mm++) {
        var mx = wx - w / 2 + (mm / mulls) * w;
        if (faceDir === 1 || faceDir === 3) box(m, faceDir === 1 ? wx + w / 2 : wx - w / 2 - 0.04, by, wz - d / 2 + 0.1, 0.06, H, d - 0.2, pal.trim);
        else box(m, mx - 0.03, by, faceDir === 2 ? wz + d / 2 : wz - d / 2 - 0.04, 0.06, H, 0.06, pal.trim);
      }

      // door
      if (faceDir === 2) box(m, wx - 0.45, y0, wz + d / 2 + 0.01, 0.9, 2.0, 0.1, '#4f3a24');
      else if (faceDir === 0) box(m, wx - 0.45, y0, wz - d / 2 - 0.08, 0.9, 2.0, 0.1, '#4f3a24');

      // roof
      var topY = by + H;
      if (type === 'house') {
        gable(m, wx - w / 2 - 0.28, topY, wz - d / 2 - 0.22, w + 0.56, d + 0.44, 0.85 + w * 0.1, pal.roof);
        if (rnd() < 0.6) box(m, wx + w * 0.18, topY + 0.3, wz - d * 0.1, 0.35, 0.9, 0.35, pal.stone2);
      } else if (type === 'temple') {
        var cols = Math.max(2, Math.round(w / 0.85));
        for (var c = 0; c < cols; c++) {
          var cxp = wx - w / 2 + 0.2 + c * ((w - 0.4) / Math.max(1, cols - 1));
          if (faceDir === 2) box(m, cxp - 0.12, y0, wz + d / 2 + 0.4, 0.24, H, 0.24, pal.trim);
          else if (faceDir === 0) box(m, cxp - 0.12, y0, wz - d / 2 - 0.4, 0.24, H, 0.24, pal.trim);
        }
        box(m, wx - w / 2 - 0.3, topY, wz - d / 2 - 0.3, w + 0.6, 0.4, d + 0.6, pal.trim);
        gable(m, wx - w / 2 - 0.45, topY + 0.4, wz - d / 2 - 0.35, w + 0.9, d + 0.7, 0.95, pal.roof);
      } else {
        box(m, wx - w / 2 - 0.12, topY, wz - d / 2 - 0.12, w + 0.24, 0.25, d + 0.24, pal.roof);
        var t = 0.3;
        var n = Math.max(2, Math.round(w / 1.0));
        for (var mx2 = 0; mx2 < n; mx2++) {
          box(m, wx - w / 2 + (mx2 / n) * w, topY + 0.25, wz - d / 2, t, t, t, pal.stone2);
          box(m, wx - w / 2 + (mx2 / n) * w, topY + 0.25, wz + d / 2 - t, t, t, t, pal.stone2);
        }
        // rooftop details
        box(m, wx - w * 0.2, topY + 0.25, wz - d * 0.15, w * 0.3, 0.4, d * 0.3, pal.stone2);
        box(m, wx + w * 0.15, topY + 0.25, wz + d * 0.2, 0.18, 1.1, 0.18, pal.trim);
        if (type === 'tower' && floors >= 5) {
          var uw = w * 0.58, ud = d * 0.58, uH = 2.2;
          box(m, wx - uw / 2, topY + 0.25, wz - ud / 2, uw, uH, ud, shade(wall, 1.04));
          box(m, wx - uw / 2 + 0.1, topY + 0.8, wz - ud / 2 - 0.02, uw - 0.2, 0.7, 0.05, sty.glass);
          box(m, wx - uw / 2 - 0.1, topY + 0.25 + uH, wz - ud / 2 - 0.1, uw + 0.2, 0.18, ud + 0.2, pal.roof);
        }
        if (type === 'castle' && floors >= 4) {
          box(m, wx + w / 2 - 0.5, y0, wz - d / 2 - 0.25, 0.75, H + 1.5, 0.75, pal.stone);
          pyramid(m, wx + w / 2 - 0.56, wz - d / 2 - 0.31, y0 + H + 1.5, 0.87, 0.87, 1.1, pal.roof);
        }
      }
    }

    for (var z2 = 0; z2 < N; z2++) {
      for (var x2 = 0; x2 < N; x2++) {
        var wx = (x2 - (N - 1) / 2) * cell;
        var wz = (z2 - (N - 1) / 2) * cell;
        var mask = cellRoad[z2 * N + x2];

        if (mask > 0) {
          face(m, [
            [wx - cell / 2, 0.02, wz + cell / 2],
            [wx + cell / 2, 0.02, wz + cell / 2],
            [wx + cell / 2, 0.02, wz - cell / 2],
            [wx - cell / 2, 0.02, wz - cell / 2]
          ], sty.road);

          // lane dashes
          if (mask & (1 | 4)) {
            for (var dz = -0.6; dz <= 0.6; dz += 0.6) box(m, wx - 0.22, 0.03, wz + dz - 0.04, 0.44, 0.02, 0.08, sty.lane);
          }
          if (mask & (2 | 8)) {
            for (var dx = -0.6; dx <= 0.6; dx += 0.6) box(m, wx + dx - 0.04, 0.03, wz - 0.22, 0.08, 0.02, 0.44, sty.lane);
          }
          // curbs
          if (!isRoad(x2, z2 + 1)) box(m, wx - cell / 2, 0.02, wz + cell / 2 - 0.1, cell, 0.12, 0.1, sty.curb);
          if (!isRoad(x2, z2 - 1)) box(m, wx - cell / 2, 0.02, wz - cell / 2, cell, 0.12, 0.1, sty.curb);
          if (!isRoad(x2 + 1, z2)) box(m, wx + cell / 2 - 0.1, 0.02, wz - cell / 2, 0.1, 0.12, cell, sty.curb);
          if (!isRoad(x2 - 1, z2)) box(m, wx - cell / 2, 0.02, wz - cell / 2, 0.1, 0.12, cell, sty.curb);

          // parked car
          if (rnd() < 0.16) {
            var horiz = (mask & 2) || (mask & 8);
            var cw = horiz ? 0.95 : 0.5, cd = horiz ? 0.5 : 0.95;
            var carCol = ['#c96a4a', '#4a7fb5', '#d8c05a', '#777f86', '#8f4f9e'][Math.floor(rnd() * 5)];
            box(m, wx - cw / 2, 0.05, wz - cd / 2, cw, 0.38, cd, carCol);
            box(m, wx - cw / 2 + 0.12, 0.43, wz - cd / 2 + 0.1, cw - 0.24, 0.22, cd - 0.2, '#2b3036');
            cars++;
          }

          // footbridges over straight streets
          if ((mask === 5 || mask === 10) && rnd() < 0.1) {
            var bh = 3.3;
            if (mask === 5) {
              box(m, wx - cell * 0.55, bh, wz - 0.36, cell * 1.1, 0.2, 0.72, pal.trim);
              box(m, wx - cell * 0.55, bh + 0.2, wz - 0.42, cell * 1.1, 0.4, 0.06, pal.stone2);
              box(m, wx - cell * 0.55, bh + 0.2, wz + 0.36, cell * 1.1, 0.4, 0.06, pal.stone2);
            } else {
              box(m, wx - 0.36, bh, wz - cell * 0.55, 0.72, 0.2, cell * 1.1, pal.trim);
              box(m, wx - 0.42, bh + 0.2, wz - cell * 0.55, 0.06, 0.4, cell * 1.1, pal.stone2);
              box(m, wx + 0.36, bh + 0.2, wz - cell * 0.55, 0.06, 0.4, cell * 1.1, pal.stone2);
            }
            bridges++;
          }
          roads++;
          continue;
        }

        // raised sidewalk block
        box(m, wx - cell / 2, 0.02, wz - cell / 2, cell, 0.12, cell, sty.walk);
        var dir = roadDir(x2, z2);

        if (dir < 0 && rnd() < 0.16) {
          face(m, [
            [wx - cell / 2 + 0.05, 0.145, wz + cell / 2 - 0.05],
            [wx + cell / 2 - 0.05, 0.145, wz + cell / 2 - 0.05],
            [wx + cell / 2 - 0.05, 0.145, wz - cell / 2 + 0.05],
            [wx - cell / 2 + 0.05, 0.145, wz - cell / 2 + 0.05]
          ], shade(pal.grass, 0.95 + rnd() * 0.08));
          box(m, wx - 0.1, 0.14, wz - 0.1, 0.2, 1.0, 0.2, '#6b4a2f');
          box(m, wx - 0.45, 1.1, wz - 0.45, 0.9, 0.55, 0.9, '#4f7f45');
          parks++;
          continue;
        }

        // street lamp + planter on the sidewalk
        if (dir >= 0 && rnd() < 0.28) {
          var lx = wx + (rnd() < 0.5 ? -cell * 0.32 : cell * 0.32);
          var lz = wz + (rnd() < 0.5 ? -cell * 0.32 : cell * 0.32);
          box(m, lx - 0.05, 0.14, lz - 0.05, 0.1, 2.1, 0.1, '#4a4238');
          box(m, lx - 0.16, 2.24, lz - 0.16, 0.32, 0.18, 0.32, sty.lamp);
          lamps++;
        } else if (dir >= 0 && rnd() < 0.14) {
          box(m, wx - 0.28, 0.14, wz - 0.28, 0.56, 0.25, 0.56, pal.stone2);
          box(m, wx - 0.4, 0.4, wz - 0.4, 0.8, 0.6, 0.8, '#557f43');
        }

        if (dir < 0) dir = 2;
        var nd = Math.max(Math.abs(x2 - mid), Math.abs(z2 - mid));
        var bias = Math.max(0, 2 - Math.floor(nd / 2));
        var floors = 1 + Math.round((fbm2(makePerlin(opts.seed + 7), x2 * 0.4, z2 * 0.4) * 0.5 + 0.5) * opts.floors * 0.5) + bias;
        if (type === 'tower') floors += 1;
        floors = Math.max(1, Math.min(9, floors));
        building(wx, wz, cell * 0.62, cell * 0.62, floors, dir, 0.14);
        buildings++;
        floorsTotal += floors;
      }
    }

    var kindName = type === 'temple' ? 'Temple' : type === 'castle' ? 'Castle' : type === 'tower' ? 'Tower' : 'House';
    return {
      m: m,
      fit: N * cell * 0.82,
      level: true,
      kind: 'city',
      kindName: kindName,
      viewPitch: 0.48,
      elements: { roads: roads, buildings: buildings, parks: parks, lamps: lamps, cars: cars, bridges: bridges }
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
    if (lay) lay.textContent = params.mode === 'perlin' ? ((model.kindName || 'City') + ' city · ' + ((model.elements && model.elements.buildings) || 0) + ' buildings') : 'Simple';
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
