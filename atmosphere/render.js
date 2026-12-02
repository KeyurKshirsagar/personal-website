import { settings, fieldUniforms, printUniforms } from "./config.js";
import fieldSource from "./field.frag?raw";
import printSource from "./print.frag?raw";

const vertexSource = `attribute vec2 point; varying vec2 uv;
void main(){uv=point*.5+.5;gl_Position=vec4(point,0.,1.);}`;

export function mountAtmosphere(canvas) {
  const motion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return;
  const programs = [];
  function program(source, uniforms) {
    const p = gl.createProgram();
    programs.push(p);
    for (const [kind, code] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, source]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(p, 0, "point");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    for (const [key,value] of Object.entries(uniforms)) {
      const location = gl.getUniformLocation(p,key);
      if (Array.isArray(value)) gl.uniform3fv(location,value);
      else gl.uniform1f(location,value);
    }
    return p;
  }
  let field, print;
  try {
    field = program(fieldSource, fieldUniforms);
    print = program(printSource, printUniforms);
  } catch (error) {
    console.warn("Using static atmosphere", error);
    programs.forEach(p=>gl.deleteProgram(p));
    return;
  }
  const loc = name => gl.getUniformLocation(field,name);
  const uniforms = Object.fromEntries(["resolution","pointer","velocity","clock"].map(name=>[name,loc(name)]));
  const printSize = gl.getUniformLocation(print,"resolution");
  const triangle=gl.createBuffer(), buffer=gl.createFramebuffer(), texture=gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,triangle);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  for (const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
  for (const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  let width, height, quality = Math.min(devicePixelRatio,settings.resolution);
  let id=0, visible=true, last=0, elapsed=0, slow=0;
  let x=.5,y=.5,targetX=.5,targetY=.5;
  const events=new AbortController();
  const options={signal:events.signal};
  const hero=canvas.closest("header");
  function resize() {
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*quality));
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*quality));
    width=Math.max(1,Math.round(canvas.width*settings.fieldScale));
    height=Math.max(1,Math.round(canvas.height*settings.fieldScale));
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    schedule();
  }
  function draw(now) {
    id=0;
    const dt=last ? Math.min((now-last)/1000,.1) : 0;
    last=now;
    const active=motion.matches;
    elapsed+=active ? dt*settings.speed : 0;
    const dx=targetX-x, dy=targetY-y, ease=1-Math.exp(-9*dt);
    x+=dx*ease; y+=dy*ease;
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.viewport(0,0,width,height);
    gl.useProgram(field);
    gl.uniform2f(uniforms.resolution,canvas.width,canvas.height);
    gl.uniform2f(uniforms.pointer,x,y);
    gl.uniform2f(uniforms.velocity,dx*.32,dy*.32);
    gl.uniform1f(uniforms.clock,elapsed);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.useProgram(print);
    gl.uniform2f(printSize,canvas.width,canvas.height);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.drawArrays(gl.TRIANGLES,0,3);
    canvas.classList.add("rendered");
    slow=active && dt>.034 ? slow+1 : 0;
    if (slow>24 && quality>.6) { quality=Math.max(.6,quality*.8); slow=0; resize(); }
    if (active) schedule();
  }
  function schedule() {
    if (visible && !document.hidden && !id) id=requestAnimationFrame(draw);
  }
  function refresh() {
    cancelAnimationFrame(id); id=0; last=0;
    if (!motion.matches) { elapsed=0; x=y=targetX=targetY=.5; }
    schedule();
  }
  hero.addEventListener("pointermove",e=>{
    if (!motion.matches || e.pointerType==="touch") return;
    const r=hero.getBoundingClientRect();
    targetX=(e.clientX-r.left)/r.width;
    targetY=1-(e.clientY-r.top)/r.height;
  },options);
  hero.addEventListener("pointerleave",()=>{targetX=targetY=.5;},options);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();});
  const resizer=new ResizeObserver(resize);
  observer.observe(hero);resizer.observe(canvas);
  document.addEventListener("visibilitychange",refresh,options);
  motion.addEventListener("change",refresh,options);
  function dispose() {
    events.abort();observer.disconnect();resizer.disconnect();cancelAnimationFrame(id);
    programs.forEach(p=>gl.deleteProgram(p));
    gl.deleteTexture(texture);gl.deleteFramebuffer(buffer);gl.deleteBuffer(triangle);
    canvas.classList.remove("rendered");
  }
  canvas.addEventListener("webglcontextlost",dispose,options);
  window.addEventListener("pagehide",e=>{if (!e.persisted) dispose();},options);
  resize();
}
