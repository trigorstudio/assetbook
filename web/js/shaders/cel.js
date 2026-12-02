/* Shader · Cel shading — banded sphere lighting with rim and ink outline */
(function () {
  'use strict';
  var U = window.SHADER.util;

  function render(ctx, W, H, p, seed, time) {
    var t = time * p.speed;
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1a2436');
    bg.addColorStop(1, '#0b0f16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var cx = W * 0.5, cy = H * 0.52, r = Math.min(W, H) * 0.28;
    var lx = Math.cos(t * 0.6) * 0.6, ly = -0.55, lz = 0.7;
    var ll = Math.sqrt(lx * lx + ly * ly + lz * lz);
    lx /= ll; ly /= ll; lz /= ll;

    // ground shadow
    ctx.save();
    ctx.translate(cx, cy + r * 1.02);
    ctx.scale(1, 0.18);
    var sh = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.2);
    sh.addColorStop(0, 'rgba(0,0,0,0.55)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    var bands = Math.round(p.bands);
    var base = [42, 96, 158];
    ctx.fillStyle = 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    for (var k = 1; k <= bands; k++) {
      var f = k / bands;
      var rr = r * (1 - f * 0.62);
      var ox = cx + lx * r * f * 0.55;
      var oy = cy + ly * r * f * 0.55;
      var shade = 42 + 165 * f;
      var col = [
        Math.min(255, shade * 0.55 + 30),
        Math.min(255, shade * 0.85 + 40),
        Math.min(255, shade * 1.0 + 60)
      ];
      ctx.fillStyle = 'rgb(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ')';
      ctx.beginPath();
      ctx.arc(ox, oy, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    // specular
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx + lx * r * 0.55, cy + ly * r * 0.55, r * 0.1, r * 0.06, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // rim light
    if (p.rim > 0) {
      ctx.strokeStyle = 'rgba(150,220,255,' + (0.35 * p.rim) + ')';
      ctx.lineWidth = r * 0.06;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.96, Math.PI * 0.1, Math.PI * 0.75);
      ctx.stroke();
    }
    ctx.restore();

    // ink outline
    ctx.strokeStyle = '#06090e';
    ctx.lineWidth = Math.max(2, r * 0.035);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  window.SHADER.register({
    id: 'cel',
    file: 'js/shaders/cel.js',
    name: 'Cel shading',
    badge: 'CEL',
    kind: 'lighting',
    tags: ['cel', 'toon', 'rim light'],
    description: 'Banded lighting on a sphere: discrete tone steps toward the light, a hard specular dot, rim light and an ink outline. The light rotates with time.',
    params: [
      { key: 'bands', label: 'Tone bands', min: 3, max: 7, step: 1, value: 4 },
      { key: 'rim', label: 'Rim light', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, value: 0.8 }
    ],
    render: render
  });
})();
