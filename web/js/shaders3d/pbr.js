import { THREE, disposeScene } from './core3d.js';

const VERT = `
varying vec3 vN;
varying vec3 vW;
void main() {
  vN = normalize(normalMatrix * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = `
uniform vec3 uAlbedo;
uniform float uRough;
uniform float uMetal;
uniform float uExposure;
uniform vec3 uLight;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = normalize(uLight);
  vec3 H = normalize(L + V);
  float ndl = max(dot(N, L), 0.0);
  float ndv = max(dot(N, V), 0.0001);
  float ndh = max(dot(N, H), 0.0);
  float vdh = max(dot(V, H), 0.0);

  float a = max(0.03, uRough * uRough);
  float a2 = a * a;
  float denom = ndh * ndh * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * denom * denom);
  float k = a * 0.5;
  float G = (ndl / (ndl * (1.0 - k) + k)) * (ndv / (ndv * (1.0 - k) + k));
  vec3 F0 = mix(vec3(0.04), uAlbedo, uMetal);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - vdh, 5.0);
  vec3 spec = D * G * F / (4.0 * ndv * max(ndl, 0.001));

  vec3 diffuse = uAlbedo * (1.0 - uMetal) * ndl / 3.14159;

  float envT = 0.5 + 0.5 * N.y;
  vec3 env = mix(vec3(0.05, 0.07, 0.1), vec3(0.55, 0.7, 0.9), envT);
  vec3 refl = env * (F0 + (1.0 - F0) * pow(1.0 - ndv, 5.0));

  vec3 col = (diffuse + spec * 3.0 + refl * 1.2) * uExposure;
  col = col / (col + vec3(1.0));
  col = pow(col, vec3(1.0 / 2.2));
  gl_FragColor = vec4(col, 1.0);
}
`;

export default {
  id: 'pbr',
  file: 'js/shaders3d/pbr.js',
  name: 'PBR',
  badge: 'BRDF',
  kind: 'lighting',
  tags: ['pbr', 'ggx', 'metal'],
  description: 'Physically based shading on three spheres: GGX specular, Smith geometry, Schlick fresnel, metallic albedo, fake environment reflection and tone mapping.',
  params: [
    { key: 'roughness', label: 'Roughness', min: 0.03, max: 1, step: 0.02, value: 0.35 },
    { key: 'metallic', label: 'Metallic', min: 0, max: 1, step: 0.02, value: 0.9 },
    { key: 'exposure', label: 'Exposure', min: 0.4, max: 3, step: 0.05, value: 1.2 }
  ],
  create() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c1119);
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);

    const specs = [
      { x: -1.75, color: new THREE.Color(0.95, 0.62, 0.38), rough: 0.12, metal: 1 },
      { x: 0, color: new THREE.Color(0.87, 0.88, 0.9), rough: 0.35, metal: 0.9 },
      { x: 1.75, color: new THREE.Color(0.4, 0.62, 0.85), rough: 0.65, metal: 0.2 }
    ];

    const mats = specs.map(function (s) {
      var u = {
        uAlbedo: { value: s.color },
        uRough: { value: s.rough },
        uMetal: { value: s.metal },
        uExposure: { value: 1.2 },
        uLight: { value: new THREE.Vector3(-0.6, 0.8, 0.7) }
      };
      s.uniforms = u;
      return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u });
    });

    const geo = new THREE.SphereGeometry(0.82, 96, 64);
    specs.forEach(function (s, i) {
      var m = new THREE.Mesh(geo, mats[i]);
      m.position.x = s.x;
      scene.add(m);
    });

    return {
      scene, camera,
      orbit: { target: new THREE.Vector3(0, 0, 0), yaw: 0.35, pitch: 0.18, dist: 7, minDist: 3.5, maxDist: 16 },
      update(t, p) {
        specs.forEach(function (s) {
          s.uniforms.uRough.value = s.x < -1 ? p.roughness * 0.4 + 0.04 : s.x > 1 ? Math.min(1, p.roughness + 0.35) : p.roughness;
          s.uniforms.uMetal.value = s.x < -1 ? 1 : s.x > 1 ? 0.2 : p.metallic;
          s.uniforms.uExposure.value = p.exposure;
        });
      },
      dispose() { disposeScene(scene); }
    };
  }
};
