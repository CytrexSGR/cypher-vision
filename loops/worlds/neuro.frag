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
// neuro: a web of nerves and liquid metal that speaks. Violet, acid green, chrome.
int V; float E, B, T;
vec2 BLICK; float PUP, CAMZ;
vec3 cVio, cGru, cChr;

float smin(float a,float b,float k){ float h=sat(0.5+0.5*(b-a)/k); return mix(b,a,h)-k*h*(1.0-h); }
float kugel(vec3 p, float r){ return length(p)-r; }
// cymatics: what the metal "says", one syllable per eighth
float silbe(){ return floor(B*2.0); }
float sprich(vec3 q){
  float s=silbe();
  float f=8.0+10.0*h11(mod(s,97.0)+uSeed);
  float huell=sin(PI*fract(B*2.0));
  float a=acos(clamp(-q.z/max(length(q),1e-3),-1.0,1.0));
  return sin(a*f-B*9.0)*exp(-a*1.6)*huell*(0.02+0.09*uMid)*(0.35+E);
}
float nerven(vec3 p){
  vec3 q=p*1.35;
  q+=0.35*sin(q.yzx*0.9+B*0.12);
  float a=dot(sin(q),cos(q.zxy));
  float b=dot(sin(q*1.0+vec3(1.9,0.4,2.7)),cos(q.yzx*1.0));
  float dick=0.09+0.07*uBass*(0.5+0.5*sin(p.z*2.0-B*PI))+0.03*uKick;
  return (length(vec2(a,b))-dick)*0.34;
}
float szene(vec3 p){
  if(V==0){                         // the speaking core with processes
    float r=length(p);
    float d=r-(1.15+0.08*uKick);
    d-=0.16*uBass*sin(p.x*2.6+B*1.3)*sin(p.y*2.9-B*1.1)*sin(p.z*2.3+B*0.7)+0.05*sin(p.x*5.0+T)*sin(p.y*4.0-T*0.7);
    d-=sprich(p);
    // mouth
    vec3 m=p-vec3(0.0,-0.28,-1.15);
    float auf=(0.05+0.24*uMid*sin(PI*fract(B*2.0)));
    m.y+=0.03*sin(m.x*14.0+B*6.0);
    float mund=(length(m/vec3(0.55,auf,0.42))-1.0)*min(auf,0.42);
    d=-smin(-d,mund,0.2);
    // processes: cells in angular space
    vec3 q=p; q.xy*=rot(B*0.025);
    float n=7.0;
    float a=atan(q.y,q.x); float i=floor(a/TAU*n+0.5);
    q.xy*=rot(i*TAU/n);
    float x=q.x;
    float wy=sin(x*1.9-B*0.9+i*2.3)*0.28*sat(x-1.0)+sin(x*4.3+i)*0.07*sat(x-1.0);
    float wz=sin(x*1.4-B*0.6+i*4.1)*0.45*sat(x-1.0)+(h11(i+uSeed)-0.3)*sat(x-1.0)*0.7;
    float dick=0.02+0.3*exp(-(x-0.9)*1.5)+0.045*exp(-pow(fract(x*0.35-B*0.5+h11(i))-0.5,2.0)*60.0)*sat((x-1.4)*2.0);
    float arm=max(length(q.yz-vec2(wy,wz))-dick, 0.7-x)*0.6;
    return smin(d*0.75,arm,0.35);
  } else if(V==1){                  // flight through the web
    float d=nerven(p);
    float gang=0.75-length(p.xy);
    return max(d,gang*0.5);
  } else if(V==2){                  // ferrofluid sea
    vec2 x=p.xz;
    float r=length(x);
    float h=0.14*sin(x.x*1.1+B*0.5)*sin(x.y*0.9-B*0.35)+0.05*sin(r*5.0-B*PI)*exp(-r*0.2)*(0.4+uBass);
    // spikes on a hexagonal grid
    vec2 g=vec2(0.62,1.074);
    vec2 a=mod(x,g)-g*0.5, b=mod(x-g*0.5,g)-g*0.5;
    vec2 c=dot(a,a)<dot(b,b)?a:b;
    float feld=exp(-r*r*(0.22-0.14*sat(uEin+E*0.3)))*(0.25+0.75*uBass+0.45*uKick);
    float s=max(0.0,1.0-length(c)/0.33);
    h+=s*s*s*1.25*feld;
    // the head rising from the sea
    float d=(p.y-h)*0.42;
    float steig=0.9+1.1*uEin;
    float k=length(p-vec3(0,steig+0.1*sin(B*PI*0.5),0.6))-0.75-0.05*uKick;
    k-=sprich(p-vec3(0,steig,0.6));
    return smin(d,k*0.8,0.55);
  } else if(V==3){                  // synapse
    float ab=2.1-0.35*sin(B*PI*0.25)-0.5*uEin;
    vec3 l=p-vec3(-ab,0.15*sin(B*0.4),0), r=p-vec3(ab,-0.15*sin(B*0.4),0);
    float wel=0.1*uBass*sin(p.x*4.0+B*2.0)*sin(p.y*4.0-B)*sin(p.z*4.0);
    float a=kugel(l,0.95+0.1*uKick)-sprich(l.zyx*vec3(1,1,-1))-wel;
    float b=kugel(r,0.95+0.1*uSnare)-sprich(r.zyx*vec3(-1,1,1))-wel;
    float d=min(a,b);
    for(int k=0;k<2;k++){           // dendrites outward
      vec3 o=k==0?l:r; o.x*=k==0?-1.0:1.0;
      o.yz*=rot(B*0.05*(k==0?1.0:-1.0));
      float w=atan(o.z,o.y); float i=floor(w/TAU*5.0+0.5); o.yz*=rot(i*TAU/5.0);
      float x=o.y;
      float wx=x*0.6*(0.3+h11(i+float(k)*7.0+uSeed))+0.18*sin(x*3.0-B*0.9+i)*sat(x-0.8);
      float dick=0.015+0.2*exp(-(x-0.8)*2.2);
      d=smin(d,max(length(vec2(o.x-wx*sat(x-0.6),o.z+0.12*sin(x*2.3+B*0.7)*sat(x-0.8)))-dick,max(0.6-x,x-3.4))*0.6,0.25);
    }
    for(int i=0;i<3;i++){           // messengers wander
      float fi=float(i);
      float ph=fract(B*0.25+fi/3.0);
      float x=mix(-ab,ab,mod(floor(B*0.25+fi/3.0),2.0)<0.5?ph:1.0-ph);
      vec3 c=vec3(x, 0.3*sin(ph*TAU+fi*2.0), 0.3*cos(ph*TAU*2.0+fi));
      d=smin(d,kugel(p-c,0.2+0.06*uHigh),0.6);
    }
    for(int i=0;i<3;i++){           // fibres
      float fi=float(i);
      float w=sat(1.0-p.x*p.x/(ab*ab));
      vec2 c=vec2(sin(p.x*1.7+fi*2.1+B*0.35),cos(p.x*1.3+fi*4.2-B*0.3))*0.65*w;
      d=smin(d,(max(length(p.yz-c)-0.035,abs(p.x)-ab))*0.7,0.2);
    }
    return d*0.8;
  } else if(V==4){                  // spine
    vec3 q=p; q.x-=0.45*sin(p.z*TAU/8.8); q.y-=0.25*cos(p.z*TAU/8.8);
    float i=floor(q.z/1.1+0.5); float z=q.z-i*1.1;
    float rad=length(q.xy);
    float d=max(rad-(0.52+1.6*z*z),abs(z)-0.3)-0.07;
    vec3 a=vec3(abs(q.x),q.y,z);
    vec3 s0=vec3(0,0.4,0), s1=vec3(0,1.35+0.12*uBass*sin(i*0.9+B*PI*0.5),-0.34);
    vec3 pa=a-s0, ba=s1-s0; float h=sat(dot(pa,ba)/dot(ba,ba));
    d=smin(d,length((pa-ba*h)*vec3(1.6,1.0,1.0))-(0.22-0.1*h),0.18);
    s0=vec3(0.4,0.1,0); s1=vec3(1.2+0.1*uKick,0.35,-0.3);
    pa=a-s0; ba=s1-s0; h=sat(dot(pa,ba)/dot(ba,ba));
    d=smin(d,length(pa-ba*h)-(0.16-0.07*h),0.15);
    d=smin(d,length(a-s1)-0.13,0.08);
    d=min(d,max(rad-0.3,abs(abs(z)-0.55)-0.2));
    vec3 n=q; n.xy*=rot(q.z*TAU/4.4+B*0.1);
    float w=atan(n.y,n.x); float k=floor(w/TAU*3.0+0.5); n.xy*=rot(k*TAU/3.0);
    d=smin(d,(length(n.xy-vec2(1.75,0))-0.035-0.006*max(q.z-CAMZ-2.0,0.0)-0.03*exp(-pow(fract(q.z*0.3-B*0.5+k*0.33)-0.5,2.0)*60.0))*0.7,0.12);
    return d*0.75;
  } else {                          // eye of metal
    float r=length(p);
    vec3 e=p; e.xz*=rot(BLICK.x); e.yz*=rot(BLICK.y);
    float rho=length(e.xy);
    float ball=r-1.3;
    if(e.z<0.0){
      ball=max(ball,0.92-length(e-vec3(0,0,-1.75)));                       // shell of the iris
      float a=atan(e.y,e.x)/TAU*16.0+rho*2.2+B*0.06;
      ball-=0.03*smoothstep(0.0,0.75,fract(a))*smoothstep(1.0,0.82,fract(a))*smoothstep(PUP,PUP+0.15,rho)*smoothstep(0.82,0.66,rho);
      ball=min(ball,length(vec2(rho-0.8,e.z+1.04))-0.055);
    }
    float h=(0.86-0.4*uSnare)*max(0.0,1.0-p.x*p.x*0.36);
    float lid=max(abs(r-1.45)-0.09, h-abs(p.y-0.05*p.x))*0.8;
    float d=min(ball*0.7,lid);
    d=smin(d,length(vec2(r-1.55,abs(p.y-0.05*p.x)-h-0.05))*0.8-0.1,0.1);
    float w=atan(p.y,p.x); float n=13.0; float i=floor(w/TAU*n+0.5);
    vec3 q=p; q.xy*=rot(i*TAU/n);
    float x=q.x; float aus=sat(x-1.6);
    float wy=sin(x*2.3-B*0.8+i*1.7)*0.2*aus, wz=0.3+sin(x*1.6-B*0.5+i*3.1)*0.35*aus;
    float dick=0.05+0.14*exp(-(x-1.55)*1.6);
    d=smin(d,max(length(q.yz-vec2(wy,wz))-dick,1.55-x)*0.6,0.22);
    return d;
  }
}
vec3 normale(vec3 p){
  vec2 k=vec2(1,-1); float h=0.005;
  return normalize(k.xyy*szene(p+k.xyy*h)+k.yyx*szene(p+k.yyx*h)+k.yxy*szene(p+k.yxy*h)+k.xxx*szene(p+k.xxx*h));
}
// light studio all around: what the chrome reflects
vec3 umgebung(vec3 d){
  float a=atan(d.x,-d.z), y=d.y;
  float dreh=B*0.04+uSeed;
  vec3 c=vec3(0.004,0.002,0.009)+cVio*0.05*sat(0.6-y);
  float n=noise(vec2(a*2.2+dreh,y*3.0))*0.6+noise(vec2(a*5.0-dreh,y*7.0))*0.4;
  c+=cVio*smoothstep(0.45,0.85,n)*0.35;
  // large soft boxes
  c+=cVio*2.2*smoothstep(0.55,0.1,abs(a+1.5))*smoothstep(0.55,0.2,abs(y-0.15));
  c+=cGru*(1.4+1.6*uKick)*smoothstep(0.16,0.03,abs(a-1.9))*smoothstep(0.8,0.3,abs(y));
  c+=cChr*1.6*smoothstep(0.12,0.02,abs(y-0.78+0.06*sin(a*3.0+dreh)));
  c+=cGru*0.5*smoothstep(0.05,0.0,abs(y+0.45))*(0.5+0.5*sin(a*7.0-B*PI*0.5));
  c+=cChr*(0.5+1.5*uSnare)*smoothstep(0.1,0.0,abs(a-0.55))*smoothstep(0.6,0.2,abs(y-0.2));
  if(uClipAn>0.0){
    vec2 uv=vec2((abs(a)<2.0?a:a-sign(a)*PI)/1.4, y/0.8)+0.5;
    if(uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0){
      vec3 k=clipbild(uv);
      float l=dot(k,vec3(0.3,0.6,0.1));
      vec3 duo=mix(cVio*0.08,cVio,smoothstep(0.03,0.3,l))+cGru*smoothstep(0.3,0.6,l)+vec3(1.0)*smoothstep(0.65,0.95,l);
      float m=smoothstep(0.0,0.2,uv.x)*smoothstep(1.0,0.8,uv.x)*smoothstep(0.0,0.15,uv.y)*smoothstep(1.0,0.85,uv.y);
      c=mix(c,mix(duo,k,0.3)*1.2,m*uClipAn);
    }
  }
  return c;
}
// far web as background (flat, two depths)
vec3 fern(vec2 uv){
  vec3 c=vec3(0.0);
  for(int l=0;l<2;l++){
    float fl=float(l);
    vec2 p=uv*(3.0+fl*3.5)+vec2(fl*7.3+uSeed, B*0.015*(fl+1.0));
    p+=vec2(noise(p*1.3+T*0.1),noise(p*1.3+9.0-T*0.08))*0.7;
    vec2 i=floor(p), f=fract(p);
    float d1=9.0, d2=9.0, id=0.0;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
      vec2 g=vec2(x,y); float h=h21(i+g);
      vec2 o=g+vec2(h,h21(i+g+31.7))-f;
      float d=dot(o,o);
      if(d<d1){ d2=d1; d1=d; id=h; } else if(d<d2) d2=d;
    }
    float kante=sqrt(d2)-sqrt(d1);
    float faden=smoothstep(0.045,0.0,kante);
    float puls=exp(-pow(fract(sqrt(d1)*0.9-B*0.5+id)-0.5,2.0)*50.0);
    c+=cVio*faden*(0.05+0.1*E)*(1.0-fl*0.4)+cGru*faden*puls*(0.1+0.5*E+0.4*uHigh)*(1.0-fl*0.4);
    c+=cGru*exp(-d1*120.0)*step(0.75,id)*(0.1+0.6*uHigh);
  }
  return c*smoothstep(0.05,0.8,length(uv));
}
vec3 bild(vec2 FC){
  V=variante(6); E=uEnergie; B=uBeat; T=uT;
  float S0=fahrt(B,E);
  { float k=floor(B/4.0), g=smoothstep(0.0,0.45,fract(B/4.0)*4.0);
    BLICK=mix(vec2(h11(mod(k-1.0,97.0)+uSeed),h11(mod(k-1.0,89.0)+9.0)),vec2(h11(mod(k,97.0)+uSeed),h11(mod(k,89.0)+9.0)),g);
    BLICK=(BLICK-0.5)*vec2(0.55,0.35); }
  PUP=0.2+0.1*uKick+0.05*uBass+0.04*sin(S0*0.3);
  cVio=farbe(vec3(0.54,0.24,1.0)); cGru=farbe(vec3(0.55,1.0,0.18)); cChr=farbe(vec3(0.79,0.82,0.86));
  vec2 uv=(FC-0.5*uRes)/uRes.y;
  float seite=h11(uSeed)<0.5?-1.0:1.0;
  vec3 ro,ta; float brenn=1.6; float roll=0.0;
  if(V==0){ float a=seite*(0.55-1.0*uEin+0.22*sin(S0*0.07)); float d=mix(4.4,6.2,uEin)+(1.0-E)*1.3;
    ro=vec3(sin(a)*d,0.8*sin(uEin*PI)-0.3,-cos(a)*d); ta=vec3(-seite*0.35*(1.0-uEin),0,0); }
  else if(V==1){ float z=S0*0.2+h11(uSeed)*40.0; ro=vec3(0.15*sin(z*0.7),0.15*cos(z*0.5),z); ta=ro+vec3(0.3*sin(z*0.3)*seite,0.2*cos(z*0.23),1.0); brenn=0.95; roll=z*0.12*seite; }
  else if(V==2){ float a=seite*(-0.5+1.1*uEin+0.25*sin(S0*0.045)); float d=mix(6.8,5.0,uEin)+(1.0-E);
    ro=vec3(sin(a)*d,mix(1.3,3.6,uEin),-cos(a)*d+0.3); ta=vec3(0,0.85,0.4); brenn=1.55; }
  else if(V==3){ float a=seite*(0.75-1.3*uEin+0.2*sin(S0*0.09)); float d=mix(4.9,6.4,uEin)+(1.0-E)*0.9;
    ro=vec3(sin(a)*d,1.0*sin(uEin*PI),-cos(a)*d); ta=vec3(0); brenn=1.55; }
  else if(V==4){ float z=mod(S0*0.14,281.6);
    ro=vec3(seite*(3.3-0.9*uEin),1.9-0.9*uEin+0.3*sin(S0*0.05),z); ta=ro+vec3(-seite*0.85,-0.45,1.0); brenn=1.5; CAMZ=z; }
  else { float a=seite*(0.5-0.9*uEin)+0.18*sin(S0*0.05); float d=mix(5.6,3.5,uEin)+(1.0-E)*1.2+0.25*sin(S0*0.11);
    ro=vec3(sin(a)*d,0.5*sin(S0*0.037),-cos(a)*d); ta=vec3(0); brenn=1.65; }
  vec3 f=normalize(ta-ro), r=normalize(cross(vec3(0,1,0),f)), u=cross(f,r);
  vec2 q=rot(roll)*uv;
  vec3 rd=normalize(f*brenn+r*q.x+u*q.y);
  float t= V==1?0.15:0.0; float nah=9.0; float treffer=0.0; float glut=0.0;
  float weit= V==1?11.0:(V==2?22.0:(V==4?13.0:14.0));
  for(int i=0;i<60;i++){
    float d=szene(ro+rd*t);
    if(d<0.0012*t+0.0008){ treffer=1.0; break; }
    nah=min(nah,d/(t+0.1));
    glut+=exp(-max(d,0.0)*14.0)*0.018;
    t+=d;
    if(t>weit) break;
  }
  if(treffer<0.5 && t<weit && szene(ro+rd*t)<0.04) treffer=1.0;
  vec3 hg=vec3(0.003,0.001,0.007)+cVio*0.03*exp(-dot(uv,uv)*2.0)*(0.5+E);
  if(V!=2) hg+=fern(uv)*(V==1?0.6:1.0);
  else hg+=cVio*0.22*exp(-abs(rd.y)*9.0)+cGru*0.1*exp(-abs(rd.y-0.02)*40.0)*(0.3+uBass)+fern(uv)*0.5*smoothstep(0.0,0.2,rd.y);
  vec3 c=hg;
  if(treffer>0.5){
    vec3 p=ro+rd*t; vec3 n=normale(p); vec3 rf=reflect(rd,n);
    float fres=pow(1.0-sat(-dot(n,rd)),4.0);
    float ao=sat(0.4+2.2*szene(p+n*0.3));
    vec3 sp=umgebung(rf);
    c=sp*mix(cChr*0.75,vec3(1.0),fres)*ao;
    c+=mix(cVio,cGru,sat(n.y*0.5+0.5+0.3*sin(p.x*2.0)))*fres*0.35;
    c+=cVio*0.012;
    if(V==1){
      // impulses run through the nerves
      float lauf=fract(p.z*0.22+0.13*sin(p.x*2.0+p.y*3.0)-B*0.5);
      float puls=exp(-pow(lauf-0.5,2.0)*120.0);
      c+=cGru*puls*(0.5+1.6*E+uKick)*0.9;
      c*=exp(-t*t*0.022);
      c=mix(c,hg+cVio*0.025,smoothstep(4.0,11.0,t));
    }
    if(V==0){
      float tief=sat(1.0-length((p-vec3(0,-0.28,-0.95))/vec3(0.55,0.35,0.5)));
      vec3 schlund=cGru*(0.02+1.3*uMid*sin(PI*fract(B*2.0)))*pow(sat(tief*1.25),2.5);
      float innen=smoothstep(0.0,0.25,tief)*smoothstep(1.2,1.1,length(p)+0.1);
      c=mix(c,c*0.12+schlund,innen);
      float x=length(p);
      c+=cGru*exp(-pow(fract(x*0.35-B*0.5)-0.5,2.0)*90.0)*smoothstep(1.5,2.2,x)*(0.15+0.8*E);
    }
    if(uClipAn>0.0){
      // the face surfacing in the metal
      vec2 kv=uv*vec2(0.5625,1.0)*(V==1?0.85:(V==5?1.5:1.05))+0.5+n.xy*vec2(0.07,0.1);
      vec3 k=clipbild(kv); float l=dot(k,vec3(0.3,0.6,0.1));
      vec3 duo=mix(cVio*0.02,cVio*0.8,smoothstep(0.02,0.3,l))+cGru*0.9*smoothstep(0.3,0.65,l)+cChr*smoothstep(0.65,0.95,l);
      float rand_=smoothstep(0.62,0.3,length((kv-0.5)*vec2(1.2,1.0)));
      float blick=sat(-dot(n,rd));
      c=mix(c,duo*(0.45+0.6*blick)+c*0.45,uClipAn*rand_*0.75*(0.3+0.7*blick));
    }
    if(V==2) c=mix(c,hg,1.0-exp(-t*t*0.004));
    if(V==4){
      float zz=fract(p.z/1.1+0.5); float spalt=exp(-pow((zz-0.5)*7.0,2.0))*smoothstep(0.9,0.3,length(p.xy));
      float lauf=exp(-pow(fract(p.z/8.8-B*0.25)-0.5,2.0)*60.0);
      c+=cGru*spalt*(0.15+1.4*lauf+0.6*uKick)*(0.4+E);
      c=mix(c,hg,max(1.0-exp(-t*t*0.014),smoothstep(6.0,12.0,t)));
    }
    if(V==5){
      vec3 e=p; e.xz*=rot(BLICK.x); e.yz*=rot(BLICK.y);
      float rho=length(e.xy);
      if(e.z<0.0 && length(p)<1.36){
        float iris=smoothstep(0.82,0.74,rho)*smoothstep(PUP,PUP+0.05,rho);
        float a=atan(e.y,e.x);
        float faser=noise(vec2(a*14.0,rho*3.0-B*0.25));
        c=mix(c,c*0.55+mix(cGru,cVio,smoothstep(0.3,0.7,rho+0.2*faser))*faser*faser*(0.35+0.9*uMid+0.5*E),iris*0.8);
        c+=cGru*exp(-abs(rho-PUP)*30.0)*(0.25+1.2*uKick)*(0.4+E);
        c=mix(c,c*0.06,smoothstep(PUP+0.02,PUP-0.02,rho));
      }
    }
  }
  c+=cGru*glut*(V==1?0.12:0.05)*(0.3+E+uKick)*(treffer>0.5?0.4:1.0);
  // sparks at the synapses
  for(int i=0;i<2;i++){
    float fi=float(i);
    vec2 g=uv*(7.0+fi*8.0)+vec2(T*0.1,-T*0.07)*(1.0+fi);
    vec2 id=floor(g); vec3 h=h31(h21(id+fi*23.0)*431.0);
    float d=length(fract(g)-0.25-0.5*h.xy);
    float fl=pow(0.5+0.5*sin(T*(4.0+6.0*h.x)+h.z*40.0),3.0);
    c+=mix(cGru,cVio,h.y)*exp(-d*d*700.0)*step(0.8,h.z)*fl*(0.2+1.6*uHigh)*E;
  }
  c*=0.7+0.3*E+0.12*uKick;
  vec3 o=film(c*1.15);
  return o;
}
void main(){
  vec3 o=0.5*(bild(gl_FragCoord.xy+vec2(-0.25,-0.22))+bild(gl_FragCoord.xy+vec2(0.25,0.22)));
  if(variante(6)==4)                // thin vortex rims: three samples
    o=(2.0*o+bild(gl_FragCoord.xy+vec2(0.3,-0.3)))/3.0;
  oFarbe=vec4(nachzug(o,vec2(0.5,0.5),variante(6)==1?0.025:0.01,variante(6)==1?0.45+0.25*uEnergie:(variante(6)==5?0.15:0.25+0.25*uEnergie)),1.0);
}
