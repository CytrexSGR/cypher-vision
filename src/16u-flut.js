// Cypher Vision · 16u-flut (classic script): the island's sea set, UMBAU.reg('flut'). Under water: the sand falls away as a reef slope (stufe 1), shoals, jellyfish, kelp and corals (2), broad wings of light far out and the great moon
// jelly (3). Slow and calm on purpose (fewer effects, better detail): the bass opens a soft wave through the fish; the rest drifts.
// While the set runs the whole deck is sea floor (sand, coral gardens, life on the ground, the edge hung with kelp) and the sky a far water
// surface. Everything on the island hangs in one current (FLOW). The break calms the current, the build drives it, the drop opens one soft shoal. Own procedural shapes, all motion in shaders. ?stufe=3 ?uhr=
if (window.UMBAU) {
  const QS = new URLSearchParams(location.search), FORCE = +QS.get('stufe') || 0, UHR = QS.has('uhr') ? +QS.get('uhr') : -1, CAM_AT = QS.get('flutcam')?.split(',').map(Number), TEST = QS.has('fischtest'),   // ?flutcam=x,y,z,lx,ly,lz for test pictures
    TAU = Math.PI * 2;
  const R0 = 29.7, R1 = 54, V3 = () => new THREE.Vector3();
  const U = { uT: { value: 0 }, uFlow: { value: 0 }, uSwim: { value: 0 }, uA: { value: null }, uB: { value: null }, uC: { value: null }, uDay: { value: 1 },
    uCalm: { value: 0 }, uBuild: { value: 0 }, uK: { value: 0 }, uK2: { value: 0 }, uK3: { value: 0 }, uRip: { value: [V3(), V3(), V3(), V3(), V3(), V3()] }, uBurstT: { value: 99 },
    uBar: { value: 0 }, uAmp: { value: 0 },
    uNote: { value: new Float32Array(8) }, uCoral: { value: new Float32Array(8) }, uKick: { value: 0 },        // driven by the music graph
    uCam: { value: V3() }, uPhase: { value: 0 }, uSpeed: { value: .55 }, uSpir: { value: 0 }, uTight: { value: 0 }, uStr: { value: 0 }, uDropT: { value: 99 },
    uO: { value: V3() }, uR: { value: new THREE.Vector3(1, 0, 0) }, uF: { value: new THREE.Vector3(0, 0, -1) }, uWave: { value: -1 }, uWaveA: { value: 0 },
    uOben: { value: new THREE.Color(.09, .58, .64) }, uHor: { value: new THREE.Color(.006, .16, .26) } };
  // shared shader pieces: smooth noise and the sky that water and scales reflect (bright by day, deep with a moon glint at night)
  const LIB = `float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+1.),f.x), f.y); }
    vec3 skyAt(vec3 d){ float h=clamp(d.y,0.,1.); vec3 c=mix(mix(vec3(.05,.09,.17),vec3(.45,.68,.82),uDay), mix(vec3(.006,.012,.04),vec3(.07,.22,.52),uDay), pow(h,.6));
      float cl=vn(d.xz/(h+.25)*2.2+uT*.008)*.65+vn(d.xz/(h+.25)*6.-uT*.012)*.35; c=mix(c, mix(vec3(.07,.1,.19),vec3(.82,.87,.9),uDay), smoothstep(.52,.85,cl)*.75);
      float sun=max(dot(d,normalize(vec3(-.45,.42,-.79))),0.); return c+mix(vec3(.5,.62,.9),vec3(1.,.82,.55),uDay)*(pow(sun,220.)*1.6+pow(sun,12.)*.12); }
    `;
  // ---- ONE current for everything on the island: a long swell runs across every 2 bars (rise .4 bar, then it rings out), eddies
  // shed behind the stacks and the booth. flow(p,t) = push x, push z, swell envelope; t in bars. The same in GLSL and JS.
  const FD = [.94, .342], EDDY = [[-11.5, 3], [11.5, 3], [0, 0]];
  const FLOW = `vec3 flow(vec2 p, float t){ vec2 d=vec2(${FD}), e=vec2(-d.y,d.x); float s=dot(p,d), c=dot(p,e);
      float u=fract(t*.5-s/72.-.05*sin(c*.09+t*.392699)), x=max(u-.2,0.), env=smoothstep(0.,.2,u)*exp(-x*3.2)*(1.-smoothstep(.8,1.,u));
      vec2 v=d*(.16+.08*sin(c*.07-t*.785398)+env*cos(x*11.));
      ${EDDY.map(([ox, oz]) => `{ vec2 r=p-vec2(${ox.toFixed(1)},${oz.toFixed(1)}); float a=dot(r,d), b=dot(r,e), w=smoothstep(0.,4.,a)*exp(-a/14.-b*b/22.)*(.35+env), ph=a*.5-t*3.141593+${ox.toFixed(1)}; v+=(e*sin(ph)+d*cos(ph)*.5)*w*.9; }`).join('\n      ')}
      return vec3(v, env)*uAmp; }
    `;
  const sstep = THREE.MathUtils.smoothstep;
  const flow = (px, pz, t = U.uBar.value) => { const [dx, dz] = FD, s = px * dx + pz * dz, c = pz * dx - px * dz, fr = v => v - Math.floor(v);
    const u = fr(t * .5 - s / 72 - .05 * Math.sin(c * .09 + t * TAU / 16)), x = Math.max(u - .2, 0), env = sstep(u, 0, .2) * Math.exp(-x * 3.2) * (1 - sstep(u, .8, 1));
    const m = .16 + .08 * Math.sin(c * .07 - t * TAU / 8) + env * Math.cos(x * 11); let vx = dx * m, vz = dz * m;
    for (const [ox, oz] of EDDY) { const rx = px - ox, rz = pz - oz, a = rx * dx + rz * dz, b = rz * dx - rx * dz, w = sstep(a, 0, 4) * Math.exp(-a / 14 - b * b / 22) * (.35 + env), ph = a * .5 - t * Math.PI + ox;
      vx += (-dz * Math.sin(ph) + dx * Math.cos(ph) * .5) * w * .9; vz += (dx * Math.sin(ph) + dz * Math.cos(ph) * .5) * w * .9; }
    const k = U.uAmp.value; return { x: vx * k, z: vz * k, f: env * k }; };
  // shared with other parts (17d-oktopusse): the current, its clock, and sand places kept free for animals ([x, z, radius], island-local)
  const PLAETZE = [[-3, 11], [3.2, 12.5], [-4.6, 16], [.8, 17], [4.8, 19], [-2.2, 21], [2.6, 24], [-5, 25.5],
    [-11, 11], [11.5, 11.5], [-17, 12], [17.5, 9], [-20, 3], [21, 1], [-15, -6], [15.5, -8], [-9, 19.5], [10, 21], [-19, 17], [15, 19], [-24, -4], [24, -3]].map(([x, z]) => [x, z, 1.8]);
  window.STROEMUNG = { glsl: 'uniform float uBar,uAmp;\n' + FLOW, uniforms: { uBar: U.uBar, uAmp: U.uAmp }, at: (x, y, z, bar) => flow(x, z, bar), plaetze: PLAETZE };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mat = (vs, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'uniform float uT,uFlow,uSwim,uDay,uCalm,uBuild,uK,uK2,uK3,uBurstT,uBar,uAmp;uniform vec3 uA,uB,uC;uniform vec3 uRip[6];\n' + FLOW + vs,
    forceSinglePass: true, fragmentShader: 'uniform float uT,uFlow,uSwim,uDay,uCalm,uBuild,uK,uK2,uK3,uBurstT,uBar,uAmp;uniform vec3 uA,uB,uC;uniform vec3 uRip[6];uniform vec3 uOben,uHor;\n' + LIB + FLOW + fs, ...o });
  // depth: whatever is far away sinks into the water's blue
  const END = '\n{ float dp=.005/gl_FragCoord.w; gl_FragColor.rgb=mix(gl_FragColor.rgb, uHor, (1.-exp(-dp*dp))*.85); }\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const add = (g, geo, m) => { const x = new THREE.Mesh(geo, m); x.frustumCulled = false; g.add(x); return x; };
  // one instanced draw: base geometry plus per-instance vec4s filled by fill(i, out)
  const inst = (base, n, names, fill) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position'));
    for (const a of ['uv', 'aPart']) if (base.getAttribute(a)) g.setAttribute(a, base.getAttribute(a));
    const arr = names.map(() => new Float32Array(n * 4));
    for (let i = 0; i < n; i++) fill(i).forEach((v, j) => arr[j].set(v, i * 4));
    names.forEach((nm, j) => g.setAttribute(nm, new THREE.InstancedBufferAttribute(arr[j], 4))); g.instanceCount = n; return g;
  };
  const geom = (pos, idx, part) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (part) g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); g.setIndex(idx); return g; };

  // ---- the island's edge: no sea under water. A narrow soft lip of sand that trickles away, below it mossy rock overgrown with coral, fans and
  // hanging kelp, lost in the blue further down. Stand-in until the real reef wall is there.
  const uTief = { value: new THREE.Color(.004, .03, .07) };
  const wallAt = (a, v) => { const n = .8 * Math.sin(a * 9 + v * 7) + .55 * Math.sin(a * 23 - v * 13 + 1.7) + .35 * Math.sin(a * 41 + v * 29),
    r = 30.9 + 1.1 * Math.sin(v * 2.6) - 8.5 * v * v + n * (.35 + .65 * Math.min(1, v * 5)) * .9; return [Math.cos(a) * r, -.75 - 11 * v + Math.sin(a * 13 + v * 5) * .35 * v, Math.sin(a) * r]; };
  const sheet = (na, nv, at) => { const pos = [], idx = [], uv = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= na; i++) { pos.push(...at(i / na * TAU, j / nv)); uv.push(i / na, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < na; i++) { const k = j * (na + 1) + i; idx.push(k, k + 1, k + na + 1, k + 1, k + na + 2, k + na + 1); }
    const g = geom(pos, idx); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
  const lip = () => sheet(220, 6, (a, v) => { const r = 30.3 + v * (1.55 + .45 * Math.sin(a * 11) + .3 * Math.sin(a * 29 + 1.7) + .2 * Math.sin(a * 67)); return [Math.cos(a) * r, .14 - 1.25 * Math.pow(v, 2.2), Math.sin(a) * r]; });
  const lipMat = () => mat(`varying vec2 vP, vU; void main(){ vP=position.xz; vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `
    varying vec2 vP, vU;
    void main(){ float grain=vn(vP*9.)*.6+vn(vP*27.)*.4, a=1.-smoothstep(.55,1.,vU.y+(vn(vP*2.2)-.5)*.7); if(a<.02) discard;
      vec3 c=mix(vec3(.46,.37,.22),vec3(.72,.63,.43),vn(vP*.16+4.))*(.86+grain*.26)*(1.-vU.y*.35)*mix(vec3(.13,.2,.32), vec3(.8,.9,.92), uDay);
      gl_FragColor=vec4(c,a); ${END} }`, { transparent: true, side: THREE.DoubleSide });
  // veils of sand that run over the lip and lose themselves
  const falls = () => inst(new THREE.PlaneGeometry(1, 1, 3, 10).translate(0, -.5, 0), 26, ['aPos'], i => { const a = (i + rnd(.1, .9)) / 26 * TAU, r = 31.5 + .45 * Math.sin(a * 11) + .3 * Math.sin(a * 29 + 1.7); return [[a, r, rnd(.7, 2), rnd(2.5, 6)]]; });
  const fallMat = () => mat(`
    attribute vec4 aPos; varying vec2 vU; varying float vI;
    void main(){ float d=-position.y, a=aPos.x, r=aPos.y+d*.5; vec2 o=vec2(cos(a),sin(a)), e=vec2(-o.y,o.x);
      vec3 p=vec3(o.x*r, -.55-d*aPos.w, o.y*r); p.xz+=e*position.x*aPos.z*(.5+d)+flow(o*r,uBar-d*.5).xy*d*d*1.2; vU=vec2(position.x+.5,d); vI=a;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, `
    varying vec2 vU; varying float vI;
    void main(){ float run=vn(vec2(vU.x*9.+vI*31., vU.y*5.-uBar*1.6)), grit=vn(vec2(vU.x*34.+vI*7., vU.y*26.-uBar*7.));
      float a=sin(vU.x*3.14159)*smoothstep(1.,.25,vU.y)*smoothstep(0.,.08,vU.y)*smoothstep(.35,.8,run*.7+grit*.45)*uK;
      gl_FragColor=vec4(vec3(.82,.72,.5)*mix(vec3(.2,.3,.44),vec3(1.),uDay), a*.8); ${END} }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const rockTex = () => { const t = new THREE.TextureLoader().load('media/tx_rock_moss_color.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const wallMat = () => { const m = mat(`varying vec3 vP, vM; void main(){ vP=position; vM=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `
      uniform sampler2D tRock; uniform vec3 uTief; varying vec3 vP, vM;
      void main(){ vec3 n=normalize(vM), w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; vec3 p=vP*.16;
        vec3 c=texture2D(tRock,p.zy).rgb*w.x+texture2D(tRock,p.xz).rgb*w.y+texture2D(tRock,p.xy).rgb*w.z;
        if(dot(n,vec3(vP.x,0.,vP.z))<0.) n=-n;
        float d=clamp((-vP.y-.8)/11.,0.,1.), lit=.45+.75*max(0.,dot(n,normalize(vec3(-.35,.75,.55))))+.25*n.y;
        c*=lit*mix(vec3(.22,.3,.5), vec3(1.,1.05,1.), uDay)*(1.-d*.45);
        c+=mix(uA*.1, vec3(.16,.3,.26), uDay)*pow(clamp(1.-abs(vn(vP.xz*.55+vP.y*.4+uFlow*.1)-vn(vP.zx*.7-uFlow*.08+7.))*2.6,0.,1.),5.)*(1.-d);
        gl_FragColor=vec4(mix(c, uTief, smoothstep(.45,1.,d)),1.); ${END} }`, { side: THREE.DoubleSide });
    m.uniforms = { ...U, uTief, tRock: { value: rockTex() } }; return m; };
  const onWall = (geo, n, lo, hi) => inst(geo, n, ['aPos', 'aRnd'], i => { const [x, y, z] = wallAt((i + Math.random()) / n * TAU, Math.pow(Math.random(), 1.5) * .62);
    return [[x, y, z, -rnd(lo, hi)], [Math.random(), Math.random() * TAU, Math.random(), Math.random()]]; });

  // ---- shoals: few large fish with a lofted body and fins; the swimming wave runs down the body and grows to the tail
  // fish: aPart 0 body, 1 tail fin, 2 back and belly fins, 3 breast fins
  const fishBody = (N, M) => { const pos = [], idx = [], part = [];
    for (let j = 0; j <= N; j++) { const u = j / N, z = 1 - u * 1.8, r = Math.pow(Math.sin(Math.PI * Math.min(.96, u * .92 + .03)), .8) * (1 - u * .45);
      for (let i = 0; i <= M; i++) { const a = i / M * TAU; pos.push(Math.cos(a) * r * .17, Math.sin(a) * r * .36, z); part.push(0); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const k = j * (M + 1) + i; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); }
    const fin = (pt, pts) => { const o = pos.length / 3; for (const p of pts) { pos.push(...p); part.push(pt); } for (let i = 1; i < pts.length - 1; i++) idx.push(o, o + i, o + i + 1); };
    fin(1, [[0, 0, -.72], [0, .46, -1.32], [0, .16, -1.1], [0, 0, -1.02]]); fin(1, [[0, 0, -.72], [0, 0, -1.02], [0, -.16, -1.1], [0, -.46, -1.32]]);
    fin(2, [[0, .3, .35], [0, .52, -.2], [0, .24, -.45]]); fin(2, [[0, -.27, -.1], [0, -.41, -.44], [0, -.18, -.5]]);
    for (const x of [-1, 1]) fin(3, [[.15 * x, -.08, .45], [.36 * x, -.23, .14], [.16 * x, -.16, .15]]);
    return geom(pos, idx, part); };
  const fishGeo = fishBody(14, 10);
  // The rig: ph tail beat phase, A its strength (small while gliding), tf / tb how the path turns ahead / behind (+ = towards local x), so the head
  // goes into the curve first and the tail follows; brake spreads the breast fins, gill > 0 lets mouth and gill covers work. yaw returns the local turn.
  const fishVS = `vec3 rig(vec3 q, float part, float ph, float A, float tf, float tb, float brake, float gill, out float yaw){
      if(part>2.5){ float sx=sign(q.x); vec3 at=vec3(.15*sx,-.08,.45), r=q-at; float f=-.35+brake*(1.+.45*sin(ph*.7+sx));
        r.xz=vec2(r.x*cos(f)-r.z*sx*sin(f), r.z*cos(f)+r.x*sx*sin(f)); q=at+r; }
      else if(part>1.5){ float base=q.y>0.?.27:-.22; q.y=base+(q.y-base)*(.4+min(abs(tf+tb)*1.6,1.)); }
      else if(part>.5) q.x+=sin(ph-6.4)*A*.3*clamp((-.72-q.z)/.6,0.,1.);
      if(gill>0.){ float br=.5+.5*sin(ph*.45); float gz=(q.z-.36)*11.; q.x*=1.+br*.22*gill*exp(-gz*gz); if(q.z>.72&&q.y<0.&&part<.5) q.y-=br*.07*gill*(q.z-.72)*3.5; }
      float u=.55-q.z; vec2 b=vec2(0.); float ang=0., av=0.;
      for(int j=0;j<7;j++){ float fj=float(j); ang+=(j<3?tf:tb)*.17+A*(.025+.036*fj)*sin(ph-fj*.78);
        float th=(j<3?tf:tb)*.17+A*(.025+.036*fj)*sin(ph-fj*.78); av+=th*clamp((u-fj*.27)/.27+.5,0.,1.);
        float l=clamp(u-fj*.27,0.,j==6?1.:.27); b+=vec2(sin(ang),-cos(ang))*l; }
      yaw=av; if(u<=0.) return q;
      return vec3(b.x+q.x*cos(av), q.y, .55+b.y+q.x*sin(av)); }
    vec3 rigFar(vec3 q, float ph, float A, float t, out float yaw){ float u=clamp((1.-q.z)/2.3,0.,1.), w=ph+q.z*2.8, amp=A*u*u*.45; q.x+=sin(w)*amp+t*u*u*.5; yaw=-cos(w)*amp*2.8; return q; }
    // place a rigged vertex: heading f, roll into the curve
    vec3 place(vec3 q, vec3 nl, float yaw, vec3 f, float roll, out vec3 n){ vec3 s=normalize(cross(vec3(0.,1.,.001),f)), up=cross(f,s), s2=s*cos(roll)-up*sin(roll), u2=up*cos(roll)+s*sin(roll);
      nl.xz=vec2(nl.x*cos(yaw)-nl.z*sin(yaw), nl.z*cos(yaw)+nl.x*sin(yaw)); n=s2*nl.x+u2*nl.y+f*nl.z; return s2*q.x+u2*q.y+f*q.z; }
    vec3 bodyN(vec3 p){ return normalize(vec3(p.x/.03, p.y/.13, (p.z+.15)*.35)); }
    // burst and glide, each fish on its own: x = beat strength, y = braking at the end of the burst
    vec2 gait(float h){ float g=fract(uBar*(.5+.25*step(.5,fract(h*7.)))+h*13.); return vec2(.12+.75*smoothstep(0.,.15,g)*smoothstep(.65,.4,g), smoothstep(.55,.72,g)*smoothstep(.98,.8,g)); }\n`;
  const fishFS = `varying vec3 vN, vW, vL; varying float vH, vP, vT;
    void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n;
      vec3 hue=vH<.45?mix(uA,uB,vH/.45):vH<.85?mix(uB,uC,(vH-.45)/.4):mix(uC,uA,.5);
      float belly=smoothstep(.1,-.22,vL.y), bd=(vL.y-.03)*13., band=exp(-bd*bd), scale=vn(vec2(vL.z*26.+mod(floor(vL.y*30.),2.)*.5,vL.y*30.));
      vec3 c=mix(hue*.3, mix(vec3(.62,.7,.74),hue,.25), belly);
      c*=.82+scale*.3; c*=.45+.55*max(0.,dot(n,normalize(vec3(-.3,.8,.5))))+.3*uDay;
      c+=skyAt(reflect(-v,n))*.22;
      c+=(.5+.5*cos(6.28*(dot(n,v)*1.4+vec3(0.,.33,.66))))*pow(clamp(1.-dot(n,v),0.,1.),1.5)*.22;      // the shimmer turns with the view
      c+=hue*(band*.8+(1.-uDay)*.22);
      if(vP>.5) c=hue*(.45+(1.-uDay)*.3);
      float eye=length(vec2(vL.z-.68,vL.y-.06)); c=mix(c, vec3(.85,.87,.8), step(eye,.085)*step(vP,.5)); c=mix(c, vec3(.015), step(length(vec2(vL.z-.68-.022,vL.y-.06)),.058)*step(vP,.5));
      c+=vec3(.8)*step(length(vec2(vL.z-.72,vL.y-.085)),.018)*step(vP,.5);
      c*=1.-.25*step(abs(length(vec2(vL.z-.55,vL.y*.8))-.2),.012)*step(vL.z,.5)*step(vP,.5);             // gill line
      gl_FragColor=vec4(c, vP>.5?.85:1.); ${END} }`;
  const swarm = () => inst(fishGeo, 260, ['aOrb', 'aRnd'], i => {
    const s = i % 4, dir = s % 2 ? 1 : -1;                                                   // four shoals: radius, height, phase
    return [[[30, 40, 47, 35][s] + rnd(-4, 4), [8, 17, 26, 34][s] + rnd(-3, 3), s * 1.7 + rnd(-.45, .45), dir * [.05, .038, .03, .034][s]], [Math.random(), rnd(1.1, 2.4), (s % 3) / 3 + rnd(0, .3), Math.random()]]; });
  const swarmMat = () => mat(`
    attribute vec4 aOrb, aRnd; attribute float aPart; varying vec3 vN, vW, vL; varying float vH, vP, vT; ${fishVS}
    vec3 path(float a){ float r=aOrb.x*(1.+(1.-uK2)*3.)+sin(a*3.+aRnd.x*6.)*2.+sin(a*19.+aRnd.w*20.)*.55; vec3 p=vec3(cos(a)*r, aOrb.y+sin(a*2.+aOrb.z)*3.+sin(a*5.+aRnd.w*6.)*.8+sin(a*13.+aRnd.x*9.)*.3, sin(a)*r);
      p.y+=smoothstep(.45,.9,sin(a))*14.; p.xz+=flow(p.xz,uBar).xy*1.6; return p; }                        // in front they rise above the view of the wall
    void main(){ float a=aOrb.z+uSwim*aOrb.w+aRnd.x*.16, d=sign(aOrb.w)*.045; vec3 c=path(a), cf=path(a+d), cb=path(a-d), f=normalize(cf-cb), s=normalize(cross(vec3(0.,1.,0.),f));
      float turn=dot(normalize(cf-c)-normalize(c-cb),s), yaw, ph=uSwim*(5.2-aRnd.y)+aRnd.w*20.; vec2 g=gait(aRnd.w);
      vec3 q=rig(position,aPart,ph,g.x*.8,clamp(turn*5.,-1.1,1.1),clamp(turn*3.5,-.9,.9),g.y,1.,yaw);
      vec3 n, o=place(q*aRnd.y*uK2, bodyN(position), yaw, f, clamp(turn*4.,-.6,.6), n);
      vL=position; vP=aPart; vH=aRnd.z; vT=turn; vN=mat3(modelMatrix)*n; vec4 w=modelMatrix*vec4(c+o,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fishFS, { side: THREE.DoubleSide, transparent: true });
  // the drop: one shoal opens softly over the stage and swims away
  const burstGeo = () => inst(fishGeo, 140, ['aDir', 'aRnd'], () => { const u = rnd(-.2, .85), a = Math.random() * TAU, s = Math.sqrt(1 - u * u);
    return [[Math.cos(a) * s, u, Math.sin(a) * s, 0], [Math.random(), rnd(1, 2), Math.random(), Math.random()]]; });
  const burstMat = () => mat(`
    attribute vec4 aDir, aRnd; attribute float aPart; varying vec3 vN, vW, vL; varying float vH, vP, vT; ${fishVS}
    vec3 at(float t){ float d=3.+(1.-exp(-t*(.16+aRnd.x*.12)))*(30.+aRnd.w*30.); vec3 p=aDir.xyz*d; float w=t*.05; p.xz=mat2(cos(w),-sin(w),sin(w),cos(w))*p.xz; return p+vec3(0.,26.+t*.6,-6.); }
    void main(){ float t=uBurstT; vec3 c=at(t), f=normalize(at(t+.1)-c);
      float yaw; vec2 g=gait(aRnd.w); vec3 q=rig(position,aPart,uSwim*(5.6-aRnd.y)+aRnd.w*20.,g.x,0.,0.,g.y,1.,yaw);
      vec3 n, o=place(q*aRnd.y*smoothstep(0.,1.5,t)*(1.-smoothstep(14.,22.,t)), bodyN(position), yaw, f, 0., n);
      c.xz+=flow(c.xz,uBar).xy*1.6; vL=position; vP=aPart; vH=aRnd.z; vT=0.; vN=mat3(modelMatrix)*n; vec4 w=modelMatrix*vec4(c+o,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fishFS, { side: THREE.DoubleSide, transparent: true });

  // ---- the great band: 2400 small silver fish on a slowly wandering loop round booth and kelp. Groove: it draws its track; a bass hit opens a soft
  // wave through it; break: a calm spiral up to the light; build: the spiral tightens; drop: a broad stream past the camera. aS = place along the
  // band, offset out, offset up, seed. Everything is a function of the time (bars), so headings, curves and banking come out of the path itself.
  const bandGeo = () => inst(fishBody(8, 6), 2400, ['aS'], i => { const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; return [[(i + Math.random()) / 2400, g(), g(), Math.random()]]; });
  const bandMat = () => mat(`
    attribute vec4 aS; attribute float aPart; uniform vec3 uCam,uO,uR,uF; uniform float uPhase,uSpeed,uSpir,uTight,uStr,uDropT,uWave,uWaveA; varying vec3 vN, vW, vL; varying float vH, vP, vT; ${fishVS}
    vec3 repel(vec3 p, vec3 o, float r){ vec3 d=p-o; float l=length(d); return p+d/max(l,.01)*r*exp(-l*l/(r*r)); }
    vec3 at(float dt){ float T=uBar+dt, s=aS.x, a=uPhase+s*4.2+dt*uSpeed, taper=.3+.7*sin(clamp(s,.03,.97)*3.14159);
      float wv=(s-uWave)*7., spread=taper*(1.+exp(-wv*wv)*uWaveA*1.7);
      float sw=fract(T*.25-s*1.3+aS.y*.05), swerve=smoothstep(0.,.14,sw)*smoothstep(.5,.14,sw);            // one turns, its neighbours follow
      float br=step(.93,aS.w), bg=fract(T*.125+aS.w*17.); br*=smoothstep(0.,.12,bg)*smoothstep(.4,.12,bg);  // a few dart out and catch up
      float ro=aS.y*3.*spread+swerve*1.7+br*3.5+sin(T*1.5708+aS.w*40.)*.3, vo=aS.z*2.3*spread+sin(T*.785398+aS.w*23.)*.3+swerve*.5;
      float R=22.5+4.*sin(2.*a+T*.19635), y=11.5+3.5*sin(3.*a-T*.392699)+9.*smoothstep(.4,1.,sin(a));
      vec3 p=vec3(cos(a)*(R+ro), y+vo, sin(a)*(R+ro));
      float ws=smoothstep(s*.35,s*.35+.65,uSpir);
      if(ws>0.){ float an=(uPhase+dt*uSpeed)*1.3+s*21.99; float rr=mix(15.,7.,s)*(1.-uTight*.38)+ro*.8;
        p=mix(p, vec3(cos(an)*rr, 15.+s*29.*(1.-uTight*.15)+vo, sin(an)*rr), ws); }
      float wd=smoothstep(s*.3,s*.3+.7,uStr);
      if(wd>0.){ float x=-105.+(uDropT+dt)*30.+s*110.;
        p=mix(p, uO+uR*x+vec3(0.,sin(x*.055)*2.5+aS.z*9.*taper+sin(aS.w*50.+T*1.5708)*1.2+swerve*.8,0.)+uF*(aS.y*11.*taper-x*x*.0025+swerve*1.5), wd); }
      p.xz+=flow(p.xz,T).xy*1.4;
      float l=length(p.xz), lim=15.5*(1.-smoothstep(14.,21.,p.y)); if(l<lim) p.xz*=lim/max(l,.01);          // never through booth and stacks
      p=repel(p, vec3(-11.5,8.,3.5), 5.); p=repel(p, vec3(11.5,8.,3.5), 5.);                                  // it parts and closes behind
      p.y=max(p.y,3.); p.z=max(p.z,-95.);
      vec3 e=p-uCam; float l2=length(e); p=uCam+e/max(l2,.01)*sqrt(l2*l2+14.*14.*exp(-l2*l2/900.)+1e-4); return p; }        // never closer to the lens than 14
    void main(){ float d=.11; vec3 c=at(0.), cf=at(d), cb=at(-d), f=normalize(cf-cb), s=normalize(cross(vec3(0.,1.,.001),f));
      float turn=dot(normalize(cf-c)-normalize(c-cb),s), near=smoothstep(17.,42.,distance(c,uCam)), size=(.36+.18*fract(aS.w*9.7))*uK*smoothstep(-.12,.12,mix(.3,1.,near)-fract(aS.w*7.13)),   // thinned softly in front of the lens
        yaw, ph=uSwim*(8.+2.*fract(aS.w*5.3))+aS.w*60.; vec2 g=gait(aS.w);
      vec3 q; if(distance(c,uCam)<50.) q=rig(position,aPart,ph,g.x,clamp(turn*3.2,-1.2,1.2),clamp(turn*2.2,-1.,1.),g.y,0.,yaw); else q=rigFar(position,ph,g.x,clamp(turn*2.,-.8,.8),yaw);
      vec3 n, o=place(q*size, bodyN(position), yaw, f, clamp(turn*2.6,-.9,.9), n);
      vL=position; vP=aPart; vH=aS.w; vT=turn; vN=mat3(modelMatrix)*n; vec4 w=modelMatrix*vec4(c+o,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    varying vec3 vN, vW, vL; varying float vH, vP, vT;
    void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n;
      float belly=smoothstep(.12,-.2,vL.y), back=smoothstep(.04,.24,vL.y);
      vec3 c=mix(vec3(.15,.29,.4), vec3(.34,.54,.66), belly); c=mix(c, mix(vec3(.02,.1,.17),uB*.25,.4), back);             // blue grey, the water's own tone
      c*=(.4+.6*max(0.,n.y*.5+.5))*mix(.55,1.,uDay);
      float flank=1.-back, sh=max(dot(reflect(-v,n), normalize(vec3(-.25,.85,.45))),0.);
      c+=vec3(.25,.45,.6)*(pow(sh,2.)*.2+pow(1.-abs(dot(n,v)),3.)*.06)*flank*mix(.6,1.,uDay);                        // a soft sheen, no hard glints
      c+=uA*(1.-uDay)*(.05+.25*exp(-vL.y*vL.y*140.));
      if(vP>.5) c=mix(vec3(.1,.22,.3),uA*.6,.4);
      else if(length(vec2(vL.z-.68,vL.y-.06))<.075) c*=.45;
      c=mix(c,uHor,.1+.35*smoothstep(20.,60.,distance(cameraPosition,vW)));
      gl_FragColor=vec4(c,1.); ${END} }`, { side: THREE.DoubleSide });

  // ---- reef fish: bright, they stand at the corals, pick at them, and flit on
  const reefFish = homes => inst(fishBody(10, 8), 96, ['aPos', 'aRnd'], i => { if (TEST && !i) return [[0, 7, 30, 2.6], [0, .5, .1, 1]];
    const b = homes[(i * 7 >> 2) % homes.length]; return [[b[0] + rnd(-1, 1), rnd(1.2, 3.2), b[1] + rnd(-1, 1), rnd(.42, .72)], [Math.random(), Math.random(), Math.random(), 0]]; });
  const reefMat = () => mat(`
    attribute vec4 aPos, aRnd; attribute float aPart; varying vec3 vN, vW, vL; varying float vH, vP; ${fishVS}
    float rh(float k){ return fract(sin(k*12.9898)*4375.85); }
    vec3 spot(float k){ k=mod(k,512.); return (vec3(rh(k+aRnd.x*31.),rh(k+7.3+aRnd.y*17.),rh(k+3.1+aRnd.z*23.))-.5)*vec3(3.4,1.3,3.4); }
    float head(vec3 d){ return atan(d.x,d.z); }
    void main(){ float cyc=uBar*.5+aRnd.x, k=floor(cyc), u=fract(cyc); vec3 p0=spot(k-2.), p1=spot(k-1.), p2=spot(k);
      float go=smoothstep(0.,.34,u); vec3 c=aPos.xyz+mix(p1,p2,go)+vec3(0.,sin(uBar*3.14159+aRnd.y*9.)*.08,0.);
      float a0=head(p1-p0), da=mod(head(p2-p1)-a0+3.14159,6.28319)-3.14159, an=a0+da*smoothstep(0.,.2,u);
      float turn=da*smoothstep(0.,.06,u)*smoothstep(.3,.08,u), nip=pow(max(0.,sin(u*31.4)),2.)*smoothstep(.45,.55,u)*smoothstep(.9,.8,u);
      float A=.1+.8*smoothstep(0.,.05,u)*smoothstep(.4,.2,u), ph=uSwim*9.+aRnd.y*40., brake=smoothstep(.2,.3,u)*smoothstep(.55,.35,u);
      ${TEST ? 'if(aRnd.w>.5){ float t=uBar*1.1; c=aPos.xyz+vec3(sin(t)*5.,0.,sin(2.*t)*2.2); vec2 v=vec2(cos(t)*5.,cos(2.*t)*4.4); an=atan(v.x,v.y); turn=-sin(t)*.9; nip=0.; A=.55; brake=0.; }' : ''}
      vec3 f=normalize(vec3(sin(an), -nip*.7+(p2.y-p1.y)*.25*(1.-go), cos(an))); float yaw;
      vec3 q=rig(position,aPart,ph,A,clamp(turn*.55,-1.2,1.2),clamp(turn*.4,-1.,1.),brake,.7,yaw); q.y*=1.35;
      c.xz+=flow(c.xz,uBar).xy*.7; vec3 n, o=place(q*aPos.w*step(.3,uK), bodyN(position), yaw, f, clamp(turn*.3,-.5,.5), n);
      vL=position; vP=aPart; vH=aRnd.z; vN=n; vec4 w=modelMatrix*vec4(c+o,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    varying vec3 vN, vW, vL; varying float vH, vP;
    void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n;
      vec3 c1=vH<.25?vec3(.95,.72,.03):vH<.5?vec3(.02,.3,.85):vH<.75?vec3(.85,.16,.22):vec3(.05,.62,.55), c2=vH<.5?vec3(.02,.03,.09):vec3(.95,.8,.2);
      float stripe=smoothstep(.35,.55,sin(vL.z*(8.+floor(vH*4.)*2.)+vL.y*5.*(vH-.5))), back=smoothstep(.05,.25,vL.y);
      vec3 c=mix(c1,c2,max(stripe*step(.4,fract(vH*7.)), back*.55*step(fract(vH*11.),.5)));
      if(vP>.5) c=mix(c1,c2,step(vL.z,-1.05)*.7)*1.1;
      float eye=length(vec2(vL.z-.68,vL.y-.06)); if(vP<.5){ c=mix(c,vec3(.95),step(eye,.09)); c=mix(c,vec3(.01),step(length(vec2(vL.z-.705,vL.y-.06)),.058)); }
      c*=(.45+.55*max(0.,dot(n,normalize(vec3(-.3,.8,.5)))))*mix(.6,1.05,uDay); c+=vec3(.25)*pow(max(dot(reflect(-v,n),vec3(0.,1.,0.)),0.),8.);
      gl_FragColor=vec4(c,1.); ${END} }`, { side: THREE.DoubleSide });

  // ---- jellyfish: a bell that pumps and trailing arms
  const jellyGeo = () => {
    const pos = [], part = [], idx = [], S = 20, B = 7;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= S; i++) { const t = j / B * 1.75, a = i / S * TAU, r = Math.sin(t); pos.push(Math.cos(a) * r, Math.cos(t) * .8, Math.sin(a) * r); part.push(j / B * .45); }
    for (let j = 0; j < B; j++) for (let i = 0; i < S; i++) { const k = j * (S + 1) + i; idx.push(k, k + S + 1, k + 1, k + 1, k + S + 1, k + S + 2); }
    for (let n = 0; n < 9; n++) { const a = n / 9 * TAU, o = pos.length / 3, rr = n % 3 ? .92 : .35, len = n % 3 ? 2.6 : 3.6;
      for (let j = 0; j <= 12; j++) { const h = j / 12, w = (n % 3 ? .035 : .12) * (1 - h * .8);
        for (const s of [-1, 1]) { pos.push(Math.cos(a) * rr - Math.sin(a) * w * s, -.1 - h * len, Math.sin(a) * rr + Math.cos(a) * w * s); part.push(1 + h); }
        if (j < 12) { const k = o + j * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } }
    return geom(pos, idx, part);
  };
  const jellyMat = () => mat(`
    attribute vec4 aPos, aRnd; attribute float aPart; uniform float uNote[8]; varying float vP, vH, vR, vN; varying vec3 vQ;
    void main(){ vN=uNote[int(mod(float(gl_InstanceID),8.))]; float ph=uBar*6.28319*(aPos.w>3.?1.:2.)+aRnd.y*6.28, pump=sin(ph+.55*sin(ph)); vec3 q=position; vP=aPart; vH=aRnd.z; vQ=position;
      if(aPart<1.){ q.xz*=1.+pump*.16*(.3+aPart*2.); q.y*=1.-pump*.14; }
      else { float h=aPart-1.; q.x+=sin(ph-h*5.+q.z*3.)*.28*h; q.z+=cos(ph*.8-h*4.)*.28*h; q.xz*=1.-h*.25+pump*.1*(1.-h); }
      vec3 c=aPos.xyz; float w=uSwim*.018*(aRnd.w-.5); c.xz=mat2(cos(w),-sin(w),sin(w),cos(w))*c.xz;
      c.y+=sin(uSwim*.23+aRnd.y*9.)*3.+pump*.35-(1.-(aPos.w>10.?uK3:uK2))*70.; c.xz+=flow(c.xz,uBar).xy*2.2;
      if(aPart>=1.){ float h=aPart-1.; q.xz+=flow(c.xz,uBar-h*.5).xy*h*h*1.3; }
      vec4 v=modelViewMatrix*vec4(c+q*aPos.w*(1.+vN*.18)*(aPos.w>10.?step(.02,uK3):1.),1.); vR=abs(normalize(normalMatrix*vec3(position.x,position.y*1.4,position.z)).z); gl_Position=projectionMatrix*v; }`, `
    varying float vP, vH, vR, vN; varying vec3 vQ;
    void main(){ vec3 c=mix(uA, mix(uB,uC,step(.66,vH)), step(.33,vH)); float rim=1.-vR, a;
      if(vP<1.){ a=.3+.6*rim*rim+smoothstep(.36,.45,vP)*.5; float rib=pow(abs(sin(atan(vQ.z,vQ.x)*8.)),24.)*smoothstep(.08,.3,vP); c=c*(.7+rim*.75+rib*.45)+vec3(.3)*smoothstep(.38,.45,vP)+vec3(.2)*rib; }
      else { a=.75*(1.-(vP-1.)); c*=1.2; }
      c=c*(1.+vN*1.3)+vec3(.16)*vN; a=a*(1.+vN*.5);
      gl_FragColor=vec4(c, clamp(a,0.,1.)); ${END} }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });

  // ---- kelp and corals on the rim: only at the sides and behind, the front stays open
  const kelpGeo = () => { const pos = [], idx = [], part = [], J = 36;
    for (let j = 0; j <= J; j++) { const h = j / J, w = (.14 + Math.sin(h * Math.PI) * .75 + Math.abs(Math.sin(j * .9)) * .45) * (1 - h * h * .55);
      pos.push(-w, h, 0, 0, h, 0, w, h, 0); part.push(0, 0, 0);
      if (j < J) { const k = j * 3; for (const c of [k, k + 1]) idx.push(c, c + 3, c + 1, c + 1, c + 3, c + 4); } }
    return geom(pos, idx, part); };
  const sideAngle = () => { const a = rnd(-.68, .1); return Math.random() < .5 ? a : Math.PI - a; };   // sides and behind, never in front of the wall
  const kelp = () => inst(kelpGeo(), 190, ['aPos', 'aRnd'], i => { if (i >= 100) { const e = (i - 100) / 90 * TAU + rnd(-.09, .09), v = i % 3 ? rnd(.02, .12) : rnd(.2, .5), [x, y, z] = wallAt(e, v), r = Math.hypot(x, z), o = (r + (v < .05 ? .8 : .2)) / r;   // hanging on the rock
      return [[x * o, y + .1, z * o, -rnd(1.2, 4.2)], [Math.random(), e + Math.PI / 2 + rnd(-.4, .4), rnd(.45, .85), Math.random()]]; }
    const a = sideAngle(), r = rnd(29, 38), tall = 1 - Math.abs(Math.sin(a)) * .6;
    return [[Math.cos(a) * r, -1.5, Math.sin(a) * r, rnd(9, 20) * tall], [Math.random(), Math.random() * TAU, rnd(1, 1.7), Math.random()]]; });
  const kelpMat = () => mat(`
    attribute vec4 aPos, aRnd; varying float vH, vX, vI;
    void main(){ float h=position.y; vH=h; vX=position.x; vI=aRnd.x; float c=cos(aRnd.y), s=sin(aRnd.y), x=position.x*aRnd.z;
      vec3 p=vec3(c*x, h*aPos.w*uK, s*x);
      if(aPos.w<0.) p.xz+=normalize(aPos.xz)*sin(h*2.4)*1.6;                                    // hanging over the edge
      p.xz+=vec2(-s,c)*(sin(h*31.-uSwim*.9+position.x*2.)*.22*abs(position.x));              // ruffled edge
      p.x+=sin(uSwim*.55+aRnd.y*3.-h*3.2)*.8*h*h; p.z+=sin(uSwim*.37+aRnd.x*9.-h*2.)*.6*h*h;
      float len=abs(aPos.w); vec2 b=flow(aPos.xz, uBar-h*.34-aRnd.x*.08).xy*h*h*len*.34; p.xz+=b;
      if(aPos.w>0.) p.y-=min(dot(b,b)/(len*1.4), h*len*.4)*uK;                                   // it keeps its length while it leans
      gl_Position=projectionMatrix*modelViewMatrix*vec4(aPos.xyz+p,1.); }`, `
    uniform float uKick; varying float vH, vX, vI;
    void main(){ vec3 deep=vec3(.012,.07,.035), lit=mix(vec3(.16,.3,.05),vec3(.05,.3,.2),vI);
      float rib=exp(-vX*vX*60.), vein=pow(.5+.5*sin(vH*120.-abs(vX)*16.),8.)*smoothstep(.05,.3,abs(vX));
      vec3 c=mix(deep, lit, vH*.8+abs(vX)*.25)*(.7+mix(.15,.8,uDay)*(.4+.6*vH));
      c+=rib*vec3(.12,.16,.03)+vein*lit*.5;
      c+=uA*(1.-uDay*.7)*(smoothstep(.8,1.,vH)*.35+smoothstep(.86,1.,sin(vH*46.+vI*20.))*step(.3,abs(vX))*.45);
      c+=mix(uA,vec3(.6,1.,.8),.4)*uKick*(rib*.5+vein*.4+.06)*vH;
      gl_FragColor=vec4(c,1.); ${END} }`, { side: THREE.DoubleSide });
  const coralGeo = () => { const pos = [], idx = [], part = [];                              // a forked tree with round tips
    const branch = (a, d, len, w, depth) => { const s = new THREE.Vector3(-d.z, 0, d.x); if (s.lengthSq() < .01) s.set(1, 0, 0); s.normalize();
      const t = d.clone().cross(s), o = pos.length / 3, bend = t.clone().multiplyScalar(len * .14), rings = [];
      for (let k = 0; k <= 2; k++) rings.push([a.clone().addScaledVector(d, len * k / 2).addScaledVector(bend, Math.sin(k / 2 * Math.PI)), w * (1 - k * .16) * (k % 2 ? 1.12 : 1)]);
      if (!depth) rings.push([rings[2][0].clone().addScaledVector(d, w * .7), w * .15]);
      rings.forEach(([p, ww], k) => { for (let i = 0; i < 4; i++) { const g = i / 4 * TAU, cg = Math.cos(g) * ww, sg = Math.sin(g) * ww;
        pos.push(p.x + s.x * cg + t.x * sg, p.y + s.y * cg + t.y * sg, p.z + s.z * cg + t.z * sg); part.push(depth === 0 ? Math.min(1, k / 2.6) : 0); } });
      for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, p = o + k * 4; idx.push(p + i, p + j, p + 4 + i, p + 4 + i, p + j, p + 4 + j); }
      const b = rings[2][0];
      if (depth) for (let i = 0; i < 3; i++) { const g = i * 2.1 + depth; branch(b, d.clone().add(new THREE.Vector3(Math.cos(g) * .7, .2, Math.sin(g) * .7)).normalize(), len * .76, w * .66, depth - 1); } };
    branch(V3(), new THREE.Vector3(0, 1, 0), .4, .1, 3); return geom(pos, idx, part); };
  const brainGeo = () => { const g = new THREE.IcosahedronGeometry(.55, 4), p = g.attributes.position;   // a dome with winding grooves
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .09 * Math.sin(17 * x + 3 * Math.sin(11 * z)) * Math.sin(15 * z + 3 * Math.sin(13 * y)); p.setXYZ(i, x * f, Math.max(-.1, y) * f * .8, z * f); }
    return g; };
  const fanGeo = () => { const pos = [], idx = [], part = [], N = 24, M = 8;                 // a sea fan, its lattice cut out in the shader
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = (i / N - .5) * 2.3, r = j / M * (1 + .07 * Math.sin(i * 2.1)); pos.push(Math.sin(a) * r, Math.cos(a) * r, Math.sin(a * 3) * r * .08); part.push(j / M); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
    return geom(pos, idx, part); };
  // where things may stand: not on the booth's hexagon, at the speakers, under the dancers' platforms or in the sand path to the front
  const free = (x, z, pad = 0) => { const r = Math.hypot(x, z), ax = Math.abs(x);
    return r > 10.6 + pad && r < 29.6 && !(z > 0 && ax < 6.5 + pad) && Math.hypot(ax - 11.5, z - 3) > 3 + pad && Math.hypot(ax - 15, z - 5) > 4.2 + pad && PLAETZE.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > pr + pad * .5); };
  const spot = (pad, lo = 11, hi = 29.4) => { let x, z; do { const a = Math.random() * TAU, r = Math.sqrt(rnd(lo * lo, hi * hi)); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (!free(x, z, pad)); return [x, z]; };
  // coral gardens: clumps round a few centres, small in front, taller at the sides and the back; a few hang on the edge
  const beds = []; while (beds.length < 26) beds.push(spot(.8, 13, 28.5));
  const garden = i => { for (;;) { const b = beds[i % beds.length], x = b[0] + rnd(-2.4, 2.4), z = b[1] + rnd(-2.4, 2.4); if (free(x, z)) return [x, z]; } };
  const reef = (geo, n, lo, hi, edge = 0) => inst(geo, n, ['aPos', 'aRnd'], i => {
    if (i < edge) { const a = i / edge * TAU + rnd(-.04, .04); const [x, y, z] = wallAt(a, rnd(0, .2)); return [[x, y, z, -rnd(lo, hi) * .6], [Math.random(), Math.random() * TAU, Math.random(), Math.random()]]; }
    const [x, z] = garden(i), tall = z > 4 ? .45 : Math.abs(x) > 17 || z < -16 ? 1.15 : .8;
    return [[x, .05, z, rnd(lo, hi) * tall], [Math.random(), Math.random() * TAU, Math.random(), Math.random()]]; });
  const coralMat = kind => mat(`
    attribute vec4 aPos, aRnd; attribute float aPart; uniform float uCoral[8]; varying float vP, vH, vI, vN; varying vec3 vW, vL;
    void main(){ vN=uCoral[int(mod(floor((atan(aPos.z,aPos.x)/6.28319+.5)*8.),8.))]; float c=cos(aRnd.y), s=sin(aRnd.y); vec3 p=position; vL=p; vH=aRnd.z; vI=aRnd.x; vP=${kind === 1 ? '0.' : 'aPart'}; p.xz=mat2(c,-s,s,c)*p.xz; float w0=abs(aPos.w); if(aPos.w<0.){ vec2 o=normalize(aPos.xz); p.xz+=o*p.y*.8; p.y*=.55; }
      ${kind === 2 ? 'p.x+=sin(uSwim*.6+aRnd.x*9.+position.y*2.)*.07*position.y;' : ''}
      ${kind === 1 ? '' : `p.xz+=flow(aPos.xz,uBar-position.y*.12).xy*position.y*position.y*${kind === 2 ? '.3' : '.2'};`}
      float g=clamp(uK*1.8-aRnd.w*.8,0.,1.)*(1.+vN*.16); vec4 w=modelMatrix*vec4(aPos.xyz+p*w0*g,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    varying float vP, vH, vI, vN; varying vec3 vW, vL;
    void main(){ vec3 hue=vH<.33?vec3(.75,.12,.16):vH<.55?vec3(.85,.34,.06):vH<.78?vec3(.34,.1,.6):vec3(.05,.42,.42); hue=mix(hue,mix(uA,uC,vI),.3);
      vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); float d=max(0.,dot(n,normalize(vec3(-.35,.75,.55))));
      ${kind === 2 ? `float an=atan(vL.x,vL.y), r=length(vL.xy), lat=max(pow(abs(sin(an*30.+sin(r*9.)*1.6)),.35), 0.), ring=abs(sin(r*34.+sin(an*9.)));
      if(vP>.15 && min(lat,ring*1.5)>.55) discard;` : ''}
      float tex=vn(vec2(vL.x*38.+vL.z*17.,vL.y*42.));
      ${kind === 1 ? 'float gr=sin(17.*vL.x+3.*sin(11.*vL.z))*sin(15.*vL.z+3.*sin(13.*vL.y)); hue*=.65+.5*smoothstep(-.2,.5,gr);' : ''}
      vec3 c=hue*(.12+mix(.25,.75,uDay)*d+.25*clamp(vL.y*1.4,0.,1.))*(.8+tex*.4);
      c+=vec3(.9,.95,1.)*vP*vP*.28*${kind === 0 ? '1.' : '.4'};
      c+=hue*(1.-uDay)*(.25+vP*.7);
      c=c*(1.+vN*1.4)+hue*vN*(.2+vP*.5);
      gl_FragColor=vec4(c,1.); ${END} }`, { side: THREE.DoubleSide });

  // ---- the floor: rippled pale sand with slow light from above; it flows in from the edge
  const CAUST = `float caust(vec2 p){ vec2 q=p*.42+vec2(vn(p*.21+uFlow*.11),vn(p*.21-uFlow*.09+3.))*2.6; return pow(clamp(1.-abs(vn(q+uFlow*.09)-vn(q*1.25-uFlow*.07+7.))*2.6,0.,1.),6.); }
    `;
  const sandMat = () => mat(`
    varying vec2 vP; void main(){ vec3 p=position; vP=p.xz; p.y=.14+sin(p.x*.5+sin(p.z*.31)*2.)*sin(p.z*.43)*.05; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, CAUST + `
    varying vec2 vP;
    void main(){ float r=length(vP), front=mix(31.,7.,clamp(uK*1.25,0.,1.))+(vn(vP*.35)-.5)*5.; if(r<front) discard;
      vec2 w=vP+vec2(vn(vP*.13),vn(vP*.13+9.))*7.;                                              // ripples that wander and fork
      vec2 fd=vec2(${FD}), fe=vec2(-fd.y,fd.x); vec3 fl=flow(vP,uBar);
      float rip=sin(dot(w,fd)*3.1+dot(w,fe)*.5-uBar*1.570796-fl.z*2.2), crest=smoothstep(.35,1.,rip), trough=smoothstep(-.35,-1.,rip);
      float grain=vn(vP*9.)*.6+vn(vP*27.)*.4, patchy=vn(vP*.16+4.);
      vec3 c=mix(vec3(.46,.37,.22),vec3(.72,.63,.43),patchy)*(.86+grain*.26);
      c*=1.+crest*.16-trough*.2;
      c=mix(c, vec3(.23,.26,.2), smoothstep(.62,.82,vn(vP*.31+17.))*.55);                       // weedy, darker ground
      c+=vec3(.5,.45,.38)*step(.93,vn(vP*5.+31.))*.35;                                          // shell grit
      c*=mix(vec3(.13,.2,.32), vec3(.8,.9,.92), uDay);
      c+=mix(uA*.18+vec3(.01,.05,.07), vec3(.3,.48,.42), uDay)*caust(vP)*(.55-uCalm*.2);
      vec2 vq=vec2(dot(vP,fd)*.2-uBar*.9-fl.z*1.4, dot(vP,fe)*.9+vn(vP*.2)*2.4);                 // veils of fine sand
      float veil=smoothstep(.48,.82,vn(vq)*.7+vn(vq*2.7)*.3)*(.1+fl.z*.9);
      c=mix(c, vec3(.92,.86,.68)*mix(vec3(.2,.3,.44),vec3(.95,1.,1.),uDay), veil*.75); c*=1.+fl.z*.1;
      c*=1.-.35*smoothstep(12.,9.,r);                                                           // shade round the booth
      c=mix(c, vec3(.8,.85,.8)*mix(.2,1.,uDay), smoothstep(1.2,0.,r-front)*step(uK,.79));
      gl_FragColor=vec4(c,1.); ${END} }`);
  // one lit, vertex-coloured, instanced material for the hard things; sway moves it like weed, crust paints growths on rock
  const floraMat = (o = {}) => mat(`
    attribute vec4 aPos, aRnd; ${o.col ? 'attribute vec3 color; varying vec3 vC;' : ''} attribute float aPart; varying float vP, vI, vH; varying vec3 vW, vL;
    void main(){ vec3 p=position; vL=p; vP=aPart; vI=aRnd.x; vH=aRnd.z; ${o.col ? 'vC=color;' : ''}
      ${o.sway ? `p.x+=sin(uSwim*${o.sway}+aRnd.x*20.+p.y*2.+aPos.x*.3)*.16*p.y*p.y*(1.+aPart); p.z+=cos(uSwim*${o.sway}*.7+aRnd.y*3.+p.y*3.)*.11*p.y*p.y;` : ''}
      ${o.move || ''}
      float c=cos(aRnd.y), s=sin(aRnd.y); p.xz=mat2(c,-s,s,c)*p.xz; float g=clamp(uK*1.8-aRnd.w*.8,0.,1.);
      ${o.flow ? `{ vec2 b=flow(aPos.xz,uBar-position.y*.22-aPart*.12).xy*p.y*p.y*${o.flow}; p.xz+=b; p.y-=min(dot(b,b)*.3,p.y*.35); }` : ''}
      vec4 w=modelMatrix*vec4(aPos.xyz+p*aPos.w*g,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, CAUST + `
    ${o.col ? 'varying vec3 vC;' : ''} varying float vP, vI, vH; varying vec3 vW, vL;
    void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); float d=max(0.,dot(n,normalize(vec3(-.35,.75,.55)))); vec3 hue;
      ${o.hue}
      vec3 c=hue*(.22+mix(.18,.72,uDay)*d+mix(.05,.12,uDay))*(.86+vn(vL.xz*31.+vL.y*23.)*.28);
      c+=mix(uA*.3,vec3(.3,.42,.38),uDay)*caust(vW.xz)*max(0.,n.y)*.35;
      c+=hue*(1.-uDay)*${o.glow || '.18'};
      gl_FragColor=vec4(c,1.); ${END} }`, { side: THREE.DoubleSide });
  const merge = parts => { const pos = [], col = [], part = [], idx = [];                    // [geometry, color, matrix, part] into one
    for (const [g0, hex, m, pt = 0] of parts) { const g = g0.clone(); if (m) g.applyMatrix4(m); const p = g.attributes.position, o = pos.length / 3, c = new THREE.Color(hex);
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(c.r, c.g, c.b); part.push(pt); }
      if (g.index) for (const i of g.index.array) idx.push(o + i); else for (let i = 0; i < p.count; i++) idx.push(o + i); }
    const out = geom(pos, idx, part); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out; };
  const M = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
  const inst2 = (base, n, fill) => { const g = inst(base, n, ['aPos', 'aRnd'], fill); if (base.attributes.color) g.setAttribute('color', base.attributes.color); return g; };
  const R4 = () => [Math.random(), Math.random() * TAU, Math.random(), Math.random()];

  const rockGeo = () => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .22 * Math.sin(x * 4.1 + z * 2.3) * Math.sin(y * 3.7 + x) + .09 * Math.sin(x * 11 + y * 9) * Math.sin(z * 13); p.setXYZ(i, x * f, y * f * .62, z * f); }
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1)); return g; };
  const spongeGeo = () => { const parts = [];                                                // a cluster of open tubes
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .22 + (i % 3) * .12 : 0, h = .45 + (i * 37 % 10) / 10 * .75, w = .09 + (i % 3) * .035;
      parts.push([new THREE.CylinderGeometry(w * 1.25, w * .7, h, 8, 2, true), 0xffffff, M(Math.cos(a) * r, h / 2, Math.sin(a) * r, 1, 1, 1, Math.sin(a) * r * .7, 0, -Math.cos(a) * r * .7)]);
      parts.push([new THREE.TorusGeometry(w * 1.25, w * .24, 4, 8), 0xffffff, M(Math.cos(a) * r * (1 + h * .6), h * .99, Math.sin(a) * r * (1 + h * .6), 1, 1, 1, Math.PI / 2), 1]); }
    return merge(parts); };
  const tableGeo = () => { const top = new THREE.CylinderGeometry(1, .72, .16, 28, 3), p = top.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), f = 1 + .17 * Math.sin(Math.atan2(z, x) * 7) * r + .07 * Math.sin(Math.atan2(z, x) * 17); p.setXYZ(i, x * f, p.getY(i) + .12 * r * r + .05 * Math.sin(x * 14) * Math.sin(z * 13), z * f); }
    const parts = [[new THREE.CylinderGeometry(.16, .3, .8, 9), 0x8a7a6a, M(0, .4, 0)], [top, 0xffffff, M(0, .84, 0)], [top, 0xffffff, M(.35, .5, .2, .55), .5]];
    for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt(i / 70) * .95; parts.push([new THREE.ConeGeometry(.035, .14, 4), 0xffffff, M(Math.cos(a) * r, .98 + .12 * r * r, Math.sin(a) * r), 1]); }
    return merge(parts); };
  const anemGeo = () => { const parts = [[new THREE.CylinderGeometry(.46, .56, .32, 14), 0x6a2440, M(0, .16, 0)]];
    for (let i = 0; i < 64; i++) { const a = i * 2.39996, r = Math.sqrt(i / 64) * .5, h = .55 + (i % 5) * .08, t = new THREE.CylinderGeometry(.034, .06, h, 5, 2, true); t.translate(0, h / 2, 0);
      parts.push([t, 0xffffff, M(Math.cos(a) * r, .28, Math.sin(a) * r, 1, 1, 1, Math.sin(a) * r * 1.5, 0, -Math.cos(a) * r * 1.5)]);
      parts.push([new THREE.IcosahedronGeometry(.052, 0), 0xffffff, M(Math.cos(a) * r * (1 + h * 1.25), .28 + h * Math.cos(r * 1.5), Math.sin(a) * r * (1 + h * 1.25)), 1]); }
    return merge(parts); };
  const grassGeo = () => { const pos = [], idx = [], part = [];
    for (let b = 0; b < 7; b++) { const a = b * 2.4, ox = Math.cos(a) * .22, oz = Math.sin(a) * .22, h = .7 + (b * 7 % 5) * .15, o = pos.length / 3;
      for (let j = 0; j <= 4; j++) { const t = j / 4, w = .05 * (1 - t * .75), lean = t * t * .3; pos.push(ox + Math.cos(a) * lean - Math.sin(a) * w, t * h, oz + Math.sin(a) * lean + Math.cos(a) * w, ox + Math.cos(a) * lean + Math.sin(a) * w, t * h, oz + Math.sin(a) * lean - Math.cos(a) * w); part.push(t * .5, t * .5);
        if (j < 4) { const k = o + j * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } }
    return geom(pos, idx, part); };
  const clamGeo = () => { const parts = [];
    for (const up of [-1, 1]) { const g = new THREE.SphereGeometry(1, 40, 8, 0, Math.PI, 0, Math.PI / 2), p = g.attributes.position;   // half a fluted dome
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .13 * Math.cos(Math.atan2(x, z) * 11); p.setXYZ(i, x * f, y * f * .5, z * f * .8); }
      parts.push([g, 0xd9ccb2, up > 0 ? M(0, .42, 0, 1, 1, 1, -.55) : M(0, .42, 0, 1, -1, 1, .12), up > 0 ? 1 : 0]); }
    const lip = new THREE.TorusGeometry(.72, .13, 8, 48), p = lip.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), f = 1 + .12 * Math.sin(Math.atan2(y, x) * 13); p.setXYZ(i, x * f, y * f * .62, p.getZ(i)); }
    parts.push([lip, 0x1fb6c9, M(0, .46, .3, 1, 1, 1, Math.PI / 2 - .2), .5]); return merge(parts); };
  // starfish, urchins, shells and the amphora: still things, one mesh, placed by hand and by chance
  const decorGeo = () => { const parts = [];
    const star = (() => { const pos = [0, .2, 0], idx = []; const N = 10; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, arm = Math.pow(Math.abs(Math.cos(a * 2.5)), 6), r = .22 + arm * .78; pos.push(Math.cos(a) * r, .02 + (1 - arm) * .04, Math.sin(a) * r); if (i) idx.push(0, i + 1, i); } return geom(pos, idx); })();
    for (let i = 0; i < 26; i++) { const [x, z] = i < 7 ? [rnd(-6, 6), rnd(12, 28)] : spot(0), sc = rnd(.45, .95), ry = rnd(0, TAU); parts.push([star, [0xd9481f, 0xc92a4a, 0x8a3fb0, 0xe08a1e][i % 4], M(x, .17, z, sc, sc, sc, 0, ry)]);
      for (let k = 0; k < 5; k++) { const a = -(k * TAU / 5) ; parts.push([new THREE.IcosahedronGeometry(.05, 0), 0xf3d9a0, M(x + Math.cos(a - ry) * sc * .4, .17 + sc * .13, z + Math.sin(a - ry) * sc * .4, sc)]); } }
    for (let i = 0; i < 14; i++) { const [x, z] = spot(0), sc = rnd(.3, .55); parts.push([new THREE.IcosahedronGeometry(.6, 1), 0x1a0f2a, M(x, .2 + sc * .4, z, sc)]);
      for (let k = 0; k < 46; k++) { const y = 1 - k / 46 * 1.35, a = k * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), sp = new THREE.ConeGeometry(.035, .8, 3); sp.translate(0, .9, 0);
        sp.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); parts.push([sp, 0x3a1f5c, M(x, .2 + sc * .4, z, sc)]); } }
    const spiral = (() => { const pos = [], idx = [], N = 60, K = 8; for (let j = 0; j <= N; j++) { const t = j / N, a = t * TAU * 2.6, R = .45 * (1 - t), r = .26 * (1 - t) + .012;
        for (let i = 0; i <= K; i++) { const b = i / K * TAU, rr = R + Math.cos(b) * r; pos.push(Math.cos(a) * rr, t * .75 + Math.sin(b) * r, Math.sin(a) * rr); if (j < N && i < K) { const q = j * (K + 1) + i; idx.push(q, q + K + 1, q + 1, q + 1, q + K + 1, q + K + 2); } } } return geom(pos, idx); })();
    for (let i = 0; i < 16; i++) { const [x, z] = i < 6 ? [rnd(-6, 6), rnd(13, 27)] : spot(0); parts.push([spiral, [0xf0d4b0, 0xe8a58a, 0xd9c8e8][i % 3], M(x, .28, z, rnd(.5, .9), undefined, undefined, rnd(1.1, 1.7), rnd(0, TAU))]); }
    // the amphora, tipped over and half in the sand
    const amph = new THREE.LatheGeometry([[0, 0], [.14, .02], [.34, .35], [.62, .95], [.68, 1.4], [.55, 1.85], [.28, 2.15], [.22, 2.5], [.34, 2.66], [.27, 2.7], [.2, 2.62]].map(p => new THREE.Vector2(...p)), 24);
    const am = M(19.5, .1, 13.5, 1.5, 1.5, 1.5, 0, -.7, 1.22); parts.push([amph, 0xb4643a, am]);
    for (const y of [.95, 1.45, 1.8]) parts.push([new THREE.TorusGeometry(y > 1.6 ? .57 : .665, .025, 5, 28), 0x4a2416, am.clone().multiply(M(0, y, 0, 1, 1, 1, Math.PI / 2))]);
    for (const sx of [-1, 1]) parts.push([new THREE.TorusGeometry(.3, .06, 6, 16, Math.PI), 0x9a5030, am.clone().multiply(M(sx * .36, 2.12, 0, 1, 1.25, 1, 0, 0, -sx * Math.PI / 2))]);
    for (let i = 0; i < 24; i++) parts.push([new THREE.IcosahedronGeometry(.11, 0), [0x6d8a5a, 0xc7b79a, 0x7a4a6a][i % 3], am.clone().multiply(M(Math.cos(i * 2.4) * .6, .6 + i % 9 * .17, Math.sin(i * 2.4) * .6, 1, .7, 1))]);
    return merge(parts); };
  const crabGeo = () => { const parts = [], leg = (x, y, z, x2, y2, z2, w, c, pt) => { const a = new THREE.Vector3(x, y, z), d = new THREE.Vector3(x2, y2, z2).sub(a), g = new THREE.CylinderGeometry(w * .6, w, d.length(), 6); g.translate(0, d.length() / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); parts.push([g, c, M(x, y, z), pt]); };
    parts.push([new THREE.SphereGeometry(.7, 20, 12), 0xc2401c, M(0, .55, 0, 1.15, .5, .85)]);
    for (const sx of [-1, 1]) { for (let i = 0; i < 4; i++) { const z = .35 - i * .27, pt = 1 + (i + (sx > 0 ? 1 : 0)) % 2; leg(sx * .6, .5, z, sx * 1.15, .85, z * 1.6, .1, 0xc2401c, pt); leg(sx * 1.15, .85, z * 1.6, sx * 1.5, 0, z * 2.1, .075, 0xe0702c, pt); }
      leg(sx * .5, .55, .45, sx * .95, .7, .85, .13, 0xc2401c, 0);
      parts.push([new THREE.SphereGeometry(.3, 12, 8), 0xd9541f, M(sx * .95, .72, 1.05, .8, .6, 1.2)]); parts.push([new THREE.ConeGeometry(.11, .5, 7), 0xf0d0a0, M(sx * .84, .78, 1.45, 1, 1, 1, Math.PI / 2)]);
      parts.push([new THREE.SphereGeometry(.09, 8, 6), 0x0a0806, M(sx * .2, 1.02, .55)]); leg(sx * .17, .75, .5, sx * .2, .98, .55, .045, 0xc2401c, 0); }
    return merge(parts); };
  const rayGeo = () => { const g = new THREE.PlaneGeometry(2, 2, 20, 14); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getZ(i), sp = Math.abs(x); p.setXYZ(i, x, .14 * Math.max(0, 1 - sp * 2.2) * Math.max(0, 1 - Math.abs(v)), v * .9 * (1 - Math.pow(sp, .75)) - sp * sp * .25); }
    const tail = geom([-.035, 0, -.6, .035, 0, -.6, 0, 0, -2.2], [0, 1, 2]), wing = g.toNonIndexed();
    return merge([[wing, 0xffffff], [tail, 0xffffff]]); };

  const floor = g => {
    add(g, new THREE.RingGeometry(8.4, 30.35, 144, 22).rotateX(-Math.PI / 2), sandMat());
    const rocks = []; while (rocks.length < 46) { const [x, z] = rocks.length < 30 ? garden(rocks.length) : spot(.4, 22, 29); rocks.push([x, z]); }
    add(g, inst2(rockGeo(), 46, i => [[rocks[i][0], .2, rocks[i][1], rnd(.55, 1.5) * (rocks[i][1] > 6 ? .6 : 1)], R4()]), floraMat({ glow: '.1', hue: `
      float a=vn(vL.xz*3.+vI*40.), b=vn(vL.zy*4.3+vI*17.); hue=mix(vec3(.11,.1,.09),vec3(.24,.2,.16),vn(vL.xy*5.));
      hue=mix(hue, vec3(.55,.1,.32), smoothstep(.6,.68,a)); hue=mix(hue, vec3(.82,.46,.08), smoothstep(.66,.72,b)); hue=mix(hue, vec3(.08,.34,.22), smoothstep(.66,.74,vn(vL.xy*3.6+9.)));
      hue+=step(.86,vn(vL.xz*19.))*.12;` }));
    add(g, inst2(spongeGeo(), 34, i => { const r = rocks[i % 30]; return [[r[0] + rnd(-.9, .9), .25, r[1] + rnd(-.9, .9), rnd(.8, 1.9) * (r[1] > 6 ? .55 : 1)], R4()]; }), floraMat({ col: true, glow: '.25', flow: '.05',
      hue: 'hue=vH<.33?vec3(.85,.34,.04):vH<.66?vec3(.5,.12,.55):vec3(.85,.66,.08); hue*=(.75+.45*smoothstep(0.,1.,vL.y))*(1.+vP*.35);' }));
    add(g, inst2(tableGeo(), 20, i => { const [x, z] = garden(i + 7); return [[x, .05, z, rnd(1, 2.3) * (z > 4 ? .55 : 1)], R4()]; }), floraMat({ col: true,
      hue: 'hue=(vH<.33?vec3(.14,.45,.34):vH<.66?vec3(.62,.3,.12):vec3(.3,.26,.66))*(vC.r>.9?1.:.6); hue=mix(hue,vec3(.9,.85,.7),step(.9,vP)*.45);' }));
    const nests = []; for (const c of [[-9, 14], [9.5, 15.5], [-21, -2], [20, -6], [-13, -17], [14, -18], [-22, 12], [8, 23], [-8.5, 24], [0, -20], [24, 4]]) if (free(c[0], c[1]) || c[1] > 0) nests.push(c);
    add(g, inst2(anemGeo(), nests.length, i => [[nests[i][0], .12, nests[i][1], nests[i][1] > 6 ? 1.15 : 1.6], R4()]), floraMat({ col: true, sway: '.9', glow: '.4', flow: '.6',
      hue: 'hue=vH<.34?vec3(.85,.22,.45):vH<.67?vec3(.2,.62,.3):vec3(.5,.28,.82); hue=vC.r<.9?vec3(.2,.04,.1):mix(hue*(.6+vL.y*.5),vec3(.95,.85,.8),step(.5,vP));' }));
    const clown = add(g, inst(fishGeo, nests.length * 4, ['aPos', 'aRnd'], i => { const c = nests[i % nests.length]; return [[c[0], c[1] > 6 ? 1.3 : 1.8, c[1], rnd(.38, .62)], R4()]; }), mat(`
      attribute vec4 aPos, aRnd; attribute float aPart; varying vec3 vL; varying float vP, vD; ${fishVS}
      void main(){ float w=uSwim*(.5+aRnd.x*.5)*(aRnd.z<.5?1.:-1.)+aRnd.y; float r=.75+aRnd.w*.7+sin(w*2.3)*.25; vec3 c=vec3(cos(w)*r, sin(w*1.7+aRnd.x*9.)*.35, sin(w)*r);
        vec3 f=normalize(vec3(-sin(w),0.,cos(w)))*(aRnd.z<.5?1.:-1.), s=vec3(f.z,0.,-f.x); float yaw; vec2 gt=gait(aRnd.y); vec3 q=rig(position,aPart,uSwim*8.+aRnd.y*7.,gt.x,(aRnd.z<.5?-.45:.45),(aRnd.z<.5?-.45:.45),gt.y,0.,yaw)*aPos.w*step(.3,uK);
        q.y*=1.15; vL=position; vP=aPart; vD=clamp(.7+position.y,0.,1.); c.xz+=flow(aPos.xz,uBar).xy*.7; gl_Position=projectionMatrix*modelViewMatrix*vec4(aPos.xyz+c+s*q.x+vec3(0.,q.y,0.)+f*q.z,1.); }`, `
      varying vec3 vL; varying float vP, vD;
      void main(){ float z=vL.z, b=min(min(abs(z-.42+vL.y*vL.y*.6), abs(z+.14-.12*(1.-abs(vL.y)*4.))), abs(z+.68));
        vec3 c=vec3(.95,.33,.02); c=mix(c,vec3(.02),smoothstep(.14,.12,b)); c=mix(c,vec3(.93),smoothstep(.1,.08,b));
        if(vP>.5) c=mix(vec3(.95,.4,.02),vec3(.03),step(.4,abs(vL.y))+step(.34,abs(vL.x)));
        if(length(vec2(z-.72,vL.y-.07))<.07) c=vec3(.02);
        gl_FragColor=vec4(c*(.5+.6*vD)*mix(.55,1.,uDay),1.); ${END} }`, { side: THREE.DoubleSide }));
    add(g, inst(grassGeo(), 620, ['aPos', 'aRnd'], i => { const b = beds[i % beds.length]; let x, z; do { x = b[0] + rnd(-4.2, 4.2); z = b[1] + rnd(-4.2, 4.2); } while (!free(x, z, -.3)); return [[x, .1, z, rnd(.7, 1.7) * (z > 6 ? .6 : 1)], R4()]; }),
      floraMat({ sway: '1.3', glow: '.14', flow: '.75', hue: 'hue=mix(vec3(.03,.16,.06), mix(vec3(.28,.5,.1),vec3(.1,.45,.3),vI), vP*2.);' }));
    const clams = [[-10, 19], [11, 21], [-23, 5], [22, -10], [-16, -16], [6.5, -23]];
    add(g, inst2(clamGeo(), 6, i => [[clams[i][0], .05, clams[i][1], clams[i][1] > 6 ? 1.3 : 1.8], [Math.random(), Math.atan2(clams[i][0], clams[i][1]) * -1 + rnd(-.5, .5), Math.random(), 0]]), floraMat({ col: true, glow: '.12',
      move: 'if(aPart>.75){ float o=(sin(uSwim*.35+aRnd.x*9.)*.5+.5)*.14; vec2 q=p.yz-vec2(.42,-.75); p.yz=vec2(.42,-.75)+mat2(cos(o),sin(o),-sin(o),cos(o))*q; }',
      hue: 'hue=vC; if(vC.r<.5) hue=mix(vC,vec3(.45,.14,.62),step(.55,vn(vL.xz*14.))); else hue*=.55+.45*vn(vec2(atan(vL.x,vL.z)*3.,length(vL.xz)*14.));' }));
    add(g, inst2(decorGeo(), 1, () => [[0, 0, 0, 1], [0, 0, 0, 0]]), floraMat({ col: true, hue: 'hue=vC;' }));
    // one crab, walking sideways along the front of the garden, stopping now and then
    add(g, inst2(crabGeo(), 1, () => [[0, .12, 0, 1.35], [0, 0, 0, 0]]), floraMat({ col: true, glow: '.2', hue: 'hue=vC*(.85+.3*vn(vL.xz*7.));',
      move: `float t=uSwim*.045, go=t+sin(t*9.)*.1; float an=1.05+sin(go)*.42, step_=1.+cos(t*9.)*.9;
        if(aPart>.5){ float ph=uSwim*7.*clamp(step_,0.,1.)+aPart*3.14159; p.y+=max(0.,sin(ph))*.16*smoothstep(.6,1.4,abs(p.x)); p.x+=cos(ph)*.1*smoothstep(.6,1.4,abs(p.x)); }
        float yaw=1.5708-an; p.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p.xz; p.xz+=vec2(cos(an),sin(an))*23./1.35;` }));
    // rays gliding low over the ground, far side of the booth and the flanks
    add(g, inst2(rayGeo(), 3, i => [[0, [2.3, 3.4, 2.8][i], 0, [2.4, 1.7, 2][i]], [i / 3, 0, i * 2.2, 0]]), floraMat({ col: true, glow: '.2',
      hue: 'float sp=step(.72,vn(vL.xz*9.)); hue=mix(vec3(.2,.25,.34), vec3(.7,.75,.72), sp*.8); if(n.y<0.) hue=vec3(.75,.74,.68);',
      move: `float x_=abs(p.x); p.y+=sin(uSwim*1.7+aRnd.x*9.-x_*2.2+p.z)*.34*x_*x_+sin(uSwim*.5+aRnd.x*5.)*.12;
        float an=aRnd.z+uSwim*.05, rr=19.+4.*sin(an*2.+aRnd.x*6.); float yaw=-an; p.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p.xz;
        p.xz+=vec2(cos(an),sin(an))*rr/aPos.w; p.xz+=flow(vec2(cos(an),sin(an))*rr,uBar).xy*.5/aPos.w; p.y+=max(0.,sin(an))*2.5/aPos.w;` }));
  };

  // ---- the big ones: three mantas and two turtles glide in wide arcs over the booth, one lap in 32 to 48 bars; their shadows run over the sand.
  // k = which animal (0..2 manta, 3..4 turtle), t in bars; path and heading are the same for body and shadow
  const BIG = `vec3 bigPath(float k, float t){ float turtle=step(2.5,k), dir=mod(k,2.)<.5?1.:-1.;
      float a=dir*t*6.28319/(turtle>.5?48.:32.+k*4.)+k*2.4, R=(turtle>.5?16.5:21.)+mod(k,3.)*2.+3.*sin(2.*a+k);
      return vec3(cos(a)*R, (turtle>.5?13.5+(k-3.)*2.5:17.+k*2.6)+2.6*sin(a*2.+k*1.7)+1.2*sin(a*3.), sin(a)*R*.72+3.); }
    void bigFrame(float k, float t, out vec3 c, out vec3 f, out float turn){ c=bigPath(k,t); vec3 n=bigPath(k,t+.6), b=bigPath(k,t-.6); f=normalize(n-b);
      turn=dot(normalize(n-c)-normalize(c-b), normalize(cross(vec3(0.,1.,0.),f))); }
    `;
  const mantaGeo = () => { const pos = [], idx = [], part = [], NX = 40, NZ = 12;
    const grid = (pt, nx, nz, at) => { const o = pos.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { pos.push(...at(i / nx, j / nz)); part.push(pt); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = o + j * (nx + 1) + i; idx.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } };
    for (const top of [1, -1]) grid(top > 0 ? 0 : 1, NX, NZ, (u, v) => { const x = u * 2 - 1, sp = Math.abs(x), front = .46 - .3 * sp - .46 * sp * sp, back = -.44 + .14 * Math.sin(sp * Math.PI * .7),
      z = back + (front - back) * v, th = .15 * Math.pow(Math.max(0, 1 - sp * 1.8), 1.3) + .018 * (1 - sp); return [x, th * Math.sin(Math.PI * Math.min(.97, v * .9 + .05)) * (top > 0 ? 1 : -.6), z]; });
    for (const x of [-1, 1]) grid(2, 3, 6, (u, v) => [x * (.1 + .05 * (u - .5) * (1 - v * .7) + v * .03), -.01, .42 + v * .2]);             // the two head fins
    grid(3, 2, 18, (u, v) => [(u - .5) * .035 * (1 - v), 0, -.44 - v * 1.15]);
    return geom(pos, idx, part); };
  const mantaMat = () => mat(`
    attribute vec4 aPos; attribute float aPart; varying vec3 vN, vW, vL; varying float vP; ${BIG}
    vec3 shape(vec3 q, float ph, float A, float turn){ float sp=abs(q.x);
      if(aPart>2.5){ float d=-.44-q.z; q.x+=sin(ph-4.-d*3.)*.09*d; q.y+=sin(ph-3.-d*2.5)*.11*d; return q; }
      float a=A*sin(ph-sp*2.6)*pow(sp,1.5)*.95 - turn*q.x*.5;                                   // the beat runs from the body out to the tips
      q.y+=a*.62; q.x*=1.-a*a*.16; q.y+=sin(ph+1.2)*A*.06*(1.-sp) + sin(ph-2.4-q.z*3.)*.03*smoothstep(-.2,-.5,q.z);
      if(aPart>1.5){ float d=q.z-.42; q.y-=d*d*(1.2+sin(ph*.5+sign(q.x))*.8); }                 // head fins curl
      return q; }
    void main(){ float k=aPos.x, t=uBar; vec3 c,f; float turn; bigFrame(k,t,c,f,turn);
      float ph=t*3.14159+k*2.1, A=.35+.65*smoothstep(-.3,.5,sin(t*.785398+k*3.));                // beats, then glides
      vec3 q=shape(position,ph,A,turn), qx=shape(position+vec3(.03,0.,0.),ph,A,turn), qz=shape(position+vec3(0.,0.,.03),ph,A,turn);
      vec3 n=normalize(cross(qz-q,qx-q));
      float roll=clamp(turn*1.6,-.45,.45); vec3 s=normalize(cross(vec3(0.,1.,0.),f)), up=cross(f,s), s2=s*cos(roll)-up*sin(roll), u2=up*cos(roll)+s*sin(roll);
      vec3 o=(s2*q.x+u2*q.y+f*q.z)*aPos.y*uK2; c.xz+=flow(c.xz,t).xy*1.2; c.y+=(1.-uK2)*40.-sin(ph)*A*.25;
      vN=mat3(modelMatrix)*(s2*n.x+u2*n.y+f*n.z); vL=position; vP=aPart; vec4 w=modelMatrix*vec4(c+o,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    varying vec3 vN, vW, vL; varying float vP;
    void main(){ vec3 v=normalize(cameraPosition-vW), n=normalize(vN); if(dot(n,v)<0.) n=-n;
      float sp=abs(vL.x), belly=step(.5,vP)*step(vP,1.5);
      vec3 c=mix(vec3(.022,.038,.075), vec3(.07,.11,.17), vn(vL.xz*5.));
      vec2 sh=vec2(sp-.27,(vL.z-.2)*2.1); c=mix(c, vec3(.62,.68,.7), smoothstep(.24,.12,length(sh)+(vn(vL.xz*14.)-.5)*.09)*(1.-belly));   // white shoulders
      if(belly>.5){ c=vec3(.78,.8,.76)*(1.-.75*step(.8,vn(vL.xz*17.))*smoothstep(.5,.2,sp)*smoothstep(.3,0.,vL.z)); c=mix(c,vec3(.05,.07,.1),smoothstep(.55,.95,sp)); }
      if(vP>1.5) c=vec3(.03,.05,.09);
      float eye=length(vec2(sp-.16,vL.z-.36)); if(vP<1.5&&eye<.028) c=vec3(.01)+vec3(.8)*step(length(vec2(sp-.153,vL.z-.367)),.008);
      float d=max(0.,dot(n,normalize(vec3(-.3,.8,.45))));
      vec3 col=c*(.45+.85*d)*mix(.55,1.1,uDay)+mix(uA*.6,vec3(.25,.55,.65),uDay)*pow(1.-abs(dot(n,v)),3.)*.6;
      col+=vec3(.2,.35,.35)*pow(clamp(1.-abs(vn(vW.xz*.45+uFlow*.1)-vn(vW.xz*.55-uFlow*.08+7.))*2.6,0.,1.),5.)*max(0.,n.y)*uDay*.6;
      gl_FragColor=vec4(col,1.); ${END} }`, { side: THREE.DoubleSide });
  const turtleGeo = () => { const parts = [], M4 = (x, y, z, sx, sy, sz, ry = 0) => new THREE.Matrix4().compose(V3().set(x, y, z), new THREE.Quaternion().setFromAxisAngle(V3().set(0, 1, 0), ry), V3().set(sx, sy, sz));
    parts.push([new THREE.SphereGeometry(1, 24, 9, 0, TAU, 0, Math.PI / 2), 0xffffff, M4(0, 0, 0, .78, .42, 1), 1], [new THREE.SphereGeometry(1, 24, 5, 0, TAU, Math.PI / 2, Math.PI / 2), 0xffffff, M4(0, 0, 0, .76, .2, .97), 6]);
    parts.push([new THREE.SphereGeometry(1, 12, 9), 0xffffff, M4(0, .03, 1.18, .24, .2, .34), 0], [new THREE.CylinderGeometry(.13, .19, .5, 8).rotateX(Math.PI / 2), 0xffffff, M4(0, 0, .92, 1, 1, 1), 0], [new THREE.ConeGeometry(.1, .35, 6).rotateX(-Math.PI / 2), 0xffffff, M4(0, -.03, -1.08, 1, 1, 1), 0]);
    for (const x of [-1, 1]) { const front = new THREE.SphereGeometry(1, 14, 6), rear = new THREE.SphereGeometry(1, 10, 5), p = front.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i); p.setZ(i, p.getZ(i) * (1 - .55 * Math.max(0, u * x)) - .5 * Math.pow(Math.max(0, u * x), 2)); }
      parts.push([front, 0xffffff, M4(x * 1.22, -.04, .45, .72, .055, .26), x < 0 ? 2 : 3], [rear, 0xffffff, M4(x * .66, -.08, -.86, .34, .045, .2, x * .7), x < 0 ? 4 : 5]); }
    const g = merge(parts); g.computeVertexNormals(); return g; };
  const turtleMat = () => mat(`
    attribute vec4 aPos; attribute float aPart; varying vec3 vN, vW, vL; varying float vP; ${BIG}
    void main(){ float k=aPos.x, t=uBar; vec3 c,f; float turn; bigFrame(k,t,c,f,turn);
      vec3 q=position, n=normal; float ph=t*3.14159+k*1.9, pt=floor(aPart+.5);
      if(pt>1.5&&pt<5.5){ float x=mod(pt,2.)<.5?-1.:1., front=step(pt,3.5); vec3 at=front>.5?vec3(x*.55,0.,.55):vec3(x*.45,-.05,-.7), r=q-at; float d=length(r);
        float stroke=sin(ph-d*1.5), lift=(front>.5?.62:.22)*stroke*x, sweep=(front>.5?.45:.3)*sin(ph-d*1.5+1.7)*x - turn*.6*(1.-front);      // the tip lags: it swings through
        r.xy=mat2(cos(lift),sin(lift),-sin(lift),cos(lift))*r.xy; r.xz=mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep))*r.xz; q=at+r;
        n.xy=mat2(cos(lift),sin(lift),-sin(lift),cos(lift))*n.xy; }
      else if(q.z>.8&&pt<.5){ q.x+=turn*(q.z-.8)*.8; q.y+=sin(ph*.5)*(q.z-.8)*.12; }              // the head looks into the curve
      float roll=clamp(turn*1.4,-.4,.4); vec3 s=normalize(cross(vec3(0.,1.,0.),f)), up=cross(f,s), s2=s*cos(roll)-up*sin(roll), u2=up*cos(roll)+s*sin(roll);
      vec3 o=(s2*q.x+u2*q.y+f*q.z)*aPos.y*uK2; c.xz+=flow(c.xz,t).xy; c.y+=(1.-uK2)*40.+sin(ph-1.)*.2;
      vN=mat3(modelMatrix)*(s2*n.x+u2*n.y+f*n.z); vL=position; vP=aPart; vec4 w=modelMatrix*vec4(c+o,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    varying vec3 vN, vW, vL; varying float vP;
    void main(){ vec3 v=normalize(cameraPosition-vW), n=normalize(vN); if(dot(n,v)<0.) n=-n;
      vec2 g=vL.xz*vec2(3.4,2.7); g.x+=.5*step(1.,mod(g.y,2.)); vec2 cell=abs(fract(g)-.5); float seam=smoothstep(.36,.47,max(cell.x,cell.y));
      vec3 skin=mix(vec3(.62,.56,.36), vec3(.09,.17,.11), smoothstep(.35,.6,vn(vL.xz*13.+vL.y*9.)));
      vec3 c=skin;
      if(vP>.5&&vP<1.5){ c=mix(vec3(.11,.17,.07), vec3(.5,.3,.09), smoothstep(.4,.75,vn(vL.xz*7.+floor(g)*3.1))); c=mix(c, vec3(.55,.48,.26), seam); c=mix(c, vec3(.45,.38,.2), smoothstep(.12,.02,vL.y)); }
      if(vP>5.5) c=vec3(.7,.62,.38);
      if(vP<.5){ float eye=length(vec3(abs(vL.x)-.2,vL.y-.08,vL.z-1.3)); if(eye<.075) c=vec3(.01)+vec3(.8)*step(length(vec3(abs(vL.x)-.21,vL.y-.11,vL.z-1.33)),.025); }
      float d=max(0.,dot(n,normalize(vec3(-.3,.8,.45))));
      vec3 col=c*(.4+.8*d)*mix(.5,1.1,uDay)+mix(uA*.4,vec3(.2,.4,.45),uDay)*pow(1.-abs(dot(n,v)),3.)*.5;
      gl_FragColor=vec4(col,1.); ${END} }`, { side: THREE.DoubleSide });
  const shadeMat = () => mat(`
    attribute vec4 aPos; varying vec2 vU; varying float vA; ${BIG}
    void main(){ float k=aPos.x, t=uBar; vec3 c,f; float turn; bigFrame(k,t,c,f,turn); c.xz+=flow(c.xz,t).xy*1.1;
      vec2 fw=normalize(f.xz), sd=vec2(fw.y,-fw.x); float turtle=step(2.5,k), h=c.y, wide=turtle>.5?1.:.94-.14*abs(sin(t*3.14159+k*2.1));
      vec2 q=position.xz; vec2 p=c.xz+vec2(8.,11.)*h/34.+(sd*q.x*wide+fw*q.y)*aPos.y*(turtle>.5?1.6:1.15);      // the light falls from the back left
      vU=q; vA=uK2*(1.-.012*h)*(1.-smoothstep(27.,30.,length(p)))*smoothstep(8.6,10.,length(p));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.26,p.y,1.); }`, `
    varying vec2 vU; varying float vA;
    void main(){ float d=abs(vU.x)*.75+abs(vU.y+abs(vU.x)*.35)*1.35; float a=smoothstep(1.,.35,max(d, length(vU*vec2(.85,1.15))*.9))*vA; if(a<.01) discard;
      gl_FragColor=vec4(mix(vec3(.004,.01,.03), vec3(.03,.1,.14), uDay), a*.66); ${END} }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  // for the camera (16b-regie): where the first manta flies now, in the world; same path as BIG
  const mantaAt = (t, v) => { const a = t * TAU / 32, R = 21 + 3 * Math.sin(2 * a); return island.localToWorld(v.set(Math.cos(a) * R, 17 + 2.6 * Math.sin(a * 2) + 1.2 * Math.sin(a * 3), Math.sin(a) * R * .72 + 3)); };
  window.FLUT = { manta: (p, ahead) => { const t = U.uBar.value; mantaAt(t, p); mantaAt(t + 1.2, ahead); } };
  const bigOnes = g => {                                                                        // [which animal, size]
    const rows = list => i => [[...list[i], 0, 0]];
    add(g, inst(mantaGeo(), 3, ['aPos'], rows([[0, 9], [1, 7], [2, 5.4]])), mantaMat());
    const shell = turtleGeo(), turtles = inst(shell, 2, ['aPos'], rows([[3, 3.6], [4, 2.4]])); turtles.setAttribute('normal', shell.getAttribute('normal')); add(g, turtles, turtleMat());
    add(g, inst(new THREE.PlaneGeometry(2, 2).rotateX(Math.PI / 2), 5, ['aPos'], rows([[0, 9], [1, 7], [2, 5.4], [3, 3.6], [4, 2.4]])), shadeMat()).renderOrder = 2; };

  // ---- what drifts in the water, one draw: plankton, sand grains the swell lifts, strings of bubbles. aP = x, y, z, kind
  const drift = () => { const n = 5000, a = new Float32Array(n * 4), src = Array.from({ length: 14 }, () => spot(0, 14, 29));
    for (let i = 0; i < n; i++) { const kind = i < 2200 ? 0 : i < 3300 ? 1 : i < 3600 ? 2 : 3;
      if (kind === 3) { const e = Math.random() * TAU, r = rnd(32, 120); a.set([Math.cos(e) * r, Math.random() * 90, Math.sin(e) * r * .8 - 10, 3], i * 4); continue; }
      if (kind === 2) { const b = src[i % 14]; a.set([b[0] + rnd(-.3, .3), Math.random(), b[1] + rnd(-.3, .3), 2], i * 4); }
      else a.set([rnd(-36, 36), kind ? Math.random() : rnd(.6, 24), rnd(-30, 34), kind], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(a, 4));
    const pts = new THREE.Points(g, mat(`attribute vec4 aP; varying float vA, vK;
      void main(){ vec3 p=aP.xyz; float h=fract(sin(dot(aP.xz,vec2(12.9,78.2)))*437.5); vK=aP.w; float size;
        if(aP.w>2.5){ p.y=mod(aP.y-uBar*(.35+h*.4),90.)-30.; p.xz+=flow(p.xz,uBar-h).xy*3.; vA=(.16+.3*h)*smoothstep(0.,8.,p.y+30.)*smoothstep(60.,50.,p.y); size=.14+h*.2; vK=0.; }
        else if(aP.w<1.5){ p.x=mod(p.x+uBar*(aP.w<.5?.7:1.9)*(.6+h*.8)+36.,72.)-36.; vec3 f=flow(p.xz,uBar-h*.2);
          if(aP.w<.5){ p.xz+=f.xy*2.6; p.y+=sin(uBar*.785398+h*20.)*.5; vA=.3+.25*h+f.z*.3; size=.07+h*.07; }
          else { p.xz+=f.xy*4.5; p.y=.25+aP.y*aP.y*3.*f.z; vA=smoothstep(.05,.6,f.z)*.75; size=.05+h*.05; }
          vA*=smoothstep(36.,30.,abs(p.x)); }
        else { float u=fract(uBar*.125+aP.y); p.y=.4+u*u*10.+u*14.; p.xz+=flow(p.xz,uBar-u*.6).xy*u*5.+vec2(sin(u*31.+h*9.),cos(u*23.+h*7.))*.3*u;
          vA=smoothstep(0.,.05,u)*smoothstep(1.,.75,u); size=.08+h*.2*(.4+u); }
        vec4 v=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(size*1300./-v.z,1.,16.); vA*=uK*smoothstep(3.,9.,-v.z); gl_Position=projectionMatrix*v; }`, `
      varying float vA, vK;
      void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.||vA<.01) discard;
        vec3 c=vK<.5?mix(uA*.8+.2,vec3(.8,.95,.95),.3+.4*uDay):vK<1.5?vec3(.95,.88,.68)*mix(.45,1.,uDay):vec3(.8,.95,1.);
        float a=vK>1.5?smoothstep(.45,.95,d)*.75+smoothstep(.35,0.,length(gl_PointCoord-vec2(.35))*2.):1.-d*d;
        gl_FragColor=vec4(c, a*vA); ${END} }`, { transparent: true, depthWrite: false }));
    pts.frustumCulled = false; pts.renderOrder = 4; return pts; };

  // ---- overhead: the moving surface seen from below. Steeply up lies the bright window into the air, flatter the water mirrors the deep;
  // a net of light runs over both. It dissolves into the blue before its rim.
  const ceiling = () => new THREE.RingGeometry(1, 560, 96, 28).rotateX(Math.PI / 2).translate(0, 100, 0);
  const ceilMat = () => mat(`
    varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    varying vec3 vW;
    void main(){ vec3 v=normalize(vW-cameraPosition); float t=uBar, far=length(vW.xz);
      vec2 p=vW.xz*.045; vec2 q=p+vec2(vn(p*.6+t*.12),vn(p*.6-t*.1+5.))*2.2;
      float n1=vn(q+vec2(t*.22,t*.08)), n2=vn(q*1.9-vec2(t*.17,-t*.13)+7.), wave=n1*.65+n2*.35-.5;
      float net=pow(clamp(1.-abs(n1-n2)*2.6,0.,1.),5.);
      float win=smoothstep(.3,.75,v.y+wave*.45);
      vec3 sun=mix(vec3(.25,.35,.6),vec3(1.,.95,.8),uDay);
      vec3 c=mix(uHor*(.8+wave*.9), uOben*(1.15+wave*1.1), win);
      c+=(uOben+sun*.12)*net*(.35+win*.6);
      c+=sun*pow(max(0.,dot(normalize(v+vec3(wave*.25,0.,wave*.18)),normalize(vec3(-.35,.72,-.6)))),14.)*.55;
      gl_FragColor=vec4(c, smoothstep(540.,160.,far)*uK*.95);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  // broad shafts of light that reach from the surface to the floor and wander slowly; they turn their flat side to the camera
  const shafts = () => { const n = 11, pos = [], idx = [], part = [];
    for (let i = 0; i < n; i++) { const o = pos.length / 3; for (let j = 0; j <= 10; j++) for (let k = 0; k <= 2; k++) { pos.push(k / 2 - .5, j / 10, 0); part.push(i); }
      for (let j = 0; j < 10; j++) for (let k = 0; k < 2; k++) { const a = o + j * 3 + k; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
    return geom(pos, idx, part); };
  const shaftMat = () => mat(`
    attribute float aPart; uniform vec3 uCam; varying float vA; varying vec2 vU; varying float vI;
    void main(){ float i=aPart, h=position.y, a=i*2.39996+.7, r=17.+mod(i*23.,41.);
      vec3 base=vec3(cos(a)*r+sin(uBar*.19635+i*1.7)*7., -1., sin(a)*r*.8-9.+cos(uBar*.14726+i*2.3)*6.);
      vec3 ax=vec3(-22.+sin(uBar*.098+i)*5., 98., -30.), mid=base+ax*.3;
      vec3 side=normalize(cross(ax, uCam-mid)); float w=(3.+mod(i*5.,7.))*(.7+h*.9);
      vec3 p=base+ax*h+side*position.x*w;
      vU=vec2(position.x+.5,h); vI=i; vA=smoothstep(12.,38.,distance(uCam,base+ax*clamp((uCam.y+1.)/98.,0.,1.)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, `
    varying float vA; varying vec2 vU; varying float vI;
    void main(){ float edge=sin(vU.x*3.14159), band=.55+.45*vn(vec2(vU.x*5.+vI*9., uBar*.22+vU.y*1.5));
      float a=edge*edge*band*smoothstep(0.,.14,vU.y)*smoothstep(1.,.45,vU.y)*vA*uK*mix(.07,.12,uDay)*(1.-uBuild*.2);
      gl_FragColor=vec4(mix(uOben, vec3(.85,.95,.9), .25*uDay), a); ${END} }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  // the same net of light on the booth and the stacks: one merged copy of their solid parts each, added as light on top
  const lightMat = () => mat(`
    varying vec3 vW; varying float vUp; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vUp=normalize(mat3(modelMatrix)*normal).y; gl_Position=projectionMatrix*viewMatrix*w; }`, CAUST + `
    varying vec3 vW; varying float vUp;
    void main(){ float l=caust(vW.xz*1.3+vW.y*vec2(.5,.8))*(.22+.78*max(vUp,0.));
      gl_FragColor=vec4(mix(uA*.2+vec3(.02,.09,.13), vec3(.3,.5,.45), uDay), l*uK*(.7-uCalm*.25)); ${END} }`,
    { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const lit = [];
  const lightOn = root => { if (!root) return; root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), pos = [], nor = [], M4 = new THREE.Matrix4();
    root.traverseVisible(o => { const m = o.material; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !m?.isMeshStandardMaterial || m.transparent || !o.layers.isEnabled(0) || !o.geometry.attributes.normal) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(M4.multiplyMatrices(inv, o.matrixWorld));
      for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); g.dispose(); });
    if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const x = add(root, g, lightMat()); x.name = 'flut-licht'; lit.push(x); };
  const lightOff = () => { for (const x of lit) { x.removeFromParent(); x.geometry.dispose(); x.material.dispose(); } lit.length = 0; };

  // ---- far out: broad wings of light that glide past, and behind the wall's left shoulder the great moon jelly
  const wingGeo = () => { const g = new THREE.PlaneGeometry(2, 2, 48, 20); g.deleteAttribute('normal'); return g; };
  const wings = () => inst(wingGeo(), 4, ['aPos', 'aRnd'], i => [[[165, 190, 175, 210][i], [24, 62, 6, 46][i], i * 1.57 + .5, [46, 38, 32, 40][i]], [i * .24, 1, Math.random(), 0]]);   // one direction: they never cross
  const wingMat = () => mat(`
    attribute vec4 aPos, aRnd; varying vec2 vU; varying float vH;
    void main(){ vec2 u=uv*2.-1.; vU=u; vH=aRnd.x; float x=u.x, span=abs(x);
      vec3 q=vec3(x*1.35, 0., u.y*.55*(1.-span*span)-span*span*.6);                       // swept wing outline, pointed tips
      q.y=sin(uSwim*.55+aRnd.z*9.-span*2.6)*.42*span*span+(1.-u.y*u.y)*(1.-span)*.14;
      if(u.y<0.) q.z-=pow(max(0.,1.-span*7.),2.)*(-u.y)*1.6;                               // a long tail
      float a=aPos.z+uSwim*.022*aRnd.y; vec3 c=vec3(cos(a)*aPos.x, aPos.y+sin(uSwim*.11+aPos.z)*9., sin(a)*aPos.x), f=vec3(-sin(a),0.,cos(a))*aRnd.y, s=vec3(f.z,0.,-f.x);
      float sz=aPos.w*uK3; vec3 p=c*(1.+(1.-uK3)*1.6)+(s*q.x+vec3(0.,1.,0.)*q.y*1.3+f*q.z)*sz; p.y+=s.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, `
    varying vec2 vU; varying float vH;
    void main(){ vec3 c=mix(uA,uB,step(.3,vH)); c=mix(c,uC,step(.6,vH));
      float edge=smoothstep(.62,1.,abs(vU.y)), vein=pow(.5+.5*sin(abs(vU.x)*26.-vU.y*5.),12.)*(.6+.4*vn(vU*9.)), spine=exp(-vU.x*vU.x*60.);
      vec3 o=c*(.45+edge*.9+vein*.8+spine*.8)+vec3(.25)*edge;
      gl_FragColor=vec4(o, clamp(.42+edge*.45+vein*.25+spine*.3,0.,.92)); ${END} }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });

  const GV = { plankton: 0 }; let plankton = null;
  window.GRAPH?.ziel('flut.jellies', { art: 'licht', stellen: 8, name: 'Jellyfish', setze: (v, i) => { U.uNote.value[i] = v; } });
  window.GRAPH?.ziel('flut.corals', { art: 'licht', stellen: 8, name: 'Corals', setze: (v, i) => { U.uCoral.value[i] = v; } });
  window.GRAPH?.ziel('flut.kelp', { art: 'licht', name: 'Kelp', setze: v => { U.uKick.value = v; } });
  window.GRAPH?.ziel('flut.plankton', { art: 'licht', name: 'Plankton', setze: v => { GV.plankton = v; } });
  const disc = (on) => island.getObjectByName('sand')?.layers.set(on ? 31 : 0);
  let fb = null, lightAt = 0, aim = 0, waveT = 9, waveK = 0, wing, burst, bassAvg = 0, build = 0, calm = 0, k2 = 0, k3 = 0;
  const Q = new THREE.Quaternion(), land = [0x4f7d32, 0xb05c38, 0x4a3c2c]; let plants = null, dry = true;
  const beach = on => { if (on === !dry) return; dry = !on;
    plants ||= booth.children.filter(o => o.isMesh && !Array.isArray(o.material) && o.material.color && land.includes(o.material.color.getHex()));
    for (const o of plants) o.layers.set(on ? 31 : 0); };

  UMBAU.reg('flut', {
    bau(g) {
      U.uA.value = UMBAU.farben.a; U.uB.value = UMBAU.farben.b; U.uC.value = UMBAU.farben.c;
      add(g, sheet(220, 14, wallAt), wallMat()); add(g, lip(), lipMat()); add(g, falls(), fallMat());
      this.kelp = add(g, kelp(), kelpMat()); this.coral = new THREE.Group(); g.add(this.coral);
      add(this.coral, reef(coralGeo(), 130, 1.8, 4.8, 46), coralMat(0)); add(this.coral, reef(brainGeo(), 64, .9, 3, 20), coralMat(1)); add(this.coral, reef(fanGeo(), 44, 1.6, 3.8, 12), coralMat(2));
      add(this.coral, onWall(coralGeo(), 150, 1.2, 3), coralMat(0)); add(this.coral, onWall(brainGeo(), 56, .8, 2.2), coralMat(1)); add(this.coral, onWall(fanGeo(), 100, 1.4, 3.4), coralMat(2));
      floor(this.boden = new THREE.Group()); g.add(this.boden); this.himmel = add(g, ceiling(), ceilMat()); this.himmel.renderOrder = -1; add(g, shafts(), shaftMat()).renderOrder = 5; lightAt = 0;
      this.fish = add(g, swarm(), swarmMat()); add(g, bandGeo(), bandMat()); add(g, reefFish(beds), reefMat()); burst = add(g, burstGeo(), burstMat()); burst.visible = false;
      this.jelly = add(g, inst(jellyGeo(), 15, ['aPos', 'aRnd'], i => { if (i === 14) return [[-84, 44, -50, 22], [.1, .3, .45, .5]]; const a = (i % 2 ? 0 : Math.PI) + rnd(-1.15, 1.15) - (i % 5 === 0 ? Math.PI / 2 : 0), r = rnd(34, 70);
        const x = Math.cos(a) * r;                                  // never in the middle: the view from the front to the wall stays open
        return [[Math.sign(x || 1) * Math.max(32, Math.abs(x)), rnd(6, 38), Math.sin(a) * r * .8 - 8, rnd(2, 4.6)], [Math.random(), Math.random(), Math.random(), Math.random()]]; }), jellyMat()); this.jelly.renderOrder = 3;
      wing = add(g, wings(), wingMat()); wing.renderOrder = 3;
      g.add(drift()); bigOnes(g); plankton = window.GRAPH?.punkte(g, 160, { color: 0x9ff6ff, size: .35 });
    },
    drop() { U.uBurstT.value = 0; U.uDropT.value = 0; aim = 3; },
    ende() { U.uBurstT.value = 99; U.uDropT.value = 99; beach(false); disc(false); lightOff(); },
    update(t, dt, k, stufe) {
      beach(k > .5); disc(true);
      if (CAM_AT) { camMode = 'shot'; REGIE.camFn = (p, l) => { p.fromArray(CAM_AT, 0); l.fromArray(CAM_AT, 3); }; }
      const st = STREAM.st, s = FORCE || stufe, soft = 1 - Math.exp(-dt * .9);
      calm += ((st.art === 'break' ? 1 : 0) - calm) * soft;
      build += ((st.art === 'aufbau' ? 1 - Math.min(1, Math.max(0, STREAM.toDrop()) / 8) : 0) - build) * (1 - Math.exp(-dt * 2.5));
      k2 += ((s >= 2 ? 1 : 0) - k2) * (1 - Math.exp(-dt * .5)); k3 += ((s >= 3 ? 1 : 0) - k3) * (1 - Math.exp(-dt * .35));
      const h = new Date(), hour = UHR >= 0 ? UHR : h.getHours() + h.getMinutes() / 60;
      U.uDay.value = THREE.MathUtils.smoothstep(hour, 6, 9) * (1 - THREE.MathUtils.smoothstep(hour, 18, 21.5));
      U.uT.value = t; U.uCalm.value = calm; U.uBuild.value = build; U.uK.value = k; U.uK2.value = k * k2; U.uK3.value = k * k3;
      // all motion runs on the studio's bars, pulled gently so the clock never jumps back
      const tb = STREAM.bar(); let db = dt * (STREAM.bpm || 140) / 240;
      if (fb === null || Math.abs(tb - fb) > 2) fb = tb; else db = Math.max(0, db + (tb - fb - db) * (1 - Math.exp(-dt * 1.5)));
      fb += db; U.uBar.value = fb % 4096; U.uAmp.value = k * (1 - calm * .5 + build * .25);
      U.uFlow.value += db * 1.7 * (1 - calm * .75) * (1 + build * .8); U.uSwim.value += db * (1.55 - calm * .8 + build * .6);
      U.uBurstT.value += dt;
      // the great band: spiral in break and build, stream past the camera after the drop
      island.updateWorldMatrix(true, false); U.uCam.value.copy(camera.position); island.worldToLocal(U.uCam.value);
      U.uSpeed.value = .55 + build * .3 - calm * .2; U.uPhase.value = (U.uPhase.value + db * U.uSpeed.value) % (TAU * 10);
      U.uSpir.value += ((st.art === 'break' || st.art === 'aufbau' ? 1 : 0) - U.uSpir.value) * (1 - Math.exp(-db * 1.6));
      U.uTight.value = build; U.uDropT.value += db; const dT = U.uDropT.value;
      U.uStr.value = sstep(dT, 0, 1.6) * (1 - sstep(dT, 4.5, 7.5));
      if (aim && !--aim) {                                                                    // where the camera stands now, the stream will pass
        const F = U.uF.value; camera.getWorldDirection(F); F.applyQuaternion(Q.copy(island.quaternion).invert()).setY(0).normalize();
        U.uR.value.set(-F.z, 0, F.x); const O = U.uO.value.copy(U.uCam.value).addScaledVector(F, 26), r = Math.hypot(O.x, O.z);
        O.addScaledVector(V3(0, 1, 0).applyQuaternion(camera.quaternion).applyQuaternion(Q), 6.5);      // upper third: the booth stays in view below
        if (r < 21) { O.x *= 21 / Math.max(r, .1); O.z *= 21 / Math.max(r, .1); } O.y = THREE.MathUtils.clamp(O.y - 2, 9, 30); }
      bassAvg += (A.bass - bassAvg) * (1 - Math.exp(-dt * 3)); if (A.bass - bassAvg > .07 && waveT > 2.5 && calm < .5) { waveT = 0; waveK = 1; }
      waveT += db; U.uWave.value = -.3 + waveT * .75; U.uWaveA.value = waveK * sstep(waveT, 0, .3) * (1 - calm);
      if (k > .5) { lightAt++; if (lightAt === 20) lightOn(booth); else if (lightAt === 40) lightOn(stage.getObjectByName('boxen')); }      // one merge per frame
      const wasser = window.FLUT_WASSER; if (wasser) { uTief.value.copy(wasser.unten); U.uOben.value.copy(wasser.oben); U.uHor.value.copy(wasser.horizont); }
      this.fish.visible = this.jelly.visible = U.uK2.value > .01; wing.visible = U.uK3.value > .01;
      burst.visible = U.uBurstT.value < 23;
      if (plankton && plankton.zeig(GV.plankton * k)) for (let i = 0; i < 160; i++) {
        const a = i * 2.4 + t * .1, r = 11 + (i * 7 % 19);
        plankton.pos[i * 3] = Math.sin(i * 1.7) * r + Math.sin(a) * 1.4; plankton.pos[i * 3 + 1] = 2 + (i * 5 % 13) + Math.sin(a * 2.1 + i) * .9; plankton.pos[i * 3 + 2] = Math.cos(i * 1.7) * r + Math.cos(a) * 1.4;
      }
    } });
}
