/* ASSET BOOK · shader playground core (Canvas 2D software shading) */
(function () {
  'use strict';

  var SHADER = window.SHADER = window.SHADER || { types: [] };
  SHADER.register = function (t) { SHADER.types.push(t); };
  SHADER.byId = function (id) {
    for (var i = 0; i < SHADER.types.length; i++) if (SHADER.types[i].id === id) return SHADER.types[i];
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

  function perm(seed) {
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

  function noise2(seed) {
    var p = perm(seed);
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

  function fbm(n, x, y, oct) {
    var sum = 0, amp = 0.55, f = 1, norm = 0;
    for (var i = 0; i < oct; i++) {
      sum += n(x * f, y * f) * amp;
      norm += amp;
      f *= 2; amp *= 0.5;
    }
    return sum / norm;
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }

  function hex(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mixHex(a, b, t) {
    var A = hex(a), B = hex(b);
    return 'rgb(' + (mix(A[0], B[0], t) | 0) + ',' + (mix(A[1], B[1], t) | 0) + ',' + (mix(A[2], B[2], t) | 0) + ')';
  }

  function buffer(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c: c, g: c.getContext('2d'), w: w, h: h };
  }

  SHADER.util = {
    hashStr: hashStr, rng: rng, noise2: noise2, fbm: fbm,
    clamp: clamp, smooth: smooth, mix: mix, hex: hex, mixHex: mixHex, buffer: buffer
  };
})();
