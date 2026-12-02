/* Shader · Toon — flat cartoon landscape with thick outlines */
(function () {
  'use strict';
  var U = window.SHADER.util;

  function render(ctx, W, H, p, seed, time) {
    var t = time * p.speed;
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#79c4e8');
    sky.addColorStop(0.65, '#bfe6f0');
    sky.addColorStop(1, '#f3f0d8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // sun
    var sx = W * 0.78, sy = H * 0.2;
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.arc(sx, sy, H * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = p.outline;
    ctx.stroke();

    // clouds
    function cloud(cx, cy, s) {
      ctx.beginPath();
      ctx.arc(cx - s * 0.5, cy, s * 0.42, 0, Math.PI * 2);
      ctx.arc(cx, cy - s * 0.18, s * 0.55, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.55, cy, s * 0.4, 0, Math.PI * 2);
      ctx.arc(cx, cy + s * 0.18, s * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#6b7f92';
      ctx.lineWidth = Math.max(1, p.outline * 0.7);
      ctx.stroke();
    }
    cloud((W * 0.2 + t * 12) % (W + 160) - 60, H * 0.2, H * 0.1);
    cloud((W * 0.55 + t * 7) % (W + 160) - 60, H * 0.14, H * 0.07);
    cloud((W * 0.85 + t * 9) % (W + 160) - 60, H * 0.26, H * 0.06);

    function hill(baseY, amp, freq, phase, fill) {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (var x = 0; x <= W; x += 6) {
        var y = baseY + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.35;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#2f3a2a';
      ctx.lineWidth = p.outline;
      ctx.stroke();
    }

    hill(H * 0.52, H * 0.055, 0.008, t * 0.6, '#8fc46a');
    hill(H * 0.64, H * 0.07, 0.006, t * 0.45 + 2, '#6ea94f');
    hill(H * 0.78, H * 0.085, 0.005, t * 0.3 + 4, '#4f8a3c');

    // path on the front hill
    ctx.beginPath();
    ctx.moveTo(W * 0.46, H * 0.83);
    ctx.bezierCurveTo(W * 0.52, H * 0.88, W * 0.42, H * 0.93, W * 0.47, H);
    ctx.strokeStyle = '#e7d6a8';
    ctx.lineWidth = H * 0.03;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#2f3a2a';
    ctx.lineWidth = Math.max(1, p.outline * 0.6);
    ctx.stroke();
  }

  window.SHADER.register({
    id: 'toon',
    file: 'js/shaders/toon.js',
    name: 'Toon',
    badge: 'STYLISED',
    kind: 'cartoon',
    tags: ['toon', 'cartoon', 'outline'],
    description: 'Flat cartoon landscape: layered hills with thick ink outlines, drifting cloud puffs and a winding path. Every edge is stroked, no gradients inside the shapes.',
    params: [
      { key: 'outline', label: 'Outline', min: 0.5, max: 5, step: 0.1, value: 2 },
      { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, value: 1 }
    ],
    render: render
  });
})();
