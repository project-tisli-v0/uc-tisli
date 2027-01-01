// Baskı dosyasını tarayıcıda okur. Dosya sunucuya gönderilmez; yalnızca çekilen resim yüklenir.
const bul = (v, i) => v.getUint32(i, true);
async function zip(buf) {
  const v = new DataView(buf), n = buf.byteLength; let e = n - 22;
  while (e >= 0 && e > n - 66000 && bul(v, e) !== 0x06054b50) e--;
  if (e < 0 || bul(v, e) !== 0x06054b50) throw new Error('3MF dosyası açılamadı.');
  const out = new Map(), t = new TextDecoder(); let p = bul(v, e + 16);
  for (let k = v.getUint16(e + 10, true); k--;) {
    if (bul(v, p) !== 0x02014b50) break;
    const yol = t.decode(new Uint8Array(buf, p + 46, v.getUint16(p + 28, true))), m = v.getUint16(p + 10, true), boy = bul(v, p + 20), o = bul(v, p + 42);
    out.set(yol.replace(/^\//, ''), async () => { const s = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), d = new Uint8Array(buf, s, boy); return m === 0 ? d : new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); });
    p += 46 + v.getUint16(p + 28, true) + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
const ozel = (s, k) => s.match(new RegExp(`(?:^|\\s)${k}="([^"]*)"`))?.[1];
const matris = (s) => { const a = (s || '').trim().split(/\s+/).map(Number); return a.length === 12 && a.every(Number.isFinite) ? a : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; };
const carp = (a, b) => { const o = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c] + (r === 3 ? b[9 + c] : 0)); return o; };
async function ucmf(buf) {
  const z = await zip(buf), d = new TextDecoder(), modeller = new Map();
  const model = async (yol) => {
    yol = yol.replace(/^\//, ''); if (modeller.has(yol)) return modeller.get(yol);
    const f = z.get(yol), objs = new Map(); modeller.set(yol, objs); if (!f) return objs;
    const x = d.decode(await f()); objs.birim = { micron: 0.001, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 }[ozel(x.slice(0, 3000), 'unit')] || 1;
    for (let i = x.indexOf('<object '); i >= 0;) {
      const son = x.indexOf('</object>', i), blok = x.slice(i, son < 0 ? undefined : son), bas = blok.slice(0, blok.indexOf('>')), o = { ad: ozel(bas, 'name'), parca: [] };
      if (blok.includes('<mesh')) {
        const V = [], T = [];
        for (const m of blok.matchAll(/<vertex\s([^>]*)>/g)) V.push(+ozel(m[1], 'x'), +ozel(m[1], 'y'), +ozel(m[1], 'z'));
        for (const m of blok.matchAll(/<triangle\s([^>]*)>/g)) T.push(+ozel(m[1], 'v1'), +ozel(m[1], 'v2'), +ozel(m[1], 'v3'));
        o.V = V; o.T = T;
      } else for (const m of blok.matchAll(/<component\s([^>]*)>/g)) o.parca.push({ id: ozel(m[1], 'objectid'), yol: ozel(m[1], 'p:path') || ozel(m[1], 'path'), m: matris(ozel(m[1], 'transform')) });
      objs.set(ozel(bas, 'id'), o); i = son < 0 ? -1 : x.indexOf('<object ', son);
    }
    objs.item = [...x.matchAll(/<item\s([^>]*)>/g)].filter((m) => ozel(m[1], 'printable') !== '0').map((m) => ({ id: ozel(m[1], 'objectid'), yol: ozel(m[1], 'p:path') || ozel(m[1], 'path'), m: matris(ozel(m[1], 'transform')) }));
    return objs;
  };
  const kok = [...z.keys()].find((k) => /^3D\/[^/]+\.model$/i.test(k)); if (!kok && !z.has('Metadata/slice_info.config')) throw new Error('Bu 3MF içinde model yok.');
  const ana = kok ? await model(kok) : new Map(), parts = [];
  const gez = async (id, yol, m, derin) => {
    if (derin > 6) return; const M = await model(yol), o = M.get(id); if (!o) return;
    if (o.T?.length) { const t = new Float32Array(o.T.length * 3), b = M.birim || 1; o.T.forEach((v, i) => { const a = o.V[v * 3], c = o.V[v * 3 + 1], e = o.V[v * 3 + 2]; for (let k = 0; k < 3; k++) t[i * 3 + k] = (a * m[k] + c * m[3 + k] + e * m[6 + k] + m[9 + k]) * b; }); parts.push({ t }); }
    for (const c of o.parca || []) await gez(c.id, c.yol || yol, carp(c.m, m), derin + 1);
  };
  for (const i of ana.item || []) await gez(i.id, i.yol || kok, i.m, 0);
  // Bambu Studio'da dilimlenmiş dosyada gerçek gram ve süre yazar
  let gram = 0, sn = 0; const bilgi = z.get('Metadata/slice_info.config');
  if (bilgi) for (const m of d.decode(await bilgi()).matchAll(/<metadata\s([^>]*)>/g)) { const k = ozel(m[1], 'key'), v = +ozel(m[1], 'value'); if (k === 'prediction') sn += v || 0; if (k === 'weight') gram += v || 0; }
  return { parts, dilim: gram && sn ? { gram: Math.round(gram * 10) / 10, saat: Math.round(sn / 360) / 10 } : null };
}
function stl(buf) {
  const v = new DataView(buf), n = buf.byteLength > 84 ? v.getUint32(80, true) : 0;
  if (n && 84 + n * 50 === buf.byteLength) { const t = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) t[i * 9 + k] = v.getFloat32(84 + i * 50 + 12 + k * 4, true); return { parts: [{ t }] }; }
  const a = [...new TextDecoder().decode(buf).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)].flatMap((m) => [+m[1], +m[2], +m[3]]);
  if (a.length < 9) throw new Error('STL dosyası okunamadı.');
  return { parts: [{ t: new Float32Array(a) }] };
}
export async function ac(file) {
  const ad = file.name.toLowerCase();
  if (!/\.(stl|3mf)$/.test(ad)) throw new Error('STL ya da 3MF dosyası seç.');
  if (file.size > 250e6) throw new Error('Dosya çok büyük (250 MB üstü).');
  const buf = await file.arrayBuffer(), m = ad.endsWith('.stl') ? stl(buf) : await ucmf(buf);
  if (!m.parts.length) throw Object.assign(new Error(m.dilim ? 'Bu dosyada yalnızca baskı bilgisi var. Gram ve süre yazıldı, resim için 3MF proje dosyasını seç.' : 'Dosyada model bulunamadı.'), { dilim: m.dilim });
  return olc(m);
}
// Modeli tablaya oturtur; ölçü, hacim ve yüzeyi hesaplar
export function olc(m) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let hacim = 0, alan = 0, n = 0;
  for (const { t } of m.parts) for (let i = 0; i < t.length; i++) { const k = i % 3; if (t[i] < lo[k]) lo[k] = t[i]; if (t[i] > hi[k]) hi[k] = t[i]; }
  const o = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]];
  for (const { t } of m.parts) { n += t.length / 9; for (let i = 0; i < t.length; i++) t[i] -= o[i % 3]; for (let i = 0; i < t.length; i += 9) { const ax = t[i + 3] - t[i], ay = t[i + 4] - t[i + 1], az = t[i + 5] - t[i + 2], bx = t[i + 6] - t[i], by = t[i + 7] - t[i + 1], bz = t[i + 8] - t[i + 2], cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx; alan += Math.hypot(cx, cy, cz) / 2; hacim += (t[i] * cx + t[i + 1] * cy + t[i + 2] * cz) / 6; } }
  return Object.assign(m, { olcu: hi.map((h, k) => h - lo[k]), orta: [0, 0, (hi[2] - lo[2]) / 2], hacim: Math.abs(hacim), alan, ucgen: n });
}
export function cevir(m, eksen) { for (const { t } of m.parts) for (let i = 0; i < t.length; i += 3) { const [x, y, z] = [t[i], t[i + 1], t[i + 2]]; if (eksen === 'x') { t[i + 1] = -z; t[i + 2] = y; } else { t[i] = z; t[i + 2] = -x; } } return olc(m); }
