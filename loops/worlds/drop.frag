#version 330 core
out vec4 oFarbe;
in vec2 vUv;
uniform vec2 uRes;
uniform float uT, uBeat, uBar;
uniform float uKick, uSnare, uBass, uMid, uHigh, uLoud;
uniform float uEin, uEnergie, uSeed;
uniform vec3 uPal[4];
uniform sampler2D uClip;
uniform float uClipAn;
uniform sampler2D uVor;
//#include tx
uniform sampler2D tx_concrete_raw_c, tx_concrete_raw_n, tx_concrete_raw_o;
uniform sampler2D tx_concrete_wet_c, tx_concrete_wet_n, tx_concrete_wet_o;
uniform sampler2D tx_brick_c, tx_brick_n, tx_brick_o;
uniform sampler2D tx_checker_plate_c, tx_checker_plate_n, tx_checker_plate_o;
uniform sampler2D tx_steel_brushed_c, tx_steel_brushed_n, tx_steel_brushed_o;

#define PI 3.14159265359
#define TAU 6.28318530718

float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }

// palette roles, independent of the order in uPal
vec3 pDunkel, pWarm, pKalt, pHell;
void farben(){
  vec3 d=uPal[0], w=uPal[0], k=uPal[0], h=uPal[0];
  for(int i=1;i<4;i++){
    vec3 c=uPal[i];
    if(lum(c)<lum(d)) d=c;
    if(lum(c)>lum(h)) h=c;
    if(c.r-c.b > w.r-w.b) w=c;
    if(c.b+.5*c.g-1.5*c.r > k.b+.5*k.g-1.5*k.r) k=c;
  }
  pDunkel = d*min(1., .035/max(lum(d),.001));
  pWarm=w; pKalt=k; pHell=h;
}
// the variant is picked from fract(uSeed*7.31+0.13)
int variante(float n){ return int(min(floor(fract(uSeed*7.31+.13)*n), n-1.)); }
int variante(){ return variante(4.); }
// camera travel as an integral over uBeat: base speed per variant, a push every 16 beats, a jolt on the kick.
// uEnergie is fixed per section, so nothing jumps.
float fahrt(float v){ float e=uEnergie;
  return v*((.45+e)*uBeat + e*5.*(floor(uBeat/16.)+smoothstep(0.,4.,mod(uBeat,16.))) + .12*e*uKick); }
float wahl(float n){ return h11(fract(uSeed*.3137+n*.173)*97.+n); }

float sdBox(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
float smin(float a, float b, float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }

vec3 clipf(vec2 uv){ return texture(uClip, clamp(uv,.001,.999)).rgb; }
// pull the clip into the palette: brightness as a gradient, a little of the original colour
// the clips are night shots: brighten first
vec3 clipPal(vec2 uv){ vec3 c=min(pow(clipf(uv),vec3(.75))*1.25, 1.); float l=lum(c);
  vec3 g = l<.5 ? mix(pDunkel, pKalt, l*2.) : mix(pKalt, pWarm, l*2.-1.);
  return mix(g, c, .4); }

vec3 film(vec3 c){
  c = max(c,0.);
  c = c*(1.+c*.12)/(1.+c*.85);             // soft shoulder
  c = mix(c, 1.-.12*exp(-(c-.88)*6.), step(.88,c));
  c = mix(c, c*c*(3.-2.*c), .25);          // contrast
  vec2 q=vUv-.5;
  c *= 1.-.55*dot(q,q)*1.3;
  c += (h21(gl_FragCoord.xy + fract(uT*7.)*61.)-.5)*.018;
  return clamp(c,0.,1.);
}

// DROP: tunnel of light, crack, shards, cuts on the beat. All analytic.
int V; float N_, VOR, SCHNITT;

vec3 ton(float h){ return h<.45 ? pKalt : (h<.8 ? pWarm : pHell); }

// polygon distance
float vieleck(vec2 p, float n){
  float a=atan(p.y,p.x), s=TAU/n;
  return cos(floor(.5+a/s)*s-a)*length(p);
}

vec3 wandbild(vec2 uv){      // clip on the walls, cut into strips
  float st = floor(uv.y*9.);
  uv.x += (h11(st+floor(uBeat*2.)*7.)-.5)*.35*step(.5,h11(st*3.+floor(uBeat)));
  return clipPal(fract(uv));
}

vec3 tunnel(vec2 p){
  float r = vieleck(p, N_);
  float a = atan(p.y,p.x)/TAU+.5;
  float z = 1.5/max(r,.001);
  float zz = z + VOR;
  float nah = exp(-z*.075);
  float K = V==1 ? 4. : (N_>5.?N_:N_*3.);
  vec2 g = vec2(a*K, zz*1.3);
  vec2 id = floor(g), f = fract(g);
  float h = h21(vec2(mod(id.x,K), mod(id.y,97.))+wahl(1.)*40.);
  vec3 c = pDunkel*(.6+.8*vn(vec2(a*90., zz*3.)));
  float fuge = smoothstep(.0,.04,f.x)*smoothstep(1.,.96,f.x)*smoothstep(0.,.03,f.y)*smoothstep(1.,.97,f.y);
  float an = step(.80-.22*uEnergie-.06*uEin, h);
  float blink = .55+.45*step(.5,fract(h*13.+uBeat*.5));
  c += ton(fract(h*7.))*an*fuge*blink*(.35+.65*smoothstep(.9,0.,abs(f.y-.5)*2.))*(.6+.5*f.x);
  c += pHell*an*step(.93,h)*fuge*smoothstep(.45,.2,abs(f.x-.5))*.7;
  c += ton(fract(h*3.))*.07*fuge*smoothstep(.4,0.,abs(f.x-.5));
  // rings of light: wide on the kick
  float rg = abs(fract(zz*.5)-.5)*2. + smoothstep(14.,30.,z);
  float breit = .022+.07*uKick+.02*uBass;
  float ring = smoothstep(breit,breit*.3,rg) + .14*breit/(rg+.02);
  c += mix(ton(h11(floor(zz*.5+.5))), pHell, .2*smoothstep(breit,0.,rg))*ring*(1.0+.7*uKick);
  // longitudinal rails on the edges
  float s = TAU/N_;
  float ecke = abs(fract(atan(p.y,p.x)/s)-.5)*s*r;
  c += pKalt*smoothstep(.012,.002,ecke)*(.35+.9*uBass*step(.4,fract(zz*.25-uBeat*.5)));
  // pulses of light shooting across the walls
  float bahn = floor(a*48.);
  float lauf = fract(zz*.11 + h11(bahn)*7. + uBeat*(.25+.25*h11(bahn+3.)));
  c += ton(h11(bahn+9.))*smoothstep(.25,.0,lauf)*step(.8-.2*uEnergie,h11(bahn+1.))*smoothstep(.5,0.,abs(fract(a*48.)-.5))*.9;
  if(uClipAn>0.){
    float wx = fract(a*N_*.5), wy = fract(zz*.22);
    float m = step(.5,fract(floor(a*N_*.5)*.5+.1+floor(zz*.22)*.5))*smoothstep(0.,.05,wy)*smoothstep(1.,.95,wy);
    c = mix(c, wandbild(vec2(wx,wy))*(.42+.12*uKick), m*uClipAn*.9);
  }
  c *= nah;
  // core at the end
  c += mix(pWarm,pHell,.25)*exp(-r*(11.-3.*uEnergie))*(.55+.3*uKick);
  return c;
}

// box intersection for all rooms
float kasten(vec3 ro, vec3 rd, vec3 mn, vec3 mx, out vec3 n){
  vec3 a=(mn-ro)/rd, b=(mx-ro)/rd; vec3 lo=min(a,b), hi=max(a,b);
  float tn=max(max(lo.x,lo.y),lo.z), tf=min(min(hi.x,hi.y),hi.z);
  n = -sign(rd)*step(lo.yzx,lo.xyz)*step(lo.zxy,lo.xyz);
  return (tn<tf && tn>0.) ? tn : 1e4;
}
// closest distance ray to segment along z (for light trails); returns distance and ray parameter
vec2 spur(vec3 ro, vec3 rd, vec2 xy, float z0, float z1){
  vec3 a=vec3(xy,z0), ab=vec3(0,0,z1-z0), w=ro-a;
  float b=dot(rd,ab), c=dot(ab,ab), d=dot(rd,w), e=dot(ab,w);
  float s=clamp((e-b*d)/max(c-b*b,1e-4),0.,1.);
  float t=max(dot(a+ab*s-ro,rd),0.);
  return vec2(length(ro+rd*t-(a+ab*s)), t);
}

// light highway: road between house fronts, portals, tail lights with trails
vec3 bahnen(vec2 p){
  float z = fahrt(3.2);
  float kurve = sin(z*.012)*.22;
  vec3 ro = vec3(sin(z*.03)*2.2, 2.4+sin(z*.017)*.8-.12*uKick, 0.);
  vec3 rd = normalize(vec3(p.x+kurve, p.y-.05, 1.15));
  uPix = 2./(uRes.y*1.15);
  rd.xy = rot(-kurve*.35)*rd.xy;
  const float W=9.;
  float t=300.; vec3 c = mix(pKalt*.10, pDunkel, smoothstep(0.,.45,rd.y)) + pWarm*.35*exp(-abs(rd.y)*22.);
  float tg = rd.y<0. ? -ro.y/rd.y : 1e4;
  float tw = ((rd.x>0.?W:-W)-ro.x)/rd.x;
  if(tw<tg){
    vec3 h=ro+rd*tw; float zz=h.z+z, id=floor(zz/7.)+sign(rd.x)*50.;
    float hoch = 3.+h11(id)*11.;
    if(h.y<hoch){ t=tw;
      vec2 k=vec2(zz/1.4, h.y/.9), f=fract(k); float w=t*.0016;
      vec3 n=vec3(-sign(rd.x),0,0), x=vec3(h.x,h.y,mod(zz,700.)), dx, dy; txGrad(rd,tw,n,dx,dy);
      bool ziegel = h11(id+21.)<.45;
      Mat m; if(ziegel) m=txMat(tx_brick_c,tx_brick_n,tx_brick_o,x,n,dx,dy,2.2);
             else       m=txMat(tx_concrete_raw_c,tx_concrete_raw_n,tx_concrete_raw_o,x,n,dx,dy,3.4);
      // light: portals strip it lengthwise, the road from below
      float q = fract(zz/14.)*14.; vec3 pf = mix(pWarm,pKalt,step(.5,fract(floor(zz/14.+.5)*.5)));
      float d1 = q, d2 = 14.-q;
      vec3 l1 = normalize(vec3(n.x*.7, .5, -d1)), l2 = normalize(vec3(n.x*.7, .5, d2));
      vec3 licht = pf*(max(dot(m.n,l1),0.)/(1.+d1*d1*.06) + max(dot(m.n,l2),0.)/(1.+d2*d2*.06))*2.2
                 + pWarm*max(dot(m.n,normalize(vec3(n.x,-.8,0))),0.)*exp(-h.y*.45)*.9
                 + pKalt*.22*(.6+.4*m.n.y);
      vec3 alb = txTon(m, mix(vec3(.5), ziegel?pWarm*.55:pKalt*.6+.18, .5), .25)*(.6+.55*h11(id+3.))*m.ao*1.8;
      // cornices, pilasters, window reveals
      float sims = smoothstep(.09+w,.04,abs(fract(h.y/2.7)-.04)*2.7);
      float lis = smoothstep(.22+w*2.,.14,min(fract(zz/7.),1.-fract(zz/7.))*7.);
      float laib = smoothstep(.10-w,.10+w,f.x)*smoothstep(.90+w,.90-w,f.x)*step(.17,f.y)*step(f.y,.88);
      float fen=smoothstep(.18-w,.18+w,f.x)*smoothstep(.82+w,.82-w,f.x)*step(.25,f.y)*step(f.y,.8);
      alb *= 1.+.7*sims+.35*lis;
      alb *= 1.-.55*max(laib-fen,0.);
      c = alb*licht;
      // window glass reflects, lit windows with bar and curtain
      float an = step(.72-.14*uEnergie,h21(floor(k)+vec2(0.,id)));
      vec3 glas = pDunkel*.6 + pf*pow(1.-abs(rd.x),3.)*.10 + pKalt*.03*(1.-f.y);
      float sprosse = 1.-.6*smoothstep(.03+w,0.,abs(f.x-.5));
      float vorhang = .55+.45*smoothstep(.3,.7,vn(vec2(f.x*6.+h21(floor(k))*40., f.y*1.5)));
      vec3 innen = ton(h11(id*3.+floor(k.y)))*(.25+.55*f.y)*vorhang*sprosse;
      c = mix(c, glas + innen*an, fen*smoothstep(.45,.1,w));
      c += ton(h11(id+7.))*smoothstep(.12+w,0.,abs(fract(zz/7.)-.02)*7.)*step(.5,h11(id+1.))*(.7+1.6*uKick);
      c += pKalt*smoothstep(.10+w,0.,abs(h.y-.9))*(.3+uBass);
    }
  } else if(tg<300.){
    vec3 h=ro+rd*tg; t=tg; float zz=h.z+z, w=t*.0022;
    vec3 n=vec3(0,1,0), x=vec3(h.x,0.,mod(zz,700.)), dx, dy; txGrad(rd,tg,n,dx,dy);
    Mat m=txMat(tx_concrete_wet_c,tx_concrete_wet_n,tx_concrete_wet_o,x,n,dx,dy,3.2);
    float pf_ = smoothstep(.52,.38, vn(vec2(h.x*.45, mod(zz,700.)*.16)) + (m.det-1.)*.14);   // puddles in the hollows
    vec3 nm = normalize(mix(m.n, vec3(0,1,0), pf_*.9));
    float q = fract(zz/14.)*14.; vec3 pf = mix(pWarm,pKalt,step(.5,fract(floor(zz/14.+.5)*.5)));
    float d1=q, d2=14.-q;
    vec3 l1=normalize(vec3(0., 2.2, -d1-.01)), l2=normalize(vec3(0., 2.2, d2+.01));
    vec3 licht = pf*(max(dot(nm,l1),0.)/(1.+d1*d1*.08) + max(dot(nm,l2),0.)/(1.+d2*d2*.08)) + pKalt*.16;
    c = txTon(m, mix(vec3(.16), pKalt*.3, .35), .2)*licht*(1.-.5*pf_)*1.6;
    vec3 r = reflect(rd,nm);
    float fr = (.04+.96*pow(1.-max(dot(-rd,nm),0.),5.)) * mix(1.-m.rau*.7, 1., pf_);
    // reflection of the house fronts: window bands and portal light
    float tr_ = ((r.x>0.?W:-W)-h.x)/r.x; vec3 s_ = h + r*max(tr_,0.);
    float sz = s_.z+z, sid = floor(sz/7.)+sign(r.x)*50.;
    vec2 sk = vec2(sz/1.4, s_.y/.9), sf = fract(sk);
    float san = step(.72-.14*uEnergie,h21(floor(sk)+vec2(0.,sid)))*step(.2,sf.x)*step(sf.x,.8)*step(.25,sf.y)*step(sf.y,.8)*step(s_.y,3.+h11(sid)*11.);
    c += (ton(h11(sid*3.+floor(sk.y)))*san*.8 + pKalt*.10 + pf*exp(-d1*d1*.02)*.12)*fr*1.6;
    c += pf*pow(max(dot(r,l2),0.),mix(400.,30.,m.rau*(1.-pf_)))*fr*4./(1.+d2*.1);
    float strich = smoothstep(.07+w,0.,abs(abs(mod(h.x+1.6,3.2)-1.6)))*step(.55,fract(zz/5.));
    c += pHell*strich*.55*(.55+.45*clamp(m.det,0.,1.4))*(1.-.4*pf_);
    c += pWarm*smoothstep(.12+w,0.,abs(abs(h.x)-6.6))*.8;
    float qq = abs(fract(zz/14.)-.5)*14.;
    c += mix(pWarm,pKalt,step(.5,fract(floor(zz/14.)*.5)))*exp(-qq*qq*.5)*(.10+.3*uKick)*(.4+.6*clamp(m.det,0.,1.6));
  }
  c = mix(c, pKalt*.08+pWarm*.06, 1.-exp(-t*.008));
  // portals
  float d0 = 14. - mod(z,14.);
  for(int i=9;i>=0;i--){
    float tp = (d0+float(i)*14.)/rd.z; if(tp>t) continue;
    vec3 h = ro+rd*tp; float id=floor((z+d0+float(i)*14.)/14.+.5);
    float br = .14+tp*.0016;
    vec2 q = vec2(abs(h.x)-7.2, h.y-6.2);
    float d = abs(max(q.x, q.y + (mod(id,3.)<.5? (abs(h.x))*.28-2. : 0.)));
    float m = step(h.y, 8.5)*smoothstep(br*3., br, d);
    float fern = exp(-tp*.011);
    c = mix(c, pDunkel*.4, m*fern);
    vec3 licht = mix(pWarm, pKalt, step(.5,fract(id*.5)));
    c += licht*fern*step(h.y,8.5)*(smoothstep(br,0.,d)*(1.2+1.4*uKick) + .05/(.15+d*d));
  }
  // tail lights and oncoming traffic as trails
  for(int i=0;i<10;i++){
    float fi=float(i);
    float spurx = (mod(fi,4.)-1.5)*3.2;
    float gegen = spurx<0.?-1.:1.;
    float v = gegen>0. ? .5+h11(fi)*.6 : -2.-h11(fi);
    float kopf = mod(h11(fi+3.)*90. + fahrt(3.2)*v*.45, 90.);
    float lang = 3.+h11(fi+5.)*5.+uEnergie*4.;
    for(int k=0;k<2;k++){
      vec2 s = spur(ro, rd, vec2(spurx+(float(k)-.5)*1.1, .55), kopf, kopf+lang);
      if(s.y>t+.5) continue;
      vec3 f = gegen>0. ? pWarm : mix(pHell,pKalt,.4);
      c += f*(smoothstep(.09+s.y*.0016,.02,s.x)*1.3 + .012/(.03+s.x*s.x))*exp(-s.y*.014);
    }
  }
  c += mix(pWarm,pHell,.5)*exp(-length((p-vec2(-kurve/1.15,.04))*vec2(1.,2.2))*7.)*(.35+.4*uKick);
  return c;
}

// V4: flight over a terrain of sound columns in front of a ringed sun
float hoehe(vec2 id){
  float h = h21(id+wahl(5.)*31.);
  float welle = .5+.5*sin(id.y*.55 - uBeat*PI*.5 + abs(id.x)*.4);
  return .25 + 2.6*h*h + welle*(.3+1.6*uBass+1.2*uKick)*h + smoothstep(1.5,7.,abs(id.x+.5))*2.5*h21(id+3.) - (abs(id.x+.5)<1.?2.:0.)*h;
}
vec3 gelaende(vec2 p){
  float ms = wahl(3.)<.5?-1.:1.;
  float z = fahrt(2.1);
  vec3 ro = vec3(sin(z*.05)*2.5, 6.2-1.8*uEin, z);
  float bank = cos(z*.05)*.13*ms;
  vec3 rd = normalize(vec3(rot(bank)*p + vec2(0.,-.30), 1.15));
  uPix = 2./(uRes.y*1.15);
  // sky: ringed sun
  vec2 q = vec2(rd.x/rd.z, rd.y/rd.z) - vec2(0.,.06);
  float r = length(q);
  vec3 sonne = mix(pWarm, pHell, .2)*smoothstep(.34,.33,r)*step(.0,q.y)*step(.28,fract(q.y*26.-uBeat*.25))*(1.+.4*uKick);
  float ring = abs(fract(r*3.-uBeat*.25)-.5);
  vec3 himmel = pDunkel + pKalt*.10*smoothstep(.04,0.,ring)*smoothstep(1.4,.3,r) + pWarm*.20*exp(-abs(rd.y)*9.) + sonne;
  vec2 cell=floor(ro.xz), st=sign(rd.xz), inv=1./max(abs(rd.xz),vec2(1e-5));
  vec2 nx=(cell+max(st,0.)-ro.xz)*inv*st;
  float t=1e4; vec3 n=vec3(0), nn; vec2 hid;
  float tg = rd.y<0. ? -ro.y/rd.y : 1e4;
  float tEin=0.;
  for(int i=0;i<64;i++){
    float H=hoehe(cell);
    float yaus = ro.y+rd.y*min(nx.x,nx.y);
    if(min(yaus, ro.y+rd.y*tEin) < H){
      float tk = kasten(ro, rd, vec3(cell.x+.08,0.,cell.y+.08), vec3(cell.x+.92,H,cell.y+.92), nn);
      if(tk<1e3){ t=tk; n=nn; hid=cell; break; }
    }
    tEin = min(nx.x,nx.y);
    if(nx.x<nx.y){ cell.x+=st.x; nx.x+=inv.x; } else { cell.y+=st.y; nx.y+=inv.y; }
    if(tEin>tg) break;
  }
  vec3 c = himmel;
  float tGes=min(t,tg);
  if(t<tg){
    vec3 h=ro+rd*t; float H=hoehe(hid), w=t*.002;
    vec3 f = ton(h21(hid+9.));
    float heiss = step(.80-.18*uEnergie, h21(hid+17.+floor(uBeat/4.)));
    if(n.y>.5){
      vec2 u=abs(fract(h.xz)-.5);
      float kante=smoothstep(.34-w,.42,max(u.x,u.y));
      vec3 dx, dy; txGrad(rd,t,n,dx,dy);
      Mat m=txMat(tx_checker_plate_c,tx_checker_plate_n,tx_checker_plate_o,vec3(h.x,H,mod(h.z,200.)),n,dx,dy,.9);
      { float fern=smoothstep(7.,24.,t); m.det=mix(m.det,1.,fern); m.n=normalize(mix(m.n,n,fern)); }   // chequer plate smooth in the distance, against flicker
      vec3 l=normalize(vec3(-.25,.45,.86)), r=reflect(rd,m.n);
      vec3 met = vec3(clamp(m.det,0.,2.))*(f*.10*max(dot(m.n,l),0.) + pKalt*.07)
               + (pWarm*pow(max(dot(r,l),0.),mix(80.,10.,m.rau))*1.1 + pKalt*.18*max(r.y,0.))*(1.-m.rau*.8);
      c = pDunkel + met + f*(.02+.55*heiss*(.6+.8*uKick))*(.5+.5*m.det) + f*kante*.85;
    } else {
      float u = abs(n.x)>.5 ? fract(h.z) : fract(h.x);
      vec3 dx, dy; txGrad(rd,t,n,dx,dy);
      Mat m=txMat(tx_steel_brushed_c,tx_steel_brushed_n,tx_steel_brushed_o,vec3(h.x,h.y,mod(h.z,200.))+h21(hid)*7.,n,dx,dy,1.3);
      vec3 r=reflect(rd,m.n);
      c = pDunkel*1.2 + vec3(clamp(m.det,0.,2.))*(pKalt*.06 + f*.10*exp(-(H-h.y)*.8))
        + (mix(pWarm,pHell,.4)*pow(max(dot(r,normalize(vec3(.2,.25,.95))),0.),mix(60.,6.,m.rau))*.7 + pKalt*.10*max(r.y,0.))*(1.-m.rau*.7);
      c *= 1.-.6*smoothstep(.05+w,0.,abs(fract(h.y/.8)-.5)*.8);                  // plate joints
      c += f*smoothstep(.07+w,0.,abs(h.y-H+.08))*1.1;
      c += f*smoothstep(.40-w,.43,abs(u-.5))*.45*exp(-(H-h.y)*.9);
      c += f*heiss*step(.55,fract(h.y*3.-uBeat))*.22;
    }
  } else if(tg<1e3){
    vec3 h=ro+rd*tg; vec2 u=abs(fract(h.xz)-.5);
    vec3 n0=vec3(0,1,0), dx, dy; txGrad(rd,tg,n0,dx,dy);
    Mat m=txMat(tx_concrete_wet_c,tx_concrete_wet_n,tx_concrete_wet_o,vec3(h.x,0.,mod(h.z,200.)),n0,dx,dy,2.);
    c = pDunkel*.5 + pKalt*.05*clamp(m.det,0.,2.) + pKalt*smoothstep(.46,.5,max(u.x,u.y))*.5;
  }
  if(tGes<1e3) c = mix(c, pDunkel+pWarm*.16, 1.-exp(-tGes*tGes*.0009));
  return c;
}

// V5: forest of light columns between two mirror planes
vec3 saeulen(vec2 p){
  float z = fahrt(2.6);
  float ms = wahl(3.)<.5?-1.:1.;
  vec3 ro = vec3(sin(z*.04)*1.6, sin(z*.027)*.5-.1*uKick, 0.);
  float roll = cos(z*.04)*.28*ms + sin(uBeat*PI/16.)*.1;
  vec3 rd = normalize(vec3(rot(roll)*p, 1.05));
  float ty = 2.2/abs(rd.y) - ro.y*sign(rd.y)/abs(rd.y);
  vec3 c = pDunkel + mix(pWarm,pKalt,.5)*.10*exp(-abs(rd.y)*5.);
  float tmax = 90.;
  if(ty<tmax){
    vec3 h=ro+rd*ty; float zz=h.z+z, w=ty*.003;
    vec2 g = vec2(h.x, zz)/2.;
    vec2 u=abs(fract(g)-.5);
    vec3 f = ton(h11(floor(g.y)));
    c = pDunkel*.8 + f*smoothstep(.47-w,.5,max(u.x,u.y))*(.35+.5*uKick);
    c += ton(h21(floor(g)+3.))*step(.86-.1*uEnergie, h21(floor(g)+floor(uBeat/2.)))*.28*smoothstep(.45,.2,max(u.x,u.y));
    c = mix(c, pDunkel, 1.-exp(-ty*.04));
    tmax = ty;
  }
  float d0 = 3.5-mod(z,3.5);
  for(int i=0;i<20;i++){
    float zk = d0+float(i)*3.5; float t=zk/rd.z; if(t>tmax+2.) break;
    vec3 h=ro+rd*t; float id=floor((z+zk)/3.5+.5);
    float vers = h11(id)*3.4;
    float zi = floor((h.x+vers)/3.4);
    float dx = abs(h.x+vers-(zi+.5)*3.4 - (h21(vec2(zi,id))-.5)*1.6);
    if(h21(vec2(id,zi)+5.)<.35) continue;
    float br = .10+.10*h21(vec2(zi,id)+1.) + t*.0012;
    vec3 f = ton(h21(vec2(zi,id)+2.));
    float puls = .5+.9*uKick*step(.5,fract((id+zi)*.5))+1.4*exp(-fract(id/8.-uBeat*.25)*7.);
    float fern = exp(-t*.038)*smoothstep(0.,1.5,zk);
    float kern = smoothstep(br, br*.45, dx);
    c = mix(c, f*(.25+puls*.8)*(.6+.4*step(.15,fract(h.y*2.+id))), kern*fern);
    c += f*fern*.035*puls/(.12+dx*dx);
  }
  return c;
}

// clip as a floating pane: flies in every phrase, the rim shatters.
// laid on AFTER lighting and shoulder: at most .55 bright, black stays black, no light on top.
// rgb = picture, a = coverage
vec3 leinwandTon(vec2 uv, float riss){
  vec3 f = clipf(uv);
  f = mix(f, vec3(clipf(uv+vec2(riss,0.)).r, f.g, clipf(uv-vec2(riss,0.)).b), .8);
  f = mix(f, f*f*(3.-2.*f), .65);                      // contrast, the black point stays at 0
  float l = lum(f);
  vec3 tint = mix(pKalt, pWarm, smoothstep(.25,.75,l)); tint *= l/max(lum(tint),.05);
  f = mix(f, tint, .30);
  f = mix(vec3(lum(f)), f, 1.15);
  return clamp(f*1.45,0.,1.)*.55;                      // never brighter than .55
}
vec4 scheibe(vec2 p){
  if(uClipAn<=0.) return vec4(0);
  float ph = fract(uBeat/16.), nr = floor(uBeat/16.);
  float nah = mix(.50, .80, ph*ph) + .02*uKick + .08*uEin;
  vec2 q = rot((h11(nr)-.5)*.14)*(p - vec2((h11(nr+3.)-.5)*.5, 0.));
  q /= 1. + q.x*(h11(nr+7.)-.5)*.35;                   // slight perspective
  float st = floor(q.y*7./nah);
  float schnitt = step(.62, h21(vec2(st, floor(uBeat*2.))))*(.3+uSnare);
  q.x += schnitt*(h11(st+floor(uBeat))-.5)*.22;
  vec2 hb = vec2(nah*1.25, nah*.70);
  float d = sdBox(q, hb);
  float blende = smoothstep(0.,.05,ph)*smoothstep(1.,.94,ph);
  float an = blende*min(1.,uClipAn*1.15);
  float aa = 2./uRes.y;
  // triangle grid: the rim breaks into shards
  vec2 g = mat2(1.,0.,.577,1.155)*q*11.;
  vec2 id = floor(g), f = fract(g);
  float oben = step(1., f.x+f.y);
  float h = h21(id + oben*17. + nr*3.);
  vec2 schwer = id + (oben>.5 ? vec2(.667) : vec2(.333));
  vec2 mq = vec2(schwer.x - .5*schwer.y, schwer.y/1.155)/11.;    // centroid in q
  float md = sdBox(mq, hb);
  float kante = min(min(oben>.5 ? 1.-f.x : f.x, oben>.5 ? 1.-f.y : f.y), abs(1.-f.x-f.y)*.707)/11.;
  float m; vec2 versatz = vec2(0);
  if(md < -.06) m = 1.;                                        // core closed
  else {
    float bleibt = smoothstep(.14, -.06, md);
    m = step(h, bleibt*bleibt*1.05)*smoothstep(0., aa*1.5, kante - step(-.015,md)*(.002+.01*h));
    versatz = normalize(mq+1e-4)*max(0.,md+.03)*(.3+.5*uKick)*(h-.3);
  }
  vec2 uv = (q - versatz)/hb*.5+.5;
  vec3 farbe = leinwandTon(uv, .002+.008*uSnare);
  float glas = (1.-smoothstep(0.,aa*2.,kante))*step(-.06,md)*m;
  farbe += mix(ton(h11(nr)), pHell, .3)*glas*.35;
  return vec4(farbe, m*an*step(d,.2));
}

// shards fly away from the centre: log-polar grid, so they grow as they approach
void splitter(inout vec3 c, vec2 p, float dichte){
  float r=length(p)+1e-4, a=atan(p.y,p.x)/TAU+.5;
  for(int l=0;l<3;l++){
    float fl=float(l);
    float N=11.+fl*6.;
    vec2 g=vec2(log(r)*N/TAU - uBeat*(.55+.3*fl) - fl*3.7, a*N);
    vec2 id=floor(g), f=fract(g)-.5;
    float idy=mod(id.y,N);
    float h=h21(vec2(mod(id.x,128.),idy)+fl*31.);
    if(h>dichte) continue;
    f-=(h22(vec2(idy,id.x)+fl)-.5)*.25;
    f=rot((h21(id+9.)-.5)*1.4 + sin(uBeat*PI*.5+h*40.)*.5)*f;
    float lang=.20+.20*h21(id+4.), dick=.04+.13*h21(id+5.);
    // skewed, pointed quadrilateral
    float sp = max(abs(f.x)/lang + abs(f.y - f.x*(h21(id+6.)-.5)*.8)/dick - 1., -f.x - lang*(.4+.5*h21(id+7.)))*min(lang,dick)*.8;
    float aa=fwidth(log(r)*N/TAU)*1.2+.003;
    float blende=smoothstep(.10,.45,r);
    float innen=smoothstep(aa,-aa,sp)*blende;
    vec3 glas=ton(fract(h*11.));
    float verlauf=clamp(.5+f.y/dick,0.,1.);
    float glanz=pow(max(0.,sin(f.x*11.+h*20.+uBeat*PI)),10.);
    c=mix(c, c*.35+glas*(.08+.45*verlauf*verlauf)+pHell*glanz*.9, innen);
    c+=mix(glas,pHell,.6)*smoothstep(aa*1.8,0.,abs(sp))*blende*step(0.,f.y)*(.8+.6*uHigh);
    c+=glas*.10*exp(-max(sp,0.)*22.)*blende;
  }
}

void main(){
  farben(); V = variante(6.);
  float asp=uRes.x/uRes.y;
  vec2 p=(vUv*2.-1.)*vec2(asp,1.);
  // cut: a new shot every 4 beats (every 2 with much energy)
  float takt = uEnergie>.75 ? 2. : (uEnergie>.4?4.:8.);
  SCHNITT = floor(uBeat/takt);
  float h1=h11(SCHNITT*1.37+uSeed), h2=h11(SCHNITT*2.91+uSeed+3.);
  float wild = smoothstep(.2,.8,uEnergie);
  VOR = mod(fahrt(V==0?.85:V==1?.6:1.25), 3600.) + uKick*.3 + uEin*uEin*6.;
  float ns[4] = float[4](3.,4.,6.,8.);
  N_ = V==1 ? 4. : ns[int(mod(SCHNITT+floor(wahl(2.)*4.),4.))];

  vec2 mitte = (vec2(h1,h2)-.5)*vec2(.9,.45)*wild;
  float dreh = (h1-.5)*1.2*wild + uBeat*.04*(h2<.5?-1.:1.) + (V==1?.78:0.);
  float zoom = 1. + (h2-.5)*.5*wild + fract(uBeat/takt)*.12;
  vec2 q = p/zoom;
  q *= 1.+.05*uBass*sin(atan(q.y,q.x)*5.+uBeat*PI)-.035*uKick;

  // crack: jagged line, the halves shifted
  float rw = .35 + (h2-.5)*.8;                        // tilt
  vec2 rp = rot(rw)*(q - mitte*.5);
  float zack = (vn(vec2(rp.y*3.,SCHNITT))-.5)*.34 + (vn(vec2(rp.y*11.,SCHNITT+5.))-.5)*.10 + (vn(vec2(rp.y*37.,2.))-.5)*.025;
  float rx = rp.x - zack;
  float offen = V>=3 ? 0. : V==1 ? (.035+.10*uKick+.10*uEin)*(.4+uEnergie) : uEnergie*uEnergie*(.006+.045*uKick)*step(.45,h1);
  float seite = rx<0.?-1.:1.;
  vec2 qq = q;
  if(offen>0.){
    qq += rot(-rw)*vec2(seite*offen*.6, seite*offen*1.6);
  }

  vec3 c;
  if(V==3){
    c = bahnen(p*(1.-.02*uKick));                 // calm travel without cuts
  } else if(V==4){
    c = gelaende(p*(1.-.02*uKick));
  } else if(V==5){
    c = saeulen(p*(1.-.02*uKick));
  } else {
    vec2 c0 = rot(dreh)*(qq-mitte);
    c = tunnel(c0);
    // colour fringe: red and blue redrawn slightly offset
    float ca = .006+.016*uSnare;
    vec3 a_ = tunnel(c0*(1.+ca));
    c = vec3(mix(c.r,a_.r,.7), c.g, c.b);
  }
  if(V==2) c *= .6;
  splitter(c, p*(1.+.03*uKick), V==2 ? .35+.45*uEnergie : (V>=3 ? .02+.09*uEnergie : .05+.22*uEnergie));
  if(V==2){
    // large star in the centre: fracture lines of the impact
    vec2 m = p-mitte*.6; float r=length(m), a=atan(m.y,m.x);
    float n=17.; float aw = a*n/TAU + (vn(vec2(r*7.,a*3.))-.5)*.7 + SCHNITT*.31;
    float linie = abs(fract(aw)-.5)*r*TAU/n;
    float weit = smoothstep(.0,.35,fract(uBeat/takt))*1.9+.25;
    c += mix(pKalt,pHell,.5)*smoothstep(.008,.001,linie)*step(.3,h11(floor(aw)+SCHNITT))*smoothstep(weit,weit*.3,r)*(.35+.6*uKick);
    float kreis = abs(fract(r*3.2+vn(vec2(floor(aw),3.))*.8)-.5);
    c += pKalt*smoothstep(.025,0.,kreis)*smoothstep(weit*.8,0.,r)*.35;
    c += pHell*exp(-r*7.)*(.35+.5*uKick);
  }

  // the crack itself
  if(offen>0.){
    float halb = offen*(.35+.65*smoothstep(1.3,.0,abs(rp.y)))*.8;
    float d = abs(rx)-halb;
    float innen = smoothstep(.004,-.004,d);
    vec3 glut = mix(pHell, pWarm, smoothstep(0.,halb,abs(rx)+ (vn(vec2(rp.y*6.-uBeat*3., rx*30.))-.5)*halb))*.85;
    glut *= .8;
    glut += pKalt*.4*vn(vec2(rx*40., rp.y*4.-uBeat*6.));
    c = mix(c, glut*(.75+.25*uKick), innen);
    c += (seite<0.?pKalt:pWarm)*exp(-max(d,0.)*24.)*(1.-innen)*.55;
  }
  // spark strokes outward
  { float r=length(p), a=atan(p.y,p.x);
    float n=floor(a*60./TAU*2.);
    float ph=fract(uBeat*(.5+h11(n)*.5)+h11(n+7.));
    float s = smoothstep(.22,0.,abs(r-ph*2.4-.15))*step(.86-.2*uEnergie,h11(n+3.))*smoothstep(.5,0.,abs(fract(a*120./TAU)-.5));
    c += pHell*s*.45*(.3+uHigh)*smoothstep(.2,.8,r)*(V<3?1.:.25); }
  // snare: a soft bar of light, not a full frame
  c += mix(pKalt,pHell,.5)*uSnare*.30*exp(-abs(rp.y-(h1-.5)*1.4)*11.);
  c *= V<3 ? 1.12+.24*uEnergie : .85+.55*uEnergie;
  // keep areas saturated and dark: high saturation, compress the upper mids (light edges stay as peaks)
  c = max(mix(vec3(lum(c)), c, V<3 ? 1.5 : 1.3), 0.);
  float L = lum(c);
  if(V<3 && L>.40) c *= (.40 + (L-.40)/(1.+(L-.40)*1.1))/L;
  c = film(c);
  vec3 alt = texture(uVor, (vUv-.5)*(.975-.01*uKick)+.5).rgb;
  c = mix(c, max(c, alt*(V<3?.78:.86)), (.25+.3*uEnergie)*(V>=3?.45:1.));
  // screen last: no crack, ray, bar or trail lies on top of it
  vec4 lw = scheibe(p);
  c = mix(c, lw.rgb, lw.a);
  oFarbe = vec4(c,1.);
}
