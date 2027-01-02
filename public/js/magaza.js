import { ORNEK, URUN } from './urunler.js';
import { GUNLER, SABIT, yakin } from './takvim.js';
import { sahne } from './sahne.js';
import { ciz } from './vitrin.js';
const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat().filter(Boolean)); return e; };
const tl = (n) => `${n.toLocaleString('tr-TR')} TL`;
const yazi = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.3 * r + 0.59 * g + 0.11 * b < 0.5 ? '#ffffff' : '#0b0e15'; };
const renk = (e, u) => { e.style.setProperty('--z', u.zemin); e.style.setProperty('--y', yazi(u.zemin)); return e; };
const say = (s) => (s?.kalan > 0 ? `${s.gunAd} ${s.kalan} gün kaldı` : '');
const foto = (f) => `/foto/${f.k}`;

let v = { urun: [], ornek: true };
try { const r = await fetch('/api/vitrin', { signal: AbortSignal.timeout(6000) }); if (r.ok) v = await r.json(); } catch { /* örnekler gösterilir */ }
// Yaklaşan günler öne, sürekli bölümler arkaya. Günü geçen bölüm kendiliğinden kalkar.
const acik = yakin(Date.now()).sort((a, b) => a.kalan - b.kalan), gecen = new Set(GUNLER.map((g) => g.id).filter((id) => !acik.some((a) => a.id === id)));
const ornekler = (id) => (v.ornek ? (ORNEK[id] || []).map((k) => ({ ...URUN[k], ornek: k })) : []);
const bolumler = [SABIT[0], ...acik, ...SABIT.slice(1)].map((b) => ({ ...b, liste: [...v.urun.filter((u) => u.bolum === b.id), ...ornekler(b.id)] })).filter((b) => b.liste.length);
const kalan = v.urun.filter((u) => gecen.has(u.bolum)); // günü geçmiş ürünler satışta kalır
if (kalan.length) bolumler.push({ id: 'diger', ad: 'Diğer ürünler', liste: kalan });

const sayfa = (u) => `/urun/${u.id}`;
// Gerçek ürünün kendi sayfası var; satın alma orada
const al = (u) => (u.ornek ? [el('span', { className: 'soon', textContent: 'Yakında' })] : [el('b', { textContent: tl(u.fiyat) }), el('a', { href: sayfa(u), textContent: 'İncele', ariaLabel: `${u.ad}, incele` })]);
const resim = (u) => el('img', { src: u.ornek ? `/img/${u.ornek}.webp` : foto(u.foto[0]), alt: '', width: 900, height: 900, loading: 'lazy', className: u.ornek || u.foto[0].saydam ? 'seffaf' : '' });

// ---------- Giriş: öne çıkarılan ürün ----------
const ilk = v.urun[0] || bolumler[0]?.liste[0];
if (ilk) {
  const gun = bolumler.find((b) => b.liste.includes(ilk));
  renk($('hero'), ilk); $('hero').classList.toggle('acik', yazi(ilk.zemin) !== '#ffffff');
  $('hdays').textContent = say(gun); $('hname').textContent = ilk.ad; $('hnote').textContent = ilk.not; $('hbuy').append(...al(ilk));
  if (ilk.ornek) $('hc').hidden = false; else { $('hi').src = foto(ilk.foto[0]); $('hi').hidden = false; $('hi').className = ilk.foto[0].saydam ? '' : 'dolu'; }
} else $('hero').hidden = true;
$('nav').append(...bolumler.slice(0, 5).map((s) => el('a', { href: `#${s.id}`, textContent: s.ad })), el('a', { href: '/tasarla', textContent: 'Kendin tasarla' }), el('a', { href: '#sanayi', textContent: 'Parça üretimi' }));
// ---------- Bölümler ----------
$('rows').append(...bolumler.map((s) => {
  const box = el('div', { className: `tiles ${['', 'tek', 'iki'][s.liste.length] || ''}` }, s.liste.map((u) => renk(el('article', { className: 'tile' }, u.ornek ? el('button', { type: 'button', className: 'see', onclick: () => detay(u), ariaLabel: `${u.ad}, incele` }, resim(u)) : el('a', { className: 'see', href: sayfa(u), tabIndex: -1, ariaHidden: 'true' }, resim(u)), el('div', { className: 'txt' }, el('h3', { textContent: u.ad }), el('p', { textContent: u.not }), el('div', { className: 'buy' }, al(u)))), u)));
  return el('section', { className: 'row', id: s.id }, el('div', {}, el('h2', { textContent: s.ad }), el('p', { className: 'left', textContent: say(s) })), box);
}));
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
if (v.whatsapp) $('alt').append(el('a', { href: `https://wa.me/${v.whatsapp}`, target: '_blank', rel: 'noopener', textContent: 'WhatsApp' }));
// ---------- Örnek ürünün ayrıntısı ----------
if (ilk?.ornek) (window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 900 }) : (f) => setTimeout(f, 200))(() => { const s = sahne($('hc'), { calm, studyo: true, don: 0.0035 }), m = ciz(ilk.ornek); s?.koy(m, m.boya, { bas: true, bak: m.bak }); });
window.HAZIR = 1;
const d = $('det'); let dv;
function detay(u) {
  renk(d, u); $('dname').textContent = u.ad; $('dnote').textContent = u.not; $('dbuy').replaceChildren(...al(u)); $('dsize').textContent = u.boy ? `Ölçü: ${u.boy}.` : ''; d.showModal();
  const m = ciz(u.ornek); dv ??= sahne($('dc'), { calm, studyo: true, don: 0.0025 }); dv?.koy(m, m.boya, { bas: true, bak: m.bak });
}
$('dx').addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
