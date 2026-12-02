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
uniform float uBands;
uniform float uRim;
uniform vec3 uLight;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize(vN);
  vec3 L = normalize(uLight);
  vec3 V = normalize(cameraPosition - vW);
  float ndl = max(dot(N, L), 0.0);
  float step = floor(ndl * uBands) / uBands;
  vec3 dark = vec3(0.08, 0.12, 0.2);
  vec3 mid = vec3(0.2, 0.42, 0.62);
  vec3 lit = vec3(0.62, 0.8, 0.95);
  vec3 col = mix(dark, mid, smoothstep(0.0, 0.5, step));
  col = mix(col, lit, smoothstep(0.5, 1.0, step));
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 90.0);
  col += vec3(1.0) * smoothstep(0.4, 0.55, spec);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += vec3(0.5, 0.75, 1.0) * rim * uRim;
  gl_FragColor = vec4(col, 1.0);
}
`;

export default {
  id: 'cel',
  file: 'js/shaders3d/cel.js',
  name: 'Cel shading',
  badge: 'CEL',
  kind: 'lighting',
  tags: ['cel', 'toon', 'rim light'],
  description: 'Cel-shaded sphere on a dark stage: discrete lighting bands, one hard specular, rim light and an ink outline. The light orbits with time.',
  params: [
    { key: 'bands', label: 'Tone bands', min: 2, max: 8, step: 1, value: 4 },
    { key: 'rim', label: 'Rim light', min: 0, max: 1, step: 0.05, value: 0.6 },
    { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, value: 0.7 }
  ],
  create() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c121b);
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);

    const geo = new THREE.SphereGeometry(1, 96, 64);
    const uniforms = {
      uBands: { value: 4 },
      uRim: { value: 0.6 },
      uLight: { value: new THREE.Vector3(-0.6, 0.7, 0.6) }
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms });
    const sphere = new THREE.Mesh(geo, mat);
    scene.add(sphere);

    const outline = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x05080d, side: THREE.BackSide }));
    outline.scale.setScalar(1.035);
    scene.add(outline);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.MeshBasicMaterial({ color: 0x0a0f16 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.15;
    scene.add(ground);

    return {
      scene, camera,
      orbit: { target: new THREE.Vector3(0, -0.05, 0), yaw: 0.5, pitch: 0.28, dist: 4.4, minDist: 2.2, maxDist: 12 },
      update(t, p) {
        uniforms.uBands.value = p.bands;
        uniforms.uRim.value = p.rim;
        var a = t * p.speed * 0.7;
        uniforms.uLight.value.set(Math.cos(a) * 0.9, 0.7, Math.sin(a) * 0.9).normalize();
        sphere.rotation.y = a * 0.15;
      },
      dispose() { disposeScene(scene); }
    };
  }
};
