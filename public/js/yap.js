import { stl, ucmf, uret, URUNLER, temizle } from './fabrika.js';
import { sahne } from './sahne.js';
const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Atölyedeki filamentler
const RENK = [['Siyah', '#17181b'], ['Beyaz', '#f1f1ee'], ['Kırmızı', '#c8202b'], ['Turuncu', '#f2601c'], ['Sarı', '#f6c21c'], ['Turkuaz', '#2fa9c9'], ['Lacivert', '#1f2f66'], ['Antrasit', '#4a4f57'], ['Gümüş', '#a9aeb5'], ['Altın', '#b98a1e'], ['Bordo', '#7c1626']];
const BICIM = [['yuvarlak', 'Yuvarlak'], ['guclu', 'Güçlü'], ['neseli', 'Neşeli'], ['zarif', 'Zarif']];
const ACI = { anahtarlik: [-0.28, 0.9], nfc: [-0.28, 0.9], kapi: [-0.25, 0.95], kalemlik: [-0.16, 0.24] };
const IPUCU = { anahtarlik: 'Halka deliği 4,6 mm.', nfc: 'NFC etiketi içine gömülür. Telefon yaklaştırılınca istediğiniz bağlantı açılır.', kapi: 'Arkası düz, çift taraflı bantla yapışır.', kalemlik: 'Tek renk basılır, destek gerekmez.' };
const st = { tur: 'anahtarlik', stil: 'yuvarlak', renk: [6, 1] };
const view = sahne($('c'), { calm, onLayer: (n) => { $('lay').textContent = n ? `${n}. katman` : ''; } });
let model = null, timer;
const col = () => st.renk.map((i) => RENK[i][1]);
const press = (box, on) => [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', String(on(i))));
const btn = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', fn); return b; };
const num = (v, d = 0) => v.toLocaleString('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: d });
function build(fresh) {
  const u = URUNLER[st.tur], raw = $('name').value, ok = temizle(raw, 99), note = $('note');
  $('order').classList.remove('off'); note.className = 'hint'; note.textContent = `En fazla ${u.en} karakter.`;
  if (!ok.trim() && st.tur !== 'kalemlik') { note.className = 'hint bad'; note.textContent = raw ? 'Bu karakterler basılamıyor.' : 'Bir yazı gir.'; $('d3').disabled = $('ds').disabled = true; $('order').classList.add('off'); return; }
  if (ok.length !== [...raw].length) { note.className = 'hint bad'; note.textContent = 'Basılamayan karakterler çıkarıldı.'; }
  const m = uret(st.tur, { yazi: raw, stil: st.stil, alt: $('alt').value });
  $('d3').disabled = $('ds').disabled = false;
  model = m;
  view?.koy(m, col(), { bas: fresh, bak: fresh && ACI[st.tur] });
  $('dim').textContent = m.olcu.map((v) => num(Math.round(v))).join(' × ') + ' mm'; $('gram').textContent = `yaklaşık ${num(m.gram)} gram`; $('tip').textContent = IPUCU[st.tur]; order();
}
function order() {
  const u = URUNLER[st.tur], alt = u.alt && $('alt').value.trim(), L = [`Ürün: ${u.ad}`, `Yazı: ${temizle($('name').value, u.en).trim()}`, alt && `Alt yazı: ${alt}`, `Yazı biçimi: ${BICIM.find((b) => b[0] === st.stil)[1]}`, `Renk: ${RENK[st.renk[0]][0]}${u.renk > 1 ? ` gövde, ${RENK[st.renk[1]][0]} yazı` : ''}`, '', 'Ad soyad:', 'Telefon:', 'Adres:'].filter((x) => x !== false && x !== undefined && x !== '' || x === '');
  $('order').href = `mailto:info@tisli.com.tr?subject=${encodeURIComponent(`Sipariş: ${u.ad}`)}&body=${encodeURIComponent(L.join('\n'))}`;
}
if (location.hash === '#atolye') $('atolye').hidden = false; // yalnızca baskı dosyası almak için
const later = () => { clearTimeout(timer); timer = setTimeout(build, 130); };
function ui() { press($('kinds'), (i) => Object.keys(URUNLER)[i] === st.tur); press($('styles'), (i) => BICIM[i][0] === st.stil); [0, 1].forEach((k) => press($(`s${k}`), (i) => i === st.renk[k])); const u = URUNLER[st.tur]; $('name').maxLength = u.en; $('altbox').hidden = !u.alt; $('f1').hidden = u.renk < 2; $('l0').textContent = u.renk < 2 ? 'Renk' : 'Gövde rengi'; }
Object.entries(URUNLER).forEach(([k, u]) => $('kinds').append(btn(u.ad, () => { st.tur = k; ui(); build(true); })));
BICIM.forEach(([k, t]) => $('styles').append(btn(t, () => { st.stil = k; ui(); build(); })));
[0, 1].forEach((k) => RENK.forEach(([t, c], i) => { const b = btn('', () => { st.renk[k] = i; ui(); view?.boya(col()); order(); }); b.style.setProperty('--c', c); b.setAttribute('aria-label', t); b.title = t; $(`s${k}`).append(b); }));
$('name').addEventListener('input', later); $('alt').addEventListener('input', later);
function save(data, ext) { const a = document.createElement('a'), tr = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }; a.href = URL.createObjectURL(new Blob([data])); a.download = `${st.tur}-${temizle($('name').value, 20).toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (c) => tr[c]).replace(/[^a-z0-9]+/g, '-') || 'model'}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
$('d3').addEventListener('click', () => save(ucmf(model, col(), `${URUNLER[st.tur].ad} ${temizle($('name').value, 20)}`), '3mf'));
$('ds').addEventListener('click', () => save(stl(model), 'stl'));
ui(); build(true);
window.YAP = { st, build, ui, view };
