// Cypher Vision · 03-sky (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ---------------------------------------------------------------- Sky: nebula
{
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `
      uniform float uTime, uBass, uHue; varying vec3 vP;
      void main(){
        vec3 d = normalize(vP);
        vec2 p = d.xy*2.2 + d.z*1.3;
        float n = fbm(p*1.4 + vec2(uTime*.004, 0.)) ;
        float m = fbm(p*3.1 - vec2(0., uTime*.006) + n);
        vec3 c = mix(vec3(.005,.015,.045), vec3(.03,.12,.30), smoothstep(.35,.85,n));
        c += vec3(.28,.05,.02) * smoothstep(.62,.95,fbm(p*.8 + 7.3)) * .8;
        c += vec3(.05,.2,.08) * smoothstep(.7,1.,fbm(p*1.7 - 3.1)) * .5;
        c += vec3(.02,.15,.28) * smoothstep(.55,.95,m) * .9;
        c *= .6 + uBass*.25;
        gl_FragColor = vec4(c,1.);
      }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 32), mat));
}

// ---------------------------------------------------------------- Stars
{
  const n = 7000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(500 + Math.random() * 1100);
    pos.set([v.x, v.y, v.z], i * 3);
    const c = new THREE.Color().setHSL(Math.random() < .8 ? 0.55 + Math.random() * .1 : 0.05 + Math.random() * .1, 0.6, 0.6 + Math.random() * 0.4);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, size: 3.2, vertexColors: true, sizeAttenuation: true, fog: false, transparent: true, opacity: .9 })));
}

// ---------------------------------------------------------------- The rift
const rift = (() => {
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `
      uniform float uTime, uBass, uHigh, uBeat, uHue; varying vec2 vUv;
      void main(){
        float x = (vUv.x-.5)*2., y = (vUv.y-.5)*2.;
        float cx = .09*sin(y*6.+1.) + .045*sin(y*17.+uTime*.15) + .02*sin(y*41.) + .03*(fbm(vec2(y*4.,uTime*.05))-.5);
        float taper = pow(max(1.-y*y,0.), 1.4);
        float w = (.05 + .16*taper) * (1. + uBass*.35 + uBeat*.15) * taper;
        float d = abs(x-cx);
        float inside = smoothstep(w, w*.4, d);
        vec2 q = vec2((x-cx)/max(w,.001), y*3.);
        float swirl = fbm(q*1.6 + vec2(uTime*.12, -uTime*.3));
        vec3 core = mix(vec3(.4,.9,1.), vec3(1.,.55,.15), swirl) * (1.2 + swirl*1.5);
        core = mix(core, vec3(1.), smoothstep(.6,1.,1.-d/max(w,.001))*.6);
        float edge = exp(-abs(d-w)*55.) * taper * (1.2 + uHigh*2.);
        float halo = exp(-d*5.) * taper * .35;
        vec3 c = core*inside*1.3 + vec3(.6,.8,1.)*edge + mix(vec3(.7,.15,.05),vec3(.1,.45,.9),swirl)*halo;
        // shards breaking off the edge
        float sh = step(.93, noise(vec2(y*60., floor(uTime*2.)))) * exp(-abs(d-w-.04)*30.) * taper;
        c += vec3(1.,.85,.5)*sh;
        float vfade = smoothstep(1.,.85,abs(y));
        gl_FragColor = vec4(c*vfade*.4, 1.);
      }`
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 1300), mat);
  m.position.set(40, 120, -650);
  m.rotation.z = -0.18;
  scene.add(m);
  return m;
})();
