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
// jumpup: bouncing rubber creatures on a wet neon floor. Magenta, lime, violet.
int V; float E, B, S0;
vec3 cMag, cLim, cVio;

float smin(float a,float b,float k){ float h=sat(0.5+0.5*(b-a)/k); return mix(b,a,h)-k*h*(1.0-h); }
// jump: p = phase 0..1 between two landings
void sprung(float ph, float hoch, out float y, out float s){
  float p=fract(ph);
  y=hoch*4.0*p*(1.0-p);
  float land=exp(-p*11.0)+exp(-(1.0-p)*22.0);
  s=1.0-0.38*land*(0.35+0.65*E)+0.16*(4.0*p*(1.0-p))*E;
}
// rubber creature: foot at 0, radius r. Returns distance, m = material
vec2 wesen(vec3 p, float r, float y, float s, float farb, float blick){
  p.y-=y;
  vec3 q=p; q.y/=s; q.xz*=sqrt(s);
  float wack=uBass*0.07*sin(q.y*7.0/r+B*PI*2.0);
  q.x+=wack*r;
  float d=smin(length(q-vec3(0,r*0.82,0))-r*0.92, length(q-vec3(0,r*1.55,0))-r*0.68, r*0.55);
  d*=min(s,1.0/sqrt(s))*0.9;
  vec2 res=vec2(d,farb);
  // eyes
  vec3 b=p; b.xz*=rot(blick); vec3 a=b; a.x=abs(a.x);
  vec3 c=vec3(r*0.27, r*1.78*s, -r*0.64/sqrt(s));
  float lid=1.0-0.82*smoothstep(0.5,0.95,uSnare);
  vec3 e=a-c; e.y/=max(lid,0.18);
  float auge=(length(e)-r*0.23)*max(lid,0.18);
  if(auge<res.x) res=vec2(auge,3.0);
  float pup=length(a-c-vec3(-r*0.02,-r*0.02+r*0.04*sin(B*PI),-r*0.2))-r*0.105*max(lid,0.3);
  if(pup<res.x) res=vec2(pup,4.0);
  // mouth: opens on the kick, tongue out when boisterous
  float auf=0.25+0.75*max(uKick,uBass*0.6);
  vec3 mm=vec3(b.x, b.y-r*1.22*s, b.z+r*0.84/sqrt(s));
  mm.y+=mm.x*mm.x/r*(-0.9);
  float maul=(length(mm/vec3(r*0.34,r*0.05+r*0.2*auf,r*0.16))-1.0)*r*0.05;
  if(maul<res.x) res=vec2(maul,5.0);
  if(h11(farb*7.0+r*13.0+uSeed)>0.4){
    float zu=(length((mm-vec3(0.0,-r*0.13*auf,-r*0.1))/vec3(r*0.15,r*0.11,r*0.14))-1.0)*r*0.1;
    if(zu<res.x && auf>0.4) res=vec2(zu,6.0);
  }
  return res;
}
vec2 nimm(vec2 a, vec2 b){ return a.x<b.x?a:b; }
float WEG;

vec2 szene(vec3 p){
  vec2 r=vec2(1e3,0.0); float y,s;
  if(V==0){               // leader with followers
    sprung(B,0.25+0.75*E,y,s);
    r=wesen(p,0.9,y,s,0.0,0.12*sin(B*PI*0.25));
    vec2 gr=vec2(2.3,2.2); vec2 id=floor(p.xz/gr+0.5);
    id.x=clamp(id.x,-3.0,3.0); id.y=clamp(id.y,0.0,4.0);
    // never step further than just past the cell border, else streaks towards the neighbours
    vec2 rest=gr*0.5-abs(p.xz-id*gr);
    if(min(rest.x,rest.y)>-0.01) r.x=min(r.x,min(rest.x,rest.y)+0.12);
    if(!(abs(id.x)<0.5&&id.y<1.5)){
      float h=h21(id+uSeed);
      vec3 q=p; q.xz-=id*gr+vec2(h-0.5,h21(id*3.1)-0.5)*0.5;
      if(h<0.35+0.75*uEin){
        sprung(B+0.5*mod(id.x+id.y,2.0),(0.15+0.7*E)*(0.5+h),y,s);
        r=nimm(r,wesen(q,0.34+0.24*h21(id+9.0),y,s,mod(id.x+id.y*2.0+7.0,3.0),-atan(q.x,6.0)*0.0+(h-0.5)*0.6));
      } else r.x=min(r.x,length(q.xz)-0.0+0.9);
    }
  } else if(V==1){        // jelly columns in a wave
    float gr=1.55; float id=clamp(floor(p.x/gr+0.5),-4.0,4.0);
    for(float k=-1.0;k<=1.0;k+=2.0){
      float i=clamp(id+(k<0.0?0.0:sign(p.x-id*gr)),-4.0,4.0);
      vec3 q=p; q.x-=i*gr; q.z-=0.55*cos(i*1.3+uEin*TAU);
      sprung(B+i*0.25,0.2+0.9*E,y,s);
      r=nimm(r,wesen(q,0.62+0.1*sin(i*2.1+uSeed),y,s,mod(i+9.0,3.0),0.15*sin(B*PI*0.5+i)));
    }
  } else if(V==2){        // ring slide: rubber rings
    float gr=2.6; float z=p.z+mod(S0*0.55,2.6*96.0); float i=floor(z/gr+0.5);
    vec3 q=p; q.z=z-i*gr; q.y-=1.6;
    q.xy+=0.35*vec2(sin(i*1.7+uSeed),cos(i*2.3))*(0.3+uEin);
    q.xy*=rot(i*0.9+B*0.18*(mod(i,2.0)*2.0-1.0));
    float a=atan(q.y,q.x);
    float R=2.15+0.22*uKick*E+0.28*uBass*sin(a*(3.0+mod(i,3.0))+B*PI);
    vec2 t=vec2(length(q.xy)-R,q.z);
    r=vec2((length(t)-0.25-0.09*uKick)*0.8,mod(i,3.0));
    sprung(B,0.35+0.7*E,y,s);
    r=nimm(r,wesen(p-vec3(0.0,0.15,0.8),0.62,y,s,0.0,0.25*sin(B*PI*0.25)));
  } else if(V==3){        // two giants taking turns
    float dr=0.30*sin(B*PI*0.25);
    vec3 q=p; q.x+=1.55; sprung(B*0.5,0.3+1.0*E,y,s);
    r=wesen(q,1.02,y,s,0.0,0.55+dr*0.4);
    q=p; q.x-=1.55; sprung(B*0.5+0.5,0.3+1.0*E,y,s);
    r=nimm(r,wesen(q,0.88,y,s,1.0,-0.55+dr*0.4));
    q=p; q.z-=2.0; q.x=abs(q.x)-3.6; sprung(B,0.2+0.5*E,y,s);
    if(uEin>0.3) r=nimm(r,wesen(q,0.5,y,s,2.0,0.0));
  } else if(V==4){        // dance floor from above: the grid passes by
    vec2 gr=vec2(2.5,2.5); vec3 w=p; w.z+=WEG;
    vec2 id=floor(w.xz/gr+0.5);
    vec2 rest=gr*0.5-abs(w.xz-id*gr);
    if(min(rest.x,rest.y)>-0.01) r.x=min(rest.x,rest.y)+0.12;
    float h=h21(vec2(id.x,mod(id.y,64.0))+uSeed);
    vec3 q=p; q.xz=w.xz-id*gr;
    sprung(B+0.5*mod(id.x+id.y,2.0),(0.3+1.1*E)*(0.5+h),y,s);
    r=nimm(r,wesen(q,0.55+0.3*h,y,s,mod(id.x+id.y*2.0+60.0,3.0),(h-0.5)*1.2+0.5*sin(B*PI*0.25+id.x)));
  } else {                // wandering rubber caterpillar
    sprung(B,0.3+0.6*E,y,s);
    vec3 kb=abs(p-vec3(-1.0,1.3,0.0))-vec3(4.4,1.9,1.2);   // bounding box: from far away only sample that
    float fern=length(max(kb,0.0));
    vec3 q=p; q.x-=2.0; q.xz*=rot(-0.75);
    r=fern>0.3?vec2(fern,0.0):wesen(q,0.85,y,s,0.0,0.0);
    for(int i=1;i<8 && fern<=0.3;i++){
      float fi=float(i);
      sprung(B-fi*0.17,0.3+0.6*E,y,s);
      float R=0.62-0.04*fi;
      vec3 k=p-vec3(2.0-fi*0.9,y+R*s,0.25*sin(fi*0.8+S0*0.4));
      k.y/=s; k.xz*=sqrt(s);
      r=nimm(r,vec2((length(k)-R-0.03*uKick)*min(s,1.0/sqrt(s))*0.9,mod(fi,2.0)));
    }
    float gr=4.5; float x=p.x+WEG; float i=floor(x/gr+0.5); x-=i*gr;
    r=nimm(r,vec2(length(vec2(length(vec2(p.z-0.1,p.y-0.3))-2.9-0.12*uKick,x))-0.11,2.0));
    vec3 h=vec3(x-0.7,p.y,p.z-3.6-h11(mod(i,64.0)));
    sprung(B*1.0+0.5*mod(i,2.0),0.5+E,y,s);
    r=nimm(r,wesen(h,0.55,y,s,mod(i,3.0),0.0));
    r.x=min(r.x,0.9+max(0.0,p.y-4.0));
  }
  return r;
}
// background including the screen, also used for reflections
vec3 himmel(vec3 ro, vec3 rd){
  vec3 c=cVio*0.045*(1.0-sat(rd.y*1.6))+vec3(0.002,0.0,0.006);
  float t=(11.0-ro.z)/max(rd.z,0.05);
  vec2 h=(ro+rd*t).xy-vec2(0.0,1.4);
  float vorn=smoothstep(0.05,0.2,rd.z);
  // neon arch: rings run outward on the beat
  float rr=length(h*vec2(0.8,1.0));
  if(V==1){               // neon bars as a level wall
    float id=floor(h.x/0.75+0.5); float x=h.x-id*0.75;
    float hh=1.0+3.4*h21(vec2(id,floor(B*2.0)+uSeed))*(0.3+0.7*E)+1.2*uKick;
    float dy=max(h.y-hh,0.0); float d=length(vec2(x,dy));
    vec3 col=mod(id,3.0)<0.5?cLim:(mod(id,3.0)<1.5?cMag:cVio);
    c+=col*vorn*(0.0022/(d*d+0.0022)+0.06*exp(-d*5.0))*(0.12+0.5*E)*smoothstep(-1.6,0.5,h.y);
  } else if(V==3){        // striped sun
    float d=rr-3.3-0.2*uKick;
    float st=smoothstep(0.35,0.45,abs(fract(h.y*1.6-B*0.25)-0.5)+sat(h.y*0.22)*0.3);
    c+=mix(cMag,cLim,sat(h.y*0.25+0.35))*vorn*(smoothstep(0.02,-0.02,d)*st*0.16+0.08*exp(-abs(d)*1.6))*(0.4+0.8*E);
  } else for(int i=0;i<4;i++){
    float fi=float(i);
    float R=3.6+fi*1.5+0.25*uKick;
    float an=0.35+0.65*step(mod(floor(B)-fi,4.0),0.5);
    vec3 col= i==1?cLim:(i==3?cVio:cMag);
    float d=abs(rr-R);
    c+=col*an*vorn*(0.0025/(d*d+0.0025)*1.3+0.05*exp(-d*3.0))*(0.35+0.65*E)*(1.0-fi*0.17)*step(-1.2,h.y);
  }
  // screen with the clip
  if(uClipAn>0.0){
    vec2 uv=(h-vec2(0.0,1.3))/vec2(10.4,5.85)+0.5;
    vec2 g=abs(uv-0.5)*vec2(10.4,5.85)-vec2(5.1,2.82);
    float rahmen=length(max(g,0.0))+min(max(g.x,g.y),0.0)-0.12;
    vec3 k=clipbild(uv+vec2(sin(uv.y*9.0+B*PI)*0.012*uBass,0.0));
    float l=dot(k,vec3(0.3,0.6,0.1));
    vec3 duo=mix(cVio*0.05,mix(cMag,cLim,smoothstep(0.35,0.75,l)),sat(l*1.6));
    k=mix(duo,k,0.45);
    c=mix(c,k*0.85,uClipAn*vorn*smoothstep(0.02,-0.02,rahmen));
    c+=cLim*vorn*uClipAn*0.0012/(rahmen*rahmen+0.002);
  }
  return c;
}
vec3 koerper(float m){ return m<0.5?cMag:(m<1.5?cLim:cVio); }
vec3 normale(vec3 p){
  vec2 k=vec2(1,-1); float h=0.004;
  return normalize(k.xyy*szene(p+k.xyy*h).x+k.yyx*szene(p+k.yyx*h).x+k.yxy*szene(p+k.yxy*h).x+k.xxx*szene(p+k.xxx*h).x);
}
vec3 schattiere(vec3 p, vec3 rd, float m){
  vec3 n=normale(p);
  if(m>5.5) return (cMag*0.8+vec3(0.25,0.02,0.03))*(0.2+0.8*sat(dot(n,normalize(vec3(-0.6,0.7,-0.5)))));
  if(m>4.5) return vec3(0.012,0.0,0.01);
  if(m>3.5) return vec3(0.004)+vec3(1.2)*pow(max(dot(reflect(rd,n),normalize(vec3(-0.5,0.7,-0.6))),0.0),40.0);
  vec3 L1=normalize(vec3(-0.75,0.65,-0.45)), L2=normalize(vec3(0.8,0.3,0.7));
  float d1=sat(dot(n,L1)*0.75+0.25), fres=pow(1.0-sat(-dot(n,rd)),3.0);
  vec3 rf=reflect(rd,n);
  if(m>2.5) return vec3(0.55,0.5,0.62)*(0.25+0.75*d1)+cLim*fres*0.5;
  vec3 col=koerper(m);
  vec3 c=col*(0.05+0.85*d1*d1)*(0.6+0.4*E);
  c+=col*pow(sat(dot(rd,L1)*0.5+0.5),2.0)*0.06;                     // light shining through
  c+=(m<0.5?cLim:cMag)*pow(sat(dot(n,L2)),1.5)*(0.5+0.9*uSnare);   // backlight
  c+=vec3(1.0,0.9,1.0)*pow(sat(dot(rf,L1)),50.0)*1.6;              // gloss
  c+=himmel(p,rf)*(0.08+0.8*fres)*clamp(1.0-(length(p.xz)-2.0)*0.25,0.0,1.0);   // far away, else the stripes flicker
  c*=0.45+0.55*sat(p.y*1.4+0.25);                                  // contact shadow
  return c;
}
float marsch(vec3 ro, vec3 rd, int N, float weit, out float m){
  float t=0.05; m=-1.0;
  for(int i=0;i<60;i++){
    if(i>=N) break;
    vec3 p=ro+rd*t; vec2 h=szene(p);
    if(h.x<0.0015*t+0.001){ m=h.y; return t; }
    t+=min(h.x,1.3);
    if(t>weit) break;
  }
  return weit;
}
vec3 bild(vec2 FC){
  V=variante(6); E=uEnergie; B=uBeat; S0=fahrt(B,E);
  WEG=V==4?mod(S0*0.45,320.0):mod(S0*0.6,288.0);
  cMag=farbe(vec3(1.0,0.16,0.68)); cLim=farbe(vec3(0.71,1.0,0.16)); cVio=farbe(vec3(0.46,0.18,1.0));
  if(h11(uSeed+3.0)>0.66){ vec3 t=cMag; cMag=cVio; cVio=t; }
  vec2 uv=(FC-0.5*uRes)/uRes.y;
  float seite=h11(uSeed)<0.5?-1.0:1.0;
  vec3 ro,ta; float brenn=1.6;
  if(V==0){ float a=seite*(0.55-0.9*uEin); float d=mix(5.2,8.6,uEin)+(1.0-E)*1.5;
    ro=vec3(sin(a)*d,mix(0.7,3.0,uEin),-cos(a)*d); ta=vec3(0,1.3,0.6); }
  else if(V==1){ ro=vec3(seite*(mix(-4.5,4.0,uEin)+1.2*sin(S0*0.08)),mix(2.6,1.0,uEin),-7.2-(1.0-E)*2.0); ta=vec3(ro.x*0.25,1.2,0); brenn=1.45; }
  else if(V==2){ ro=vec3(seite*0.5*sin(uEin*PI),1.7+0.4*cos(uEin*TAU),-4.4); ta=vec3(0,1.35,2.0); brenn=1.25; }
  else if(V==3){ float a=seite*(-0.5+1.0*uEin+0.18*sin(S0*0.1)); ro=vec3(sin(a)*7.2,mix(0.45,2.0,uEin),-cos(a)*7.2); ta=vec3(0,1.5,0); brenn=1.75; }
  else if(V==4){ float a=seite*(0.3*sin(S0*0.05)+0.5-uEin); float d=mix(5.0,7.0,uEin); ro=vec3(sin(a)*d*1.2,mix(8.0,5.8,uEin)+(1.0-E)*2.0,-cos(a)*d*1.2); ta=vec3(0,0.5,0.6); brenn=1.6; }
  else { ro=vec3(seite*(2.2-4.4*uEin)+0.6*sin(S0*0.09),mix(1.2,3.2,uEin),-8.0-(1.0-E)*1.5); ta=vec3(-0.5,1.3,0); brenn=1.7; }
  vec3 f=normalize(ta-ro), r=normalize(cross(vec3(0,1,0),f)), u=cross(f,r);
  vec3 rd=normalize(f*brenn+r*uv.x+u*uv.y);
  rd.xy*=rot(0.025*sin(B*PI*0.5)*E);
  float tb = rd.y<0.0 ? -ro.y/rd.y : 1e3;
  if(V==2) tb = rd.y<0.0 ? (-0.0-ro.y)/rd.y : 1e3;
  float m; float t=marsch(ro,rd,60,min(tb,26.0),m);
  vec3 c;
  if(m>-0.5){ c=schattiere(ro+rd*t,rd,m); }
  else if(tb<26.0){
    vec3 p=ro+rd*tb;
    // wet floor with tile joints
    vec2 g=p.xz; if(V==2) g.y+=mod(S0*0.55,2.6*96.0);
    if(V==4) g.y+=WEG; if(V==5) g.x+=WEG;
    float w=noise(g*1.3);
    vec3 n=normalize(vec3((noise(g*4.0+uT*0.6)-0.5)*0.05*exp(-tb*0.15),1.0,(noise(g*4.0+9.0-uT*0.5)-0.5)*0.05*exp(-tb*0.15)));
    vec3 rf=reflect(rd,n); float m2; float t2=marsch(p+rf*0.02,rf,28,14.0,m2);
    vec3 sp= m2>-0.5 ? schattiere(p+rf*t2,rf,m2) : himmel(p,rf);
    float fres=0.18+0.6*pow(1.0-sat(-rd.y),4.0);
    c=sp*fres*(0.55+0.7*w)+cVio*0.006;
    vec2 gi=floor(g/1.6); vec2 gf=abs(fract(g/1.6)-0.5);
    float fuge=smoothstep(0.485,0.5,max(gf.x,gf.y));
    float an=step(h21(gi+floor(B)*7.0),V==4?0.22+0.2*E:0.07+0.12*E);
    c+=mix(cMag,cLim,step(0.5,h21(gi)))*an*(V==4?0.12+0.1*uKick:0.02+0.05*uKick)*smoothstep(0.5,0.2,max(gf.x,gf.y));
    c+=cVio*fuge*(0.06+0.2*uKick)*exp(-tb*0.12);
    // ring of light under the landing
    float rr=length(p.xz-vec2(V==3?-1.55*sign(-p.x):0.0,0.0));
    float wl=fract(B)*4.0+0.6;
    c+=cLim*exp(-abs(rr-wl)*9.0)*(1.0-fract(B))*E*0.5;
    c=mix(himmel(ro,vec3(rd.x,0.0,rd.z)),c,exp(-tb*tb*0.0025));
  } else c=himmel(ro,rd);
  // confetti sparks up high
  for(int i=0;i<2;i++){
    vec2 q=uv*(9.0+float(i)*7.0)+vec2(float(i)*3.7,-uT*(0.25+0.2*float(i)));
    vec2 id=floor(q); vec3 h=h31(h21(id)*913.0+float(i));
    vec2 d=fract(q)-0.2-0.6*h.xy;
    float fl=0.5+0.5*sin(uT*9.0+h.z*40.0);
    c+=mix(cMag,cLim,h.x)*smoothstep(0.07,0.0,length(d))*step(0.88,h.z)*fl*(0.15+1.2*uHigh)*E;
  }
  c*=0.75+0.25*E+0.12*uKick;
  vec3 o=film(c);
  return o;
}
void main(){
  float E0=uEnergie;
  vec3 o=0.5*(bild(gl_FragCoord.xy+vec2(-0.25,-0.22))+bild(gl_FragCoord.xy+vec2(0.25,0.22)));
  vec2 vq=(vUv-vec2(0.5,0.45))*0.978+vec2(0.5,0.45);
  vec3 alt=texture(uVor,vq).rgb;                       // only saturated colour leaves a trail, else ghost eyes
  float satt=max(alt.r,max(alt.g,alt.b))-min(alt.r,min(alt.g,alt.b));
  alt*=smoothstep(0.3,0.65,satt);
  oFarbe=vec4(clamp(max(o,alt*(0.05+0.16*E0)-0.012),0.0,1.0),1.0);
}
