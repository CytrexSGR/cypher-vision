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
uniform sampler2D tx_forest_floor_c, tx_forest_floor_n, tx_forest_floor_o;
uniform sampler2D tx_moss_c, tx_moss_n, tx_moss_o;
uniform sampler2D tx_bark_oak_c, tx_bark_oak_n, tx_bark_oak_o;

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

// JUNGLE: overgrown concrete jungle. Raymarched, sun through holes in the ceiling, stripes like the breaks.
int V; float CZ;
const float G = 7.;            // grid of the hall
const float DH = 6.2;          // ceiling height
vec3 SONNE, FW, RE, OB;

float loch(vec2 xz){           // >0: open
  vec2 id = floor(xz/G+.5);
  vec2 q = xz - id*G - (h22(id+3.)-.5)*1.6;
  float r = .7 + 1.8*h21(id+1.) + (V==1?.7:0.) + (V==4?.9:0.) + .6*uEin;
  float zack = (vn(xz*1.7)-.5)*1.1;
  float d = r - length(q*vec2(1.,.8)) + zack;
  if(h21(id+8.)<.45) d = -1.;
  float haupt = 2.3 - length(vec2((xz.x-1.3*sign(SONNE.x))*1.15, mod(xz.y,14.)-7.)) + (vn(xz*1.9)-.5)*1.2;
  return max(d,haupt);
}
float karte(vec3 p){
  vec2 id = floor((p.xz)/G);
  vec2 q = p.xz - (id+.5)*G;                    // pillars between the grid points
  float h = h21(id+17.);
  float br = .38 + .34*step(.7,h);
  float hoehe = (h<.18) ? 1.2+2.5*h*4. : DH+1.;  // broken pillars
  float pf = max(max(abs(q.x),abs(q.y))-br, p.y-hoehe + (vn(p.xz*5.)-.5)*.8);
    float d = min(p.y, pf);
  // ceiling with holes
  float platte = abs(p.y-DH-.25)-.25;              // compute the hole shape only when the ceiling is near
  if(platte<d) d = min(d, max(platte, loch(p.xz)));
  if(V==4 && p.y>DH){                             // tree crowns on the roof
    vec2 kid=floor(p.xz/3.1); vec2 kq=p.xz-(kid+.5)*3.1-(h22(kid)-.5);
    if(h21(kid+2.)>.45){ float kr=.6+.9*h21(kid+7.);
      float kd = length(vec3(kq.x, (p.y-DH-.6)*1.3, kq.y))-kr + (vn(p.xz*4.+p.y*3.)-.5)*.6;
      d = min(d, max(kd*.7, loch(p.xz)+.2)); }
    else d = min(d, .7);
  }
  // beams
  float tz = abs(mod(p.z,G*2.)-G)-.18;
  d = min(d, max(tz, abs(p.y-DH+.15)-.22));
  // rubble
  if(p.y>1.) return min(d, p.y-.7);
  vec2 sid = floor(p.xz/1.9); vec2 sq = p.xz-(sid+.5)*1.9;
  if(h21(sid)>.55 && abs((sid.x+.5)*1.9)>1.2){
    vec3 b = vec3(sq.x, p.y-.1, sq.y); b.xy = rot(h21(sid+2.)*2.-1.)*b.xy;
    vec3 a = abs(b)-vec3(.2+.3*h21(sid+4.), .09+.14*h21(sid+5.), .25);
    d = min(d, max(a.x,max(a.y,a.z)));
  } else d = min(d, p.y+ .02);
  return d;
}
vec3 normale(vec3 p, float t){
  vec2 e=vec2(.004+t*.001,0);
  float d=karte(p);
  return normalize(vec3(karte(p+e.xyy)-d, karte(p+e.yxy)-d, karte(p+e.yyx)-d));
}
float sonneDurch(vec3 p){        // light from above through the holes, analytic
  if(p.y>DH) return 1.;
  vec2 q = p.xz + SONNE.xz*(DH-p.y)/SONNE.y;
  return smoothstep(-.12,.25,loch(q));
}
float blaetter(vec2 uv){         // leaf cells: 1 = leaf
  vec2 id=floor(uv), f=fract(uv);
  float m=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 o=vec2(x,y); vec2 c=o+h22(id+o); vec2 r=f-c;
    r = rot(h21(id+o+5.)*TAU)*r;
    float e = length(r*vec2(1.,2.1)) - .38 + .14*abs(r.x);
    m = max(m, smoothstep(.06,-.02,e)*(.55+.45*h21(id+o+9.))*(.8+.2*smoothstep(0.,.04,abs(r.y))));
  }
  return m;
}
vec3 gruen(){ return mix(pKalt, pKalt*pWarm*1.6, .25); }

void wand(inout vec3 c, vec3 rd, inout float t){
  // large clip wall in the hall: pillars in front hide it, vines hang in front
  if(uClipAn>0.){
    float ph = fract(uBeat/32.);
    float D = mix(8.5, 5.2, ph) * (V==4?.55:1.);
    float tl = D/max(dot(rd,FW),.05);
    if(tl < t+.6){
      vec2 q = vec2(dot(rd,RE), dot(rd,OB))*tl/D*1.05 - vec2((h11(floor(uBeat/32.))-.5)*.35, .03);
      vec2 hb = vec2(.70,.394)*(.88+.3*ph);
      float riss = (vn(q*9.)-.5)*.10 + (vn(q*31.)-.5)*.035;
      float m = smoothstep(.015,-.015, sdBox(q,hb)+riss) * smoothstep(0.,.06,ph)*smoothstep(1.,.93,ph);
      if(m>0.){
        vec2 uv = q/hb*.5+.5;
        vec3 f = mix(clipPal(uv), min(pow(clipf(uv),vec3(.8))*1.25,1.), .65);
        f *= .85 + .3*vn(q*vec2(40.,6.)) ;                                      // plaster, water streaks
        float moos = smoothstep(.6,.75,fbm(q*5.+3.))*smoothstep(.45,1.,max(abs(q.x/hb.x),abs(q.y/hb.y)));
        f = mix(f, gruen()*.18, moos);
        c = mix(c, f, m*min(1.,uClipAn*1.15));
        t = min(t, tl);
      }
    }
  }
}

vec3 szene(vec3 ro, vec3 rd){
  float t=0.; float d=1.; bool hit=false;
  for(int i=0;i<56;i++){
    d = karte(ro+rd*t);
    if(d<.002+.0015*t){ hit=true; break; }
    t += d*.9;
    if(t>48. || (rd.y>0. && ro.y+rd.y*t>DH+.6)) break;
  }
  vec3 dunst = gruen()*.26 + pWarm*.07;
  vec3 himmel = mix(pHell, pWarm, .45)*(.75+.35*uEnergie)*(.7+.5*pow(max(dot(rd,SONNE),0.),3.));
  if(!hit){ t=60.; }
  vec3 c = dunst;
  if(rd.y>.05 && !hit){ vec2 k = rd.xz/(rd.y+.15);
    float lb = blaetter(k*9. + sin(k.yx*3.+uBeat*PI*.25)*.15);
    float dicht = smoothstep(.35,.65,fbm(k*2.2+3.));
    c = mix(himmel, gruen()*.12+pWarm*.20*lb*(1.-dicht), lb*dicht);
    c = mix(dunst, c, smoothstep(.05,.45,rd.y)); }
  if(hit){
    vec3 p = ro+rd*t;
    vec3 n = normale(p,t);
    vec2 uv = abs(n.y)>.6 ? p.xz : (abs(n.x)>abs(n.z) ? p.zy : p.xy);
    vec3 dx, dy; txGrad(rd,t,n,dx,dy);
    bool boden = n.y>.6 && p.y<.75;
    Mat m;
    if(boden) m=txMat(tx_forest_floor_c,tx_forest_floor_n,tx_forest_floor_o,p,n,dx,dy,1.7);
    else      m=txMat(tx_concrete_raw_c,tx_concrete_raw_n,tx_concrete_raw_o,p,n,dx,dy,2.0);
    vec3 nm=m.n; float rau=m.rau;
    vec3 mat = boden ? txTon(m, mix(pKalt*.34, pWarm*.16, .35), .55)
                     : txTon(m, mix(vec3(lum(pKalt))*.9, pKalt*.55+pWarm*.08, .3)*1.15, .45);
    float nass = 0.;
    if(boden){                                   // puddles in the hollows
      nass = smoothstep(.56,.42, fbm(p.xz*.55+4.) + .18*(lum(m.alb)-.2));
      mat *= 1.-.6*nass; nm = normalize(mix(nm, vec3(0,1,0), nass*.92)); rau = mix(rau,.08,nass);
    } else {
      mat *= 1.-.45*smoothstep(.04,0.,abs(fract(uv.y/1.55)-.5)-.47);            // formwork joints
      mat *= .65+.35*smoothstep(.3,.7,vn(vec2(uv.x*7.,uv.y*.6)));               // water streaks
      if(abs(n.y)<.5){                           // roots climb up the pillars
        float u = uv.x*1.7 + (fbm(vec2(uv.x*1.3, p.y*.7))-.5)*2.4;
        float st = abs(fract(u)-.5);
        float dick = .06+.13*smoothstep(4.5,0.,p.y);
        float w = smoothstep(dick, dick-.035, st) * step(.45, h11(floor(u)+floor((n.x+n.z*2.)*3.)));
        if(w>0.){
          Mat r=txMat(tx_bark_oak_c,tx_bark_oak_n,tx_bark_oak_o,p*vec3(1,.6,1),n,dx*vec3(1,.6,1),dy*vec3(1,.6,1),.7);
          float rund = sqrt(max(1.-pow(st/dick,2.),0.));
          vec3 quer = normalize(cross(vec3(0,1,0),n))*sign(fract(u)-.5);
          mat = mix(mat, txTon(r, pWarm*.12+gruen()*.07, .7)*(.45+.55*rund), w);
          nm = normalize(mix(nm, r.n + quer*(1.-rund)*.9, w)); rau = mix(rau, r.rau, w);
        }
        mat *= 1.-.45*smoothstep(dick+.09, dick, st)*(1.-w)*step(.45, h11(floor(u)+floor((n.x+n.z*2.)*3.)));
      }
    }
    Mat mo=txMat(tx_moss_c,tx_moss_n,tx_moss_o,p,n,dx,dy,.9);
    float bew = smoothstep(.44,.62, fbm(uv*vec2(.9,.55)+11.) + .22*n.y + .18*smoothstep(2.2,0.,p.y) + .10*uEin
                + .16*(mo.det-1.));
    bew *= 1.-nass;
    mat = mix(mat, txTon(mo, gruen()*.19+pWarm*.025, .45), bew);
    nm = normalize(mix(nm, mo.n, bew)); rau = mix(rau, .9, bew);
    // leaves: two layers with drop shadow
    float bs = V==4 ? 2.4 : 4.6;                       // leaf size; averaged in the distance (no flicker)
    float lieg = bew<.01 ? 0. : smoothstep(.36,.56, fbm(uv*1.4+29.))*bew;
    vec2 lu = uv*bs + sin(uv.yx*2.+uBeat*PI*.25)*.12*(1.+uBass*2.);
    float bl = lieg<.01 ? 0. : blaetter(lu);
    float sch = lieg<.01 ? 0. : blaetter(lu + vec2(-.22,.3));
    float fpx = t*2./uRes.y*bs;
    float fern = smoothstep(.12,.34,fpx);
    bl = mix(bl, .36, fern); sch = mix(sch, .36, fern);
    mat *= 1.-.6*sch*lieg*(1.-smoothstep(.0,.5,bl));
    float blm = smoothstep(.05,.5,bl)*lieg;
    vec3 blatt = gruen()*(.10+.34*bl*bl) * (.75+.5*h21(floor(lu)));
    blatt = mix(blatt, pWarm*.45*bl, step(.95,h21(floor(lu)))*(1.-fern));
    mat = mix(mat, blatt, blm);
    nm = normalize(mix(nm, n + (vec3(h21(floor(lu)+1.), h21(floor(lu)+2.), h21(floor(lu)+3.))-.5)*.9, blm*(1.-fern)));
    rau = mix(rau, .42, blm);
    float ao = clamp(karte(p+n*.5)/.5, .15, 1.) * mix(1., m.ao, .7*(1.-bew));
    float durch = sonneDurch(p+n*.05);
    float son = durch*max(dot(nm,SONNE),0.);
    c = mat*( pKalt*.85*ao + pHell*.28*ao + pWarm*son*(4.2+1.6*uKick) + pHell*.25*ao*max(nm.y,0.) );
    float gl = mix(140., 6., rau);
    float spec = pow(max(dot(reflect(rd,nm),SONNE),0.), gl)*(1.-rau)*(1.-rau);
    c += mix(pHell,pWarm,.4)*spec*durch*2.2;
    if(nass>0.){                                 // the sky through the holes is reflected
      vec3 rr = reflect(rd,nm);
      float o = rr.y>.05 ? smoothstep(-.2,.3, loch(p.xz + rr.xz*(DH-p.y)/rr.y)) : 0.;
      float fr = .06+.94*pow(1.-max(dot(-rd,nm),0.),4.);
      c += (himmel*o*.9 + gruen()*.10)*fr*nass;
    }
    // side light from the depth, separates the surfaces
    c += mat*pWarm*ao*2.0*max(dot(nm,normalize(vec3(-SONNE.x*2.,.25,-.55))),0.);
    c += mat*gruen()*.5*max(-nm.z,0.)*ao;
    // clip as a projection on the concrete
    if(uClipAn>0. && abs(n.y)<.5){
      vec2 cu = vec2(fract(uv.x/4.6+.5), (uv.y-.9)/2.8);
      float m = step(0.,cu.y)*step(cu.y,1.)*smoothstep(0.,.04,cu.x)*smoothstep(1.,.96,cu.x);
      c = mix(c, clipPal(cu)*(.5+.6*mat*3.)*(.9+.25*uKick), m*uClipAn);
    }
    c = mix(c, dunst, 1.-exp(-t*t*.0011));
  }
  wand(c, rd, t);
  // beams of light in the air
  float stufe = min(t,26.)/9.;
  float jitter = h21(gl_FragCoord.xy);
  float licht=0.;
  for(int i=0;i<9;i++){
    vec3 p = ro+rd*stufe*(float(i)+jitter);
    licht += sonneDurch(p)*(.6+.8*vn(vec2(p.x*1.3+p.y*.4, p.z*1.3-uT*.25)))*exp(-stufe*float(i)*.05);
  }
  float phase = .5+1.1*pow(max(dot(rd,SONNE),0.),4.);
  c += mix(pWarm,pHell,.35)*pow(licht/9.,1.5)*min(t,26.)*.090*(V==4?.3:1.)*phase*(.65+.5*uEnergie+.35*uKick);
  return c;
}

vec3 schacht(vec2 p){
  float ms = wahl(3.)<.5?-1.:1.;
  float y = -mod(fahrt(.85), 900.);
  const float R=7.;
  vec3 ro = vec3(ms*2.2*cos(uBeat*PI/64.), y, -3.2);
  uPix = 2./(uRes.y*1.05);
  FW = normalize(vec3(-ms*.18, -.42+.55*uEin, 1.));
  RE = normalize(cross(vec3(0,1,0),FW)); OB = cross(FW,RE);
  vec2 pr = rot(sin(uBeat*PI/32.)*.08)*p*(1.-.02*uKick);
  vec3 rd = normalize(FW*1.05+RE*pr.x+OB*pr.y);
  float a_=dot(rd.xz,rd.xz), b_=dot(ro.xz,rd.xz), c_=dot(ro.xz,ro.xz)-R*R;
  float t = (-b_+sqrt(max(b_*b_-a_*c_,0.)))/max(a_,1e-4);
  t = min(t, 70.);
  vec3 h = ro+rd*t;
  float a = atan(h.x,h.z), u=a*R;
  float fp = t*2./uRes.y;
  float oben = smoothstep(-24.,6.,h.y-ro.y);              // light comes from above
  vec3 n = -normalize(vec3(h.x,0.,h.z));
  vec3 dx, dy; txGrad(rd,t,n,dx,dy);
  Mat m = txMat(tx_concrete_raw_c,tx_concrete_raw_n,tx_concrete_raw_o,h,n,dx,dy,3.2);
  Mat mo = txMat(tx_moss_c,tx_moss_n,tx_moss_o,h,n,dx,dy,1.5);
  vec3 beton = txTon(m, mix(vec3(lum(pKalt)), pKalt, .45)*.66, .35);
  beton *= 1.-.55*smoothstep(.05+fp,0.,abs(fract(h.y/2.4)-.5)*2.4);
  beton *= 1.-.45*smoothstep(.04+fp,0.,abs(fract(u/3.4)-.5)*3.4);
  beton *= .65+.35*smoothstep(.3,.7,vn(vec2(u*3.,h.y*.3)));
  float sims = fract(h.y/8.5)*8.5;                        // ledges
  float bew = smoothstep(.46,.64, fbm(vec2(u*.55,h.y*.55)+11.) + .24*smoothstep(3.,.4,sims) + .08*uEin + .14*(mo.det-1.));
  float bs = 3.2;
  vec2 lu = vec2(u,h.y)*bs + sin(h.yx*2.+uBeat*PI*.25)*.12;
  float lieg = smoothstep(.45,.62, fbm(vec2(u,h.y)*.9+29.))*bew;
  float fern = smoothstep(.04,.12,fp);
  float bl = mix(blaetter(lu), .4, fern), sch = mix(blaetter(lu+vec2(-.22,.3)), .4, fern);
  vec3 nm = normalize(mix(m.n, mo.n, bew));
  vec3 mat = mix(beton, txTon(mo, gruen()*.24+pWarm*.03, .45), bew);
  mat *= 1.-.6*sch*lieg*(1.-smoothstep(0.,.5,bl));
  float blm = smoothstep(.05,.5,bl)*lieg;
  mat = mix(mat, gruen()*(.12+.6*bl*bl)*(.75+.5*h21(floor(lu))), blm);
  vec3 ldir = normalize(vec3(.35*ms, .8, -.25));          // grazing light from above
  vec3 c = mat*(.55+1.1*max(dot(nm,ldir),0.))*m.ao*(.34+1.8*oben*oben);
  c += mix(pHell,pKalt,.5)*pow(max(dot(reflect(rd,nm),ldir),0.), mix(60.,8.,m.rau))*(1.-m.rau)*(1.-bew)*oben*1.2;
  c += pWarm*bew*bl*step(.93,h21(floor(vec2(u,h.y)*3.2)))*oben*.5;
  c += pHell*.55*smoothstep(.16+fp,0.,abs(sims-.55))*oben;                       // ledge edge
  c *= 1.-.7*smoothstep(.5,0.,sims)*step(sims,.5);
  // waterfalls on the wall
  for(int i=0;i<3;i++){
    float fi=float(i);
    float mitte = ms*(fi-1.)*1.05 + (h11(fi+wahl(9.)*9.)-.5)*.5;
    float du = abs(atan(sin(a-mitte),cos(a-mitte)))*R;
    float br = .9+1.2*h11(fi+4.)+.3*uBass;
    float m = smoothstep(br, br*.3, du + (vn(vec2(u*2.,h.y*.7+uBeat*2.))-.5)*.5);
    float s1 = vn(vec2(u*7., (h.y+uBeat*3.2)*.55)), s2 = vn(vec2(u*17., (h.y+uBeat*4.6)*.9));
    float s = mix(s1*.65+s2*.35, .5, smoothstep(.05,.16,fp));
    c = mix(c, mix(pKalt,pHell,.6)*(.12+1.1*s*s)*(.35+oben+.25*uKick), m*.9);
    c += pHell*m*smoothstep(1.3,0.,sims)*smoothstep(.3,.8,vn(vec2(u*4.,uBeat*3.)))*.5;   // spray
  }
  c = mix(c, gruen()*(.12+.4*oben)+pWarm*.08*oben, 1.-exp(-t*.018));
  // cross beams over the abyss
  for(int i=0;i<4;i++){
    float yb = (floor(ro.y/11.)+1.-float(i))*11.;
    float tb = (yb-ro.y)/rd.y; if(tb<0.||tb>t) continue;
    vec3 q = ro+rd*tb; float id=yb/11.;
    vec2 v = rot(h11(id)*PI)*q.xz; float d = abs(v.x-(h11(id+3.)-.5)*5.)-.45;
    float m = smoothstep(tb*.003,-tb*.003,d) * smoothstep(1.5,7.,tb);      // no black flash when flying through
    vec3 bc = pDunkel*.5 + gruen()*.05*blaetter(q.xz*3.) + pWarm*.55*smoothstep(.09,0.,abs(d+.07))*(.4+uKick);
    c = mix(c, mix(bc, gruen()*.2, 1.-exp(-tb*.04)), m);
    t = min(t, m>.5?tb:t);
  }
  // columns of light from above and spray mist
  float s = vn(vec2(atan(p.x, 1.7-p.y)*9., uT*.15))*vn(vec2(atan(p.x,1.7-p.y)*23., 3.));
  c += mix(pWarm,pHell,.4)*s*smoothstep(-.7,1.1,p.y)*(.55+.4*uKick);
  c += pHell*.10*fbm(p*2.+vec2(uT*.1,uT*.6))*smoothstep(.2,-1.,p.y)*(1.+uBass);
  wand(c, rd, t);
  return c;
}

// hanging vines and leaves in the foreground, as silhouettes
void vordergrund(inout vec3 c, vec2 p){
  for(int l=0;l<2;l++){
    float fl=float(l);
    float gr = l==0 ? 1. : 1.8;
    float x = p.x*(3.2/gr) + fl*7.3 + wahl(7.)*13.;
    float id = floor(x), f = fract(x)-.5;
    float h = h11(id+fl*31.);
    if(h<.45) continue;
    float lang = .25+h*h*.9 - fl*.15;
    float y = 1.05-p.y;
    float u = y/lang;
    float sway = sin(uBeat*PI*.25 + id*2.3 + y*2.5)*(.05+.09*uBass)*u + (h11(id+2.)-.5)*.3;
    float dx = (f - sway)*(gr/3.2);
    float stiel = step(u,1.)*smoothstep(.006*gr,.002*gr,abs(dx));
    vec2 lu = vec2(dx, y)/(.05*gr);
    float bl = 0.;
    if(abs(dx)<.07*gr*(1.-u*.5) && u<1.05) bl = step(.12,blaetter(lu*.95+id*7.));
    float m = max(stiel,bl)*smoothstep(.15,.75,abs(p.x)+fl*.1);
    vec3 farbe = gruen()*(.015+.02*fl) + pWarm*.20*smoothstep(.02,.07*gr,abs(dx))*(1.-fl*.5);
    c = mix(c, farbe, m);
  }
  // fern fronds in the lower corners
  for(int s=0;s<2;s++){
    float sx = s==0?-1.:1.;
    vec2 o = vec2(sx*1.85, -1.05);
    vec2 q = p-o; q.x*=-sx;
    float r=length(q), a=atan(q.y,q.x);
    if(r>1.15) continue;
    float m=0.;
    for(int i=0;i<5;i++){
      float fi=float(i);
      float w = .12+fi*.32 + sin(uBeat*PI*.5+fi*2.+sx)*.035*(1.+uBass) - r*r*.28;
      float len = .55+.45*h11(fi+sx*5.+wahl(8.));
      float u=r/len;
      if(u>1.) continue;
      float da = (a-w)*r;
      float breit = .085*sin(PI*u)*(.35+.65*abs(sin((r+abs(da)*1.3)*42.)));
      m = max(m, smoothstep(.005,-.005,abs(da)-breit));
    }
    c = mix(c, gruen()*.02 + pWarm*.06*smoothstep(.4,1.,r), m);
  }
}

void main(){
  farben(); V = variante(6.);
  float asp=uRes.x/uRes.y;
  vec2 uv = vUv;
  float ms = wahl(3.)<.5?-1.:1.;
  // break cuts: strips slide away and show another point in time
  float acht = floor(uBeat*2.);
  float quer = step(.5, h11(floor(uBar/2.)+uSeed));        // horizontal or vertical
  float n = 5.+floor(h11(floor(uBeat/4.)+2.)*7.);
  float achse = quer>.5 ? uv.y : uv.x;
  float st = floor(achse*n);
  float hs = h21(vec2(st, acht));
  float mass = smoothstep(.25,.85,uEnergie);
  float aktiv = step(1.-.34*mass, hs) * step(.3, h11(acht+4.));
  float weg = (h11(st+acht*3.)-.5)*.22*aktiv;
  float zeit = aktiv*(floor(h11(st*2.+acht)*5.)-2.)*1.4;
  if(quer>.5) uv.x += weg; else uv.y += weg*.6;

  vec2 p=(uv*2.-1.)*vec2(asp,1.);
  CZ = mod(fahrt(V==0?.36 : V==1?.22 : V==2?.55 : V==3?.44 : .62) + zeit, G*2.*64.);
  SONNE = normalize(vec3(.55*ms, 1., .42));
  float bob = abs(sin(uBeat*PI*.5))*.06 - uKick*.04;
  vec3 ro, fw; float br;
  if(V==0){ ro=vec3(ms*.4, 1.7+bob, CZ); fw=vec3(-ms*.03, .12+.12*uEin, 1.); br=1.2; }
  else if(V==1){ ro=vec3(ms*.6, .7+bob, CZ*.6); fw=vec3(ms*.1, .95-.25*uEin, 1.); br=1.05; }
  else if(V==2){ ro=vec3(-ms*1.2, 2.3+uEin*1.6+bob, CZ); fw=vec3(ms*.75, -.02, .75); br=1.35; }
  else if(V==3){ ro=vec3(ms*1.6, 5.45-uEin*.8+bob*.5, CZ); fw=vec3(-ms*.16, -.62+.2*uEin, 1.); br=1.0; }
  else { ro=vec3(ms*1.6, 15.5-3.5*uEin+bob, CZ); fw=vec3(ms*.12*sin(uBeat*PI/64.), -1., .55); br=1.15; }
  fw = normalize(fw);
  vec3 re = normalize(cross(vec3(0,1,0),fw)), ob = cross(fw,re);
  float kipp = (V==2?.06*ms:0.) + sin(uBeat*PI*.25)*.015;
  vec2 pr = rot(kipp)*p*(1.-.02*uKick);
  vec3 rd = normalize(fw*br + re*pr.x + ob*pr.y);
  FW=fw; RE=re; OB=ob;
  uPix = 2./(uRes.y*br);
  vec3 c = V==5 ? schacht(p) : szene(ro, rd);
  // fireflies / pollen
  for(int i=0;i<3;i++){
    float fi=float(i);
    vec2 q = p*(4.+fi*3.) + vec2(sin(uT*.3+fi)+fi*5., -uT*(.12+.06*fi));
    vec2 id=floor(q), f=fract(q)-.5-(h22(id)-.5)*.6 - .1*vec2(sin(uT+id.x*3.), cos(uT*1.3+id.y*2.));
    float an = step(.90-.08*uEnergie, h21(id+fi));
    float glimm = .35+.65*pow(max(0.,sin(uBeat*PI*.5+h21(id+1.)*TAU)),3.);
    c += pWarm*an*glimm*(smoothstep(.07,.0,length(f))+.05/(1.+40.*dot(f,f)))*(.35+.9*uHigh);
  }
  vordergrund(c, p);
  if(V==3){          // railing of the catwalk
    float y = p.y + .62 + p.x*ms*.10 - .02*sin(uBeat*PI);
    float holm = smoothstep(.028,.022,abs(y)) + smoothstep(.016,.012,abs(y+.2));
    float px = abs(fract(p.x*.9+uBeat*.12)-.5)/.9;
    float m = max(holm, smoothstep(.022,.017,px)*step(y,0.));
    m = max(m, step(y,-.36));
    c = mix(c, pDunkel*.5+gruen()*.012, clamp(m,0.,1.));
    c += pWarm*.22*smoothstep(.008,0.,abs(y-.027));
  }
  // edges of the cuts
  if(aktiv>0.){ float k = min(fract(achse*n), 1.-fract(achse*n))/n;
    c += mix(pWarm,pHell,.3)*smoothstep(.0028,0.,k)*.3;
    c *= mix(vec3(1.), h11(st+acht)<.3 ? pKalt*1.6+.2 : vec3(1.), .7); }
  c += pWarm*uSnare*.12*exp(-abs(p.x*.7+p.y*.3-(h11(floor(uBeat/2.))-.5)*2.)*5.);
  c *= 1.1+.45*uEnergie;
  c = film(c);
  vec3 alt = texture(uVor, vUv).rgb;
  c = mix(c, max(c, alt*.78), .3*(1.-aktiv));
  oFarbe=vec4(c,1.);
}
