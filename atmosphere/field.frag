precision highp float;
varying vec2 uv;
uniform vec2 resolution, pointer, velocity;
uniform float clock, noiseScale, voronoiScale, distortion, mouseInfluence, movement;
float hash(vec2 p) {
  vec3 h = fract(vec3(p.xyx) * .1031);
  h += dot(h, h.yzx + 33.33);
  return fract((h.x + h.y) * h.z);
}
float noise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
             mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x), f.y);
}
float fbm(vec2 p) {
  float sum=0., weight=.57;
  for(int i=0;i<4;i++) {
    sum += weight*noise(p);
    p=mat2(1.68,1.12,-1.12,1.68)*p+3.1;
    weight*=.48;
  }
  return sum;
}
float cellDistance(vec2 p) {
  float nearest=2.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
    vec2 offset=vec2(float(x),float(y));
    vec2 cell=floor(p)+offset;
    vec2 delta=offset+vec2(hash(cell),hash(cell+16.1))-fract(p);
    nearest=min(nearest,dot(delta,delta));
  }
  return sqrt(nearest);
}
void main() {
  vec2 aspect=vec2(resolution.x/resolution.y,1.);
  vec2 p=(uv-.5)*aspect;
  vec2 delta=(uv-pointer)*aspect;
  float influence=exp(-3.*dot(delta,delta));
  p-=(pointer-.5)*mouseInfluence+velocity*influence;
  p.y+=sin(length(delta)*22.-clock*2.)*length(velocity)*influence*.25;
  float warp=fbm(p*noiseScale+vec2(clock*.28,0.))-.5;
  float sweep=.28*sin(3.5*p.x+clock*movement)+.19*cos(5.2*p.x-1.2);
  float distanceToBand=abs(p.y-sweep-distortion*warp);
  float ribbon=1.-smoothstep(.035,.20,distanceToBand);
  float shoulder=1.-smoothstep(.12,.44,distanceToBand);
  gl_FragColor=vec4(ribbon,shoulder,cellDistance(p*voronoiScale+warp),1.);
}
