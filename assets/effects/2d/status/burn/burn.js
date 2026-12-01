/* ASSET BOOK · status / burn
   Three states: ignite, sustained flames, smoke out. */
(function () {
  'use strict';

  window.EffectLab.register('burn', function (w, h, fx) {
    var cx = w * 0.5;
    var base = h * 0.74;
    var rnd = fx.rng(7741);

    var embers = [];
    for (var i = 0; i < 26; i++) {
      embers.push({
        x: (rnd() - 0.5) * 54,
        rise: 24 + rnd() * 52,
        sway: 2 + rnd() * 8,
        phase: rnd() * 6,
        size: 0.8 + rnd() * 1.8,
        speed: 0.6 + rnd() * 0.8
      });
    }

    function tongue(ctx, x, hgt, wid, t, a) {
      var flick = 0.82 + 0.18 * Math.sin(t * Math.PI * 4 + x);
      ctx.beginPath();
      ctx.moveTo(x - wid, base);
      ctx.quadraticCurveTo(x - wid * 0.9, base - hgt * 0.55, x + Math.sin(t * Math.PI * 2 + x) * wid * 0.5, base - hgt * flick);
      ctx.quadraticCurveTo(x + wid * 0.9, base - hgt * 0.5, x + wid, base);
      ctx.closePath();
      ctx.fillStyle = fx.rgba('#ff6a1e', 0.42 * a);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - wid * 0.42, base);
      ctx.quadraticCurveTo(x - wid * 0.3, base - hgt * 0.5, x + Math.sin(t * Math.PI * 3 + x) * wid * 0.25, base - hgt * 0.72 * flick);
      ctx.quadraticCurveTo(x + wid * 0.36, base - hgt * 0.42, x + wid * 0.42, base);
      ctx.closePath();
      ctx.fillStyle = fx.rgba('#ffc46a', 0.7 * a);
      ctx.fill();
    }

    function emberField(ctx, t, a) {
      for (var i = 0; i < embers.length; i++) {
        var e = embers[i];
        var age = (t * e.speed + e.phase) % 1;
        var x = cx + e.x + Math.sin(age * 5 + e.phase) * e.sway;
        var y = base - 10 - e.rise * age;
        fx.blob(ctx, x, y, e.size * 2, '#ff8a3c', 0.2 * (1 - age) * a);
        fx.blob(ctx, x, y, e.size * 0.8, '#ffe0a8', 0.85 * (1 - age) * a);
      }
    }

    return {
      start: function (ctx, t) {
        var e = fx.ease.outCubic(t);
        fx.glow(ctx, cx, base - 16, 60 * e, '#ff7a2a', 0.32 * e);
        for (var i = -2; i <= 2; i++) {
          tongue(ctx, cx + i * 12, (30 + Math.abs(i) * -4) * e, 6 * e, 0.2 + i * 0.13, e);
        }
        fx.ring(ctx, cx, base, 8 + 30 * e, 2 * (1 - t) + 0.3, '#ffb36a', 0.4 * e);
      },
      loop: function (ctx, t) {
        fx.glow(ctx, cx, base - 20, 62, '#ff7a2a', 0.26);
        for (var i = -2; i <= 2; i++) {
          tongue(ctx, cx + i * 12, 30 + Math.abs(i) * -4 + Math.sin(t * Math.PI * 2 + i) * 4, 6, t + i * 0.13, 1);
        }
        emberField(ctx, t, 1);
      },
      end: function (ctx, t) {
        var a = 1 - fx.ease.inQuad(t);
        fx.glow(ctx, cx, base - 18, 52 * a + 6, '#ff7a2a', 0.2 * a);
        for (var i = -2; i <= 2; i++) {
          tongue(ctx, cx + i * 12, 26 * a, 5 * a, t, a);
        }
        emberField(ctx, t * 0.4, a);
        for (var s = 0; s < 4; s++) {
          var dx = (s - 1.5) * 12;
          fx.blob(ctx, cx + dx, base - 24 - t * 34 - s * 7, 5 + t * 8, '#5a5560', 0.12 * t * a);
        }
      }
    };
  });
})();
