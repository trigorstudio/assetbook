import { THREE, disposeScene } from './core3d.js';

const VERT = `
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 n = normalize(normalMatrix * normal);
  vN = n;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = `
uniform float uBands;
uniform vec3 uBase;
uniform vec3 uLight;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize(vN);
  vec3 L = normalize(uLight);
  vec3 V = normalize(cameraPosition - vW);
  float ndl = max(dot(N, L), 0.0);
  float steps = floor(ndl * uBands) / uBands;
  float light = 0.28 + steps * 0.85;
  vec3 col = uBase * light;
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);
  col += vec3(0.75, 0.85, 1.0) * rim * 0.55;
  float spec = step(0.93, max(dot(N, normalize(L + V)), 0.0));
  col += vec3(1.0) * spec * 0.35;
  gl_FragColor = vec4(col, 1.0);
}
`;

export default {
  id: 'toon',
  file: 'js/shaders3d/toon.js',
  name: 'Toon',
  badge: 'STYLISED',
  kind: 'lighting',
  tags: ['toon', 'cartoon', 'outline'],
  description: 'Toon-shaded torus knot: quantised diffuse steps, hard highlight, rim light and a back-face outline shell. The knot rotates continuously.',
  params: [
    { key: 'bands', label: 'Light steps', min: 2, max: 8, step: 1, value: 4 },
    { key: 'outline', label: 'Outline', min: 1, max: 1.12, step: 0.005, value: 1.04 },
    { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, value: 0.6 }
  ],
  create() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x121a26);
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);

    const geo = new THREE.TorusKnotGeometry(1, 0.34, 220, 32);
    const uniforms = {
      uBands: { value: 4 },
      uBase: { value: new THREE.Color(0xff8a5c) },
      uLight: { value: new THREE.Vector3(-0.5, 0.8, 0.6) }
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms });
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);

    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0a0d12, side: THREE.BackSide });
    const outline = new THREE.Mesh(geo, outlineMat);
    outline.scale.setScalar(1.045);
    group.add(outline);
    scene.add(group);

    return {
      scene, camera,
      orbit: { target: new THREE.Vector3(0, 0, 0), yaw: 0.5, pitch: 0.3, dist: 5.2, minDist: 2.5, maxDist: 14 },
      update(t, p) {
        uniforms.uBands.value = p.bands;
        outline.scale.setScalar(p.outline);
        group.rotation.y = t * p.speed * 0.6;
        group.rotation.x = Math.sin(t * p.speed * 0.3) * 0.25;
      },
      dispose() { disposeScene(scene); }
    };
  }
};
