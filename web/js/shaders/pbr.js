/* Shader · PBR — metallic/rough spheres with GGX specular (software) */
(function () {
  'use strict';
  var U = window.SHADER.util;

  function render(ctx, W, H, p, seed, time) {
    var bw = 360, bh = 170;
    var buf = U.buffer(bw, bh);
    var img = buf.g.createImageData(bw, bh);
    var d = img.data;

    var spheres = [
      { x: bw * 0.22, y: bh * 0.54, r: bh * 0.29, albedo: [0.95, 0.62, 0.38], rough: p.roughness * 0.4 + 0.05, metal: 1 },
      { x: bw * 0.5, y: bh * 0.54, r: bh * 0.29, albedo: [0.86, 0.87, 0.9], rough: p.roughness, metal: p.metallic },
      { x: bw * 0.78, y: bh * 0.54, r: bh * 0.29, albedo: [0.4, 0.62, 0.85], rough: Math.min(1, p.roughness + 0.35), metal: 0.2 }
    ];

    var L = [-0.55, 0.6, 0.75];
    var ll = Math.sqrt(L[0] * L[0] + L[1] * L[1] + L[2] * L[2]);
    L = [L[0] / ll, L[1] / ll, L[2] / ll];
    var V = [0, 0, 1];
    var Hv = [L[0] + V[0], L[1] + V[1], L[2] + V[2]];
    var hl = Math.sqrt(Hv[0] * Hv[0] + Hv[1] * Hv[1] + Hv[2] * Hv[2]);
    Hv = [Hv[0] / hl, Hv[1] / hl, Hv[2] / hl];

    for (var y = 0; y < bh; y++) {
      for (var x = 0; x < bw; x++) {
        var bgT = y / bh;
        var cr = 18 + bgT * 10, cg = 22 + bgT * 12, cb = 30 + bgT * 16;

        for (var s = 0; s < spheres.length; s++) {
          var sp = spheres[s];
          var dx = (x - sp.x) / sp.r, dy = (y - sp.y) / sp.r;
          var d2 = dx * dx + dy * dy;
          if (d2 > 1) continue;
          var nz = Math.sqrt(1 - d2);
          var n = [dx, -dy, nz];
          var NdL = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
          var NdV = Math.max(0.0001, n[2]);
          var NdH = Math.max(0, n[0] * Hv[0] + n[1] * Hv[1] + n[2] * Hv[2]);
          var VdH = Math.max(0, V[0] * Hv[0] + V[1] * Hv[1] + V[2] * Hv[2]);

          var rough = Math.max(0.03, sp.rough);
          var a = rough * rough;
          var a2 = a * a;
          var denom = NdH * NdH * (a2 - 1) + 1;
          var D = a2 / (Math.PI * denom * denom);
          var k = a / 2;
          var G = (NdL / (NdL * (1 - k) + k)) * (NdV / (NdV * (1 - k) + k));
          var F0 = sp.metal > 0.5 ? sp.albedo : [0.04, 0.04, 0.04];
          var fres = Math.pow(1 - VdH, 5);
          var F = [
            F0[0] + (1 - F0[0]) * fres,
            F0[1] + (1 - F0[1]) * fres,
            F0[2] + (1 - F0[2]) * fres
          ];
          var spec = D * G / (4 * NdV * Math.max(NdL, 0.001));
          var kd = 1 - sp.metal;
          var envT = 0.5 + 0.5 * n[1];
          var env = [55 + envT * 90, 70 + envT * 100, 95 + envT * 110];

          var rr = kd * sp.albedo[0] * NdL * 0.9 + spec * F[0] + env[0] / 255 * F[0] * 0.9;
          var gg = kd * sp.albedo[1] * NdL * 0.9 + spec * F[1] + env[1] / 255 * F[1] * 0.9;
          var bb = kd * sp.albedo[2] * NdL * 0.9 + spec * F[2] + env[2] / 255 * F[2] * 0.9;

          var exp = p.exposure;
          cr = U.clamp(Math.pow(rr * exp, 1 / 2.2) * 255, 0, 255);
          cg = U.clamp(Math.pow(gg * exp, 1 / 2.2) * 255, 0, 255);
          cb = U.clamp(Math.pow(bb * exp, 1 / 2.2) * 255, 0, 255);
          break;
        }

        var i = (y * bw + x) * 4;
        d[i] = cr; d[i + 1] = cg; d[i + 2] = cb; d[i + 3] = 255;
      }
    }
    buf.g.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(buf.c, 0, 0, bw, bh, 0, 0, W, H);
  }

  window.SHADER.register({
    id: 'pbr',
    file: 'js/shaders/pbr.js',
    name: 'PBR',
    badge: 'BRDF',
    kind: 'lighting',
    tags: ['pbr', 'ggx', 'metal'],
    description: 'Physically based shading in software: three spheres with GGX specular, Smith geometry, Fresnel, metallic albedo and an environment reflection term, tone-mapped.',
    params: [
      { key: 'roughness', label: 'Roughness', min: 0.02, max: 1, step: 0.02, value: 0.35 },
      { key: 'metallic', label: 'Metallic', min: 0, max: 1, step: 0.02, value: 0.9 },
      { key: 'exposure', label: 'Exposure', min: 0.5, max: 3, step: 0.05, value: 1.4 }
    ],
    render: render
  });
})();
