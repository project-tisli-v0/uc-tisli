// Modelden ürün resimlerini ve Instagram videosunu çıkarır. Her şey bu tarayıcıda olur.
import { sahne } from './sahne.js';
const H = (t, p = {}) => Object.assign(document.createElement(t), p), kare = () => new Promise((ok) => requestAnimationFrame(ok)), bekle = async (n) => { while (n--) await kare(); };
// Model rengi ve arka plan: birbirine yakışan çiftler
export const CIFT = { ramazan: [['#b98a2f', '#141b3c'], ['#f1f1ee', '#2b3a78']], sevgililer: [['#c8202b', '#f0e0d2'], ['#f1f1ee', '#4a0e1c'], ['#c8202b', '#f2a9b5']], diger: [['#f1f1ee', '#7f9a86'], ['#f2601c', '#dfe3e8'], ['#17181b', '#f6c21c'], ['#22307a', '#f0e0d2'], ['#f1f1ee', '#2b3a78'], ['#2f7d4f', '#f0e0d2'], ['#f6c21c', '#141b3c'], ['#2fa9c9', '#dfe3e8'], ['#f1f1ee', '#f2601c']] };
export const cift = (bolum, n) => { const l = CIFT[bolum] || CIFT.diger; return l[n % l.length]; };
const acik = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.3 * r + 0.59 * g + 0.11 * b > 128; };
export const egim = (m) => (m.olcu[2] < Math.max(m.olcu[0], m.olcu[1]) * 0.3 ? 0.95 : 0.42); // yassı parçaya üstten bak

let kutu, gl, s, film;
function kur() {
  if (s) return s;
  gl = H('canvas'); film = H('canvas', { width: 1080, height: 1920 }); const gizli = H('div', { className: 'gizli' }); gizli.append(gl); kutu = H('div', { className: 'film', hidden: true }); kutu.append(film, gizli); document.body.append(kutu);
  return (s = sahne(gl, { calm: true, studyo: true }));
}
const boyut = (px) => { const d = Math.min(2, devicePixelRatio || 1); gl.style.width = gl.style.height = `${px / d}px`; };
const metin = (g, t, y, px, en, kalin = 740) => { g.font = `${kalin} ${px}px DM, sans-serif`; const satir = []; let c = ''; for (const k of t.split(' ')) { if (c && g.measureText(`${c} ${k}`).width > en) { satir.push(c); c = k; } else c = c ? `${c} ${k}` : k; } satir.push(c); satir.slice(0, 2).forEach((x, i) => g.fillText(x, 540, y + i * px * 1.04)); return y + Math.min(2, satir.length) * px * 1.04; };

export async function hazirla(model, { boya, zemin, ad, video = true, bilgi = () => {} }) {
  if (!kur()) throw new Error('Bu cihaz 3B göstermiyor. Bilgisayardan dene.');
  await document.fonts.load('700 40px DM').catch(() => {});
  kutu.hidden = false; const p = egim(model), foto = [], g = film.getContext('2d');
  try {
    boyut(1000); s.yakin(0.9); s.koy(model, boya, { bak: [-0.5, p] }); await bekle(4);
    for (const [y, e] of [[-0.5, p], [0.55, Math.min(1.3, p + 0.25)], [-1.3, p]]) { s.aci(y, e); await bekle(4); const c = H('canvas', { width: 1000, height: 1000 }); c.getContext('2d').drawImage(gl, 0, 0, 1000, 1000); foto.push(c); }
    const tur = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t));
    if (!video || !tur) return { foto, video: null };
    bilgi('Instagram videosu çekiliyor');
    const yazi = acik(zemin) ? '#0b0e15' : '#ffffff', SURE = 7000, cek = (t) => {
      const k = Math.min(1, t / SURE); g.fillStyle = zemin; g.fillRect(0, 0, 1080, 1920); const en = 1160 + 80 * Math.sin(k * Math.PI); g.drawImage(gl, 540 - en / 2, 860 - en / 2, en, en);
      g.fillStyle = yazi; g.textAlign = 'center'; g.letterSpacing = '-4px'; metin(g, ad, 1530, 108, 920); g.letterSpacing = '0px'; metin(g, 'Siparişe özel 3D baskı', 290, 46, 900, 560); metin(g, '3d.tisli.com.tr', 1790, 54, 900, 650);
    };
    s.aci(-0.5, p); await bekle(4); cek(0); const kayit = new MediaRecorder(film.captureStream(30), { mimeType: tur, videoBitsPerSecond: 5e6 }), parca = []; kayit.ondataavailable = (e) => { if (e.data.size) parca.push(e.data); };
    const bitti = new Promise((ok) => { kayit.onstop = ok; }); kayit.start(500);
    let gecen = 0, once = performance.now(); // sekme gizlenirse süre durur, video bozulmaz
    while (gecen < SURE) { const t = await kare(); gecen += Math.min(100, Math.max(0, t - once)); once = t; s.aci(-0.5 + Math.sin(gecen / SURE * Math.PI * 2) * 1.05, p + Math.sin(gecen / SURE * Math.PI * 4) * 0.08); cek(gecen); }
    kayit.stop(); await bitti;
    return { foto, video: new Blob(parca, { type: tur.split(';')[0] }) };
  } finally { kutu.hidden = true; }
}
// Birden çok parçayı yan yana dizer
export function diz(modeller) {
  const sirali = [...modeller].sort((a, b) => b.olcu[1] - a.olcu[1]), en = Math.max(Math.sqrt(sirali.reduce((t, m) => t + m.olcu[0] * m.olcu[1], 0)) * 1.25, ...sirali.map((m) => m.olcu[0])), parts = []; let x = 0, y = 0, satir = 0;
  for (const m of sirali) { if (x && x + m.olcu[0] > en) { x = 0; y += satir + 8; satir = 0; } for (const p of m.parts) { const t = p.t; for (let i = 0; i < t.length; i += 3) { t[i] += x + m.olcu[0] / 2; t[i + 1] += y + m.olcu[1] / 2; } parts.push(p); } x += m.olcu[0] + 8; satir = Math.max(satir, m.olcu[1]); }
  return { parts };
}
