import { GL, clamp, loadImage, program, rng, smooth, texture } from "./gl";
import { motionOn, onMotion } from "./motion";

/**
 * LivingLab animates the LipiCure hero photograph.
 *
 * All coordinates are pixels in the 1672 x 941 source image ("plate space").
 *  - lab-plate.webp : the photograph with the painted fish removed
 *  - lab-map-a.webp : R kelp sway, G self-lit equipment, B sunlit sand
 *  - lab-map-b.webp : R depth (0 far, 1 near), G things fish swim behind
 */
const W = 1672, H = 941;

const PLATE_VS = `in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const PLATE_FS = `
uniform vec2 uRes, uPar; uniform vec3 uCam; uniform float uT, uFlash, uSurface;
uniform sampler2D uPlate, uA, uB;
out vec4 o;
const vec2 S = vec2(1672., 941.);
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ell(vec2 p, vec2 c, vec2 r0, vec2 r1){ vec2 d = p - c; float a = length(d / r1), b = length(d / r0); return 1. - smoothstep(0., 1., clamp((b - 1.) / max(b - 1. + (1. - a), .0001), 0., 1.)); }
vec2 rot(vec2 p, vec2 piv, float a, float m){ a *= m; float c = cos(a), s = sin(a); vec2 d = p - piv; return piv + vec2(c * d.x + s * d.y, -s * d.x + c * d.y); }
float caustic(vec2 uv, float t){
  vec2 p = mod(uv * 6.2832, 6.2832) - 250.; vec2 i = p; float c = 1.;
  for (int n = 0; n < 4; n++) { float tt = t * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + tt) / .005), p.y / (cos(i.y + tt) / .005))); }
  c = 1.17 - pow(c / 4., 1.4); return pow(abs(c), 8.);
}
float cone(vec2 p, vec2 from, float ang, float w, float len){ vec2 d = p - from; float l = length(d); float a = atan(d.x, d.y) - ang; return exp(-a * a / (w * w)) * smoothstep(len, 0., l) * smoothstep(0., 10., l); }
float halo(vec2 p, vec2 c, float r){ vec2 d = (p - c) / r; return exp(-dot(d, d)); }
void main(){
  vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = uCam.xy + (f - uRes * .5) / uCam.z;
  vec2 q = p;
  for (int i = 0; i < 3; i++) q = p + uPar * (texture(uB, q / S).r - .3);
  vec4 a = texture(uA, q / S); vec4 b = texture(uB, q / S);
  // kelp in a slow current
  float ph = q.y * .0085 + q.x * .011;
  q.x += a.r * (sin(uT * .62 + ph) * 10. + sin(uT * 1.27 + ph * 2.3) * 3.2);
  q.y += a.r * cos(uT * .5 + ph) * 2.4;
  // survey drones hold station
  q -= ell(q, vec2(1046., 393.), vec2(46., 28.), vec2(112., 84.)) * vec2(sin(uT * .43) * 15. + sin(uT * .9) * 3., sin(uT * .71) * 9.);
  q -= ell(q, vec2(1508., 250.), vec2(92., 48.), vec2(132., 82.)) * vec2(sin(uT * .36 + 1.) * 8., sin(uT * .8 + .6) * 6.);
  // robotic arm: shoulder, then wrist
  q = rot(q, vec2(866., 562.), .020 * sin(uT * .42), ell(q, vec2(962., 505.), vec2(118., 96.), vec2(150., 130.)));
  q = rot(q, vec2(1049., 502.), .13 * sin(uT * .67 + .8) + .03 * sin(uT * 1.9), ell(q, vec2(1014., 562.), vec2(48., 56.), vec2(70., 82.)));
  // the divers breathe and look around
  q = rot(q, vec2(1192., 566.), .030 * sin(uT * .5), ell(q, vec2(1187., 508.), vec2(60., 54.), vec2(90., 88.)));
  q = rot(q, vec2(1526., 414.), .040 * sin(uT * .41 + 2.), ell(q, vec2(1524., 374.), vec2(47., 42.), vec2(64., 66.)));
  q.y -= ell(q, vec2(1106., 584.), vec2(24., 48.), vec2(46., 74.)) * 3.2 * sin(uT * .8);
  // refraction, stronger near the surface
  float water = 1. - b.g;
  float top = smoothstep(120., 0., q.y);
  q += vec2(sin(q.y * .035 + uT * 1.1), cos(q.x * .03 + uT * .9)) * (.55 * water + top * 6.);
  vec2 uv = q / S; vec2 px = 1. / S;
  a = texture(uA, uv); b = texture(uB, uv);
  vec3 c = texture(uPlate, uv).rgb;
  vec3 n = (texture(uPlate, uv + vec2(px.x, 0.)).rgb + texture(uPlate, uv - vec2(px.x, 0.)).rgb + texture(uPlate, uv + vec2(0., px.y)).rgb + texture(uPlate, uv - vec2(0., px.y)).rgb) * .25;
  c = max(c + (c - n) * .55, 0.);
  float lum = dot(c, vec3(.2, .6, .2));
  // sun shafts that sweep, following the light already in the photograph
  vec2 sd = q - vec2(1120., -210.); float an = atan(sd.x, sd.y);
  float r = sin(an * 17. + uT * .21) * .5 + sin(an * 31. - uT * .33) * .32 + sin(an * 53. + uT * .47) * .2 + sin(an * 7. - uT * .13) * .4;
  r = smoothstep(.05, 1.25, r);
  float reach = smoothstep(980., 120., length(sd)) * smoothstep(1.15, .2, abs(an + .16));
  c += vec3(.05, .40, .50) * r * reach * (.38 + .5 * lum) * (1. - b.g * .75);
  c *= 1. + reach * .10 * sin(uT * .5);
  // caustics: perspective-correct on the sand, faint on suits and equipment
  float fy = max(q.y - 610., 12.);
  float k = caustic(vec2((q.x - 1050.) / fy * .95, 420. / fy), uT * .55);
  c += a.b * k * vec3(.30, .74, .78) * .62;
  c += b.g * caustic(q / 210., uT * .5) * smoothstep(900., 420., q.y) * vec3(.10, .30, .34) * .8;
  c += top * caustic(q / vec2(300., 120.), uT * .8) * vec3(.25, .8, .8) * smoothstep(700., 1050., q.x) * smoothstep(1500., 1150., q.x) * .8;
  // self-lit equipment
  float hol = smoothstep(1215., 1225., q.x) * smoothstep(1424., 1414., q.x) * step(255., q.y) * step(q.y, 512.);
  float sweep = exp(-pow((fract(q.y / 270. - uT * .16) - .5) * 9., 2.));
  float flick = .86 + .14 * step(.06, hash(vec2(floor(uT * 14.), 3.)));
  float pulse = .5 + .5 * sin(uT * 1.25 + floor(q.x / 95.) * 1.7);
  c += a.g * hol * vec3(.14, .85, .95) * (.16 + sweep * .95) * flick;
  c += a.g * (1. - hol) * vec3(.05, .55, .85) * (.10 + .55 * pulse);
  float tank = .5 + .5 * sin(uT * .9);
  c += vec3(.0, .26, .42) * halo(q, vec2(1380., 650.), 125.) * tank * .55;
  c += vec3(.02, .5, .62) * (halo(q, vec2(1547., 840.), 44.) * (.5 + .5 * sin(uT * 1.1)) + halo(q, vec2(1642., 497.), 26.) * (.5 + .5 * sin(uT * 1.4 + 1.)) + halo(q, vec2(795., 573.), 20.) * (.5 + .5 * sin(uT * 1.3 + 2.)) + halo(q, vec2(830., 632.), 16.) * (.5 + .5 * sin(uT * 1.6 + 4.)) + halo(q, vec2(1613., 622.), 22.) * (.5 + .5 * sin(uT + 3.)) + halo(q, vec2(1508., 858.), 20.) * (.5 + .5 * sin(uT * 1.5 + 5.)));
  // drone search lights
  vec2 d1 = vec2(1046. + sin(uT * .43) * 15. + sin(uT * .9) * 3., 412. + sin(uT * .71) * 9.);
  vec2 d2 = vec2(1480. + sin(uT * .36 + 1.) * 8., 288. + sin(uT * .8 + .6) * 6.);
  c += vec3(.42, .80, .88) * cone(q, d1, .55 * sin(uT * .31), .15, 230.) * .30;
  c += vec3(.55, .86, .92) * cone(q, d2, -.35 + .35 * sin(uT * .27), .17, 210.) * .34;
  c += uFlash * vec3(.03, .22, .27) * smoothstep(900., 0., q.y);
  c = mix(c, c * vec3(.8, .95, 1.), uSurface * .3);
  c += (hash(f + fract(uT) * 91.) - .5) * .018;
  o = vec4(c, 1.);
}`;

const FISH_VS = `
in vec3 g;                       // u, v, side
in vec4 i0;                      // x, y, z, length
in vec4 i1;                      // yaw, pitch, phase, seed
uniform vec2 uRes, uPar; uniform vec3 uCam; uniform float uTop[25], uBot[25];
out vec2 vUv; out vec2 vP; out vec3 vN; out float vZ, vSeed, vPh;
float tab(float u, bool top){ float x = clamp(u, 0., 1.) * 24.; int i = int(min(x, 23.)); float f = x - float(i); return top ? mix(uTop[i], uTop[i + 1], f) : mix(uBot[i], uBot[i + 1], f); }
void main(){
  float u = g.x, v = g.y, L = i0.w;
  float t = tab(u, true), b = tab(u, false), mid = (t + b) * .5, hf = max((b - t) * .5, .001);
  float s = (v - mid) / hf, round_ = sqrt(max(0., 1. - s * s));
  float body = smoothstep(0., .07, u) * smoothstep(.88, .45, u);
  float thick = g.z * L * .062 * body * round_;
  float wave = sin(i1.z - u * 5.2) * L * (.012 + .105 * u * u);
  vec3 q = vec3((.45 - u) * L, (v - .52) * L * .393, thick + wave);
  float slope = cos(i1.z - u * 5.2) * 5.2 * (.012 + .105 * u * u);
  vec3 n = normalize(vec3(slope * g.z, s * .9, g.z * (.35 + round_)));
  float cy = cos(i1.x), sy = sin(i1.x);
  q = vec3(q.x * cy + q.z * sy, q.y, -q.x * sy + q.z * cy);
  n = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);
  float cp = cos(i1.y), sp = sin(i1.y); q.xy = vec2(cp * q.x - sp * q.y, sp * q.x + cp * q.y);
  float persp = 1. + q.z / 900.;
  vec2 P = i0.xy + q.xy * persp;
  vP = P; vUv = vec2(u, v); vN = n; vZ = i0.z; vSeed = i1.w; vPh = i1.z;
  vec2 s2 = (P - uPar * (i0.z - .3) - uCam.xy) * uCam.z / (uRes * .5);
  gl_Position = vec4(s2.x, -s2.y, clamp(.5 - q.z / 1200., 0., 1.), 1.);
}`;

const FISH_FS = `
in vec2 vUv; in vec2 vP; in vec3 vN; in float vZ, vSeed, vPh;
uniform sampler2D uFish, uPlate, uB; uniform float uT, uFade;
out vec4 o;
void main(){
  vec4 t = texture(uFish, vUv);
  if (t.a < .3) discard;
  vec2 pu = clamp(vP / vec2(1672., 941.), .002, .998);
  float hide = vZ < .55 ? texture(uB, pu).g : 0.;
  vec3 fog = textureLod(uPlate, pu, 5.5).rgb;
  float lf = dot(fog, vec3(.2, .5, .3));
  vec3 n = normalize(vN);
  float up = clamp(-n.y * .5 + .5, 0., 1.);
  float key = max(dot(n, normalize(vec3(.35, -.75, .5))), 0.);
  float flash = pow(max(dot(n, normalize(vec3(sin(vSeed * 40. + uT * .7) * .7, -.35, .9))), 0.), 22.);
  vec3 c = t.rgb * vec3(.62, .93, 1.12) * (.34 + .54 * up + key * .55) * (.40 + 1.9 * lf);
  c += vec3(.55, .92, 1.) * flash * (.22 + lf) * .85 * t.a;
  float vis = clamp(.26 + vZ * .82, 0., .93);
  c = mix(fog * (1.05 + .5 * key) + .01, c, vis);
  float al = smoothstep(.3, .75, t.a) * (1. - hide) * uFade * clamp(.62 + vZ, 0., 1.);
  o = vec4(c * al, al);
}`;

const DOT_VS = `
in vec4 e0;                      // x, y, rise, life
in vec4 e1;                      // phase, size, wobble, kind
uniform vec2 uRes, uPar; uniform vec3 uCam; uniform float uT, uFlash;
out float vA, vK; out vec2 vP;
void main(){
  float k = e1.w, f = fract(uT / e0.w + e1.x);
  vec2 P = e0.xy; float z = .4, size = e1.y;
  if (k < .5) {                  // marine snow, drifting down and sideways
    P.y = mod(e0.y + uT * e0.z, 980.) - 20.; P.x = mod(e0.x + uT * e1.z + sin(uT * .3 + e1.x * 40.) * 14., 1720.) - 24.;
    z = e1.x; vA = .10 + .38 * e1.x; vA *= .6 + .4 * sin(uT * .8 + e1.x * 50.);
  } else if (k < 1.5) {          // bubbles
    P.y -= f * e0.z; P.x += sin(f * 17. + e1.x * 50.) * e1.z * (.3 + f); size *= .55 + f * .75;
    vA = smoothstep(0., .05, f) * smoothstep(1., .72, f) * .85;
  } else {                       // descent burst
    P.y -= fract(uT * .55 + e1.x) * 1100. - 100.; P.x += sin(uT * 3. + e1.x * 50.) * e1.z; z = 1.; vA = uFlash * .8;
  }
  vP = P; vK = k;
  vec2 s = (P - uPar * (z - .3) - uCam.xy) * uCam.z / (uRes * .5);
  gl_Position = vec4(s.x, -s.y, 0., 1.);
  gl_PointSize = max(size * uCam.z * (k < .5 ? .5 + z * 1.2 : 1.), 1.);
}`;

const DOT_FS = `
in float vA, vK; in vec2 vP; uniform sampler2D uPlate; out vec4 o;
void main(){
  vec2 d = gl_PointCoord * 2. - 1.; float r = length(d); if (r > 1.) discard;
  float a;
  if (vK < .5) a = exp(-r * r * 3.) * vA;
  else { float ring = smoothstep(.55, .92, r) * smoothstep(1., .92, r); float hi = exp(-dot(d - vec2(-.35, -.4), d - vec2(-.35, -.4)) * 14.); a = (ring * .75 + hi + .06) * vA; }
  float l = .35 + 1.3 * textureLod(uPlate, clamp(vP / vec2(1672., 941.), .01, .99), 5.).g;
  o = vec4(vec3(.62, .97, 1.) * a * l, 0.);
}`;

// Outline of the sardine body (without fins) along its length, from the sprite's alpha.
const TOP = [.57, .466, .42, .382, .346, .318, .297, .286, .279, .272, .27, .275, .285, .3, .325, .355, .385, .415, .445, .46, .47, .48, .48, .48, .48];
const BOT = [.6, .661, .71, .746, .774, .795, .816, .83, .841, .845, .845, .84, .83, .81, .79, .765, .735, .705, .675, .65, .64, .63, .63, .63, .63];

export type LabOptions = { surface?: boolean; base?: string; onDepth?: (progress: number) => void; onReady?: () => void; onFrame?: (lab: LivingLab) => void; fixedTime?: boolean };

type Fish = { x: number; y: number; z: number; vx: number; vy: number; vz: number; L: number; yaw: number; pitch: number; ph: number; seed: number; near: boolean };

export class LivingLab {
  private gl: GL; private raf = 0; private last = 0; private t = 0; private started = 0;
  private seen = true; private on = motionOn(); private dead = false; private ready = false;
  private dpr = 1; private slow = 0; private frames = 0; private cap = 1.75;
  private view = { w: 1, h: 1 }; private cam = [W / 2, H / 2, 1]; private css = [W / 2, H / 2, 1];
  private par = [0, 0]; private aim = [0, 0]; private pointer: [number, number, number] = [-9999, 0, 0];
  private scroll = 0; private fish: Fish[] = []; private off: (() => void)[] = [];
  private draw!: { plate: ReturnType<typeof program>; fish: ReturnType<typeof program>; dot: ReturnType<typeof program>; vPlate: WebGLVertexArrayObject; vFish: WebGLVertexArrayObject; vDot: WebGLVertexArrayObject; inst: WebGLBuffer; idx: number; dots: number; tex: WebGLTexture[] };
  private data = new Float32Array(0);

  constructor(private canvas: HTMLCanvasElement, private host: HTMLElement, private opt: LabOptions = {}) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl;
    void this.boot().catch((e) => { console.warn("Living lab scene fell back to the still image.", e); canvas.style.display = "none"; });
  }

  private async boot() {
    const base = this.opt.base ?? "/images/";
    const imgs = await Promise.all([loadImage(base + "living/lab-plate.webp"), loadImage(base + "living/lab-map-a.webp"), loadImage(base + "living/lab-map-b.webp"), loadImage(base + "silver-pelagic-fish-blue-v2.webp")]);
    if (this.dead) return;
    const gl = this.gl;
    const tex = [texture(gl, imgs[0], true), texture(gl, imgs[1]), texture(gl, imgs[2]), texture(gl, imgs[3], true)];
    const plate = program(gl, PLATE_VS, PLATE_FS), fish = program(gl, FISH_VS, FISH_FS), dot = program(gl, DOT_VS, DOT_FS);
    const buf = (d: BufferSource, target: number = gl.ARRAY_BUFFER) => { const b = gl.createBuffer()!; gl.bindBuffer(target, b); gl.bufferData(target, d, gl.STATIC_DRAW); return b; };

    const vPlate = gl.createVertexArray()!; gl.bindVertexArray(vPlate);
    buf(new Float32Array([-1, -1, 3, -1, -1, 3])); gl.enableVertexAttribArray(plate.a("a")); gl.vertexAttribPointer(plate.a("a"), 2, gl.FLOAT, false, 0, 0);

    // fish mesh: two curved flanks
    const nu = 22, nv = 9, grid: number[] = [], ix: number[] = [];
    for (const side of [-1, 1]) {
      const o = grid.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) grid.push(i / nu, j / nv, side);
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const small = Math.min(innerWidth, innerHeight) < 700;
    this.spawn(this.opt.surface ? (small ? 60 : 110) : small ? 90 : 165);
    this.data = new Float32Array(this.fish.length * 8);
    const vFish = gl.createVertexArray()!; gl.bindVertexArray(vFish);
    buf(new Float32Array(grid)); gl.enableVertexAttribArray(fish.a("g")); gl.vertexAttribPointer(fish.a("g"), 3, gl.FLOAT, false, 0, 0);
    buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER);
    const inst = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    (["i0", "i1"] as const).forEach((n, k) => { const l = fish.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(l, 1); });

    const dots = this.dots(small); const vDot = gl.createVertexArray()!; gl.bindVertexArray(vDot); buf(new Float32Array(dots));
    (["e0", "e1"] as const).forEach((n, k) => { const l = dot.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, k * 16); });
    gl.bindVertexArray(null);
    this.draw = { plate, fish, dot, vPlate, vFish, vDot, inst, idx: ix.length, dots: dots.length / 8, tex };
    this.ready = true; this.listen(); this.resize(); this.camera();
    const shift = this.opt.surface || this.view.w < 700 ? this.css[0] - 760 : 0; this.fish.forEach((f) => { if (!f.near) f.x += shift; }); this.started = this.on ? 0 : 99;
    this.canvas.style.opacity = "1"; this.opt.onReady?.();
    this.render(0); this.kick();
  }

  private spawn(n: number) {
    const r = rng(11);
    for (let i = 0; i < n; i++) {
      const z = .04 + r() * .46;
      this.fish.push({ x: 720 + (r() - .5) * 620, y: 310 + (r() - .5) * 200, z, vx: 60, vy: 0, vz: 0, L: 24 + z * 92 + r() * 10, yaw: 0, pitch: 0, ph: r() * 6.28, seed: r(), near: false });
    }
    for (let i = 0; i < (n > 100 ? 6 : 3); i++) {
      const dir = r() < .5 ? -1 : 1;
      this.fish.push({ x: r() * W, y: 150 + r() * 330, z: .72 + r() * .28, vx: dir * (46 + r() * 34), vy: 0, vz: 0, L: 118 + r() * 60, yaw: dir > 0 ? 0 : Math.PI, pitch: 0, ph: r() * 6.28, seed: r(), near: true });
    }
  }

  private dots(small: boolean) {
    const r = rng(5), d: number[] = [];
    const add = (x: number, y: number, rise: number, life: number, ph: number, size: number, wob: number, k: number) => d.push(x, y, rise, life, ph, size, wob, k);
    for (let i = 0; i < (small ? 170 : 420); i++) add(r() * 1720, r() * 980, 2 + r() * 7, 1, r(), 1.6 + r() * 3.4, -3 - r() * 7, 0);
    // breath comes in bursts, not a constant stream
    const burst = (x: number, y: number, rise: number, life: number, n: number, size: number, spread: number, start: number, width: number) => { for (let i = 0; i < n; i++) add(x + (r() - .5) * spread, y + (r() - .5) * 8, rise * (.8 + r() * .4), life, start + r() * width, size * (.35 + r()), 6 + r() * 9, 1); };
    burst(1196, 462, 420, 7.5, 34, 9, 34, 0, .16);
    burst(1530, 340, 330, 9, 26, 8, 26, .4, .14);
    burst(1006, 608, 300, 5.2, 30, 5, 10, 0, 1);
    burst(1382, 738, 170, 3.4, 40, 4.4, 74, 0, 1);
    burst(1044, 722, 74, 3, 10, 3, 14, 0, 1);
    burst(618, 800, 560, 11, 24, 6, 14, .2, .4);
    burst(1290, 850, 520, 12, 18, 6, 16, .7, .3);
    burst(330, 930, 640, 13, 18, 7, 18, 0, .5);
    for (let i = 0; i < 30; i++) add(r() * W, 960, 900 + r() * 200, 14 + r() * 14, r(), 3 + r() * 8, 14 + r() * 20, 1);
    for (let i = 0; i < 90; i++) add(700 + r() * 900, 700 + r() * 200, 0, 1, r(), 6 + r() * r() * 46, 8 + r() * 20, 2);
    return d;
  }

  private listen() {
    const on = <T extends EventTarget>(t: T, e: string, f: EventListener) => { t.addEventListener(e, f, { passive: true }); this.off.push(() => t.removeEventListener(e, f)); };
    const move = (e: Event) => {
      const p = e as PointerEvent, b = this.canvas.getBoundingClientRect();
      const x = p.clientX - b.left, y = p.clientY - b.top;
      if (p.pointerType !== "touch") this.aim = [(x / b.width - .5) * 2, (y / b.height - .5) * 2];
      const c = this.css; this.pointer = [c[0] + (x - b.width / 2) / c[2], c[1] + (y - b.height / 2) / c[2], e.type === "pointerdown" ? 2.2 : 1];
    };
    on(this.host, "pointermove", move); on(this.host, "pointerdown", move);
    on(this.host, "pointerleave", () => { this.aim = [0, 0]; this.pointer[2] = 0; });
    on(window, "scroll", () => { this.scroll = clamp(-this.host.getBoundingClientRect().top / this.host.clientHeight, -1, 1); });
    on(document, "visibilitychange", () => this.kick());
    on(this.canvas, "webglcontextlost", (() => { this.dead = true; this.canvas.style.display = "none"; }) as EventListener);
    const io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.kick(); }, { rootMargin: "80px" }); io.observe(this.canvas);
    const ro = new ResizeObserver(() => { this.resize(); if (!this.running) this.render(0); }); ro.observe(this.canvas);
    this.off.push(() => io.disconnect(), () => ro.disconnect(), onMotion(() => { this.on = motionOn(); this.kick(); }));
  }

  private resize() {
    this.view = { w: Math.max(1, this.canvas.clientWidth), h: Math.max(1, this.canvas.clientHeight) };
    this.dpr = Math.min(devicePixelRatio || 1, this.cap);
    this.canvas.width = Math.round(this.view.w * this.dpr); this.canvas.height = Math.round(this.view.h * this.dpr);
  }

  get running() { return this.ready && this.on && this.seen && !this.dead && !document.hidden; }
  private kick() { cancelAnimationFrame(this.raf); this.last = 0; if (this.running && !this.opt.fixedTime) this.raf = requestAnimationFrame(this.loop); }

  private loop = (now: number) => {
    const dt = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now;
    if (dt < .4) this.started += Math.max(0, dt - .05); // the arrival keeps real time on slow devices
    this.render(Math.min(dt, .05));
    // step resolution down on devices that cannot hold the frame rate
    if (dt < .25) { this.frames++; this.slow += dt; if (this.frames === 50) { if (this.slow / 50 > .0265 && this.cap > .8) { this.cap = Math.max(.75, this.dpr * .8); this.resize(); } this.frames = 0; this.slow = 0; } }
    if (this.running) this.raf = requestAnimationFrame(this.loop);
  };

  /** Where a plate-space point sits on screen, in CSS pixels relative to the canvas. */
  project(x: number, y: number, z = .3): [number, number] {
    const c = this.css; return [this.view.w / 2 + (x - this.par[0] * (z - .3) - c[0]) * c[2], this.view.h / 2 + (y - this.par[1] * (z - .3) - c[1]) * c[2]];
  }

  step(dt: number) { this.render(dt); }

  private camera() {
    const { w, h } = this.view, cover = Math.max(w / W, h / H), portrait = w / h < .85;
    const t = this.t, s = Math.max(0, this.scroll);
    let zoom = cover * 1.055, x = W / 2, y = H / 2;
    if (this.opt.surface) { zoom = cover * (portrait ? 1.35 : 1.5); x = portrait ? 1010 : 900; y = 250 - this.scroll * 60; x += Math.sin(t * .05) * 40; }
    else {
      if (portrait) {
        // both scientists share the frame; now and then the view drifts over to the robotic arm
        zoom = cover; x = 1347 - 230 * smooth(.45, 1, Math.sin(t * .14 - 1.2)); y -= 48;
      }
      else x += Math.sin(t * .09) * 9;
      zoom *= 1 + s * .30; y += s * 105; if (!portrait) x += s * 130;
      // arrival: fall from the sunlit surface to the lab
      const k = clamp(this.started / 3.6), e = 1 - Math.pow(1 - k, 3.2);
      const fx = portrait ? 1090 : 1000; zoom *= 1 + (1 - e) * .75; x = fx + (x - fx) * e; y = 120 + (y - 120) * e;
      this.opt.onDepth?.(e);
    }
    const hw = w / 2 / zoom + 14, hh = h / 2 / zoom + 10;
    x = clamp(x, hw, W - hw); y = clamp(y, hh, H - hh);
    if (hw * 2 > W) x = W / 2; if (hh * 2 > H) y = H / 2 - (portrait && !this.opt.surface ? 48 * (1 - clamp(s * 3)) : 0);
    this.css = [x, y, zoom]; this.cam = [x, y, zoom * this.dpr];
  }

  private swim(dt: number) {
    const f = this.fish, t = this.t, n = f.length, c = this.css, vw = this.view.w / c[2], vh = this.view.h / c[2];
    const surf = !!this.opt.surface, wide = vw > 900;
    const cx = (surf ? c[0] - vw * .12 : wide ? 740 : c[0] - 30) + Math.sin(t * .16) * (surf ? vw * .2 : wide ? 190 : vw * .22), cy = (surf ? c[1] + 20 : wide ? 300 : c[1] - vh * .10) + Math.sin(t * .23 + 1) * (wide ? 95 : 70);
    const left = wide && !surf ? 420 : cx - vw * .75, right = wide && !surf ? 1130 : cx + vw * .75;
    const head = Math.cos(t * .16) >= 0 ? 1 : -1, [mx, my, mp] = this.pointer;
    for (let i = 0; i < n; i++) {
      const a = f[i];
      if (a.near) {
        a.x += a.vx * dt; a.y += Math.sin(t * .4 + a.seed * 9) * 7 * dt; a.pitch = Math.sin(t * .4 + a.seed * 9) * .06;
        if (a.x > W + 260) { a.x = -230; a.y = 140 + a.seed * 340; } if (a.x < -260) { a.x = W + 230; a.y = 140 + a.seed * 340; }
        if (mp && Math.hypot(a.x - mx, a.y - my) < 170) a.y += (a.y < my ? -1 : 1) * 60 * dt;
        a.yaw = (a.vx > 0 ? 0 : Math.PI) + Math.sin(t * .3 + a.seed * 20) * .32; a.ph += dt * (4 + Math.abs(a.vx) * .055);
        continue;
      }
      let ax = 0, ay = 0, az = 0, sx = 0, sy = 0, k = 0, px = 0, py = 0;
      for (let j = i % 2; j < n; j += 2) {
        const b = f[j]; if (b === a || b.near) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = dx * dx + dy * dy + (b.z - a.z) * (b.z - a.z) * 60000;
        if (d < 9000) { k++; sx += b.vx; sy += b.vy; px += dx; py += dy; if (d < 1150) { const q = 1 - d / 1150; ax -= dx * q * 7; ay -= dy * q * 9; az -= (b.z - a.z) * q * 2; } }
      }
      if (k) { ax += (sx / k - a.vx) * .9 + px / k * .22; ay += (sy / k - a.vy) * .9 + py / k * .16; }
      // each fish keeps its own place in the shoal
      const o1 = (a.seed * 91 % 1) * 2 - 1, o2 = (a.seed * 57 % 1) * 2 - 1, taper = Math.sqrt(1 - o1 * o1 * .85);
      const tx = cx + o1 * (wide ? 300 : 190), ty = cy + o2 * taper * (wide ? 125 : 95);
      ax += clamp(tx - a.x, -300, 300) * .62 + head * 20;
      if (a.x > right) ax -= (a.x - right) * 1.6; else if (a.x < left) ax += (left - a.x) * 1.6;
      ay += (ty - a.y) * .34 + Math.sin(t * .9 + a.seed * 30) * 9;
      az += (.05 + (a.seed * 7 % 1) * .42 - a.z) * .4;
      if (mp) { const dx = a.x - mx, dy = a.y - my, d = Math.hypot(dx, dy), R = 130 * mp; if (d < R) { const q = (1 - d / R) * 950 * mp / (d + 1); ax += dx * q; ay += dy * q; } }
      a.vx += ax * dt; a.vy += ay * dt; a.vz += (az - a.vz * 1.5) * dt;
      const sp = Math.hypot(a.vx, a.vy), hi = 150, lo = 46; if (sp > hi) { const q = 1 - (1 - hi / sp) * Math.min(1, dt * 5); a.vx *= q; a.vy *= q; } else if (sp < lo) { a.vx += Math.sign(a.vx || head) * (lo - sp) * dt * 4; }
      a.vy *= 1 - .8 * dt;
      a.x += a.vx * dt; a.y += a.vy * dt; a.z = clamp(a.z + a.vz * dt, .03, .5);
      a.y = clamp(a.y, 60, 640);
      const want = a.vx >= 0 ? Math.sin(a.seed * 33 + t * .5) * .3 : Math.PI + Math.sin(a.seed * 33 + t * .5) * .3;
      a.yaw += (want - a.yaw) * Math.min(1, dt * 4.2);
      const pi = clamp(Math.atan2(a.vy, Math.abs(a.vx) + 20), -.6, .6) * Math.cos(a.yaw); a.pitch += (pi - a.pitch) * Math.min(1, dt * 5);
      a.ph += dt * (5 + sp * .09);
    }
    if (this.pointer[2] > 1) this.pointer[2] = Math.max(1, this.pointer[2] - dt * 1.4);
  }

  private render(dt: number) {
    if (!this.ready || this.dead) return;
    const gl = this.gl, d = this.draw; this.t += dt; this.started += dt;
    this.camera();
    const reach = this.view.w < 700 ? 20 : 34, idle = this.view.w < 700 ? .55 : .12, t = this.t;
    const gx = (this.aim[0] + Math.sin(t * .21) * idle) * -reach, gy = (this.aim[1] + Math.sin(t * .17 + 1) * idle) * -reach * .55;
    const e = 1 - Math.exp(-dt * 3); this.par[0] += (gx - this.par[0]) * e; this.par[1] += (gy - this.par[1]) * e;
    if (dt) this.swim(dt);
    const flash = this.opt.surface ? 0 : 1 - smooth(.6, 3.4, this.started);

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const bind = (u: number, tx: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, tx); };
    d.tex.forEach((x, i) => bind(i, x));
    const common = (p: ReturnType<typeof program>) => { gl.useProgram(p.p); gl.uniform2f(p.u("uRes"), this.canvas.width, this.canvas.height); gl.uniform2f(p.u("uPar"), this.par[0], this.par[1]); gl.uniform3f(p.u("uCam"), this.cam[0], this.cam[1], this.cam[2]); gl.uniform1f(p.u("uT"), t + 20); gl.uniform1f(p.u("uFlash"), flash); gl.uniform1i(p.u("uPlate"), 0); gl.uniform1i(p.u("uA"), 1); gl.uniform1i(p.u("uB"), 2); gl.uniform1i(p.u("uFish"), 3); };

    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    common(d.plate); gl.uniform1f(d.plate.u("uSurface"), this.opt.surface ? 1 : 0); gl.bindVertexArray(d.vPlate); gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.fish.sort((a, b) => a.z - b.z);
    this.fish.forEach((f, i) => this.data.set([f.x, f.y, f.z, f.L, f.yaw, f.pitch, f.ph, f.seed], i * 8));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    common(d.fish); gl.uniform1fv(d.fish.u("uTop"), TOP); gl.uniform1fv(d.fish.u("uBot"), BOT); gl.uniform1f(d.fish.u("uFade"), 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, d.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
    gl.bindVertexArray(d.vFish); gl.drawElementsInstanced(gl.TRIANGLES, d.idx, gl.UNSIGNED_SHORT, 0, this.fish.length);

    common(d.dot); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(d.vDot); gl.drawArrays(gl.POINTS, 0, d.dots);
    gl.bindVertexArray(null);
    this.opt.onFrame?.(this);
  }

  destroy() {
    this.dead = true; cancelAnimationFrame(this.raf); this.off.forEach((f) => f()); this.off = [];
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
