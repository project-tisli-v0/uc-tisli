// Modelden ürün resimlerini çıkarır. Her şey bu tarayıcıda olur.
import { sahne } from './sahne.js';
const H = (t, p = {}) => Object.assign(document.createElement(t), p), kare = () => new Promise((ok) => requestAnimationFrame(ok)), bekle = async (n) => { while (n--) await kare(); };
// Model rengi ve arka plan: birbirine yakışan çiftler
export const CIFT = { ramazan: [['#b98a2f', '#141b3c'], ['#f1f1ee', '#2b3a78']], sevgililer: [['#c8202b', '#f0e0d2'], ['#f1f1ee', '#4a0e1c'], ['#c8202b', '#f2a9b5']], diger: [['#f1f1ee', '#7f9a86'], ['#f2601c', '#dfe3e8'], ['#17181b', '#f6c21c'], ['#22307a', '#f0e0d2'], ['#f1f1ee', '#2b3a78'], ['#2f7d4f', '#f0e0d2'], ['#f6c21c', '#141b3c'], ['#2fa9c9', '#dfe3e8'], ['#f1f1ee', '#f2601c']] };
export const cift = (bolum, n) => { const l = CIFT[bolum] || CIFT.diger; return l[n % l.length]; };
export const acik = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.3 * r + 0.59 * g + 0.11 * b > 128; };
export const egim = (m) => (m.olcu[2] < Math.max(m.olcu[0], m.olcu[1]) * 0.3 ? 0.95 : 0.42); // yassı parçaya üstten bak

let kutu, gl, s, film;
function kur() {
  if (s) return s;
  gl = H('canvas'); film = H('canvas', { width: 1080, height: 1920 }); const gizli = H('div', { className: 'gizli' }); gizli.append(gl); kutu = H('div', { className: 'film', hidden: true }); kutu.append(film, gizli); document.body.append(kutu);
  return (s = sahne(gl, { studyo: true }));
}
const boyut = (px) => { const d = Math.min(2, devicePixelRatio || 1); gl.style.width = gl.style.height = `${px / d}px`; };
export async function hazirla(model, { boya }) {
  if (!kur()) throw new Error('Bu cihaz 3B göstermiyor. Bilgisayardan dene.');
  kutu.hidden = false; const p = egim(model), foto = [];
  try {
    boyut(1000); s.yakin(0.9); s.koy(model, boya, { bak: [-0.5, p] }); await bekle(4);
    for (const [y, e] of [[-0.5, p], [0.55, Math.min(1.3, p + 0.25)], [-1.3, p]]) { s.aci(y, e); await bekle(4); const c = H('canvas', { width: 1000, height: 1000 }); c.getContext('2d').drawImage(gl, 0, 0, 1000, 1000); foto.push(c); }
    return foto;
  } finally { kutu.hidden = true; }
}
// Reklam videosu aynı sahneyi kullanır
export const studyo = () => { if (!kur()) throw new Error('Bu cihaz 3B göstermiyor. Bilgisayardan dene.'); return { s, gl, film, kutu, boyut }; };
// Birden çok parçayı yan yana dizer
export function diz(modeller) {
  const sirali = [...modeller].sort((a, b) => b.olcu[1] - a.olcu[1]), en = Math.max(Math.sqrt(sirali.reduce((t, m) => t + m.olcu[0] * m.olcu[1], 0)) * 1.25, ...sirali.map((m) => m.olcu[0])), parts = []; let x = 0, y = 0, satir = 0;
  for (const m of sirali) { if (x && x + m.olcu[0] > en) { x = 0; y += satir + 8; satir = 0; } for (const p of m.parts) { const t = p.t; for (let i = 0; i < t.length; i += 3) { t[i] += x + m.olcu[0] / 2; t[i + 1] += y + m.olcu[1] / 2; } parts.push(p); } x += m.olcu[0] + 8; satir = Math.max(satir, m.olcu[1]); }
  return { parts };
}
