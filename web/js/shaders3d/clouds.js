import { THREE, NOISE_GLSL, disposeScene } from './core3d.js';

const FRAG = `
uniform float uTime;
uniform float uCoverage;
uniform float uScale;
uniform vec2 uRes;
${NOISE_GLSL}
float density(vec3 p) {
  float d = fbm3(p * uScale + vec3(0.0, uTime * 0.03, uTime * 0.05));
  d = smoothstep(0.42 - uCoverage * 0.25, 0.78, d);
  return d;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 q = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  vec3 ro = vec3(0.0, 0.1, 3.2);
  vec3 rd = normalize(vec3(q, -1.4));
  float t0 = 0.0, t1 = 6.0;
  if (abs(rd.y) < 0.001) rd.y = 0.001;
  float a = (0.2 - ro.y) / rd.y;
  float b = (1.6 - ro.y) / rd.y;
  t0 = max(0.0, min(a, b));
  t1 = max(t0, max(a, b));

  vec3 col = mix(vec3(0.05, 0.12, 0.2), vec3(0.45, 0.62, 0.78), uv.y);
  vec3 sunDir = normalize(vec3(0.7, 0.5, -0.4));
  float acc = 0.0;
  vec3 cloud = vec3(0.0);
  float stepSize = (t1 - t0) / 40.0;
  for (int i = 0; i < 40; i++) {
    vec3 p = ro + rd * (t0 + stepSize * float(i));
    float d = density(p);
    if (d > 0.01) {
      float light = density(p + sunDir * 0.25);
      float shade = clamp(1.25 - light, 0.25, 1.1);
      vec3 c = mix(vec3(0.55, 0.6, 0.68), vec3(1.0, 0.98, 0.94), shade);
      cloud += (1.0 - acc) * d * c * stepSize * 1.6;
      acc += (1.0 - acc) * d * stepSize * 1.6;
    }
    if (acc > 0.98) break;
  }
  col = mix(col, cloud, clamp(acc, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}
`;

const VERT = `
void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export default {
  id: 'clouds',
  file: 'js/shaders3d/clouds.js',
  name: 'Clouds',
  badge: 'VOLUME',
  kind: 'raymarch',
  tags: ['clouds', 'raymarch', 'fbm'],
  description: 'Real 3D raymarched clouds: a fragment shader marches 40 steps through an fBm density field with sun shadowing, rendered on a fullscreen quad.',
  params: [
    { key: 'coverage', label: 'Coverage', min: 0.1, max: 0.9, step: 0.02, value: 0.5 },
    { key: 'scale', label: 'Scale', min: 0.4, max: 3, step: 0.05, value: 1.2 },
    { key: 'speed', label: 'Drift', min: 0, max: 3, step: 0.05, value: 0.7 }
  ],
  create() {
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      uTime: { value: 0 },
      uCoverage: { value: 0.5 },
      uScale: { value: 1.2 },
      uRes: { value: new THREE.Vector2(800, 450) }
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms, depthTest: false });
    scene.add(new THREE.Mesh(geo, mat));
    return {
      scene, camera,
      orbit: false,
      update(t, p) {
        uniforms.uTime.value = t * p.speed;
        uniforms.uCoverage.value = p.coverage;
        uniforms.uScale.value = p.scale;
      },
      resize(w, h) { uniforms.uRes.value.set(w, h); },
      dispose() { disposeScene(scene); }
    };
  }
};
