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
uniform float uLoop;
//#include tx
uniform sampler2D tx_rust_steel_c, tx_rust_steel_n, tx_rust_steel_o;
uniform sampler2D tx_forge_scale_c, tx_forge_scale_n, tx_forge_scale_o;
uniform sampler2D tx_steel_ground_c, tx_steel_ground_n, tx_steel_ground_o;
uniform sampler2D tx_steel_brushed_c, tx_steel_brushed_n, tx_steel_brushed_o;
uniform sampler2D tx_checker_plate_c, tx_checker_plate_n, tx_checker_plate_o;
uniform sampler2D tx_brick_c, tx_brick_n, tx_brick_o;
uniform sampler2D tx_concrete_raw_c, tx_concrete_raw_n, tx_concrete_raw_o;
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
  return b*(1.0+0.3*e);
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
// techstep: machine hall, pistons, gears, sparks. Steel and orange.
#ifdef VARIANTE
const int V=VARIANTE;
#else
int V;
#endif
float E, B;
vec3 cSta, cOra;
float BAND;     // belt offset

//CONTACT-BEGIN
// conveyor: 8 work cycles per loop. Cycle: belt advances (0 .. .45), stands, ram strikes (.55 .. .98).
#define PZ 4.5              // place of the press
#define TEIL 2.2            // block spacing
#define BANDOBEN 0.92
#define HOCH 2.65           // lower edge of the ram at the top
#define FLACH 0.34          // bar height after the stroke
#define STEMPEL_Z 0.80
float bandWeg(float u){ return floor(u)+smoothstep(0.0,0.45,fract(u)); }
float stempelUnten(float f){
  if(f<0.55) return HOCH;
  if(f<0.62){ float t=(f-0.55)/0.07; return mix(HOCH,1.74,t*t); }                // starting up
  if(f<0.71){ float t=(f-0.62)/0.09; t=1.0-(1.0-t)*(1.0-t); return mix(1.74,BANDOBEN+FLACH,t); }  // pressing
  if(f<0.78) return BANDOBEN+FLACH;
  return mix(BANDOBEN+FLACH,HOCH,smoothstep(0.78,0.98,f));
}
// block i: (z centre, top edge, half length in z, squash 0..1). It never gets higher than the lower edge of the ram.
vec4 block(float i, float u){
  float k=floor(u), f=fract(u);
  float roh=BANDOBEN+0.74+0.10*h11(mod(i,8.0)*3.1+0.7);
  float oben=roh;
  if(i<k+0.5) oben=BANDOBEN+FLACH;                                   // already struck
  else if(i<k+1.5 && f>=0.55) oben=min(roh, stempelUnten(min(f,0.74)));
  float breit=sqrt((roh-BANDOBEN)/(oben-BANDOBEN));
  float q=sat((roh-oben)/(roh-BANDOBEN-FLACH));
  return vec4(PZ+(i-bandWeg(u))*TEIL, oben, 0.46*breit+0.09*q, q);
}
// pistons (gallery) and forging press (same cycle as on the belt), gear pairs
#define KOLBEN_AUF 0.955     // top edge of the glow ring on the cylinder
#define AMBOSS 0.75          // top of the anvil
#define SLUG_H 0.70          // blank
#define SLUG_F 0.20          // disc after the stroke
float kolbenY(float h){ return 1.28+1.45*h; }                                   // centre of the piston head, half height 0.32
float presseY(float f){ return stempelUnten(f)-0.31+0.08; }                     // ram: lower edge = presseY-0.08
float presseTop(float f){ return min(AMBOSS+SLUG_H, stempelUnten(min(f,0.74))-0.31); }
float radV0(float w, float par){ return par>0.0 ? w : 0.22440-w; }              // neighbours counter-rotating, offset by half a pitch
#define RASTER_V1 2.36
float radV1(float ruck_, float par){ return par*ruck_*0.19635+(par>0.0?0.19635:0.0); }
#define RAD_V3 vec2(1.6,-1.6)
#define R_KLEIN 0.9
float radV3(float w){ return -w*1.384615+(3.14159265+18.0*0.785398)/13.0+0.785398-3.14159265; }   // ratio 18:13, phase to the large gear
//CONTACT-END
float bI, bQ, bAlter, bOben;     // block under the beam: number, squash, cycles since the stroke
vec3 bLok;
float kasten(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r; }
float n3d(vec3 p){ return 0.5*(noise(p.xy+p.z*1.7)+noise(p.zx*1.13+p.y*2.3+7.1)); }
float box(vec3 p, vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0); }
float zyl(vec3 p, float r, float h){ vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h); return min(max(d.x,d.y),0.0)+length(max(d,0.0)); }
// piston stroke: falls onto the beat, returns softly
float hub(float ph){ float p=fract(ph); return p<0.82 ? smoothstep(0.0,0.82,p) : 1.0-pow((p-0.82)/0.18,3.0); }
// gear angle: jerks one step per quarter beat
float ruck(float b){ return floor(b)+smoothstep(0.0,0.4,fract(b)); }
// object space of the hit: the texture turns and travels with the part
vec3 cQ, gQ; mat3 cM=mat3(1), gM=mat3(1); float cW=0.0, gW=0.0;
void L(vec3 q){ cQ=q; cM=mat3(1); cW=0.0; }
void Lr(vec3 q, float w){ float c=cos(w), s=sin(w); cM=mat3(c,s,0, -s,c,0, 0,0,1); cQ=cM*q; cW=0.0; }
void Lx(vec3 q, float w){ Lr(q.zyx,w); cM=cM*mat3(0,0,1, 0,1,0, 1,0,0); }
vec2 nimm(vec2 a, vec2 b){ if(a.x<b.x) return a; gQ=cQ; gM=cM; gW=cW; return b; }
vec2 start(vec2 a){ gQ=cQ; gM=cM; gW=cW; return a; }

// blank/disc on the forging press: volume stays, gets flat and wide
vec2 werkstueck(vec2 r, vec3 p, vec3 ort, float top, float k, float alter){
  float H=top-ort.y, br=sqrt(SLUG_H/H), qq=sat((SLUG_H-H)/(SLUG_H-SLUG_F));
  vec3 b=p-ort-vec3(0,H*0.5,0);
  float t=sat(1.0-pow(2.0*b.y/H,2.0));
  vec2 dz=vec2(length(b.xz)-(0.45*br+0.07*qq*t), abs(b.y)-H*0.5-0.08*smoothstep(0.0,0.08,qq))+0.09;
  float d=min(max(dz.x,dz.y),0.0)+length(max(dz,0.0))-0.09;
  vec3 o=vec3(b.x/br,b.y/H,b.z/br);
  d+=(n3d(o*vec3(5.0,2.5,5.0)+k*3.0)-0.5)*mix(0.12,0.05,qq);
  d+=(n3d(o*12.0)-0.5)*0.025;
  float riss=abs(n3d(o*vec3(4.0,1.0,4.0)+11.0)-0.5);
  d+=0.035*qq*smoothstep(0.07,0.0,riss)*smoothstep(0.55,0.95,length(o.xz)*2.0);
  d=max(d,p.y-top)*0.62;
  if(d<r.x){ bI=k; bQ=qq; bOben=top; bLok=o; bAlter=alter; }
  cQ=o+k*2.0; cM=mat3(1); cW=0.0;
  return nimm(r,vec2(d,2.0));
}
float zahnrad(vec3 p, float R, float n, float w, float dick){
  float r=length(p.xy);
  if(r>R+0.3) return max(r-R-0.15,abs(p.z)-dick);
  float a=atan(p.y,p.x)+w;
  float d=r-(R+0.075*clamp(cos(a*n)*2.2,-1.0,1.0));
  float speiche=max(abs(r-R*0.56)-R*0.24, (0.34-abs(sin(a*2.5)))*r);
  d=max(d,-speiche);
  d=max(d,-(r-R*0.09));
  float z=abs(p.z)-dick;
  float rad=min(max(d,z),0.0)+length(max(vec2(d,z),0.0))-0.015;
  float nabe=max(r-R*0.19, abs(p.z)-dick-0.09);
  nabe=max(nabe,-(r-R*0.09));
  return min(rad,nabe)*0.75;
}
// materials: 0 dark steel, 1 bright steel, 2 glow, 3 floor
vec2 szene(vec3 p){
  L(p); vec2 r=start(vec2(p.y,3.0));
#if !defined(VARIANTE) || VARIANTE==0
  if(V==0){                       // gallery with rows of pistons
    float gr=2.4; float i=floor(p.z/gr+0.5); float z=p.z-i*gr;
    float s=sign(p.x); float x=abs(p.x);
    float h=hub(B+mod(i,2.0)*0.5+(s>0.0?0.0:0.25))*(0.35+0.65*E);
    vec3 q=vec3(x-2.6,p.y,z);
    L(q+vec3(mod(i,4.0),0,0));
    r=nimm(r,vec2(zyl(q-vec3(0,0.45,0),0.62,0.45)-0.02,0.0));
    float ky=kolbenY(h);
    r=nimm(r,vec2(zyl(q-vec3(0,(0.9+ky)*0.5,0),0.22,(ky-0.9)*0.5),8.0));         // lower rod ends in the head
    cQ=q-vec3(0,ky-0.32,0); cM=mat3(1); cW=0.0; r=nimm(r,vec2(zyl(q-vec3(0,ky,0),0.55,0.28)-0.04,6.0)); L(q);
    r=nimm(r,vec2(zyl(q-vec3(0,4.2,0),0.62,1.0)-0.02,0.0));
    r=nimm(r,vec2(zyl(q-vec3(0,(ky+3.4)*0.5,0),0.14,(3.4-ky)*0.5),8.0));        // upper rod slides out of the cylinder
    r=nimm(r,vec2(zyl(q-vec3(0,0.93,0),0.64,0.025),2.0));
    vec3 g=vec3(x-3.7,p.y-2.4,z-gr*0.5); g.z=mod(p.z,gr)-gr*0.5;
    float w=radV0(ruck(B)*0.19635*s, mod(floor(p.z/gr),2.0)*2.0-1.0);
    Lx(g,w); r=nimm(r,vec2(zahnrad(g.zyx,1.15,14.0,w,0.12),1.0)); L(vec3(x,p.y,z));
    r=nimm(r,vec2(box(vec3(x-4.4,p.y-3.0,z),vec3(0.25,3.0,1.3)),0.0));
    r=nimm(r,vec2(box(vec3(p.x,p.y-5.4,z),vec3(4.4,0.2,0.16))-0.02,0.0));
    r=nimm(r,vec2(length(vec2(x-1.5,p.y-5.0))-0.16,1.0));
  }
#endif
#if !defined(VARIANTE) || VARIANTE==1
  if(V==1){                // wall of gears
    L(p); r=start(vec2(box(p-vec3(0,0,1.4),vec3(40,30,0.2)),5.0));
    vec2 gr=vec2(2.36,2.36);
    vec2 id=floor(p.xy/gr+0.5);
    for(int k=0;k<2;k++){
      vec2 j=id+(k==0?vec2(0.0):vec2(abs(p.x/gr.x-id.x)>abs(p.y/gr.y-id.y)?sign(p.x/gr.x-id.x):0.0, abs(p.x/gr.x-id.x)>abs(p.y/gr.y-id.y)?0.0:sign(p.y/gr.y-id.y)));
      float par=mod(j.x+j.y,2.0)*2.0-1.0;
      vec3 q=p-vec3(j*gr,0.0);
      float wz=par*ruck(B)*0.19635+(par>0.0?0.19635:0.0);
      Lr(q+vec3(0,0,h21(j)),wz); r=nimm(r,vec2(zahnrad(q,1.1,16.0,wz,0.16),h21(j+uSeed)<0.4?1.0:0.0)); L(q);
      r=nimm(r,vec2(length(q.xy)-0.07>0.0?max(length(q.xy)-0.07,abs(q.z)-0.42):abs(q.z)-0.42,2.0));
    }
    // large gear in front
    vec3 q=p-vec3((h11(uSeed)-0.5)*5.0,2.2-1.0*uEin,-1.2);
    Lr(q,-ruck(B)*0.19635); r=nimm(r,vec2(zahnrad(q,1.7+0.04*uKick,24.0,-ruck(B)*0.19635,0.2),1.0));
    // push rod
    float hh=hub(B*0.5); L(p-vec3(0,hh*2.5,0));
    r=nimm(r,vec2(box(p-vec3(-4.0+8.0*step(0.5,h11(uSeed+1.0)),0.5+hh*2.5,-1.85),vec3(0.3,2.0,0.25))-0.08,0.0));
  }
#endif
#if !defined(VARIANTE) || VARIANTE==2
  if(V==2){                // field of cylinders
    vec2 gr=vec2(1.7,1.7); vec2 id=floor(p.xz/gr+0.5); vec3 q=p; q.xz-=id*gr;
    float gasse=step(0.5,abs(id.x));
    L(q+vec3(mod(id.x,7.0),0,mod(id.y,5.0)));
    float h=hub(B-id.y*0.25-abs(id.x)*0.125)*(0.25+0.75*E)*(0.5+h21(vec2(id.x,mod(id.y,4.0))+uSeed))*gasse;
    float k=zyl(q-vec3(0,0.3,0),0.66,0.3*gasse+0.01)-0.02;
    k=min(k,zyl(q-vec3(0,0.55+h*0.8,0),0.3,h*0.8+0.05));
    r=nimm(r,vec2(k,0.0));
    float kopf=zyl(q-vec3(0,0.75+h*1.6,0),0.56,0.2)-0.05;
    L(q-vec3(0,h*1.6,0));
    r=nimm(r,vec2(max(kopf,0.5-abs(id.x)),1.0));
    r=nimm(r,vec2(max(zyl(q-vec3(0,0.62,0),0.69,0.02),0.5-abs(id.x)),2.0));
    r.x=min(r.x,0.45+max(0.0,p.y-3.0));      // safe step size between the cells
    L(p);
    r=nimm(r,vec2(abs(abs(p.x)-0.55)-0.06>0.0?length(vec2(abs(abs(p.x)-0.55),p.y))-0.07:p.y-0.05,1.0));
  }
#endif
#if !defined(VARIANTE) || VARIANTE==3
  if(V==3){                // large press: blank arrives from the back, gets flat, leaves to the front
    float f=fract(uLoop*8.0), y=presseY(f);
    r=nimm(r,vec2(zyl(p-vec3(0,0.35,0),1.35,0.35)-0.05,0.0));                   // base up to 0.75
    r=nimm(r,vec2(kasten(p-vec3(0,0.68,2.05),vec3(0.95,0.07,0.85),0.02),1.0));  // infeed table
    vec3 ka=p-vec3(0,0.30,-2.65);                                               // catch box with a bed of embers
    r=nimm(r,vec2(max(kasten(ka,vec3(1.05,0.30,0.92),0.03),-box(ka-vec3(0,0.3,0),vec3(0.93,0.45,0.80))),0.0));
    r=nimm(r,vec2(max(box(ka-vec3(0,-0.12,0),vec3(0.93,0.18,0.80)), p.y-0.36-0.06*noise(p.xz*7.0)),7.0));
    float g=fract(f-0.84);                                                      // path of the pieces
    float zurueck=smoothstep(0.35,0.45,g);
    vec3 o1=vec3(0.0,AMBOSS-zurueck*zurueck*0.62,-2.65*smoothstep(0.0,0.35,g));      // finished disc
    if(g<0.45) r=werkstueck(r,p,o1,o1.y+SLUG_F,0.0,fract(f-0.71));
    float top=AMBOSS+SLUG_H; if(f<0.84) top=presseTop(f);                           // new blank
    r=werkstueck(r,p,vec3(0.0,AMBOSS,3.4*(1.0-smoothstep(0.2,0.6,g))),top,1.0,max(min(f,0.84)-0.71,0.0)*step(f,0.8399));
    cQ=p-vec3(0,y-0.08,0); cM=mat3(1); cW=0.0; r=nimm(r,vec2(zyl(p-vec3(0,y+0.35,0),1.1,0.35)-0.08,6.0));
    L(p);
    r=nimm(r,vec2(zyl(p-vec3(0,y+2.7,0),0.42,2.0),8.0));
    L(p); r=nimm(r,vec2(zyl(p-vec3(0,6.0,0),1.2,0.8)-0.05,0.0));
    vec3 q=p; q.x=abs(q.x)-2.5;
    r=nimm(r,vec2(box(q-vec3(0,3.0,0.3),vec3(0.3,3.2,0.45))-0.04,0.0));
    vec3 ni=vec3(abs(q.x)-0.19, mod(p.y,0.42)-0.21, q.z-0.3+0.47);               // rivets on the columns
    r=nimm(r,vec2(max(length(ni)-0.05,p.y-6.0),0.0));
    q.x=abs(p.x)-4.3;
    float wg=ruck(B)*0.19635*sign(p.x), wk=radV3(wg);
    vec3 g1=q-vec3(0,2.6,0.9), g2=g1-vec3(RAD_V3,-0.1);
    Lr(g1,wg); r=nimm(r,vec2(zahnrad(g1,1.3,18.0,wg,0.18),1.0));
    Lr(g2,wk); r=nimm(r,vec2(zahnrad(g2,R_KLEIN,13.0,wk,0.18),0.0));
    L(p); r=nimm(r,vec2(box(p-vec3(0,4.0,3.0),vec3(20,8,0.3)),5.0));
    vec3 w=p; w.x=mod(w.x,1.5)-0.75;
    r=nimm(r,vec2(box(w-vec3(0,4.0,2.65),vec3(0.07,8,0.08)),0.0));
  }
#endif
#if !defined(VARIANTE) || VARIANTE==4
  if(V==4){                // conveyor: furnace, press, bars
    float u=uLoop*8.0, f=fract(u), weg=bandWeg(u);
    float zb=p.z+weg*TEIL;                                    // travels with the belt
    L(p); r=start(vec2(p.y+1.0,3.0));
    // link belt of steel plates with hinge bolts
    float g=mod(zb,0.55)-0.275;
    float platte=kasten(vec3(p.x,p.y-0.70,g),vec3(1.45,0.22,0.262),0.035);
    float traeger=box(vec3(p.x,p.y-0.62,0),vec3(1.38,0.12,1.0));
    float zk=p.z-(PZ+5.6*TEIL);
    cQ=vec3(p.x,p.y,zb); cM=mat3(1); cW=0.0;
    r=nimm(r,vec2(max(min(platte,traeger),-zk-30.0),4.0));
    float gz=mod(zb+0.275,0.55)-0.275;
    r=nimm(r,vec2(max(length(vec2(p.y-0.70,gz))-0.06,abs(abs(p.x)-1.50)-0.09),1.0));
    L(p);
    vec3 q=p; q.x=abs(q.x);
    float naht=mod(p.z,1.2)-0.6;
    r=nimm(r,vec2(length(q.xy-vec2(1.70,0.86))-0.10-0.022*smoothstep(0.07,0.02,abs(naht)),1.0));
    r=nimm(r,vec2(length(q.xy-vec2(4.2,0.2))-0.45-0.05*smoothstep(0.10,0.04,abs(naht)),0.0));
    // block
    float i=floor((p.z-PZ)/TEIL+weg+0.5);
    vec4 bl=block(i,u);
    if(bl.x<PZ+4.6*TEIL){
      float H=bl.y-BANDOBEN, breit=(bl.z-0.09*bl.w)/0.46;
      vec3 b=vec3(p.x-(h11(mod(i,8.0))-0.5)*0.12, p.y-BANDOBEN-H*0.5, p.z-bl.x);
      b.xz*=rot((h11(mod(i,8.0)+7.0)-0.5)*0.22);
      float t=sat(1.0-pow(2.0*b.y/H,2.0));                      // bulge: widest at half height
      vec3 halb=vec3(0.44*breit+0.09*bl.w*t, H*0.5+0.11*smoothstep(0.0,0.08,bl.w), 0.46*breit+0.09*bl.w*t);
      float d=kasten(b,halb,mix(0.17,0.07,bl.w));
      vec3 o=vec3(b.x/breit,b.y/H,b.z/breit);
      d+=(n3d(o*vec3(4.0,2.5,4.0)+mod(i,8.0)*3.0)-0.5)*mix(0.17,0.05,bl.w);
      d+=(n3d(o*11.0+mod(i,8.0))-0.5)*0.03;
      float riss=abs(n3d(o*vec3(3.3,1.0,3.3)+11.0)-0.5);
      d+=0.035*bl.w*smoothstep(0.07,0.0,riss)*smoothstep(0.55,0.95,length(o.xz)*2.0);   // slight edge cracks
      d=max(d, p.y-bl.y);                                       // never above the top edge
      d=min(d*0.62, abs(mod(p.z-PZ+weg*TEIL,TEIL)-TEIL*0.5)+0.25);
      if(d<r.x){ bI=i; bQ=bl.w; bOben=bl.y; bLok=o;
        bAlter = i<floor(u)+0.5 ? u-(i-1.0)-0.71 : (i<floor(u)+1.5 ? max(f-0.71,0.0) : 0.0); }
      cQ=o+vec3(mod(i,8.0)*2.0,0,0); cM=mat3(1); r=nimm(r,vec2(d,2.0));
    }
    L(p);
    // furnace: the glowing lumps come out here
    vec3 o=vec3(p.x,p.y,p.z-(PZ+4.9*TEIL));
    float ofen=max(kasten(o-vec3(0,1.6,0),vec3(2.9,2.6,0.8),0.1), -box(o-vec3(0,1.2,-0.4),vec3(1.2,0.95,1.0)));
    r=nimm(r,vec2(ofen,0.0));
    r=nimm(r,vec2(box(o-vec3(0,1.2,0.57),vec3(1.2,0.95,0.04)),7.0));
    // beam bridges with gears (from the press on, every 6.4), rivets
    float j=clamp(floor((p.z-PZ)/6.4+0.5),0.0,3.0); float zj=p.z-PZ-j*6.4;
    float feder = j<0.5 ? sin((f-0.71)*90.0)*exp(-max(f-0.71,0.0)*22.0)*step(0.71,f)*0.035 : 0.0;
    vec3 pf=p; pf.y+=feder*smoothstep(0.0,4.0,p.y);
    float pfosten=box(vec3(q.x-3.15,pf.y-1.8,zj),vec3(0.24,2.8,0.3))-0.04;
    float riegel=box(vec3(p.x,pf.y-4.6,zj),vec3(3.45,0.35,0.45))-0.05;
    float niete=length(vec3(abs(q.x-3.15)-0.15,mod(pf.y,0.42)-0.21,abs(zj)-0.34))-0.05;
    niete=max(niete,p.y-4.3);
    float niete2=length(vec3(mod(p.x,0.42)-0.21,abs(pf.y-4.6)-0.24,abs(zj)-0.50))-0.05;
    niete2=max(niete2,abs(p.x)-3.4);
    r=nimm(r,vec2(min(pfosten,riegel),0.0));
    r=nimm(r,vec2(min(niete,niete2),0.0));
    float zw=p.z-PZ-j*6.4+0.66; float w=ruck(B)*0.19635;
    Lr(vec3(q.x-3.5,p.y-1.6,zw),w); r=nimm(r,vec2(zahnrad(vec3(q.x-3.5,p.y-1.6,zw),0.95,14.0,w,0.16),1.0)); L(p);
    r=nimm(r,vec2(max(length(vec2(q.x-3.5,p.y-1.6))-0.11,abs(zj+0.45)-0.3),8.0));
    // the press
    vec3 s=vec3(p.x,p.y,p.z-PZ);
    float ys=stempelUnten(f);
    cQ=vec3(s.x,s.y-ys,s.z); cM=mat3(1); cW=0.0;
    float kopf=kasten(s-vec3(0,ys+0.26,0),vec3(0.98,0.26,STEMPEL_Z),0.05);
    kopf+=(noise(s.xz*5.0)-0.5)*0.012*step(s.y,ys+0.08);        // dents on the striking face
    kopf=max(kopf, ys-p.y);
    r=nimm(r,vec2(kopf,6.0));
    r=nimm(r,vec2(kasten(s-vec3(0,ys+0.62,0),vec3(0.5,0.11,0.45),0.04),6.0));
    r=nimm(r,vec2(zyl(s-vec3(0,ys+1.45,0),0.21,0.85),8.0));
    L(p);
    r=nimm(r,vec2(zyl(vec3(s.x,pf.y-3.95,s.z),0.36,0.34)-0.03,0.0));
    r=nimm(r,vec2(zyl(vec3(s.x,pf.y-3.60,s.z),0.40,0.05)-0.02,1.0));
  }
#endif
#if !defined(VARIANTE) || VARIANTE==5
  if(V==5){                        // turbine from inside
    float rad=length(p.xy);
    float i=floor(p.z/3.2+0.5); float z=p.z-i*3.2; float par=mod(i,2.0)*2.0-1.0;
    L(p); r=start(vec2(3.5-rad,0.0));
    float zr=p.z-(floor(p.z/3.2)+0.5)*3.2;
    r=nimm(r,vec2(length(vec2(rad-3.45,zr))-0.22,1.0));
    r=nimm(r,vec2(length(vec2(rad-3.42,abs(zr)-0.55))-0.07,2.0));
    float a=atan(p.y,p.x)+par*(ruck(B)*0.14+B*0.06)+mod(i,4.0)*0.3;
    float sek=TAU/11.0; float aa=(fract(a/sek+0.5)-0.5)*sek;
    float tang=aa*rad;
    float blatt=max(max(abs(z-tang*0.85*par)*0.72-0.035, abs(tang)-0.2*rad), max(2.05-rad, rad-3.4));
    float wb=par*(ruck(B)*0.14+B*0.06)+mod(i,4.0)*0.3;
    Lr(vec3(p.xy,z),wb); r=nimm(r,vec2(blatt*0.75,1.0)); L(p);
    r=nimm(r,vec2(length(vec2(rad-2.05,z))-0.09,0.0));
    r=nimm(r,vec2(rad-0.32-0.04*uKick,0.0));
    r=nimm(r,vec2(length(vec2(rad-0.36,abs(z)-1.6))-0.09,2.0));
  }
#endif
  return r;
}
vec3 normale(vec3 p){
  vec2 k=vec2(1,-1); float h=0.004;
  return normalize(k.xyy*szene(p+k.xyy*h).x+k.yyx*szene(p+k.yyx*h).x+k.yxy*szene(p+k.yxy*h).x+k.xxx*szene(p+k.xxx*h).x);
}
// screen: clip as a glowing projection
vec3 leinwand(vec2 uv){
  vec3 k=clipbild(uv);
  float l=dot(k,vec3(0.3,0.6,0.1));
  vec3 duo=mix(cSta*0.03,cOra,smoothstep(0.04,0.45,l))+vec3(1.0,0.8,0.55)*smoothstep(0.45,0.85,l);
  float scan=0.85+0.15*sin(uv.y*420.0);
  vec2 g=abs(uv-0.5)*2.0;
  return mix(duo,k,0.3)*scan*smoothstep(1.0,0.82,max(g.x,g.y));
}
vec3 umgebung(vec3 r){       // what bright metal reflects: cold ceiling, glow from below, window band
  vec3 c = cSta*(0.05+0.35*smoothstep(-0.1,0.9,r.y)) + cOra*0.22*smoothstep(0.2,-0.8,r.y);
  c += cSta*0.9*smoothstep(0.12,0.0,abs(r.y-0.45))*smoothstep(0.2,0.8,abs(sin(atan(r.x,r.z)*3.0)));
  c += cOra*0.5*smoothstep(0.18,0.0,abs(r.y+0.1))*smoothstep(0.6,0.95,sin(atan(r.x,r.z)*2.0+1.0));
  return c;
}
vec3 bild(vec2 FC){
#ifndef VARIANTE
  V=variante(6);
#endif
  E=uEnergie; B=uBeat;
  float S0=fahrt(B,E); BAND=6.4*uLoop; float SW=TAU*uLoop;
  cSta=farbe(vec3(0.55,0.6,0.68)); cOra=farbe(vec3(1.0,0.48,0.1));
  vec2 uv=(FC-0.5*uRes)/uRes.y;
  float seite=h11(uSeed)<0.5?-1.0:1.0;
  vec3 ro,ta,L1,P1; float brenn=1.4;
  vec3 schirmO; vec2 schirmG;
  if(V==0){ float z=9.6*uLoop+4.8*floor(h11(uSeed)*5.0);
    ro=vec3(seite*(0.9-1.4*uEin),mix(1.2,3.6,uEin*uEin),z); ta=ro+vec3(-seite*0.15,0.15-0.4*uEin,1.0); brenn=1.15;
    P1=ro+vec3(0,2.5-ro.y*0.5,11.0); schirmO=vec3(0,2.6,ro.z+9.0); schirmG=vec2(5.2,2.93); }
  else if(V==1){ ro=vec3(seite*(3.0-5.0*uEin)+1.1*sin(SW),1.0+1.5*uEin,-7.5+1.5*E+uEin); ta=vec3(ro.x*0.4,1.6,0); brenn=1.6;
    P1=vec3(-seite*3.5,4.5,-1.0); schirmO=vec3(seite*2.0,1.4,-0.6); schirmG=vec2(4.8,2.7); }
  else if(V==2){ float z=6.8*uLoop;
    ro=vec3(seite*0.4*sin(uEin*TAU),mix(5.2,2.2,uEin),z-2.0); ta=vec3(0,0.6,z+4.0); brenn=1.35;
    P1=vec3(0,1.2,z+9.0); schirmO=vec3(0,3.2,z+14.0); schirmG=vec2(9.0,5.0); }
  else if(V==3){ float a=seite*(0.6-0.9*uEin)+0.16*sin(SW); float d=mix(8.0,6.0,uEin)+(1.0-E);
    ro=vec3(sin(a)*d,mix(0.9,3.4,uEin),-cos(a)*d); ta=vec3(0,2.0,0); brenn=1.45;
    P1=vec3(0,1.0,-0.6); schirmO=vec3(0,4.0,2.55); schirmG=vec2(6.4,3.6); }
  else if(V==4){
    ro=vec3(seite*(2.75+0.22*sin(TAU*uLoop)),3.05+0.14*cos(TAU*uLoop),0.15+0.2*sin(TAU*uLoop));
    ta=vec3(0.0,1.35,PZ+0.35); brenn=1.45;
    P1=vec3(0.0,1.5,PZ+1.0); schirmO=vec3(0,3.3,PZ+22.0); schirmG=vec2(8.0,4.5); }
  else { float z=12.8*uLoop; float w=0.6*sin(SW)*seite+uSeed;
    ro=vec3(cos(w)*1.15,sin(w)*1.15,z); ta=ro+vec3(-ro.x*0.16,-ro.y*0.16,1.0); brenn=0.85;
    P1=vec3(0,0,z+9.0); schirmO=vec3(0,0,z+7.5); schirmG=vec2(3.6,2.3); }
  // shudder on the kick
  ro.y+=0.025*uKick*E*sin(uT*34.0);
  if(V==4){ float ft=fract(uLoop*8.0); ro.y+=0.03*sin(ft*160.0)*exp(-max(ft-0.64,0.0)*30.0)*step(0.64,ft); }
  vec3 f=normalize(ta-ro), rr=normalize(cross(vec3(0,1,0),f)), up=cross(f,rr);
  if(V==5){ vec2 k=rot(0.25*sin(SW)*seite)*uv; uv=k; }
  vec3 rd=normalize(f*brenn+rr*uv.x+up*uv.y);

  float t=0.0; float m=-1.0; float weit=28.0;
  for(int i=0;i<60;i++){
    vec2 h=szene(ro+rd*t);
    if(h.x<0.002+0.0012*t){ m=h.y; break; }
    t+=min(h.x,2.0);
    if(t>weit) break;
  }
  if(m<0.0 && t<weit){ vec2 h=szene(ro+rd*t); if(h.x<0.08) m=h.y; }
  vec3 nebel=cSta*0.012+cOra*0.006;
  vec3 c=nebel;
  float glut=0.55+0.45*uBass+0.5*uKick;
  if(m>-0.5){
    vec3 p=ro+rd*t; vec3 n=normale(p);
    float ao=sat(0.35+2.6*szene(p+n*0.25).x);
    bool wandflaeche=m>4.5&&m<5.5; if(wandflaeche) m=0.0;
    float art=m; if(m>5.5){ m = m<6.5 ? 1.0 : (m<7.5 ? 2.0 : 1.0); }
    vec3 alb=m<0.5?cSta*0.16:(m<1.5?cSta*0.6:(m<2.5?cOra:cSta*0.06));
    if(m>3.5) alb=cSta*(0.04+0.09*smoothstep(0.28,0.4,abs(fract((p.z+BAND)*1.5625)-0.5)));
    // texture in the object space of the part
    szene(p);
    vec3 nl=gM*n, dx, dy; txGrad(rd,t,n,dx,dy); dx=gM*dx; dy=gM*dy;
    Mat mt; float metall=0.0;
    if(wandflaeche){
      if(V==1) mt=txMat(tx_brick_c,tx_brick_n,tx_brick_o,gQ,nl,dx,dy,1.8);
      else mt=txMat(tx_concrete_raw_c,tx_concrete_raw_n,tx_concrete_raw_o,gQ,nl,dx,dy,2.6);
      alb=txTon(mt,cSta*(V==1?0.11:0.13),0.35);
    } else if(m<0.5){
      mt=txMat(tx_rust_steel_c,tx_rust_steel_n,tx_rust_steel_o,gQ,nl,dx,dy,1.3);
      float l=max(txLum(mt.alb),0.03);
      float rost=smoothstep(1.03,1.3,mt.alb.r/max(mt.alb.b,0.03))*0.75;          // rust stays rust brown, the paint steel blue
      alb=mix(cSta*0.22,vec3(0.22,0.075,0.025),rost)*pow(mt.det,1.5); metall=0.4*(1.0-rost);
    } else if(art>5.5&&art<6.5){     // ram: own ground-finish texture, grinding marks horizontal
      mt=txMat(tx_steel_ground_c,tx_steel_ground_n,tx_steel_ground_o,gQ,nl,dx,dy,1.0);
      alb=cSta*0.3; metall=0.9;
    } else if(m>1.5&&m<2.5){         // scale on the glowing piece
      mt=txMat(tx_forge_scale_c,tx_forge_scale_n,tx_forge_scale_o,gQ,nl,dx,dy,1.1);
    } else if(m<1.5){
      mt=txMat(tx_steel_brushed_c,tx_steel_brushed_n,tx_steel_brushed_o,gQ,nl,dx,dy,0.9);
      vec3 ob=txMat(tx_concrete_raw_c,tx_concrete_raw_n,tx_concrete_raw_o,gQ+2.7,nl,dx,dy,1.7).alb;   // oil stains
      float fleck=clamp(txLum(ob)/0.45,0.45,1.35);
      alb=cSta*0.36*pow(mt.det,2.8)*pow(fleck,1.4); metall=1.0; mt.rau=clamp(mt.rau*(1.7-fleck),0.12,0.8);
    } else if(m>2.5&&m<3.5){
      mt=txMat(tx_checker_plate_c,tx_checker_plate_n,tx_checker_plate_o,gQ,nl,dx,dy,0.9);
      alb=cSta*0.12*pow(mt.det,1.6); metall=0.8;
    } else {
      mt=txMat(tx_rust_steel_c,tx_rust_steel_n,tx_rust_steel_o,gQ,nl,dx,dy,1.1);
      alb*=pow(mt.det,1.4);
    }
    if(V!=2&&V!=5){
      if(art>3.5&&art<4.5){      // link belt: polished wear tracks, scratches, scale remains
        float krz=smoothstep(0.62,0.9,noise(vec2(gQ.x*38.0,gQ.z*1.6)));
        float zunder=smoothstep(0.62,0.75,noise(gQ.xz*4.3)*0.6+noise(gQ.xz*13.0)*0.4);
        float kante=smoothstep(0.18,0.255,abs(mod(gQ.z,0.55)-0.275));
        alb=cSta*(0.05+0.09*krz+0.05*kante)*pow(mt.det,1.3); metall=0.75; mt.rau=0.62-0.3*krz-0.15*kante;
        alb=mix(alb,vec3(0.012,0.010,0.009),zunder*0.85); mt.rau=mix(mt.rau,0.9,zunder);
      } else if(art>5.5&&art<6.5){   // ram: ground, temper colours, soot at the lower edge
        float spur=sat(0.5+1.6*(mt.det-1.0));
        alb=vec3(0.10,0.12,0.15)*(0.6+0.8*spur)*pow(mt.det,1.6); metall=0.9; mt.rau=clamp(mt.rau,0.14,0.5);
        float h=gQ.y+0.07*(noise(gQ.xz*4.0)-0.5);
        alb*=mix(vec3(1.0),vec3(1.5,1.05,0.45),smoothstep(0.34,0.20,h));   // straw yellow
        alb*=mix(vec3(1.0),vec3(0.75,0.5,0.95),smoothstep(0.24,0.13,h));   // purple
        alb*=mix(vec3(1.0),vec3(0.45,0.6,1.25),smoothstep(0.16,0.07,h));   // blue
        float russ=smoothstep(0.13,0.0,h)+0.7*smoothstep(0.55,0.8,noise(gQ.xy*5.0+gQ.z*3.0))*smoothstep(0.5,0.1,h);
        alb=mix(alb,vec3(0.012),sat(russ)*0.85); mt.rau=mix(mt.rau,0.85,sat(russ));
      } else if(art>7.5){            // piston rod: oil film
        float oel=smoothstep(0.45,0.7,noise(vec2(atan(n.z,n.x)*3.0,p.y*1.3)));
        alb=cSta*0.34*pow(mt.det,1.6)*mix(1.0,0.28,oel); metall=1.0; mt.rau=mix(0.35,0.07,oel);
      } else if(art<0.5){            // flaked paint over rust, weld seams
        float lack=smoothstep(0.50,0.54,noise(vec2(p.x+p.z,p.y)*2.3)*0.65+noise(vec2(p.x-p.z,p.y)*9.0)*0.35);
        alb=mix(alb,vec3(0.028,0.055,0.058)*pow(mt.det,0.8),lack); metall=mix(metall,0.25,lack); mt.rau=mix(mt.rau,0.34,lack);
      } else if(art>2.5&&art<3.5){   // oil stains on the floor
        float oel=smoothstep(0.55,0.68,noise(p.xz*0.7+3.0)*0.7+noise(p.xz*3.1)*0.3);
        alb*=1.0-0.7*oel; mt.rau=mix(mt.rau,0.05,oel);
      }
    }
    float nass = (m>2.5&&m<3.5) ? smoothstep(0.48,0.7,noise(p.xz*0.9)+(1.0-mt.det)*0.2) : 0.0;
    vec3 n0=n;
    if(!(m>1.5&&m<2.5)) n=normalize(mix(transpose(gM)*mt.n,n0,nass*0.9));
    if(V!=2&&V!=5&&art>5.5&&art<6.5) n=normalize(n+0.10*vec3(noise(gQ.xy*7.0+gQ.z)-0.5,0.0,noise(gQ.zy*7.0+4.0)-0.5));
    // dirt and soot in the joints
    float dreck=(1.0-ao)*(0.6+0.8*noise(p.xz*3.0+p.y*2.0));
    alb*=1.0-0.7*sat(dreck);
    float rauh=mix(mt.rau,0.06,nass);
    L1=normalize(vec3(-seite*0.6,0.8,-0.35));
    vec3 lv=P1-p; float ld=length(lv); lv=lv/ld;
    float licht=(V==1?0.9:(V==4?1.3:(V==5?0.75:1.0)))*glut*(0.4+E)*9.0/(1.0+ld*ld*0.18);
    vec3 rf=reflect(rd,n);
    float glanz=mix(110.0,9.0,sat(rauh*1.3));
    c=alb*(sat(dot(n,L1))*vec3(0.55,0.65,0.85)*1.35+0.08+0.14*sat(n.y));
    c+=alb*cOra*sat(dot(n,lv))*licht*0.5;
    c+=(m<1.5&&m>0.5?cSta:cSta*0.35)*pow(sat(dot(rf,L1)),glanz)*1.6*(1.0-rauh);
    float fres=pow(1.0-sat(-dot(n,rd)),4.0);
    c+=umgebung(rf)*(metall*(1.0-rauh)*(m>0.5&&m<1.5?0.8*pow(mt.det,1.5):0.55)+nass*(0.15+0.8*fres))*mt.ao*(1.0-0.6*sat(dreck))*(wandflaeche?0.0:1.0);
    c+=cOra*pow(sat(dot(rf,lv)),glanz)*licht*0.35;
    c+=cOra*pow(1.0-sat(-dot(n,rd)),3.0)*0.08*licht;
    c*=ao;
    if(m>1.5&&m<2.5) c=cOra*(0.07+1.3*uKick+0.45*uBass)*(0.45+0.55*E)*(0.45+1.1*noise(p.xz*5.0+vec2(0.0,uT*0.8)))*(0.4+0.6*sat(dot(n,-rd)*1.5));
    if(m>2.5&&m<3.5){     // floor: wet chequer plate, reflects the glow
      vec2 g=fract(p.xz*1.4)-0.5;
      c*=0.6+0.4*smoothstep(0.46,0.42,max(abs(g.x),abs(g.y)));
      c+=cOra*pow(sat(dot(rf,lv)),6.0)*licht*0.12*(0.3+noise(p.xz*2.0));
      c+=cOra*step(0.465,max(abs(g.x),abs(g.y)))*0.04*uBass*licht*(1.0-smoothstep(4.0,10.0,t));
    }
    if((V==4||V==3)&&art>1.5&&art<2.5){
      vec3 o=gQ;                                               // object space, grows with the pressing
      float heiss=mix(1.0,0.16+0.84*exp(-bAlter*0.95),step(1e-4,bAlter));   // it cools after the stroke
      float kern=1.0-smoothstep(0.30,0.56,length(o.xz))*0.55-smoothstep(0.05,0.5,o.y)*0.45;
      vec2 a=o.xz*4.6+o.y*2.6+0.55*vec2(n3d(o*5.0+2.0)-0.5,n3d(o*5.0+9.0)-0.5), c0=floor(a), fa=fract(a); float d1=8.0,d2=8.0, zell=0.0;       // scales: Voronoi
      for(int yy=-1;yy<=1;yy++) for(int xx=-1;xx<=1;xx++){
        vec2 g=vec2(xx,yy); vec2 cc=c0+g; vec2 pt=g+vec2(h21(cc),h21(cc+31.7))-fa+0.25*(noise(a*3.0)-0.5);
        float d=dot(pt,pt); if(d<d1){ d2=d1; d1=d; zell=h21(cc+5.3); } else if(d<d2) d2=d; }
      float spalt=sqrt(d2)-sqrt(d1);
      float frisch=bQ*(1.0-smoothstep(0.0,0.55,bAlter));        // the stroke makes the scale flake off
      float decke=step(mix(0.34,0.72,frisch)-0.18*step(0.35,bAlter),zell);
      float schuppe=decke*smoothstep(0.02,0.13,spalt+0.07*(noise(a*4.0)-0.5)+0.07*(noise(a*13.0)-0.5));
      float T=heiss*(0.62+0.45*kern+0.18*noise(a*5.0+uT*0.0));
      vec3 glut=vec3(1.25,0.27,0.012)*pow(T,2.6)+vec3(0.34,0.016,0.001)*T+vec3(0.7,0.42,0.10)*sat(T-0.98);
      glut*=0.72+0.55*noise(a*7.0);
      // scale: dark flake, edges raised, catches grazing light
      vec3 nz=normalize(mix(n,transpose(gM)*mt.n,0.9)+0.2*vec3(noise(a*11.0)-0.5,noise(a*11.0+9.0)-0.5,noise(a*11.0+19.0)-0.5));
      vec3 zc=vec3(0.022,0.018,0.017)*pow(mt.det,2.2)*(0.25+1.8*sat(dot(nz,L1)))
             +vec3(0.55,0.65,0.85)*0.10*pow(sat(dot(reflect(rd,nz),L1)),10.0)+vec3(0.35,0.05,0.0)*heiss*heiss*smoothstep(0.35,0.05,spalt);
      c=mix(glut,zc,schuppe*0.96)*(0.75+0.25*ao);
    }
    if(V==4||V==3){
      float ft=fract(uLoop*8.0);
      float kontakt=smoothstep(0.62,0.66,ft)*exp(-max(ft-0.71,0.0)*7.0)+exp(-ft*7.0)*0.135;     // striking face keeps glowing
      if(art>5.5&&art<6.5) c+=vec3(1.3,0.28,0.02)*kontakt*smoothstep(0.10,0.0,gQ.y)*0.9;
      if(art>6.5&&art<7.5) c=vec3(1.6,0.45,0.04)*(0.35+0.9*noise(p.xy*3.0+vec2(0,uLoop*40.0)))*smoothstep(-0.2,1.9,2.2-p.y);
      if(V==3&&art>6.5&&art<7.5){   // bed of embers: dark coals, breathing slowly
        float ko=noise(p.xz*11.0), gl=smoothstep(0.45,0.75,noise(p.xz*5.0)*0.6+ko*0.4);
        c=vec3(0.018,0.011,0.009)*(0.5+ko)+vec3(0.8,0.16,0.008)*gl*(0.75+0.25*sin(TAU*uLoop*3.0+ko*6.0));
      }
      // light of the hot blocks on the surroundings
      if(art<1.5||art>2.5) for(int k=0;k<3;k++){
        vec3 lp=(V==3 ? vec3(0.0,1.2,k==0?0.0:(k==1?-2.6:2.4)) : vec3(0.0,1.75,PZ+float(k)*TEIL+0.2))-p; float l=length(lp);
        if(art<6.5) c+=(alb*2.2+vec3(0.004))*vec3(1.0,0.34,0.05)*sat(dot(n,lp/l)*0.8+0.2)/(1.0+l*l*0.9)*(k==0?0.6:1.0);
      }
    }
    if(V==1 && p.z>1.15) c*=0.35;
    if(V==5) c+=cOra*smoothstep(3.0,14.0,t)*0.05*glut;
    c=mix(nebel,c,exp(-t*t*(V==0?0.0035:0.0022)));
  }
  // screen
  if(uClipAn>0.0){
    float ts=(schirmO.z-ro.z)/rd.z;
    if(ts>0.0){
      vec3 p=ro+rd*ts; vec2 q=(p.xy-schirmO.xy)/schirmG+0.5;
      if(q.x>0.0&&q.x<1.0&&q.y>0.0&&q.y<1.0){
        float vorn=smoothstep(-0.3,0.3,t-ts);
        if(V==5) vorn*=smoothstep(1.0,0.55,length((q-0.5)*2.0));
        vec3 k=leinwand(q);
        // V1: projection on the gears, else a free area behind them
        if(V==1) c=mix(c,c*0.4+k*(0.3+dot(c,vec3(4.0))),uClipAn*smoothstep(1.0,0.7,max(abs(q.x-0.5),abs(q.y-0.5))*2.0));
        else c=mix(c,c*0.15+k*0.75,uClipAn*vorn);
      }
    }
    if(m>2.5&&m<3.5){ // reflection in the floor
      vec3 p=ro+rd*t; vec3 rf=reflect(rd,vec3(0,1,0)); float ts2=(schirmO.z-p.z)/rf.z;
      if(ts2>0.0){ vec2 q=((p+rf*ts2).xy-schirmO.xy)/schirmG+0.5;
        if(q.x>0.0&&q.x<1.0&&q.y>0.0&&q.y<1.0) c+=leinwand(q)*0.14*uClipAn; }
    }
  }
  // glow around the light source and light shafts
  float tn=clamp(dot(P1-ro,rd),0.0,t); float dn=length(ro+rd*tn-P1);
  c+=cOra*glut*(0.025+0.1*E)/(0.35+dn*dn*0.6);
  float sx=uv.x-seite*(-0.25)+uv.y*0.45*seite;
  float schacht=pow(noise(vec2(sx*5.0+uSeed,uT*0.12)),3.0)*smoothstep(-0.35,0.6,uv.y);
  c+=cSta*schacht*(0.06+0.05*uSnare);
  if(V==4){            // rain of sparks, three depths
    for(int l=0;l<3;l++){
      float fl=float(l); float n=11.0+fl*9.0;
      vec2 g=vec2((uv.x+uv.y*0.12*seite)*n, uv.y*2.6+uT*(2.2-0.45*fl)+fl*3.7);
      float sp=floor(g.x); g.y+=h11(sp+fl*31.0)*7.0;
      vec3 h=h31(h21(vec2(sp,floor(g.y)+fl*50.0))*613.0);
      float dx=(fract(g.x)-0.3-0.4*h.x)/n; float y=fract(g.y);
      float br=max(0.0012,1.1/uRes.y);
      float strich=br*br/(dx*dx+br*br)*smoothstep(0.0,0.5,y)*smoothstep(0.95,0.8,y)*y;
      c+=mix(cOra,vec3(1.0,0.85,0.6),h.y*0.5)*strich*step(0.93-0.17*E,h.z)*(0.75-0.18*fl)*(0.45+0.8*uHigh+0.6*uKick)*0.3;
    }
  }
  // sparks from the point of impact
  float takt=floor(B);
  vec3 S=vec3(0,0.9,-0.75);
  if(V==0) S=vec3(2.0,0.96,(floor((ro.z+4.0)/4.8)+1.0)*4.8);     // at the glow ring of a piston that is just down
  else if(V==1) S=vec3((h11(uSeed)-0.5)*5.0+(mod(takt,2.0)*2.0-1.0)*1.5,1.2-1.0*uEin,-1.4);
  else if(V==2) S=vec3(0.6*(mod(takt,2.0)*2.0-1.0),0.2,ro.z+5.0);
  else if(V==4) S=vec3(1.1*(mod(takt,2.0)*2.0-1.0),1.2,(floor(ro.z/6.4)+1.0)*6.4);
  else if(V==5) S=vec3((mod(takt,2.0)*2.0-1.0)*1.9,-1.4,ro.z+6.0);
  if(V==4||V==3){          // stroke: sparks and dust sideways out of the contact, in space
    float ft=fract(uLoop*8.0), sek=(ft-0.625)*2.75, nr=mod(floor(uLoop*8.0),8.0);
    float tief=t;
    if(sek>0.0&&sek<0.75){
      for(int i=0;i<60;i++){
        float fi=float(i); vec3 h=h31(fi*17.0+nr*131.0+1.0), h2=h31(fi*29.0+nr*53.0+2.0);
        float sx_=h.x<0.5?-1.0:1.0; float lang=h2.x<0.65?1.0:0.0;
        vec3 ort=lang>0.5?vec3(sx_*0.78,1.42,PZ+(h.z-0.5)*1.3):vec3((h.z-0.5)*1.4,1.42,PZ+sx_*0.66);
        vec3 v=lang>0.5?vec3(sx_*(1.4+3.2*h.y),0.4+2.6*h2.y,(h2.z-0.5)*2.4):vec3((h2.z-0.5)*2.4,0.4+2.4*h2.y,sx_*(1.2+2.6*h.y));
        if(V==3){ float wi=h.z*TAU; vec3 ra=vec3(cos(wi),0,sin(wi)); ort=ra*0.8+vec3(0,1.0,0); v=ra*(1.2+3.0*h.y)+vec3(0,0.3+2.2*h2.y,0); }
        float al=sek*(0.9+0.5*h2.z); float leb=1.0-al/(0.25+0.45*h.z); if(leb<=0.0) continue;
        vec3 pa_=ort+v*al+vec3(0,-4.5*al*al,0), pb_=pa_-(v+vec3(0,-9.0*al,0))*0.035;
        vec3 qa=pa_-ro, qb=pb_-ro; float za=dot(qa,f), zb_=dot(qb,f); if(za<0.3||zb_<0.3||za>tief+0.5) continue;
        vec2 a=vec2(dot(qa,rr),dot(qa,up))/za*brenn, b=vec2(dot(qb,rr),dot(qb,up))/zb_*brenn;
        vec2 pa=uv-a, ba=b-a; float k=sat(dot(pa,ba)/dot(ba,ba)); float d=length(pa-ba*k);
        if(h2.y<0.2){ vec2 e=rot(h.z*6.3+al*14.0*(h.y-0.5))*(uv-a)*za/brenn; float dk=max(abs(e.x)+0.4*abs(e.y),abs(e.y)*2.2); float an=smoothstep(0.034,0.024,dk*(0.8+0.7*h.z))*sat(leb*3.0); c=mix(c,vec3(0.045,0.028,0.02)+vec3(0.5,0.12,0.0)*smoothstep(0.012,0.03,dk)*leb,an); continue; }   // flakes of scale
        c+=mix(vec3(1.0,0.42,0.06),vec3(1.0,0.85,0.55),leb*h.y)*leb*(1.0-0.8*k)*min(1.6,0.0000045/(d*d+0.0000022));
      }
    }
    float sd=(ft-0.64)*2.75; sd=sd<0.0?sd+2.75:sd;               // dust lingers longer
    if(sd<1.3){
      for(int i=0;i<10;i++){
        float fi=float(i); vec3 h=h31(fi*41.0+nr*13.0);
        float sx_=i<5?-1.0:1.0;
        vec3 w=vec3(sx_*(0.95+(0.5+0.9*h.x)*(1.0-exp(-sd*2.5))), 1.12+(0.15+0.5*h.y)*sd, PZ+(h.z-0.5)*1.8)-ro;
        if(V==3){ float wi=fi*0.628+h.z; float ra=0.9+(0.4+0.8*h.x)*(1.0-exp(-sd*2.5)); w=vec3(cos(wi)*ra, 0.95+(0.1+0.4*h.y)*sd, sin(wi)*ra)-ro; }
        float z=dot(w,f); if(z<0.3||z>tief+0.6) continue;
        vec2 m_=vec2(dot(w,rr),dot(w,up))/z*brenn; vec2 dd=(uv-m_)*z/brenn/(0.20+0.45*sd);
        float wolke=exp(-dot(dd,dd)*2.0)*(0.55+0.9*noise(dd*2.6+fi*7.0));
        c=mix(c,vec3(0.11,0.065,0.042),sat(wolke*0.33*smoothstep(0.0,0.12,sd)*(1.0-sd/1.3)));
      }
    }
  }
  vec3 q=S-ro;
  float qz=dot(q,f);
  if(qz>0.5&&V!=4){
    vec2 quelle=vec2(dot(q,rr),dot(q,up))/qz*brenn;
    float gross=clamp(5.0/qz,0.35,1.2);
    int N=int(14.0+40.0*E);
    for(int i=0;i<54;i++){
      if(i>=N) break;
      float fi=float(i);
      float zyk=B*(V==3&&E<=0.5?0.5:1.0)+(V==3?-0.02:h11(fi*3.7)*0.25);
      float nr=floor(zyk); float al=fract(zyk);
      vec3 h=h31(fi*17.0+mod(nr,97.0)*131.0);
      vec3 h2=h31(fi*29.0+mod(nr,89.0)*53.0);
      vec2 v=vec2((h.x-0.5)*2.6,h.y*1.5-0.25)*gross*(0.6+0.6*E);
      vec2 ort=quelle+(V==3?vec2(sign(h.x-0.5)*0.12,0):vec2((h2.x-0.5)*0.3,0));
      vec2 a=ort+v*al+vec2(0,-1.3*gross*al*al);
      if(length(uv-a)>0.25) continue;
      vec2 vv=v+vec2(0,-2.6*gross*al);
      vec2 b=a-vv*0.045;
      vec2 pa=uv-a, ba=b-a; float s=sat(dot(pa,ba)/dot(ba,ba));
      float d=length(pa-ba*s);
      float leb=(1.0-al/(0.4+0.6*h.z)); if(leb<=0.0) continue;
      c+=mix(cOra,vec3(1.0,0.85,0.6),leb*h2.y)*leb*(1.0-s*0.8)*(0.000009/(d*d+0.000005));
    }
  }
  c*=0.72+0.28*E+0.1*uKick+0.06*uSnare;
  vec3 o=film(c*1.25);
  return o;
}
void main(){
  uPix=1.0/(uRes.y*(1.3));
  vec3 o=0.5*(bild(gl_FragCoord.xy+vec2(-0.25,-0.22))+bild(gl_FragCoord.xy+vec2(0.25,0.22)));
  oFarbe=vec4(nachzug(o,vec2(0.5,0.5),0.008,0.15+0.22*uEnergie),1.0);
}
