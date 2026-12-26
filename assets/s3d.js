/* Small 3D viewer for taotao1992.github.io. No dependencies.
   Shows pre-lit .s3d models; the <img> inside each [data-s3d] element stays as poster and fallback. */
(() => {
  'use strict';
  const els = [...document.querySelectorAll('[data-s3d]')];
  if (!els.length || !('IntersectionObserver' in window) || !('DecompressionStream' in window)) return;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saver = navigator.connection && navigator.connection.saveData;
  if (calm || saver) return;

  /* ---------- lighting (same values as the bake) ---------- */
  const LIGHTS = [
    { d: [-0.62, 0.80, 0.86], h: [0.52, 0.42], c: [9.2, 8.95, 8.5] },
    { d: [1.00, 0.16, 0.62], h: [0.20, 0.80], c: [2.3, 2.55, 3.0] },
    { d: [0.55, 0.75, -0.95], h: [0.62, 0.26], c: [6.0, 6.2, 7.4] },
    { d: [0.18, -0.05, 1.0], h: [0.60, 0.50], c: [1.05, 1.05, 1.10] }
  ];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const v3 = a => 'vec3(' + a.map(x => x.toFixed(5)).join(',') + ')';
  const boxes = LIGHTS.map(L => {
    const m = norm(L.d), t = norm(cross([0, 1, 0], m)), b = cross(m, t);
    return `c+=${v3(L.c)}*soft(r,${v3(m)},${v3(t)},${v3(b)},vec2(${L.h[0].toFixed(3)},${L.h[1].toFixed(3)}),w);`;
  }).join('\n');

  const VS = `#version 300 es
in vec3 aP; in vec2 aN; in vec4 aC;
uniform mat4 uM; uniform vec3 uLo; uniform float uSc;
out vec3 vP, vN; out vec4 vC;
void main(){
  vec3 p = aP * uSc + uLo; vP = p;
  vec2 e = max(aN / 127., -1.); vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y));
  float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t;
  vN = n; vC = aC; gl_Position = uM * vec4(p, 1.);
}`;
  const FS = `#version 300 es
precision highp float;
in vec3 vP, vN; in vec4 vC; out vec4 o;
uniform vec3 uCam, uBase, uEm; uniform vec4 uMat, uFx; uniform float uE, uX;
uniform vec4 uR; uniform vec2 uQ;
float clipA(){ if (uQ.x < 0.) return 1.; vec2 p = gl_FragCoord.xy; if (uQ.y > .5) p.y = min(p.y, uR.y); vec2 q = abs(p - uR.xy) - uR.zw + uQ.x; return clamp(.5 - (length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uQ.x), 0., 1.); }
/* uMat: roughness, metalness, clearcoat, alpha. uFx: warm skin, sheen, glass, specular */
vec3 dome(float y){
  float u = pow(clamp(y, 0., 1.), .7), l = pow(clamp(-y, 0., 1.), .55);
  vec3 S = vec3(.784, .816, .88), H = vec3(.558, .583, .632), G = vec3(.26, .252, .286);
  return y >= 0. ? mix(H, S, u) : mix(H, G, l);
}
float soft(vec3 r, vec3 m, vec3 t, vec3 b, vec2 h, float w){
  float z = dot(r, m); if (z < .03) return 0.;
  vec2 q = abs(vec2(dot(r, t), dot(r, b)) / z) - h, s = 1. - smoothstep(-w, w, q), k = h / (h + w * .55);
  return s.x * s.y * k.x * k.y;
}
vec3 envi(vec3 r, float rough){
  float w = .025 + 1.5 * rough * rough; vec3 c = dome(r.y);
${boxes}
  return c;
}
vec3 brdf(vec3 F, float r, float nv){
  vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04);
  float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; vec2 ab = vec2(-1.04, 1.04) * a + q.zw;
  return F * ab.x + ab.y;
}
vec3 tone(vec3 c){
  float x = min(c.r, min(c.g, c.b)), off = x < .08 ? x - 6.25 * x * x : .04; c -= off;
  float p = max(c.r, max(c.g, c.b)); if (p < .76) return c;
  float d = .24, np = 1. - d * d / (p + d - .76); c *= np / p;
  return mix(c, vec3(np), 1. - 1. / (.15 * (p - np) + 1.));
}
void main(){
  vec3 n = normalize(vN), v = normalize(uCam - vP); float nv = dot(n, v);
  if (uFx.z > .5 && nv < 0.) { n = -n; nv = -nv; }
  nv = clamp(nv, .02, 1.);
  vec3 E = vC.rgb * vC.rgb * uE; float ao = vC.a, occ = clamp(ao * 1.25 - .12 * (1. - ao), 0., 1.);
  E = mix(E, pow(max(E, 1e-4), vec3(.92, 1.0, 1.05)), uFx.x);
  vec3 r = reflect(-v, n), F0 = mix(vec3(.04 * uFx.w), uBase * uFx.w, uMat.y);
  vec3 c = uBase * (1. - uMat.y) * E;
  c += envi(r, uMat.x) * brdf(F0, uMat.x, nv) * occ;
  c += uFx.y * E * pow(1. - nv, 3.5) * (.35 + .65 * uBase);
  if (uMat.z > 0.) c = c * (1. - uMat.z * .06) + envi(r, .1) * brdf(vec3(.04), .1, nv) * uMat.z * occ;
  c += uEm;
  float a = uMat.w;
  if (uFx.z > .5) { vec3 s = envi(r, .06) * brdf(vec3(.045), .06, nv); c = uBase * a * .35 + s * .55; a = clamp(a + s.g * .16, 0., 1.); }
  c = tone(c * uX);
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
  o = (uFx.z > .5 ? vec4(min(c, vec3(a)), a) : vec4(c * uMat.w, uMat.w)) * clipA();
}`;
  const GVS = `#version 300 es
in vec2 aQ; uniform mat4 uM; uniform vec4 uG; out vec2 vU;
void main(){ vU = aQ * .5 + .5; gl_Position = uM * vec4(uG.x + aQ.x * uG.w, uG.y, uG.z + aQ.y * uG.w, 1.); }`;
  const GFS = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uT; uniform float uA; out vec4 o;
void main(){ float a = texture(uT, vU).r; a = a * a * (3. - 2. * a) * uA; o = vec4(vec3(.09, .15, .34) * a, a); }`;

  /* picture layers: at rest exactly the artwork; when they turn, light and shade move over the relief */
  const TVS = `#version 300 es
in vec3 aP; in vec2 aN; uniform mat4 uM, uW; uniform vec3 uLo; uniform float uSc; uniform vec4 uT, uK; out vec2 vU; out vec3 vL;
void main(){
  vec3 p = aP * uSc + uLo; vU = p.xy * uT.xy + uT.zw; gl_Position = uM * vec4(p, 1.);
  vec2 e = max(aN / 127., -1.); vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t; n = normalize(n);
  vec3 r = mat3(uW) * n, l = vec3(-.52, .50, .69);
  vL = vec3(1. + uK.x * (max(dot(r, l), 0.) - max(dot(n, l), 0.)), uK.y * pow(1. - clamp(r.z, 0., 1.), 2.5), p.x + .3 * p.y - uK.w);
}`;
  const TFS = `#version 300 es
precision highp float; in vec2 vU; in vec3 vL; uniform sampler2D uS; uniform vec4 uK; out vec4 o;
uniform vec4 uR; uniform vec2 uQ;
float clipA(){ if (uQ.x < 0.) return 1.; vec2 p = gl_FragCoord.xy; if (uQ.y > .5) p.y = min(p.y, uR.y); vec2 q = abs(p - uR.xy) - uR.zw + uQ.x; return clamp(.5 - (length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uQ.x), 0., 1.); }
void main(){
  o = texture(uS, vU); if (o.a < .004) discard;
  vec3 c = o.rgb * vL.x + o.a * vL.y * vec3(.42, .52, 1.); c += o.a * uK.z * exp(-vL.z * vL.z * 700.) * vec3(1., .97, .9);
  o = vec4(min(c, vec3(o.a)), o.a) * clipA();
}`;

  /* ---------- one shared WebGL2 context ---------- */
  let gl = null, prog, gprog, tprog, quad, dead = false;
  const canvas = document.createElement('canvas');
  function compile(vs, fs, names) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('link');
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function boot() {
    if (gl || dead) return !!gl;
    gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) { dead = true; return false; }
    prog = compile(VS, FS, ['aP', 'aN', 'aC']); gprog = compile(GVS, GFS, ['aQ']); tprog = compile(TVS, TFS, ['aP', 'aN']);
    quad = gl.createVertexArray(); gl.bindVertexArray(quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    canvas.addEventListener('webglcontextlost', () => { dead = true; views.forEach(v => v.el.classList.remove('is-live')); });
    return true;
  }

  /* ---------- .s3d decoding ---------- */
  async function load(url) {
    const res = await fetch(url); if (!res.ok) throw Error(res.status);
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const dv = new DataView(buf); if (dv.getUint32(0) !== 0x53334431) throw Error('format');
    const jl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl)));
    const n = H.nv, m = H.ni, B = new Uint8Array(buf, 8 + jl); let at = 0;
    const take = k => B.subarray(at, at += k);
    const pos = new Uint16Array(n * 4), lo = [take(n), take(n), take(n)], hi = [take(n), take(n), take(n)];
    for (let j = 0; j < 3; j++) for (let i = 0, a = 0; i < n; i++) {
      const z = lo[j][i] | hi[j][i] << 8; a += z >>> 1 ^ -(z & 1); pos[i * 4 + j] = a;
    }
    const att = new Uint8Array(n * 8);
    for (let j = 0; j < 2; j++) { const s = take(n); for (let i = 0, a = 0; i < n; i++) { a = a + s[i] & 255; att[i * 8 + j] = a; } }
    for (let j = 0; j < 4; j++) { const s = take(n); for (let i = 0, a = 0; i < n; i++) { a = a + s[i] & 255; att[i * 8 + 4 + j] = a; } }
    const idx = new Uint32Array(m), i0 = take(m), i1 = take(m), i2 = take(m); let q = 0;
    for (const p of H.parts) {
      p[5] = q; let top = 0;
      for (const e = q + p[4]; q < e; q++) { const x = top - (i0[q] | i1[q] << 8 | i2[q] << 16); idx[q] = x + p[2]; if (x >= top) top = x + 1; }
    }
    const M = { H, vao: gl.createVertexArray() };
    if (H.tex) {
      const im = new Image(); im.src = new URL(H.tex, new URL(url, location.href)).href; await im.decode();
      M.photo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, M.photo); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    }
    gl.bindVertexArray(M.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, false, 8, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, att, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.BYTE, false, 8, 0);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 8, 4);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    if (H.ground) {
      const g = H.ground.n; M.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, M.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, g, g, 0, gl.RED, gl.UNSIGNED_BYTE, take(g * g));
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    return M;
  }

  /* ---------- tiny matrix kit (column major) ---------- */
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const turn = (y, x, z, p) => { // rotate about pivot p: yaw, pitch, roll
    const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
    const R = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, 0, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, 0, sy * cx, -sx, cy * cx, 0, 0, 0, 0, 1];
    for (let i = 0; i < 3; i++) R[12 + i] = p[i] - (R[i] * p[0] + R[4 + i] * p[1] + R[8 + i] * p[2]);
    return R;
  };
  const unrot = (m, v) => { const d = [v[0] - m[12], v[1] - m[13], v[2] - m[14]]; return [0, 1, 2].map(i => m[i * 4] * d[0] + m[i * 4 + 1] * d[1] + m[i * 4 + 2] * d[2]); };

  /* ---------- a model on the page ---------- */
  class View {
    constructor(el) {
      this.el = el; this.img = el.querySelector('img'); this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true');
      this.ctx = this.cv.getContext('2d'); this.y = this.x = 0; this.vy = this.vx = 0; this.ty = this.tx = 0; this.dy = this.dx = 0;
      this.on = false; this.state = 0; this.wake = 0; this.roll = this.rate = 0; this.pose = el.dataset.s3dPose ? el.dataset.s3dPose.split(',').map(Number) : null;
      this.link = el.closest('a'); this.tags = [...el.querySelectorAll('[data-node]')]; this.sparks = [];
    }
    async start() {
      if (this.state) return; this.state = 1;
      try {
        if (!boot()) return;
        this.model = await load(this.el.dataset.s3d); if (dead) return;
        this.el.appendChild(this.cv); this.size(); this.state = 2; this.t0 = performance.now(); this.wake = this.t0 + 5200;
        if (!this.pose) {
          if (!this.link) this.input(); // inside a link there is nothing to drag, it only gives a small nod on hover
          else this.link.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { this.vy += 2.1; this.poke(); } });
        }
        if (this.model.H.graph) this.graph();
        this.draw(this.t0); this.el.classList.add('is-live'); kick();
      } catch (e) { this.state = 3; if (this.cv.parentNode) this.cv.remove(); }
    }
    size() {
      const w = this.el.clientWidth, h = this.el.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2) * (this.el.dataset.s3dScale || 1);
      this.w = Math.max(1, Math.round(w * d)); this.h = Math.max(1, Math.round(h * d)); this.tags.forEach(t => { t.home = [t.offsetLeft, t.offsetTop]; });
      if (this.cv.width !== this.w || this.cv.height !== this.h) { this.cv.width = this.w; this.cv.height = this.h; }
    }
    input() {
      let id = null, px, py, far;
      const el = this.el;
      el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; id = e.pointerId; px = e.clientX; py = e.clientY; far = 0; el.setPointerCapture(id); el.classList.add('is-grabbed'); });
      el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const V = this.model.H.view, m = V.drag || 1.1; this.dy = Math.max(-m, Math.min(m, this.dy + (e.clientX - px) * .012)); this.dx = Math.max(-.35, Math.min(.45, this.dx + (e.clientY - py) * .006)); far += Math.abs(e.clientX - px) + Math.abs(e.clientY - py); px = e.clientX; py = e.clientY; this.held = true; this.poke(); });
      const up = e => { if (e.pointerId !== id) return; id = null; this.held = false; el.classList.remove('is-grabbed'); this.poke(); if (this.net && far < 5) this.tap(e.clientX, e.clientY); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    }
    poke(t = 2600) { this.wake = Math.max(this.wake, performance.now() + t); kick(); }
    aim(cx, cy) { // look towards a pointer position
      if (this.state !== 2 || this.pose) return; const b = this.el.getBoundingClientRect(), V = this.model.H.view;
      const nx = (cx - b.left - b.width / 2) / Math.max(320, innerWidth * .42), ny = (cy - b.top - b.height / 2) / Math.max(320, innerHeight * .6);
      this.ty = Math.tanh(nx * 1.1) * (V.yaw || .4); this.tx = Math.tanh(ny) * (V.pitch || .16); this.poke();
    }
    step(dt, now) {
      if (!this.held) { const k = Math.exp(-dt * 1.6); this.dy *= k; this.dx *= k; }
      const V = this.model.H.view, s = Math.min(1, (now - this.t0) / 900), idle = (V.sway === undefined ? .09 : V.sway);
      const L = V.limit || [9, 9], lim = (a, m) => Math.max(-m, Math.min(m, a));
      const gy = lim(this.ty + this.dy + Math.sin((now - this.t0) / 1700) * idle * Math.max(0, Math.min(1, (this.wake - now) / 900)), L[0]), gx = lim(this.tx + this.dx, L[1]);
      const f = 7.5; // critically damped spring
      this.vy += (f * f * (gy - this.y) - 2 * f * this.vy) * dt; this.vx += (f * f * (gx - this.x) - 2 * f * this.vx) * dt; this.y += this.vy * dt; this.x += this.vx * dt;
      if (this.model.H.groups.some(g => g.spin)) { this.rate += ((now < this.wake ? 1 : 0) - this.rate) * dt * 1.1; this.roll += this.rate * dt * .95; }
      return now < this.wake || this.rate > .01 || Math.abs(gy - this.y) + Math.abs(gx - this.x) + Math.abs(this.vy) + Math.abs(this.vx) > .002 || s < 1;
    }
    draw() {
      const { H } = this.model, c = this.ctx; if (!H.soft) H.soft = [...new Set(H.mats.map(m => m.soft || 0))].filter(Boolean).sort((a, b) => a - b);
      c.clearRect(0, 0, this.w, this.h); c.imageSmoothingQuality = 'high';
      for (const s of [...H.soft, 1]) { // out-of-focus layers are drawn small and scaled up
        const W = Math.round(this.w * s), h = Math.round(this.h * s); this.pass(W, h, s);
        c.drawImage(canvas, 0, 0, W, h, 0, 0, this.w, this.h);
      }
      if (this.net) this.overlay(performance.now());
    }
    /* ---------- a graph model: labels stay with their nodes, influence spreads along the links ---------- */
    graph() {
      const G = this.model.H.graph; this.net = G; this.next = G.n.map(() => []); G.e.forEach(([a, b]) => { this.next[a].push(b); this.next[b].push(a); });
      this.tags.forEach(t => { t.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') this.spread(+t.dataset.node); }); });
      this.spread(0, 700);
    }
    spread(from, wait = 0) { // independent cascade: every newly reached node tries each neighbour once
      const now = performance.now() + wait, G = this.net; if (now < (this.busy || 0)) return;
      const at = { [from]: 0 }, queue = [from]; this.sparks = []; this.hits = [[from, now]];
      while (queue.length) {
        queue.sort((a, b) => at[a] - at[b]); const a = queue.shift();
        for (const b of this.next[a]) {
          const p = G.n[a], q = G.n[b], t = at[a] + 260 + 520 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
          if (b in at && at[b] <= t) continue; if (!(b in at)) queue.push(b); at[b] = t; this.sparks = this.sparks.filter(s => s[1] !== b); this.sparks.push([a, b, now + at[a] + 120, now + t]);
        }
      }
      for (const b in at) if (+b !== from) this.hits.push([+b, now + at[b]]);
      this.busy = now + Math.max(...Object.values(at)); this.poke(this.busy - performance.now() + 1200);
    }
    tap(x, y) { // a click starts the cascade at the nearest node
      const b = this.el.getBoundingClientRect(), k = this.w / this.el.clientWidth; let best = 0, d = 1e9;
      this.net.n.forEach((n, i) => { const p = this.dot(n), q = Math.hypot(p[0] / k - (x - b.left), p[1] / k - (y - b.top)); if (q < d) { d = q; best = i; } });
      if (d < 60) this.spread(best);
    }
    dot(p) { const m = this.M, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * this.w, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * this.h, this.S / w]; }
    overlay(now) {
      const G = this.net, c = this.ctx, k = this.w / this.el.clientWidth;
      for (const t of this.tags) { const p = this.dot(G.n[+t.dataset.node]); t.style.translate = (p[0] / k - t.home[0]).toFixed(2) + 'px ' + (p[1] / k - t.home[1]).toFixed(2) + 'px'; }
      for (const [a, b, t0, t1] of this.sparks) {
        const u = (now - t0) / (t1 - t0); if (u <= 0 || u >= 1) continue; const e = u * u * (3 - 2 * u), A = G.n[a], B = G.n[b];
        const p = this.dot([0, 1, 2].map(i => A[i] + (B[i] - A[i]) * e)), r = .085 * p[2], g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.28, 'rgba(255,214,120,.95)'); g.addColorStop(1, 'rgba(255,176,32,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill();
      }
      for (const [n, t0] of this.hits || []) {
        const u = (now - t0) / 900; if (u <= 0) continue; const t = this.tags.find(t => +t.dataset.node === n); if (t) t.classList.toggle('is-hit', u < 1); if (u >= 1) continue;
        const p = this.dot(G.n[n]), r = G.n[n][3] * p[2]; c.lineWidth = Math.max(1, .022 * p[2] * (1 - u)); c.strokeStyle = 'rgba(245,166,35,' + (.8 * (1 - u) ** 1.5).toFixed(3) + ')'; c.beginPath(); c.arc(p[0], p[1], r * (1.02 + .75 * (1 - (1 - u) ** 2)), 0, 7); c.stroke();
      }
    }
    pass(W, h, soft) {
      const { H, vao, tex } = this.model, V = H.view;
      if (canvas.width < W + 2 || canvas.height < h + 2) { canvas.width = Math.max(canvas.width, W + 2); canvas.height = Math.max(canvas.height, h + 2); }
      const Y = canvas.height - h; gl.viewport(0, Y, W, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Y - 2, W + 2, h + 2); // clear a margin too: scaling reads past the edge
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.scissor(0, Y, W, h);
      const yaw = this.pose ? this.pose[0] : this.y, pit = this.pose ? this.pose[1] : this.x;
      const D = V.dist || 6, T = V.at || [0, 0, 0], el0 = V.tilt || 0, az = V.turn || 0;
      const eye = [T[0] + D * Math.cos(el0) * Math.sin(az), T[1] + D * Math.sin(el0), T[2] + D * Math.cos(el0) * Math.cos(az)];
      const zc = norm([eye[0] - T[0], eye[1] - T[1], eye[2] - T[2]]), xc = norm(cross([0, 1, 0], zc)), yc = cross(zc, xc);
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const view = [xc[0], yc[0], zc[0], 0, xc[1], yc[1], zc[1], 0, xc[2], yc[2], zc[2], 0, -dot(xc, eye), -dot(yc, eye), -dot(zc, eye), 1];
      const f = 1 / Math.tan((V.fov || 22) * Math.PI / 360), n = D * .3, F = D * 2.2, ox = V.shift ? V.shift[0] : 0, oy = V.shift ? V.shift[1] : 0;
      const fit = Math.min(1, W / h * (V.aspect || 1)); // keep the width visible in narrow boxes
      const P = [f * fit * h / W, 0, 0, 0, 0, f * fit, 0, 0, ox, oy, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0], PV = mul(P, view);
      const Ms = []; H.groups.forEach((g, i) => {
        let L = turn(yaw * (g.y === undefined ? 1 : g.y), pit * (g.x === undefined ? 1 : g.x), yaw * (g.z || 0), g.pivot || T);
        if (g.spin) { const a = (g.turn || 0) * Math.PI / 180; L = mul(turn(a, 0, 0, g.pivot), mul(turn(0, 0, this.roll * g.spin, g.pivot), turn(-a, 0, 0, g.pivot))); } // a rotor turns about its own axis
        Ms[i] = g.parent === undefined ? L : mul(Ms[g.parent], L);
      });
      if (this.net) { this.M = mul(PV, Ms[0]); this.S = f * fit * h / 2; }
      gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (tex && soft === 1) {
        const G = H.ground; gl.useProgram(gprog.p); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.depthMask(false);
        gl.uniformMatrix4fv(gprog.u.uM, false, mul(PV, Ms[0])); gl.uniform4f(gprog.u.uG, G.c[0], G.c[1], G.c[2], G.s); gl.uniform1f(gprog.u.uA, G.a);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(gprog.u.uT, 0); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      const card = V.card, k = W / this.el.clientWidth, R = card ? [W / 2, Y + (h - card[0] * k) / 2, W / 2, (h - card[0] * k) / 2] : [0, 0, 0, 0];
      const clip = (q, over) => { gl.uniform4fv(q.uR, R); gl.uniform2f(q.uQ, card ? card[1] * k : -1, over ? 1 : 0); };
      const u = prog.u; gl.useProgram(prog.p); gl.bindVertexArray(vao); clip(u, 0); gl.uniform3fv(u.uLo, H.lo); gl.uniform1f(u.uSc, H.sc); gl.uniform1f(u.uE, H.emax); gl.uniform1f(u.uX, V.exposure || .5);
      let lg = -1;
      for (const p of H.parts) {
        const m = H.mats[p[1]]; if ((m.soft || 1) !== soft) continue;
        if (m.tex) {
          const t = tprog.u; gl.useProgram(tprog.p); clip(t, m.over); gl.uniformMatrix4fv(t.uM, false, mul(PV, Ms[p[0]])); gl.uniformMatrix4fv(t.uW, false, Ms[p[0]]); gl.uniform4f(t.uK, m.shade || 0, m.rim || 0, m.glint || 0, -.34 - yaw * 1.9); gl.uniform3fv(t.uLo, H.lo); gl.uniform1f(t.uSc, H.sc); gl.uniform4fv(t.uT, m.tex);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.model.photo); gl.uniform1i(t.uS, 0); gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
          gl.drawElements(gl.TRIANGLES, p[4], gl.UNSIGNED_INT, p[5] * 4); gl.useProgram(prog.p); continue;
        }
        if (p[0] !== lg) { lg = p[0]; gl.uniformMatrix4fv(u.uM, false, mul(PV, Ms[lg])); gl.uniform3fv(u.uCam, unrot(Ms[lg], eye)); }
        const g = !!m.glass; gl[g || card || m.fade ? 'enable' : 'disable'](gl.BLEND); gl.depthMask(!g); gl[g || m.two ? 'disable' : 'enable'](gl.CULL_FACE);
        gl.uniform3f(u.uBase, m.base[0], m.base[1], m.base[2]); gl.uniform3fv(u.uEm, m.emis || [0, 0, 0]);
        gl.uniform4f(u.uMat, m.rough, m.metal, m.coat || 0, g ? m.glass : m.fade || 1); gl.uniform4f(u.uFx, m.skin || 0, m.sheen || 0, g ? 1 : 0, m.spec === undefined ? 1 : m.spec);
        gl.drawElements(gl.TRIANGLES, p[4], gl.UNSIGNED_INT, p[5] * 4);
      }
      gl.depthMask(true); gl.bindVertexArray(null);
    }
  }
  const views = els.map(e => new View(e));

  /* ---------- one loop for everything, asleep when nothing moves ---------- */
  let raf = 0, last = 0;
  function kick() { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0; if (dead || document.hidden) return; const dt = Math.min(.033, Math.max(.001, (now - last) / 1000)); last = now; let more = false;
    for (const v of views) if (v.on && v.state === 2 && !v.pose) { if (v.step(dt, now)) more = true; v.draw(); }
    if (more) raf = requestAnimationFrame(loop);
  }
  const near = new IntersectionObserver(es => es.forEach(e => { const v = views.find(v => v.el === e.target); v.near = e.isIntersecting; wakeUp(v); }), { rootMargin: '300px' });
  const wakeUp = v => { if (v.near && !v.state && v.img && getComputedStyle(v.img).display !== 'none') { near.unobserve(v.el); v.start(); } };
  const seen = new IntersectionObserver(es => es.forEach(e => { const v = views.find(v => v.el === e.target); v.on = e.isIntersecting; if (v.on && v.state === 2) v.poke(1200); }));
  views.forEach(v => { near.observe(v.el); seen.observe(v.el); });
  if (window.matchMedia && matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { if (e.pointerType !== 'touch') for (const v of views) if (v.on) v.aim(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('mouseleave', () => views.forEach(v => { v.ty = v.tx = 0; if (v.on && v.state === 2) v.poke(900); }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  addEventListener('resize', () => views.forEach(v => { wakeUp(v); if (v.state === 2 && v.el.clientWidth) { v.size(); v.draw(); v.poke(300); } }), { passive: true });
})();
