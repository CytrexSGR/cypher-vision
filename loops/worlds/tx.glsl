// Shared: triplanar material textures with analytic gradients (anisotropic, no flicker)
struct Mat { vec3 alb; vec3 n; float ao, rau, met, det; };
float uPix = .001;          // angle of one pixel (rad), set by main()
float txLum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
// footprint of a pixel on the surface (n) at distance t along rd
void txGrad(vec3 rd, float t, vec3 n, out vec3 dx, out vec3 dy){
  vec3 a = normalize(cross(rd, abs(rd.y)<.9?vec3(0,1,0):vec3(1,0,0))), b = cross(rd,a);
  float nd = dot(n,rd); nd = (nd<0.?-1.:1.)*max(abs(nd),.06);
  vec3 r1 = rd + a*uPix, r2 = rd + b*uPix;
  float n1 = dot(n,r1), n2 = dot(n,r2);
  n1 = (nd<0.?-1.:1.)*max(abs(n1),.05); n2 = (nd<0.?-1.:1.)*max(abs(n2),.05);
  dx = (r1*(nd/n1) - rd)*t; dy = (r2*(nd/n2) - rd)*t;
}
// p, n in metres or object space; meter = tile size
Mat txMat(sampler2D C, sampler2D N, sampler2D O, vec3 p, vec3 n, vec3 dx, vec3 dy, float meter){
  vec3 w = pow(abs(n), vec3(6.)); w = w/(w.x+w.y+w.z);
  vec3 s = sign(n+1e-6);
  float k = 1./meter;
  vec3 col=vec3(0), orm=vec3(0), nn=vec3(0);
  for(int i=0;i<3;i++){
    float g = i==0?w.x : i==1?w.y : w.z;
    if(g<.02) continue;
    vec2 u  = i==0 ? p.zy : i==1 ? p.xz : p.xy;
    vec2 ux = i==0 ? dx.zy : i==1 ? dx.xz : dx.xy;
    vec2 uy = i==0 ? dy.zy : i==1 ? dy.xz : dy.xy;
    u*=k; ux*=k; uy*=k;
    col += g*textureGrad(C,u,ux,uy).rgb;
    orm += g*textureGrad(O,u,ux,uy).rgb;
    vec3 t = textureGrad(N,u,ux,uy).xyz*2.-1.;
    // whiteout blend per axis
    if(i==0)      nn += g*vec3(s.x*abs(t.z*n.x), t.y+n.y, t.x+n.z);
    else if(i==1) nn += g*vec3(t.x+n.x, s.y*abs(t.z*n.y), t.y+n.z);
    else          nn += g*vec3(t.x+n.x, t.y+n.y, s.z*abs(t.z*n.z));
  }
  float wsum = dot(step(vec3(.02),w), w);
  col=col/wsum; orm=orm/wsum;
  // second, larger scale (rotated) against visible tiling
  vec2 u2 = (abs(n.x)>.6 ? p.zy : abs(n.y)>.6 ? p.xz : p.xy)*k*.2137;
  u2 = mat2(.8,.6,-.6,.8)*u2 + .37;
  float lm = txLum(textureLod(C, u2, 20.).rgb);
  float l2 = txLum(textureLod(C, u2, 5.).rgb);        // soft blotches only, no second set of joints
  float makro = clamp(l2/max(lm,.02), .5, 1.6);
  Mat m;
  m.det = clamp(txLum(col)/max(lm,.02), 0., 2.6) * mix(1., makro, .55);
  m.alb = col; m.n = normalize(nn); m.ao = orm.r; m.rau = clamp(orm.g*mix(1.15,.85,clamp(makro-.5,0.,1.)),.04,1.); m.met = orm.b;
  return m;
}
// pull the colour into the palette: structure from the texture, hue from the world
vec3 txTon(Mat m, vec3 ton, float eigen){
  float l = max(txLum(m.alb), .03);
  vec3 chroma = mix(vec3(1), m.alb/l, eigen);
  return ton*chroma*m.det;
}
