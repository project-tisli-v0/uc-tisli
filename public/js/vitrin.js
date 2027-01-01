// Vitrin ürünlerinin çizimleri. Hepsi 3D TIŞLI tasarımıdır. Ölçüler mm.
import { arac } from './fabrika.js';
const { outline, map, solid, rbox, smin, circle, area } = arac;
const { sin, cos, PI, abs, hypot, max, min, sqrt, tan } = Math;
const tasi = (t, f) => { const o = new Array(t.length); for (let i = 0; i < t.length; i += 3) { const p = f(t[i], t[i + 1], t[i + 2]); o[i] = p[0]; o[i + 1] = p[1]; o[i + 2] = p[2]; } return o; };
const ngen = (n, a, don = 0) => { const R = a / cos(PI / n), o = []; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n * 2 * PI + don; o.push([R * cos(q), R * sin(q)]); } return o; };
const tersi = (r) => [...r].reverse();
const box2 = (x, y, r) => max(abs(x), abs(y)) - r;
const yildiz = (x, y, r) => min(box2(x, y, r), box2((x + y) * Math.SQRT1_2, (x - y) * Math.SQRT1_2, r));
// Kalp: tabanı (0,0), yüksekliği yaklaşık 1,1
const kalp = (x, y, s) => { x = abs(x) / s; y /= s; if (y + x > 1) return (hypot(x - 0.25, y - 0.75) - sqrt(2) / 4) * s; const m = 0.5 * max(x + y, 0); return sqrt(min(x * x + (y - 1) ** 2, (x - m) ** 2 + (y - m) ** 2)) * Math.sign(x - y) * s; };
const kemer = (x, y, w, y0, y1) => { const k = w * 1.5, d = y < y1 ? abs(x) - w : hypot(abs(x) + k - w, y - y1) - k; return max(d, y0 - y); };
// Dönel yüzey: dış ve (varsa) iç yarıçap fonksiyonu
function dongu(dis, zs, n, ic, taban = 3) {
  const t = [], p = (a, r, z) => [r * sin(a), -r * cos(a), z], A = (i) => i / n * 2 * PI, q = (a, b, c) => t.push(...a, ...b, ...c);
  const wall = (f, Z, s) => { for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = p(A(i), f(A(i), Z[j]), Z[j]), b = p(A(k), f(A(k), Z[j]), Z[j]), c = p(A(k), f(A(k), Z[j + 1]), Z[j + 1]), d = p(A(i), f(A(i), Z[j + 1]), Z[j + 1]); if (s) { q(a, b, c); q(a, c, d); } else { q(a, c, b); q(a, d, c); } } };
  const H = zs[zs.length - 1]; wall(dis, zs, true);
  const cap = (f, z, up) => { for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = p(A(i), f(A(i), z), z), b = p(A(k), f(A(k), z), z); up ? q([0, 0, z], a, b) : q([0, 0, z], b, a); } };
  cap(dis, zs[0], false);
  if (!ic) { cap(dis, H, true); return t; }
  const Z = [taban, ...zs.filter((z) => z > taban + 0.01)]; wall(ic, Z, false); cap(ic, taban, true);
  for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = p(A(i), dis(A(i), H), H), b = p(A(k), dis(A(k), H), H), c = p(A(k), ic(A(k), H), H), d = p(A(i), ic(A(i), H), H); q(a, b, c); q(a, c, d); }
  return t;
}
const sira = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mum = (z) => ({ ad: 'mum', renk: 2, isik: true, t: [...dongu((a, q) => 17 - max(0, q - z - 33) ** 2 * 0.3, sira(z, z + 36, 12), 40), ...dongu((a, q) => max(0.05, 4.2 * sin(min(1, (q - z - 35) / 14) * PI * 0.93 + 0.14)), sira(z + 35, z + 49, 12), 20)] });
// Delikli düz yüzleri halka halinde dizer
function yuzler(n, a, h, z0, ac, { kalin = 2.6, adim = 0.35 } = {}) {
  const w = 2 * a * tan(PI / n) + 0.6, out = [], t = solid(outline(map([-w / 2 - 1, -1, w / 2 + 1, h + 1], adim, (x, y) => max(rbox(x, y, 0, h / 2, w, h, 0.05), -ac(x, y))), 0, 0.03), 0, kalin);
  for (let i = 0; i < n; i++) { const q = i / n * 2 * PI - PI / 2, c = cos(q), s = sin(q); out.push(...tasi(t, (u, v, r) => [(a - kalin + r) * c - u * s, (a - kalin + r) * s + u * c, v + z0])); }
  return out;
}

function ramazanFeneri() {
  const a = 43, h = 96, W = a * tan(PI / 8), s = (W * 2 - 7) / 2, r = s / 2 / Math.SQRT2, g = 0.95;
  const pen = (x, y) => { const k = kemer(x, y, W - 3.1, 7, 62), u = x - s / 2 - Math.round((x - s / 2) / s) * s, v = y - 7 - s / 2 - Math.round((y - 7 - s / 2) / s) * s, d = yildiz(u, v, r); return max(k, -(abs(d) - g)); };
  const t = [...solid([ngen(8, 49, -PI / 2)], 0, 4), ...solid([ngen(8, 46, -PI / 2)], 3.6, 8), ...yuzler(8, a, h, 7, pen), ...solid([ngen(8, 47, -PI / 2), tersi(ngen(8, 37, -PI / 2))], 101, 107), ...solid([ngen(8, 45, -PI / 2), tersi(ngen(8, 37, -PI / 2))], 106.5, 110)];
  const P = (z) => { const u = (z - 111) / 62; return u < 0.32 ? 42 + 5.5 * sin(u / 0.32 * PI) * 0.9 : 42 * (1 - ((u - 0.32) / 0.68) ** 1.25) ** 1.02 + 2.2 * (u > 0.97 ? 1 : (u - 0.32) / 0.68); };
  const kubbe = dongu((q, z) => P(z) * (1 + 0.035 * abs(cos(q * 8)) ** 0.7), [...sira(111, 150, 26), ...sira(150, 173, 24).slice(1)], 192);
  const ay = outline(map([-15, -16, 15, 15], 0.25, (x, y) => smin(max(hypot(x, y) - 10, -(hypot(x, y - 3.8) - 8.3)), max(abs(x) - 1.6, abs(y + 10.5) - 3), 1)), 0, 0.02);
  const alem = tasi(solid(ay, -1.6, 1.6), (x, y, z) => [x, -z, y + 182]);
  return { parts: [{ ad: 'govde', renk: 0, t }, { ad: 'kapak', renk: 1, t: [...solid([ngen(8, 47.5, -PI / 2)], 110.1, 113), ...kubbe, ...alem] }, mum(8)], lamba: [0, 0, 52, 2.6], boya: ['#f0ece2', '#c0923a', '#ffffff'], bak: [-0.3, 0.13], ek: 'mum' };
}
function hilalCami() {
  const ic = (x) => 24 - sqrt(max(0, 82 * 82 - x * x));
  const f = (x, y) => {
    let ay = max(hypot(x, y) - 95, -(hypot(x, y - 24) - 82));
    for (let i = -5; i <= 5; i++) { const q = -PI / 2 + i * 0.215, b = 24 * sin(q), r0 = b + sqrt(b * b - 576 + 6724), th = 95 - r0, rm = r0 + th * 0.43; ay = max(ay, -yildiz(x - rm * cos(q), y - rm * sin(q), th * 0.165)); }
    const kub = (cx, cy, r) => max(smin(hypot(x - cx, y - cy) - r, max(abs(x - cx) - max(0.2, (cy + r * 1.42 - y) * 0.42), abs(y - cy - r) - r * 0.45), r * 0.35), cy - y);
    let c = min(max(abs(x) - 39, abs(y + 42) - 18), kub(0, -24, 25), kub(-28, -24.5, 11), kub(28, -24.5, 11), max(abs(x) - 0.9, abs(y - 16) - 6));
    c = min(c, max(hypot(x, y - 25) - 4.6, -(hypot(x + 0, y - 26.9) - 3.7)));
    const m = abs(x) - 47, mi = min(max(abs(m) - 3, abs(y + 8) - 50), max(abs(m) - 5, abs(y - 18) - 1.8), max(abs(m) - 4.4, abs(y - 42) - 1.5), max(abs(m) - max(0, (62 - y) * 0.17), 42 - y, y - 62));
    c = min(c, mi);
    for (const [wx, wy, ww, wh] of [[0, -56, 6, 16], [-20, -52, 3.4, 11], [20, -52, 3.4, 11], [-32, -46, 2.6, 8], [32, -46, 2.6, 8], [-9, -19, 2.2, 7], [9, -19, 2.2, 7], [0, -18, 2.4, 9]]) c = max(c, -kemer(x - wx, y - wy, ww, 0, wh));
    return min(ay, c);
  };
  const t = tasi(solid(outline(map([-97, -97, 97, 97], 0.45, f), 0, 0.04), -4.5, 4.5), (x, y, z) => [x, -z, y + 97]);
  const ayak = outline(map([-68, -26, 68, 26], 0.5, (x, y) => max(rbox(x, y, 0, 0, 128, 44, 21.9), -rbox(x, y, 0, 0, 97, 9.3, 0.2))), 0, 0.03);
  const alt = solid([outline(map([-68, -26, 68, 26], 0.5, (x, y) => rbox(x, y, 0, 0, 128, 44, 21.9)))[0]], 0, 2.2);
  return { parts: [{ ad: 'hilal', renk: 0, t }, { ad: 'ayak', renk: 1, t: [...alt, ...solid(ayak, 2, 15)] }], boya: ['#c0923a', '#17181b'], bak: [-0.42, 0.1] };
}
function kalpliFener() {
  const a = 44, h = 112, w = 2 * a * tan(PI / 6);
  const ac = (x, y) => { let d = 1e9; for (let j = 0; j < 9; j++) { const cy = 11 + j * 11.2, S = 11.2 - j * 0.72, k = j % 2 ? 4 : 3, sp = (w - 7) / (k === 4 ? 3.35 : 3); for (let i = 0; i < k; i++) { const cx = (i - (k - 1) / 2) * sp; if (abs(cx) + S * 0.6 > w / 2 - 2.6) continue; d = min(d, kalp(x - cx, y - cy, S)); } } return d; };
  const t = [...solid([ngen(6, 50, -PI / 2)], 0, 3.6), ...yuzler(6, a, h, 3, ac), ...solid([ngen(6, 46, -PI / 2), tersi(ngen(6, 39.5, -PI / 2))], 112, 118)];
  return { parts: [{ ad: 'govde', renk: 0, t }, mum(3.6)], lamba: [0, 0, 48, 2.8], boya: ['#c8202b', '#c8202b', '#ffffff'], bak: [-0.24, 0.26], ek: 'mum' };
}
function kalpKutu() {
  const S = 92, f = (x, y) => smin(kalp(x, y + S * 0.55, S) - 9, 1e3, 1), m = map([-75, -70, 75, 70], 0.6, f), ring = (i) => outline(m, i, 0.03).filter((r) => area(r) > 0)[0];
  const t = [...solid([ring(0)], 0, 2.6), ...solid([ring(0), tersi(ring(-2.4))], 2.4, 40)];
  const ust = [...solid([ring(0.6)], 0, 3.4), ...solid([ring(-2.8), tersi(ring(-4.8))], -5, 0.2)];
  // Desen oyuktur: kapak ters çevrilip düz yüzü tablaya gelecek şekilde desteksiz basılır
  const serit = [[0.6, -7], [-9.4, -16], [-18.4, -25], [-27.4, -34], [-36.4, null]];
  for (const [o, i] of serit) { const d = ring(o), c = i === null ? null : ring(i); if (d) ust.push(...solid(c ? [d, tersi(c)] : [d], 3.2, 4.6)); }
  const e = 0.2, kapak = tasi(ust, (x, y, z) => [x * cos(0.16) - y * sin(0.16) + 5, (x * sin(0.16) + y * cos(0.16)) * cos(e) - z * sin(e) - 2, (x * sin(0.16) + y * cos(0.16)) * sin(e) + z * cos(e) + 59]);
  return { parts: [{ ad: 'kutu', renk: 0, t }, { ad: 'kapak', renk: 1, t: kapak }], boya: ['#f1f1ee', '#c8202b'], bak: [-0.35, 0.52], duz: ust };
}
function koseliKalp() {
  const g = (1 + sqrt(5)) / 2; let V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((v) => v.map((c) => c / hypot(...v)));
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < 2; k++) { const M = new Map(), mid = (a, b) => { const q = a < b ? `${a},${b}` : `${b},${a}`; if (!M.has(q)) { const v = V[a].map((c, i) => c + V[b][i]), L = hypot(...v); M.set(q, V.length); V.push(v.map((c) => c / L)); } return M.get(q); }; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
  const e = 0.33, P = V.map(([x0, y0, z0], i) => { const d = [x0 + 0.06 * sin(i * 7.1), y0 * 1, z0 + 0.05 * cos(i * 5.3)], L = hypot(...d), [x, y, z] = d.map((c) => c / L); let lo = 0, hi = 2; for (let k = 0; k < 40; k++) { const r = (lo + hi) / 2, X = x * r, Y = y * r, Z = z * r, A = X * X + 2.25 * Y * Y + Z * Z - 1; A ** 3 - X * X * Z ** 3 - 0.1125 * Y * Y * Z ** 3 < 0 ? lo = r : hi = r; } return [x * lo * 54, y * lo * 62, z * lo * 54]; });
  void e; const t = F.flatMap(([a, b, c]) => [...P[a], ...P[b], ...P[c]]);
  let s = 0; for (let i = 0; i < t.length; i += 9) s += t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6]);
  const d = s < 0 ? tasi(t, (x, y, z) => [x, -y, z]) : t;
  return { parts: [{ ad: 'kalp', renk: 0, sert: true, t: tasi(d, (x, y, z) => [x, y, z + 62]) }, { ad: 'ayak', renk: 1, sert: true, t: [...solid([ngen(8, 30)], 0, 7), ...solid([ngen(8, 20)], 6.8, 22)] }], boya: ['#c8202b', '#17181b'], bak: [-0.5, 0.16] };
}
function dalgaVazo() {
  const H = 205, R = (z) => 33 + 13 * sin(PI * (z / H) ** 0.72) + 7 * (z / H) ** 5, k = 11;
  const r = (q, z) => { const u = z / H, w = min(1, z / 14), c = cos(k * (q + 1.15 * sin(u * 2.6) * 0.9)); return R(z) + w * (2.2 + 2.6 * sin(u * PI) ** 1) * (c * 0.75 + 0.25 * cos(2 * k * (q + 1.035 * sin(u * 2.6)))); };
  return { parts: [{ ad: 'vazo', renk: 0, t: dongu(r, sira(0, H, 96), 330, (q, z) => r(q, z) - 2, 3) }], boya: ['#f0ece2'], bak: [-0.3, 0.24] };
}
const CIZ = { 'ramazan-feneri': ramazanFeneri, 'hilal-cami': hilalCami, 'kalpli-fener': kalpliFener, 'kalp-kutu': kalpKutu, 'koseli-kalp': koseliKalp, 'dalga-vazo': dalgaVazo };
const hazir = {};
export function ciz(id) {
  if (hazir[id]) return hazir[id];
  const m = CIZ[id](); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], g = 0;
  for (const p of m.parts) { let v = 0, al = 0; const t = p.t = Float32Array.from(p.t); for (let i = 0; i < t.length; i += 9) { const a = [t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2]], b = [t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2]], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; al += hypot(...c) / 2; v += (t[i] * c[0] + t[i + 1] * c[1] + t[i + 2] * c[2]) / 6; } p.hacim = v; if (p.isik) continue; g += min(v, al * 1.25 + v * 0.13); for (let i = 0; i < t.length; i++) { const k = i % 3; if (t[i] < lo[k]) lo[k] = t[i]; if (t[i] > hi[k]) hi[k] = t[i]; } }
  m.olcu = hi.map((v, i) => v - lo[i]); m.orta = hi.map((v, i) => (v + lo[i]) / 2); m.gram = g / 1000 * 1.24;
  return hazir[id] = m;
}
export const VITRIN_ID = Object.keys(CIZ);
