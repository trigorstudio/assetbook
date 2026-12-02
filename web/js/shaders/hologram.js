/* Shader · Hologram — scanned wireframe globe */
(function () {
  'use strict';
  var U = window.SHADER.util;

  function render(ctx, W, H, p, seed, time) {
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#050b12');
    bg.addColorStop(1, '#020507');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // perspective floor grid
    ctx.strokeStyle = 'rgba(80,200,220,0.12)';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 12; i++) {
      var x = (i / 12) * W;
      ctx.beginPath();
      ctx.moveTo(W / 2 + (x - W / 2) * 0.25, H * 0.7);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (var y = 0; y < 6; y++) {
      var yy = H * 0.7 + Math.pow(y / 6, 1.6) * H * 0.3;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(W, yy);
      ctx.stroke();
    }

    var cx = W * 0.5, cy = H * 0.46, r = Math.min(W, H) * 0.26;
    var alpha = 0.55 + Math.sin(time * (6 + p.flicker * 20)) * 0.12 * p.flicker;

    ctx.save();
    ctx.shadowColor = 'rgba(90,230,255,0.8)';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = 'rgba(110,235,255,' + alpha.toFixed(3) + ')';
    ctx.lineWidth = 1.2;

    // globe outline
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    var lines = Math.round(p.lines);
    // latitudes
    for (var la = 1; la < lines; la++) {
      var phi = (la / lines) * Math.PI - Math.PI / 2;
      var ry = Math.abs(Math.sin(phi)) * r * 0.9;
      var rx = Math.cos(phi) * r;
      ctx.beginPath();
      ctx.ellipse(cx, cy + Math.sin(phi) * r * 0.0, rx, ry, 0, 0, Math.PI * 2);
      ctx.globalAlpha = 0.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // longitudes
    for (var lo = 0; lo < lines; lo++) {
      var ang = (lo / lines) * Math.PI;
      var w2 = Math.abs(Math.cos(ang)) * r;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w2, r, 0, 0, Math.PI * 2);
      ctx.globalAlpha = 0.42;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // equator
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // moving scan band
    var scanY = cy - r + ((time * p.scan * 0.35) % 1) * r * 2;
    var grad = ctx.createLinearGradient(0, scanY - 14, 0, scanY + 14);
    grad.addColorStop(0, 'rgba(120,240,255,0)');
    grad.addColorStop(0.5, 'rgba(150,250,255,0.35)');
    grad.addColorStop(1, 'rgba(120,240,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, scanY - 14, r * 2, 28);

    // scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (var sy = 0; sy < H; sy += 3) ctx.fillRect(0, sy, W, 1);

    // corner ticks
    ctx.strokeStyle = 'rgba(130,240,255,0.5)';
    ctx.lineWidth = 2;
    var m = 16, l = 22;
    [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0] + c[2] * l, c[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0], c[1] + c[3] * l);
      ctx.stroke();
    });
  }

  window.SHADER.register({
    id: 'hologram',
    file: 'js/shaders/hologram.js',
    name: 'Hologram',
    badge: 'FX',
    kind: 'screen',
    tags: ['hologram', 'scanlines', 'glow'],
    description: 'Sci-fi hologram: wireframe globe with latitude/longitude lines, perspective floor grid, moving scan band, CRT scanlines and flicker.',
    params: [
      { key: 'lines', label: 'Meridians', min: 4, max: 14, step: 1, value: 8 },
      { key: 'scan', label: 'Scan speed', min: 0, max: 3, step: 0.05, value: 1 },
      { key: 'flicker', label: 'Flicker', min: 0, max: 1, step: 0.05, value: 0.4 }
    ],
    render: render
  });
})();
