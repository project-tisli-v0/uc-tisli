import { SEZON, URUN } from './urunler.js';
import { sahne } from './sahne.js';
import { ciz } from './vitrin.js';
const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
const tl = (n) => `${n.toLocaleString('tr-TR')} TL`, kalan = (d) => Math.ceil((new Date(`${d}T00:00:00+03:00`) - Date.now()) / 864e5);
const open = SEZON.filter((s) => !s.son || new Date(`${s.son}T23:59:59+03:00`) > Date.now());
const say = (s) => { if (!s.gun) return ''; const k = kalan(s.gun); return k > 1 ? `${s.gunAd} ${k} gün kaldı` : k === 1 ? `${s.gunAd} 1 gün kaldı` : ''; };
function al(a, id) {
  const u = URUN[id];
  a.textContent = u.shopier ? 'Satın al' : 'Sipariş ver';
  a.href = u.shopier || `mailto:info@tisli.com.tr?subject=${encodeURIComponent(`Sipariş: ${u.ad}`)}&body=${encodeURIComponent(`Ürün: ${u.ad} (${tl(u.fiyat)})\nAdet: 1\n\nAd soyad:\nTelefon:\nAdres:`)}`;
  a.setAttribute('aria-label', `${u.ad}, ${a.textContent}`);
  return a;
}
// ---------- Giriş: sıradaki sezonun ilk ürünü ----------
const first = open[0].urun[0], h = URUN[first];
$('hero').style.setProperty('--z', h.zemin); $('hdays').textContent = say(open[0]); $('hname').textContent = h.ad; $('hnote').textContent = `${h.not} Yükseklik ${h.boy}.`; $('hprice').textContent = tl(h.fiyat); al($('hbuy'), first);
$('nav').append(...open.map((s) => el('a', { href: `#${s.id}`, textContent: s.ad })), el('a', { href: '/tasarla', textContent: 'Kendin tasarla' }), el('a', { href: '#sanayi', textContent: 'Parça üretimi' }));
// ---------- Sezon sıraları ----------
$('rows').append(...open.map((s) => {
  const box = el('div', { className: `tiles ${['', 'tek', 'iki'][s.urun.length] || ''}` });
  box.append(...s.urun.map((id) => { const u = URUN[id], t = el('article', { className: 'tile' }, el('button', { type: 'button', className: 'see', onclick: () => detay(id), ariaLabel: `${u.ad}, 3B incele` }, el('img', { src: `/img/${id}.webp`, alt: '', width: 900, height: 900, loading: 'lazy' })), el('div', { className: 'txt' }, el('h3', { textContent: u.ad }), el('p', { textContent: u.not }), el('div', { className: 'buy' }, el('b', { textContent: tl(u.fiyat) }), al(el('a'), id)))); t.style.setProperty('--z', u.zemin); t.style.setProperty('--y', u.yazi); return t; }));
  return el('section', { className: 'row', id: s.id }, el('div', {}, el('h2', { textContent: s.ad }), el('p', { className: 'left', textContent: say(s) })), box);
}));
// ---------- 3B ----------
const soon = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 900 }) : setTimeout(fn, 200));
soon(() => { const v = sahne($('hc'), { calm, studyo: true, don: 0.0035 }), m = ciz(first); v?.koy(m, m.boya, { bas: true, bak: m.bak }); window.HAZIR = 1; });
const d = $('det'); let dv;
function detay(id) {
  const u = URUN[id], m = ciz(id);
  d.style.setProperty('--z', u.zemin); d.style.setProperty('--y', u.yazi); $('dname').textContent = u.ad; $('dnote').textContent = u.not; $('dsize').textContent = `Ölçü: ${u.boy}. Yaklaşık ${Math.round(m.gram / 10) * 10} gram.`; $('dprice').textContent = tl(u.fiyat); al($('dbuy'), id);
  d.showModal(); dv ??= sahne($('dc'), { calm, studyo: true, don: 0.0025 }); dv?.koy(m, m.boya, { bas: true, bak: m.bak });
}
$('dx').addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
