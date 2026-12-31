#version 330 core
in vec2 vUv;
out vec4 oFarbe;
uniform vec2 uRes;
uniform float uT, uBeat, uBar;
uniform float uKick, uSnare, uBass, uMid, uHigh, uLoud;
uniform float uEin, uEnergie, uSeed;
uniform vec3 uPal[4];
uniform sampler2D uClip;
uniform float uClipAn;
uniform sampler2D uVor;
//#include tx
uniform sampler2D tx_rock_moss_c, tx_rock_moss_n, tx_rock_moss_o;
uniform sampler2D tx_concrete_raw_c, tx_concrete_raw_n, tx_concrete_raw_o;
uniform sampler2D tx_concrete_wet_c, tx_concrete_wet_n, tx_concrete_wet_o;
#define PI 3.14159265
#define TAU 6.2831853
float sat(float x){ return clamp(x,0.0,1.0); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
float h11(float p){ p=fract(p*0.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 h31(float p){ vec3 q=fract(vec3(p)*vec3(0.1031,0.1030,0.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=0.5; } return s; }
// path in quarter beats: continuous integral over uBeat, with energy it pushes on the kicks (1 and 3+) and every 32-beat phrase
float fahrt(float b, float e){
  float m=mod(b,4.0);
  float stoss=floor(b/4.0)*4.0+2.0*(smoothstep(0.0,0.7,m)+smoothstep(2.5,3.2,m));
  float phrase=floor(b/32.0)+smoothstep(0.0,4.0,mod(b,32.0));
  return mix(b,stoss,0.65*e)+5.0*e*phrase;
}
// variant 0..n-1 from uSeed
int variante(int n){ return int(floor(fract(uSeed*7.31+0.13)*float(n))); }
// colour of the world: nearest entry of uPal (order does not matter), else its own hue. Result is linear.
vec3 farbe(vec3 ziel){
  vec3 best=ziel; float d=9.0;
  for(int i=0;i<4;i++){ float e=distance(uPal[i],ziel); if(e<d){ d=e; best=uPal[i]; } }
  return pow(mix(ziel,best,0.85*smoothstep(0.75,0.25,d)),vec3(2.2));
}
// lifted shadows: the night clips are dark
vec3 clipbild(vec2 uv){ return pow(min(texture(uClip,clamp(uv,0.001,0.999)).rgb*1.12,1.0),vec3(1.75)); }
// film output: soft shoulder, vignette, grain, gamma
vec3 film(vec3 c){
  c=max(c,0.0);
  c=(c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14);
  c=pow(clamp(c,0.0,1.0),vec3(1.0/2.2));
  vec2 q=vUv-0.5; c*=1.0-0.55*dot(q,q)*(1.3-0.4*uEnergie);
  c+=(h21(gl_FragCoord.xy+fract(uT*7.13)*311.0)-0.5)*0.018;
  return c;
}
// trail: only max with the damped previous frame, can never build up
vec3 nachzug(vec3 c, vec2 zentrum, float zoom, float halt){
  vec2 v=(vUv-zentrum)*(1.0-zoom)+zentrum;
  vec3 alt=texture(uVor,clamp(v,0.0,1.0)).rgb;
  return clamp(max(c,alt*halt-0.012),0.0,1.0);
}
// tief (deep): monoliths over black water. Black and ice blue, few lines, very slow.
int V; float E, B, T;
vec3 cEis, cBla, cNac;
vec3 LICHT;   // direction of the light on the horizon

struct Treffer { float t; vec3 n; vec3 q; vec3 h; float id; mat3 M; };

void quader(vec3 ro, vec3 rd, vec3 c, vec3 h, mat3 M, float id, inout Treffer tr){
  vec3 o=M*(ro-c), d=M*rd;
  vec3 inv=1.0/(d+vec3(equal(d,vec3(0.0)))*1e-5);
  vec3 a=(-h-o)*inv, b=(h-o)*inv;
  vec3 mn=min(a,b), mx=max(a,b);
  float tn=max(mn.x,max(mn.y,mn.z)), tf=min(mx.x,min(mx.y,mx.z));
  if(tn>tf||tn<0.0||tn>tr.t) return;
  vec3 nl=-sign(d)*step(mn.yzx,mn.xyz)*step(mn.zxy,mn.xyz);
  tr.t=tn; tr.n=nl*M; tr.q=o+d*tn; tr.h=h; tr.id=id; tr.M=M;
}
mat3 drehY(float a){ float c=cos(a),s=sin(a); return mat3(c,0,s, 0,1,0, -s,0,c); }
mat3 drehZ(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }

float WEG;
vec3 stufe(float j){ return vec3(1.2*sin(j*0.17+uSeed)*smoothstep(3.0,14.0,j), 0.15+0.55*j, 1.0+1.35*j); }
Treffer trace(vec3 ro, vec3 rd){
  Treffer tr; tr.t=400.0; tr.id=-1.0; tr.n=vec3(0); tr.q=vec3(0); tr.h=vec3(1); tr.M=mat3(1.0);
  if(V==0){                         // avenue
    float gr=14.0; float i0=floor(ro.z/gr);
    for(int k=0;k<9;k++){
      float i=i0+float(k);
      for(int s=0;s<2;s++){
        float sn=s==0?-1.0:1.0;
        vec3 h=h31(i*7.0+float(s)*3.0+floor(uSeed));
        float hh=6.0+12.0*h.x;
        quader(ro,rd,vec3(sn*(8.5+3.0*h.y),hh-0.5,i*gr+(s==0?0.0:5.0)),vec3(1.3+1.2*h.z,hh,1.1),drehY((h.y-0.5)*0.5),i*2.0+float(s),tr);
      }
    }
  } else if(V==1){                  // the one
    quader(ro,rd,vec3(0,13.0,30.0),vec3(6.0,13.4,1.6),drehY(0.14*sin(B*0.015+uSeed)),0.0,tr);
    for(int k=0;k<8;k++){
      float fi=float(k); float s=mod(fi,2.0)*2.0-1.0;
      vec3 h=h31(fi*11.0+floor(uSeed));
      float hh=1.5+4.0*h.x;
      quader(ro,rd,vec3(s*(11.0+fi*3.2),hh-0.4,34.0+22.0*h.y-fi),vec3(0.7+h.z,hh,0.7),drehY(h.z),1.0+fi,tr);
    }
  } else if(V==2){                  // floating slabs
    for(int k=0;k<11;k++){
      float fi=float(k);
      vec3 h=h31(fi*5.3+floor(uSeed));
      vec3 c=vec3((h.x-0.5)*70.0, 4.0+h.y*16.0+sin(B*0.05+fi)*1.2, 26.0+fi*7.5);
      if(k==0) c=vec3(3.5,8.0+sin(B*0.05)*0.8,24.0);
      vec3 g=vec3(1.0+3.5*h.z,3.0+5.0*h.x,0.5+0.5*h.y);
      quader(ro,rd,c,g,drehY(B*0.012*(h.z-0.5)*3.0+h.y*3.0)*drehZ((h.x-0.5)*0.9+0.12*sin(B*0.03+fi*2.0)),fi,tr);
    }
  } else if(V==3){                  // circle of towers
    for(int k=0;k<11;k++){
      float fi=float(k); float a=fi/11.0*TAU+0.2;
      vec3 h=h31(fi*3.1+floor(uSeed));
      float hh=14.0+14.0*h.x;
      quader(ro,rd,vec3(sin(a)*(18.0+5.0*h.y),hh-0.5,cos(a)*(18.0+5.0*h.y)),vec3(1.6+1.6*h.z,hh,1.0),drehY(-a),fi,tr);
    }
  } else if(V==4){                  // stairs into nothing
    float k0=floor(WEG), fr=fract(WEG);
    for(int k=0;k<34;k++){
      float j=float(k)-fr;
      float halb=2.6*(1.0-smoothstep(16.0,34.0,j));
      if(halb<0.05) break;
      quader(ro,rd,stufe(j),vec3(halb,0.12,0.55),mat3(1.0),mod(float(k)+k0,97.0),tr);
    }
    quader(ro,rd,vec3(-9.0,15.0,85.0),vec3(1.4,19.0,1.0),mat3(1.0),101.0,tr);     // gate at the end of the stairs
    quader(ro,rd,vec3(9.0,15.0,85.0),vec3(1.4,19.0,1.0),mat3(1.0),102.0,tr);
    quader(ro,rd,vec3(0,35.0,85.0),vec3(12.5,1.3,1.1),mat3(1.0),103.0,tr);
    for(int k=0;k<6;k++){
      float fi=float(k); float s=mod(fi,2.0)*2.0-1.0; vec3 h=h31(fi*9.0+floor(uSeed));
      float hh=7.0+9.0*h.x;
      quader(ro,rd,vec3(s*(13.0+4.0*h.y+fi*2.0),hh-0.5,20.0+fi*9.0),vec3(1.0+h.z,hh,1.0),drehY(h.z),200.0+fi,tr);
    }
  } else {                          // gates above the water
    float gr=10.0; float k0=floor(WEG/gr), fr=WEG/gr-k0;
    for(int k=0;k<8;k++){
      float z=(float(k)+1.0-fr)*gr; float id=mod(float(k)+k0,97.0);
      vec3 h=h31(id*5.7+floor(uSeed));
      mat3 M=drehZ((h.x-0.5)*0.16);
      float w=5.0+3.0*h.y, hoch=6.5+4.0*h.z;
      for(int s=0;s<2;s++){ float sn=s==0?-1.0:1.0;
        quader(ro,rd,vec3(sn*w,hoch-0.5,z),vec3(0.75,hoch,0.6),M,id*3.0+float(s),tr); }
      quader(ro,rd,vec3(0,2.0*hoch-0.2,z),vec3(w+1.4,0.7,0.65),M,id*3.0+2.0,tr);
    }
    quader(ro,rd,vec3(0,9.0,95.0),vec3(10.0,9.0,0.6),mat3(1.0),400.0,tr);
  }
  return tr;
}
vec3 himmel(vec3 ro, vec3 rd){
  float y=max(rd.y,0.0);
  float az=sat(dot(normalize(vec3(rd.x,0.001,rd.z)),normalize(vec3(LICHT.x,0.0,LICHT.z))));
  vec3 c=cNac*0.8+cBla*0.11*exp(-y*2.6)+cBla*0.018;
  float glut=(0.35+0.65*E)*(0.85+0.3*uBass);
  c+=cBla*exp(-y*11.0)*(0.12+0.55*pow(az,5.0))*glut;
  c+=cEis*exp(-y*34.0)*pow(az,14.0)*0.55*glut;
  // thin bands of cloud
  c+=cBla*pow(fbm(vec2(rd.x/(y+0.12)*1.2+T*0.008,y*26.0)),3.0)*0.16*exp(-y*6.0);
  if(V==3) c+=cBla*pow(fbm(rd.xz/(y+0.3)*2.2+vec2(T*0.01,uSeed)),3.0)*1.1*smoothstep(0.1,0.9,y)*glut;
  // a ring in the sky
  vec3 m = V==3 ? normalize(vec3(0.05,1.0,0.3)) : normalize(vec3(V==1?0.0:LICHT.x,V==1?0.5:0.36,1.0));
  float w=acos(clamp(dot(rd,m),-1.0,1.0));
  float R= V==1 ? 0.40 : (V==3?0.34:0.13);
  float d=abs(w-R);
  vec3 tg=normalize(cross(m,vec3(0,1,0.001))), bt=cross(m,tg);
  float ph=atan(dot(rd,bt),dot(rd,tg));
  float bogen=0.25+0.75*pow(0.5+0.5*cos(ph-B*0.05-uSeed),2.0);
  float an=smoothstep(0.0,0.3,uEin+0.15);
  c+=cEis*an*bogen*(0.0000025/(d*d+0.000003)*0.8+0.012*exp(-d*30.0))*(0.6+0.8*uKick+0.3*E);
  if(w<R) c*=1.0-0.65*smoothstep(R,R*0.9,w);
  // stars
  vec2 sp=vec2(atan(rd.x,rd.z),rd.y)*170.0;
  float st=h21(floor(sp));
  c+=cEis*step(0.9965,st)*smoothstep(0.45,0.1,length(fract(sp)-0.5))*y*(0.25+0.9*uHigh*fract(st*91.0));
  return c;
}
vec3 stein(vec3 ro, vec3 rd, Treffer tr){
  vec3 p=ro+rd*tr.t;
  vec3 n=tr.n;
  // surface in box space: stone with relief, block joints, wet base
  vec3 ln=normalize(tr.M*n), ld=tr.M*rd, dx, dy;
  txGrad(ld,tr.t,ln,dx,dy);
  vec3 tp=tr.q+vec3(h11(tr.id)*7.0, h11(tr.id+3.0)*5.0, h11(tr.id+9.0)*3.0);
  bool glatt = V==4 || V==5;                       // steps and gates: dressed concrete, else rock
  Mat m;
  if(glatt) m=txMat(tx_concrete_raw_c,tx_concrete_raw_n,tx_concrete_raw_o,tp,ln,dx,dy,V==4?1.4:2.6);
  else      m=txMat(tx_rock_moss_c,tx_rock_moss_n,tx_rock_moss_o,tp*vec3(1.0,0.7,1.0),ln,dx*vec3(1.0,0.7,1.0),dy*vec3(1.0,0.7,1.0),3.6);
  vec3 nm=normalize(m.n*tr.M);
  float rau=m.rau;
  float nass=smoothstep(2.6,0.2,p.y+(m.det-1.0)*1.4);
  rau=mix(rau*0.8,0.18,nass);
  // block joints
  float fu=1.0;
  if(abs(ln.y)<0.5){
    float lage=p.y/1.9+h11(tr.id+5.0); float brq=(abs(ln.x)>0.5?tr.q.z:tr.q.x)/2.6+0.5*mod(floor(lage),2.0);
    float w=tr.t*uPix;
    fu=smoothstep(0.012,0.03+w,abs(fract(lage+0.5)-0.5)) * smoothstep(0.008,0.022+w*0.5,abs(fract(brq+0.5)-0.5));
    fu=mix(fu,0.97,smoothstep(0.02,0.08,w));
  }
  float ton_=clamp(m.det,0.25,2.0)*(0.35+0.65*fu)*(1.0-0.5*nass)*mix(1.0,m.ao,0.7);
  vec3 c=cNac*0.25*ton_;
  float streif=sat(dot(n,LICHT));
  float kante_h=sat(1.0-(p.y)/24.0);
  vec3 fuell=normalize(vec3(-LICHT.x*2.2-0.35,0.55,-0.45));      // flat light from the camera side
  float df=sat(dot(nm,fuell)), ds=sat(dot(nm,LICHT));
  vec3 alb=vec3(ton_)*mix(vec3(1.0),m.alb/max(txLum(m.alb),0.03),0.3);
  c+=alb*cBla*(ds*(0.08+0.3*kante_h*kante_h) + df*0.14 + 0.018*(0.5+0.5*nm.y))*(0.5+E);
  vec3 hw=normalize(LICHT-rd);
  c+=cEis*pow(sat(dot(nm,hw)),mix(90.0,8.0,rau))*(1.0-rau)*(1.0-rau)*0.22*(0.5+E)*fu;
  c+=cBla*pow(sat(1.0+dot(rd,nm)),4.0)*0.12*(1.0-rau*0.6);        // grazing sky gleam
  // distance to the edge on the face that was hit
  vec3 r=tr.h-abs(tr.q);
  float e1=min(r.x,r.y), e2=max(min(r.y,r.z),-1.0);
  float kant=min(min(max(r.x,r.y),max(r.y,r.z)),max(r.x,r.z));
  float br=0.012+tr.t*0.0011;
  float linie=smoothstep(br*2.0,br*0.4,kant);
  c+=cEis*linie*(0.04+0.5*streif+0.15*uSnare)*(0.35+0.65*E);
  // light joint running from bottom to top on the kick
  float takt=fract(B*0.5+h11(tr.id)*0.0);
  float lauf=takt*34.0-2.0;
  float wahl=step(h11(tr.id*7.0+uSeed),0.3+0.5*uEin+0.3*E);
  c+=cEis*wahl*(0.0025/(pow((p.y-lauf)*0.7,2.0)/ (1.0+tr.t*0.02)+0.004)*0.16)*(1.0-takt)*(0.3+E+uKick);
  // standing vertical line in the face
  if(abs(tr.q.z)>tr.h.z-0.01 && h11(tr.id*3.0+uSeed+1.0)<0.55){
    float d=abs(tr.q.x-(h11(tr.id)-0.5)*tr.h.x*1.2);
    float oben=step(tr.q.y+tr.h.y, tr.h.y*2.0*sat(uEin*1.6+0.25));
    c+=cEis*oben*(smoothstep(br*2.0,0.0,d)*0.8+0.012*exp(-d*3.0))*(0.3+0.5*uBass+0.3*E);
  }
  // scan line on the snare
  float sc=abs(p.y-fract(B*0.25+0.1*tr.id)*30.0);
  c+=cBla*exp(-sc*2.5)*uSnare*0.25*streif;
  // clip as a window in the large face
  bool fenster = V==1 ? tr.id<0.5 : (V==0 ? mod(floor(tr.id*0.5)+mod(tr.id,2.0),3.0)<0.5 : (V==4 ? tr.id==100.0 : (V==5 ? tr.id==400.0 : true)));
  if(uClipAn>0.0 && abs(tr.q.z)>tr.h.z-0.01 && fenster){
    vec2 uv;
    if(V>3) uv=vec2(tr.q.x/(tr.h.x*2.0),tr.q.y/(tr.h.y*2.0))+0.5;
    else if(V==1) uv=(vec2(-sign(n.z)*tr.q.x,tr.q.y)-vec2(0.0,-3.5))/vec2(11.0,13.0)+0.5;
    else uv=vec2(-sign(n.z)*tr.q.x/(tr.h.x*2.0),(p.y-4.0)/(tr.h.x*3.2))+0.5;
    if(uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0){
      vec2 kuv=uv; if(V>3) kuv=uv; else if(V==1) kuv.x=(uv.x-0.5)*0.48+0.5; else kuv.x=(uv.x-0.5)*0.5+0.5;
      vec3 k=clipbild(kuv);
      float l=pow(dot(k,vec3(0.3,0.6,0.1)),0.7)*1.4;
      vec3 eis=mix(cBla*0.03,cBla*0.6,smoothstep(0.02,0.3,l))+cEis*smoothstep(0.25,0.85,l);
      float rand_=smoothstep(0.0,0.12,uv.x)*smoothstep(1.0,0.88,uv.x)*smoothstep(0.0,0.15,uv.y)*smoothstep(1.0,0.85,uv.y);
      c=mix(c,eis*(0.75+0.25*sin(p.y*22.0)),uClipAn*rand_*0.9);
    }
  }
  float nebel=1.0-exp(-tr.t*0.006);
  float az=pow(sat(dot(normalize(rd.xz),normalize(LICHT.xz))),5.0);
  c=mix(c,cBla*(0.02+0.2*az)*(0.4+0.6*E),nebel*exp(-max(p.y,0.0)*0.09));
  return c;
}
vec3 welt(vec3 ro, vec3 rd){
  Treffer tr=trace(ro,rd);
  if(tr.id<0.0) return himmel(ro,rd);
  return stein(ro,rd,tr);
}
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*sat(dot(pa,ba)/dot(ba,ba))); }
// the walker as a distant silhouette in profile, 0 = foot, +x = walking direction: long coat, boots, short hair, headphones around the neck
float kapsel(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h)-mix(ra,rb,h); }
float tri(vec2 p, vec2 a, vec2 b, vec2 c){
  vec2 e0=b-a,e1=c-b,e2=a-c, v0=p-a,v1=p-b,v2=p-c;
  vec2 q0=v0-e0*sat(dot(v0,e0)/dot(e0,e0)), q1=v1-e1*sat(dot(v1,e1)/dot(e1,e1)), q2=v2-e2*sat(dot(v2,e2)/dot(e2,e2));
  float s=sign(e0.x*e2.y-e0.y*e2.x);
  vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));
  return -sqrt(d.x)*sign(d.y);
}
float kopf(vec2 p){ float d=length(p-vec2(0.065,1.67))-0.095;
  d=min(d,kapsel(p,vec2(0.04,1.71),vec2(-0.045,1.64),0.095,0.055));     // shock of hair to the back
  d=min(d,kapsel(p,vec2(0.13,1.66),vec2(0.15,1.645),0.03,0.014)); return d; }
float figur(vec2 p){
  float ph=B*PI;                                 // one step per quarter beat
  p.y-=0.03*abs(sin(ph));
  float wind=0.05*sin(ph*0.5+p.y*3.0)+0.035*sin(T*2.3+p.y*7.0);
  float d=kopf(p);
  d=min(d,kapsel(p,vec2(0.03,1.46),vec2(0.05,1.6),0.042,0.04));
  d=min(d,kapsel(p,vec2(-0.02,1.44),vec2(0.09,1.46),0.048,0.048));      // headphones around the neck
  d=min(d,kapsel(p,vec2(0.02,1.34),vec2(-0.01,0.98),0.125,0.105));     // torso
  vec2 w=vec2(wind*sat(1.3-p.y),0.0);
  vec2 q=p+w;
  d=min(d,tri(q,vec2(0.08,1.08),vec2(-0.47,0.36),vec2(0.05,0.43))-0.025);   // coat tail blowing behind
  d=min(d,tri(q,vec2(0.09,1.08),vec2(-0.11,1.08),vec2(-0.47,0.36))-0.02);
  d=min(d,tri(q,vec2(0.06,1.1),vec2(0.05,0.43),vec2(0.17,0.5))-0.02);
  float s=sin(ph);
  for(float k=-1.0;k<=1.0;k+=2.0){
    float a=s*k;
    vec2 huefte=vec2(0.0,0.95), fuss=vec2(0.3*a,0.09+0.13*max(cos(ph)*k,0.0));
    vec2 knie=(huefte+fuss)*0.5+vec2(0.075,0.0);
    d=min(d,kapsel(p,huefte,knie,0.085,0.06));
    d=min(d,kapsel(p,knie,fuss,0.058,0.052));
    d=min(d,kapsel(p,fuss+vec2(-0.005,0.07),fuss+vec2(0.0,-0.02),0.068,0.072));
    d=min(d,kapsel(p,fuss+vec2(0.0,-0.035),fuss+vec2(0.12,-0.045),0.055,0.04));  // boot tip
  }
  float arm=0.2*s;
  d=min(d,kapsel(p,vec2(0.0,1.33),vec2(-0.05+arm*0.5,1.09),0.055,0.043));
  d=min(d,kapsel(p,vec2(-0.05+arm*0.5,1.09),vec2(arm,0.86),0.043,0.028));
  return d;
}
vec3 bild(vec2 FC){
  V=variante(6); E=uEnergie; B=uBeat; T=uT;
  float S0=fahrt(B,E); WEG=V==4?S0*0.2:S0*0.24;
  cEis=farbe(vec3(0.62,0.85,1.0)); cBla=farbe(vec3(0.17,0.37,0.54)); cNac=farbe(vec3(0.012,0.016,0.024));
  cNac=min(cNac,vec3(0.004,0.006,0.01));
  cBla*=1.6;
  vec2 uv=(FC-0.5*uRes)/uRes.y;
  float seite=h11(uSeed)<0.5?-1.0:1.0;
  vec3 ro,ta; float brenn=1.25;
  LICHT=normalize(vec3(seite*0.35,0.2,1.0));
  if(V==0){ float z=S0*0.12+floor(h11(uSeed)*9.0)*14.0;
    ro=vec3(seite*2.5*(1.0-uEin),mix(1.6,9.0,uEin*uEin),z); ta=ro+vec3(-seite*0.06,0.12-0.25*uEin,1.0); brenn=1.1; }
  else if(V==1){ ro=vec3(seite*(mix(9.0,-5.0,uEin)+2.5*sin(S0*0.025)),mix(1.3,3.5,uEin),mix(-8.0,6.0,uEin)); ta=vec3(0,9.5,30); brenn=1.2; }
  else if(V==2){ ro=vec3(seite*(-6.0+12.0*uEin+3.0*sin(S0*0.018)),3.0+4.0*(1.0-uEin),-2.0+uEin*6.0); ta=vec3(0,9.0,30); brenn=1.15; }
  else if(V==3){ float a=seite*(S0*0.006+uEin*1.2)+uSeed; ro=vec3(sin(a)*5.0,1.2+2.0*uEin,cos(a)*5.0); ta=vec3(-sin(a)*4.0,mix(15.0,6.0,uEin),-cos(a)*4.0); brenn=0.95;
    LICHT=normalize(vec3(-sin(a)+0.3,0.3,-cos(a))); }
  else if(V==4){ ro=vec3(seite*(4.8-3.2*uEin)+0.8*sin(S0*0.04),5.6+0.8*sin(S0*0.027),-4.5); ta=vec3(-seite*0.3,7.4,13.0); brenn=1.15; LICHT=normalize(vec3(seite*0.15,0.35,1.0)); }
  else { ro=vec3(1.6*seite*sin(S0*0.045),2.4+1.6*uEin+0.5*sin(S0*0.031),0.0); ta=vec3(0.0,6.0,26.0); brenn=1.05; LICHT=normalize(vec3(seite*0.12,0.2,1.0)); }
  vec3 f=normalize(ta-ro), r=normalize(cross(vec3(0,1,0),f)), u=cross(f,r);
  vec3 rd=normalize(f*brenn+r*uv.x+u*uv.y);
  uPix=1.0/(uRes.y*brenn);
  rd.y+=1e-4;

  Treffer tr=trace(ro,rd);
  float tw= rd.y<0.0 ? -ro.y/rd.y : 1e5;
  vec3 c; float tiefe;
  if(tw<tr.t && tw<1e4){
    vec3 p=ro+rd*tw; tiefe=tw;
    // ripples on the beat
    vec2 m=ro.xz+normalize(f.xz)*14.0;
    float rr=length(p.xz-m);
    float alt=fract(B*0.25);
    float ring=sin((rr-alt*45.0)*1.4)*exp(-pow((rr-alt*45.0)*0.35,2.0))*(1.0-alt);
    float wx=noise(p.xz*vec2(0.5,1.3)+T*0.12)-0.5, wz=noise(p.xz*vec2(0.6,1.5)-T*0.1+7.0)-0.5;
    float amp=(0.02+0.05*uBass)/(1.0+tw*0.04);
    vec2 g=vec2(wx,wz)*amp+normalize(p.xz-m)*ring*0.05*(0.3+E+uKick*0.5);
    vec3 n=normalize(vec3(g.x,1.0,g.y));
    vec3 rf=reflect(rd,n); rf.y=abs(rf.y);
    float fres=0.12+0.75*pow(1.0-sat(-rd.y),4.0);
    c=welt(p+vec3(0,0.001,0),rf)*fres+cNac*0.3;
    c+=cEis*abs(ring)*0.012*(0.3+E)*exp(-rr*0.04);
    c=mix(c,himmel(ro,normalize(vec3(rd.x,0.002,rd.z)))*0.7,1.0-exp(-tw*tw*0.00002));
  } else if(tr.id>=0.0){ c=stein(ro,rd,tr); tiefe=tr.t; }
  else { c=himmel(ro,rd); tiefe=1e4; }

  // the figure stands small in front of everything
  if(V<2 || V>=4){
    vec3 fp= V==0 ? vec3(0.6*sin(uSeed),0.0,ro.z+13.0) : vec3(seite*1.2,0.0,ro.z+mix(17.0,14.0,uEin));
    if(V==4) fp=stufe(8.0)+vec3(0.0,0.12,0.0);
    if(V==5) fp=vec3(-seite*0.9,0.0,mix(13.0,17.0,uEin));
    float dreh=-seite;                       // looking towards the light
    float ts=(fp.z-ro.z)/max(rd.z,0.01);
    if(rd.z>0.1){
      vec3 p=ro+rd*ts; vec2 q=vec2((p.x-fp.x)*dreh,p.y-fp.y)/(V==4?1.45:1.3);
      float weich=ts/(uRes.y*brenn*1.25)*1.2;
      float d=figur(q), ds=(V==4?1.0:figur(vec2(q.x,-q.y)+vec2(sin(q.y*14.0+T)*0.03,0.0)));
      if(ts<tiefe+0.1){
        c=mix(c,cNac*0.15,smoothstep(weich,-weich,d));
        // rim light only from the light side, silver hair
        float kante=smoothstep(weich,-weich,d)*smoothstep(-weich,weich,figur(q+vec2(-0.016,0.012)));
        c+=cEis*kante*0.22*(0.5+E+0.4*uKick);
        c+=cEis*0.2*smoothstep(weich,-weich,max(kopf(q-vec2(0.0,0.03*abs(sin(B*PI)))),1.665-q.y+0.3*(q.x-0.05)));
        c+=cBla*exp(-max(d,0.0)*7.0)*smoothstep(-weich,weich,d)*0.05;
      }
      if(p.y<0.0) c=mix(c,cNac*0.15,smoothstep(0.06,-0.04,ds)*0.75);
    }
  }
  // ground fog
  float hn=fbm(vec2(uv.x*2.5+T*0.02,uv.y*9.0));
  float hy=rd.y*60.0;
  c+=cBla*hn*hn*exp(-hy*hy*0.05)*0.14*(0.4+E);
  // drifting dust
  for(int i=0;i<3;i++){
    float fi=float(i);
    vec2 q=uv*(8.0+fi*9.0); q+=vec2(T*0.09*(fi+1.0)*seite, T*(0.05+0.2*E)+sin(q.x*0.6+fi)*0.3);
    vec2 id=floor(q); vec3 h=h31(h21(id+fi*31.0)*517.0);
    float d=length(fract(q)-0.25-0.5*h.xy);
    c+=cEis*smoothstep(0.05+0.03*h.z,0.0,d)*step(0.86,h.z)*(0.06+0.35*uHigh)*(0.3+0.7*E);
  }
  c*=0.85+0.3*E+0.1*uKick;
  vec3 o=film(c*(V==3?3.2:(V==0?3.4:(V==4?2.6:2.5)))*(1.45-0.45*E));
  return o;
}
void main(){
  vec3 o=0.5*(bild(gl_FragCoord.xy+vec2(-0.25,-0.22))+bild(gl_FragCoord.xy+vec2(0.25,0.22)));
  oFarbe=vec4(nachzug(o,vec2(0.5,0.45),0.003,0.4),1.0);
}
