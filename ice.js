// The ice: one shader over one photo. thaw 0 = solid block, 1 = free. Draws only while something moves.
const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;
uniform vec2 size,at;uniform float scale,thaw,frost,hit,time;uniform sampler2D photo;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h(p),h(p+17.3));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+9.)*.15;}
vec3 cell(vec2 p){vec2 i=floor(p),f=fract(p),o=vec2(0);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),q=h2(i+g);float d=length(g+q-f);if(d<a){b=a;a=d;o=q;}else if(d<b)b=d;}return vec3(o,b-a);}
void main(){
 vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
 vec2 uv=(px-at)/scale; // 0..1 wide, 0..1.286 tall
 vec2 c=uv-vec2(.5,.66);
 float cold=1.-thaw;
 float rough=fbm(uv*5.)*.09+thaw*fbm(vec2(uv.x*9.,uv.y*2.+time*.05))*.2;
 vec2 half_=mix(vec2(.27,.42),vec2(.43,.585)+frost*.03,cold);
 vec2 q=abs(c)-half_+.05;
 float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.05+rough;
 float ice=smoothstep(.006,-.006,d)*smoothstep(1.,.93,thaw);
 vec3 fc=cell(uv*vec2(4.2,3.4)+2.);
 vec2 bend=(fc.xy-.5)*.075*cold+(vec2(fbm(uv*7.),fbm(uv*7.+40.))-.5)*.05*cold;
 float rim=smoothstep(-.07,0.,d);
 vec2 s=uv+ice*(bend-c*rim*.22);
 s.y/=1.2857;
 vec3 col=texture2D(photo,clamp(s,.004,.996)).rgb;
 float g=dot(col,vec3(.3,.59,.11));
 vec3 deep=mix(vec3(.02,.1,.27),vec3(.2,.5,.8),smoothstep(0.,.9,g));
 vec3 pale=mix(vec3(.06,.24,.5),vec3(.82,.95,1.),smoothstep(.02,.85,g));
 vec3 chill=mix(deep,pale,ice);
 col=mix(col,mix(chill,col,.12),mix(cold,smoothstep(0.,.55,cold),ice)*mix(.96,.84,ice));
 float crack=smoothstep(.035,.0,fc.z)*(.25+.75*max(hit,thaw*.7));
 float haze=smoothstep(.35,.85,fbm(uv*3.2+7.)+rim*.35+frost*.25)*mix(.15,.75,cold);
 vec3 lit=mix(col,vec3(.72,.9,1.),haze*.7);
 lit+=vec3(.75,.92,1.)*crack*.5;
 lit+=(fc.x-.5)*.13*cold;
 lit+=vec3(.9,.98,1.)*smoothstep(.014,0.,abs(d+.012))*.45;
 lit+=smoothstep(.02,0.,abs(c.x+.27+c.y*.18))*smoothstep(.45,-.2,c.y)*.16;
 col=mix(col,lit,ice);
 col*=1.-smoothstep(.05,0.,d)*(1.-ice)*.22*smoothstep(1.,.9,thaw);
 gl_FragColor=vec4(col+hit*ice*.12,1.);
}`;

export function makeIce(canvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return { show(src) { canvas.style.background = `url(${src}) center/contain no-repeat`; }, set() {}, fit() {} };
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const u = (name) => gl.getUniformLocation(program, name);
  const at = Object.fromEntries(["size", "at", "scale", "thaw", "frost", "hit", "time"].map((k) => [k, u(k)]));

  let now = { thaw: 0, frost: 0 }, goal = { thaw: 0, frost: 0 }, hit = 0, space = { left: 0, top: 0, bottom: 0 }, ready = false, waiting = false;
  function draw() {
    waiting = false;
    if (!ready) return;
    const ratio = Math.min(devicePixelRatio, 1.5);
    const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    // The figure fits the part of the screen that the page leaves free.
    const left = space.left * ratio, top = space.top * ratio, room = [w - left, h - top - space.bottom * ratio];
    const scale = Math.min(room[0], room[1] / 1.22);
    for (const k of ["thaw", "frost"]) now[k] += (goal[k] - now[k]) * 0.045;
    hit *= 0.95;
    gl.uniform2f(at.size, w, h);
    gl.uniform2f(at.at, left + (room[0] - scale) / 2, top + (room[1] - scale * 1.2857) / 2);
    gl.uniform1f(at.scale, scale);
    gl.uniform1f(at.thaw, now.thaw);
    gl.uniform1f(at.frost, now.frost);
    gl.uniform1f(at.hit, hit);
    gl.uniform1f(at.time, performance.now() / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (hit > 0.01 || Math.abs(goal.thaw - now.thaw) > 0.002 || Math.abs(goal.frost - now.frost) > 0.002) wake();
  }
  function wake() { if (!waiting) { waiting = true; requestAnimationFrame(draw); } }
  new ResizeObserver(wake).observe(canvas);
  return {
    async show(src, thaw) {
      const photo = new Image();
      photo.src = src;
      await photo.decode();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
      now = { thaw, frost: 0 }; goal = { ...now }; ready = true;
      wake();
    },
    set(thaw, frost, shock) {
      goal = { thaw, frost };
      hit = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : shock;
      wake();
    },
    fit(free) { space = free; wake(); },
  };
}
