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
uniform sampler2D tx_walnut_c, tx_walnut_n, tx_walnut_o;
uniform sampler2D tx_rust_steel_c, tx_rust_steel_n, tx_rust_steel_o;
uniform sampler2D tx_steel_brushed_c, tx_steel_brushed_n, tx_steel_brushed_o;
uniform sampler2D tx_rock_moss_c, tx_rock_moss_n, tx_rock_moss_o;
uniform sampler2D tx_concrete_wet_c, tx_concrete_wet_n, tx_concrete_wet_o;
uniform sampler2D tx_brick_c, tx_brick_n, tx_brick_o;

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

// MARSCH (march): rain machine in march time. No people: water, a boot, light, a drum skin, rails.
// V0 wet asphalt  V1 boot  V2 underpass  V3 drum skin  V4 track
int V;
float SEK = 60./174.;                        // seconds per beat
vec3 RO, FW, RE, UP; float BR, FOKUS, AA;

void kamera(vec3 ro, vec3 ziel, float brenn){
  RO=ro; FW=normalize(ziel-ro); RE=normalize(cross(vec3(0,1,0),FW)); UP=cross(FW,RE); BR=brenn;
  FOKUS=length(ziel-ro);
  uPix=1./(uRes.y*brenn);
}
vec3 strahl(vec2 p){ return normalize(FW*BR + RE*p.x + UP*p.y); }
vec3 proj(vec3 x){ vec3 d=x-RO; float z=dot(d,FW); return vec3(vec2(dot(d,RE),dot(d,UP))*BR/max(z,.05), z); }

// kick on 0 and 2.5 of the bar
float kickAlter(out float nr, out float bis){
  float t=floor(uBeat/4.)*4., m=uBeat-t;
  if(m<2.5){ nr=t; bis=2.5-m; return m; }
  nr=t+2.5; bis=4.-m; return m-2.5;
}
float snareAlter(){ return mod(uBeat-1.,2.); }
float rate(){ return uEin>.78 ? 4. : 2.; }          // impacts: eighths, sixteenths in the roll

// ---------- surroundings: fog, blurred lamps, the clip only as a reflection
vec3 himmel(vec3 rd){
  float h=clamp(rd.y,0.,1.);
  vec3 c = mix(pKalt*.17 + pDunkel, pDunkel*.6, pow(h,.45));
  c += pWarm*.09*exp(-abs(rd.y-.03)*9.)*(.5+.5*sin(rd.x*3.+1.7));
  c *= .8+.4*vn(rd.xy*vec2(2.5,5.)+vec2(uBeat*.03,0.));
  return c;
}
vec3 lampen(vec3 rd){
  vec3 c=vec3(0);
  for(int i=0;i<11;i++){
    float fi=float(i);
    float az=(h11(fi+3.)-.5)*2.6 + .05*sin(uBeat*.05+fi);
    float el=.03+.22*h11(fi+9.)*h11(fi+9.);
    vec3 l=normalize(vec3(sin(az),el,cos(az)));
    float d=length(rd-l);
    float r=.008+.030*h11(fi+17.);
    float b=smoothstep(r,r*.75,d)*(.55+.45*smoothstep(r*.3,r,d)) + .12*exp(-d*14.);
    vec3 f = i%3==0 ? pWarm : (i%3==1 ? pKalt : mix(pHell,pWarm,.5));
    c += f*b*(.7+.7*h11(fi+23.))*(1.+.25*uKick*step(.5,h11(fi)));
  }
  for(int i=0;i<4;i++){
    float fi=float(i);
    float az=(fi-1.5)*.52+(h11(fi+41.)-.5)*.3;
    vec2 d=vec2(atan(rd.x,rd.z)-az, rd.y-.17-.06*h11(fi+5.));
    float kern=exp(-dot(d*vec2(38.,26.),d*vec2(38.,26.)));
    vec3 f = (i==1||i==2) ? mix(pHell,pWarm,.3) : pKalt;
    c += f*(kern*1.4 + exp(-length(d*vec2(7.,4.))*1.6)*.22)*(.9+.2*uKick*step(1.5,fi));
  }
  return c;
}
vec3 leinwand(vec3 rd){
  if(uClipAn<=0. || rd.z<.2) return vec3(0);
  vec2 q=rd.xy/rd.z;
  vec2 uv=vec2(q.x/1.5+.5, (q.y-.02)/.72);
  vec2 e=(uv-.5)*2.+(vec2(vn(uv*5.),vn(uv*5.+9.))-.5)*.35;
  float m=smoothstep(1.05,.25,length(e*e*vec2(1.,1.)));       // fades out softly, no rectangle edge
  if(m<=0.) return vec3(0);
  return min(clipPal(uv),vec3(.6))*m*min(1.,uClipAn*1.2)*.8;
}
vec3 umgebung(vec3 rd){ return himmel(rd)+lampen(rd); }

// ---------- water: rings as a normal disturbance, crowns as drops in space
vec2 ring(vec2 d, float R, float breite, float amp){
  float r=length(d)+1e-4, x=(r-R)/breite;
  if(abs(x)>3.) return vec2(0);
  float s=(cos(x*4.2)*4.2 - 2.*x*sin(x*4.2))*exp(-x*x);
  return d/r*s*amp;
}
vec2 regenringe(vec2 xz, float dichte){
  vec2 g=vec2(0);
  for(int l=0;l<2;l++){
    float fl=float(l);
    vec2 q=xz*(3.1+fl*1.7)+fl*7.3, id=floor(q), f=fract(q)-.5;
    float ph=fract(uBeat*(.62+.3*h21(id+fl))+h21(id+3.));
    if(h21(id+floor(uBeat*(.62+.3*h21(id+fl))+h21(id+3.)))>dichte) continue;
    f-=(h22(id+11.)-.5)*.3;
    g+=ring(f, ph*.33, .045, .055*(1.-ph)*(1.-ph));
  }
  return g;
}
// place of the n-th eighth impact relative to the reference spot: runs in lanes through the picture
vec2 einschlagOrt(float n, float r){
  float u=mod(n,8.*r*.5)/(8.*r*.5);
  float bahn=mod(floor(n/(8.*r*.5)),2.)*2.-1.;
  return vec2(bahn*mix(-1.25,1.25,u) + (h11(n)-.5)*.18, 1.15*u - .15 + (h11(n+7.)-.5)*.3);
}

void krone(inout vec3 c, vec2 p, vec3 ort, float alter, float kraft, float id, float tSzene, float radius){
  float s=alter*SEK;
  if(s<0. || s>.55) return;
  vec3 m=proj(ort+vec3(0,.08*kraft,0));
  if(m.z<.15 || length(p-m.xy) > (radius+.65*kraft)*BR/m.z || m.z>tSzene+radius+.4) return;
  float aus=smoothstep(.55,.30,s);
  vec3 summe=vec3(0);
  for(int i=0;i<46;i++){
    float fi=float(i);
    vec2 h=h22(vec2(id*7.+fi, fi*3.1));
    float a=(fi+h.x*1.6)/46.*TAU;
    float vr=(.25+.55*h.y)*kraft, vy=(.55+1.25*h11(id+fi*5.3))*sqrt(kraft);
    if(i<6){ vr*=.12; vy*=1.35; }                        // column in the middle
    vec3 ri=vec3(cos(a),0,sin(a));
    vec3 x1=ort+ri*(radius+vr*s); x1.y = vy*s-4.9*s*s;
    if(x1.y<0.) continue;
    float s0=max(s-.020,0.);
    vec3 x0=ort+ri*(radius+vr*s0); x0.y = vy*s0-4.9*s0*s0;
    vec3 q1=proj(x1); if(q1.z<.12 || q1.z>tSzene+.15) continue;
    vec2 q0=proj(x0).xy;
    float rad=(.0016+.0062*h.x*h.x*h.x)*sqrt(kraft)*BR/q1.z;
    float coc=min(abs(q1.z-FOKUS)*.012/q1.z*BR, .02);
    vec2 pa=p-q0, ba=q1.xy-q0; float lang=clamp(dot(pa,ba)/max(dot(ba,ba),1e-7),0.,1.);
    float d=length(pa-ba*lang)-rad*(.25+.75*lang);
    float a1=smoothstep(coc+AA,-AA,d)*(rad+AA)/(rad+coc+AA)*(.18+.82*lang*lang);
    summe += mix(mix(pKalt,pHell,h.y), pWarm, step(.8,h.x)*.8)*a1;
  }
  c += summe*aus*(1.25+.45*kraft);
}

// all water impacts of a scene. basis = reference point on the ground, zieh = camera travel per beat
vec2 schlagringe(vec2 xz, vec3 basis, float zieh){
  float nr,bis; float ka=kickAlter(nr,bis);
  vec2 g=vec2(0);
  vec2 ko=basis.xz+vec2((h11(nr)-.5)*.9, (h11(nr+5.)-.5)*.5 - ka*zieh);
  g+=ring(xz-ko, ka*.85, .07+ka*.03, .16*exp(-ka*1.6));
  g+=ring(xz-ko, max(ka-.35,0.)*.85, .05, .09*exp(-ka*1.8)*step(.35,ka));
  float r=rate(), n0=floor(uBeat*r);
  for(int i=0;i<4;i++){
    float n=n0-float(i), al=uBeat-n/r;
    vec2 o=basis.xz+einschlagOrt(n,r)-vec2(0,al*zieh);
    g+=ring(xz-o, al*.55, .035, .10*exp(-al*2.2));
  }
  return g;
}
void schlagkronen(inout vec3 c, vec2 p, vec3 basis, float zieh, float tSzene){
  float nr,bis; float ka=kickAlter(nr,bis);
  vec3 ko=basis+vec3((h11(nr)-.5)*.9, 0, (h11(nr+5.)-.5)*.5 - ka*zieh);
  krone(c,p,ko, ka, .85+.4*uEnergie+.2*uEin, nr, tSzene, .05);
  float r=rate(), n0=floor(uBeat*r);
  for(int i=0;i<3;i++){
    float n=n0-float(i), al=uBeat-n/r;
    vec2 o=einschlagOrt(n,r);
    float snare=step(.5,1.-abs(mod(n/r,2.)-1.));
    krone(c,p,basis+vec3(o.x,0,o.y-al*zieh), al, .24+.16*uEnergie+.24*snare, n+100., tSzene, .012);
  }
}

// wet asphalt: puddles reflect, rough surface glitters
vec3 nass(vec3 x, vec3 rd, vec2 g, float t){
  float pf=smoothstep(.40,.56,fbm(x.xz*.8+3.7));
  vec2 korn=(vec2(vn(x.xz*38.),vn(x.xz*38.+19.))-.5)*(1.-pf)*.55/(1.+t*.25);
  vec3 n=normalize(vec3(-g.x-korn.x, 1., -g.y-korn.y));
  vec3 r=reflect(rd,n); r.y=abs(r.y);
  float fr=.03+.97*pow(1.-max(dot(-rd,n),0.),4.);
  float k=mix(.30*fr+.05, clamp(fr*1.3+.28,0.,1.), pf);
  vec3 grund=pDunkel*(.35+.5*vn(x.xz*11.)) + pKalt*.015;
  vec3 sp=umgebung(r)+leinwand(r)*(.25+.75*pf);
  vec3 c=grund*(1.-k)+sp*k*1.15;
  c+=mix(pKalt,pWarm,vn(x.xz*.7))*clamp(length(g)*1.6-.05,0.,.5)*.55;     // ring flanks catch light
  return c;
}

void regen(inout vec3 c, vec2 p, float menge){
  for(int l=0;l<3;l++){
    float fl=float(l);
    vec2 q=p; q.x+=q.y*.13;
    q*=vec2(38.+fl*30., 2.2+fl*1.3);
    q.y+=uT*(7.+fl*2.5);
    vec2 id=vec2(floor(q.x), floor(q.y+h11(floor(q.x))*9.));
    float f=fract(q.y+h11(floor(q.x))*9.), h=h21(id+fl*17.);
    if(h>menge) continue;
    float s=smoothstep(.16+fl*.08,0.,abs(fract(q.x)-.5-(h11(id.y+id.x)-.5)*.5))*smoothstep(0.,.25,f)*smoothstep(.95,.35,f);
    c+=mix(pKalt,pHell,.55)*s*(.070-.017*fl);
  }
}

// ---------- V0 asphalt
vec3 asphalt(vec2 p){
  float zieh=.20*(.45+uEnergie);
  float z=fahrt(.20);
  float x=.18*sin(fahrt(.03));
  kamera(vec3(x,.34+.015*uKick,z), vec3(x*.5, .13, z+1.55-.2*uEin), 1.05+.45*uEin);
  vec3 rd=strahl(p), basis=vec3(x*.5,0,z+1.45-.25*uEin);
  vec3 c; float t=1e3;
  if(rd.y<-.002){
    t=-RO.y/rd.y; vec3 q=RO+rd*t;
    vec2 g=vec2(0);
    if(t<9.) g=(regenringe(q.xz,.55+.4*uEin)+schlagringe(q.xz,basis,zieh))*smoothstep(9.,3.,t);
    c=nass(q,rd,g,t);
    c=mix(c, himmel(vec3(rd.x,.01,rd.z)), 1.-exp(-t*(.07+.07*uEin)));
  } else c=umgebung(rd);
  // kerb stones and bollards give depth
  for(int i=0;i<12;i++){
    float zi=floor(z/1.6)*1.6+float(i)*1.6+1.;
    for(int s=-1;s<=1;s+=2){
      float wx=float(s)*(2.1-.8*uEin);
      vec3 a=proj(vec3(wx,.02,zi)); if(a.z<.3) continue;
      vec2 b=proj(vec3(wx,.55,zi)).xy;
      float d=sdSeg(p,a.xy,b)-.018*BR/a.z;
      float nebel=exp(-a.z*.14);
      c=mix(c, pDunkel*.5, smoothstep(AA,-AA,d)*nebel);
      float l=length(p-b)/BR*a.z;
      c+=(s<0?pKalt:pWarm)*(smoothstep(.05,.015,l)*.7+exp(-l*13.)*.25)*nebel;
    }
  }
  schlagkronen(c,p,basis,zieh,t);
  regen(c,p,.45+.45*uEin);
  return c;
}

// ---------- V1 boot
float hub, neig;
float sdEll(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float sdRB(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sdKap(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(ra,rb,h); }
// returns (distance, material): 1 sole, 2 leather, 3 metal, 4 trouser fabric
vec2 stiefel(vec3 w){
  vec3 q=w-vec3(-.13,hub,0);
  q.xy=rot(-neig)*q.xy; q.x-=.13;                    // pivot at the heel
  // sole: outline with round tip, lug profile
  float u=sdKap(vec3(q.x,0,q.z*1.15), vec3(-.095,0,0), vec3(.105,0,0), .066,.072);
  float sohle=max(u, abs(q.y-.030)-.026)-.004;
  float kerbe=max(abs(mod(q.x+.022,.044)-.022)-.007, q.y-.018);
  kerbe=max(kerbe, -(u+.024));
  sohle=max(sohle,-kerbe);
  sohle=max(sohle, -sdEll(q-vec3(-.028,-.004,0), vec3(.040,.020,.2)));     // arch of the joint
  // upper leather
  float kappe=sdEll(q-vec3(.090,.082,0), vec3(.098,.052,.064));
  float ferse=sdEll(q-vec3(-.082,.105,0), vec3(.076,.078,.064));
  float rist =sdKap(q, vec3(.055,.085,0), vec3(-.050,.155,0), .052,.056);
  float schaft=sdKap(q, vec3(-.068,.12,0), vec3(-.078,.255,0), .061,.064);
  float leder=smin(smin(kappe,ferse,.05), smin(rist,schaft,.04), .045);
  leder=max(leder, .052-q.y);
  leder=max(leder, q.y-.272);
  leder+=.0016*smoothstep(.004,.0,abs(q.x-.075-.5*q.z*q.z/.064))*step(.06,q.y);       // toe cap seam
  leder+=.0012*sin(q.y*150.+sin(q.x*40.)*2.)*smoothstep(.04,.0,abs(q.x+.028))*step(.09,q.y)*step(q.y,.17); // walking creases
  float kragen=length(vec2(length(q.xz-vec2(-.078,0))-.062, q.y-.272))-.012;
  leder=min(leder,kragen);
  // laces and eyelets
  float senkel=1e3, oese=1e3;
  for(int i=0;i<4;i++){
    float f=float(i)/3.;
    vec3 m=vec3(mix(.042,-.006,f), mix(.146,.232,f), 0);
    m.x+=.004*f;
    vec3 a=q-m; a.z=abs(a.z);
    senkel=min(senkel, sdKap(vec3(a.x,a.y,a.z), vec3(0,.004,0), vec3(-.012,-.002,.034), .0065,.0065));
    senkel=min(senkel, sdKap(q, m+vec3(0,.002,-.028), m+vec3(-.014,.026,.028), .0055,.0055));
    oese=min(oese, length(a-vec3(-.015,-.002,.038))-.0085);
  }
  // strap with buckle
  float riemen=max(abs(leder-.004)-.0035, abs(q.y-.235+q.x*.1)-.011);
  float schnalle=sdRB(q-vec3(-.078,.243,.069), vec3(.020,.017,.005), .003);
  schnalle=max(schnalle, -sdRB(q-vec3(-.078,.243,.069), vec3(.010,.008,.02), .001));
  // trouser leg, wide and creased, vanishes into the haze at the top
  float falte=.006*sin(q.y*55.+3.*sin(atan(q.z,q.x+.08)*2.))*smoothstep(.45,.28,q.y)+.004*sin(atan(q.z,q.x+.08)*7.+q.y*11.);
  float hose=sdKap(q, vec3(-.078,.305,0), vec3(-.035,.80,0), .070,.100)+falte;
  hose=max(hose, .262-q.y);
  vec2 r=vec2(sohle,1);
  float l2=min(min(leder,senkel),riemen);
  if(l2<r.x) r=vec2(l2,2);
  float me=min(oese,schnalle); if(me<r.x) r=vec2(me,3);
  if(hose<r.x) r=vec2(hose,4);
  return r;
}
float marsche(vec3 o, vec3 d, int zahl, out float mat){
  mat=0.;
  vec3 m=o-vec3(0,.34,0); float b=dot(m,d), h=b*b-dot(m,m)+.58*.58;
  if(h<0.) return -1.;
  h=sqrt(h); float t=max(-b-h,0.), ende=-b+h;
  for(int i=0;i<90;i++){
    if(i>=zahl || t>ende) break;
    vec2 s=stiefel(o+d*t);
    if(s.x<.0006*t+.0002){ mat=s.y; return t; }
    t+=s.x*.85;
  }
  return -1.;
}
vec3 leder(vec3 x, vec3 rd, float mat){
  vec2 e=vec2(.0015,-.0015);
  vec3 n=normalize(e.xyy*stiefel(x+e.xyy).x+e.yyx*stiefel(x+e.yyx).x+e.yxy*stiefel(x+e.yxy).x+e.xxx*stiefel(x+e.xxx).x);
  if(mat==2.) n=normalize(n+.09*(vec3(vn(x.xy*420.),vn(x.yz*420.),vn(x.zx*420.))-.5));
  vec3 alb = mat==1. ? vec3(.022) : mat==2. ? vec3(.085,.052,.038)+pWarm*.012 : mat==3. ? pHell*.10 : pDunkel*.8+vec3(.008)*vn(x.xy*300.);
  float ao=clamp(.3+stiefel(x+n*.03).x*22.,0.,1.);
  vec3 r=reflect(rd,n);
  float ndv=max(dot(n,-rd),0.);
  float glanz = mat==2. ? 1. : mat==3. ? 1.6 : mat==1. ? .35 : .08;
  vec3 l1=normalize(vec3(.55,.55,-.65)), l2=normalize(vec3(-.8,.35,-.25)), l3=normalize(-FW+RE*.9+vec3(0,1.,0));
  vec3 c=alb*(.8+1.8*max(dot(n,l1),0.)*pWarm + .9*max(dot(n,l2),0.)*pKalt + .8*max(dot(n,l3),0.));
  c+=pWarm*pow(max(dot(r,l1),0.),24.)*1.1*glanz;
  c+=pKalt*pow(max(dot(r,l2),0.),16.)*.95*glanz;
  c+=pHell*(pow(max(dot(r,l3),0.),60.)*.9+pow(max(dot(r,l3),0.),7.)*.20)*glanz;
  c+=(umgebung(r)+pKalt*.05)*(.10+.6*pow(1.-ndv,3.))*glanz;
  float kante=pow(1.-ndv,2.5);
  c+=(pWarm*smoothstep(-.3,.6,n.x)+pKalt*smoothstep(-.3,.6,-n.x))*kante*(mat==4.?.35:1.25);
  c*=ao;
  c+=pHell*step(.986,vn(x.xy*230.+x.z*170.))*pow(max(dot(r,l3),0.),4.)*.5;       // raindrops on the leather
  if(mat==4.) c=mix(c, himmel(rd), smoothstep(.40,.68,x.y));
  return c;
}
vec3 stiefelszene(vec2 p){
  float nr,bis; float ka=kickAlter(nr,bis);
  float q=clamp((.38-bis)/.38,0.,1.);
  hub=.115*smoothstep(.20,.85,ka)*(1.-q*q);
  neig=hub*1.9;
  float az=.55+.55*sin(fahrt(.045)+wahl(1.)*6.);
  float weit=1.02-.20*uEin;
  float beben=.008*exp(-ka*9.);
  kamera(vec3(sin(az)*weit, .24+.05*sin(fahrt(.02))+beben, cos(az)*weit), vec3(.0,.18+beben,0), 1.72);
  vec3 rd=strahl(p);
  float mat; float t=marsche(RO,rd,88,mat);
  float tb = rd.y<-.002 ? -RO.y/rd.y : 1e3;
  vec3 c;
  if(t>0. && t<tb){ c=leder(RO+rd*t,rd,mat); }
  else if(tb<1e2){
    t=tb; vec3 x=RO+rd*tb;
    float r=length(x.xz);
    vec2 g=regenringe(x.xz*1.4,.5+.4*uEin)*.8;
    g+=ring(x.xz, .16+ka*.75, .05+ka*.04, .20*exp(-ka*1.7));
    g+=ring(x.xz, .14+max(ka-.3,0.)*.6, .04, .10*exp(-ka*2.)*step(.3,ka));
    float rr=rate(), al=fract(uBeat*rr)/rr, n=floor(uBeat*rr);
    g+=ring(x.xz-einschlagOrt(n,rr)*vec2(.8,.7)+vec2(0,.35), al*.6, .035, .12*exp(-al*2.5));
    c=nass(x,rd,g,tb);
    // reflection and contact shadow
    vec2 gg=g*.35; vec3 sr=normalize(vec3(rd.x+gg.x, -rd.y, rd.z+gg.y));
    float m2; float t2=marsche(vec3(x.x,.001,x.z), sr, 44, m2);
    if(t2>0.) c=mix(c, leder(vec3(x.x,.001,x.z)+sr*t2, sr, m2)*.75, .55*exp(-t2*1.3));
    c*=1.-.75*exp(-dot(x.xz*vec2(1.,2.),x.xz*vec2(1.,2.))*22.)*(1.-hub*6.);
    c=mix(c, himmel(vec3(rd.x,.01,rd.z)), 1.-exp(-max(tb-1.2,0.)*.16));
  } else { t=1e3; c=umgebung(rd); }
  float rr=rate(), al=fract(uBeat*rr)/rr, n=floor(uBeat*rr);
  krone(c,p,vec3(0), ka, .42+.2*uEnergie+.12*uEin, nr, t, .19);
  krone(c,p,vec3(0), ka-.07, .8+.3*uEnergie, nr+57., t, .20);
  // halo behind the boot
  vec2 hof=p-proj(vec3(0,.16,0)).xy;
  float hinten = (t>0. && t<tb && mat>0.) ? .25 : 1.;
  c+=mix(pKalt,pHell,.18)*exp(-length(hof*vec2(1.2,1.7))*4.2)*(.20+.10*exp(-ka*3.))*hinten;
  vec2 o=einschlagOrt(n,rr)*vec2(.8,.7)-vec2(0,.35);
  krone(c,p,vec3(o.x,0,o.y), al, .18+.12*uEnergie, n+100., t, .012);
  regen(c,p,.35+.45*uEin);
  return c;
}

// ---------- V2 underpass
float camZ, tunW, TAKTWEG=4.6;
float bogenLicht(float zk){
  float s=0., n0=floor(uBeat);
  for(int i=0;i<6;i++){
    float n=n0-float(i), al=uBeat-n;
    float zf=camZ-al*.42*(.45+uEnergie) + 1.2 + al*TAKTWEG;          // light front travels away
    float d=zk-zf;
    float staerk = mod(n,2.)>.5 ? 1. : .72;
    s+=exp(-d*d*.9)*staerk*exp(-al*.33)*smoothstep(0.,1.1,al+.05);
  }
  return s + .05;
}
vec3 bogenGlut(vec3 o, vec3 d, float tmax){
  vec3 c=vec3(0);
  if(d.z<.05) return c;
  float k0=ceil(o.z/2.4);
  for(int i=0;i<12;i++){
    float k=k0+float(i), zk=k*2.4;
    float t=(zk-o.z)/d.z;
    if(t>tmax+.05) break;
    vec2 q=o.xy+d.xy*t;
    float a=abs(sdBox(q-vec2(0,.95), vec2(tunW-.42,.72))-.34);
    float I=bogenLicht(zk);
    vec3 f = mod(k,3.)<1. ? pWarm : pKalt;
    float nah=smoothstep(0.,.5,t)*exp(-t*.045);
    float kern=smoothstep(.030+t*.001,.008,a);
    c+=(f*(exp(-a*13.)*.55+exp(-a*3.5)*.12) + mix(f,pHell,.6)*kern*.9)*I*nah;
  }
  return c;
}
float kiste(vec3 o, vec3 d, out vec3 n){
  float tx = d.x>0. ? (tunW-o.x)/d.x : (-tunW-o.x)/min(d.x,-1e-5);
  float ty = d.y>0. ? (2.05-o.y)/d.y : (0.-o.y)/min(d.y,-1e-5);
  float t=min(min(tx,ty), 45.);
  n = tx<ty ? vec3(-sign(d.x),0,0) : vec3(0,-sign(d.y),0);
  return t;
}
vec3 beton(vec3 x, vec3 n, vec3 rd, float t){
  vec3 dx, dy; txGrad(rd,t,n,dx,dy);
  bool wand=abs(n.x)>.5;
  Mat m;
  if(wand) m=txMat(tx_brick_c,tx_brick_n,tx_brick_o,x,n,dx,dy,1.6);
  else     m=txMat(tx_concrete_wet_c,tx_concrete_wet_n,tx_concrete_wet_o,x,n,dx,dy,n.y>0.?1.8:2.4);
  float uvz=x.z, uvh=wand?x.y:x.x;
  float fleck=.55+.45*fbm(vec2(uvz*.7,uvh*1.3));
  float nass=wand ? smoothstep(.45,.75,fbm(vec2(uvz*5.,uvh*.5)))*smoothstep(1.9,.6,x.y) : 0.;   // walking tracks
  vec3 alb=mix(vec3(txLum(m.alb)),m.alb,.45)*fleck*(1.-.45*nass)*mix(.55,1.,m.ao);
  if(wand) alb*=1.-.5*smoothstep(.35,0.,x.y)*(.6+.8*vn(vec2(uvz*4.,x.y*9.)));                    // dirt at the base
  float k0=floor(x.z/2.4);
  vec3 c=pKalt*.09*alb;
  for(int i=-1;i<3;i++){
    float zk=(k0+float(i))*2.4, d=x.z-zk;
    float I=(bogenLicht(zk)*.7+.4)/(1.+d*d*1.1);
    vec3 f=mod(k0+float(i),3.)<1.?pWarm:pKalt;
    vec3 l=normalize(vec3(-x.x*.35, 1.0-x.y*.6, zk-x.z)+n*.22);     // light from the arch, grazing
    float dif=max(dot(m.n,l),0.);
    float gl=pow(max(dot(reflect(rd,m.n),l),0.),mix(60.,8.,m.rau))*(1.-m.rau+nass*.8);
    c+=f*I*(alb*dif*7.0 + gl*1.2);
  }
  return c;
}
vec3 unterfuehrung(vec2 p){
  tunW=1.75-.55*uEin;
  camZ=fahrt(.42);
  float wank=sin(fahrt(.05));
  kamera(vec3(.22*wank,.52+.03*uKick,camZ), vec3(-.05*wank,.66,camZ+4.), .92+.25*uEin);
  vec3 rd=strahl(p), n; float t=kiste(RO,rd,n);
  vec3 x=RO+rd*t, c;
  float neb=1.-exp(-t*.075), tg=t;
  if(n.y>.5){                                  // wet floor
    vec2 g=(regenringe(x.xz*.9,.18+.3*uEin))*.6*smoothstep(10.,3.,t);
    float nr,bis; float ka=kickAlter(nr,bis);
    g+=ring(x.xz-vec2((h11(nr)-.5), camZ+2.2-ka*.3), ka*.9, .08, .14*exp(-ka*1.6));
    float rr=rate(), al=fract(uBeat*rr)/rr, m=floor(uBeat*rr);
    g+=ring(x.xz-vec2(0,camZ+1.3)-einschlagOrt(m,rr)*vec2(.75,1.4), al*.5,.035,.09*exp(-al*2.4));
    float pf=smoothstep(.38,.58,fbm(x.xz*vec2(.9,.55)+1.3));
    vec3 no=normalize(vec3(-g.x+(vn(x.xz*30.)-.5)*.12*(1.-pf),1,-g.y+(vn(x.xz*30.+7.)-.5)*.12*(1.-pf)));
    vec3 r=reflect(rd,no); r.y=max(r.y,.01);
    vec3 n2; float t2=kiste(x+vec3(0,.001,0), r, n2);
    vec3 sp=beton(x+r*t2,n2,r,t+t2)*.8 + bogenGlut(x,r,t2)*.85 + leinwand(r)*.8;
    float fr=clamp(.05+.95*pow(1.-max(dot(-rd,no),0.),3.),0.,1.);
    c=beton(x,n,rd,t)*.75*(1.-pf) + sp*mix(fr*.5+.08, fr+.30, pf);
  } else c=beton(x,n,rd,t);
  c=mix(c, pKalt*.055+pDunkel, neb*.8);
  c+=bogenGlut(RO,rd,tg);
  // far exit
  c+=mix(pKalt,pHell,.4)*exp(-length(p-proj(vec3(0,.8,camZ+40.)).xy)*9.)*(.12+.08*uBass);
  // drops from the ceiling
  for(int i=0;i<18;i++){
    float fi=float(i), per=1.3+h11(fi)*1.2;
    float ph=fract(uBeat/per+h11(fi+4.)), nn=floor(uBeat/per+h11(fi+4.));
    float wz=floor((camZ+h11(fi+nn)*9.)*2.)*.5+.6;
    vec3 w=vec3((h11(fi*3.+nn)-.5)*2.*tunW*.9, 2.05-ph*ph*3., wz);
    if(w.y<0.) continue;
    vec3 a=proj(w); if(a.z<.2 || a.z>t) continue;
    vec2 b=proj(w+vec3(0,.05+.2*ph,0)).xy;
    c+=mix(pKalt,pHell,.5)*smoothstep(.006/a.z+AA,0.,sdSeg(p,a.xy,b))*.45*exp(-a.z*.12);
  }
  return c;
}

// ---------- V3 drum skin
const float FR=3.2;
float kA, sA; vec2 sO;
float fell(vec2 x){
  float r=length(x), rand_=smoothstep(FR,FR*.6,r);
  float h=.34*exp(-kA*2.6)*cos(kA*11.)*cos(r/FR*PI*.5);                        // fundamental mode
  h+=.12*exp(-kA*1.4)*sin((r-kA*3.2)*7.)*exp(-pow(r-kA*3.2,2.)*2.);             // ring wave from the hit
  float d=length(x-sO);
  h+=.09*exp(-sA*1.8)*sin((d-sA*2.4)*11.)*exp(-pow(d-sA*2.4,2.)*4.);
  float rr=rate(), al=fract(uBeat*rr)/rr, n=floor(uBeat*rr);
  vec2 o=einschlagOrt(n,rr)*vec2(1.5,1.7)-vec2(0,.9);
  float e=length(x-o);
  h-=.11*exp(-al*5.)*exp(-e*e*14.) - .03*exp(-al*3.)*sin((e-al*1.8)*14.)*exp(-pow(e-al*1.8,2.)*7.);
  return h*rand_;
}
float reifen(vec3 x){
  float r=length(x.xz);
  float d=length(vec2(r-FR-.08, x.y-.02))-.11;
  float a=atan(x.z,x.x), s=TAU/10.;
  a=mod(a,s)-s*.5;
  vec3 q=vec3(cos(a)*r-FR-.20, x.y+.16, sin(a)*r);
  d=min(d, sdRB(q, vec3(.07,.24,.08), .04));
  d=min(d, sdRB(q-vec3(.02,.26,0), vec3(.05,.035,.05), .015));
  d=min(d, max(abs(r-FR-.06)-.06, abs(x.y+.75)-.62));                      // shell of the drum
  return d;
}
vec3 fellFarbe(vec3 x, vec3 rd){
  float e=.02;
  vec3 n=normalize(vec3(fell(x.xz-vec2(e,0))-fell(x.xz+vec2(e,0)), 2.*e, fell(x.xz-vec2(0,e))-fell(x.xz+vec2(0,e))));
  float r=length(x.xz)/FR;
  vec3 durch=mix(pWarm, pKalt, smoothstep(.1,.85,r))*(.10+.20*exp(-r*r*3.)+.18*exp(-kA*3.)*exp(-r*r*5.));
  float faser=.72+.28*fbm(x.xz*7.)+.10*sin(r*95.+vn(x.xz*3.)*4.);
  vec3 c=durch*faser*(.55+.45*n.y);
  vec3 rf=reflect(rd,n);
  float fr=.06+.94*pow(1.-max(dot(n,-rd),0.),3.);
  c+=(umgebung(normalize(vec3(rf.x,abs(rf.y)*.5,abs(rf.z))))+leinwand(normalize(vec3(rf.x,abs(rf.y)*.7,abs(rf.z)+.1)))*1.3)*(fr*.8+.10);
  c+=pKalt*clamp(length(n.xz)*1.8-.08,0.,.7)*.6;                  // wave flanks
  c+=pHell*pow(max(dot(rf,normalize(vec3(-.4,.5,.75))),0.),30.)*.5;
  c*=1.-.45*smoothstep(.90,1.,r);
  return c;
}
vec3 trommel(vec2 p){
  float nr,bis; kA=kickAlter(nr,bis); sA=snareAlter();
  float sn=floor((uBeat-1.)/2.); sO=vec2(cos(sn*2.4),sin(sn*2.4))*1.25;
  float az=fahrt(.035)+wahl(2.)*6.;
  float weit=4.4-1.4*uEin, hoch=1.55-.35*uEin+.2*sin(fahrt(.02));
  kamera(vec3(sin(az)*weit,hoch,-cos(az)*weit), vec3(0,-.05,0), 1.25);
  vec3 rd=strahl(p);
  vec3 c; float t = rd.y<0. ? max((.45-RO.y)/rd.y,0.) : 0.;
  int getroffen=0;
  for(int i=0;i<90;i++){
    vec3 x=RO+rd*t; float r=length(x.xz);
    float df = r<FR ? (x.y-fell(x.xz))*.55 : max(r-FR+.02, abs(x.y)*.55);
    float dr=reifen(x);
    float d=min(df,dr);
    if(d<.0015*t){ getroffen = dr<df ? 2 : 1; break; }
    t+=d; if(t>16.) break;
  }
  vec3 x=RO+rd*t;
  if(getroffen==1) c=fellFarbe(x,rd);
  else if(getroffen==2){
    vec2 e=vec2(.003,-.003);
    vec3 n=normalize(e.xyy*reifen(x+e.xyy)+e.yyx*reifen(x+e.yyx)+e.yxy*reifen(x+e.yxy)+e.xxx*reifen(x+e.xxx));
    vec3 r=reflect(rd,n);
    c=pDunkel*.6 + umgebung(r)*.8 + pWarm*pow(max(dot(r,normalize(vec3(.6,.5,.6))),0.),14.)*.7
      + pKalt*pow(max(dot(r,normalize(vec3(-.7,.4,.3))),0.),10.)*.6 + pKalt*.10*max(n.y,0.) + pWarm*.14*exp(-length(x.xz-n.xz*.2)*.0)*max(-dot(n.xz,normalize(x.xz)),0.);
    c*=smoothstep(-1.5,-.1,x.y)*.85+.15;
  } else { t=1e3; c=umgebung(normalize(vec3(rd.x,abs(rd.y+.25),rd.z)))*.8; }
  // water drops on the skin: they jump on every hit
  float rr=rate(), al=fract(uBeat*rr)/rr;
  float tNah=t; vec4 tr=vec4(0);
  for(int i=0;i<90;i++){
    float fi=float(i)+.5;
    float rad=sqrt(fi/90.)*FR*.92, a=fi*2.39996;
    vec2 o=vec2(cos(a),sin(a))*rad+(h22(vec2(fi,3.))-.5)*.22;
    float g=.028+.075*pow(h11(fi+31.),2.5);
    float sk=kA*SEK, ss=sA*SEK;
    float vk=(1.7+1.6*h11(fi+nr))*exp(-rad*.45);
    float vs=(1.2+1.*h11(fi+7.))*exp(-length(o-sO)*1.1);
    float y=fell(o)+g*.75+max(0.,vk*sk-7.*sk*sk)+max(0.,vs*ss-7.*ss*ss);
    y+=max(0.,.22*al*SEK*4.-1.2*al*al*SEK)*step(.6,h11(fi+floor(uBeat*rr)));
    vec3 q=proj(vec3(o.x,y,o.y)); if(q.z<.3) continue;
    float R=g*BR/q.z;
    float coc=min(abs(q.z-FOKUS)*.010*BR/q.z,.022);
    vec2 d=(p-q.xy)/R;
    float l=length(d);
    if(l>1.+(coc+AA)/R || q.z-g>tNah) continue;
    float m=smoothstep(1.+(coc+AA)/R, 1.-(coc+AA)/R, l);
    vec3 nn=vec3(d, sqrt(max(1.-min(l*l,1.),0.)));
    vec3 innen=c*.55+mix(pWarm,pKalt,h11(fi))*smoothstep(.1,-.9,d.y)*.55*nn.z;
    innen+=(pKalt*.6+pHell*.2)*pow(1.-nn.z,2.)*.8;
    innen+=pHell*smoothstep(.34,.10,length(d-vec2(-.34,.40)))*(.95/(1.+coc*90.));
    c=mix(c,innen,m*.95);
  }
  c+=pKalt*.08*smoothstep(.4,.8,fbm(p*2.+vec2(uBeat*.04,0)))*smoothstep(-.1,.4,p.y);
  return c;
}

// ---------- V4 track building itself forward
float front;
const float SW=.62;                         // sleeper spacing
float kx(float z){ return 1.3*sin(z*.075); }          // flat curve of the line
float kw(float z){ return atan(1.3*.075*cos(z*.075)); }
vec2 gleis(vec3 x){
  float i0=floor(x.z/SW+.5);
  float d=1e3, mat=1.;
  for(int k=-1;k<=1;k++){
    float i=i0+float(k), zi=i*SW;
    float pr=clamp((front-zi)/2.6,0.,1.);
    if(pr<=0.) continue;
    float e=1.-pr;
    vec3 q=x-vec3((h11(i)-.5)*e*2.2+kx(zi), -e*e*1.7, zi);
    q.xz=rot(kw(zi))*q.xz;                                  // sleeper at right angles to the track
    q.xy=rot((h11(i+3.)-.5)*e*2.6)*q.xy;
    float s=sdRB(q, vec3(1.22,.065,.14), .02);
    if(s<d){ d=s; mat=1.; }
    vec3 b=vec3(abs(q.x)-.72, q.y-.075, q.z);
    float pl=sdRB(b, vec3(.13,.018,.10), .006);
    pl=min(pl, length(vec2(length(b.xz-vec2(.095,0)), max(b.y-.03,0.)))-.022);
    if(pl<d){ d=pl; mat=2.; }
  }
  // rails: head, web, foot; they end just behind the building edge
  float xs=x.x-kx(x.z);
  vec3 q=vec3(abs(xs)-.72, x.y-.19, x.z);
  float kopf=sdBox(q.xy-vec2(0,.055), vec2(.038,.026))-.008;
  float steg=sdBox(q.xy, vec2(.012,.06));
  float fuss=sdBox(q.xy+vec2(0,.070), vec2(.072,.010))-.004;
  float sch=max(min(kopf,min(steg,fuss)), x.z-(front-1.7));
  if(sch<d){ d=sch; mat=3.; }
  // steel portals
  float gz=mod(x.z,7.)-3.5;
  float pf=sdBox(vec2(abs(xs)-2.15, gz), vec2(.07,.07));
  pf=max(pf, max(x.y-2.3, -x.y-1.0));
  float tr=sdBox(vec2(x.y-2.3, gz), vec2(.08,.07));
  tr=max(tr, abs(xs)-2.22);
  float po=min(pf,tr);
  if(po<d){ d=po; mat=4.; }
  // ballast bed under the laid sleepers
  float ax=abs(xs);
  float koerner=vn(x.xz*11.)*.6+vn(x.xz*23.+5.)*.4;
  // embankment: crown, side path for the masts, slope down into the water, rubble at the bottom
  float damm=-.105 - .27*smoothstep(1.25,1.8,ax) - .68*smoothstep(2.5,4.3,ax);
  float grob=vn(x.xz*2.3+9.);
  float bett=x.y - damm - (koerner-.5)*.085 - grob*grob*.34*smoothstep(2.4,3.2,ax)*smoothstep(5.2,4.0,ax);
  bett=max(bett*.55, ax-4.8);
  if(bett<d){ d=bett; mat=5.; }
  if(abs(x.z/SW-i0)<=.5) d=min(d, max(.30, x.y-.6));      // never skip neighbour cells
  return vec2(d,mat);
}
vec3 gleisszene(vec2 p){
  camZ=fahrt(.40);
  front=camZ+90.;                                    // the line runs on into the rain mist
  float wank=sin(fahrt(.045));
  kamera(vec3(.55*wank+kx(camZ),1.22+.03*uKick,camZ), vec3(kx(camZ+4.2-uEin),.05,camZ+4.2-uEin), 1.0+.3*uEin);
  vec3 rd=strahl(p);
  float t=0.; int tr=0; vec2 s;
  for(int i=0;i<150;i++){
    vec3 x=RO+rd*t; s=gleis(x);
    if(s.x<.0012*t+.0008){ tr=1; break; }
    t+=s.x*.7; if(t>48. || x.y<-.9) break;
  }
  float tw = rd.y<-.002 ? (-.85-RO.y)/rd.y : 1e3;
  vec3 c;
  if(tr==1 && t<tw){
    vec3 x=RO+rd*t;
    vec2 e=vec2(.004,-.004);
    vec3 n=normalize(e.xyy*gleis(x+e.xyy).x+e.yyx*gleis(x+e.yyx).x+e.yxy*gleis(x+e.yxy).x+e.xxx*gleis(x+e.xxx).x);
    vec3 r=reflect(rd,n);
    float fr=pow(1.-max(dot(n,-rd),0.),3.);
    float neu=exp(-max(front-1.7-x.z,0.)*.55);                        // freshly laid parts glow
    vec3 dx, dy; txGrad(rd,t,n,dx,dy);
    vec3 xl=vec3(x.x-kx(x.z),x.y,x.z);                              // track coordinates
    float kopfflaeche=step(.232,x.y)*step(.7,n.y)*step(abs(abs(xl.x)-.72),.06);
    Mat m; vec3 alb; float metall=0.;
    if(s.y==1.){
      m=txMat(tx_walnut_c,tx_walnut_n,tx_walnut_o,xl+vec3(floor(x.z/SW+.5)*1.37,0,0),n,dx,dy,1.1);
      float riss=smoothstep(.30,.18,vn(vec2(xl.x*3.,x.z*55.)));
      alb=mix(vec3(txLum(m.alb)),m.alb,.55)*.9*(1.-.6*riss);
      float oel=smoothstep(.35,.05,abs(abs(xl.x)-.72)-.06)*(.6+.6*vn(x.xz*7.));      // rust and oil under the rails
      alb=mix(alb,vec3(.05,.022,.01),oel*.6);
    } else if(s.y==5.){
      m=txMat(tx_rock_moss_c,tx_rock_moss_n,tx_rock_moss_o,x,n,dx,dy,.8);
      float stein=vn(x.xz*11.)*.6+vn(x.xz*23.+5.)*.4;
      alb=vec3(txLum(m.alb))*(.12+.75*stein*stein);
      float unten=smoothstep(1.85,2.6,abs(xl.x));                     // below the crown: earth and moss
      alb=mix(alb, mix(vec3(txLum(m.alb)),m.alb,.8)*vec3(.34,.42,.26)*(.6+.8*fbm(x.xz*1.3)), unten);
    } else if(s.y==3.&&kopfflaeche>.5){
      m=txMat(tx_steel_brushed_c,tx_steel_brushed_n,tx_steel_brushed_o,x.zyx,n.zyx,dx.zyx,dy.zyx,.9);
      m.n=m.n.zyx; alb=vec3(.35,.38,.42)*m.det; metall=1.; m.rau=.18;
    } else {
      m=txMat(tx_rust_steel_c,tx_rust_steel_n,tx_rust_steel_o,x,n,dx,dy,s.y==4.?1.4:.6);
      alb=m.alb*(s.y==4.?.55:.7); metall=.35;
      if(s.y==4.){ float lack=smoothstep(.48,.55,vn(vec2(x.y*3.,x.x*3.+x.z*5.))*.6+vn(vec2(x.y*11.,x.x*11.))*.4);
        alb=mix(alb,pKalt*.09*m.det,lack); m.rau=mix(m.rau,.35,lack); }
    }
    vec3 nn=m.n;
    vec3 rr_=reflect(rd,nn);
    float ao=m.ao*(s.y==1.?.65+.35*smoothstep(-.02,.06,x.y):1.);
    vec3 L1=normalize(vec3(-.7,.45,.25)), L2=normalize(vec3(.6,.35,.6)), Lf=vec3(0,.5,front-1.7)-x;
    float lf=length(Lf); Lf/=lf;
    float glanz=mix(90.,8.,m.rau);
    c = alb*(pKalt*max(dot(nn,L1),0.)*1.5 + mix(pKalt,pHell,.5)*max(dot(nn,L2),0.)*.55 + pKalt*.12*max(nn.y,0.) + .012);
    c+= alb*pWarm*max(dot(nn,Lf),0.)*3.2/(1.+lf*lf*.35)*(.7+.5*uKick);
    c+= (pKalt*pow(max(dot(rr_,L1),0.),glanz)+pHell*pow(max(dot(rr_,L2),0.),glanz)*.6)*(1.-m.rau)*(.35+metall);
    c+= umgebung(rr_)*(.06+.55*fr+metall*.5)*(1.-m.rau*.8);
    // lamps on the portals: islands of light, sweeping over wood and ballast
    vec3 lf_=mix(pHell,vec3(1.0,.72,.42),.65);
    float k0=floor((x.z-3.5)/7.0);
    for(int i=0;i<2;i++){
      float zk=(k0+float(i))*7.0+3.5, seite=mod(k0+float(i),2.)*2.-1.;
      vec3 L=vec3(seite*1.75+kx(zk),1.55,zk)-x; float l=length(L); L/=l;
      float I=3.4/(1.+l*l*.45);
      c+=lf_*I*(alb*max(dot(nn,L),0.)*2.2 + pow(max(dot(rr_,L),0.),glanz)*(1.-m.rau)*(.25+metall*.6));
    }
    c*=ao*1.35;
    c+=pWarm*neu*(s.y==1.||s.y==5. ? .10 : .45)*(.6+.4*max(n.y,0.))*(1.+.5*uKick);
  } else if(tw<60.){
    // wet meadow on both sides of the embankment, puddles in the hollows
    t=tw; vec3 x=RO+rd*tw;
    float nass=smoothstep(.50,.60,fbm(x.xz*.34+17.));
    vec2 g=(regenringe(x.xz*.7,.45+.4*uEin)+schlagringe(x.xz*.7,vec3(0,0,(camZ+3.5)*.7),.1))*smoothstep(14.,4.,tw)*nass;
    vec3 dx, dy; txGrad(rd,t,vec3(0,1,0),dx,dy);
    Mat m=txMat(tx_rock_moss_c,tx_rock_moss_n,tx_rock_moss_o,x,vec3(0,1,0),dx,dy,2.4);
    vec3 no=normalize(mix(m.n, vec3(-g.x,1,-g.y), nass)), r=reflect(rd,no);
    float fr=clamp(.06+.9*pow(1.-max(dot(-rd,no),0.),4.),0.,1.);
    float buschig=fbm(x.xz*.9);
    vec3 alb=mix(vec3(txLum(m.alb)),m.alb,.7)*vec3(.38,.46,.30)*(.35+1.5*buschig*buschig);
    vec3 gras=alb*(pDunkel*1.6+pKalt*(.35+.9*max(dot(no,normalize(vec3(-.4,.6,.5))),0.)))*m.ao
             +alb*pWarm*1.3*exp(-max(abs(x.x-kx(x.z))-4.,0.)*.55);
    gras*=2.3; gras+=(umgebung(r)+leinwand(r))*fr*.12;
    vec3 spiegel=pDunkel*.45 + pKalt*.035 + (umgebung(r)+leinwand(r))*(fr+.2) + pKalt*length(g)*.35;
    c=mix(gras,spiegel,nass);
  } else { t=1e3; c=umgebung(rd);
    float az=atan(rd.x,rd.z), kamm=.018+.05*fbm(vec2(az*7.,3.))+.022*vn(vec2(az*38.,7.));
    c+=(pKalt*.07+pHell*.012)*exp(-max(rd.y,0.)*14.);                                   // rain haze above the horizon
    c=mix(c, pDunkel*.45+pKalt*.03, smoothstep(.003,-.003,rd.y-kamm)*.85);          // forest edge on the horizon
  }
  c=mix(c, himmel(vec3(rd.x,.01,rd.z)), t<1e2 ? 1.-exp(-t*.055) : 0.);
  for(int i=0;i<5;i++){          // the lamps themselves, with rain halo
    float k=floor((camZ-3.5)/7.0)+1.+float(i), zk=k*7.0+3.5;
    if(zk>front+3.) break;
    vec3 q=proj(vec3((mod(k,2.)*2.-1.)*1.98+kx(zk),1.55,zk)); if(q.z<.3||q.z>t+.3) continue;
    float l=length(p-q.xy)*q.z/BR;
    c+=mix(pHell,vec3(1.0,.72,.42),.65)*(exp(-l*30.)*1.2+exp(-l*6.)*.14)*exp(-q.z*.05);
  }
  for(int k=26;k>=0;k--){          // firs beside the line, drawn from far to near
    float slot=floor(camZ/1.7)+float(k);
    for(int j=0;j<2;j++){
      float seite=float(j)*2.-1., h=h11(slot*2.+float(j)+.3), h2=h11(slot*5.+float(j)*3.+1.7);
      float zi=(slot+h2*.8)*1.7, X=kx(zi)+seite*(5.0+h*h*9.0+2.*h2);
      vec3 q=proj(vec3(X,-.85,zi)); if(q.z<1.2||q.z>t+.4) continue;
      vec3 o=proj(vec3(X,-.85+1.2+2.4*h11(slot*9.+float(j)),zi));
      float u=(p.y-q.y)/(o.y-q.y); if(u<0.||u>1.) continue;
      float breit=(o.y-q.y)*.24*(1.-u)*(.62+.38*fract(-u*8.+h*3.))*(.8+.4*vn(vec2(u*26.,slot+float(j)*7.)))+.0015*step(u,.2);
      float d=abs(p.x-mix(q.x,o.x,u))-breit;
      vec3 farbe=pDunkel*.22+pKalt*.018*(1.+2.*max(u-.3,0.))*(.6+.8*vn(p*420.));
      farbe=mix(farbe, himmel(vec3(rd.x,.01,rd.z)), 1.-exp(-q.z*.045));
      c=mix(c,farbe,smoothstep(AA*1.5,-AA*.5,d));
    }
  }
  regen(c,p,.3+.45*uEin);
  return c;
}

void main(){
  farben(); V=variante(5.);
  vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.);
  AA=1./uRes.y;
  vec3 c;
  if(V==0) c=asphalt(p);
  else if(V==1) c=stiefelszene(p);
  else if(V==2) c=unterfuehrung(p);
  else if(V==3) c=trommel(p);
  else c=gleisszene(p);
  // fog in front, swirl at the end of the unit
  float nb=fbm(p*vec2(1.3,2.6)+vec2(uBeat*.06,-uBeat*.02));
  c+=pKalt*(.05+.07*uEin)*smoothstep(.42,.82,nb)*exp(-abs(p.y+.05)*3.);
  c*=(V==0 ? 1.75 : V==1 ? 1.45 : V==2 ? 1.5 : V==3 ? 1.4 : 1.55)*(.9+.22*uEnergie);
  c=film(c);
  vec3 alt=texture(uVor, (vUv-.5)*(.994-.008*uEin)+.5).rgb;
  c=max(c, alt*(.45+.2*uEin));
  oFarbe=vec4(c,1.);
}
