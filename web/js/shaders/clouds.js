/* Shader · Clouds — fBm cloud field lit by a low sun */
(function () {
  'use strict';
  var U = window.SHADER.util;

  function render(ctx, W, H, p, seed, time) {
    var bw = 240, bh = 135;
    var buf = U.buffer(bw, bh);
    var img = buf.g.createImageData(bw, bh);
    var d = img.data;
    var n = U.noise2(seed + 3);
    var t = time * p.speed;

    var skyTop = U.hex('#1d3b58'), skyBot = U.hex('#cfe6f2');
    var cloudDark = U.hex('#8ea6bd'), cloudLit = U.hex('#ffffff');

    for (var y = 0; y < bh; y++) {
      var v = y / bh;
      var skyR = U.mix(skyTop[0], skyBot[0], v);
      var skyG = U.mix(skyTop[1], skyBot[1], v);
      var skyB = U.mix(skyTop[2], skyBot[2], v);

      for (var x = 0; x < bw; x++) {
        var u = x / bw;
        var val = U.fbm(n, u * p.scale + t * 0.02, v * p.scale * 2.1 + t * 0.006, 4) * 0.5 + 0.5;
        var cov = U.smooth(p.density, p.density + 0.22, val);
        var shade = U.clamp(0.72 + (1 - v) * 0.35 + (val - 0.5) * 0.35, 0.55, 1.15);
        var cr = U.mix(cloudDark[0], cloudLit[0], shade);
        var cg = U.mix(cloudDark[1], cloudLit[1], shade);
        var cb = U.mix(cloudDark[2], cloudLit[2], shade);

        // sun tint low on the right
        var sd = Math.sqrt(Math.pow(u - 0.8, 2) + Math.pow(v - 0.32, 2));
        var sun = Math.max(0, 1 - sd / 0.35) * 0.5;

        var r = U.mix(skyR, cr, cov) + sun * 40;
        var g = U.mix(skyG, cg, cov) + sun * 30;
        var b = U.mix(skyB, cb, cov) + sun * 10;

        // horizon haze
        if (v > 0.8) {
          var hz = (v - 0.8) / 0.2;
          r = U.mix(r, skyBot[0], hz * 0.6);
          g = U.mix(g, skyBot[1], hz * 0.6);
          b = U.mix(b, skyBot[2], hz * 0.6);
        }

        var i = (y * bw + x) * 4;
        d[i] = U.clamp(r, 0, 255);
        d[i + 1] = U.clamp(g, 0, 255);
        d[i + 2] = U.clamp(b, 0, 255);
        d[i + 3] = 255;
      }
    }
    buf.g.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(buf.c, 0, 0, bw, bh, 0, 0, W, H);

    // sun disc on top
    var sx = W * 0.8, sy = H * 0.32;
    var glow = ctx.createRadialGradient(sx, sy, 1, sx, sy, H * 0.16);
    glow.addColorStop(0, 'rgba(255,244,205,0.95)');
    glow.addColorStop(0.2, 'rgba(255,232,170,0.55)');
    glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - H * 0.2, sy - H * 0.2, H * 0.4, H * 0.4);
  }

  window.SHADER.register({
    id: 'clouds',
    file: 'js/shaders/clouds.js',
    name: 'Clouds',
    badge: 'SKY',
    kind: 'volumetric',
    tags: ['clouds', 'fbm', 'sky'],
    description: 'Domain-warped fBm cloud layer rendered per pixel at low resolution, upscaled smoothly. Density, scale and drift speed are adjustable.',
    params: [
      { key: 'density', label: 'Coverage', min: 0.1, max: 0.75, step: 0.01, value: 0.38 },
      { key: 'scale', label: 'Scale', min: 1, max: 8, step: 0.2, value: 3.2 },
      { key: 'speed', label: 'Drift', min: 0, max: 3, step: 0.05, value: 0.8 }
    ],
    render: render
  });
})();
