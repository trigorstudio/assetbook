/* Shader · Water — stylised animated sea with caustics and sun glints */
(function () {
  'use strict';
  var U = window.SHADER.util;

  function render(ctx, W, H, p, seed, time) {
    var horizon = H * 0.38;
    var t = time * p.speed;

    var sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#6fb7d8');
    sky.addColorStop(0.65, '#a8d8e8');
    sky.addColorStop(1, '#e8f4f2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizon + 2);

    var sunX = W * 0.72, sunY = H * 0.16;
    var glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, H * 0.32);
    glow.addColorStop(0, 'rgba(255,246,214,0.95)');
    glow.addColorStop(0.25, 'rgba(255,232,170,0.35)');
    glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, horizon + 20);

    var sea = ctx.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, '#3f8fa8');
    sea.addColorStop(0.35, '#2a6f8c');
    sea.addColorStop(1, '#11384f');
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon, W, H - horizon);

    // horizon line
    ctx.fillStyle = 'rgba(240,250,250,0.5)';
    ctx.fillRect(0, horizon - 1, W, 1.5);

    var bands = 26;
    for (var b = 0; b < bands; b++) {
      var k = b / bands;
      var baseY = horizon + Math.pow(k, 1.55) * (H - horizon);
      var amp = (2 + k * 10) * p.waves;
      var alpha = 0.05 + k * 0.16;
      ctx.beginPath();
      for (var x = 0; x <= W; x += 8) {
        var y = baseY + Math.sin(x * (0.006 + k * 0.02) + t * (1.4 + k) + b * 0.9) * amp
          + Math.sin(x * 0.021 + t * 2.2 + b) * amp * 0.35;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(210,245,250,' + alpha.toFixed(3) + ')';
      ctx.lineWidth = 1 + k * 1.6;
      ctx.stroke();
    }

    // sun reflection column
    var colW = W * 0.12;
    for (var g = 0; g < 42; g++) {
      var gy = horizon + Math.pow(g / 42, 1.5) * (H - horizon);
      var spread = 4 + Math.pow(g / 42, 1.4) * colW;
      var gx = sunX + Math.sin(g * 1.7 + t * 2.4) * spread * 0.55;
      var gw = 2 + (g % 5) + Math.pow(g / 42, 1.2) * 16 * p.waves;
      ctx.fillStyle = 'rgba(255,244,200,' + (0.55 - g / 90).toFixed(3) + ')';
      ctx.fillRect(gx - gw / 2, gy, gw, 1.2 + g / 40);
    }

    // caustics
    for (var c = 0; c < 16; c++) {
      var cx = ((c * 97.3 + t * 18) % (W + 80)) - 40;
      var cy = horizon + 12 + ((c * 53.7) % (H - horizon - 24));
      ctx.beginPath();
      ctx.arc(cx, cy, 3 + (c % 5) * 1.6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(220,255,255,0.10)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // foam near horizon
    for (var f = 0; f < 40; f++) {
      var fx = (f * 73.7 + Math.sin(t + f) * 6) % W;
      var fy = horizon + 2 + (f % 3);
      ctx.fillStyle = 'rgba(240,255,255,' + (0.08 + (f % 4) * 0.05) + ')';
      ctx.fillRect(fx, fy, 3 + (f % 4), 1);
    }
  }

  window.SHADER.register({
    id: 'water',
    file: 'js/shaders/water.js',
    name: 'Water',
    badge: 'LIQUID',
    kind: 'surface',
    tags: ['water', 'waves', 'caustics'],
    description: 'Stylised sea: layered sine bands, sun reflection column, caustic rings and foam line — all Canvas 2D paths, animated with time.',
    params: [
      { key: 'waves', label: 'Waves', min: 0, max: 1.6, step: 0.05, value: 1 },
      { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, value: 1 },
      { key: 'depth', label: 'Depth', min: 0, max: 1, step: 0.02, value: 0.6 }
    ],
    render: render
  });
})();
