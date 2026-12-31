// Cypher Vision · 02-renderer (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ---------------------------------------------------------------- Renderer & scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
scene.fog = new THREE.FogExp2(0x02050c, 0.0022);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 4000);
camera.position.set(0, 10, 42);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.5, 0.72);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const U = { uTime: { value: 0 }, uBass: { value: 0 }, uMid: { value: 0 }, uHigh: { value: 0 },
            uBeat: { value: 0 }, uHue: { value: 0 }, uAudio: { value: audioTex } };

// soft round sprite for every point cloud
const DOT = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
// hover thruster: nacelle with a glowing ring and a flickering flame pointing down
// how loud the light show should be in the current song section
const sectionGain = () => A.section === 'break' ? .15 : A.section === 'build' ? .5 + A.intensity * .8 : A.section === 'drop' ? 1.5 : 1;
const THRUSTERS = [];
const thrusterMetal = new THREE.MeshStandardMaterial({ color: 0x1a1d26, metalness: .9, roughness: .3 });
function thruster(sc = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.75 * sc, .95 * sc, 2 * sc, 16), thrusterMetal); g.add(body);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.75 * sc, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), thrusterMetal);
  cap.position.y = sc; g.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.9 * sc, .09 * sc, 8, 32), new THREE.MeshBasicMaterial({ color: 0x66ccff }));
  ring.rotation.x = Math.PI / 2; ring.position.y = -sc; g.add(ring);
  const fgeo = new THREE.ConeGeometry(.7 * sc, 4 * sc, 16, 1, true); fgeo.translate(0, -2 * sc, 0); fgeo.rotateX(Math.PI);
  const flame = new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ color: 0x55aaff, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }));
  flame.position.y = -sc; g.add(flame);
  const core = new THREE.Mesh(fgeo.clone().scale(.45, .6, .45), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.position.y = -sc; g.add(core);
  THRUSTERS.push({ flame, core, ring, ph: Math.random() * 6 });
  return g;
}
const GLSL_NOISE = `
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
vec3 pal(float t){ return .5+.5*cos(6.2831*(vec3(1.)*t+vec3(.0,.33,.67))); }
`;
