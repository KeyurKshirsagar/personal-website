precision highp float;
varying vec2 uv;
uniform sampler2D field;
uniform vec2 resolution;
uniform vec3 ink, teal, silver;
uniform float grain, strokeDensity, contrast, brightness;
void main() {
  vec3 channels=texture2D(field,uv).rgb;
  vec2 px=uv*resolution;
  float fleck=fract(52.9829189*fract(dot(px,vec2(.06711056,.00583715))))-.5;
  float stroke=sin(px.x*strokeDensity+px.y*.23+channels.b*7.)*sin(px.y*1.47);
  float tone=clamp((channels.r-.5)*contrast+.5+fleck*grain+stroke*.055,0.,1.);
  vec3 color=mix(mix(ink,teal,channels.g),silver,tone);
  color*=brightness*(1.+fleck*.21)-.11*dot(uv-.5,uv-.5);
  gl_FragColor=vec4(color,1.);
}
