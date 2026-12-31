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

// MORGEN (morning): coast in first light. Nobody there, only footprints lead on.
int V; float MS, HOR, LAUF;
vec3 SONNE; vec3 gold, blau_, nacht;

void toene(){
  gold = pWarm; blau_ = pKalt;
  if(distance(gold,blau_)<.15){ gold=pWarm; blau_=uPal[1]; }
  nacht = blau_*.09 + pDunkel*.6;
}

vec3 himmel(vec3 rd, bool wolken){
  float h = max(rd.y,0.);
  float s = max(dot(rd,SONNE),0.);
  float tag = clamp(uEin*.85+uEnergie*.15,0.,1.);
  vec3 oben = mix(nacht*1.7, blau_*.68, tag);
  vec3 mitte = mix(blau_*.45, blau_*.95, tag);
  vec3 c = mix(mitte, oben, smoothstep(.04,.45,h));
  vec3 glut = mix(gold*vec3(1.05,.78,.62), gold, tag);
  float seit = pow(max(dot(normalize(rd.xz), normalize(SONNE.xz)),0.),3.);
  c = mix(c, glut*(.75+.2*tag), exp(-h*mix(14.,9.,tag))*(.45+.55*seit));
  c += gold*pow(s,12.)*.35 + pHell*pow(s,180.)*.55;
  if(wolken && rd.y>.0){
    vec2 w = rd.xz/(rd.y+.09);
    w = w*vec2(.45,1.1) + vec2(uBeat*.014+wahl(4.)*20., 0.);
    float d = fbm(w + fbm(w*2.1 + vec2(uBeat*.006,0.))*.6);
    float m = smoothstep(.48,.78,d)*smoothstep(.0,.09,rd.y)*smoothstep(.9,.25,rd.y);
    float unten = smoothstep(.0,.2, d - fbm(w+vec2(0.,.18)+fbm(w*2.1)*.6)+.07);
    vec3 wf = mix(nacht*1.6+mitte*.25, glut*1.05, clamp(unten*(.3+.7*seit)+pow(s,6.)*.5,0.,1.));
    c = mix(c, wf, m*.92);
  }
  // wandering fans of light around the sun
  vec2 dv = rd.xy/max(rd.z,.2) - SONNE.xy/SONNE.z;
  float wi = atan(dv.y,dv.x);
  float strahl = vn(vec2(wi*7.+uBeat*.06, 1.))*vn(vec2(wi*17.-uBeat*.09, 5.));
  c += gold*strahl*exp(-length(dv)*2.6)*smoothstep(.0,.05,rd.y)*(.26+.34*uEin+.15*uKick);
  float sc = smoothstep(.99935,.9996,dot(rd,SONNE));
  c += mix(gold,pHell,.6)*sc*1.6*step(0.,rd.y);
  return c;
}

float wellen(vec2 p){
  float t = uBeat*.353;
  float h = sin(p.y*.9 + p.x*.23 + t*1.3)*.09*(1.+.5*uKick);
  h += sin(p.y*1.7 - p.x*.7 + t*1.9)*.045;
  h += (vn(p*1.3+vec2(t*.5,t*.8))-.5)*.14;
  h += (vn(p*4.1-vec2(t*.9,-t*.4))-.5)*.05*(1.+uHigh);
  return h;
}

float ufer(float z){ return -.15 + sin(z*.11)*.7 + (vn(vec2(z*.35,2.))-.5)*.9; }

// one track: s = metres along, q = metres across, front = leading end
vec2 spur(float s, float q, float front){
  float k = floor(s/.7);
  float zc = (k+.5)*.7;
  vec2 d = vec2(q - (mod(k,2.)<.5?-.15:.15), s-zc);
  float sohle = length((d-vec2(0.,.06))/vec2(.085,.125));
  float ferse = length((d+vec2(0.,.13))/vec2(.065,.075));
  float m = min(sohle,ferse);
  float da = smoothstep(.0,.6, front-zc);                 // the newest print grows in softly
  float mulde = smoothstep(1.25,.75,m)*da;
  float wall = smoothstep(.55,0.,abs(m-1.35))*da*clamp(d.y*5.+.3,0.,1.);
  return vec2(mulde, wall);
}

void main(){
  farben(); toene(); V = variante();
  float asp=uRes.x/uRes.y;
  vec2 p=(vUv*2.-1.)*vec2(asp,1.);
  MS = wahl(3.)<.5?-1.:1.;
  LAUF = mod(fahrt(V==0?.29 : V==1?.42 : V==2?.20 : .25), 1024.);
  float sonnenhoehe = mix(.006,.11,uEin);
  SONNE = normalize(vec3(-MS*(V==3?.20:.34), sonnenhoehe, 1.));
  float bob = abs(sin(uBeat*PI*.5))*.018;
  vec3 ro = vec3(MS*.2, 1.7, LAUF); float pitch = .02; float brenn=1.5;
  bool seitlich=false;
  if(V==1){ ro=vec3(MS*2.8, mix(4.5,8.,uEin), LAUF); pitch=-.24; brenn=1.6; }
  else if(V==2){ ro=vec3(MS*2.1, .75, LAUF); pitch=.07; }
  else if(V==3){ ro=vec3(MS*LAUF,1.35,0.); pitch=.05; brenn=1.65; seitlich=true; }   // sideways travel along the water
  ro.y += bob - uKick*.012;
  vec3 fw = normalize(vec3(V==1?-MS*.12:0., pitch, 1.));
  vec3 re = normalize(cross(vec3(0,1,0),fw)), ob = cross(fw,re);
  vec3 rd = normalize(fw*brenn + re*p.x + ob*p.y);

  vec3 c;
  if(rd.y>=0.){
    c = himmel(rd,true);
  } else {
    float t = -ro.y/rd.y;
    vec3 g = ro+rd*t;
    float w_ufer = ufer(g.z);
    // side of the sea: -MS. In a side view the sea is behind
    float ins = seitlich ? (g.z - 8.6 - sin(g.x*.25)*.8 - (vn(vec2(g.x*.5,4.))-.5)*1.2) : -g.x*MS - w_ufer;
    float schwall = sin(uBeat*PI*.25)*.5+.5;            // surf over 8 beats
    float grenze = .05 + 1.05*schwall + (vn(g.xz*1.6+vec2(0.,uBeat*.05))-.5)*.5 + .14*sin(uBeat*PI*.5+(seitlich?g.x:g.z)*.6);
    float fern = exp(-t*.012);
    if(ins > grenze*.6){
      // sea
      float e=.06+t*.004;
      float h0=wellen(g.xz), hx=wellen(g.xz+vec2(e,0)), hz=wellen(g.xz+vec2(0,e));
      vec3 n = normalize(vec3(-(hx-h0)/e*fern, 1.1, -(hz-h0)/e*fern));
      vec3 r = reflect(rd,n); r.y=abs(r.y);
      float fr = .06+.94*pow(1.-max(dot(n,-rd),0.),4.);
      vec3 tiefe = nacht*.6 + blau_*.07;
      c = mix(tiefe, himmel(r,false), fr);
      float gl = pow(max(dot(r,SONNE),0.),220.);
      c += mix(gold,pHell,.4)*gl*(1.6+uHigh);
      c += gold*pow(max(dot(r,SONNE),0.),18.)*.22;
      float schaum = smoothstep(1.6,0.,ins-grenze)*smoothstep(.45,.75,vn(g.xz*vec2(5.,3.)+uBeat*.05)+.25*smoothstep(.5,0.,ins-grenze*.6));
      float kamm = smoothstep(.12,0.,abs(fract(ins*.16+uBeat*.0625)-.5)-.0)*smoothstep(14.,2.,ins)*smoothstep(.4,.7,vn(g.xz*2.3));
      float brecher=0.;
      for(int i=0;i<2;i++){
        float ph = fract(uBeat/8. + float(i)*.5);
        float ort = mix(11., grenze*.6+.2, ph*ph*(2.-ph));
        float zack = (vn(vec2((seitlich?g.x:g.z)*.9, float(i)*7.+floor(uBeat/8.+float(i)*.5)))-.5)*1.1;
        float ab = ins-ort-zack;
        float dicke = .12+.3*ph;
        brecher += exp(-ab*ab/(dicke*dicke*(ab>0.?5.:1.)))*smoothstep(0.,.3,ph)*(.45+.55*smoothstep(.3,.75,vn(g.xz*7.+uBeat*.2)));
      }
      c = mix(c, mix(blau_,pHell,.6)*(.42+.4*uEin), clamp(schaum+kamm*(.5+.5*uKick)+brecher,0.,1.)*.85);
    } else {
      // sand, wet near the water: reflects
      float nass = smoothstep(-6.5,-.6,ins);
      vec3 sand = mix(nacht*.9+gold*.07+blau_*.03, gold*.17+nacht*.5+blau_*.08, uEin)*(.7+.6*vn(g.xz*22.)*fern);
      sand *= 1.+.25*sin(g.x*7.+vn(g.xz*2.)*9.)*(1.-nass)*fern;
      sand += gold*.10*max(vn(g.xz*5.+.2)-vn(g.xz*5.),0.)*(1.-nass)*4.*fern;
      vec3 r = reflect(rd, normalize(vec3((vn(g.xz*3.)-.5)*.03, 1., (vn(g.xz*vec2(2.,9.))-.5)*.05)));
      vec3 sp = himmel(r,true);
      if(uClipAn>0.){ vec2 uv = vec2((g.x-ro.x)/7.+.5, (g.z-ro.z-2.)/11.);
        sp = mix(sp, sp*.45+clipPal(uv)*.8, uClipAn*smoothstep(.5,.3,max(abs(uv.x-.5),abs(uv.y-.5)))); }
      float fr = .12+.85*pow(1.-clamp(-rd.y,0.,1.),4.);
      c = mix(sand, sand*.3+sp*max(fr,.42), smoothstep(.15,.95,nass));
      // thin film of water following the surge
      float film_ = smoothstep(1.3,0.,grenze*.6-ins+.001)*(1.-schwall*.5);
      c = mix(c, c*.55+sp*.5, film_*smoothstep(.35,.7,vn(g.xz*2.5+vec2(uBeat*.12,0.))));
      // footprints: the leading end moves forward with uEin
      vec2 sp_;
      if(seitlich){
        float z0 = 3.9 + .10*(g.x-ro.x)*MS + (vn(vec2(g.x*.3,3.))-.5)*.7;
        sp_ = spur(g.x*MS/1.3, (g.z-z0)/1.3, (LAUF + mix(-2.,3.5,uEin))/1.3);
      } else {
        float x0 = 1.05 - ufer(g.z)*.7 + (vn(vec2(g.z*.3,8.))-.5)*.4;
        sp_ = spur(g.z, g.x*MS-x0, LAUF + mix(5.,22.,uEin));
      }
      sp_ *= smoothstep(30.,14.,t);
      c = mix(c, c*.38 + blau_*.04 + sp*.08*nass, sp_.x);
      c += mix(gold,pHell,.3)*sp_.y*(.09+.1*uEin);
      float saum = exp(-abs(ins-grenze*.6)*11.);
      c = mix(c, mix(blau_,pHell,.65)*(.5+.3*uEin), saum*(.6+.4*vn(g.xz*9.)));
    }
    float licht = vn(g.xz*vec2(.22,.09) + vec2(uBeat*.07, -uBeat*.11)*(seitlich?.6:1.));
    c *= .82 + .42*smoothstep(.25,.75,licht);
    c = mix(c, himmel(normalize(vec3(rd.x,.004,rd.z)),false), 1.-exp(-t*t*.000012));
  }
  // headlands on the horizon
  for(int i=0;i<2;i++){
    float fi=float(i);
    float az = rd.x/rd.z;
    float seite = smoothstep(-.05-.12*fi, .5+.1*fi, az*MS + (i==1?-.1:0.));
    float hoehe = seite*(.035+.07*fbm(vec2(az*4.+fi*9.+wahl(5.)*7., fi)))*(.6+fi*.6);
    float basis = -.004*fi*smoothstep(.0,.35,seite);
    if(rd.y<hoehe && rd.y>basis && seite>.0){
      vec3 berg = mix(himmel(normalize(vec3(rd.x,.01,rd.z)),false), nacht, .45+.3*fi);
      c = berg + gold*.25*smoothstep(.004,0.,hoehe-rd.y);
    }
  }
  // birds
  for(int i=0;i<7;i++){
    float fi=float(i);
    vec2 o = vec2(mod(h11(fi+2.)*1.3 + uBeat*.0035*MS + .2, 4.)-2., .30+h11(fi+9.)*.35 + .02*sin(uT*.7+fi));
    vec2 q = (p-o)/(.018+.016*h11(fi));
    float fl = sin(uBeat*PI*.5+fi*2.)*.45;
    float d = sdSeg(vec2(abs(q.x),q.y), vec2(0), vec2(1.,fl))-.09*(1.-abs(q.x)*.6);
    if(uEin>h11(fi+4.)*.6) c = mix(c, nacht*.5, smoothstep(.12,-.05,d));
  }
  // dune grass in the foreground
  if(V==2 || V==0){
    float g=0.;
    for(int l=0;l<2;l++){
      float fl=float(l);
      float x = p.x*(17.+fl*9.)+fl*5.;
      for(int k=-3;k<=3;k++){
        float id=floor(x)+float(k);
        float u = (p.y+1.02)/(.15+h11(id+fl*7.)*(V==2?.55:.28));
        if(u<0.||u>1.) continue;
        float cx = .5+(h11(id*3.)-.5) + (h11(id+1.)-.5)*2.4*u*u + sin(uBeat*PI*.25+id*.4)*u*u*(.8+1.2*uBass);
        float d = abs(x-floor(x)-float(k)-cx);
        g = max(g, smoothstep(.13*(1.-u)+.04, .02, d)*smoothstep(.1,.75,p.x*MS+(V==2?.2:-.2)));
      }
    }
    c = mix(c, nacht*.3+gold*.06, g);
  }
  c += gold*exp(-length(p-vec2(-MS*.5,0.))*2.)*.07*(1.+uKick+uEin);
  c *= .98+.55*uEin+.1*uEnergie;
  c = film(c);
  if(uClipAn>0.){                                  // memory: soft crossfade in the middle of the phrase
    float w = uClipAn*smoothstep(.38,.5,uEin)*smoothstep(.82,.68,uEin);
    vec2 uv = (vUv-.5)*(.985-.012*uKick-.05*uEin)+.5;
    c = mix(c, mix(clipf(uv), clipPal(uv), .2)*.78, w);
  }
  vec3 alt = texture(uVor, vUv).rgb;
  c = mix(c, max(c, alt*.82), .4);
  oFarbe=vec4(c,1.);
}
