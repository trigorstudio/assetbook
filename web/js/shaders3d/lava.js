import { THREE, NOISE_GLSL, disposeScene } from './core3d.js';

const VERT = `
uniform float uTime;
uniform float uHeat;
varying vec3 vN;
varying vec3 vW;
varying vec3 vLocal;
${NOISE_GLSL}
void main() {
  vec3 p = position;
  float d = fbm3(p * 2.4 + vec3(0.0, uTime * 0.1, 0.0));
  p += normal * (d - 0.5) * 0.06;
  vLocal = p;
  vN = normalize(normalMatrix * normal);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = `
uniform float uTime;
uniform float uHeat;
uniform float uScale;
varying vec3 vN;
varying vec3 vW;
varying vec3 vLocal;
${NOISE_GLSL}
void main() {
  vec3 n = normalize(vLocal * uScale * 1.6 + vec3(0.0, uTime * 0.04, 0.0));
  float base = fbm3(n);
  float detail = fbm3(n * 3.1 + 4.0);
  float ridge = abs(base * 0.7 + detail * 0.3);
  float crack = 1.0 - smoothstep(0.0, 0.06 + (1.0 - uHeat) * 0.04, ridge);
  float glow = crack * crack * uHeat;

  vec3 rock = vec3(0.05, 0.03, 0.028) * (0.7 + base * 0.9);
  vec3 hot = mix(vec3(0.55, 0.08, 0.02), vec3(1.0, 0.42, 0.05), glow);
  hot = mix(hot, vec3(1.0, 0.85, 0.35), smoothstep(0.65, 1.0, glow));

  vec3 N = normalize(vN);
  float diff = max(dot(N, normalize(vec3(-0.5, 0.8, 0.6))), 0.0);
  vec3 col = rock * (0.4 + diff * 0.6) + hot * glow * 2.2;
  gl_FragColor = vec4(col, 1.0);
}
`;

export default {
  id: 'lava',
  file: 'js/shaders3d/lava.js',
  name: 'Lava',
  badge: 'MAGMA',
  kind: 'surface',
  tags: ['lava', 'emissive', 'noise'],
  description: 'A 3D lava rock: displaced noise surface with cracked fBm veins glowing from deep red to yellow, slowly rotating.',
  params: [
    { key: 'heat', label: 'Heat', min: 0.1, max: 1, step: 0.02, value: 0.7 },
    { key: 'scale', label: 'Scale', min: 1, max: 8, step: 0.2, value: 3.4 },
    { key: 'speed', label: 'Flow', min: 0, max: 3, step: 0.05, value: 0.7 }
  ],
  create() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0808);
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);

    const geo = new THREE.IcosahedronGeometry(1.1, 6);
    const uniforms = {
      uTime: { value: 0 },
      uHeat: { value: 0.7 },
      uScale: { value: 3.4 }
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    return {
      scene, camera,
      orbit: { target: new THREE.Vector3(0, 0, 0), yaw: 0.4, pitch: 0.2, dist: 4.2, minDist: 2.4, maxDist: 10 },
      update(t, p) {
        uniforms.uTime.value = t * p.speed;
        uniforms.uHeat.value = p.heat;
        uniforms.uScale.value = p.scale;
        mesh.rotation.y = t * p.speed * 0.15;
      },
      dispose() { disposeScene(scene); }
    };
  }
};
