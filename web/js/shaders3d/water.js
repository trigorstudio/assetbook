import { THREE, NOISE_GLSL, disposeScene } from './core3d.js';

const VERT = `
uniform float uTime;
uniform float uWaves;
uniform float uSeed;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vH;
${NOISE_GLSL}
float wave(vec2 p, float t) {
  float w = sin(p.x * 0.55 + t * 1.3) * 0.35
          + sin(p.y * 0.42 - t * 1.1) * 0.28
          + sin((p.x + p.y) * 0.85 + t * 1.7) * 0.12;
  w += (vnoise(vec3(p * 0.6, t * 0.25 + uSeed)) - 0.5) * 0.6;
  return w;
}
void main() {
  vec3 p = position;
  float t = uTime;
  float h = wave(p.xz, t) * uWaves;
  p.y += h;
  float e = 0.35;
  float hx = wave(p.xz + vec2(e, 0.0), t) * uWaves;
  float hz = wave(p.xz + vec2(0.0, e), t) * uWaves;
  vec3 n = normalize(vec3(h - hx, e, h - hz));
  vNormal = normalize(normalMatrix * n);
  vH = h;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = `
uniform float uTime;
uniform vec3 uSun;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vH;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L = normalize(uSun);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 deep = vec3(0.03, 0.16, 0.22);
  vec3 shallow = vec3(0.16, 0.55, 0.62);
  vec3 col = mix(deep, shallow, clamp(vH * 0.9 + 0.45, 0.0, 1.0));
  col = mix(col, vec3(0.55, 0.8, 0.95), fres * 0.65);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 220.0);
  col += vec3(1.0, 0.95, 0.8) * spec * 1.8;
  float foam = smoothstep(0.75, 1.05, vH) * 0.5;
  col = mix(col, vec3(0.9, 0.97, 1.0), foam);
  float sunPath = pow(max(dot(reflect(-L, N), V), 0.0), 8.0) * 0.25;
  col += vec3(1.0, 0.9, 0.65) * sunPath;
  gl_FragColor = vec4(col, 1.0);
}
`;

export default {
  id: 'water',
  file: 'js/shaders3d/water.js',
  name: 'Water',
  badge: 'LIQUID',
  kind: 'surface',
  tags: ['water', 'waves', 'fresnel'],
  description: 'Animated 3D water plane: vertex-displaced noise waves, analytic normals, fresnel reflection, sun specular and crest foam. Drag to orbit.',
  params: [
    { key: 'waves', label: 'Waves', min: 0, max: 1.6, step: 0.05, value: 0.9 },
    { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'sun', label: 'Sun height', min: 0.1, max: 1, step: 0.02, value: 0.7 }
  ],
  create() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1822);
    scene.fog = new THREE.Fog(0x0a1822, 25, 70);

    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 200);
    const geo = new THREE.PlaneGeometry(70, 70, 200, 200);
    geo.rotateX(-Math.PI / 2);

    const uniforms = {
      uTime: { value: 0 },
      uWaves: { value: 0.9 },
      uSeed: { value: 3.1 },
      uSun: { value: new THREE.Vector3(-0.4, 0.75, 0.5) }
    };

    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    return {
      scene, camera,
      orbit: { target: new THREE.Vector3(0, 0.3, 0), yaw: 0.7, pitch: 0.38, dist: 14, minDist: 4, maxDist: 40 },
      update(t, p) {
        uniforms.uTime.value = t * p.speed;
        uniforms.uWaves.value = p.waves;
        uniforms.uSun.value.set(-0.4, p.sun, 0.5);
      },
      dispose() { disposeScene(scene); }
    };
  }
};
