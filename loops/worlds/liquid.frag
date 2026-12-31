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
// liquid: ink, silk, water. Rose, gold, blue.
int V; float E, B, T;
vec3 cRos, cGol, cBla;

// shock wave on the kick
vec2 welle(vec2 p, vec2 m){
  vec2 d=p-m; float r=length(d)+1e-4;
  float ph=fract(B*0.5);
  float w=exp(-pow((r-ph*1.6)*6.0,2.0))*(1.0-ph);
  return p-d/r*w*0.05*(0.3+E)+d/r*uKick*0.035*exp(-r*2.0);
}
// warped noise: x = density, y/z = colour keys
vec3 fluss(vec2 p){
  float t=fahrt(B,E)*0.045;
  vec2 q=vec2(fbm(p+vec2(0.0,t)), fbm(p+vec2(5.2,1.3-t)));
  vec2 r=vec2(fbm(p+(2.2+1.4*uBass)*q+vec2(1.7,9.2)+t*1.3), fbm(p+(2.2+1.4*uBass)*q+vec2(8.3,2.8)-t));
  return vec3(fbm(p+2.6*r), q.x, r.y);
}
vec3 wasser(vec2 p){
  float h=sat(p.y+0.55);
  vec3 c=mix(cBla*0.008,cBla*0.14,h*h);
  // light rays from above
  vec2 s=p-vec2(0.35*sin(uSeed),0.95);
  float a=atan(s.x,-s.y);
  float str=noise(vec2(a*11.0+T*0.13,uSeed))*noise(vec2(a*27.0-T*0.21,3.0));
  c+=mix(cBla,cRos,0.35)*str*str*exp(-length(s)*1.1)*(0.55+0.5*E+0.5*uSnare);
  return c;
}
// floating particles and bubbles with depth of field
vec3 blasen(vec2 p){
  vec3 c=vec3(0.0);
  for(int i=0;i<3;i++){
    float fi=float(i);
    vec2 q=p*(4.0+fi*5.0); q.y-=T*(0.12+0.05*fi)+fahrt(B,E)*0.03; q.x+=sin(q.y*0.9+fi)*0.25;
    vec2 id=floor(q); vec3 h=h31(h21(id+fi*17.0)*731.0);
    vec2 d=fract(q)-0.25-0.5*h.xy;
    float gr=0.035+0.09*h.z*h.z*(1.0-0.3*fi);
    float l=length(d);
    float ring=smoothstep(gr,gr*0.8,l)*(0.25+0.9*smoothstep(gr*0.45,gr,l));
    float fl=0.6+0.4*sin(T*3.0+h.z*50.0)*uHigh;
    c+=mix(cGol,vec3(1.0,0.85,0.8),h.y)*ring*step(0.72-0.2*E,h.x)*fl*(0.1+0.45*uHigh)*(1.0-0.25*fi);
  }
  return c;
}
// clip in the current: colour map of the world, soft mask
vec4 tanz(vec2 p, vec2 zieh){
  vec2 uv=p/vec2(1.5,0.84)+0.5+zieh;
  vec3 k=clipbild(uv);
  float l=dot(k,vec3(0.3,0.6,0.1));
  vec3 karte=mix(mix(cBla*0.08,cRos*0.8,smoothstep(0.02,0.3,l)),mix(cGol,vec3(1.0),0.3),smoothstep(0.3,0.8,l));
  vec3 f=mix(karte,k,0.35);
  vec2 g=abs(uv-0.5)*2.0;
  float m=(1.0-smoothstep(0.45,1.0,length(g*vec2(0.9,0.95))));
  return vec4(f,m*uClipAn);
}
// one ribbon of silk; layer 0 = back
void band(inout vec3 c, vec2 p, float i, float n, float fokus){
  float z=i/(n-1.0);
  vec3 h=h31(i*13.7+floor(uSeed)+0.5);
  float t=fahrt(B,E)*(0.09+0.05*h.x)+h.y*TAU;
  float x=p.x*(1.3-0.35*z)+h.z*9.0;
  float y0=(h.y-0.5)*(0.75-0.35*uEin)+0.23*sin(x*1.7+t)+0.11*sin(x*3.9-t*1.6+h.x*6.0)+0.06*uBass*sin(x*7.0+B*PI);
  float dreh=x*2.4+t*1.4+0.7*sin(x*1.3-t);
  float w=(0.035+0.19*z*z+0.02*uKick)*(0.18+0.82*abs(cos(dreh)));
  float v=(p.y-y0)/w;
  float unsch=abs(z-fokus)*0.07+1.5/uRes.y;
  float a=smoothstep(1.0+unsch/w,1.0-unsch/w,abs(v));
  if(a<=0.0) return;
  vec3 vorn= mod(i,3.0)<0.5?cRos:(mod(i,3.0)<1.5?cGol:cBla*1.3);
  vec3 hinten=mod(i,3.0)<0.5?cBla:(mod(i,3.0)<1.5?cRos*0.6:cRos);
  vec3 col=mix(hinten,vorn,smoothstep(-0.25,0.25,cos(dreh)));
  float falte=0.5+0.5*sin(v*4.0+sin(x*5.0+t*2.0)*1.5+dreh);
  float licht=0.12+0.55*falte*falte+0.5*pow(sat(1.0-abs(v-sin(dreh)*0.6)*1.6),3.0);
  col=col*licht+mix(col,vec3(1.0),0.6)*pow(sat(abs(v)),8.0)*0.45;
  // fine threads
  col*=0.82+0.18*sin(v*38.0+x*3.0)*smoothstep(0.05,0.14,w);
  col*=0.35+0.65*z+0.25*uSnare*z;
  c=mix(c,col,a*(0.6+0.3*z));
}
// jellyfish: they rise, the bell pumps every two quarter beats
vec3 quallen(vec3 c, vec2 p, float S0){
  for(int i=0;i<9;i++){
    float fi=float(i); float z=fi/8.0;                 // 0 back
    vec3 h=h31(fi*19.3+floor(uSeed)+1.0);
    float gr=i==8?0.25:(0.065+0.12*z*z)*(0.85+0.4*h.z);
    float ph=fract(B*0.5+h.x);
    float zug=exp(-ph*3.5)*smoothstep(0.0,0.12,ph);    // thrust
    float hoch=fract(fi*0.381+h.y*0.2+S0*(0.006+0.009*z))*1.9-0.85;
    float x=(fract(fi*0.618+h.x*0.15)-0.5)*1.7+0.05*sin(S0*0.11+fi*2.0);
    if(i==8){ x=0.3*sin(S0*0.021+uSeed); hoch=0.06+0.08*sin(S0*0.037); }
    vec2 q=p-vec2(x,hoch+0.02*zug);
    q=rot(0.22*sin(S0*0.07+fi))*q;
    float b=gr*(1.0-0.24*zug), a=gr*(0.72+0.28*zug);
    float weich=1.5/uRes.y+(1.0-z)*0.012;
    vec3 col=mod(fi,3.0)<0.5?cRos:(mod(fi,3.0)<1.5?cGol:cBla*1.5);
    float hell=0.3+0.7*z;
    float e=length(vec2(q.x/b,max(q.y,0.0)/a));
    float saum=-0.16*gr*(0.5+0.5*cos(q.x/b*14.0));
    float kuppel=smoothstep(weich/b,-weich/b,e-1.0)*smoothstep(saum-weich,saum+weich,q.y);
    float rand_=exp(-abs(e-1.0)*b/(0.006+weich))*step(0.0,q.y);
    float rippe=pow(0.5+0.5*cos(atan(q.x,q.y+gr*0.5)*16.0),3.0);
    vec3 glas=col*(0.12+0.5*smoothstep(0.35,1.0,e)+0.22*rippe*e);
    if(uClipAn>0.0 && i==8){                           // the big one carries the clip
      vec3 k=clipbild(vec2(q.x/(b*2.4)+0.5,q.y/(a*1.5)+0.12));
      float l=dot(k,vec3(0.3,0.6,0.1));
      glas=mix(glas,mix(cBla*0.05,cRos,smoothstep(0.03,0.35,l))+cGol*smoothstep(0.35,0.8,l),uClipAn*0.8*smoothstep(1.0,0.6,e));
    }
    c=mix(c,glas*hell,kuppel*0.82);
    c+=col*rand_*hell*(0.3+0.35*uKick)*smoothstep(saum-0.01,0.02,q.y);
    c+=cGol*exp(-length((q-vec2(0.0,a*0.35))/vec2(b*0.4,a*0.3))*2.5)*hell*(0.2+0.6*uBass+0.3*zug);
    c+=col*exp(-length(q)/gr*1.8)*0.07*hell*(0.4+E);
    // threads
    float u=-q.y/gr;
    if(u>0.0 && u<(i==8?3.0:4.5) && abs(q.x)<b*1.6){
      for(int k=0;k<5;k++){
        float fk=float(k)-2.0;
        float xx=fk*b*0.36*(1.0+0.15*u*(1.0-zug))+gr*0.22*sin(u*2.6-B*PI*0.5+fk*1.9+fi)*sat(u*0.8);
        float w=gr*(abs(fk)<0.5?0.09:0.022)*(1.0-u/5.0);
        float d=abs(q.x-xx);
        c+=col*smoothstep(w+weich,0.0,d)*(1.0-u/4.5)*hell*(abs(fk)<0.5?0.35:0.5);
      }
    }
  }
  return c;
}
void main(){
  V=variante(5); E=uEnergie; B=uBeat; T=uT;
  cRos=farbe(vec3(0.95,0.56,0.66)); cGol=farbe(vec3(1.0,0.75,0.33)); cBla=farbe(vec3(0.14,0.34,0.85));
  vec2 p=(gl_FragCoord.xy-0.5*uRes)/uRes.y;
  float seite=h11(uSeed)<0.5?-1.0:1.0;
  p.x*=seite;
  float zoom=1.08-0.22*uEin;
  p*=zoom;
  vec3 c;
  if(V==0){                       // ink bloom
    vec2 m=vec2(0.28-0.45*uEin,0.02+0.08*sin(uEin*PI));
    vec2 pw=welle(p,m);
    vec2 d=pw-m; float rad=length(d);
    d*=rot(0.9*exp(-rad*1.8)+fahrt(B,E)*0.016);
    vec2 sp=d*(2.0+0.6*h11(uSeed+2.0))+vec2(uSeed*3.1,uSeed*1.7);
    vec3 f=fluss(sp);
    float wuchs=0.3+0.28*uEin+0.14*E+0.04*uKick;
    float dicht=smoothstep(0.4,0.66,f.x+0.6*(wuchs-rad*1.25));
    float e=0.02; 
    float fx=fluss(sp+vec2(e,0)).x, fy=fluss(sp+vec2(0,e)).x;
    vec3 n=normalize(vec3((f.x-fx)/e*0.55,(f.x-fy)/e*0.55,1.0));
    vec3 L=normalize(vec3(-0.5*seite,0.7,0.55));
    vec3 ink=mix(cBla*0.55,cRos,smoothstep(0.32,0.72,f.z));
    ink=mix(ink,cGol,smoothstep(0.5,0.78,f.y)*0.9);
    float dif=sat(dot(n,L)*0.8+0.2);
    ink*=0.08+1.0*dif*dif;
    ink+=vec3(1.0,0.9,0.85)*pow(sat(dot(reflect(vec3(0,0,-1),n),L)),22.0)*(0.35+0.5*uSnare);
    float ader=pow(sat(1.0-abs(f.x-0.5)*14.0),3.0)+pow(sat(1.0-abs(f.z-0.52)*30.0),3.0)*0.6;
    c=wasser(p);
    c=mix(c,ink,dicht*0.96);
    c+=cGol*ader*dicht*(0.12+0.5*uHigh+0.2*uKick);
    if(uClipAn>0.0){
      vec4 k=tanz(pw-m*0.5,(vec2(f.y,f.z)-0.5)*(0.09+0.06*uBass));
      c=mix(c,k.rgb*(0.45+0.8*dif)+ink*0.25*dicht,k.a*0.85);
    }
  } else if(V==1){                // silk dance
    vec2 pw=welle(p,vec2(0.0));
    pw=rot(-0.35+0.7*uEin+0.05*sin(B*PI*0.125))*pw;
    c=wasser(p)*0.8;
    vec3 f=fluss(p*1.2+uSeed);
    c+=mix(cBla,cRos,f.y)*smoothstep(0.45,0.8,f.x)*0.12;
    float n=5.0+floor(4.0*sat(uEin+E*0.5));
    for(int i=0;i<9;i++){
      float fi=float(i); if(fi>=n) break;
      if(uClipAn>0.0 && i==3){
        vec4 k=tanz(p,vec2(sin(p.y*7.0+B*0.4),cos(p.x*6.0-B*0.3))*0.012*(1.0+uBass));
        c=mix(c,k.rgb,k.a*0.95);
      }
      band(c,pw,fi,n,0.7);
    }
  } else if(V==2){                // below the surface
    c=wasser(p);
    float hor=-0.05-0.15*uEin;
    if(p.y>hor){
      float z=0.55/(p.y-hor+0.03);
      vec2 w=vec2(p.x*z,z+fahrt(B,E)*0.16)*1.6;
      vec2 q=vec2(noise(w+T*0.3),noise(w+7.0-T*0.25));
      float k1=1.0-abs(noise(w*1.4+q*2.2+T*0.2)*2.0-1.0);
      float k2=1.0-abs(noise(w*2.3-q*1.8-T*0.27)*2.0-1.0);
      float netz=pow(k1*k2,4.0);
      float fern=exp(-z*0.16);
      float sonne=exp(-length((p-vec2(0.25*sin(uSeed),0.42))*vec2(0.8,1.4))*3.2);
      c+=(mix(cBla,cRos,sonne*1.4)*netz*2.2+mix(cRos,cGol,sonne)*sonne*(0.5+netz*3.0))*fern*(0.55+0.45*E+0.25*uKick);
    } else {
      float z=0.45/(hor-p.y+0.03);
      vec2 w=vec2(p.x*z,z+fahrt(B,E)*0.16);
      float d=fbm(w*1.3);
      c+=cBla*d*0.08*exp(-z*0.3);
      float k1=1.0-abs(noise(w*3.0+vec2(noise(w*2.0+T*0.3),T*0.1)*1.7)*2.0-1.0);
      c+=cGol*pow(k1,7.0)*0.16*exp(-z*0.35)*(0.4+E);
    }
    // veil turning around its own axis
    vec2 pw=welle(p,vec2(0.0,-0.02));
    float mitte=0.22-0.44*uEin;
    for(int i=0;i<10;i++){
      float fi=float(i);
      float hh=pw.y+0.33;                              // height above the hem
      float weit=0.05+0.4*pow(sat(1.0-hh*1.35),1.6)*(1.0+0.35*uBass)+0.03*uKick;
      float a=fahrt(B,E)*0.34+fi*TAU/10.0+hh*(4.0+2.0*E)+sin(B*0.1+fi)*0.6;
      float x=mitte+sin(a)*weit+0.03*sin(hh*9.0-B*0.5+fi);
      float tief=cos(a)*0.5+0.5;
      float d=abs(pw.x-x);
      float br=(0.01+0.2*weit*abs(cos(a+0.6)))*(0.55+0.6*tief);
      float fen=smoothstep(-0.12,0.1,hh)*smoothstep(0.78,0.45,hh);
      vec3 col=mix(cRos,cGol,sat(hh*1.3+0.2*sin(fi*2.0)));
      float fil=0.75+0.25*sin((pw.x-x)/br*9.0+hh*20.0);
      float al=smoothstep(br,br*0.2,d)*fen*(1.0-uClipAn*0.75);
      c=mix(c,col*(0.1+0.8*tief*tief)*fil,al*0.7);
      c+=mix(col,vec3(1.0),0.4)*al*pow(sat(d/br),6.0)*0.25*(0.3+tief)+col*fen*br*0.0008/(d*d+0.0006)*(0.3+tief)*(1.0-uClipAn*0.7)*0.2;
    }
    if(uClipAn>0.0){
      vec4 k=tanz(p*0.9,vec2(noise(p*5.0+T*0.4)-0.5,noise(p*5.0-T*0.35+4.0)-0.5)*0.05);
      c=mix(c,k.rgb+c*0.3,k.a*0.85);
    }
  } else if(V==4){                // swarm of jellyfish in the deep
    c=wasser(p)*0.85;
    float S0=fahrt(B,E);
    vec3 f=fluss(p*1.4+vec2(0.0,-S0*0.012)+uSeed);
    c+=mix(cBla,cRos,f.y)*smoothstep(0.45,0.8,f.x)*0.1;
    c=quallen(c,welle(p,vec2(0.0))*vec2(1.0/zoom),S0);
  } else {                        // oil and marble, close up
    vec2 pw=welle(p,vec2(-0.2,0.1));
    float a0=uSeed*1.3+uEin*0.9;
    vec2 sp=rot(a0)*pw*(1.05-0.1*E)+vec2(fahrt(B,E)*0.017,uSeed*5.0);
    sp.x*=0.62;
    float e=0.006;
    vec3 f=fluss(sp), fx=fluss(sp+vec2(e,0)*rot(0.0)), fy=fluss(sp+vec2(0,e));
    #define HOEHE(v) (sin((v).x*15.0+(v).y*5.0)*0.5+0.5)
    float h=HOEHE(f);
    vec2 g=vec2(HOEHE(fx)-h,HOEHE(fy)-h)/e;
    g=rot(-a0)*g;
    vec3 n=normalize(vec3(-g*0.11,1.0));
    float la=B*0.06+uSeed;
    vec3 L=normalize(vec3(cos(la)*0.8,0.45+0.3*sin(la),0.45));
    float band_=fract(f.x*2.5+f.z);
    vec3 col=mix(cBla*0.12,cBla*0.8,smoothstep(0.1,0.3,band_));
    col=mix(col,cRos,smoothstep(0.42,0.55,band_));
    col=mix(col,cGol,smoothstep(0.7,0.74,band_)*smoothstep(0.92,0.86,band_));
    float dif=sat(dot(n,L));
    float licht=smoothstep(1.3,0.1,length(p-L.xy*0.55));
    c=col*(0.03+0.85*dif*dif)*(0.15+0.85*licht);
    vec3 rf=reflect(vec3(0,0,-1),n);
    c+=vec3(1.0,0.88,0.82)*pow(sat(dot(rf,L)),35.0)*(0.5+0.8*uSnare)*licht;
    c+=cGol*pow(sat(dot(rf,normalize(vec3(-L.xy,0.6)))),12.0)*0.25;
    float glim=step(0.993,h21(floor(sp*260.0)))*smoothstep(0.68,0.75,band_)*smoothstep(0.94,0.86,band_);
    c+=cGol*glim*uHigh*4.0;
    c*=0.3+0.7*smoothstep(0.2,0.55,f.y+0.15*E);        // dark depths
    if(uClipAn>0.0){
      vec4 k=tanz(pw,n.xy*0.022+(vec2(f.y,f.z)-0.5)*0.028);
      c=mix(c,k.rgb*(0.5+0.7*dif)+c*0.35,k.a*0.8);
    }
  }
  c+=blasen(p)*(V==3?0.35:1.0);
  c*=0.7+0.3*E+0.1*uKick;
  vec3 o=film(c*1.15);
  oFarbe=vec4(nachzug(o,vec2(0.5,0.5),V==3?0.004:-0.006,V==3?0.3:0.55+0.2*(1.0-E)),1.0);
}
