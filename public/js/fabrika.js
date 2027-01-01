// Model fabrikası: yazıdan baskıya hazır parça üretir. Ölçüler mm. Tarayıcıda da sunucuda da çalışır.
import FONTS from './harf.js';

// ---------- 2B: uzaklık alanı ve çevre çizgisi ----------
function layout(text, font, height, gap = 0) {
  const f = FONTS[font], k = height / f.cap, segs = [];
  let x = 0;
  for (const ch of text) {
    const gl = f.g[ch];
    if (!gl) continue;
    for (const c of gl[1]) for (let i = 0, n = c.length; i < n; i += 2) { const j = (i + 2) % n; segs.push([x + c[i] * k, c[i + 1] * k, x + c[j] * k, c[j + 1] * k]); }
    x += gl[0] * k + gap;
  }
  let a = [1e9, 1e9, -1e9, -1e9];
  for (const s of segs) a = [Math.min(a[0], s[0]), Math.min(a[1], s[1]), Math.max(a[2], s[0]), Math.max(a[3], s[1])];
  return { segs, box: a };
}
const shift = (l, dx, dy) => ({ segs: l.segs.map(([a, b, c, d]) => [a + dx, b + dy, c + dx, d + dy]), box: [l.box[0] + dx, l.box[1] + dy, l.box[2] + dx, l.box[3] + dy] });
const center = (l, x = 0, y = 0) => shift(l, x - (l.box[0] + l.box[2]) / 2, y - (l.box[1] + l.box[3]) / 2);
// Yazıyı verilen kutuya sığdırır
function fit(text, font, w, hMax, hMin = 4) {
  let l = layout(text, font, hMax), W = l.box[2] - l.box[0], h = hMax;
  if (W > w) { h = Math.max(hMin, hMax * w / W); l = layout(text, font, h); }
  return { ...center(l), h };
}
// Kesin uzaklık alanı; içi eksi
function field(l, box, step) {
  const nx = Math.ceil((box[2] - box[0]) / step) + 1, ny = Math.ceil((box[3] - box[1]) / step) + 1, d = new Float32Array(nx * ny), S = l.segs, n = S.length;
  for (let j = 0; j < ny; j++) {
    const y = box[1] + j * step, cross = [];
    for (const [ax, ay, bx, by] of S) if ((ay <= y) !== (by <= y)) cross.push([ax + (y - ay) / (by - ay) * (bx - ax), by > ay ? 1 : -1]);
    cross.sort((p, q) => p[0] - q[0]);
    let w = 0, c = 0, near = 0;
    for (let i = 0; i < nx; i++) {
      const x = box[0] + i * step;
      while (c < cross.length && cross[c][0] <= x) w += cross[c++][1];
      let m = 1e18;
      for (let s = -1; s < n; s++) { const q = S[s < 0 ? near : s]; if (!q) break; const vx = q[2] - q[0], vy = q[3] - q[1], ux = x - q[0], uy = y - q[1], L = vx * vx + vy * vy; let t = L ? (ux * vx + uy * vy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = ux - t * vx, ey = uy - t * vy, e = ex * ex + ey * ey; if (e < m) { m = e; if (s >= 0) near = s; } }
      d[j * nx + i] = Math.sqrt(m) * (w ? -1 : 1);
    }
  }
  return { d, nx, ny, step, x0: box[0], y0: box[1], at(x, y) { const u = Math.min(nx - 1.001, Math.max(0, (x - box[0]) / step)), v = Math.min(ny - 1.001, Math.max(0, (y - box[1]) / step)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * nx + i; return (d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + nx] * (1 - a) + d[o + nx + 1] * a) * b; } };
}
const map = (box, step, fn) => { const nx = Math.ceil((box[2] - box[0]) / step) + 1, ny = Math.ceil((box[3] - box[1]) / step) + 1, d = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[j * nx + i] = fn(box[0] + i * step, box[1] + j * step); return { d, nx, ny, step, x0: box[0], y0: box[1] }; };
// Eş değer çizgisi (marching squares): dış çevreler saat yönünün tersine, delikler saat yönünde
function outline(f, iso = 0, tol = 0.025) {
  const { d, nx, ny, step, x0, y0 } = f, next = new Map(), pt = new Map();
  const key = (i, j, v) => (j * nx + i) * 2 + v;
  const val = (i, j) => { const v = d[j * nx + i] - iso; return v === 0 ? 1e-6 : v; };
  const edge = (i, j, v) => { const k = key(i, j, v); if (!pt.has(k)) { const a = val(i, j), b = v ? val(i, j + 1) : val(i + 1, j), t = Math.min(0.98, Math.max(0.02, a / (a - b))); pt.set(k, [x0 + (i + (v ? 0 : t)) * step, y0 + (j + (v ? t : 0)) * step]); } return k; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = val(i, j) < 0, b = val(i + 1, j) < 0, c = val(i + 1, j + 1) < 0, e = val(i, j + 1) < 0, m = a | b << 1 | c << 2 | e << 3;
    if (!m || m === 15) continue;
    const B = () => edge(i, j, 0), R = () => edge(i + 1, j, 1), T = () => edge(i, j + 1, 0), L = () => edge(i, j, 1), go = (p, q) => next.set(p, q);
    // İç taraf solda kalacak yönde
    if (m === 1) go(B(), L()); else if (m === 2) go(R(), B()); else if (m === 3) go(R(), L()); else if (m === 4) go(T(), R()); else if (m === 6) go(T(), B()); else if (m === 7) go(T(), L()); else if (m === 8) go(L(), T()); else if (m === 9) go(B(), T()); else if (m === 11) go(R(), T()); else if (m === 12) go(L(), R()); else if (m === 13) go(B(), R()); else if (m === 14) go(L(), B());
    else if (m === 5) { go(B(), L()); go(T(), R()); } else if (m === 10) { go(R(), B()); go(L(), T()); }
  }
  const rings = [];
  while (next.size) { const s = next.keys().next().value, r = []; let k = s; do { r.push(pt.get(k)); const n = next.get(k); next.delete(k); k = n; } while (k !== undefined && k !== s); if (k === s && r.length > 2) { const q = simplify(r, tol); if (q.length > 2 && Math.abs(area(q)) > 0.05) rings.push(q); } }
  if (globalThis.KONTROL) { let c = 0, t = 0; for (let i = 0; i < d.length; i++) if (d[i] < iso) c++; for (const r of rings) t += area(r); c *= step * step; globalThis.KONTROL(c, t, rings.length, nx, ny); }
  return rings;
}
const area = (r) => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
function simplify(r, tol) {
  let far = 0, m = -1;
  r.forEach((p, i) => { const e = (p[0] - r[0][0]) ** 2 + (p[1] - r[0][1]) ** 2; if (e > m) { m = e; far = i; } });
  const run = (pts) => { const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]]; while (st.length) { const [a, b] = st.pop(), [ax, ay] = pts[a], vx = pts[b][0] - ax, vy = pts[b][1] - ay, L = Math.hypot(vx, vy) || 1e-9; let w = tol, at = -1; for (let i = a + 1; i < b; i++) { const e = Math.abs((pts[i][0] - ax) * vy - (pts[i][1] - ay) * vx) / L; if (e > w) { w = e; at = i; } } if (at > 0) { keep[at] = 1; st.push([a, at], [at, b]); } } return pts.filter((_, i) => keep[i]); };
  return [...run(r.slice(0, far + 1)).slice(0, -1), ...run([...r.slice(far), r[0]]).slice(0, -1)];
}
const circle = (x, y, r, n = 48, cw = false) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI * (cw ? -1 : 1); o.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return o; };
const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

// ---------- Üçgenleme (kulak kesme, delikler köprüyle bağlanır) ----------
function triangulate(outer, holes) {
  const P = [...outer, ...holes.flat()];
  let ring = outer.map((_, i) => i), base = outer.length;
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const hs = holes.map((h) => { const ids = h.map((_, i) => base + i); base += h.length; let m = 0; ids.forEach((k, i) => { if (P[k][0] > P[ids[m]][0]) m = i; }); return [...ids.slice(m), ...ids.slice(0, m)]; }).sort((a, b) => P[b[0]][0] - P[a[0]][0]);
  // Her deliği, arada hiçbir kenar kalmayan en yakın köşeye bağla
  const wait = [...hs], hits = (p, q, a, b) => { if (a === p || b === p || a === q || b === q) return false; const d1 = cr(p, q, a), d2 = cr(p, q, b), d3 = cr(a, b, p), d4 = cr(a, b, q); return d1 * d2 <= 0 && d3 * d4 <= 0 && !(d1 === 0 && d2 === 0); };
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  for (let guard = wait.length * 2; wait.length && guard--;) {
    const h = wait.shift(), M = P[h[0]], n = ring.length, near = ring.map((k, i) => [(P[k][0] - M[0]) ** 2 + (P[k][1] - M[1]) ** 2, i]).sort((x, y) => x[0] - y[0]);
    let at = -1;
    for (const [, i] of near) {
      const q = P[ring[i]], a = P[ring[(i + n - 1) % n]], c = P[ring[(i + 1) % n]], l1 = cr(a, q, M) > 0, l2 = cr(q, c, M) > 0;
      if (cr(a, q, c) >= 0 ? !(l1 && l2) : !(l1 || l2)) continue;
      let clear = true;
      for (let k = 0; clear && k < n; k++) { const u = P[ring[k]], v = P[ring[(k + 1) % n]]; if (!same(u, q) && !same(v, q) && hits(M, q, u, v)) clear = false; }
      for (const o of [h, ...wait]) for (let k = 0; clear && k < o.length; k++) if (hits(M, q, P[o[k]], P[o[(k + 1) % o.length]])) clear = false;
      if (clear) { at = i; break; }
    }
    if (at < 0) { wait.push(h); continue; }
    ring = [...ring.slice(0, at + 1), ...h, h[0], ...ring.slice(at)];
  }
  const out = [], n = ring.length, N = new Int32Array(n), V = new Int32Array(n);
  for (let i = 0; i < n; i++) { N[i] = (i + 1) % n; V[i] = (i + n - 1) % n; }
  let left = n, i = 0, miss = 0, loose = 0;
  while (left > 2) {
    const a = P[ring[V[i]]], b = P[ring[i]], c = P[ring[N[i]]], s = cr(a, b, c);
    let ear = s > (loose ? -1e-9 : 1e-12);
    if (ear && loose < 2) for (let k = N[N[i]]; k !== V[i]; k = N[k]) { const q = P[ring[k]]; if (q === a || q === b || q === c) continue; if ((q[0] === a[0] && q[1] === a[1]) || (q[0] === c[0] && q[1] === c[1]) || (q[0] === b[0] && q[1] === b[1])) continue; if (cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0) { ear = false; break; } }
    if (ear) { out.push(ring[V[i]], ring[i], ring[N[i]]); N[V[i]] = N[i]; V[N[i]] = V[i]; left--; miss = 0; i = N[N[i]]; } else { i = N[i]; if (++miss > left) { miss = 0; if (++loose > 2) break; } }
  }
  return { P, tri: out };
}
// Çevreleri dış + delik olarak eşleyip katıya çevirir
function solid(rings, z0, z1, { holes: keep = true } = {}) {
  const outs = rings.filter((r) => area(r) > 0), ins = keep ? rings.filter((r) => area(r) < 0) : [], t = [];
  for (const o of outs) {
    const mine = ins.filter((h) => inside(h[0], o) && !outs.some((q) => q !== o && area(q) < area(o) && inside(h[0], q)));
    const { P, tri } = triangulate(o, mine);
    for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [P[tri[i]], P[tri[i + 1]], P[tri[i + 2]]]; t.push(a[0], a[1], z1, b[0], b[1], z1, c[0], c[1], z1, a[0], a[1], z0, c[0], c[1], z0, b[0], b[1], z0); }
    for (const r of [o, ...mine]) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; t.push(p[0], p[1], z0, q[0], q[1], z0, q[0], q[1], z1, p[0], p[1], z0, q[0], q[1], z1, p[0], p[1], z1); }
  }
  return t;
}
const flip = (t) => { const o = []; for (let i = 0; i < t.length; i += 9) o.push(t[i], t[i + 1], t[i + 2], t[i + 6], t[i + 7], t[i + 8], t[i + 3], t[i + 4], t[i + 5]); return o; };

// ---------- Şekiller ----------
const rbox = (x, y, cx, cy, w, h, r) => { const qx = Math.abs(x - cx) - w / 2 + r, qy = Math.abs(y - cy) - h / 2 + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
// Temassız işareti: iç içe üç yay
const waves = (x, y, cx, cy, s) => { const u = x - cx, v = y - cy, r = Math.hypot(u, v), a = Math.atan2(v, u); let m = 1e9; for (const q of [0.35, 0.68, 1]) { const A = 0.82; const d = Math.abs(a) < A ? Math.abs(r - q * s) : Math.min(Math.hypot(u - q * s * Math.cos(A), v - q * s * Math.sin(A)), Math.hypot(u - q * s * Math.cos(A), v + q * s * Math.sin(A))); m = Math.min(m, d); } return m - s * 0.095; };
// Yazı biçimi: [yazı tipi, kalınlaştırma oranı]. Kalınlaştırma ince çizgileri basılabilir yapar
const FAT = { yuvarlak: 0.022, guclu: -0.004, neseli: 0.01, zarif: 0.024 };
const B = (b, p) => [b[0] - p, b[1] - p, b[2] + p, b[3] + p];
const fat = (o, l) => Math.max(FAT[o.stil] * l.h, o.stil === 'zarif' ? 0.28 : -1);
const letters = (o, l, z0, z1) => solid(outline(field(l, B(l.box, 2), Math.min(0.25, l.h / 40)), fat(o, l)), z0, z1);

function anahtarlik(o) {
  const l = center(layout(o.yazi, o.stil, o.boy || 14)); l.h = o.boy || 14;
  const W = l.box[2] - l.box[0];
  const pad = 2.8, f = field(l, B(l.box, 14), 0.5), rx = l.box[0] - pad - 2.2, mid = 0;
  const g = { ...f, d: new Float32Array(f.d.length) };
  for (let j = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++) { const x = f.x0 + i * f.step, y = f.y0 + j * f.step, bar = rbox(x, y, (rx + l.box[2]) / 2, mid, l.box[2] - rx, 5, 2.5); g.d[j * f.nx + i] = smin(smin(f.d[j * f.nx + i] - pad, bar, 3), Math.hypot(x - rx, y - mid) - 5, 4); }
  const base = outline(g).filter((r) => area(r) > 0);
  return { parts: [{ ad: 'govde', renk: 0, t: solid([...base, circle(rx, mid, 2.3, 40, true)], 0, 2.8) }, { ad: 'yazi', renk: 1, t: letters(o, l, 2.6, 4) }], uzun: W > 110 };
}
function nfc(o) {
  let l = fit(o.yazi, o.stil, 56, 12.5), w = Math.max(44, l.box[2] - l.box[0] + 11);
  const h = 34, rx = -w / 2 - 2.4; l = { ...center(l, 0, -3.6), h: l.h };
  const box = [rx - 7, -h / 2 - 2, w / 2 + 2, h / 2 + 2], out = outline(map(box, 0.5, (x, y) => smin(rbox(x, y, 0, 0, w, h, 8), Math.hypot(x - rx, y) - 5.2, 5)));
  const ic = outline(map([w / 2 - 17, h / 2 - 14, w / 2 - 3, h / 2 - 2], 0.15, (x, y) => waves(x, y, w / 2 - 13.5, h / 2 - 7.4, 6.2)));
  // 25 mm NFC etiketi gövdenin içinde, arka yüzden 0,8 mm içeride kalır
  return { parts: [{ ad: 'govde', renk: 0, t: [...solid([...out, circle(rx, 0, 2.3, 40, true)], 0, 3.6), ...flip(solid([circle(0, 0, 13, 72)], 0.8, 1.4))] }, { ad: 'yazi', renk: 1, t: [...letters(o, l, 3.4, 4.6), ...solid(ic, 3.4, 4.6)] }], dur: 1.4 };
}
function kapi(o) {
  const two = !!o.alt;
  let l = fit(o.yazi, o.stil, 148, two ? 27 : 32); const w = Math.max(110, l.box[2] - l.box[0] + 34), h = two ? 70 : 62;
  l = { ...center(l, 0, two ? 7 : 0), h: l.h };
  const plate = outline(map([-w / 2 - 2, -h / 2 - 2, w / 2 + 2, h / 2 + 2], 0.6, (x, y) => rbox(x, y, 0, 0, w, h, 12)));
  const rim = outline(map([-w / 2 - 2, -h / 2 - 2, w / 2 + 2, h / 2 + 2], 0.4, (x, y) => Math.abs(rbox(x, y, 0, 0, w - 8, h - 8, 8.5)) - 0.9));
  const t = [...letters(o, l, 3.8, 5.6), ...solid(rim, 3.8, 5.6)];
  if (two) { let s = fit(o.alt, 'yuvarlak', w - 34, 8); s = { ...center(s, 0, -h / 2 + 15), h: s.h }; t.push(...letters({ stil: 'yuvarlak' }, s, 3.8, 5.6)); }
  return { parts: [{ ad: 'govde', renk: 0, t: solid(plate, 0, 4) }, { ad: 'yazi', renk: 1, t }] };
}
function kalemlik(o) {
  const R = 40, H = 100, n = 720, l = o.yazi ? fit(o.yazi, o.stil, 112, 19) : null, f = l && field(l, B(l.box, 3), 0.3), up = l ? fat(o, l) : 0;
  const mid = 52, half = 16, zs = [];
  for (let z = 0; z < H - 1e-6;) { zs.push(z); z += l && Math.abs(z - mid) < half ? 0.4 : 1.25; } zs.push(H);
  const step = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); }, rib = 30;
  const rad = (a, z) => {
    const band = l ? step((Math.abs(z - mid) - half + 3) / 4) : 1, edge = step(z / 3) * step((H - z) / 2.2);
    let r = R + 1.9 * band * edge * (Math.abs(Math.cos((a * rib + z * 0.055 * rib / 6) / 2)) ** 0.8 - 0.25) - (1 - edge) * 0.4 - (1 - band) * 0.2;
    if (l && Math.abs(z - mid) < half) { const x = a * R, d = f.at(x, z - mid); if (x > l.box[0] - 3 && x < l.box[2] + 3) r += 1.7 * step(0.5 - (d - up) / 0.6); }
    return r;
  };
  const rows = zs.length, X = new Float32Array(rows * n * 3);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = (i / n - 0.5) * 2 * Math.PI, r = rad(a, zs[j]), k = (j * n + i) * 3; X[k] = r * Math.sin(a); X[k + 1] = -r * Math.cos(a); X[k + 2] = zs[j]; }
  const t = [], p = (k) => t.push(X[k * 3], X[k * 3 + 1], X[k * 3 + 2]), Ri = R - 2.6, fl = 2.4, c = (i, r, z) => { const a = (i / n - 0.5) * 2 * Math.PI; t.push(r * Math.sin(a), -r * Math.cos(a), z); }, top = (rows - 1) * n;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, a = j * n + i, b = j * n + q; p(a); p(b); p(b + n); p(a); p(b + n); p(a + n); }
  for (let i = 0; i < n; i++) { const q = (i + 1) % n;
    t.push(0, 0, 0); p(q); p(i);
    p(top + i); p(top + q); c(q, Ri, H); p(top + i); c(q, Ri, H); c(i, Ri, H);
    c(i, Ri, H); c(q, Ri, H); c(q, Ri, fl); c(i, Ri, H); c(q, Ri, fl); c(i, Ri, fl);
    c(i, Ri, fl); c(q, Ri, fl); t.push(0, 0, fl); }
  return { parts: [{ ad: 'govde', renk: 0, t }] };
}

export const URUNLER = { anahtarlik: { ad: 'İsimli anahtarlık', uret: anahtarlik, en: 14, renk: 2 }, nfc: { ad: 'NFC anahtarlık', uret: nfc, en: 14, renk: 2 }, kapi: { ad: 'Kapı isimliği', uret: kapi, en: 18, renk: 2, alt: 24 }, kalemlik: { ad: 'İsimli kalemlik', uret: kalemlik, en: 14, renk: 1 } };
export const temizle = (s, n) => [...String(s).normalize('NFC').replace(/[’‘]/g, "'")].filter((c) => FONTS.yuvarlak.g[c]).slice(0, n).join('').replace(/\s+/g, ' ');
export function uret(tur, o) {
  const u = URUNLER[tur], yazi = temizle(o.yazi, u.en).trim();
  if (!yazi && tur !== 'kalemlik') return null;
  const m = u.uret({ ...o, yazi, alt: temizle(o.alt || '', u.alt || 0).trim(), stil: FONTS[o.stil] ? o.stil : 'yuvarlak' });
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], vol = 0;
  for (const p of m.parts) { const t = p.t; p.t = Float32Array.from(t); p.hacim = 0; for (let i = 0; i < t.length; i += 9) { p.hacim += (t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6])) / 6; } vol += p.hacim; for (let i = 0; i < t.length; i++) { const k = i % 3; if (t[i] < lo[k]) lo[k] = t[i]; if (t[i] > hi[k]) hi[k] = t[i]; } }
  m.olcu = hi.map((v, i) => v - lo[i]); m.orta = hi.map((v, i) => (v + lo[i]) / 2); m.gram = vol / 1000 * 1.24;
  return m;
}

export const arac = { outline, map, solid, rbox, smin, circle, area };

// ---------- Dosyalar ----------
export function stl(m) {
  const n = m.parts.reduce((s, p) => s + p.t.length / 9, 0), b = new ArrayBuffer(84 + n * 50), v = new DataView(b); v.setUint32(80, n, true); let o = 84;
  for (const { t } of m.parts) for (let i = 0; i < t.length; i += 9) { const ux = t[i + 3] - t[i], uy = t[i + 4] - t[i + 1], uz = t[i + 5] - t[i + 2], wx = t[i + 6] - t[i], wy = t[i + 7] - t[i + 1], wz = t[i + 8] - t[i + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, L = Math.hypot(x, y, z) || 1; [x / L, y / L, z / L].forEach((q, k) => v.setFloat32(o + k * 4, q, true)); for (let k = 0; k < 9; k++) v.setFloat32(o + 12 + k * 4, t[i + k], true); o += 50; }
  return new Uint8Array(b);
}
let CRC;
const crc = (d) => { CRC ??= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; }); let c = ~0; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(files) {
  const e = new TextEncoder(), out = [], dir = []; let at = 0;
  for (const [name, text] of files) { const n = e.encode(name), d = e.encode(text), h = new DataView(new ArrayBuffer(30)), c = crc(d); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(12, 33, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true); const z = new DataView(new ArrayBuffer(46)); z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true); z.setUint16(6, 20, true); z.setUint16(14, 33, true); z.setUint32(16, c, true); z.setUint32(20, d.length, true); z.setUint32(24, d.length, true); z.setUint16(28, n.length, true); z.setUint32(42, at, true); out.push(new Uint8Array(h.buffer), n, d); dir.push(new Uint8Array(z.buffer), n); at += 30 + n.length + d.length; }
  const len = dir.reduce((s, x) => s + x.length, 0), t = new DataView(new ArrayBuffer(22)); t.setUint32(0, 0x06054b50, true); t.setUint16(8, files.length, true); t.setUint16(10, files.length, true); t.setUint32(12, len, true); t.setUint32(16, at, true);
  const all = [...out, ...dir, new Uint8Array(t.buffer)], r = new Uint8Array(at + len + 22); let o = 0; for (const x of all) { r.set(x, o); o += x.length; } return r;
}
// Renkleri ayrı parça olarak taşıyan dosya; parçalar yerli yerinde durur
export function ucmf(m, renkler, ad = 'model') {
  let objs = '', comps = ''; const esc = (s) => s.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
  m.parts.forEach((p, k) => { const ids = new Map(), v = [], tr = []; for (let i = 0; i < p.t.length; i += 9) { const q = [0, 3, 6].map((d) => { const s = `${p.t[i + d].toFixed(3)}|${p.t[i + d + 1].toFixed(3)}|${p.t[i + d + 2].toFixed(3)}`; let id = ids.get(s); if (id === undefined) { id = v.length; ids.set(s, id); const [x, y, z] = s.split('|'); v.push(`<vertex x="${x}" y="${y}" z="${z}"/>`); } return id; }); if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) tr.push(`<triangle v1="${q[0]}" v2="${q[1]}" v3="${q[2]}"/>`); } objs += `<object id="${k + 2}" name="${p.ad}" type="model" pid="1" pindex="${p.renk}"><mesh><vertices>${v.join('')}</vertices><triangles>${tr.join('')}</triangles></mesh></object>`; comps += `<component objectid="${k + 2}"/>`; });
  const xml = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="tr" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">${esc(ad)}</metadata><metadata name="Designer">3D TISLI</metadata><resources><basematerials id="1">${renkler.map((c, i) => `<base name="Renk ${i + 1}" displaycolor="${c}"/>`).join('')}</basematerials>${objs}<object id="20" name="${esc(ad)}" type="model"><components>${comps}</components></object></resources><build><item objectid="20"/></build></model>`;
  return zip([['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'], ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'], ['3D/3dmodel.model', xml]]);
}
