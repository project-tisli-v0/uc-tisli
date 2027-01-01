// Baskı tablasında duran parçayı gösterir. Yüzeydeki ince çizgiler gerçek baskıdaki 0,2 mm katmanlardır.
const VS = `#version 300 es
in vec3 p,n;uniform mat4 VP,LP;uniform float lift;out vec3 P,N;out vec4 L;void main(){vec3 q=p+vec3(0,0,lift);P=q;N=n;L=LP*vec4(q,1.);gl_Position=VP*vec4(q,1.);}`;
const SH = `#version 300 es
precision highp float;in vec3 P;uniform float cut;void main(){if(P.z>cut)discard;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 P,N;in vec4 L;uniform vec3 col,eye;uniform float cut,bed,rad,ev,night,em;uniform vec4 lamp;uniform sampler2DShadow S;out vec4 o;
float h(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5);}
float shade(vec3 n){vec3 c=L.xyz/L.w*.5+.5;float s=0.,b=.0016;for(int i=0;i<16;i++){float a=float(i)*2.4+h(gl_FragCoord.xy)*6.28,r=sqrt(float(i)+.5)/4.*.0055;s+=texture(S,vec3(c.xy+r*vec2(cos(a),sin(a)),c.z-b));}return s/16.;}
void main(){vec3 n=normalize(N),V=normalize(eye-P),K=normalize(vec3(-.5,-.62,1.05)),F=normalize(vec3(.9,-.35,.5));
if(bed>1.5){float d=length(P.xy-eye.xy*0.)/rad;o=vec4(vec3(0.),(1.-shade(vec3(0,0,1)))*.42*smoothstep(1.,.35,d));return;}if(bed>.5){float d=length(P.xy);vec2 g=abs(fract(P.xy/10.-.5)-.5)*10./fwidth(P.xy);float ln=1.-min(min(g.x,g.y),1.);float t=h(floor(P.xy*2.5));vec3 c=vec3(.135,.14,.155)+(t-.5)*.022+ln*.03;c*=.45+.75*shade(vec3(0,0,1));o=vec4(c,smoothstep(rad,rad*.55,d));return;}
if(P.z>cut)discard;if(!gl_FrontFacing)n=-n;
float w=fwidth(P.z)*5.,lay=1.-smoothstep(.35,1.1,w);if(abs(n.z)<.8)n=normalize(n+vec3(0,0,.3*lay*sin(P.z*31.416)));else{float q=(P.x+P.y)*.7071,fw=fwidth(q)*2.4;n=normalize(n+vec3(.045*(1.-smoothstep(.35,1.1,fw))*sin(q*14.96)*vec2(.7071),0.));}
float sh=shade(n),k=max(dot(n,K),0.)*sh,f=max(dot(n,F),0.),up=.5+.5*n.z;vec3 b=pow(col,vec3(2.2)),H=normalize(K+V);float sp=pow(max(dot(n,H),0.),34.)*sh,fr=pow(1.-max(dot(n,V),0.),4.);
if(em>.5){o=vec4(mix(vec3(1.,.72,.32),vec3(1.,.95,.8),smoothstep(0.,1.,up)),1.);return;}vec3 c=b*(.2+.3*up+(.9*k)+.22*f)+vec3(.13)*sp+vec3(.05)*fr;c*=night;vec3 tl=lamp.xyz-P;float dl=length(tl);c+=b*vec3(1.5,.82,.34)*lamp.w*max(dot(n,tl/dl),0.)/(1.+dl*dl/900.);float hot=smoothstep(.9,0.,cut-P.z)*step(cut,400.);c+=vec3(.5,.16,.03)*hot*.5;o=vec4(pow(c,vec3(.4545)),1.);}`;
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const look = (eye, at, up = [0, 0, 1]) => { const z = nrm(eye.map((v, i) => v - at[i])), x = nrm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const flat = (t) => { const o = new Float32Array(t.length); for (let i = 0; i < t.length; i += 9) { const c = cross([t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2]], [t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2]]), L = Math.hypot(...c) || 1; for (let j = 0; j < 9; j++) o[i + j] = c[j % 3] / L; } return o; };
// Yumuşak yüzeyleri birleştirir, 35 dereceden keskin kenarları keskin bırakır
function normals(t) {
  const n = t.length / 9, F = new Float32Array(n * 3), at = new Map(), out = new Float32Array(t.length), id = new Int32Array(n * 3), G = [];
  for (let i = 0; i < n; i++) { const o = i * 9, a = [t[o + 3] - t[o], t[o + 4] - t[o + 1], t[o + 5] - t[o + 2]], b = [t[o + 6] - t[o], t[o + 7] - t[o + 1], t[o + 8] - t[o + 2]], c = cross(a, b); F.set(c, i * 3); for (let j = 0; j < 3; j++) { const k = Math.round(t[o + j * 3] * 500) * 4398042 + Math.round(t[o + j * 3 + 1] * 500) * 2099 + Math.round(t[o + j * 3 + 2] * 500) * 7e-4; let g = at.get(k); if (g === undefined) { g = G.length; G.push([]); at.set(k, g); } G[g].push(i); id[i * 3 + j] = g; } }
  for (let i = 0; i < n; i++) { const fx = F[i * 3], fy = F[i * 3 + 1], fz = F[i * 3 + 2], L = Math.hypot(fx, fy, fz) || 1; for (let j = 0; j < 3; j++) { let x = 0, y = 0, z = 0; for (const q of G[id[i * 3 + j]]) { const a = F[q * 3], b = F[q * 3 + 1], c = F[q * 3 + 2], M = Math.hypot(a, b, c) || 1; if ((a * fx + b * fy + c * fz) / (L * M) > 0.82) { x += a; y += b; z += c; } } const M = Math.hypot(x, y, z) || 1, o = i * 9 + j * 3; out[o] = x / M; out[o + 1] = y / M; out[o + 2] = z / M; } }
  return out;
}
export function sahne(canvas, { calm = false, onLayer, studyo = false, don = 0 } = {}) {
  const g = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: !!window.KAYIT });
  if (!g) return null;
  const build = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); } g.bindAttribLocation(p, 0, 'p'); g.bindAttribLocation(p, 1, 'n'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); return new Proxy({}, { get: (c, k) => (k === 'prog' ? p : c[k] ??= g.getUniformLocation(p, k)) }); };
  const A = build(VS, FS), D = build(VS, SH), tex = g.createTexture(), fb = g.createFramebuffer(), Z = 2048;
  g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, Z, Z, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null);
  for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, tex, 0); g.bindFramebuffer(g.FRAMEBUFFER, null);
  const mesh = (p, n) => { const a = g.createVertexArray(), b = [g.createBuffer(), g.createBuffer()]; g.bindVertexArray(a); [p, n].forEach((d, i) => { g.bindBuffer(g.ARRAY_BUFFER, b[i]); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 3, g.FLOAT, false, 0, 0); }); g.bindVertexArray(null); return { a, b, n: p.length / 3 }; };
  let parts = [], colors = [], size = [60, 30, 4], mid = [0, 0, 2], cut = 1e3, from = 0, span = 0, yaw = -0.32, pitch = 0.82, zoom = 1, vel = 0, dirty = 3, want = 0, bed = null, lamp = [0, 0, 0, 0];
  function frame(now) {
    requestAnimationFrame(frame);
    if (span) { const t = Math.min(1, (now - from) / span); cut = t < 1 ? t * (size[2] + 0.6) : 1e3; onLayer?.(t < 1 ? Math.ceil(cut / 0.2) : 0); if (t === 1) span = 0; dirty = 2; }
    if (don && !held && !calm && on) { yaw += don; dirty = 2; }
    if (!held && Math.abs(vel) > 1e-4) { yaw += vel; vel *= 0.93; dirty = 2; }
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = 2; }
    if (!on) return;
    if (!dirty || !w || !h || !parts.length) return;
    dirty--;
    const asp = w / h, R = Math.hypot(...size) / 2, fov = 0.46, dist = R / Math.sin(fov / 2) * 1.06 / zoom * Math.max(1, 1.02 / asp), at = [mid[0], mid[1], size[2] * 0.48];
    const eye = [at[0] + dist * Math.sin(yaw) * Math.cos(pitch), at[1] - dist * Math.cos(yaw) * Math.cos(pitch), at[2] + dist * Math.sin(pitch)], f = 1 / Math.tan(fov / 2), n0 = dist * 0.05, f0 = dist * 6;
    const VP = mul(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (f0 + n0) / (n0 - f0), -1, 0, 0, 2 * f0 * n0 / (n0 - f0), 0]), look(eye, at));
    const e = R * 1.25, LP = mul(new Float32Array([1 / e, 0, 0, 0, 0, 1 / e, 0, 0, 0, 0, -1 / (e * 2.6), 0, 0, 0, -1, 1]), look([at[0] - 0.5 * e * 1.6, at[1] - 0.62 * e * 1.6, at[2] + 1.05 * e * 1.6], at));
    g.enable(g.DEPTH_TEST);
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, Z, Z); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(D.prog); g.uniformMatrix4fv(D.VP, false, LP); g.uniform1f(D.cut, cut); g.uniform1f(D.lift, 0);
    for (const p of parts) { g.bindVertexArray(p.a); g.drawArrays(g.TRIANGLES, 0, p.n); }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.useProgram(A.prog); g.uniformMatrix4fv(A.VP, false, VP); g.uniformMatrix4fv(A.LP, false, LP); g.uniform3fv(A.eye, eye); g.uniform1f(A.cut, cut);
    g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.uniform1f(A.bed, studyo ? 2 : 1); g.uniform4fv(A.lamp, lamp); g.uniform1f(A.night, lamp[3] ? 0.6 : 1); g.uniform1f(A.em, 0); g.uniform1f(A.rad, R * 2.6); g.uniform1f(A.lift, 0); g.bindVertexArray(bed.a); g.drawArrays(g.TRIANGLES, 0, 6);
    g.uniform1f(A.bed, 0);
    for (const p of parts) { g.uniform3fv(A.col, hex(colors[p.renk] || '#888888')); g.uniform1f(A.em, p.em ? 1 : 0); g.bindVertexArray(p.a); g.drawArrays(g.TRIANGLES, 0, p.n); }
  }
  let on = true; new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(canvas);
  let held = false, px = 0, py = 0;
  canvas.addEventListener('pointerdown', (e) => { held = true; px = e.clientX; py = e.clientY; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!held) return; vel = (px - e.clientX) * 0.008; yaw += vel; pitch = Math.max(0.06, Math.min(1.5, pitch + (e.clientY - py) * 0.006)); px = e.clientX; py = e.clientY; dirty = 2; });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { held = false; });
  canvas.addEventListener('keydown', (e) => { const s = { ArrowLeft: -0.15, ArrowRight: 0.15 }[e.key]; if (s) { e.preventDefault(); yaw += s; dirty = 2; } });
  requestAnimationFrame(frame);
  return {
    koy(m, renk, { bas = false, bak } = {}) {
      for (const p of parts) { p.b.forEach((b) => g.deleteBuffer(b)); g.deleteVertexArray(p.a); }
      parts = m.parts.map((p) => ({ ...mesh(p.t, p.sert ? flat(p.t) : normals(p.t)), renk: p.renk, em: p.isik })); lamp = m.lamba || [0, 0, 0, 0]; colors = renk; size = m.olcu; mid = m.orta;
      const q = Math.hypot(...size) * 3, [x, y] = mid; bed ??= mesh(new Float32Array([-900, -900, -0.02, 900, -900, -0.02, 900, 900, -0.02, -900, -900, -0.02, 900, 900, -0.02, -900, 900, -0.02]), new Float32Array(Array(6).fill([0, 0, 1]).flat()));
      if (bak) { [yaw, pitch] = bak; vel = 0; }
      if (bas && !calm) { from = performance.now(); span = 1500; } else if (!span) cut = 1e3;
      dirty = 3;
    },
    boya(renk) { colors = renk; dirty = 2; },
    yakin(z) { zoom = z; dirty = 2; },
    aci(a, b) { yaw = a; pitch = b; dirty = 2; },
  };
}
