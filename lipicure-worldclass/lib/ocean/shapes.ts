import { rng } from "./gl";

/**
 * Point clouds for the particle stage. Every shape is an illustration of a class
 * of molecule or process step. None of them carries measured data.
 * Each point is x, y, z (roughly within -1..1) and r, g, b.
 */
export type Cloud = { pos: Float32Array; col: Float32Array };
type RGB = [number, number, number];
type V = [number, number, number];
const CY: RGB = [.33, .95, .91], TEAL: RGB = [.13, .73, .82], ICE: RGB = [.8, 1, 1], GOLD: RGB = [1, .78, .42], CORAL: RGB = [1, .43, .32], GREEN: RGB = [.42, .95, .6];

class Pen {
  pos: Float32Array; col: Float32Array; i = 0; r = rng(7);
  constructor(public n: number) { this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); }
  put(p: V, c: RGB, k = 1) { if (this.i >= this.n) return; const o = this.i++ * 3; this.pos.set(p, o); this.col.set([c[0] * k, c[1] * k, c[2] * k], o); }
  ball(c: V, rad: number, n: number, col: RGB) {
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), R = rad * (.94 + this.r() * .06); this.put([c[0] + Math.cos(a) * q * R, c[1] + y * R, c[2] + Math.sin(a) * q * R], col, .55 + .45 * (y * .5 + .5)); }
  }
  stick(a: V, b: V, rad: number, n: number, col: RGB) {
    for (let i = 0; i < n; i++) { const t = this.r(), h = this.r() * 6.283; this.put([a[0] + (b[0] - a[0]) * t + Math.cos(h) * rad, a[1] + (b[1] - a[1]) * t + Math.sin(h) * rad, a[2] + (b[2] - a[2]) * t + Math.sin(h * 1.7) * rad], col, .6); }
  }
  tube(f: (t: number) => V, rad: number, n: number, col: (t: number) => RGB) {
    for (let i = 0; i < n; i++) { const t = this.r(), p = f(t), a = this.r() * 6.283, b = Math.acos(2 * this.r() - 1), R = rad * (.8 + .2 * this.r()); this.put([p[0] + Math.sin(b) * Math.cos(a) * R, p[1] + Math.cos(b) * R, p[2] + Math.sin(b) * Math.sin(a) * R], col(t), .5 + .5 * this.r()); }
  }
  /** Ball-and-stick molecule from atoms and bonds; fills whatever budget is left. */
  mol(atoms: { p: V; r: number; c: RGB }[], bonds: [number, number, number?][]) {
    const left = this.n - this.i, wa = atoms.reduce((s, a) => s + a.r * a.r, 0), A = left * .7, B = left - A;
    atoms.forEach((a) => this.ball(a.p, a.r, Math.floor(A * a.r * a.r / wa), a.c));
    const per = Math.floor(B / bonds.reduce((s, b) => s + (b[2] ?? 1), 0));
    bonds.forEach(([i, j, o = 1]) => { for (let k = 0; k < o; k++) { const d = (k - (o - 1) / 2) * .035; const s = (v: V): V => [v[0] + d, v[1] + d, v[2]]; this.stick(s(atoms[i].p), s(atoms[j].p), .008, per, o > 1 ? GOLD : ICE); } });
  }
  end(): Cloud { const have = Math.max(1, this.i); while (this.i < this.n) { const s = Math.floor(this.r() * have) * 3; this.put([this.pos[s] + (this.r() - .5) * .02, this.pos[s + 1] + (this.r() - .5) * .02, this.pos[s + 2] + (this.r() - .5) * .02], [this.col[s], this.col[s + 1], this.col[s + 2]]); } return { pos: this.pos, col: this.col }; }
}

/** The sardine itself, sampled from the site's fish photograph. */
export function sardine(n: number, img: HTMLImageElement): Cloud {
  const w = 360, h = Math.round(w * img.naturalHeight / img.naturalWidth), c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data;
  const pen = new Pen(n), r = pen.r; let guard = n * 30;
  while (pen.i < n && guard--) {
    const px = Math.floor(r() * w), py = Math.floor(r() * h), o = (py * w + px) * 4; if (d[o + 3] < 140) continue;
    const u = px / w, v = py / h, body = Math.max(0, 1 - Math.pow((v - .56) / .29, 2)) * Math.min(1, u * 8) * Math.max(0, 1 - Math.pow(u, 2.6));
    const side = r() < .5 ? -1 : 1, z = side * Math.sqrt(body) * .17;
    pen.put([(u - .5) * 2.35, -(v - .53) * 2.35 * h / w, z], [d[o] / 255 * .8 + .05, d[o + 1] / 255 * 1.12 + .08, d[o + 2] / 255 * 1.18 + .1]);
  }
  return pen.end();
}

/** EPA (C20:5 n-3): twenty carbons, cis double bonds at 5, 8, 11, 14 and 17. */
export function epa(n: number): Cloud {
  const p = new Pen(n), at: { p: V; r: number; c: RGB }[] = [], bonds: [number, number, number?][] = [];
  const dbl = new Set([5, 8, 11, 14, 17]); let x = 0, y = 0, a = .2, turn = 1; const L = .2;
  for (let i = 1; i <= 20; i++) {
    at.push({ p: [x, y, Math.sin(i * .7) * .09], r: dbl.has(i) || dbl.has(i - 1) ? .068 : .056, c: dbl.has(i) || dbl.has(i - 1) ? GOLD : CY });
    if (i > 1) bonds.push([i - 2, i - 1, dbl.has(i - 1) ? 2 : 1]);
    // a cis double bond keeps the chain on the same side, which is what curls omega-3
    a += turn * (dbl.has(i) ? .98 : .95); if (!dbl.has(i)) turn = -turn;
    x += Math.cos(a) * L; y += Math.sin(a) * L;
  }
  const c0 = at[0].p; at.push({ p: [c0[0] - .16, c0[1] + .13, .02], r: .07, c: CORAL }, { p: [c0[0] - .14, c0[1] - .16, -.02], r: .07, c: CORAL }); bonds.push([0, 20, 2], [0, 21]);
  const mx = at.reduce((s, q) => s + q.p[0], 0) / at.length, my = at.reduce((s, q) => s + q.p[1], 0) / at.length;
  const ext = Math.max(...at.map((q) => Math.hypot(q.p[0] - mx, q.p[1] - my))), k = 1.0 / ext;
  at.forEach((q) => { q.p = [(q.p[0] - mx) * k, (q.p[1] - my) * k, q.p[2] * k]; q.r *= Math.min(k, 1.15); });
  p.mol(at, bonds); return p.end();
}

export function proteins(n: number): Cloud {
  const p = new Pen(n), H: [number, number, number][] = [[-.42, .28, 1], [.36, .34, -1], [-.3, -.36, -1], [.46, -.26, 1]];
  H.forEach(([cx, cz, d], k) => p.tube((t) => { const y = (t - .5) * 1.75 * d, a = t * 40 + k; return [cx + Math.cos(a) * .19 + y * .12 * d, y, cz + Math.sin(a) * .19]; }, .045, Math.floor(n * .23), (t) => (k % 2 ? TEAL : CY).map((v, i) => v + (ICE[i] - v) * t * .4) as RGB));
  return p.end();
}

export function collagen(n: number): Cloud {
  const p = new Pen(n), c: RGB[] = [CY, ICE, TEAL];
  for (let k = 0; k < 3; k++) p.tube((t) => { const y = (t - .5) * 2.3, a = t * 11 + k * 2.094; return [Math.cos(a) * .25 + y * .32, y * .92, Math.sin(a) * .25]; }, .088, Math.floor(n / 3), () => c[k]);
  return p.end();
}

export function peptides(n: number): Cloud {
  const p = new Pen(n), at: { p: V; r: number; c: RGB }[] = [], b: [number, number][] = []; const side: RGB[] = [GOLD, CORAL, GREEN, TEAL, ICE];
  for (let i = 0; i < 11; i++) {
    const t = i / 10 - .5, q: V = [t * 2.1, Math.sin(i * 1.1) * .3, Math.cos(i * .9) * .28]; at.push({ p: q, r: .12, c: CY }); const id = at.length - 1; if (i) b.push([id - 2, id]);
    const a = i * 2.2; at.push({ p: [q[0] + .05, q[1] + Math.sin(a) * .3 + (i % 2 ? .12 : -.12), q[2] + Math.cos(a) * .22], r: .075 + (i % 3) * .018, c: side[i % 5] }); b.push([id, id + 1]);
  }
  p.mol(at, b); return p.end();
}

export function chitosan(n: number): Cloud {
  const p = new Pen(n), at: { p: V; r: number; c: RGB }[] = [], b: [number, number][] = [];
  for (let k = 0; k < 4; k++) {
    const cx = (k - 1.5) * .62, cy = k % 2 ? .1 : -.1, o = at.length, tilt = k * .9;
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, u = Math.cos(a) * .19, v = Math.sin(a) * .19; at.push({ p: [cx + u, cy + v * Math.cos(tilt), v * Math.sin(tilt) + (i % 2 ? .035 : -.035)], r: .056, c: i === 1 ? CORAL : CY }); b.push([o + i, o + (i + 1) % 6]); }
    const s = k % 2 ? -1 : 1; at.push({ p: [cx - .09, cy - .4 * s, .05], r: .062, c: GREEN }); b.push([o + (s > 0 ? 4 : 2), o + 6]);
    at.push({ p: [cx + .1, cy + .36 * s, -.05], r: .05, c: ICE }); b.push([o + (s > 0 ? 1 : 5), o + 7]);
    if (k) { at.push({ p: [cx - .31, 0, 0], r: .056, c: CORAL }); b.push([o - 8 + (k > 1 ? -1 : 0), at.length - 1], [at.length - 1, o + 3]); const q = o - (k > 1 ? 9 : 8); b[b.length - 2][0] = q; }
  }
  p.mol(at, b); return p.end();
}

export function minerals(n: number): Cloud {
  const p = new Pen(n), at: { p: V; r: number; c: RGB }[] = [], b: [number, number][] = [], m = 4, id = (x: number, y: number, z: number) => x * m * m + y * m + z;
  for (let x = 0; x < m; x++) for (let y = 0; y < m; y++) for (let z = 0; z < m; z++) { const odd = (x + y + z) % 2; at.push({ p: [(x - 1.5) * .42, (y - 1.5) * .42, (z - 1.5) * .42], r: odd ? .075 : .115, c: odd ? GOLD : ICE }); if (x) b.push([id(x - 1, y, z), id(x, y, z)]); if (y) b.push([id(x, y - 1, z), id(x, y, z)]); if (z) b.push([id(x, y, z - 1), id(x, y, z)]); }
  p.mol(at, b); return p.end();
}

/** Astaxanthin-like carotenoid: a long conjugated chain between two rings. */
export function pigments(n: number): Cloud {
  const p = new Pen(n), at: { p: V; r: number; c: RGB }[] = [], b: [number, number, number?][] = [];
  for (let i = 0; i < 18; i++) { at.push({ p: [(i - 8.5) * .085, i % 2 ? .05 : -.05, Math.sin(i * .35) * .06], r: .05, c: [1, .36 + .02 * i, .24] }); if (i) b.push([i - 1, i, i % 2 ? 2 : 1]); if (i % 4 === 2) { at.push({ p: [(i - 8.5) * .085, i % 2 ? .19 : -.19, 0], r: .04, c: CORAL }); } }
  const main: number[] = []; for (let i = 0, k = 0; i < 18; i++) { main.push(k); k += i % 4 === 2 ? 2 : 1; }
  b.length = 0; for (let i = 0; i < 18; i++) { if (i) b.push([main[i - 1], main[i], i % 2 ? 2 : 1]); if (i % 4 === 2) b.push([main[i], main[i] + 1]); }
  for (const s of [-1, 1]) { const o = at.length; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + (s > 0 ? Math.PI : 0); at.push({ p: [s * 1.0 + Math.cos(a) * .17, Math.sin(a) * .17, Math.sin(a) * .1 * s], r: .055, c: i === 2 || i === 3 ? GOLD : CORAL }); b.push([o + i, o + (i + 1) % 6]); } b.push([s < 0 ? main[0] : main[17], o]); at.push({ p: [s * 1.17, .28, 0], r: .06, c: ICE }); b.push([o + 2, o + 6]); }
  p.mol(at, b); return p.end();
}

/** Globular enzyme with an open active site. */
export function actives(n: number): Cloud {
  const p = new Pen(n), r = p.r, N = Math.floor(n * .86);
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, a = i * 2.39996, q = Math.sqrt(1 - y * y), d: V = [Math.cos(a) * q, y, Math.sin(a) * q];
    let R = .74 + .09 * Math.sin(d[0] * 7 + 1) * Math.sin(d[1] * 6) + .07 * Math.sin(d[2] * 9 + d[0] * 4); const m = d[0] * .62 + d[1] * .35 + d[2] * .7; if (m > .72) R -= (m - .72) * 2.4;
    const hot = m > .74; p.put([d[0] * R, d[1] * R, d[2] * R], hot ? GOLD : r() < .5 ? CY : TEAL, .45 + .55 * Math.max(0, Math.sin(d[0] * 9) * Math.sin(d[1] * 9) * .5 + .5));
  }
  p.ball([.42, .25, .5], .13, n - N, CORAL); return p.end();
}

/* ---------- PEARL-X stages ---------- */

export function opportunity(n: number): Cloud {
  const p = new Pen(n), r = p.r, hubs: V[] = [];
  for (let i = 0; i < 15; i++) { const y = 1 - 2 * (i + .5) / 15, a = i * 2.4, q = Math.sqrt(1 - y * y); hubs.push([Math.cos(a) * q * .92, y * .92, Math.sin(a) * q * .92]); }
  for (let i = 0; i < n * .34; i++) { const y = 1 - 2 * r(), a = r() * 6.283, q = Math.sqrt(1 - y * y); p.put([Math.cos(a) * q * .92, y * .92, Math.sin(a) * q * .92], TEAL, .32); }
  hubs.forEach((h, i) => p.ball(h, i % 4 ? .045 : .085, Math.floor(n * .014), i % 4 ? CY : GOLD));
  const per = Math.floor((n - p.i) / 26);
  for (let k = 0; k < 26; k++) { const a = hubs[k % 15], b = hubs[(k * 4 + 3) % 15]; for (let i = 0; i < per; i++) { const t = r(), l = 1 + .28 * Math.sin(t * 3.1416), q: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], m = .92 * l / Math.max(.25, Math.hypot(...q)); p.put([q[0] * m, q[1] * m, q[2] * m], CY, .4 + .6 * t); } }
  return p.end();
}

export function processModel(n: number): Cloud {
  const p = new Pen(n), r = p.r, V3: [number, number, number, number][] = [[-.92, -.05, .27, 1.05], [0, .1, .33, 1.3], [.92, -.1, .25, .9]];
  V3.forEach(([x, y, rad, h], k) => { const m = Math.floor(n * .25); for (let i = 0; i < m; i++) { const a = r() * 6.283, t = r(); if (r() < .24) { const q = Math.sqrt(r()) * rad; p.put([x + Math.cos(a) * q, y + (r() < .5 ? -h / 2 : h / 2), Math.sin(a) * q], CY); } else if (r() < .55) p.put([x + Math.cos(a) * rad, y + (Math.round(t * 9) / 9 - .5) * h, Math.sin(a) * rad], CY, .75); else { const q = Math.sqrt(r()) * rad * .85; p.put([x + Math.cos(a) * q, y + (t * (.4 + k * .16) - .5) * h, Math.sin(a) * q], k === 2 ? GOLD : TEAL, .7); } } });
  const pipe = (a: V, b: V, c: V, d: V) => p.tube((t) => { const u = 1 - t; return [0, 1, 2].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]) as V; }, .032, Math.floor(n * .11), () => ICE);
  pipe([-.65, .3, 0], [-.4, .75, 0], [-.55, .5, 0], [-.33, .55, 0]); pipe([.33, -.3, 0], [.55, -.35, 0], [.45, .5, 0], [.67, .2, 0]); return p.end();
}

const hill = (x: number, z: number) => .95 * Math.exp(-((x - .18) ** 2 * 3.2 + (z + .1) ** 2 * 4.4)) + .32 * Math.exp(-((x + .72) ** 2 * 6 + (z - .5) ** 2 * 6)) - .42;
export function designSpace(n: number): Cloud {
  const p = new Pen(n), r = p.r, g = 27;
  for (let i = 0; i < n; i++) { let x = r() * 2.2 - 1.1, z = r() * 2.2 - 1.1; if (r() < .5) x = Math.round(x * g / 2.2) * 2.2 / g; else z = Math.round(z * g / 2.2) * 2.2 / g; const y = hill(x, z), t = Math.max(0, y + .42); const win = y > .27; p.put([x, y, z], win ? GOLD : [TEAL[0] + (CY[0] - TEAL[0]) * t, TEAL[1] + .22 * t, TEAL[2] + .1 * t], win ? 1 : .35 + .6 * t); }
  return p.end();
}

export function validation(n: number): Cloud {
  const p = new Pen(n), r = p.r;
  for (let i = 0; i < n * .5; i++) { const x = r() * 2.2 - 1.1, z = Math.round((r() * 2.2 - 1.1) * 7) / 7; p.put([x, hill(x, z), z], TEAL, .45); }
  const k = 16, per = Math.floor(n * .5 / k);
  for (let i = 0; i < k; i++) { const x = (r() * 1.7 - .85), z = (r() * 1.7 - .85), y = hill(x, z) + (r() - .5) * .12; p.ball([x, y, z], .058, Math.floor(per * .62), GOLD); p.stick([x, y - .19, z], [x, y + .19, z], .006, Math.floor(per * .3), ICE); }
  return p.end();
}

export function packageShape(n: number): Cloud {
  const p = new Pen(n), r = p.r;
  const box = (s: number, m: number, c: RGB, a: number) => { for (let i = 0; i < m; i++) { const q: V = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], e = Math.floor(r() * 3); if (r() < .62) { q[e] = Math.sign(q[e]); q[(e + 1) % 3] = Math.sign(q[(e + 1) % 3]); } else { q[e] = Math.sign(q[e]); q[(e + 1) % 3] = Math.round(q[(e + 1) % 3] * 5) / 5; } const ca = Math.cos(a), sa = Math.sin(a); p.put([(q[0] * ca - q[2] * sa) * s, q[1] * s, (q[0] * sa + q[2] * ca) * s], c, .7); } };
  box(.72, Math.floor(n * .48), CY, 0); box(.45, Math.floor(n * .27), TEAL, .5); p.ball([0, 0, 0], .24, n - p.i, GOLD); return p.end();
}
