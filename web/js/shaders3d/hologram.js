import { THREE, disposeScene } from './core3d.js';

const VERT = `
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
void main() {
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = `
uniform float uTime;
uniform float uLines;
uniform float uFlicker;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.2);
  float scan = 0.5 + 0.5 * sin(vUv.y * 220.0 - uTime * 12.0);
  float band = smoothstep(0.0, 0.15, abs(fract(vUv.y * uLines) - 0.5));
  float flick = 1.0 - uFlicker * 0.5 * (0.5 + 0.5 * sin(uTime * 31.0));
  float alpha = (0.18 + fres * 0.8 + band * 0.25) * (0.55 + scan * 0.35) * flick;
  vec3 col = vec3(0.3, 0.95, 1.0) * (0.6 + fres * 1.6);
  gl_FragColor = vec4(col, alpha);
}
`;

export default {
  id: 'hologram',
  file: 'js/shaders3d/hologram.js',
  name: 'Hologram',
  badge: 'FX',
  kind: 'screen',
  tags: ['hologram', 'fresnel', 'scanlines'],
  description: 'Transparent hologram sphere: fresnel rim, latitude bands, scanlines and flicker, with a cyan wireframe overlay, floating over a dark stage.',
  params: [
    { key: 'lines', label: 'Bands', min: 6, max: 40, step: 1, value: 18 },
    { key: 'scan', label: 'Scan speed', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'flicker', label: 'Flicker', min: 0, max: 1, step: 0.05, value: 0.4 }
  ],
  create() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x03070b);
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);

    const geo = new THREE.SphereGeometry(1.2, 64, 48);
    const uniforms = {
      uTime: { value: 0 },
      uLines: { value: 18 },
      uFlicker: { value: 0.4 }
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sphere = new THREE.Mesh(geo, mat);
    scene.add(sphere);

    const wire = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0x55e6ff, wireframe: true, transparent: true, opacity: 0.22 })
    );
    wire.scale.setScalar(1.002);
    scene.add(wire);

    const floor = new THREE.GridHelper(10, 20, 0x1d8fa8, 0x114c5a);
    floor.position.y = -1.4;
    scene.add(floor);

    return {
      scene, camera,
      orbit: { target: new THREE.Vector3(0, 0, 0), yaw: 0.4, pitch: 0.18, dist: 5.4, minDist: 2.6, maxDist: 14 },
      update(t, p) {
        uniforms.uTime.value = t * p.scan;
        uniforms.uLines.value = p.lines;
        uniforms.uFlicker.value = p.flicker;
        sphere.rotation.y = t * 0.12;
        wire.rotation.y = t * 0.12;
      },
      dispose() { disposeScene(scene); }
    };
  }
};
