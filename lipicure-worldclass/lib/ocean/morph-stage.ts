import { GL, clamp, program, rng } from "./gl";
import { motionOn, onMotion } from "./motion";
import type { Cloud } from "./shapes";

/** Draws one point cloud and flows it into the next. Drag to turn it. */
const VS = `
in vec3 pA, pB, cA, cB; in vec3 rnd;
uniform float uMix, uT, uHeat, uAspect, uPx, uScale; uniform mat3 uRot; uniform vec2 uOff;
out vec3 vC; out float vA;
void main(){
  float m = clamp(uMix * 1.7 - rnd.x * .7, 0., 1.); m = m * m * (3. - 2. * m);
  vec3 p = mix(pA, pB, m); vec3 c = mix(cA, cB, m);
  float fly = sin(m * 3.14159);
  vec3 cur = vec3(sin(p.y * 3.1 + uT * .9 + rnd.y * 6.), cos(p.x * 2.7 - uT * .7 + rnd.z * 6.), sin(p.x * 2.3 + p.y * 2. + uT * .8));
  p += cur * fly * (.30 + rnd.x * .55); p.x += fly * .25;
  p += vec3(sin(uT * 1.1 + rnd.x * 40.), cos(uT * 1.3 + rnd.y * 40.), sin(uT + rnd.z * 40.)) * .006;
  // heat: bonds shake, then fragments drift away and dim
  float brk = smoothstep(.35 + rnd.x * .75, 1.1 + rnd.x * .75, uHeat * 1.6);
  p += sin(vec3(37., 43., 31.) * uT * .55 + p.zxy * 9.) * .028 * uHeat;
  p += (rnd - .5) * brk * vec3(1.9, 1.5, 1.4) + vec3(0., brk * .35, 0.);
  c = mix(c, vec3(1., .36, .20), clamp(uHeat * .95, 0., .9));
  vec3 q = uRot * p * uScale; float w = 3.3 / (3.3 - q.z);
  gl_Position = vec4((q.x * w + uOff.x) / uAspect, q.y * w + uOff.y, 0., 1.);
  gl_PointSize = uPx * w * (.65 + rnd.y * .8);
  vC = c; vA = clamp(.35 + q.z * .42 + .32, .10, 1.) * (1. - brk * .8);
}`;
const FS = `in vec3 vC; in float vA; out vec4 o; void main(){ vec2 d = gl_PointCoord * 2. - 1.; float r = dot(d, d); if (r > 1.) discard; float a = (1. - r) * vA; o = vec4(vC * a, a * .35); }`;

export type StageOptions = { count?: number; scale?: number; offset?: [number, number]; tilt?: number; spin?: number; heat?: (t: number) => number; size?: number; fixedTime?: boolean };

export class MorphStage {
  private gl: GL; private pr; private vao: WebGLVertexArrayObject; private buf: Record<string, WebGLBuffer> = {};
  private raf = 0; private last = 0; private t = 0; private seen = false; private on = motionOn(); private dead = false;
  private mix = 1; private index = -1; private next = -1; private yaw = -.35; private pitch = 0; private vel = 0; private grab: { x: number; y: number } | null = null; private hover = [0, 0];
  private off: (() => void)[] = []; readonly n: number;

  constructor(private canvas: HTMLCanvasElement, private shapes: (() => Cloud)[], private opt: StageOptions = {}) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl; this.n = MorphStage.count(opt.count); this.pr = program(gl, VS, FS); this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao);
    const attr = (name: string, d: Float32Array) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); const l = this.pr.a(name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); this.buf[name] = b; };
    const r = rng(3), z = new Float32Array(this.n * 3), q = new Float32Array(this.n * 3); for (let i = 0; i < q.length; i++) q[i] = r();
    attr("pA", z); attr("pB", z); attr("cA", z); attr("cB", z); attr("rnd", q); gl.bindVertexArray(null);
    this.listen(); this.resize();
  }

  static count(n = 15000) { return typeof innerWidth !== "undefined" && innerWidth < 700 ? Math.round(n * .6) : n; }
  private cache = new Map<number, Cloud>();
  private cloud(i: number) { if (!this.cache.has(i)) this.cache.set(i, this.shapes[i]()); return this.cache.get(i)!; }
  private up(name: string, d: Float32Array) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[name]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, this.n * 3)); }

  show(i: number) {
    if (this.dead || i === this.next || (i === this.index && this.next < 0)) return;
    if (this.index < 0) { const c = this.cloud(i); ["A", "B"].forEach((k) => { this.up("p" + k, c.pos); this.up("c" + k, c.col); }); this.index = i; this.mix = 1; }
    else if (this.next >= 0 && this.mix < 1) { this.queue = i; return; }
    else { const a = this.cloud(this.index), b = this.cloud(i); this.up("pA", a.pos); this.up("cA", a.col); this.up("pB", b.pos); this.up("cB", b.col); this.next = i; this.mix = this.on ? 0 : 1; }
    if (!this.running) { this.settle(); this.render(0); }
  }
  private queue = -1;
  private settle() { if (this.mix >= 1 && this.next >= 0) { this.index = this.next; this.next = -1; if (this.queue >= 0 && this.queue !== this.index) { const q = this.queue; this.queue = -1; this.show(q); } else this.queue = -1; } }

  private listen() {
    const c = this.canvas, on = (t: EventTarget, e: string, f: (e: any) => void) => { t.addEventListener(e, f, { passive: true }); this.off.push(() => t.removeEventListener(e, f)); };
    on(c, "pointerdown", (e: PointerEvent) => { this.grab = { x: e.clientX, y: e.clientY }; });
    on(window, "pointermove", (e: PointerEvent) => { if (this.grab) { const dx = e.clientX - this.grab.x, dy = e.clientY - this.grab.y; this.yaw += dx * .008; this.vel = dx * .3; if (e.pointerType !== "touch") this.pitch = clamp(this.pitch + dy * .006, -.9, .9); this.grab = { x: e.clientX, y: e.clientY }; } else if (e.pointerType !== "touch" && this.seen) { const b = c.getBoundingClientRect(); this.hover = [clamp((e.clientX - b.left) / b.width * 2 - 1, -1.5, 1.5), clamp((e.clientY - b.top) / b.height * 2 - 1, -1.5, 1.5)]; } });
    on(window, "pointerup", () => { this.grab = null; }); on(window, "pointercancel", () => { this.grab = null; });
    on(document, "visibilitychange", () => this.kick()); on(c, "webglcontextlost", () => { this.dead = true; });
    const io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.kick(); }, { rootMargin: "60px" }); io.observe(c);
    const ro = new ResizeObserver(() => { this.resize(); if (!this.running) this.render(0); }); ro.observe(c);
    this.off.push(() => io.disconnect(), () => ro.disconnect(), onMotion(() => { this.on = motionOn(); this.kick(); if (!this.on) { this.mix = 1; this.settle(); this.render(0); } }));
  }
  private resize() { const d = Math.min(devicePixelRatio || 1, 2); this.canvas.width = Math.max(1, Math.round(this.canvas.clientWidth * d)); this.canvas.height = Math.max(1, Math.round(this.canvas.clientHeight * d)); }
  get running() { return this.on && this.seen && !this.dead && !document.hidden; }
  private kick() { cancelAnimationFrame(this.raf); this.last = 0; if (this.running && !this.opt.fixedTime) this.raf = requestAnimationFrame(this.loop); }
  private loop = (now: number) => { const dt = this.last ? Math.min(.05, (now - this.last) / 1000) : .016; this.last = now; this.render(dt); if (this.running) this.raf = requestAnimationFrame(this.loop); };
  step(dt: number) { this.render(dt); }

  private render(dt: number) {
    if (this.dead || this.index < 0) return; const gl = this.gl, u = this.pr.u, o = this.opt; this.t += dt;
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / 1.7); if (this.mix >= 1) this.settle(); }
    this.vel *= Math.exp(-dt * 2.4); if (!this.grab) { this.yaw += this.vel * dt; this.pitch += (-this.pitch) * Math.min(1, dt * .8); }
    const sway = o.spin ? this.t * o.spin : Math.sin(this.t * .32) * .62, y = this.yaw + sway + this.hover[0] * .16, x = this.pitch + (o.tilt ?? .12) + this.hover[1] * .1;
    const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.pr.p); gl.uniformMatrix3fv(u("uRot"), false, [cy, sy * sx, -sy * cx, 0, cx, sx, sy, -cy * sx, cy * cx]);
    const asp = this.canvas.width / this.canvas.height;
    gl.uniform1f(u("uMix"), this.next >= 0 ? this.mix : 1); gl.uniform1f(u("uT"), this.t); gl.uniform1f(u("uHeat"), o.heat ? o.heat(this.t) : 0); gl.uniform1f(u("uAspect"), asp);
    gl.uniform1f(u("uScale"), (o.scale ?? .72) * Math.min(1, asp / 1.08)); gl.uniform2f(u("uOff"), ...(o.offset ?? [0, 0])); gl.uniform1f(u("uPx"), Math.max(1.6, this.canvas.height / 300) * (o.size ?? 1) * (this.canvas.height < 700 ? 1.2 : 1));
    gl.bindVertexArray(this.vao); gl.drawArrays(gl.POINTS, 0, this.n); gl.bindVertexArray(null);
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.off.forEach((f) => f()); this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}
