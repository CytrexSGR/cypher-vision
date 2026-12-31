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
uniform float uLoop;       // 0..1 over the loop: world and travel are periodic in it
//#include tx
uniform sampler2D tx_brick_c, tx_brick_n, tx_brick_o;
uniform sampler2D tx_concrete_raw_c, tx_concrete_raw_n, tx_concrete_raw_o;
uniform sampler2D tx_concrete_wet_c, tx_concrete_wet_n, tx_concrete_wet_o;
uniform sampler2D tx_rust_steel_c, tx_rust_steel_n, tx_rust_steel_o;
uniform sampler2D tx_steel_brushed_c, tx_steel_brushed_n, tx_steel_brushed_o;
uniform sampler2D tx_checker_plate_c, tx_checker_plate_n, tx_checker_plate_o;
#define BRICK tx_brick_c,tx_brick_n,tx_brick_o
#define BETON tx_concrete_raw_c,tx_concrete_raw_n,tx_concrete_raw_o
#define NASS tx_concrete_wet_c,tx_concrete_wet_n,tx_concrete_wet_o
#define ROST tx_rust_steel_c,tx_rust_steel_n,tx_rust_steel_o
#define STAHL tx_steel_brushed_c,tx_steel_brushed_n,tx_steel_brushed_o
#define BLECH tx_checker_plate_c,tx_checker_plate_n,tx_checker_plate_o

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
  return v*(.75+e)*uBeat; }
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

// the figure from behind: metres, feet at y=0. x: distance, y: 1 = hair, z: 1 = headphones
vec3 figurHinten(vec2 p, float beat){
  float schritt = beat*PI;
  p.y -= abs(sin(schritt))*.035;
  float d=1e3;
  for(int i=0;i<2;i++){
    float s = i==0 ? -1. : 1.;
    float heb = max(0., sin(schritt)*s);
    vec2 fuss = vec2(s*(.11+.01*heb), .06+heb*.16);
    d = min(d, sdSeg(p, vec2(s*.09,.9), fuss+vec2(0,.12))-.062);
    d = min(d, sdBox(p-fuss-vec2(0,.04), vec2(.052,.085))-.026);
  }
  // coat
  float u = clamp((1.45-p.y)/.99, 0., 1.);
  float wehen = sin(schritt-u*2.2)*.035*u;
  float halb = mix(.19,.29,u*u) - .025*sin(u*PI);
  float mantel = max(abs(p.x-wehen)-halb, max(p.y-1.44, .44-p.y+.04*sin(p.x*17.+schritt)));
  d = min(d, smin(mantel, sdSeg(p, vec2(-.15,1.39), vec2(.15,1.39))-.085, .06));
  for(int i=0;i<2;i++){
    float s = i==0 ? -1. : 1.;
    float sw = sin(schritt)*s*.05;
    d = smin(d, sdSeg(p, vec2(s*.21,1.38), vec2(s*.29+sw*.3,1.08))-.058, .025);
    d = smin(d, sdSeg(p, vec2(s*.29+sw*.3,1.08), vec2(s*.30+sw,.82))-.042, .02);
  }
  d = min(d, sdBox(p-vec2(0,1.50), vec2(.045,.06))-.01);
  d = smin(d, sdSeg(p, vec2(-.07,1.475), vec2(.07,1.475))-.045, .03);   // high collar: the head sits on it
  float kopf = length((p-vec2(0,1.645))*vec2(1.08,1.))-.108;
  d = min(d, kopf);
  float haar = step(kopf, .006)*step(1.59, p.y + .012*sin(p.x*140.));
  float hoer = min(length((p-vec2(-.098,1.50))*vec2(1.3,1.))-.052, length((p-vec2(.098,1.50))*vec2(1.3,1.))-.052);
  hoer = min(hoer, sdSeg(p, vec2(-.08,1.47), vec2(.08,1.47))-.016);
  d = min(d, hoer);
  return vec3(d, haar, step(hoer, .004));
}

// STADT (city): wet street / underpass, sodium light, rain. Traced analytically.
int V; float W_, H_, camZ, figZ, figX, offen;
const float LL = 13.;     // lamp spacing
vec3 nebelf(){ return pKalt*.20+pWarm*.10; }

vec3 himmel(vec3 rd){
  float h = max(rd.y,0.);
  vec3 c = mix(pKalt*.75 + pWarm*.18, pDunkel*1.2+pKalt*.06, smoothstep(0.,.6,h));
  float w = fbm(vec2(rd.x/(h+.25), rd.z/(h+.25))*1.3 + vec2(0., uT*.02));
  c += pKalt*.35*smoothstep(.45,.85,w)*(1.-h);
  c += pWarm*.22*exp(-h*9.);
  c += pHell*uSnare*.22*smoothstep(.35,.9,w);          // soft sheet lightning
  return c;
}

// lamps with the material normal: grazing light brings out the structure
vec3 matlicht(vec3 p, vec3 rd, Mat m, vec3 alb, float nass){
  float rau = mix(m.rau, .12, nass);
  vec3 dif=vec3(0), spec=vec3(0); float zn=floor((p.z-4.)/LL);
  vec3 r = reflect(rd, m.n);
  float e = mix(90., 8., rau);
  for(int i=-1;i<3;i++){
    float k=zn+float(i);
    float sx = mod(k,2.)<.5 ? -1. : 1.;
    vec3 lp=vec3(sx*(W_-1.3), V==1?3.3:(V==3?5.2:4.1), k*LL+4.);
    vec3 d=lp-p; float q=dot(d,d); d*=inversesqrt(q);
    vec3 col=(mod(k,4.)<2.5?pWarm:pKalt)/(1.+q*.09);
    dif += col*max(dot(m.n,d),0.);
    spec += col*pow(max(dot(r,d),0.),e)*(1.-rau)*3.;
  }
  vec3 amb = (pKalt*.55+pWarm*.22)*(.65+.55*m.n.y+.25*m.n.z*-1.)*m.ao;
  return alb*(amb*1.35 + dif*3.4*m.ao)*(1.-.35*nass) + spec*(.35+.9*nass);
}

// facade / tunnel wall
vec3 wand(vec3 p, float seite, float t, vec3 rd){
  float z = p.z, y = p.y;
  vec3 akzent = mix(pWarm, pKalt, wahl(1.)*.6);
  vec3 Nw = vec3(-seite,0,0), dx, dy; txGrad(rd, t, Nw, dx, dy);
  float naesse = smoothstep(.52,.78, vn(vec2(z*2.3,y*.22))*.7+vn(vec2(z*7.,y*.6))*.3);
  float dreck = smoothstep(1.3,0.,y - .5*vn(vec2(z*1.7,y*2.)));
  if(V==1){
    float pf = abs(fract(z/6.5)-.5)*6.5;                 // pillar
    bool pfeiler = pf<.35;
    Mat m;
    if(pfeiler) m = txMat(BETON, p, Nw, dx, dy, 2.0);
    else m = txMat(BRICK, p, Nw, dx, dy, 1.625);
    vec3 ton = pfeiler ? mix(pKalt, pHell, .25)*.20 : mix(pWarm*.34, pKalt*.42, .40+.3*vn(vec2(z*.35,y*.5)));
    vec3 alb = txTon(m, ton, .55);
    alb *= 1.-.55*dreck;
    alb *= 1.-.35*smoothstep(3.0,3.9,y)*vn(vec2(z*3.,y));      // soot under the ceiling
    vec3 c = matlicht(p, rd, m, alb, naesse*.8);
    // grazing light of the tube across the joints
    vec3 lr = normalize(vec3(-seite*.22, 2.75-y, .05));
    c += alb*mix(pWarm,pHell,.4)*max(dot(m.n,lr),0.)*4.2*exp(-abs(y-2.75)*.62)*m.ao*(pfeiler?.5:1.);
    vec3 lu = normalize(vec3(-seite*.25, .55-y, .08));
    c += alb*mix(pKalt,pHell,.45)*max(dot(m.n,lu),0.)*2.2*exp(-abs(y-.55)*.9)*m.ao;      // grazing light from the lower band
    c *= 1.-.45*smoothstep(.45,.35,pf)*smoothstep(.34,.36,pf);  // shadow joint at the pillar
    c += pWarm*.12*smoothstep(.06,0.,abs(pf-.38));
    float roehre = smoothstep(.07,.02,abs(y-2.75))*step(.55,pf);
    float welle = exp(-fract((z - camZ)/22. - uBeat*.5)*7.);
    c += mix(pWarm,pHell,.4)*roehre*(.55+1.6*welle*(.3+uEnergie));
    c += pWarm*.16*exp(-abs(y-2.75)*2.2)*(.6+welle);
    c += pKalt*smoothstep(.03,.0,abs(y-.55))*(.25+.9*uBass);
    // poster area
    float zi = floor(z/16.5), lz = z-zi*16.5-5.8;
    if(uClipAn>0. && seite*(mod(zi,2.)*2.-1.)>0. && abs(lz)<2.6 && y>.7 && y<2.5){
      vec2 uv = vec2(seite>0.? .5-lz/5.2 : .5+lz/5.2, (y-.7)/1.8);
      c = mix(c, clipPal(uv)*.9*(.85+.15*step(.5,fract(y*24.))), uClipAn);
    }
    return c;
  }
  float zi = mod(floor(z/6.5), 8.) + seite*13., hz = fract(z/6.5);
  float hoehe = 6. + 13.*h11(zi*7.31+seite+3.) + (V==3?4.:0.);
  if(y>hoehe) return vec3(-1.);
  float art = h11(zi*9.13+seite*2.);
  Mat m;
  if(art<.6) m = txMat(BRICK, p+vec3(0,0,zi*.77), Nw, dx, dy, 2.0);
  else m = txMat(BETON, p+vec3(0,zi*.31,zi*1.9), Nw, dx, dy, 3.25);
  vec3 ton = art<.6 ? mix(pWarm*.24, pKalt*.34, h11(zi*3.7)) : mix(pKalt*.36, pHell*.16, h11(zi*3.7));
  vec3 alb = txTon(m, ton, .5);
  alb *= 1.-.5*dreck;
  alb *= 1.-.4*smoothstep(.5,.85,vn(vec2(z*5.,y*.45)))*smoothstep(3.0,5.,y);   // run-off streaks
  vec3 c = matlicht(p, rd, m, alb, naesse*step(.45,art)+naesse*.4);
  c += alb*pWarm*.55*exp(-abs(y-2.9)*.9)*(.4+.6*max(m.n.y,0.)+.3*abs(m.n.z));  // light of the shops from below
  c *= .55+.45*smoothstep(hoehe, hoehe-6., y)+.1;
  vec2 k = vec2(z/1.3, (y-3.1)/1.55);
  vec2 f = fract(k); vec2 id = floor(k);
  float fen = step(.18,f.x)*step(f.x,.78)*step(.2,f.y)*step(f.y,.82)*step(3.1,y)*step(y,hoehe-.6);
  float an = step(.80-.14*uEnergie-.06*uEin, h21(vec2(mod(id.x,40.),id.y)+seite*31.));
  vec3 lf = h21(vec2(mod(id.x,40.),id.y)*1.7+9.)<.65 ? pWarm : pKalt;
  float tv = .75+.25*sin(uBeat*PI*(.25+.25*h21(vec2(mod(id.x,40.),id.y)+2.))+h21(vec2(mod(id.x,40.),id.y))*9.);
  // reveal and window sill of concrete
  {
    float rahm = step(.12,f.x)*step(f.x,.84)*step(.13,f.y)*step(f.y,.88)*step(3.1,y)*step(y,hoehe-.6)*(1.-fen);
    float bank = rahm*step(f.y,.20);
    if(rahm>0.){ Mat mb = txMat(BETON, p, Nw, dx, dy, 1.3);
      vec3 ab = txTon(mb, mix(pKalt,pHell,.3)*.22, .3);
      c = mix(c, matlicht(p, rd, mb, ab, naesse*.5)*(f.y>.82?.45:(bank>0.?1.6:1.)), .9); }
  }
  c = mix(c, pKalt*.04 + himmel(reflect(rd,normalize(Nw+vec3(0,.04*sin(f.y*5.),.05*sin(f.x*4.+id.x)))))*.22, fen*(1.-an));
  c += lf*fen*an*(.28+.3*h21(vec2(mod(id.x,40.),id.y)+4.))*tv*(.7+.3*step(.55,vn(vec2(z*9.,y*4.))));
  c *= 1.-.4*fen*step(abs(f.x-.48),.02);
  c += pKalt*.05*smoothstep(.06,.0,abs(f.y-.1));
  // ground floor: shop windows
  if(y<2.9){
    float laden = h11(zi*11.+seite);
    float fe = step(.08,hz)*step(hz,.92)*step(.45,y)*step(y,2.5);
    vec3 lc = laden<.5 ? pWarm : pKalt;
    float an2 = step(.45, h11(zi*5.+seite*2.));
    float gitter = .55+.45*step(.12,fract(z*1.4));
    Mat mr = txMat(STAHL, p, Nw, dx, dy, 1.0);
    Mat ms = txMat(ROST, p, Nw, dx, dy, 1.3);
    vec3 laden_ = pDunkel + lc*an2*(.14+.25*smoothstep(2.6,.4,y))*gitter*(.5+.8*vn(vec2(z*1.7,y*.8)));
    if(an2<.5) laden_ = matlicht(p, rd, ms, txTon(ms, mix(pKalt,pWarm,.3)*.22, .7), naesse)*(.6+.4*abs(sin(y*38.)));  // roller door
    else laden_ *= .8+.2*mr.det;
    c = mix(c, laden_, fe);
  }
  // light strips, on the kick
  float neon = step(.72, h11(zi*17.+seite*5.));
  float ab = smoothstep(.05,.015,abs(hz-.04))*step(3.,y)*step(y,hoehe-1.);
  c += mix(pKalt,pWarm,step(.5,h11(zi*23.))) * neon*ab*(.5+.5*uEnergie+1.9*uKick);
  float sims = smoothstep(.07,.02,abs(y-2.95));
  if(sims>0.){ Mat mg = txMat(BETON, p, Nw, dx, dy, 1.04);
    c = mix(c, matlicht(p, rd, mg, txTon(mg, mix(pKalt,pHell,.3)*.2+akzent*.04, .3), .3)*(y>2.95?1.4:.55), sims); }
  // clip projected on house walls
  float zj = floor(z/13.), lz = z-zj*13.-6.5;
  if(uClipAn>0. && seite*(mod(zj,2.)*2.-1.)>0. && abs(lz)<4.2 && y>3.3 && y<8.){
    vec2 uv = vec2(seite>0.? .5-lz/8.4 : .5+lz/8.4, (y-3.3)/4.7);
    float rand = smoothstep(4.2,3.6,abs(lz))*smoothstep(3.3,3.6,y)*smoothstep(8.,7.6,y);
    c = mix(c, c*.3+clipPal(uv)*(1.-.45*fen*(1.-an))*.95, uClipAn*rand);
  }
  return c;
}

// everything but the ground. returns colour, t = distance
vec3 welt(vec3 ro, vec3 rd, out float t){
  t = 200.;
  float seite = rd.x>0.?1.:-1.;
  float tw = (seite*W_ - ro.x)/rd.x;
  vec3 c = himmel(rd);
  if(V==1){
    if(rd.y>0.){
      float tc = (H_-ro.y)/rd.y;
      if(tc<tw){
        vec3 p = ro+rd*tc; t=tc;
        vec3 Nd = vec3(0,-1,0), dx, dy; txGrad(rd, tc, Nd, dx, dy);
        Mat m = txMat(BETON, p, Nd, dx, dy, 2.6);
        vec3 alb = txTon(m, mix(pKalt,pHell,.2)*.17, .4)*(.55+.45*vn(p.xz*.8));
        c = matlicht(p, rd, m, alb, smoothstep(.6,.8,vn(p.xz*1.3))*.6);
        float quer = abs(fract(p.z/6.5)-.5)*6.5;
        c *= .35+.65*smoothstep(.25,.4,quer);
        c += pWarm*.05*smoothstep(.45,.25,quer);
        float l = smoothstep(.16,.08,abs(p.x))*step(.3,fract(p.z/3.25));
        float welle = exp(-fract((p.z-camZ)/22. - uBeat*.5)*7.);
        c += pHell*l*(.25+1.3*welle);
      }
    }
    if(tw<t && tw>0.){ t=tw; c = wand(ro+rd*tw, seite, tw, rd); }
  } else {
    if(tw>0.){
      vec3 p = ro+rd*tw;
      if(p.y>=0.){ vec3 f = wand(p, seite, tw, rd); if(f.x>=0.){ t=tw; c=f; } }
    }
    if(V==3){                                   // bridges with a train
      float zb = (floor(ro.z/26.)+1.)*26.;
      for(int i=0;i<3;i++){
        float tb = (zb + float(i)*26. - ro.z)/rd.z;
        if(tb<=0. || tb>=t || rd.z<=0.) continue;
        vec3 p = ro+rd*tb;
        bool traeger = p.y>6.4 && p.y<7.5;
        bool stuetze = p.y<6.5 && abs(abs(p.x)-6.6)<.35;
        float zug = p.x*.9 + uBeat*4.*(mod(floor(zb/26.)+float(i),2.)*2.-1.);
        float lang = step(fract(zug/64.),.55);
        bool wagen = p.y>7.5 && p.y<9.6 && lang>.5 && fract(zug/8.)>.05;
        if(traeger||stuetze||wagen){
          t=tb;
          vec3 Nb = vec3(0,0,-1), dx, dy; txGrad(rd, tb, Nb, dx, dy);
          Mat m = txMat(ROST, p, Nb, dx, dy, 1.625);
          c = matlicht(p, rd, m, txTon(m, mix(pKalt,pWarm,.35)*.17, .8), .25);
          c *= 1.-.5*step(.47,abs(fract(p.x/1.2)-.5));
          c += pWarm*.5*smoothstep(.06,0.,abs(p.y-6.45));
          if(traeger) c += pKalt*.08*step(.9,fract(p.x/1.2));
          if(wagen) c += mix(pHell,pWarm,.4)*step(.25,fract(zug/1.6))*step(8.2,p.y)*step(p.y,9.)*.8;
          break;
        }
      }
    }
  }
  return c;
}

// clip as a large light projection in the rain, across the street
void leinwand(vec3 ro, vec3 rd, float tMax, inout vec3 c){
  if(uClipAn<=0. || V==1 || rd.z<=0.) return;
                                                   // every 8 bars it moves close again
  float zl = camZ + mix(27., 15., fract(uBeat/32.));
  float tl = (zl-ro.z)/rd.z;
  if(tl>tMax) return;
  vec3 p = ro+rd*tl;
  float br = min(W_-.4, 6.2), hh = br*1.125;
  vec2 uv = vec2(p.x/(2.*br)+.5, (p.y-(V==3?3.0:3.3))/hh);
  float m = smoothstep(.5,.36,abs(uv.x-.5))*smoothstep(.5,.38,abs(uv.y-.5));
  if(m<=0.) return;
  float blende = smoothstep(0.,.08,fract(uBeat/32.))*smoothstep(1.,.9,fract(uBeat/32.));
  vec3 f = clipPal(uv)*(.82+.18*step(.35,fract(p.y*9.))) ;
  c = mix(c, c*.25 + f*1.35 + pKalt*.07, m*blende*uClipAn);
}

// figure as a standing panel
void figur(vec3 ro, vec3 rd, float tMax, inout vec3 c, inout float t){
  float tf = (figZ-ro.z)/rd.z;
  if(tf<=0. || tf>tMax) return;
  vec3 p = ro+rd*tf;
  vec2 q = vec2(p.x-figX, p.y);
  if(abs(q.x)>.8 || q.y>2.) return;
  vec3 f = figurHinten(q, uBeat);
  float aa = fwidth(q.y)*1.2+.004;
  float m = smoothstep(aa*1.4,-aa,f.x);
  vec3 dunstfarbe = pKalt*.24 + pWarm*.12;
  c += dunstfarbe*exp(-max(f.x,0.)*14.)*step(0.,f.x)*.30*smoothstep(.0,.6,q.y);      // scattered light around it
  if(q.y<.14) c *= 1.-.6*exp(-dot(q*vec2(3.,14.),q*vec2(3.,14.)));                  // contact shadow
  if(m<=0.) return;
  vec3 k = pDunkel*.35;
  float kante = smoothstep(-.075,0.,f.x); kante*=kante;
  k += dunstfarbe*.18*vn(q*vec2(26.,9.)) + dunstfarbe*.20*smoothstep(1.,.0,q.y);    // wet coat, haze below
  vec3 licht = mix(pKalt, pWarm, smoothstep(-.25,.25,q.x*(wahl(2.)<.5?1.:-1.)));
  k += licht*kante*(.75+.8*uKick)*smoothstep(.0,.9,q.y)*(.5+.8*vn(q*vec2(9.,4.)+uBeat));
  if(f.y>.5){ float sn = vn(q*vec2(90.,38.));                    // short fair hair, in strands
    k = mix(pHell,pWarm,.3)*(.12+.34*smoothstep(1.62,1.76,q.y))*(.65+.7*sn) + licht*smoothstep(-.03,0.,f.x)*.45; }
  if(f.z>.5) k = pDunkel + pHell*.5*smoothstep(-.012,0.,f.x);
  k = mix(k, dunstfarbe, 1.-exp(-tf*.035));
  c = mix(c,k,m); if(m>.5) t = tf;
}

// light cone in the haze: integral of 1/d^2 along the ray
vec3 dunst(vec3 ro, vec3 rd, float tMax){
  vec3 s = vec3(0);
  float zn = floor(ro.z/LL);
  for(int i=0;i<8;i++){
    float k = zn+float(i);
    float sx = mod(k,2.)<.5 ? -1. : 1.;
    vec3 lp = vec3(sx*(W_-1.3), V==1?3.3:(V==3?5.2:4.1), k*LL+4.);
    vec3 q = ro-lp;
    float b = dot(q,rd), cc = dot(q,q);
    float h = sqrt(max(cc-b*b,.004));
    float in_ = (atan((tMax+b)/h)-atan(b/h))/h;
    vec3 col = mod(k,4.)<2.5 ? pWarm : pKalt;
    float puls = .85+.4*uKick*step(.5,mod(k+floor(uBeat),2.));
    s += col*in_*puls*.14*exp(-.018*max(0.,lp.z-ro.z));
    s += col*.004/(h*h+.004)*step(-b,tMax)*step(0.,-b)*puls;   // light source
  }
  return s;
}

vec3 lampenlicht(vec3 p){
  vec3 s=vec3(0); float zn=floor((p.z-4.)/LL);
  for(int i=-1;i<3;i++){
    float k=zn+float(i);
    float sx = mod(k,2.)<.5 ? -1. : 1.;
    vec3 lp=vec3(sx*(W_-1.3), 4.1, k*LL+4.);
    vec3 d=lp-p;
    s += (mod(k,4.)<2.5?pWarm:pKalt)/(1.+dot(d,d)*.11);
  }
  return s;
}


// ---------- V4: flight over the roofs ----------
vec3 dachlicht(vec3 rd, Mat m, vec3 alb, float nass, vec3 unten){
  vec3 L = normalize(vec3(-.55,.6,-.45));                       // sky light
  float rau = mix(m.rau,.1,nass);
  vec3 r = reflect(rd, m.n);
  vec3 c = alb*((pKalt*1.0+pHell*.25)*max(dot(m.n,L),0.)*1.5 + (pKalt*.45+pWarm*.2)*(.6+.4*m.n.y) + unten*(1.+.5*max(-m.n.y+.3*abs(m.n.x),0.)))*m.ao;
  vec3 hr = himmel(vec3(r.x, abs(r.y), r.z));
  c *= 1.-.3*nass;
  c += hr*(.05+.45*pow(1.-clamp(dot(-rd,m.n),0.,1.),4.))*nass;
  c += (pHell*.5+pKalt*.5)*pow(max(dot(r,L),0.),mix(60.,10.,rau))*(1.-rau)*.8;
  return c;
}
const float Z_ = 9.;
vec2 wb(vec2 id){ return vec2(id.x, mod(id.y,8.)); }
float turm(vec2 cid){ vec2 id=wb(cid); float h=h21(id+wahl(6.)*19.); return 4. + 15.*h*h + (h>.9?9.:0.) - (abs(id.x+.5)<1.?7.:0.); }
void kiste(vec3 ro, vec3 rd, vec3 mitte, vec3 halb, int art, inout float t, inout vec3 n, inout int typ, inout vec3 lok){
  vec3 a=(mitte-halb-ro)/rd, b=(mitte+halb-ro)/rd; vec3 lo=min(a,b), hi=max(a,b);
  float tn=max(max(lo.x,lo.y),lo.z), tf=min(min(hi.x,hi.y),hi.z);
  if(tn<tf && tn>0. && tn<t){ t=tn; typ=art; lok=ro+rd*tn-mitte;
    n = tn==lo.x ? vec3(-sign(rd.x),0,0) : tn==lo.y ? vec3(0,-sign(rd.y),0) : vec3(0,0,-sign(rd.z)); }
}
void walze(vec3 ro, vec3 rd, vec3 fuss_, float r, float h, inout float t, inout vec3 n, inout int typ, inout vec3 lok){
  vec2 o=ro.xz-fuss_.xz, d=rd.xz; float a=dot(d,d), b=dot(o,d), q=b*b-a*(dot(o,o)-r*r);
  if(q>0.){ float k=(-b-sqrt(q))/a, y=ro.y+rd.y*k;
    if(k>0. && k<t && y>fuss_.y && y<fuss_.y+h){ t=k; typ=3; n=vec3(o.x+d.x*k,0,o.y+d.y*k)/r; lok=ro+rd*k-fuss_; } }
  float k=(fuss_.y+h-ro.y)/rd.y;
  if(rd.y<0. && k>0. && k<t && length(o+d*k)<r){ t=k; typ=3; n=vec3(0,1,0); lok=ro+rd*k-fuss_; }
}
// window interior: ceiling lamp, blind, curtain, furniture, window cross
vec3 zimmer(vec2 w, float h, vec3 lf){
  vec2 d=(w-vec2(.3+.4*fract(h*7.),.92))*vec2(1.3,1.);
  vec3 c = lf*(.22+.95*exp(-dot(d,d)*2.6));
  if(h<.28) c *= mix(1., .35+.65*smoothstep(.3,.5,abs(fract(w.y*6.)-.5)*2.), step(.55-h,w.y));
  else if(h<.5) c = mix(c, lf*vec3(.55,.32,.22)*(.7+.3*sin(w.x*46.)), step(abs(w.x-.5),.5)*step(.3+.1*sin(w.y*5.),abs(w.x-.5)));
  else if(h<.72) c *= 1.-.75*step(w.y,.34)*step(abs(w.x-fract(h*31.)),.24) - .65*step(length((w-vec2(fract(h*17.),.42))*vec2(1.6,1.)),.13);
  c *= 1.-.7*smoothstep(.035,.015,abs(w.x-.5))-.55*smoothstep(.04,.015,abs(w.y-.66));
  return max(c,0.);
}
vec3 dach(vec2 p){
  float ms = wahl(3.)<.5?-1.:1.;
  float z = 104. + 72.*uLoop, sw = 6.2831853*uLoop;
  vec3 ro = vec3(ms*2.+sin(sw)*2.5, 21.-6.*uEin, z);
  vec3 fw = normalize(vec3(ms*.10+cos(sw)*.08, -.34, 1.));
  vec3 re = normalize(cross(vec3(0,1,0),fw)), ob=cross(fw,re);
  vec2 pr = rot(-cos(sw)*.07)*p;
  vec3 rd = normalize(fw*1.3+re*pr.x+ob*pr.y);
  vec3 nebel = pKalt*.22 + pWarm*.14;
  vec2 cell = floor(ro.xz/Z_), st = sign(rd.xz);
  vec2 inv = 1./max(abs(rd.xz),vec2(1e-5));
  vec2 nx = (cell + max(st,0.) - ro.xz/Z_)*Z_*inv*st;
  float t=1e4; vec3 n=vec3(0), lok=vec3(0); vec2 hid=vec2(0); int typ=0;
  float tg = rd.y<0. ? -ro.y/rd.y : 1e4;
  for(int i=0;i<40;i++){
    float H = turm(cell);
    vec2 mi=(cell+.5)*Z_, w=wb(cell);
    kiste(ro,rd, vec3(mi.x,H*.5,mi.y), vec3(2.9,H*.5,2.9), 0, t,n,typ,lok);
    for(int k=0;k<2;k++){ float sg=float(k)*2.-1.;                                   // parapet
      kiste(ro,rd, vec3(mi.x+sg*2.76,H+.28,mi.y), vec3(.14,.28,2.9), 1, t,n,typ,lok);
      kiste(ro,rd, vec3(mi.x,H+.28,mi.y+sg*2.76), vec3(2.62,.28,.14), 1, t,n,typ,lok); }
    vec2 a=h22(w+17.), b=h22(w+29.);
    kiste(ro,rd, vec3(mi.x-1.3+a.x*.5, H+.45, mi.y-1.5+a.y*.6), vec3(.75,.45,.55), 2, t,n,typ,lok);        // ventilation units
    kiste(ro,rd, vec3(mi.x+1.4-b.x*.5, H+.3, mi.y-.9+b.y*1.2), vec3(.45,.3,.75), 2, t,n,typ,lok);
    if(a.x>.45) kiste(ro,rd, vec3(mi.x-.2, H+.14, mi.y-.1+b.y), vec3(1.5,.14,.16), 4, t,n,typ,lok);          // duct
    if(b.x>.5){ vec3 f=vec3(mi.x+(a.y>.5?1.:-1.)*.9, H+.9, mi.y+1.35);                                        // water tank
      for(int k=0;k<4;k++) kiste(ro,rd, f+vec3((k<2?-1.:1.)*.62,-.45,(mod(float(k),2.)*2.-1.)*.62), vec3(.07,.45,.07), 4, t,n,typ,lok);
      walze(ro,rd, f, .95, 1.7, t,n,typ,lok);
      walze(ro,rd, f+vec3(0,1.7,0), .55, .3, t,n,typ,lok); }
    else if(a.y>.6) kiste(ro,rd, vec3(mi.x+.7, H+.75, mi.y+1.4), vec3(1.1,.75,.9), 5, t,n,typ,lok);            // stairwell
    if(t<1e4){ hid=cell; break; }
    if(nx.x<nx.y){ cell.x+=st.x; nx.x+=Z_*inv.x; } else { cell.y+=st.y; nx.y+=Z_*inv.y; }
    if(min(nx.x,nx.y)>tg+Z_) break;
  }
  vec3 c = himmel(rd);
  float tGes = min(t,tg);
  float fuss = tGes*2.2/(uRes.y*1.3);                 // pixel width at the hit point
  if(t<tg){
    vec3 h = ro+rd*t; float H=turm(hid), r=h21(wb(hid)+4.);
    if(typ>0){                                          // rooftop structures
      vec3 dx, dy; txGrad(rd, t, n, dx, dy);
      vec3 ha = h+vec3(wb(hid).x*.7,0,wb(hid).y*1.3);
      if(typ==1||typ==5){
        Mat m;
        if(typ==5) m = txMat(BRICK, ha, n, dx, dy, 2.6); else m = txMat(BETON, ha, n, dx, dy, 2.4);
        c = dachlicht(rd, m, txTon(m, typ==5 ? mix(pWarm*.17,pKalt*.34,r) : mix(pKalt,pHell,.3)*.42, .4), .1, pWarm*.06);
        if(typ==1) c += mix(pWarm,pKalt,step(.6,r))*smoothstep(.04,.0,abs(lok.y-.2))*step(.55,r+.15)*(.5+1.1*uKick*step(.5,r));
        else { vec2 q=vec2(abs(n.x)>.5?lok.z:lok.x, lok.y);                                      // door with a lamp
          if(n.z<-.5){ float tuer=step(abs(q.x),.36)*step(q.y,.35); c=mix(c, c*.35+pWarm*.05, tuer);
            c += pWarm*1.1*smoothstep(.14+fuss,0.,length(q-vec2(0,.52))) + pWarm*.20*exp(-length(q-vec2(0,.4))*3.)*(1.-tuer*.5); } }
      } else if(typ==3){
        Mat m = txMat(ROST, ha, n, dx, dy, 1.6);
        float wk = atan(n.z,n.x)*3.3, fern = smoothstep(.2,.6,fuss*3.5);
        vec3 alb = txTon(m, mix(pWarm,pKalt,.45+.3*r)*.34, .7);
        if(n.y<.5){ alb *= mix(1.-.45*smoothstep(.12,.0,abs(fract(wk)-.5)), .9, fern);
          alb *= 1.-.55*smoothstep(.07+fuss,.0,min(abs(lok.y-.35),abs(lok.y-1.35))); }
        c = dachlicht(rd, m, alb, .15, pWarm*.07);
        c += pKalt*.10*pow(1.-clamp(dot(-rd,n),0.,1.),3.);
      } else {
        Mat m = txMat(STAHL, ha, n, dx, dy, 1.0);
        vec3 alb = txTon(m, mix(pKalt,pHell,.2)*.36, .25);
        float fern = smoothstep(.02,.09,fuss);
        if(typ==2 && n.y<.5) alb *= mix(.45+.75*smoothstep(.15,.35,abs(fract(lok.y*5.5)-.5)), .85, fern);
        if(typ==2 && n.y>.5){ float l=length(vec2(lok.x,lok.z)); alb *= 1.-.7*smoothstep(.4+fuss,.4-fuss,l)*mix(.6+.4*step(.5,fract(l*11.)),.8,fern); }
        if(typ==4) alb *= .7;
        c = dachlicht(rd, m, alb, .12, pWarm*.06);
      }
    } else if(n.y>.5){                                        // roof
      vec2 q = h.xz - (hid+.5)*Z_;
      vec3 dx, dy; txGrad(rd, t, n, dx, dy);
      Mat m = txMat(BETON, h+vec3(wb(hid).x*.7,0,wb(hid).y*1.3), n, dx, dy, 3.0);
      float nass = smoothstep(.45,.65,vn(h.xz*.45+hid.x*3.)+(1.-m.det)*.18);
      c = dachlicht(rd, m, txTon(m, mix(pKalt,pHell,.2)*.36, .35), nass, pWarm*.05);
      c *= 1.-.55*smoothstep(1.7,2.6,max(abs(q.x),abs(q.y)))*vn(h.xz*3.);   // dirt at the parapet
      vec2 fu = abs(fract(q/1.45)-.5);                                      // sheets and joints
      c *= 1.-.35*smoothstep(.04+fuss,.0,.5-max(fu.x,fu.y));
      c += pWarm*smoothstep(.22,0.,length(q-vec2(2.1,-2.1)))*.9*step(.55,fract(uBeat*.5+r));
    } else {
      float u = abs(n.x)>.5 ? h.z-hid.y*Z_ : h.x;
      vec2 k = vec2(u/1.15, h.y/1.35); vec2 f=fract(k), id=floor(k);
      float w = fuss/1.15;
      float fen = smoothstep(.18-w,.18+w,f.x)*smoothstep(.80+w,.80-w,f.x)*smoothstep(.22-w,.22+w,f.y)*smoothstep(.80+w,.80-w,f.y);
      float an = step(.76-.16*uEnergie-.06*uEin, h21(id+wb(hid)*13.+n.xz*7.));
      vec3 lf = h21(id*1.7+wb(hid))<.65 ? pWarm : pKalt;
      float fern = smoothstep(.25,.8,w);
      vec3 dx, dy; txGrad(rd, t, n, dx, dy);
      Mat m;
      if(r<.5) m = txMat(BRICK, h+wb(hid).xyy*.63, n, dx, dy, 3.4);
      else m = txMat(BETON, h+wb(hid).xyy*1.7, n, dx, dy, 4.8);
      vec3 ton = r<.5 ? mix(pWarm*.36,pKalt*.52,h21(wb(hid))) : mix(pKalt*.52,pHell*.24,h21(wb(hid)));
      vec3 alb = txTon(m, ton, .5)*(1.-.35*smoothstep(.45,.85,vn(vec2(u*3.,h.y*.3))));
      c = dachlicht(rd, m, alb, smoothstep(.55,.8,vn(vec2(u*1.3,h.y*.25))), pWarm*.55*exp(-h.y*.22));
      c *= abs(n.x)>.5?1.45:1.1;
      // floor band and window reveal
      c *= 1.-.3*(1.-smoothstep(.04,.09+w,f.y));
      c *= 1.-.45*(smoothstep(.10-w,.10+w,f.x)*smoothstep(.88+w,.88-w,f.x)*smoothstep(.14-w,.14+w,f.y)*smoothstep(.88+w,.88-w,f.y)-fen)*(1.-fern);
      c *= 1.-.28*(1.-smoothstep(.05,.11+w,abs(f.x-.02)))*(1.-fern);                    // pilaster
      float zh = h21(id*3.1+wb(hid)*5.+n.xz*2.);
      vec3 drin = zimmer(clamp((f-vec2(.18,.22))/vec2(.62,.58),0.,1.), zh, lf)*(.45+.55*fract(zh*13.));
      vec2 wf = clamp((f-vec2(.18,.22))/vec2(.62,.58),0.,1.);
      float fr = pow(1.-abs(dot(rd,n)),3.);
      vec3 glas = c*.12 + drin*.06 + himmel(reflect(rd,n))*(.035+.22*fr)*(.4+1.2*fract(zh*5.));   // dark glass
      float rollo = step(fract(zh*17.),.4)*step(1.-fract(zh*29.)*.8, wf.y);                   // half drawn blinds
      glas = mix(glas, c*(.55+.35*step(.45,fract(wf.y*9.))), rollo*(1.-fern));
      glas *= 1.-.6*(1.-smoothstep(.015,.04+w,abs(wf.x-.5)))*(1.-fern);                       // middle bar
      vec3 nah = mix(c, an>.5 ? drin*.8 : glas, fen);
      c = mix(nah, c + lf*.10*an + mix(pWarm,pKalt,.35)*.02, fern);
      c += mix(pKalt,pWarm,step(.5,h11(r*9.)))*step(.7,r)*smoothstep(.14+fuss,0.,abs(h.y-H+.5))*(.6+1.8*uKick);
      c += pWarm*.22*exp(-h.y*.5);
      // large picture wall on every third tower front
      if(uClipAn>0. && n.z<-.5 && h21(wb(hid)+11.)<.55 && H>7.){
        vec2 q = vec2(h.x-(hid.x+.5)*Z_, h.y-(H-3.4));
        vec2 uv = vec2(q.x/5.6+.5, q.y/3.15+.5);
        if(abs(uv.x-.5)<.5 && abs(uv.y-.5)<.5) c = mix(c, mix(clipf(uv),clipPal(uv),.3)*1.05, uClipAn);
      }
    }
  } else if(tg<1e4){                                    // street canyons far below
    vec3 g = ro+rd*tg;
    vec2 q = abs(mod(g.xz, Z_)-Z_*.5)-Z_*.5;            // distance to the street centre
    float sx = smoothstep(1.2,0.,abs(q.x)), sz = smoothstep(1.2,0.,abs(q.y));
    vec3 dx, dy; txGrad(rd, tg, vec3(0,1,0), dx, dy);
    Mat m = txMat(NASS, g, vec3(0,1,0), dx, dy, 4.0);
    c = (pDunkel*.6 + pWarm*.10*(sx+sz))*(.45+.55*m.det) + pKalt*.035*m.det;
    float vx = smoothstep(.3+fuss,0.,abs(abs(q.x)-.45))*pow(fract(-g.z/12.-uBeat*.5+h11(floor(g.x/Z_+.5))),6.);
    float vz = smoothstep(.3+fuss,0.,abs(abs(q.y)-.45))*pow(fract(g.x/13.+uBeat*.375+h11(mod(floor(g.z/Z_+.5),8.))),6.);
    c += mix(pHell,pWarm,.4)*vx*2.2 + pKalt*vz*2.2;
  }
  if(tGes<1e4) c = mix(c, nebel*(.8+.5*exp(-max(ro.y+rd.y*tGes,0.)*.12)), 1.-exp(-tGes*.0085));
  // searchlights and rain
  for(int i=0;i<2;i++){ float fi=float(i);
    vec2 o=vec2(fi<.5?-1.3:1.4, -.2);
    float a = atan(p.x-o.x, p.y-o.y) - sin(uBeat*PI/16.+fi*3.)*.6;
    c += mix(pKalt,pHell,.3)*exp(-abs(a)*16.)*.16*smoothstep(.0,.8,p.y+.2)*(.6+uKick); }
  vec2 q=p; q.x+=q.y*.12; q*=vec2(46.,4.); q.y+=uT*11.; vec2 id=floor(q), f=fract(q);
  c += mix(pHell,pWarm,.4)*step(.9-.1*uEnergie,h21(id))*smoothstep(.09,0.,abs(f.x-.5))*f.y*(1.-f.y)*.32*(1.+uHigh);
  return c;
}

// ---------- V5: elevated train from inside ----------
vec3 draussen(vec3 ro, vec3 rd, float s){
  vec3 c = himmel(vec3(rd.z, rd.y+.04, abs(rd.x)+.01));
  float sp = fahrt(5.5);
  for(int i=2;i>=0;i--){
    float fi=float(i), D = i==0?7.:(i==1?17.:40.);
    float t = (s*D - ro.x)/rd.x; if(t<0.) continue;
    vec3 h = ro+rd*t;
    float z = h.z + sp*(i==2?.5:1.) + s*37.*fi;
    float br = 3.5+fi*3.;
    float id = floor(z/br);
    float hoch = -3.5 + h11(id+fi*31.+s)*(4.5+fi*5.);
    float fz = fract(z/br);
    if(h.y<hoch && fz>.06){
      vec2 k = vec2(z/.7, h.y/.8), f=fract(k);
      float w = t*.0012;
      float fen = smoothstep(.2-w,.2+w,f.x)*smoothstep(.8+w,.8-w,f.x)*step(.25,f.y)*step(f.y,.75);
      float an = step(.72-.14*uEnergie, h21(floor(k)+fi*7.));
      c = mix(pDunkel*.9, nebelf(), fi*.28);
      c += (h21(floor(k)+9.)<.65?pWarm:pKalt)*fen*an*(.7-.18*fi)*smoothstep(.5,.15,w);
    }
    if(i==0){                                           // lanterns and masts pass by
      float lz = fract(z/9.)-.5;
      float l = length(vec2(lz*9./4., h.y-1.7));        // smeared in the direction of travel
      c += mix(pWarm,pHell,.3)*(exp(-l*l*14.)*1.4 + .05/(.15+l*l));
      c = mix(c, pDunkel*.3, smoothstep(.22,.12,abs(fract(z/23.)-.5)*23.));
    }
  }
  return c;
}
// ceiling tubes at x = +-.8
vec3 bahnlicht(vec3 p, vec3 rd, Mat m, vec3 alb, vec3 lampe){
  vec3 dif=vec3(0), spec=vec3(0); vec3 r=reflect(rd,m.n);
  for(int i=0;i<2;i++){
    vec3 d = vec3((i==0?-.8:.8)-p.x, 2.62-p.y, .25); float q=dot(d.xy,d.xy); d=normalize(d);
    dif += lampe*max(dot(m.n,d),0.)/(1.+q*.45);
    spec += lampe*pow(max(dot(r.xy/max(length(r.xy),.01), d.xy/max(length(d.xy),.01)),0.),mix(80.,10.,m.rau))*(1.-m.rau)*(1.-abs(r.z))/(1.+q*.3);
  }
  return alb*(dif*1.1+pKalt*.7+pWarm*.2)*m.ao + spec*.28*(.4+.6*m.det);
}
vec3 bahn(vec2 p){
  float ms = wahl(3.)<.5?-1.:1.;
  float wank = sin(uBeat*PI*.25)*.02 + sin(uBeat*PI*.5)*.006;
  vec3 ro = vec3(ms*.45+sin(uBeat*PI*.125)*.12, 1.55+abs(sin(uBeat*PI))*.012-uKick*.018, 0.);
  vec3 fw = normalize(vec3(-ms*.12+sin(uBeat*PI/32.)*.08, -.03, 1.));
  vec3 re = normalize(cross(vec3(0,1,0),fw)), ob=cross(fw,re);
  vec2 pr = rot(wank)*p;
  vec3 rd = normalize(fw*(1.15+.2*uEin)+re*pr.x+ob*pr.y);
  const float W=1.65, H=2.65, L=9.5;
  float tx = ((rd.x>0.?W:-W)-ro.x)/rd.x;
  float ty = ((rd.y>0.?H:0.)-ro.y)/rd.y;
  float te = L/rd.z;
  float t = min(tx,min(ty,te));
  vec3 h = ro+rd*t;
  float fp = t*2./(uRes.y*1.2);
  float sz = mod(fahrt(.7),4.);                          // waves of ceiling light
  vec3 lampe = mix(pWarm,pHell,.45);
  vec3 c;
  if(t==tx){
    float s = sign(rd.x);
    float fz = mod(h.z+.4, 2.4);
    float fenster = smoothstep(.14-fp,.14+fp,fz)*smoothstep(2.26+fp,2.26-fp,fz)*smoothstep(.95-fp,.95+fp,h.y)*smoothstep(2.05+fp,2.05-fp,h.y);
    vec3 Nw=vec3(-s,0,0), dx, dy; txGrad(rd, t, Nw, dx, dy);
    Mat m = txMat(STAHL, h, Nw, dx, dy, 1.2);
    Mat mr = txMat(ROST, h, Nw, dx, dy, 1.3);
    float rost = smoothstep(.55,.1,h.y-.5*vn(h.zy*3.));
    c = bahnlicht(h, rd, m, txTon(m, pKalt*.28+pDunkel*.6, .15), lampe);
    c = mix(c, bahnlicht(h, rd, mr, txTon(mr, mix(pKalt,pWarm,.4)*.22, .8), lampe), rost);
    c *= .7+.3*smoothstep(0.,1.,h.y);
    c *= 1.-.5*smoothstep(.47,.495,abs(fract((h.z+.4)/1.2)-.5));   // sheet joints
    c += lampe*.07*smoothstep(.5,2.6,h.y);
    c += pWarm*.3*smoothstep(.02+fp,0.,abs(h.y-.9));
    if(fenster>0.){
      vec3 aus = draussen(ro, rd, s)*1.1;
      vec2 uv = vec2(h.z/7., (h.y-.95)/1.1);
      aus += lampe*.035 + pKalt*.04*smoothstep(.3,0.,abs(fract(h.z*.3+h.y)-.5));   // glass
      if(uClipAn>0.) aus += clipPal(fract(uv))*.10*uClipAn;
      c = mix(c, aus, fenster);
    }
    float zi = floor((h.z+.4)/2.4);
    if(uClipAn>0. && h.y>2.12 && h.y<2.52 && fz>.3 && fz<2.1){
      c = mix(c, clipPal(vec2((fz-.3)/1.8, (h.y-2.12)/.4*.4+.3))*.9, uClipAn);
    }
  } else if(t==ty && rd.y>0.){
    vec3 dx, dy; txGrad(rd, t, vec3(0,-1,0), dx, dy);
    Mat m = txMat(STAHL, h, vec3(0,-1,0), dx, dy, 1.6);
    c = bahnlicht(h, rd, m, txTon(m, pKalt*.2+pDunkel*.5, .15), lampe);
    float roehre = smoothstep(.07+fp,.05,abs(abs(h.x)-.8))*step(.12,fract((h.z+sz)/4.));
    float welle = exp(-fract(h.z/16.-uBeat*.25)*6.);
    c += lampe*roehre*(.75+.9*welle*(.3+uEnergie)+.3*uKick);
    c += lampe*.12*exp(-abs(abs(h.x)-.8)*4.);
  } else if(t==ty){
    vec3 dx, dy; txGrad(rd, t, vec3(0,1,0), dx, dy);
    Mat m = txMat(BLECH, h, vec3(0,1,0), dx, dy, .8);
    float nass = smoothstep(.45,.7,vn(h.xz*vec2(2.1,.9)));
    c = bahnlicht(h, rd, m, txTon(m, pKalt*.22+pDunkel*.4, .2), lampe)*(1.-.25*nass);
    float glanz = exp(-abs(abs(h.x)-.8)*5.);
    float welle = exp(-fract(h.z/16.-uBeat*.25)*6.);
    c += lampe*glanz*(.16+.22*welle)*(.7+.6*vn(vec2(h.x*3.,h.z*.7)));
    c += pKalt*.14*smoothstep(.5,1.6,abs(h.x))*(.5+uBass);
    c += pWarm*.35*smoothstep(.02+fp,0.,abs(abs(h.x)-.45));
  } else {                                              // end wall with door and large picture
    vec3 Ns=vec3(0,0,-1), dx, dy; txGrad(rd, t, Ns, dx, dy);
    Mat m = txMat(STAHL, h, Ns, dx, dy, 1.2);
    c = bahnlicht(h, rd, m, txTon(m, pKalt*.24+pDunkel*.5, .15), lampe);
    vec2 q = h.xy - vec2(0.,1.5);
    float rahmen = sdBox(q, vec2(1.38,.80));
    if(uClipAn>0. && rahmen<0.){ vec2 uv = vec2(q.x/2.76+.5, q.y/1.6+.5);
      c = mix(c, mix(clipf(uv),clipPal(uv),.25)*.95, min(1.,uClipAn*1.15)); }
    else if(rahmen<0.) c = draussen(ro, normalize(vec3(.6,rd.y,rd.x+.3)), 1.)*.8;
    c += pWarm*(.35+.8*uKick)*smoothstep(.025+fp,0.,abs(rahmen));
  }
  c = mix(c, pKalt*.10+pWarm*.05, 1.-exp(-t*.035));
  // benches
  for(int i=0;i<2;i++){
    float s = i==0?-1.:1.;
    for(int k=0;k<4;k++){
      float z0 = 1.9+float(k)*2.4; if(z0>L-1.) break;
      vec3 mn = vec3(s>0.?.82:-W, 0., z0), mx = vec3(s>0.?W:-.82, 1.02, z0+.4);
      vec3 a=(mn-ro)/rd, b=(mx-ro)/rd; vec3 lo=min(a,b), hi=max(a,b);
      float tn=max(max(lo.x,lo.y),lo.z), tf=min(min(hi.x,hi.y),hi.z);
      if(tn<tf && tn>0. && tn<t){ t=tn; vec3 m=ro+rd*tn;
        vec3 nb = tn==lo.x ? vec3(-sign(rd.x),0,0) : tn==lo.y ? vec3(0,-sign(rd.y),0) : vec3(0,0,-sign(rd.z));
        vec3 dx, dy; txGrad(rd, tn, nb, dx, dy);
        Mat mt = txMat(BLECH, m, nb, dx, dy, .6);
        c = bahnlicht(m, rd, mt, txTon(mt, pKalt*.16+pDunkel*.5, .2), lampe)*(.55+.45*smoothstep(0.,1.,m.y));
        c += lampe*.5*smoothstep(.05,0.,abs(m.y-1.0)) + pWarm*.10*smoothstep(.06,0.,abs(abs(m.x)-.86)); }
    }
    // hand poles
    for(int k=0;k<4;k++){
      vec2 sp = vec2(s*.78, 2.6+float(k)*2.4); if(sp.y>L) break;
      vec2 d = rd.xz; float u = dot(sp-ro.xz, d)/dot(d,d);
      if(u<0.||u>t) continue;
      float abst = length(ro.xz+d*u-sp);
      float m = smoothstep(.028+u*.0016,.022,abst);
      c = mix(c, pDunkel + lampe*(.15+.8*smoothstep(.03,.0,abs(abst-.008))), m);
    }
  }
  figX = -ms*.12; figZ = 9.4 - 2.2*uEin;
  figur(ro, rd, t, c, t);
  return c;
}

void main(){
  farben(); V = variante(6.);
  float asp = uRes.x/uRes.y;
  vec2 p = (vUv*2.-1.)*vec2(asp,1.);
  uPix = 2./(uRes.y*1.3);
  if(V>=4){
    vec3 n = V==4 ? dach(p) : bahn(p);
    n *= (1.3+.5*uEnergie);
    n = film(n);
    vec3 v = texture(uVor, vUv).rgb;
    oFarbe = vec4(mix(n, max(n, v*.80), V==4?.45:.3), 1.);
    return;
  }
  float spiegel = wahl(3.)<.5 ? -1. : 1.;
  W_ = V==0?5.6 : V==1?4.6 : V==2?6.5 : 9.5;
  H_ = 3.9;
  camZ = 104. + 52.*uLoop;
  vec3 ro, ziel; float brenn;
  float bob = abs(sin(uBeat*PI))*.045 - uKick*.035;
  figX = 0.;
  if(V==0){ ro=vec3(spiegel*.7, 1.55+bob, camZ); ziel=vec3(spiegel*.3, 2.2+uEin*.7, camZ+10.); brenn=1.35;
            figZ=camZ+mix(13.,9.,smoothstep(0.,1.,uEin)); figX=-spiegel*.25; }
  else if(V==1){ ro=vec3(-spiegel*1.6, 1.5+bob, camZ); ziel=vec3(spiegel*.5,1.6, camZ+10.); brenn=1.25;
            figZ=camZ+mix(15.,10.,uEin); figX=spiegel*.3; }
  else if(V==2){ ro=vec3(spiegel*1.5, .34+bob*.3, camZ); ziel=vec3(0., 1.15, camZ+7.); brenn=1.45;
            figZ=camZ+mix(7.5,10.5,uEin); figX=-spiegel*.5; }
  else { ro=vec3(spiegel*5.2, mix(3.2,6.,uEin)+bob*.5, camZ); ziel=vec3(-spiegel*1.5, 2.6, camZ+17.); brenn=1.5;
            figZ=camZ+14.; figX=spiegel*1.2; }
  vec3 fw=normalize(ziel-ro), re=normalize(cross(vec3(0,1,0),fw)), ob=cross(fw,re);
  float kipp = (V==2? .05*spiegel : 0.) + .012*sin(uBeat*PI);
  vec2 pr = rot(kipp)*p;
  vec3 rd = normalize(fw*brenn + re*pr.x + ob*pr.y);

  float tg = rd.y<0. ? -ro.y/rd.y : 1e4;
  float t; vec3 c = welt(ro, rd, t);
  float tGes = min(t,tg);
  if(tg<t){
    vec3 g = ro+rd*tg; t=tg;
    float pf = smoothstep(.40,.60, fbm(g.xz*vec2(.55,.3)+7.) + (V==2?.08:0.) + .06*uEin);
    // rain rings and step wave
    vec2 n = vec2(0.);
    for(int i=0;i<2;i++){
      vec2 q = g.xz*(1.7+float(i)*.9) + float(i)*3.1;
      vec2 id=floor(q), f=fract(q)-.5;
      float ph = fract(uT*(1.1+h21(id)*.6)+h21(id+5.));
      vec2 m = f-(h22(id)-.5)*.5; float r=length(m);
      n += m/max(r,.01)*sin((r-ph*.45)*48.)*smoothstep(.07,.0,abs(r-ph*.45))*(1.-ph)*(.25+.5*uEnergie);
    }
    vec2 sv = g.xz-vec2(figX, figZ); float rs=length(sv), sp=fract(uBeat);
    n += sv/max(rs,.01)*sin((rs-sp*3.2)*16.)*exp(-abs(rs-sp*3.2)*5.)*(1.-sp)*1.6;
    float rauh = mix(.05,.008,pf);
    vec2 korn = vec2(vn(g.xz*14.)-.5, vn(g.xz*vec2(11.,3.)+4.)-.5);
    vec3 gdx, gdy; txGrad(rd, tg, vec3(0,1,0), gdx, gdy);
    Mat m = txMat(NASS, g, vec3(0,1,0), gdx, gdy, 2.0);
    // water collects in the hollows of the texture
    pf = smoothstep(.40,.60, fbm(g.xz*vec2(.55,.3)+7.) + (V==2?.08:0.) + .03 + (1.-clamp(m.det,0.,1.6))*.14);
    rauh = mix(.05,.008,pf);
    vec2 tn = m.n.xz*(1.-.93*pf);
    vec3 nn = normalize(vec3(n.x*.05 + korn.x*rauh*.3 + tn.x*.32 + sin(g.z*2.1+uT*2.)*.006*uBass, 1.,
                             n.y*.05 + korn.y*rauh*1.2 + tn.y*.32 + sin(g.x*3.+uT*3.)*.012*uBass));
    vec3 rr = reflect(rd,nn); rr.y=max(rr.y,.015); rr=normalize(rr);
    float tr; vec3 sp_ = welt(g+vec3(0,.001,0), rr, tr);
    leinwand(g, rr, tr, sp_);
    figur(g, rr, tr, sp_, tr);
    sp_ += dunst(g, rr, tr);
    float fr = .12+.8*pow(1.-clamp(-rd.y,0.,1.),4.);
    vec3 alb = txTon(m, mix(pKalt,pHell,.18)*.20, .45);
    alb *= 1.-.45*smoothstep(W_-1.6, W_, abs(g.x))*vn(g.xz*2.5);            // dirt at the edge
    vec3 grund = matlicht(g, rd, m, alb, pf)*(1.-.45*pf)*.85;
    float mitte = V==1 ? 0. : smoothstep(.07,.03,abs(g.x))*step(.5,fract(g.z/3.25));
    grund += pWarm*mitte*.10;
    c = grund + sp_*mix(fr*.55*clamp(1.5-1.3*m.rau,.25,1.3), max(fr,.55), pf);
  }
  // strip of light on the kick runs down the street
  if(tg<200. && rd.y<0.){ vec3 g=ro+rd*tg; float w=fract(uBeat*.5); float zl=camZ+30.*(1.-w);
    if(tGes>=tg-.01) c += pWarm*exp(-abs(g.z-zl)*1.4)*uEnergie*(1.-w)*.22*exp(-tg*.03); }
  float tFig = t;
  leinwand(ro, rd, tGes, c);
  figur(ro, rd, tGes, c, tFig);
  tGes = min(tGes, tFig);

  // distance haze
  vec3 nebel = pKalt*.24 + pWarm*(.09+.06*uEnergie);
  float fn = 1.-exp(-tGes*(V==1?.014:.012));
  vec3 ziel_ = V==1 ? nebel : mix(himmel(rd), nebel, exp(-max(rd.y,0.)*7.));
  if(V!=1 && tGes>=199.) fn = 1.;
  c = mix(c, ziel_, fn);
  if(V==1){ // exit of the underpass, grows with uEin
    float r = length((p-vec2(0.,.06))*vec2(.8,1.));
    c += mix(pKalt,pHell,.3)*exp(-r*mix(16.,5.,uEin))*fn*1.1;
  }
  vec3 d = dunst(ro, rd, min(tGes,90.));
  c += d*(1.+.25*uLoud);

  // rain (in front of the lens), drops glow in the lamp light
  if(V!=1){
    float glanz = .10 + lum(d)*1.6;
    for(int i=0;i<3;i++){
      float fi=float(i);
      vec2 q = p*vec2(1.,1.) ; q.x += q.y*(.12+.05*uBass);
      q *= vec2(26.+fi*17., 2.6+fi*1.4);
      q.y += uT*(9.+fi*2.5) + fi*7.;
      vec2 id=floor(q), f=fract(q);
      float r = h21(id+fi*13.);
      float strich = step(1.-(.10+.28*uEnergie+.1*uEin), r)*smoothstep(.09,.0,abs(f.x-.5-(h21(id.yx)-.5)*.5))*f.y*(1.-f.y)*4.;
      c += mix(pHell,pWarm,.35)*strich*glanz*(.55-.12*fi)*(1.+1.4*uHigh*step(.8,h21(id+7.)));
    }
  } else {
    vec2 q = p*vec2(9.,1.2); q.y += uT*1.4; vec2 id=floor(q), f=fract(q);
    c += pHell*step(.9,h21(id))*smoothstep(.06,0.,abs(f.x-.5))*smoothstep(.2,0.,abs(f.y-.5))*.3*(.4+uHigh);
  }
  c *= (1.35+.55*uEnergie);
  c = film(c);
  vec3 alt = texture(uVor, vUv).rgb;
  c = mix(c, max(c, alt*.82), .5);          // light trail, cannot build up
  oFarbe = vec4(c,1.);
}
