// Ürün sayfası: fotoğraflar, fiyat, açıklama, özellikler ve satın alma
const kok = document.getElementById('u');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat().filter((x) => x != null && x !== false && x !== '')); return e; };
const tl = (n) => `${n.toLocaleString('tr-TR')} TL`, POSTA = 'info@tisli.com.tr';
const dis = (a) => Object.assign(a, { target: '_blank', rel: 'noopener' });
const gunYaz = (g) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' }).format(new Date(`${g}T12:00:00Z`));
const zemin = (e, u, f) => { if (f.saydam) { e.style.setProperty('--z', u.zemin); e.classList.add('saydam'); } else e.classList.remove('saydam'); return e; };

function galeri(u) {
  const buyuk = el('img', { alt: u.ad, width: 1000, height: 1000 }), kutu = el('div', { className: 'buyuk' }, buyuk), kucuk = el('div', { className: 'kucuk' });
  const ac = (i) => { buyuk.src = `/foto/${u.foto[i].k}`; zemin(kutu, u, u.foto[i]); [...kucuk.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i))); };
  if (u.foto.length > 1) kucuk.append(...u.foto.map((f, i) => zemin(el('button', { type: 'button', ariaLabel: `${i + 1}. fotoğraf`, onclick: () => ac(i) }, el('img', { src: `/foto/${f.k}`, alt: '', width: 88, height: 88 })), u, f)));
  if (u.foto.length) ac(0);
  return el('div', { className: 'galeri' }, kutu, u.foto.length > 1 && kucuk);
}
function satinAl(u) {
  const soru = `Merhaba, ${u.ad} ürünü için yazıyorum. ${location.origin}/urun/${u.id}`, wa = (t) => `https://wa.me/${u.whatsapp}?text=${encodeURIComponent(t)}`;
  if (u.shopier) return [dis(el('a', { className: 'al', href: u.shopier, textContent: 'Satın al' })), u.whatsapp && dis(el('a', { className: 'al cizgi', href: wa(soru), textContent: 'WhatsApp’tan sor' }))];
  if (u.whatsapp) return [dis(el('a', { className: 'al', href: wa(`Merhaba, ${u.ad} (${tl(u.fiyat)}) sipariş etmek istiyorum. ${location.origin}/urun/${u.id}`), textContent: 'WhatsApp’tan sipariş ver' }))];
  const kopya = el('button', { type: 'button', className: 'al cizgi', textContent: 'E-posta adresini kopyala', onclick: async () => { try { await navigator.clipboard.writeText(POSTA); kopya.textContent = 'Kopyalandı'; } catch { kopya.textContent = POSTA; } } });
  return [el('a', { className: 'al', href: `mailto:${POSTA}?subject=${encodeURIComponent(`Sipariş: ${u.ad}`)}&body=${encodeURIComponent(`Ürün: ${u.ad} (${tl(u.fiyat)})\n${location.origin}/urun/${u.id}\nAdet: 1\n\nAd soyad:\nTelefon:\nAdres:`)}`, textContent: 'E-postayla sipariş ver' }), kopya];
}
const satir = (ad, ...deger) => (deger.some(Boolean) ? [el('dt', { textContent: ad }), el('dd', {}, ...deger)] : []);
const soru = (s, c) => c && el('details', {}, el('summary', { textContent: s }), el('p', { textContent: c }));

function ciz(u) {
  const t = u.tasarimci, kargo = u.kargo.gun ? `Bugün sipariş verirsen en geç ${gunYaz(u.kargo.gun)} kargoda.` : '';
  document.title = `${u.ad} | 3D TIŞLI`;
  kok.replaceChildren(...[
    el('div', { className: 'ust' }, galeri(u), el('div', { className: 'bilgi' },
      u.bolumAd && el('a', { className: 'bolum', href: `/#${u.bolum}`, textContent: u.bolumAd }), el('h1', { textContent: u.ad }), u.not && el('p', { className: 'kisa', textContent: u.not }),
      el('p', { className: 'fiyat', textContent: tl(u.fiyat) }), u.kargo.dahil && el('p', { className: 'kargo', textContent: 'Kargo ücretsiz.' }), kargo && el('p', { className: 'kargo', textContent: kargo }),
      el('div', { className: 'dugme' }, satinAl(u)), !u.shopier && !u.whatsapp && el('p', { className: 'ufak', textContent: `Düğme açılmazsa ${POSTA} adresine ürünün adını, adını soyadını ve telefonunu yaz.` }),
      u.ozellik.length > 0 && el('ul', { className: 'oz' }, u.ozellik.map((o) => el('li', { textContent: o }))))),
    el('div', { className: 'alt' }, el('section', {}, el('h2', { textContent: 'Ürün açıklaması' }), (u.uzun || u.not).split(/\n+/).map((p) => el('p', { textContent: p }))),
      el('section', {}, el('h2', { textContent: 'Ürün bilgileri' }), el('dl', {}, satir('Ölçü', u.olcu), satir('Malzeme', u.malzeme), satir('Kutuda', u.kutuda), satir('Üretim', 'Siparişine özel 3D yazıcıda basılır'), t && satir('Tasarım', dis(el('a', { href: t.url, textContent: t.ad })), t.lisans ? ` (${t.lisans})` : '')))),
    el('section', { className: 'sss' }, el('h2', { textContent: 'Merak edilenler' }), soru('Ürün fotoğraftakinin aynısı mı gelecek?', 'Ürünün biçimi aynıdır. Fotoğraftaki ortam temsilidir ve yanındaki eşyalar ürüne dahil değildir. 3D baskı olduğu için yüzeyinde ince katman izleri görünür.'), soru('Ne zaman kargoya verilir?', kargo && `${kargo} Ürün stoktan değil, siparişinden sonra basıldığı için hazırlanması birkaç gün sürer.`), soru('Nasıl temizlenir?', 'Nemli bir bezle silebilirsin. Bulaşık makinesine koyma, kaynar suda ve yazın kapalı arabada bırakma; plastik olduğu için biçimi bozulabilir.')),
    u.benzer.length > 0 && el('section', { className: 'benzer' }, el('h2', { textContent: 'Bunlara da bak' }), el('div', {}, u.benzer.map((b) => el('a', { href: `/urun/${b.id}` }, b.foto[0] && zemin(el('div', {}, el('img', { src: `/foto/${b.foto[0].k}`, alt: '', loading: 'lazy', width: 500, height: 500 })), b, b.foto[0]), el('b', { textContent: b.ad }), el('span', { textContent: tl(b.fiyat) }))))),
  ].filter(Boolean));
  kok.removeAttribute('aria-busy');
}
try {
  const r = await fetch(`/api/urun?id=${parseInt(location.pathname.slice(6), 10)}`); if (!r.ok) throw new Error(); ciz(await r.json());
} catch { kok.replaceChildren(el('div', { className: 'yok' }, el('h1', { textContent: 'Ürün açılamadı' }), el('p', { textContent: 'İnternet bağlantını kontrol edip sayfayı yenile.' }), el('a', { className: 'al', href: '/', textContent: 'Ürünlere dön' }))); }
