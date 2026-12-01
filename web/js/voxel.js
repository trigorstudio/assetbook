/* ASSET BOOK · voxel gallery
   Procedural 16×16 pixel textures + isometric cube previews. No image assets. */
(function () {
  'use strict';

  var W = 320, H = 180, PX = 16, TAU = Math.PI * 2;
  var blocks = [];
  var cards = [];
  var mounted = false;
  var active = false;
  var raf = null;
  var last = 0;

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parse(hex) {
    var n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function shade(hex, f) {
    var c = parse(hex);
    var r = Math.max(0, Math.min(255, Math.round(c.r * f)));
    var g = Math.max(0, Math.min(255, Math.round(c.g * f)));
    var b = Math.max(0, Math.min(255, Math.round(c.b * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function jitter(hex, rnd, amount) {
    var c = parse(hex);
    var d = Math.round((rnd() - 0.5) * 2 * amount);
    return 'rgb(' + Math.max(0, Math.min(255, c.r + d)) + ',' +
      Math.max(0, Math.min(255, c.g + d)) + ',' +
      Math.max(0, Math.min(255, c.b + d)) + ')';
  }

  /* ------------------------------------------------------ texture painting -- */
  function paint(g, meta, face, frame) {
    var p = meta.palette;
    var rnd = rng(hash(meta.id + face + (frame || 0)));
    var base = p.base, light = p.light, dark = p.shade, accent = p.accent || p.base;
    var top = face === 'top';

    function px(x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    function noise(cols, bias) {
      for (var y = 0; y < PX; y++) {
        for (var x = 0; x < PX; x++) {
          var r = (rnd() + (bias || 0)) % 1;
          px(x, y, r < 0.56 ? cols[0] : r < 0.82 ? cols[1] : cols[2]);
        }
      }
    }

    g.clearRect(0, 0, PX, PX);

    switch (meta.pattern) {
      case 'grass':
        if (top) {
          noise([base, light, dark], 0.1);
          for (var i = 0; i < 10; i++) px((rnd() * PX) | 0, (rnd() * PX) | 0, shade(light, 1.08));
        } else {
          var dirt = accent;
          noise([dirt, shade(dirt, 0.82), shade(dirt, 1.15)]);
          for (var k = 0; k < 4; k++) {
            var gx = (rnd() * PX) | 0;
            for (var gy = 0; gy < 3 + (rnd() * 2 | 0); gy++) px(gx, gy, gy < 1 ? shade(light, 1.05) : base);
          }
        }
        break;

      case 'cobble':
        noise([base, shade(base, 0.9), light]);
        for (var c = 0; c < 7; c++) {
          var x0 = (rnd() * 12) | 0, y0 = (rnd() * 12) | 0;
          var w = 3 + (rnd() * 3 | 0), h = 2 + (rnd() * 3 | 0);
          g.fillStyle = shade(base, 0.72);
          g.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
          g.fillStyle = jitter(base, rnd, 14);
          g.fillRect(x0, y0, w, h);
          g.fillStyle = shade(light, 0.95);
          g.fillRect(x0, y0, w, 1);
        }
        break;

      case 'sand':
        noise([base, light, dark], 0.15);
        for (var s = 0; s < 6; s++) px((rnd() * PX) | 0, (rnd() * PX) | 0, shade(dark, 0.9));
        break;

      case 'gravel':
        noise([base, dark, light]);
        for (var g2 = 0; g2 < 9; g2++) {
          var px0 = (rnd() * 14) | 0, py0 = (rnd() * 14) | 0;
          px(px0, py0, shade(light, 1.05));
          px(px0 + 1, py0, shade(dark, 0.9));
          px(px0, py0 + 1, shade(dark, 0.85));
        }
        break;

      case 'planks':
        for (var py = 0; py < PX; py++) {
          var row = (py / 4) | 0;
          var tone = [base, shade(base, 0.94), shade(base, 1.03)][row % 3];
          for (var pxx = 0; pxx < PX; pxx++) px(pxx, py, jitter(tone, rnd, 8));
        }
        for (var y2 = 3; y2 < PX; y2 += 4) { for (var x2 = 0; x2 < PX; x2++) px(x2, y2, shade(dark, 0.9)); }
        for (var j = 0; j < 3; j++) {
          var jx = (rnd() * 14 + 1) | 0;
          for (var jy = j * 4; jy < j * 4 + 3; jy++) px(jx, jy, shade(dark, 0.85));
        }
        break;

      case 'log':
        if (top) {
          for (var ty = 0; ty < PX; ty++) {
            for (var tx = 0; tx < PX; tx++) {
              var d = Math.max(Math.abs(tx - 7.5), Math.abs(ty - 7.5));
              var band = Math.floor(d / 2) % 2;
              px(tx, ty, band ? accent : shade(accent, 0.85));
            }
          }
          for (var r2 = 2; r2 <= 6; r2 += 2) {
            g.strokeStyle = shade(dark, 0.85);
            g.strokeRect(8 - r2, 8 - r2, r2 * 2, r2 * 2);
          }
        } else {
          for (var bx = 0; bx < PX; bx++) {
            var stripe = bx % 4 === 0 ? dark : base;
            for (var by = 0; by < PX; by++) px(bx, by, jitter(by % 5 === 0 ? shade(base, 0.9) : stripe, rnd, 7));
          }
          for (var n = 0; n < 12; n++) px((rnd() * PX) | 0, (rnd() * PX) | 0, shade(dark, 0.8));
        }
        break;

      case 'ore':
        noise([base, shade(base, 0.92), light]);
        for (var o = 0; o < 4; o++) {
          var ox = 1 + (rnd() * 12) | 0, oy = 1 + (rnd() * 12) | 0;
          var pts = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]];
          for (var q = 0; q < 4 + (rnd() * 2 | 0); q++) {
            var pt = pts[(rnd() * pts.length) | 0];
            px(ox + pt[0], oy + pt[1], q === 0 ? shade(accent, 1.15) : jitter(accent, rnd, 16));
          }
          px(ox - 1, oy - 1, shade(accent, 0.55));
        }
        break;

      case 'snow':
        noise([light, base, shade(base, 0.96)], 0.2);
        for (var sn = 0; sn < 8; sn++) px((rnd() * PX) | 0, (rnd() * PX) | 0, '#ffffff');
        break;

      case 'ice':
        noise([base, shade(base, 0.94), light], 0.15);
        for (var ic = 0; ic < 5; ic++) {
          var ix = (rnd() * 10) | 0, iy = (rnd() * 10) | 0;
          for (var d2 = 0; d2 < 5; d2++) {
            px(ix + d2, iy + d2, light);
            px(ix + d2, iy + d2 - 1, shade(light, 1.05));
          }
        }
        break;

      case 'liquid':
        noise([base, shade(base, 0.9), shade(base, 1.1)], 0.1);
        var wave = (frame || 0) * 2;
        for (var ly = 0; ly < PX; ly++) {
          for (var lx = 0; lx < PX; lx++) {
            var v = Math.sin((lx + wave) * 0.75 + ly * 0.9);
            if (v > 0.55) px(lx, ly, light);
            else if (v < -0.7) px(lx, ly, shade(dark, 0.92));
          }
        }
        break;

      case 'obsidian':
        noise([base, dark, shade(base, 1.25)], 0.05);
        for (var ob = 0; ob < 5; ob++) px((rnd() * PX) | 0, (rnd() * PX) | 0, accent);
        break;

      case 'glow':
        noise([base, shade(base, 0.9), light], 0.15);
        for (var gl = 0; gl < 16; gl++) {
          var gpx = (rnd() * PX) | 0, gpy = (rnd() * PX) | 0;
          px(gpx, gpy, accent);
          if (rnd() < 0.5) px(gpx + 1, gpy, shade(accent, 1.15));
        }
        break;

      case 'mossy':
        noise([base, shade(base, 0.9), light]);
        for (var m = 0; m < 6; m++) {
          var mx = (rnd() * 13) | 0, my = (rnd() * 13) | 0;
          g.fillStyle = accent;
          g.fillRect(mx, my, 2 + (rnd() * 2 | 0), 1 + (rnd() * 2 | 0));
        }
        break;

      case 'bricks':
        g.fillStyle = accent;
        g.fillRect(0, 0, PX, PX);
        for (var bry = 0; bry < PX; bry += 4) {
          var offset = ((bry / 4) % 2) ? 4 : 0;
          for (var brx = -offset; brx < PX; brx += 8) {
            g.fillStyle = jitter(base, rnd, 10);
            g.fillRect(brx + 1, bry + 1, 6, 3);
            g.fillStyle = shade(light, 0.95);
            g.fillRect(brx + 1, bry + 1, 6, 1);
          }
        }
        break;

      case 'tnt':
        noise([base, shade(base, 0.92), light]);
        g.fillStyle = accent;
        g.fillRect(0, 5, PX, 5);
        g.fillStyle = shade(base, 0.6);
        g.fillRect(0, 4, PX, 1);
        g.fillRect(0, 10, PX, 1);
        g.fillStyle = '#20261f';
        for (var tt = 0; tt < 3; tt++) g.fillRect(3 + tt * 4, 7, 2, 1);
        break;

      default:
        noise([base, dark, light]);
    }
  }

  function makeFace(meta, face, frame) {
    var c = document.createElement('canvas');
    c.width = PX;
    c.height = PX;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    paint(g, meta, face, frame);
    if (face === 'left' || face === 'right') {
      g.fillStyle = face === 'left' ? 'rgba(0,0,0,0.20)' : 'rgba(0,0,0,0.38)';
      g.fillRect(0, 0, PX, PX);
    }
    return c;
  }

  /* ------------------------------------------------------------- iso cube -- */
  function drawFace(ctx, img, ox, oy, ux, uy, vx, vy) {
    ctx.save();
    ctx.transform(ux / PX, uy / PX, vx / PX, vy / PX, ox, oy);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  function backdrop(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c0f16');
    g.addColorStop(1, '#07090d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(130,150,190,0.08)';
    ctx.lineWidth = 0.6;
    for (var i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 26, 146);
      ctx.lineTo(W / 2 + i * 90, 172);
      ctx.stroke();
    }
    for (var k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(20, 148 + k * 7);
      ctx.lineTo(W - 20, 148 + k * 7);
      ctx.stroke();
    }
  }

  function VPlayer(canvas, meta) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.meta = meta;
    this.time = 0;
    this.scale = canvas.width / W;
    this.faces = {
      top: makeFace(meta, 'top'),
      left: makeFace(meta, 'left'),
      right: makeFace(meta, 'right')
    };
    if (meta.pattern === 'liquid') {
      this.frames = { top: [], left: [], right: [] };
      for (var f = 0; f < 4; f++) {
        this.frames.top.push(makeFace(meta, 'top', f));
        this.frames.left.push(makeFace(meta, 'left', f));
        this.frames.right.push(makeFace(meta, 'right', f));
      }
    }
  }

  VPlayer.prototype.render = function () {
    var ctx = this.ctx;
    var s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;

    backdrop(ctx);

    var e = 46;
    var cx = W / 2;
    var cy = 96 + Math.sin(this.time * 1.7) * 2;
    var meta = this.meta;

    // ground shadow
    ctx.beginPath();
    ctx.ellipse(cx, 146, 42, 9, 0, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();

    // glow for light / gem blocks
    if (meta.pattern === 'glow' || meta.pattern === 'liquid' && meta.palette.accent) {
      var pulse = 0.25 + 0.1 * Math.sin(this.time * 3);
      var gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, 70);
      gr.addColorStop(0, 'rgba(255,220,140,' + pulse + ')');
      gr.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    }

    var f = this.faces;
    if (this.frames) {
      var fi = Math.floor(this.time * 5) % 4;
      f = { top: this.frames.top[fi], left: this.frames.left[fi], right: this.frames.right[fi] };
    }

    drawFace(ctx, f.left, cx - e, cy - e / 2, e, e / 2, 0, e);
    drawFace(ctx, f.right, cx, cy, e, -e / 2, 0, e);
    drawFace(ctx, f.top, cx, cy - e, e, e / 2, -e, e / 2);

    // tiny sparkles around shiny blocks
    if (meta.pattern === 'ore' || meta.pattern === 'glow' || meta.pattern === 'liquid') {
      for (var i = 0; i < 3; i++) {
        var a = this.time * 0.9 + i * TAU / 3;
        var sx = cx + Math.cos(a) * 58;
        var sy = cy - 18 + Math.sin(a * 1.3) * 30;
        var al = 0.35 + 0.35 * Math.sin(this.time * 2 + i);
        ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, al) + ')';
        ctx.fillRect(sx, sy, 1.6, 1.6);
      }
    }
  };

  /* ---------------------------------------------------------------- cards -- */
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function buildCards() {
    var grid = document.getElementById('voxel-grid');
    if (!grid) return;
    grid.innerHTML = '';
    cards = [];
    blocks.forEach(function (meta) {
      var el = document.createElement('article');
      el.className = 'card voxel-card';
      var tags = (meta.tags || []).slice(0, 3).map(function (tag) {
        return '<span>' + esc(tag) + '</span>';
      }).join('');
      el.innerHTML =
        '<div class="card__stage">' +
          '<canvas width="640" height="360" aria-hidden="true"></canvas>' +
          '<div class="card__badges">' +
            '<span class="badge badge--cat" style="--c:#7fd7c4"><i class="dot" style="--c:#7fd7c4"></i>VOXEL</span>' +
            '<span class="badge badge--dur">16×16</span>' +
          '</div>' +
        '</div>' +
        '<div class="card__body">' +
          '<h3 class="card__name">' + esc(meta.name) + '</h3>' +
          '<p class="card__id">' + esc(meta.id) + '</p>' +
          '<p class="card__tags">' + tags + '</p>' +
        '</div>';
      grid.appendChild(el);
      var p = new VPlayer(el.querySelector('canvas'), meta);
      p.render();
      cards.push(p);
    });
    var count = document.getElementById('voxel-count');
    if (count) count.textContent = blocks.length + ' blocks';
    var rail = document.getElementById('nav-voxel-count');
    if (rail) rail.textContent = String(blocks.length);
  }

  function loop(now) {
    if (!active) { raf = null; return; }
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    var app = window.ASSETBOOK;
    var motion = !(app && app.state && app.state.motion === false);
    if (motion) {
      for (var i = 0; i < cards.length; i++) {
        cards[i].time += dt;
        cards[i].render();
      }
    }
    raf = requestAnimationFrame(loop);
  }

  function mount() {
    if (mounted) return;
    blocks = (window.VOXEL_MANIFEST && window.VOXEL_MANIFEST.blocks) || [];
    if (!blocks.length) return;
    buildCards();
    mounted = true;
  }

  function setActive(on) {
    active = !!on;
    if (on) {
      mount();
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }
  }

  window.VoxelLab = { mount: mount, setActive: setActive, blocks: function () { return blocks; } };

  document.addEventListener('DOMContentLoaded', function () {
    if (location.hash === '#/voxel' && window.ASSETBOOK && window.ASSETBOOK.setView) {
      window.ASSETBOOK.setView('voxel');
    }
  });
})();
