/* Shader · Lava — cracked crust with glowing veins */
(function () {
  'use strict';
  var U = window.SHADER.util;

  function render(ctx, W, H, p, seed, time) {
    var bw = 300, bh = 168;
    var buf = U.buffer(bw, bh);
    var img = buf.g.createImageData(bw, bh);
    var d = img.data;
    var n = U.noise2(seed + 61);
    var t = time * p.speed * 0.05;

    var rockA = [26, 18, 18], rockB = [52, 30, 24];
    var hotA = [122, 26, 10], hotB = [255, 106, 24], hotC = [255, 220, 110];

    for (var y = 0; y < bh; y++) {
      for (var x = 0; x < bw; x++) {
        var u = x / bw, v = y / bh;
        var base = U.fbm(n, u * p.scale + t, v * p.scale, 4);
        var detail = U.fbm(n, u * p.scale * 3.1 - t * 1.7, v * p.scale * 3.1, 3);
        var ridge = Math.abs(base * 0.7 + detail * 0.3);
        var crack = 1 - U.smooth(0, 0.055 + (1 - p.heat) * 0.04, ridge);
        var glow = crack * crack * p.heat;

        var rockT = U.clamp(0.35 + base * 0.9, 0, 1);
        var r = U.mix(rockA[0], rockB[0], rockT);
        var g = U.mix(rockA[1], rockB[1], rockT);
        var b = U.mix(rockA[2], rockB[2], rockT);

        var hr = U.mix(hotA[0], hotB[0], glow);
        var hg = U.mix(hotA[1], hotB[1], glow);
        var hb = U.mix(hotA[2], hotB[2], glow);
        if (glow > 0.55) {
          var k = (glow - 0.55) / 0.45;
          hr = U.mix(hr, hotC[0], k);
          hg = U.mix(hg, hotC[1], k);
          hb = U.mix(hb, hotC[2], k);
        }

        var i = (y * bw + x) * 4;
        d[i] = U.clamp(U.mix(r, hr, glow), 0, 255);
        d[i + 1] = U.clamp(U.mix(g, hg, glow), 0, 255);
        d[i + 2] = U.clamp(U.mix(b, hb, glow), 0, 255);
        d[i + 3] = 255;
      }
    }
    buf.g.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(buf.c, 0, 0, bw, bh, 0, 0, W, H);
  }

  window.SHADER.register({
    id: 'lava',
    file: 'js/shaders/lava.js',
    name: 'Lava',
    badge: 'MAGMA',
    kind: 'surface',
    tags: ['lava', 'noise', 'emissive'],
    description: 'Cracked volcanic crust: ridged fBm carves veins that glow from deep red to yellow, with slow animated flow and adjustable heat.',
    params: [
      { key: 'heat', label: 'Heat', min: 0.1, max: 1, step: 0.02, value: 0.7 },
      { key: 'scale', label: 'Scale', min: 1, max: 8, step: 0.2, value: 3.4 },
      { key: 'speed', label: 'Flow', min: 0, max: 3, step: 0.05, value: 0.7 }
    ],
    render: render
  });
})();
