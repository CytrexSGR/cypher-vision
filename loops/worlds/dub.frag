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

// DUB: deep sea, echo rings, slow waves.
int V; float ZEIT, ECHO;

vec3 tief, hell_, leucht;
void meer(){
  tief = uPal[0]; vec3 h=uPal[0];
  for(int i=1;i<4;i++){ if(lum(uPal[i])<lum(tief)) tief=uPal[i]; }
  tief = pDunkel;
  leucht = pKalt;
  hell_ = mix(pKalt, pHell, .65);
}
vec3 blau(){ // the darkest "true" blue of the palette
  vec3 b=pKalt*.25; float best=1e3;
  for(int i=0;i<4;i++){ vec3 c=uPal[i]; if(lum(c)>.07 && lum(c)<best && c.b>=c.r){ best=lum(c); b=c; } }
  return b;
}
vec3 wasser(float y){
  vec3 c = mix(blau()*.55+pDunkel*.3, pDunkel*.5, smoothstep(.15,-.9,y));
  return mix(c, leucht*.42 + blau()*.3, smoothstep(-.15,1.25,y));
}
float kaustik(vec2 p, float t){
  vec2 q = p + vec2(fbm(p*.7+t*.11), fbm(p*.7-t*.09+5.))*1.6;
  float a = abs(vn(q*1.3+t*.23)-.5), b=abs(vn(q*2.1-t*.19+9.)-.5);
  return pow(clamp(1.-(a+b)*1.9,0.,1.),5.);
}
// echo rings: a hit every 2 beats, each echo weaker
float echos(float r, float tempo, float schaerfe){
  float s=0.;
  for(int i=0;i<6;i++){
    float a = fract(uBeat/2.) + float(i);       // age in units of two beats
    float R = a*tempo;
    float d = r-R;
    float w = schaerfe*(1.+a*.7);
    s += (exp(-d*d/(w*w)) + .35*exp(-pow((d+w*3.2)/w,2.)))*exp(-a*.55);
  }
  return s;
}
void schnee(inout vec3 c, vec2 p){
  for(int i=0;i<4;i++){
    float fi=float(i);
    vec2 q = p*(5.+fi*4.5);
    q += vec2(sin(ZEIT*.13+fi)*1.5 + sin(q.y*.4+ZEIT*.5)*.3, -ZEIT*(.12+.07*fi) + fi*9.);
    vec2 id=floor(q), f=fract(q)-.5-(h22(id+fi)-.5)*.7;
    float gr = .03+.07*h21(id+3.)*(1.-fi*.18);
    float m = step(.72-.18*uEnergie, h21(id+fi*17.));
    c += hell_*m*smoothstep(gr,gr*.2,length(f))*(.10+.45*uHigh*step(.7,h21(id+8.)))*(i==0?.5:1.);
  }
}
vec3 strahlen(vec2 p, vec2 quelle){
  vec2 d = p-quelle; float a = atan(d.x,-d.y);
  float s = vn(vec2(a*11.+ZEIT*.12, ZEIT*.09))*vn(vec2(a*27.-ZEIT*.17, 2.+ZEIT*.05));
  s += .4*vn(vec2(a*5., ZEIT*.21));
  return hell_*pow(s,1.6)*exp(-length(d)*.75)*(.55+.3*uBass+.25*uKick);
}

// jellyfish: the bell pulses every 2 beats, the arms swing after it
void qualle(inout vec3 c, vec2 p, vec2 o, float gr, float ph, bool mitClip){
  vec2 q = (p-o)/gr;
  if(abs(q.x)>2.2 || q.y>1.4 || q.y<-4.) return;
  float puls = exp(-fract(uBeat/2.+ph)*3.5);
  q.y -= (1.-puls)*.05;
  float bx = 1.-.16*puls, by = .78+.14*puls;
  vec2 e = q/vec2(bx,by);
  float rand = -.12 + .05*sin(q.x*19.+ZEIT*3.) + .10*q.x*q.x;
  float d = max((length(e)-1.)*min(bx,by), rand-q.y);
  float aa = 2./uRes.y/gr;
  float innen = smoothstep(aa,-aa,d);
  float rim = exp(-abs(d)*16.);
  vec3 glas = leucht*(.10+.16*puls);
  glas += hell_*pow(clamp(length(e),0.,1.),5.)*.55;
  float wink = atan(q.x, q.y+.15);
  glas += hell_*.25*pow(abs(sin(wink*11.)),14.)*smoothstep(.2,1.,length(e));
  float organ = length(vec2(abs(q.x)-.2, (q.y-.28)*1.4));
  glas += mix(pHell,leucht,.3)*(.5+.6*uKick)*(exp(-abs(organ-.14)*30.)*.7 + exp(-length(q-vec2(0,.2))*5.)*.35);
  if(mitClip && uClipAn>0.){
    vec2 uv = e*vec2(.45,.55)+vec2(.5,.15);
    uv += vec2(sin(q.y*6.+ZEIT), cos(q.x*6.+ZEIT))*.02;
    glas = mix(glas, glas*.3+clipPal(uv)*1.3, uClipAn*smoothstep(1.,.6,length(e)));
  }
  c = mix(c, c*.45+glas, innen);
  c += leucht*rim*.30*(1.+puls);
  // threads
  if(q.y<.05){
    float u = max(0.,-q.y);
    for(int i=0;i<11;i++){
      float fi=float(i)-5.;
      float len = 1.6+2.*h11(fi+ph*9.+3.);
      if(u>len) continue;
      float x = fi*.17*bx*(1.-.25*smoothstep(0.,1.,u)) + sin(u*3.2 - uBeat*PI*.5 + fi*1.3)*.11*u + sin(u*7.+fi*4.-ZEIT)*.025;
      float w = (i==5||i==3||i==7)? .045*(1.-u/len)*(1.+.7*sin(u*24.+fi)) : .008;
      float l = smoothstep(w+aa,w*.2,abs(q.x-x));
      c += mix(leucht,hell_,.4)*l*(1.-u/len)*.55 + leucht*exp(-abs(q.x-x)*40.)*.05*(1.-u/len);
    }
  }
  c += leucht*exp(-length(q*vec2(1.,1.1))*1.9)*.14*(1.+puls);
}

// reef edge, kelp forest, shoal and bubbles: fills the lower half, the camera moves sideways
void riff(inout vec3 c, vec2 p, float ms){
  float X = ms*fahrt(.045);
  float aa = 2./uRes.y;
  // shoal
  vec2 s = vec2(p.x*ms - mod(fahrt(.09),64.), p.y + .30 + .07*sin(p.x*1.7+uBeat*PI*.125));
  float band = exp(-s.y*s.y*22.);
  if(band>.02) for(int i=0;i<2;i++){ float fi=float(i);
    vec2 g = s*vec2(9.,15.)*(1.+fi*.55) + fi*3.1;
    vec2 id=floor(g), f=fract(g)-.5-(h22(mod(id,vec2(576.*(1.+fi),64.)))-.5)*.4;
    f.y += sin(uBeat*PI + id.x*1.7+id.y)*.07;
    float leib = length(f*vec2(1.,2.6))-.25;
    float flosse = max(abs(f.y)-(-f.x-.18)*.7, abs(f.x+.27)-.09);
    float m = smoothstep(.07,-.02,min(leib,flosse))*step(h21(mod(id,vec2(576.*(1.+fi),64.))+7.), band*(.45+.4*uEnergie));
    c = mix(c, leucht*(.16-.07*fi)+hell_*.30*smoothstep(.04,.12,f.y)*(1.-fi*.6), m*.85);
  }
  for(int i=0;i<3;i++){
    float fi=float(i);
    float x = p.x + mod(X*(.25+fi*.3), 256.) + fi*7.3;
    float kamm = -.56 - fi*.17 + (fbm(vec2(x*1.1,fi*3.+1.))-.45)*(.62-.1*fi) + (vn(vec2(x*7.,fi))-.5)*.06;
    float d = p.y-kamm;
    // kelp
    float zx=x*(4.5-fi), id=floor(zx); float tang=0.;
    for(int k=-1;k<=1;k++){ float j=id+float(k);
      if(h11(mod(j,977.)+fi*5.)<.45) continue;
      float hh = (.20+.55*h11(mod(j,977.)*1.7+fi))*(1.-.12*fi);
      float u = (p.y-kamm+.06)/hh;
      if(u<0.||u>1.) continue;
      float sx = (zx-j-.5 - (h11(j+3.)-.5)*.5)/(4.5-fi) - (sin(u*3.4+uBeat*PI*.25+j)*.07*u)*(1.+uBass);
      float blatt = .007 + .030*pow(abs(sin(u*19.+j*2.)),3.)*(1.-u*.7);
      tang = max(tang, smoothstep(blatt+aa, blatt-aa, abs(sx))*smoothstep(1.,.9,u));
    }
    float m = max(smoothstep(aa,-aa,d), tang);
    vec3 fels = mix(wasser(-.35), pDunkel*.35, .30+.3*fi);
    fels *= .8+.45*vn(vec2(x*16.,p.y*22.));
    fels += leucht*.30*exp(-abs(d)*55.)*(1.-fi*.25)*(.6+.6*uBass);
    // glowing polyps in the rock
    vec2 g = vec2(x, p.y)*(17.+fi*3.); vec2 gi=floor(g), f=fract(g)-.5-(h22(mod(gi,997.))-.5)*.6;
    float an = step(.90-.05*uEnergie, h21(mod(gi,997.)+fi))*step(d,-.03);
    fels += mix(leucht,pHell,.35)*an*(smoothstep(.20,.05,length(f))+.05/(.15+8.*dot(f,f)))*(.3+.7*pow(max(0.,sin(uBeat*PI*.5-x*3.)),3.))*(.6+uHigh*.4);
    c = mix(c, fels, m);
  }
  // bubbles
  for(int i=0;i<2;i++){ float fi=float(i);
    vec2 g = p*(6.+fi*5.) + vec2(sin(p.y*7.+uBeat*PI*.25+fi)*.15, -mod(fahrt(.5+fi*.25),256.));
    vec2 id=floor(g), f=fract(g)-.5-(h22(mod(id,256.)+fi)-.5)*.5;
    float an = step(.88,h21(mod(id,256.)+fi*9.))*smoothstep(.45,-.1,p.y);
    float rr=.07+.10*h21(mod(id,256.)+2.);
    float l=length(f);
    c += hell_*an*(smoothstep(.04,0.,abs(l-rr))*.35 + smoothstep(.05,0.,length(f-vec2(-.04,.04)))*.3);
  }
}

void main(){
  farben(); meer(); V = variante();
  float asp=uRes.x/uRes.y;
  vec2 p=(vUv*2.-1.)*vec2(asp,1.);
  ZEIT = uBeat*.353;            // tied to the beat, unhurried
  p.y += sin(ZEIT*.4)*.02 - .012*uKick;
  p.x += sin(p.y*2.6+ZEIT*.9)*.008*(1.+2.*uBass);
  p.y += sin(p.x*3.1+ZEIT*.7)*.008*(1.+2.*uBass);
  float ms = wahl(3.)<.5?-1.:1.;
  vec3 c = wasser(p.y);

  if(V==0){                                   // looking up to the surface
    float hor = -.55+.25*uEin;
    float h = p.y-hor;
    if(h>0.02){
      float z = 1.3/h;
      vec2 w = vec2(p.x*z, z) + vec2(ZEIT*.15*ms, mod(fahrt(.07),512.));
      vec2 o = vec2(.5*ms, 2.4);
      float r = length(vec2(p.x*z,z)-o);
      float e = echos(r, 1.25, .07);
      w += normalize(vec2(p.x*z,z)-o+1e-4)*e*.12;
      float k = kaustik(w*.9, ZEIT);
      float fern = exp(-z*.13);
      float fenster = exp(-length(vec2(p.x*z,z)-o)*.33);      // Snell's window
      vec3 decke = leucht*.10 + hell_*k*(.20+.9*fenster) + leucht*fenster*.55;
      decke += hell_*e*(.45+.4*uKick);
      if(uClipAn>0.){ vec2 uv = (w-vec2(0.,3.))*vec2(.22,.3)+.5;
        uv += vec2(vn(w*2.+ZEIT), vn(w*2.-ZEIT))*.05;
        decke = mix(decke, decke*.3+clipPal(uv)*1.25, uClipAn*smoothstep(1.,.2,max(abs(uv.x-.5),abs(uv.y-.5))*1.8)); }
      c = mix(c, decke, fern*smoothstep(0.,.12,h));
    }
    c += strahlen(p, vec2(.45*ms, 1.5));
    riff(c, p, ms);
  } else if(V==1){                            // sea floor, rings run across the sand
    float hor = .16-.10*uEin;
    float h = hor-p.y;
    c += strahlen(p, vec2(-.6*ms,1.7));
    if(h>0.){
      float z = .9/(h+.015);
      vec2 g = vec2(p.x*z, z + mod(fahrt(.13),512.));
      vec2 o = vec2(.35*ms, 2.1);
      float r = length(vec2(p.x*z,z)-o);
      float duene = fbm(g*.7);
      float e = echos(r, .85, .05);
      float rippel = sin(g.y*11.+fbm(g*1.6)*7. - e*4.);
      vec3 sand = blau()*.16+pDunkel*.5;
      sand += leucht*.10*smoothstep(.2,1.,rippel)*duene;
      sand += hell_*kaustik(g*1.1, ZEIT)*(.55+.3*uBass);
      sand += blau()*.25*duene*smoothstep(-.2,1.,rippel);
      sand += mix(leucht,hell_,.35)*e*(1.0+.7*uKick);
      if(uClipAn>0.){ vec2 uv = (vec2(p.x*z,z)-vec2(0.,2.2))*vec2(.3,.42)+.5;
        sand = mix(sand, sand*.5+clipPal(uv)*.9, uClipAn*smoothstep(.55,.35,max(abs(uv.x-.5),abs(uv.y-.5)))); }
      c = mix(wasser(hor)*1.05, sand, exp(-z*.14));
    }
    // rocks and kelp at three depths
    for(int i=0;i<3;i++){
      float fi=float(i);
      float x = p.x*(1.5-fi*.3)+fi*4.3+wahl(6.)*9.;
      float seiten = smoothstep(.35+fi*.25, 1.6+fi*.15, abs(p.x+.15*sin(fi*3.)));
      float kamm = -1.12 + fi*.02 + fbm(vec2(x*1.4,fi))*(.34-fi*.03) + seiten*(.95-.18*fi)*(.6+.8*vn(vec2(x*.8,3.)));
      float tang = 0.;
      float zx = x*7.; float id=floor(zx);
      if(h11(id+fi*9.)>.6){
        float hh = .12+.42*h11(id+fi);
        float u = (p.y-kamm)/hh;
        float sx = (fract(zx)-.5)/7. + sin(u*3.+ZEIT*.8+id)*.04*u*(1.+uBass);
        if(u>0.&&u<1.) tang = smoothstep(.012*(1.-u)+.003, .0, abs(sx));
      }
      float m = max(smoothstep(.006,-.006,p.y-kamm), tang);
      vec3 fels = mix(wasser(hor), pDunkel*.4, .45+.27*fi);
      c = mix(c, fels, m);
      c += leucht*.25*smoothstep(.012,0.,abs(p.y-kamm))*(1.-fi*.3);
    }
    qualle(c, p, vec2(.62*ms+sin(ZEIT*.2)*.1, .42+sin(ZEIT*.27)*.07), .17, .3, false);
  } else if(V==2){                            // the big jellyfish
    c += strahlen(p, vec2(-.3*ms,1.6))*.8;
    vec2 o = vec2(mix(.62,.1,uEin)*ms, .24+sin(ZEIT*.33)*.06);
    float r = length((p-o)*vec2(1.,1.15));
    c += leucht*echos(r, .46, .011)*(.30+.3*uKick);
    for(int i=0;i<3;i++){ float fi=float(i);
      qualle(c, p, vec2((h11(fi+wahl(2.)*9.)-.5)*3.2 + sin(ZEIT*.1+fi*2.)*.2, mod(h11(fi*7.)*2.6+mod(fahrt(.018),60.)*(1.+.35*fi),3.)-1.2), .07+.035*fi, fi*.37, false); }
    qualle(c, p, o, .46+.06*uEin, 0., true);
  } else {                                    // the trench: walls in strata, points of light
    vec2 m = vec2(.18*ms, -.02);
    c += leucht*exp(-length((p-m)*vec2(2.2,1.)) *1.7)*.35;
    c += strahlen(p, vec2(.18*ms,1.5));
    float r = length((p-m)*vec2(1.,.62));
    c += mix(leucht,hell_,.3)*echos(r, .34, .008)*(.40+.4*uKick);
    for(int i=0;i<6;i++){
      float fi=float(i);
      float T = fahrt(.055);
      float nah = fract((fi - T)/6.);          // 1 far -> 0 near, passes by
      float z = .15+nah*nah*.0+nah;
      float s = z*1.35;
      vec2 q = (p-m)*s;
      float lauf = floor((fi-T)/6.);
      float seed = fi*3.7+lauf*11.;
      float rand = .46 + (fbm(vec2(q.y*2.2+seed, q.x<0.?1.:7.))-.5)*.9 + .10*sin(q.y*5.+seed);
      float boden = -.60 + fbm(vec2(q.x*2.+seed,3.))*.35;
      float d = min(rand-abs(q.x), q.y-boden);
      float maske = smoothstep(.008*s,-.008*s,d)*smoothstep(0.,.10,nah)*smoothstep(1.,.85,nah);
      vec3 fels = mix(pDunkel*.35, wasser(p.y)*.9, pow(nah,.8));
      fels *= .8+.4*vn(q*14.+seed);
      vec3 punkte = vec3(0);
      vec2 id=floor(q*13.), f=fract(q*13.)-.5-(h22(id+seed)-.5)*.6;
      float an = step(.88-.08*uEnergie, h21(id+seed));
      float puls = .35+.65*pow(max(0.,sin(uBeat*PI*.5 - q.y*7.+seed)),4.);
      punkte = mix(leucht,pHell,step(.8,h21(id+2.)))*an*(smoothstep(.22,.04,length(f))*1.4+exp(-length(f)*7.)*.35)*puls*(1.-nah*.5);
      vec3 flaeche = fels + punkte;
      flaeche += leucht*.55*exp(d*26./s)*(1.-nah*.5)*(.6+.6*uBass);
      if(uClipAn>0.){ vec2 uv = vec2(fract(q.x*.8), fract(q.y*.9+.5));
        flaeche += clipPal(uv)*uClipAn*.9*step(abs(mod(fi,3.)-1.),.5)*smoothstep(0.,-.2,d); }
      c = mix(c, flaeche, maske);
    }
    qualle(c, p, m+vec2(sin(ZEIT*.21)*.14, .05+sin(ZEIT*.37)*.1), .12+.07*uEin, 0., false);
  }
  schnee(c,p);
  c *= .82+.4*uEnergie;
  c = film(c);
  // echo: the previous frame slightly enlarged underneath, always dies away
  vec3 alt = texture(uVor, (vUv-.5)*.985+.5).rgb;
  c = mix(c, max(c, alt*vec3(.80,.87,.90)), .6);
  oFarbe=vec4(c,1.);
}
