/* ASSET BOOK · algorithm playground core
   Shared noise, texture access and isometric helpers for the Algorithms tab. */
(function () {
  'use strict';

  var ALGO = window.ALGO = window.ALGO || { types: [] };
  ALGO.register = function (t) { ALGO.types.push(t); };
  ALGO.byId = function (id) {
    for (var i = 0; i < ALGO.types.length; i++) if (ALGO.types[i].id === id) return ALGO.types[i];
    return null;
  };

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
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

  /* ----------------------------------------------------------------- noise -- */
  function permTable(seed) {
    var p = [];
    for (var i = 0; i < 256; i++) p[i] = i;
    var r = rng(seed);
    for (var j = 255; j > 0; j--) {
      var k = (r() * (j + 1)) | 0;
      var tmp = p[j]; p[j] = p[k]; p[k] = tmp;
    }
    var out = new Uint8Array(512);
    for (var m = 0; m < 512; m++) out[m] = p[m & 255];
    return out;
  }

  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function grad2(h, x, y) {
    switch (h & 3) {
      case 0: return x + y;
      case 1: return -x + y;
      case 2: return x - y;
      default: return -x - y;
    }
  }

  function makeNoise2(seed) {
    var p = permTable(seed);
    return function (x, y) {
      var xi = Math.floor(x), yi = Math.floor(y);
      var xf = x - xi, yf = y - yi;
      var X = xi & 255, Y = yi & 255;
      var u = fade(xf), v = fade(yf);
      var aa = p[p[X] + Y], ab = p[p[X] + Y + 1];
      var ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
      var x1 = lerp(grad2(aa, xf, yf), grad2(ba, xf - 1, yf), u);
      var x2 = lerp(grad2(ab, xf, yf - 1), grad2(bb, xf - 1, yf - 1), u);
      return lerp(x1, x2, v);
    };
  }

  function grad3(h, x, y, z) {
    switch (h & 7) {
      case 0: return x + y;
      case 1: return -x + y;
      case 2: return x - y;
      case 3: return -x - y;
      case 4: return x + z;
      case 5: return -x + z;
      case 6: return y + z;
      default: return -y + z;
    }
  }

  function makeNoise3(seed) {
    var p = permTable(seed);
    return function (x, y, z) {
      var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      var xf = x - xi, yf = y - yi, zf = z - zi;
      var X = xi & 255, Y = yi & 255, Z = zi & 255;
      var u = fade(xf), v = fade(yf), w = fade(zf);
      function g(ix, iy, iz, dx, dy, dz) { return grad3(p[p[p[ix] + iy] + iz], dx, dy, dz); }
      var x1 = lerp(g(X, Y, Z, xf, yf, zf), g(X + 1, Y, Z, xf - 1, yf, zf), u);
      var x2 = lerp(g(X, Y + 1, Z, xf, yf - 1, zf), g(X + 1, Y + 1, Z, xf - 1, yf - 1, zf), u);
      var x3 = lerp(g(X, Y, Z + 1, xf, yf, zf - 1), g(X + 1, Y, Z + 1, xf - 1, yf, zf - 1), u);
      var x4 = lerp(g(X, Y + 1, Z + 1, xf, yf - 1, zf - 1), g(X + 1, Y + 1, Z + 1, xf - 1, yf - 1, zf - 1), u);
      var y1 = lerp(x1, x2, v), y2 = lerp(x3, x4, v);
      return lerp(y1, y2, w);
    };
  }

  function fbm2(n, x, y, oct) {
    var sum = 0, amp = 0.55, freq = 1, norm = 0;
    for (var i = 0; i < oct; i++) {
      sum += n(x * freq, y * freq) * amp;
      norm += amp;
      freq *= 2; amp *= 0.5;
    }
    return sum / (norm || 1);
  }

  function fbm3(n, x, y, z, oct) {
    var sum = 0, amp = 0.55, freq = 1, norm = 0;
    for (var i = 0; i < oct; i++) {
      sum += n(x * freq, y * freq, z * freq) * amp;
      norm += amp;
      freq *= 2; amp *= 0.5;
    }
    return sum / (norm || 1);
  }

  /* -------------------------------------------------------------- textures -- */
  var faceCache = {};

  function face(id, side, frame) {
    var key = id + '|' + (side || 'top') + '|' + (frame || 0);
    if (faceCache[key]) return faceCache[key];
    var out = null;
    if (window.VoxelLab && window.VoxelLab.face) out = window.VoxelLab.face(id, side || 'top', frame || 0);
    if (!out) {
      var c = document.createElement('canvas');
      c.width = 16; c.height = 16;
      var g = c.getContext('2d');
      g.fillStyle = '#7d848c';
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(2, 2, 12, 12);
      out = c;
    }
    faceCache[key] = out;
    return out;
  }

  /* ------------------------------------------------------------------- iso -- */
  function texFace(ctx, tex, ox, oy, ux, uy, vx, vy) {
    var s = tex.width || 16;
    ctx.save();
    ctx.transform(ux / s, uy / s, vx / s, vy / s, ox, oy);
    ctx.drawImage(tex, 0, 0);
    ctx.restore();
  }

  function isoCube(ctx, sx, sy, S, topTex, leftTex, rightTex) {
    var h = S;
    texFace(ctx, leftTex, sx - S / 2, sy, S / 2, S / 2, 0, h);
    texFace(ctx, rightTex, sx, sy + S / 2, S / 2, -S / 2, 0, h);
    texFace(ctx, topTex, sx, sy - S / 2, S / 2, S / 2, -S / 2, S / 2);
  }

  function isoColumn(ctx, sx, syBase, S, height, topTex, leftTex, rightTex) {
    for (var k = 0; k < height; k++) {
      isoCube(ctx, sx, syBase - k * S, S, topTex, leftTex, rightTex);
    }
  }

  function isoBase(W, H, cols) {
    return { ox: W / 2, oy: H * 0.30, dx: 0, dy: 0 };
  }

  function shadeCanvas(tex, factor) {
    var c = document.createElement('canvas');
    c.width = tex.width; c.height = tex.height;
    var g = c.getContext('2d');
    g.drawImage(tex, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = factor >= 1 ? 'rgba(255,255,255,' + (factor - 1) + ')' : 'rgba(0,0,0,' + (1 - factor) + ')';
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function mat(idTop, idSide) {
    var top = face(idTop, 'top');
    return {
      top: top,
      left: shadeCanvas(face(idSide || idTop, 'left'), 0.92),
      right: shadeCanvas(face(idSide || idTop, 'right'), 0.78)
    };
  }

  function tokenize(seed, len) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var r = rng(seed);
    var s = '';
    for (var i = 0; i < (len || 6); i++) s += chars[(r() * chars.length) | 0];
    return s;
  }

  ALGO.util = {
    hashStr: hashStr, rng: rng,
    noise2: makeNoise2, noise3: makeNoise3,
    fbm2: fbm2, fbm3: fbm3,
    face: face, mat: mat, shade: shadeCanvas,
    isoCube: isoCube, isoColumn: isoColumn, texFace: texFace,
    tokenize: tokenize
  };
})();
