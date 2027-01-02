import { hesapla, tahmin } from './fiyat.js';
import { GUNLER, SABIT } from './takvim.js';
import { ac, cevir, olc } from './dosya.js';
window.KAYIT = 1; // sahnenin resmi alınabilsin
const { sahne } = await import('./sahne.js'), { CIFT, cift, diz, egim, hazirla } = await import('./atolye.js');
const $ = (id) => document.getElementById(id), BOLUM = [...SABIT, ...GUNLER], bolumAd = (id) => BOLUM.find((b) => b.id === id)?.ad || '';
const WORDS = {
  sifre_yok: 'Panel şifresi henüz ayarlanmamış. Cloudflare’de PANEL_SIFRE adıyla ekle.', sifre_kisa: 'PANEL_SIFRE en az 10 karakter olmalı.', sifre_yanlis: 'Şifre yanlış.', yavas: 'Çok sık denendi. Bir dakika bekle.', cok_uzun: 'Dosya ya da yazı çok büyük.', gecersiz: 'Bu dosya ya da istek kabul edilmedi.', yok: 'Kayıt bulunamadı, silinmiş olabilir.', sunucu: 'Sunucuda bir sorun oldu. Biraz sonra tekrar dene.',
  bilgi: 'Yapay zeka şu an cevap vermedi. Biraz sonra tekrar dene.', urun_yok: 'Yayında, resmi olan ürün yok.', foto_yok: 'Ürünün resmi bulunamadı.',
  ig_hesap: 'Anahtar çalışıyor ama içinde 3D TIŞLI’nın Instagram hesabı görünmüyor. Anahtarı alırken o hesabı seçmen gerekiyor.', ig_yok: 'Instagram henüz bağlı değil.', ig_anahtar: 'Instagram anahtarı geçersiz ya da süresi dolmuş.', ig_izin: 'Instagram paylaşım izni vermemiş.', ig: 'Instagram paylaşımı kabul etmedi.',
  izin_yok: 'Tasarımcı satışa izin vermemiş. Listeden çıkarıldı ya da izin istenecekler bölümüne taşındı.', model_yok: 'Model siteden kaldırılmış.', thingiverse: 'Thingiverse şu an cevap vermiyor. Biraz sonra tekrar dene.', dosya: 'Model dosyası indirilemedi.',
  ad: 'Ürünün adını yaz.', foto: 'Yayınlamak için en az bir resim ekle.', foto_parca: 'Bu ürün birkaç parçadan oluşuyor, elimizde sadece parçaların resmi var. Önce bilgisayarındaki foto programını çalıştır ya da kendi fotoğrafını ekle.', gram: 'Yayınlamak için gram ve baskı süresi gerekli.', lisans: 'Yayınlamak için modelin iznini seç.', tasarimci: 'Yayınlamak için tasarımcının adını ve modelin bağlantısını yaz.', marka: 'Ürün adında marka ya da karakter adı var. Bu ürün satışa çıkamaz.', baglanti: 'Bağlantı hatalı. https:// ile başlamalı, Shopier kutusuna yalnızca Shopier bağlantısı yapıştırılmalı.',
};
const SITE = { thingiverse: 'Thingiverse', cults: 'Cults' };
const DURUM = { sonra: 'Kalanı bir saat içinde kendiliğinden taranacak.', sifre: 'Anahtar kabul edilmedi. Cloudflare’deki değeri kontrol et.', yavas: 'Site şu an yavaşla diyor, kendiliğinden tekrar denenecek.', kapali: 'Site isteği reddetti. Bana bu ekranın görüntüsünü at.' };
const durumu = (ad, d) => h('li', {}, h('b', {}, `${ad}: `), !d ? 'İlk taramayı bekliyor.' : d.bitti ? 'Bugünkü tarama tamam.' : `${d.adim}/${d.toplam} adım tamam. ${DURUM[d.hata] || `Cevap alınamadı (${d.hata}).`}`, d && !d.bitti && d.acilis > Date.now() && ` ${when(d.acilis)} sonrasını söyledi.`, d && !d.bitti && d.not && h('small', {}, ` (${d.not})`));
const LISANS = { ticari: 'Satışa uygun', serbest: 'Satışa uygun, şartsız', isim: 'Satışa uygun, tasarımcı adı yazılır', izin: 'Önce izin istemek gerekiyor', kendi: 'Kendi çizimin' };
const RENK = ['#f1f1ee', '#17181b', '#8d939c', '#c8202b', '#f2601c', '#f6c21c', '#b98a2f', '#2f7d4f', '#2fa9c9', '#22307a', '#7a4aa8', '#f2a9b5'], ZEMIN = ['#dfe3e8', '#f0e0d2', '#f2a9b5', '#f6c21c', '#f2601c', '#7f9a86', '#2fa9c9', '#2b3a78', '#141b3c', '#4a0e1c', '#0b0e15'];
let veri, sec = 'hepsi', calisan = false;
function h(tag, props = {}, ...kids) { const el = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'class') el.className = v; else if (k in el && k !== 'list') el[k] = v; else el.setAttribute(k, v); } el.append(...kids.flat(3).filter((x) => x != null && x !== false && x !== '')); return el; }
// Boş kalan parçaları atıp yerleştirir
const koyIc = (el, ...kids) => el.replaceChildren(...kids.flat(3).filter((x) => x != null && x !== false && x !== '' && x !== 0));
async function api(path, payload, type = 'application/json') {
  let res;
  try { res = await fetch(`/api/${path}`, payload === undefined ? {} : { method: 'POST', headers: { 'content-type': type }, body: type === 'application/json' ? JSON.stringify(payload) : payload }); } catch { throw new Error('İnternet bağlantısı yok gibi. Tekrar dene.'); }
  const out = await res.json().catch(() => ({}));
  if (res.status === 401) { show(false); throw new Error('Oturum kapanmış. Tekrar giriş yap.'); }
  if (!res.ok) throw new Error([WORDS[out.error] || WORDS.sunucu, out.yazi && `(${out.yazi})`].filter(Boolean).join(' '));
  return out;
}
const show = (on) => { $('app').hidden = !on; $('login').hidden = on; };
const when = (ms) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(ms);
const tl = (n) => `${n.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} TL`, kurus = (n) => `${n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`;
const btn = (t, onclick, line = true) => h('button', { type: 'button', class: `btn${line ? ' line' : ''}`, onclick }, t);
const link = (t, href, line = true) => h('a', { class: `btn${line ? ' line' : ''}`, href, target: '_blank', rel: 'noopener' }, t);
const twice = (label, fn) => { let armed; const b = btn(label, () => { if (armed) { clearTimeout(armed); fn(b); } else { b.textContent = 'Silmek için tekrar bas'; armed = setTimeout(() => { armed = null; b.textContent = label; }, 4000); } }); return b; };
const mesaj = h('p', { class: 'msg', role: 'status' });
const soyle = (t, bad) => { mesaj.textContent = t || ''; mesaj.classList.toggle('bad', !!bad); };
const dene = async (b, fn) => { if (b) b.disabled = true; try { await fn(); } catch (e) { soyle(e.message, true); mesaj.scrollIntoView({ block: 'center' }); } if (b) b.disabled = false; };

// ---------- Trend ----------
const MESAJ = (a) => `Hi ${a.kim || ''}! I run a small 3D printing shop in Turkey (3d.tisli.com.tr). I love your model "${a.ad}" and would like to sell printed copies of it, with your name and a link on the product page. Would you allow this, or do you offer a commercial license? Thank you!`;
function trend() {
  const t = veri.tarama, uygun = veri.aday.filter((a) => a.tur !== 'izin'), izin = veri.aday.filter((a) => a.tur === 'izin'), grup = [...new Set(uygun.map((a) => a.mevsim))].filter(Boolean), liste = sec === 'izin' ? izin : sec === 'hepsi' ? uygun : uygun.filter((a) => (a.mevsim || 'gundem') === sec), hazir = uygun.filter((a) => a.site === 'Thingiverse' && a.durum !== 'urun');
  const sirada = (sec === 'izin' ? [] : liste).filter((a) => hazir.includes(a)).slice(0, 10);
  koyIc($('trend'), 
    h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Şu an trend olan modeller'), h('p', { class: 'soft' }, t ? `Son tarama: ${when(t.zaman)}. Her gece 03.00’ten sonra kendiliğinden yenilenir.` : 'Henüz tarama yapılmadı. Her gece 03.00’ten sonra kendiliğinden çalışır.')), btn('Şimdi tara', (e) => dene(e.target, async () => { e.target.textContent = 'Taranıyor, 2 dakika sürebilir'; try { let r = await api('admin/tara', {}), top = r.bulunan, fikir = r.fikir; for (let i = 0; i < 4 && Object.values(r.site).some((x) => x.hata === 'sonra'); i++) { e.target.textContent = `Taranıyor, ${top} model bulundu`; r = await api('admin/tara', {}); top += r.bulunan; fikir += r.fikir; } soyle(!Object.keys(r.site).length ? '' : `${top} model bulundu, ${fikir} yeni çizim önerisi yazıldı.`); await yenile(); } finally { e.target.textContent = 'Şimdi tara'; } }), false)),
    mesaj,
    Object.values(veri.bagli).some(Boolean) && h('ul', { class: 'box durum' }, Object.entries(veri.bagli).filter(([, v]) => v).map(([k]) => durumu(SITE[k], t?.site?.[k]))),
    !veri.bagli.thingiverse && h('div', { class: 'note' }, h('h2', {}, 'Thingiverse’i bağla'), h('ol', {}, h('li', {}, 'thingiverse.com adresinde hesap aç.'), h('li', {}, 'thingiverse.com/apps/create adresine gir, “Web App” seç, uygulamayı oluştur. Yayınlamana gerek yok.'), h('li', {}, 'Çıkan “App Token” değerini kopyala.'), h('li', {}, 'Cloudflare’de uc-tisli projesinin Settings bölümüne ', h('code', {}, 'THINGIVERSE_ANAHTAR'), ' adıyla Secret olarak ekle.'))),
    !veri.bagli.cults && h('div', { class: 'note' }, h('h2', {}, 'Cults’ı bağla'), h('ol', {}, h('li', {}, 'cults3d.com adresinde hesap aç.'), h('li', {}, 'Cults ayarlarında API sayfasına gir, anahtar oluştur.'), h('li', {}, 'Cloudflare’de uc-tisli projesinin Settings bölümünde iki Secret ekle: ', h('code', {}, 'CULTS_KULLANICI'), ' ve ', h('code', {}, 'CULTS_ANAHTAR'), '.'))),
    h('div', { class: 'filt' }, [['hepsi', `Hepsi (${uygun.length})`], ['gundem', 'Gündem'], ...grup.map((g) => [g, bolumAd(g)]), ['izin', `İzin istenecek (${izin.length})`]].map(([id, ad]) => h('button', { type: 'button', class: sec === id ? 'on' : '', onclick: () => { sec = id; trend(); } }, ad)), btn('Gördüğüm modeli ekle', () => duzenle({}))),
    sirada.length > 1 && h('div', { class: 'box toplu' }, h('p', {}, h('b', {}, `İlk ${sirada.length} modeli birden hazırla. `), `Dosya, resimler, ölçü, fiyat, açıklama ve video kendiliğinden çıkar. Model başına yarım dakika kadar sürer, bu sayfa açık kalsın.`), btn(`${sirada.length} modeli hazırla`, () => topluHazirla(sirada), false)),
    liste.length ? h('div', { class: 'cards' }, liste.map(kart)) : h('p', {}, 'Bu listede henüz model yok.'),
    h('div', { class: 'box' }, h('h2', {}, 'Elle bakmak istersen'), h('p', { class: 'soft' }, 'Bu sitelerin otomatik okuma için resmi bir kapısı yok. Beğendiğin modeli “Gördüğüm modeli ekle” ile kaydedebilirsin. Lisansında ticari satış izni olmasına dikkat et.'), h('div', { class: 'row' }, link('MakerWorld', 'https://makerworld.com/'), link('Printables', 'https://www.printables.com/model'), link('Thangs', 'https://thangs.com/'))),
    t?.aranan?.length && h('div', { class: 'stack' }, h('h2', {}, 'Bugün Türkiye’de aranan'), h('ul', { class: 'chips' }, t.aranan.map((a) => h('li', {}, a)))),
  );
}
const kart = (a) => h('article', { class: 'card' }, a.resim ? h('img', { src: a.resim, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' }) : h('div', { class: 'bos' }), h('div', { class: 'in' },
  h('h3', {}, a.tr || a.ad), a.tr && h('small', {}, a.ad), h('small', {}, `${a.begeni.toLocaleString('tr-TR')} beğeni, ${a.indirme != null ? `${a.indirme.toLocaleString('tr-TR')} indirme` : `${(a.kayit || 0).toLocaleString('tr-TR')} kaydetme`}, ${a.gun} gün önce`), a.mevsim && h('small', {}, bolumAd(a.mevsim)),
  h('p', { class: `lic ${a.tur === 'izin' ? 'ask' : 'ok'}` }, LISANS[a.tur]), h('small', {}, `${a.site || 'Cults'}, ${a.kim}, ${a.ucret ? `dosyası ${a.ucret.toLocaleString('tr-TR')} €` : 'dosyası ücretsiz'}${a.yapay ? ', yapay zekayla yapılmış' : ''}`),
  h('div', { class: 'row' }, link('Modele bak', a.url), a.durum === 'urun' ? h('small', {}, 'Ürünlere eklendi') : a.tur === 'izin' ? btn('İzin mesajını kopyala', async (e) => { const m = MESAJ(a); try { await navigator.clipboard.writeText(m); e.target.textContent = 'Kopyalandı'; } catch { e.target.replaceWith(h('textarea', { rows: 6, value: m })); } }) : a.site === 'Thingiverse' ? btn('Otomatik hazırla', () => topluHazirla([a]), false) : btn('Ürüne çevir', (e) => dene(e.target, async () => { const m = await api(`admin/model?id=${encodeURIComponent(a.id)}`); duzenle({ ad: m.ad, not: m.not, paylasim: m.paylasim, etiket: m.etiket, bolum: a.mevsim || 'trend', modelUcret: a.ucret ? Math.round(a.ucret * 55) : 0, kaynak: m.kaynak, aday: a.id }); }), false), btn('Geç', (e) => dene(e.target, async () => { await api('admin/isaret', { tur: 'aday', id: a.id, durum: 'gec' }); veri.aday = veri.aday.filter((x) => x !== a); trend(); })))));

// ---------- Otomatik hazırlama ----------
async function indir(f) { const r = await fetch(`/api/admin/dosya?id=${f.id}`); if (!r.ok) throw new Error(WORDS[(await r.json().catch(() => ({}))).error] || WORDS.dosya); return ac(new File([await r.blob()], f.ad)); }
async function modelAc(dosyalar) {
  const l = []; let hacim = 0, alan = 0; for (const f of dosyalar) { const m = await indir(f), n = f.adet || 1; hacim += m.hacim * n; alan += m.alan * n; l.push(m); } // aynı parçadan birkaç tane basılacaksa gram ona göre çarpılır
  const m = l.length > 1 ? olc(diz(l)) : l[0], agir = m.ucgen > 250000; m.parts.forEach((p) => { p.renk = 0; p.sert = agir; }); return Object.assign(m, { hacim, alan });
}
const cm = (m) => `${m.olcu.map((x) => (x / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 })).join(' × ')} cm`;
async function koyResim(c) { const as = (t) => new Promise((ok) => { c.toBlob(ok, t, 0.86); }), b = await as('image/webp'); if (b?.type !== 'image/webp') throw new Error('Bu tarayıcı resmi kaydedemiyor. Chrome ile dene.'); return { k: (await api('admin/photo', b, b.type)).key, saydam: true }; }
async function medya(model, boya, bilgi) { const l = await hazirla(model, { boya }); bilgi('Kaydediliyor'); const foto = []; for (const c of l) foto.push(await koyResim(c)); return foto; }
async function otomatik(a, n, bilgi) {
  bilgi('İzin ve bilgiler kontrol ediliyor'); const b = await api(`admin/model?id=${encodeURIComponent(a.id)}`);
  if (!b.dosya.length) throw new Error('Bu modelde STL ya da 3MF dosyası yok.');
  const sec_ = b.secim.parca.map((x) => ({ ...b.dosya.find((f) => f.id === x.id), adet: x.adet })), parcali = sec_.length > 1 || sec_[0].adet > 1, uyari = [];
  bilgi(parcali ? `${sec_.length} parça indiriliyor` : 'Dosya indiriliyor'); const m = await modelAc(sec_), malzeme = veri.ayar.malzeme[0].id, t = tahmin(m, malzeme);
  if (b.secim.emin < 6) uyari.push(`Modelde ${b.dosya.length} dosya var, doğru parçaları seçtiğimden emin değilim. Düzenle’den bak. ${b.secim.not}`);
  if (parcali && !b.ornek.length) uyari.push('Birleşmiş halini gösteren resim yok. Kendi fotoğrafını eklemen gerekir.');
  const enB = Math.max(...(parcali ? [] : m.olcu)); if (enB > 256) uyari.push('Ölçüsü yazıcıdan büyük. Küçültmen ya da bölmen gerekir.'); if (enB > 0 && enB < 12) uyari.push('Ölçüsü çok küçük görünüyor, birimi farklı olabilir.');
  const bolum = a.mevsim || 'trend', [renk, zemin] = cift(bolum, n), u = { ad: b.ad, not: b.not, paylasim: b.paylasim, etiket: b.etiket, bolum, zemin, olcu: parcali ? '' : cm(m), parcali, ornek: b.ornek, parcalar: b.secim.parca, malzeme, ...t, ekler: [], kaynak: b.kaynak, aday: a.id };
  bilgi('Resimler çekiliyor'); Object.assign(u, { foto: (await medya(m, [renk], bilgi)).slice(0, parcali ? 1 : 3).map((f) => ({ ...f, ...(parcali && { parca: true }) })), uyari: uyari.join(' '), renk });
  await api('admin/urun', { ...u, yayin: false }); a.durum = 'urun';
}
async function topluHazirla(liste) {
  if (calisan) return; calisan = true; const ust = h('b', {}), alt = h('p', {}), hata = h('ul', {}), dur = btn('Durdur', () => { calisan = false; dur.disabled = true; dur.textContent = 'Bu model bitince duracak'; }, false), pano = h('div', { class: 'is', role: 'status' }, ust, alt, hata, dur); document.body.append(pano); let tamam = 0, i = 0;
  const kal = (e) => e.preventDefault(); addEventListener('beforeunload', kal);
  for (const a of liste) { if (!calisan) break; i++; ust.textContent = `${i}/${liste.length}: ${a.tr || a.ad}`; try { await otomatik(a, veri.urun.length + tamam, (t) => { alt.textContent = t; }); tamam++; } catch (e) { if (a.durum === 'urun') tamam++; hata.append(h('li', {}, `${a.tr || a.ad}: ${e.message}`)); if (/Oturum/.test(e.message)) break; } }
  removeEventListener('beforeunload', kal); calisan = false; await yenile().catch(() => {}); ust.textContent = `${tamam} ürün hazır.`; alt.textContent = tamam ? 'Ürünler bölümünde bak, beğendiğini yayınla.' : ''; dur.remove(); pano.append(btn('Kapat', () => pano.remove())); if (tamam) tab('urun');
}

// ---------- Çizim önerileri ----------
function cizim() {
  const l = [...veri.fikir].sort((a, b) => (b.durum === 'sec') - (a.durum === 'sec'));
  koyIc($('cizim'), h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Sana çizim önerileri'), h('p', { class: 'soft' }, 'Trendlere ve yaklaşan günlere göre, senin çizebileceğin ürünler. Beğenmediğini geç, yerine yenileri gelsin.'))), mesaj,
    l.length ? h('div', { class: 'ideas' }, l.map((f) => { const is = (durum) => (e) => dene(e.target, async () => { await api('admin/isaret', { tur: 'fikir', id: f.id, durum }); f.durum = durum; if (durum === 'gec') veri.fikir = veri.fikir.filter((x) => x !== f); cizim(); });
      return h('article', { class: `idea${f.durum === 'sec' ? ' sec' : ''}` }, h('h2', {}, f.ad), h('small', {}, `${bolumAd(f.mevsim)}, ${f.olcu}, ${f.zorluk.toLocaleLowerCase('tr')}${f.yeni ? ', trendlerden' : ''}`), h('p', {}, f.neden), h('ol', {}, f.cizim.map((c) => h('li', {}, c))),
        h('div', { class: 'row' }, f.durum === 'sec' ? btn('Çizdim, ürüne çevir', () => duzenle({ ad: f.ad, bolum: f.mevsim, olcu: f.olcu, kaynak: { tur: 'kendi' } }), false) : btn('Bunu çizeceğim', is('sec'), false), f.durum === 'sec' ? btn('Vazgeç', is('')) : btn('Geç', is('gec')))); })) : h('p', {}, 'Öneri kalmadı. Bu geceki taramada yenileri gelecek.'));
}

// ---------- Ürün sayfasının yazıları: eksik olanlar panel açıkken sırayla yazılır ----------
let yaziyor = false; const denendi = new Set(), yaziNot = h('p', { class: 'msg', role: 'status' });
async function yazilar() {
  if (yaziyor) return; yaziyor = true; let n = 0;
  for (;;) {
    const kalan = veri.urun.filter((u) => !u.bilgi?.s && !denendi.has(u.id)), u = kalan[0]; if (!u) break;
    if (!$('form').hidden || calisan) { await new Promise((ok) => { setTimeout(ok, 3000); }); continue; } // form açıkken ürüne dokunma
    yaziNot.textContent = `Ürün sayfaları hazırlanıyor, ${kalan.length} ürün kaldı. Bu sayfa açık kalsın.`; denendi.add(u.id);
    try { await api('admin/bilgi', { id: u.id }); u.bilgi = { s: 1 }; n++; } catch (e) { if (/Oturum/.test(e.message)) break; }
  }
  const eksik = veri.urun.filter((u) => !u.bilgi?.s).length; yaziNot.textContent = eksik ? `${eksik} ürünün yazısı yazılamadı. Kendiliğinden tekrar denenecek.` : ''; yaziyor = false; if (n && $('form').hidden) await yenile().catch(() => {});
}

// ---------- Ürünler ----------
function urunler() {
  koyIc($('urun'), h('div', { class: 'head' }, h('h1', {}, 'Ürünler'), h('div', { class: 'row' }, veri.urun.some((u) => !u.yayin && !u.uyari && u.foto?.some((f) => !f.parca)) && btn('Uyarısız taslakların hepsini yayınla', (e) => dene(e.target, async () => { let n = 0; for (const u of veri.urun.filter((x) => !x.yayin && !x.uyari && x.foto?.some((f) => !f.parca))) try { await api('admin/urun-is', { id: u.id, is: 'yayinla' }); n++; } catch { /* eksiği olan taslak kalır */ } await yenile(); soyle(`${n} ürün yayınlandı.`); }), false), btn('Yeni ürün', () => duzenle({})))), mesaj, yaziNot,
    veri.urun.length ? h('div', { class: 'list' }, veri.urun.map((u) => { const f = hesapla(u, veri.ayar), is = (i) => (b) => dene(b.target || b, async () => { await api('admin/urun-is', { id: u.id, is: i }); await yenile(); });
      return h('article', { class: 'item' }, u.foto?.[0] ? h('img', { src: `/foto/${u.foto[0].k}`, alt: '' }) : h('div', { class: 'bos' }), h('div', {}, h('h3', {}, u.ad), h('p', {}, `${u.gram || u.elle ? `${tl(f.fiyat)}, sana kalan ${tl(f.kalan)}` : 'Gram girilmemiş'}`), h('small', {}, `${bolumAd(u.bolum)}${u.shopier ? '' : ', Shopier bağlantısı yok'}`), u.foto?.some((f) => f.eski) && h('p', { class: 'uyar' }, 'Yeni fotoğraf sırada. Foto programını çalıştırınca gelecek.'), !u.yayin && h('p', { class: 'draft' }, 'Yayında değil'), u.uyari && h('p', { class: 'uyar' }, u.uyari), !u.uyari && u.foto?.length > 0 && u.foto.every((f) => f.parca) && h('p', { class: 'uyar' }, 'Çok parçalı ürün. Foto programını çalıştırınca fotoğrafı gelecek, sonra yayınlayabilirsin.')),
        h('div', { class: 'row' }, !u.yayin && btn('Yayınla', is('yayinla'), false), u.yayin && link('Sayfasını gör', `/urun/${u.id}`), btn('Düzenle', (e) => dene(e.target, async () => { await yenile(); duzenle(veri.urun.find((x) => x.id === u.id) || u); })), u.yayin && btn('En başa al', is('one')), u.yayin && btn('Gizle', is('gizle')), u.foto?.some((f) => f.ai && !f.eski) && btn('Yeniden fotoğrafla', is('foto')), twice('Sil', is('sil')))); })) : h('p', {}, 'Henüz ürün yok. Trend bölümünden bir modeli “Ürüne çevir” ile ekle. O zamana kadar sitede örnek ürünler “Yakında” yazısıyla durur.'));
}

// ---------- Paylaşım planı ----------
let plan = null;
const gunAd = (g, bugun) => (g === bugun ? 'Bugün' : new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${g}T12:00:00Z`)));
// Gemini'ye verilecek net ürün resmi: saydam resim düz açık zemine oturtulur
async function refHazirla(u) {
  if (u.ref || !u.foto?.length) return; const f = u.foto.find((x) => x.saydam) || u.foto[0], i = await createImageBitmap(await (await fetch(`/foto/${f.k}`)).blob()), k = Math.min(1, 1000 / Math.max(i.width, i.height)), c = h('canvas', { width: Math.round(i.width * k), height: Math.round(i.height * k) }), g = c.getContext('2d'), zem = f.saydam && ['#f1f1ee', '#dfe3e8'].includes(u.renk || '#f1f1ee') ? '#9aa3ad' : '#eceef0';
  g.fillStyle = zem; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); const b = await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.9); }), r = await api('admin/photo', b, 'image/jpeg'); await api('admin/urun-is', { id: u.id, is: 'ref', ref: r.key }); u.ref = r.key;
}
async function kopyala(b, t) { const o = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'Kopyalandı'; setTimeout(() => { b.textContent = o; }, 3000); } catch { b.replaceWith(h('textarea', { rows: 3, value: t, readOnly: true })); } }
async function paylasimGetir() { plan = await api('admin/paylasim'); if (!$('paylasim').hidden) paylasimCiz(); }
const payIs = (v) => api('admin/paylasim', v);
async function refler() { for (const u of veri.urun.filter((x) => !x.ref)) await refHazirla(u).catch(() => {}); }
function paylasim() { refler(); if (!plan) $('paylasim').replaceChildren(h('p', {}, 'Yükleniyor…')); else paylasimCiz(); paylasimGetir().catch((e) => { $('paylasim').replaceChildren(h('p', { class: 'msg bad' }, e.message)); }); }
function paylasimCiz() {
  const { liste, gunler, bugun, ig, robot } = plan, a = veri.ayar, tekil = new Map(liste.map((p) => [p.gun, p])), once = liste.filter((p) => p.gun < bugun).reverse(), bos = gunler.filter((g) => !tekil.has(g)).length, yayinda = veri.urun.filter((u) => u.yayin).length;
  const is = (v, metin_) => async (e) => { const b = e.target, o = b.textContent; if (metin_) b.textContent = metin_; await dene(b, async () => { await payIs(v); await paylasimGetir(); }); b.textContent = o; };
  const kartP = (g, p) => h('article', { class: `card pay${p?.durum === 'supheli' || p?.durum === 'hata' ? ' dikkat' : ''}` }, p?.foto ? h('a', { href: `/foto/${p.foto}`, target: '_blank' }, h('img', { src: `/foto/${p.foto}`, alt: p.ad, loading: 'lazy' })) : h('div', { class: 'bos' }, p?.durum === 'uretiliyor' ? 'Fotoğraf yapılıyor…' : p ? 'Sırada' : 'Boş'), h('div', { class: 'in' }, h('h3', {}, gunAd(g, bugun)), p && h('p', {}, p.ad), !p && h('small', {}, 'Bilgisayardaki program çalışınca dolacak.'),
    p?.durum === 'hazir' && p.nott && h('p', { class: 'lic ask' }, p.nott), p?.durum === 'paylasildi' && h('p', { class: 'lic ok' }, 'Paylaşıldı'), p?.durum === 'isleniyor' && h('p', {}, 'Paylaşılıyor…'), p?.durum === 'supheli' && h('p', { class: 'lic ask' }, `Ürün farklı çıkmış olabilir: ${p.nott}`), p?.durum === 'hata' && h('p', { class: 'msg bad' }, `Paylaşılamadı: ${p.nott}`),
    p && ['hazir', 'supheli', 'hata'].includes(p.durum) && h('details', {}, h('summary', {}, 'Paylaşım yazısı'), (() => { const t = h('textarea', { rows: 9, value: p.yazi, maxLength: 2100 }); return h('div', { class: 'stack' }, t, btn('Yazıyı kaydet', (e) => dene(e.target, async () => { await payIs({ is: 'yazi', id: p.id, yazi: t.value }); p.yazi = t.value; e.target.textContent = 'Kaydedildi'; }))); })()),
    p && ['hazir', 'supheli', 'hata', 'bekliyor'].includes(p.durum) && h('details', {}, h('summary', {}, 'Sahne'), (() => { const t = h('textarea', { rows: 4, value: p.kullanim, maxLength: 400, placeholder: 'Mesela: Modern bir makyaj masasında, içinde fırçalar ve rujlar.' }); return h('div', { class: 'stack' }, t, btn('Kaydet ve yeniden çektir', (e) => dene(e.target, async () => { await payIs({ is: 'sahne', id: p.id, kullanim: t.value }); await yenile(); await paylasimGetir(); }))); })()),
    p && h('div', { class: 'row' }, p.durum === 'supheli' && btn('Sorun yok, paylaşılsın', is({ is: 'uygun', id: p.id }), false), ['hazir', 'supheli', 'hata'].includes(p.durum) && [btn('Yeniden çektir', is({ is: 'yenile', id: p.id })), btn('Başka ürün', is({ is: 'baska', id: p.id })), ig.bagli && p.durum !== 'supheli' && btn('Şimdi paylaş', is({ is: 'paylas', id: p.id }, 'Paylaşılıyor…')), twice('Sil', (b) => dene(b, async () => { await payIs({ is: 'sil', id: p.id }); await paylasimGetir(); }))], p.adres && link('Instagram’da aç', p.adres))));
  koyIc($('paylasim'), h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Paylaşım planı'), h('p', { class: 'soft' }, `Her gün saat ${a.saat}.00’den sonra bir fotoğraf. Haftada bir göz at, ürünü bozuk çıkanı değiştir.`))), mesaj,
    h('ul', { class: 'box durum' }, h('li', {}, h('b', {}, 'Instagram: '), ig.bagli ? `@${ig.ad} bağlı. ${a.paylas ? 'Otomatik paylaşım açık.' : 'Otomatik paylaşım kapalı (Ayarlar).'}` : ig.hata ? `Bağlanamadı. ${WORDS[ig.hata] || ''} ${ig.yazi || ''}` : 'Henüz bağlı değil. Fotoğrafları beğenince bağlayacağız.')),
    h('div', { class: 'box' }, h('h2', {}, 'Fotoğrafları yaptır'), h('p', {}, bos || liste.some((p) => p.durum === 'bekliyor') ? `${bos + liste.filter((p) => p.durum === 'bekliyor').length} gün fotoğraf bekliyor.` : 'Önümüzdeki 7 gün dolu.', plan.urunBekleyen ? ` ${plan.urunBekleyen} ürünün de site fotoğrafı eksik.` : '', ' Çıkan fotoğraflar sitedeki ürünlere de kendiliğinden konur. Fotoğraflar senin bilgisayarında, Gemini Pro üyeliğinle yapılır.'), h('p', {}, 'Bilgisayarındaki foto-deneme klasöründe “Fotograflari yap” dosyasına çift tıkla. Gerisini program yapar.'), h('div', { class: 'row' }, btn(robot ? 'Yeni anahtar oluştur' : 'Anahtar oluştur', async (e) => { const b = e.target, kutu = b.closest('.box').querySelector('.anah'); await dene(b, async () => { const { anahtar } = await api('admin/robot', {}); koyIc(kutu, h('label', {}, 'Program sorunca bunu yaz', h('input', { value: anahtar, readOnly: true, onfocus: (x) => x.target.select() })), h('small', {}, 'Kimseye gönderme. Önceki anahtar artık çalışmaz.')); }); }, !!robot)), h('div', { class: 'anah stack' })),
    !yayinda && h('p', { class: 'note' }, 'Önce Ürünler bölümünden en az bir ürünü yayınla.'),
    h('div', { class: 'cards' }, gunler.map((g) => kartP(g, tekil.get(g)))), once.length > 0 && [h('h2', {}, 'Önceki günler'), h('div', { class: 'cards' }, once.map((p) => kartP(p.gun, p)))]);
}

// ---------- Ürün formu ----------
let sh;
function duzenle(u0) {
  const a = veri.ayar, u = structuredClone({ foto: [], ekler: [], bolum: 'trend', zemin: ZEMIN[veri.urun.length % ZEMIN.length], malzeme: a.malzeme[0].id, ...u0 }); u.kaynak = { tur: '', kim: '', url: '', lisans: '', ...u0.kaynak };
  sh = null; let model = null, boya = ['#f1f1ee'], secili = 0, mesgul = 0, olcuOto = ''; const aciklama = h('p', { class: 'msg', role: 'status' }), dosyaMsg = h('p', { class: 'msg', role: 'status' });
  const al = (lbl, k, p = {}, not) => h('label', {}, lbl, h('input', { value: u[k] ?? '', oninput: (e) => { u[k] = e.target.value.trim(); fiyat(); }, ...p }), not && h('small', {}, not)), num = (lbl, k, not, p) => al(lbl, k, { inputMode: 'decimal', oninput: (e) => { const s = e.target.value.trim().replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'); u[k] = s === '' ? null : Number(s); fiyat(); }, ...p }, not);
  const uzunAlan = (lbl, rows, maxLength, k) => h('label', {}, lbl, h('textarea', { rows, maxLength, name: k, value: k === 'ozellik' ? (u.bilgi?.ozellik || []).join('\n') : u.bilgi?.[k] || '', oninput: (e) => { u.bilgi = { ...u.bilgi, s: 1, [k]: k === 'ozellik' ? e.target.value.split('\n') : e.target.value }; } }));
  const gram = num('Gram', 'gram'), saat = num('Baskı süresi (saat)', 'saat'), secim = (lbl, v, liste, fn) => h('label', {}, lbl, h('select', { onchange: (e) => { fn(e.target.value); fiyat(); } }, liste.map(([id, ad]) => h('option', { value: id, selected: id === v }, ad))));
  const kutu = h('div', { class: 'box price' });
  function fiyat() {
    const f = hesapla(u, a), var_ = u.gram > 0 && u.saat > 0;
    koyIc(kutu, h('h2', {}, 'Fiyat'), var_ || u.elle ? h('p', { class: 'big' }, tl(f.fiyat)) : h('p', { class: 'soft' }, 'Gram ve süre girince hesaplanır. Baskı dosyasını seçersen kendisi doldurur.'),
      (var_ || u.elle) && h('dl', {}, f.kalem.map(([ad, t]) => [h('dt', {}, ad), h('dd', {}, kurus(t))]), h('dt', { class: 'sum' }, 'Maliyet'), h('dd', { class: 'sum' }, kurus(f.maliyet)), h('dt', {}, 'Shopier ve kesinti'), h('dd', {}, kurus(f.kesinti)), h('dt', { class: 'sum' }, 'Sana kalan'), h('dd', { class: 'sum' }, kurus(f.kalan))),
      var_ && f.kalan < 0 && h('p', { class: 'msg bad' }, 'Bu fiyatla zarar edersin.'), u.elle > 0 && h('p', { class: 'soft' }, `Motorun önerisi ${tl(f.oneri)}.`), h('p', { class: 'soft' }, 'Ayarlar’daki rakamlar değişirse bu fiyat da kendiliğinden değişir.'));
  }
  // Model dosyası: resim, gram ve süre buradan çıkar
  const canvas = h('canvas', { 'aria-label': 'Model. Sürükleyerek çevir.' }), sahneKutu = h('div', { class: 'stage' }, canvas), renkler = h('div', { class: 'sw' }), parcalar = h('div', { class: 'filt' }), atolye = h('div', { class: 'stack', hidden: true }, sahneKutu, parcalar, h('div', { class: 'stack' }, h('b', {}, 'Model rengi'), renkler), h('div', { class: 'row' }, btn('Bu açıdan resim çek', (e) => dene(e.target, cek)), btn('Resimleri yenile', (e) => isle(e.target), false), btn('Öne yatır', () => { cevir(model, 'x'); koy(); }), btn('Yana yatır', () => { cevir(model, 'y'); koy(); })));
  const koy = () => sh?.koy(model, boya, { bak: [-0.5, egim(model)] });
  async function isle(b) { if (mesgul) return; mesgul++; if (b) b.disabled = true; const t0 = dosyaMsg.textContent; try { const l = await medya(model, boya, (t) => { dosyaMsg.textContent = t; }); u.foto = [...u.foto.filter((f) => !f.saydam), ...l.slice(0, u.parcali ? 1 : 3).map((f) => ({ ...f, ...(u.parcali && { parca: true }) }))].slice(0, 8); u.renk = boya[0]; u.ref = ''; fotoCiz(); dosyaMsg.textContent = `${t0} Resimler hazır.`; } catch (e) { dosyaMsg.textContent = e.message; dosyaMsg.classList.add('bad'); } if (b) b.disabled = false; mesgul--; }
  // Thingiverse modelinin dosyaları: ürün birkaç parçaysa hepsi seçilir
  const uzak = h('div', { class: 'stack' });
  if (/thingiverse\.com/.test(u.aday || '')) uzak.append(btn('Thingiverse’teki dosyaları göster', (e) => dene(e.target, async () => { const b = await api(`admin/model?yalin=1&id=${encodeURIComponent(u.aday)}`), once = u.parcalar?.length ? u.parcalar : b.secim.parca, secim = new Map(once.map((x) => [x.id, x.adet])); uzak.replaceChildren(h('b', {}, 'Bir ürün için hangi dosyadan kaç tane basılacak?'), h('p', { class: 'soft' }, b.secim.not || ''), h('div', { class: 'parcalar' }, b.dosya.map((f) => h('label', { class: 'adet' }, h('input', { type: 'number', min: 0, max: 50, value: secim.get(f.id) || 0, oninput: (x) => { const n = Math.max(0, parseInt(x.target.value, 10) || 0); if (n) secim.set(f.id, n); else secim.delete(f.id); } }), h('span', {}, f.ad, h('small', {}, ` ${(f.boy / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} MB`))))), btn('Seçilenleri getir', (x) => dene(x.target, async () => { const l = b.dosya.filter((f) => secim.has(f.id)).map((f) => ({ ...f, adet: secim.get(f.id) })); if (!l.length) throw new Error('En az bir dosya seç.'); dosyaMsg.textContent = 'Dosyalar indiriliyor…'; u.olcu = ''; u.parcali = l.length > 1 || l[0].adet > 1; u.ornek = b.ornek; u.parcalar = l.map((f) => ({ id: f.id, adet: f.adet })); u.aiDen = 0; u.foto = u.foto.filter((f) => !f.ai); try { await yerlestir(await modelAc(l)); u.uyari = ''; } catch (e2) { dosyaMsg.textContent = e2.message; dosyaMsg.classList.add('bad'); } }), false)); })));
  const boyaCiz = () => { renkler.replaceChildren(...RENK.map((c) => { const b = h('button', { type: 'button', 'aria-label': c, 'aria-pressed': String(boya[secili] === c), onclick: () => { boya[secili] = c; sh?.boya(boya); boyaCiz(); } }); b.style.background = c; return b; })); parcalar.hidden = boya.length < 2; parcalar.replaceChildren(...boya.map((_, i) => h('button', { type: 'button', class: i === secili ? 'on' : '', onclick: () => { secili = i; boyaCiz(); } }, `Parça ${i + 1}`))); };
  const yazGS = (x, nerden) => { u.gram = x.gram; u.saat = x.saat; gram.querySelector('input').value = String(x.gram).replace('.', ','); saat.querySelector('input').value = String(x.saat).replace('.', ','); dosyaMsg.textContent = nerden; fiyat(); };
  async function dosya(f) {
    if (mesgul) { aciklama.textContent = 'Önceki dosyanın resimleri hazırlanıyor, bitince tekrar seç.'; return; }
    dosyaMsg.textContent = 'Dosya okunuyor…'; dosyaMsg.classList.remove('bad');
    try {
      await new Promise((ok) => { setTimeout(ok, 30); }); await yerlestir(await ac(f));
    } catch (e) { if (e.dilim) yazGS(e.dilim, e.message); else { dosyaMsg.textContent = e.message; dosyaMsg.classList.add('bad'); } }
  }
  async function yerlestir(m) {
      model = m; dosyaMsg.classList.remove('bad');
      const agir = model.ucgen > 250000; model.parts.forEach((p, i) => { p.renk = i; p.sert = agir; }); boya = model.parts.map((_, i) => RENK[i ? (i + 2) % RENK.length : 0]); if (model.parts.length === 1 || u.aday) { const c = (Object.values(CIFT).flat().find((x) => x[1] === u.zemin) || cift(u.bolum, veri.urun.length))[0]; boya = boya.map(() => c); } secili = 0;
      if (u.parcali) { olcuOto = ''; } else if (!u.olcu || u.olcu === olcuOto) { olcuOto = u.olcu = `${model.olcu.map((x) => (x / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 })).join(' × ')} cm`; olcu.querySelector('input').value = u.olcu; }
      if (model.dilim) yazGS(model.dilim, 'Gram ve süre, dilimlenmiş dosyadan okundu.'); else yazGS(tahmin(model, u.malzeme), 'Gram ve süre kabaca tahmin edildi. Bambu Studio’daki gerçek rakamla düzelt.');
      atolye.hidden = false; sh ??= sahne(canvas, { calm: true, studyo: true }); if (!sh) dosyaMsg.textContent += ' Bu cihaz 3B göstermiyor, resmi kendin ekle.'; boyaCiz(); koy(); if (sh && !u.foto.some((x) => !x.saydam)) await isle();
  }
  const bekle = (n) => new Promise((ok) => { const k = () => (n-- ? requestAnimationFrame(k) : ok()); k(); });
  async function cek() {
    const d = Math.min(2, devicePixelRatio || 1); Object.assign(canvas.style, { position: 'absolute', width: `${1000 / d}px`, height: `${1000 / d}px` }); sh.boya(boya); await bekle(5);
    const c = h('canvas', { width: 1000, height: 1000 }); c.getContext('2d').drawImage(canvas, 0, 0, 1000, 1000); canvas.removeAttribute('style'); sh.boya(boya);
    await yukle(c, true);
  }
  // Fotoğraflar
  const foto = h('div', { class: 'thumbs' });
  const fotoCiz = () => { [foto, sahneKutu].forEach((e) => e.style.setProperty('--z', u.zemin)); foto.replaceChildren(...u.foto.map((f) => h('div', {}, h('img', { src: `/foto/${f.k}`, alt: '' }), h('button', { type: 'button', onclick: () => { u.foto = u.foto.filter((x) => x !== f); fotoCiz(); } }, 'Kaldır')))); };
  async function yukle(c, saydam) { const as = (t) => new Promise((ok) => { c.toBlob(ok, t, 0.86); }); let b = await as('image/webp'); if (b?.type !== 'image/webp') { if (saydam) { const k = h('canvas', { width: c.width, height: c.height }), g = k.getContext('2d'); g.fillStyle = u.zemin; g.fillRect(0, 0, k.width, k.height); g.drawImage(c, 0, 0); c = k; saydam = false; } b = await as('image/jpeg'); } const r = await api('admin/photo', b, b.type); u.foto[saydam ? 'push' : 'unshift']({ k: r.key, saydam }); fotoCiz(); }
  async function ekleFoto(files) { mesgul++; aciklama.textContent = 'Fotoğraf yükleniyor…'; aciklama.classList.remove('bad'); try { for (const f of [...files].slice(0, 8 - u.foto.length)) { let i; try { i = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw new Error('Bu fotoğraf açılamadı. JPG olarak dene.'); } const k = Math.min(1, 1400 / Math.max(i.width, i.height)), c = h('canvas', { width: Math.round(i.width * k), height: Math.round(i.height * k) }); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); await yukle(c, false); } aciklama.textContent = ''; } catch (e) { aciklama.textContent = e.message; aciklama.classList.add('bad'); } mesgul--; }
  const zemin = h('div', { class: 'sw' }), zeminCiz = () => zemin.replaceChildren(...ZEMIN.map((c) => { const b = h('button', { type: 'button', 'aria-label': c, 'aria-pressed': String(u.zemin === c), onclick: () => { u.zemin = c; zeminCiz(); fotoCiz(); } }); b.style.background = c; return b; }));
  const olcu = al('Ölçü', 'olcu', { maxLength: 40, placeholder: '10 × 8 × 12 cm' }), kim = h('div', { class: 'g2' }), kimCiz = () => { const k = (l, n, p) => h('label', {}, l, h('input', { value: u.kaynak[n], oninput: (e) => { u.kaynak[n] = e.target.value.trim(); }, ...p })); kim.hidden = !u.kaynak.tur || u.kaynak.tur === 'kendi'; kim.replaceChildren(k('Tasarımcının adı', 'kim', { maxLength: 60 }), k('Modelin bağlantısı', 'url', { type: 'url', placeholder: 'https://…' }), k('Lisansın adı', 'lisans', { maxLength: 90, placeholder: 'CC BY 4.0' })); };
  const kayit = (yayin) => async (e) => {
    if (mesgul) { aciklama.classList.remove('bad'); aciklama.textContent = 'Resim ve video hazırlanıyor, bitince tekrar bas.'; return; } const b = e.target; b.disabled = true; aciklama.classList.remove('bad'); aciklama.textContent = 'Kaydediliyor…';
    try { const r = await api('admin/urun', { ...u, yayin }); await yenile(); tab('urun'); soyle(yayin ? `Yayınlandı. Fiyatı ${tl(r.fiyat)}.` : 'Taslak kaydedildi.'); } catch (x) { aciklama.textContent = x.message; aciklama.classList.add('bad'); } b.disabled = false;
  };
  koyIc($('form'), h('div', { class: 'head' }, h('h1', {}, u0.id ? 'Ürünü düzenle' : 'Yeni ürün'), btn('Vazgeç', () => tab(u0.id ? 'urun' : 'trend'))), h('div', { class: 'two' }, h('div', { class: 'stack' },
    h('div', { class: 'box' }, h('h2', {}, 'Baskı dosyası'), h('p', { class: 'soft' }, 'STL ya da 3MF seç. Ürün resmi, ölçü, gram ve süre buradan çıkar. Dosya sadece bu cihazda açılır, siteye yüklenmez. En doğru rakam için Bambu Studio’da dilimleyip “dilimlenmiş dosyayı dışa aktar” ile aldığın .gcode.3mf dosyasını da seçebilirsin.'), h('label', { class: 'btn line pick' }, 'Dosya seç', h('input', { type: 'file', id: 'mfile', onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) dosya(f); } })), uzak, dosyaMsg, atolye),
    h('div', { class: 'box' }, h('h2', {}, 'Resimler'), foto, h('label', { class: 'btn line pick' }, 'Kendi fotoğrafını ekle', h('input', { type: 'file', accept: 'image/*', multiple: true, id: 'pfile', onchange: (e) => { const f = [...e.target.files]; e.target.value = ''; ekleFoto(f); } })), h('div', { class: 'stack' }, h('b', {}, 'Arka plan rengi'), zemin)),
    h('div', { class: 'box' }, h('h2', {}, 'Bilgiler'), al('Ürün adı', 'ad', { maxLength: 60, id: 'fad' }), al('Kısa açıklama', 'not', { maxLength: 200, placeholder: 'Tek cümle yeter.' }), al('Nerede, nasıl kullanılıyor?', 'kullanim', { maxLength: 400, placeholder: 'Mesela: Makyaj masasında, içinde fırçalar ve rujlar.' }, 'Fotoğraflar buna göre yapılır. Boş bırakırsan kendisi bulur.'), al('Fotoğrafta renkler', 'renkler', { maxLength: 300, placeholder: 'Mesela: 16 taş mat siyah, 16 taş mat beyaz' }, 'Tek renk ürünlerde boş kalsın. Değiştirince fotoğraflar yeniden çekilir.'), h('div', { class: 'g2' }, secim('Sitede nerede dursun?', u.bolum, BOLUM.map((b) => [b.id, b.ad]), (v) => { u.bolum = v; }), olcu), al('Shopier bağlantısı', 'shopier', { type: 'url', placeholder: 'https://www.shopier.com/…' }, 'Boşsa müşteri WhatsApp’tan, o da yoksa e-postayla sipariş verir.')),
    h('div', { class: 'box' }, h('h2', {}, 'Ürün sayfası'), h('p', { class: 'soft' }, u.bilgi?.s ? 'Yapay zeka yazdı. Yanlış bir şey varsa düzelt.' : 'Boş bırakırsan kendiliğinden yazılır.'), uzunAlan('Uzun açıklama', 7, 1500, 'uzun'), uzunAlan('Özellikler, her satıra bir tane', 5, 900, 'ozellik'), uzunAlan('Kutuda ne var, ne yok?', 2, 300, 'kutuda')),
    h('div', { class: 'box' }, h('h2', {}, 'Model kimin?'), secim('Satış izni', u.kaynak.tur, [['', 'Seç'], ['kendi', 'Ben çizdim'], ['ticari', 'Lisansı satışa izin veriyor ya da ticari üyeliğim var'], ['serbest', 'CC0, tamamen serbest'], ['isim', 'CC BY, isim yazarak satılabilir'], ['izin', 'Tasarımcı bana yazılı izin verdi']], (v) => { u.kaynak.tur = v; kimCiz(); }), kim),
    h('div', { class: 'box' }, h('h2', {}, 'Maliyet'), h('div', { class: 'g2' }, secim('Malzeme', u.malzeme, a.malzeme.map((m) => [m.id, m.ad]), (v) => { u.malzeme = v; if (model && !model.dilim) { u.gram = tahmin(model, v).gram; gram.querySelector('input').value = u.gram; } }), gram, saat), a.ek.length > 0 && h('div', { class: 'stack' }, h('b', {}, 'Ek malzeme (adet)'), h('div', { class: 'g2' }, a.ek.map((x) => h('label', {}, `${x.ad}, ${tl(x.fiyat)}`, h('input', { inputMode: 'numeric', value: u.ekler.find((e) => e.id === x.id)?.adet || '', placeholder: '0', oninput: (e) => { const n = parseInt(e.target.value, 10) || 0; u.ekler = [...u.ekler.filter((y) => y.id !== x.id), ...(n ? [{ id: x.id, adet: n }] : [])]; fiyat(); } }))))), h('div', { class: 'g2' }, num('Model dosyasına ödediğin (TL)', 'modelUcret', `İlk ${a.modelBol} satışa bölünür. Euro fiyatı yaklaşık çevrildi, kontrol et.`), num('İşçilik (dakika)', 'dk', `Boşsa ${a.hazirlik} dakika.`), num('Kâr (%)', 'kar', `Boşsa %${a.kar}.`), num('Fiyatı ben yazayım (TL)', 'elle', 'Boşsa motor hesaplar.')))), h('div', { class: 'stack' }, kutu)),
    aciklama, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: kayit(true) }, 'Yayınla'), h('button', { type: 'button', class: 'btn line', onclick: kayit(false) }, 'Taslak kaydet')));
  fiyat(); fotoCiz(); zeminCiz(); kimCiz(); tab('form');
}

// ---------- Ayarlar ----------
function ayar() {
  const a = structuredClone(veri.ayar), sayi = (v) => Number(String(v).trim().replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) || 0;
  const num = (lbl, k, not) => h('label', {}, lbl, h('input', { inputMode: 'decimal', value: String(a[k]).replace('.', ','), name: k, oninput: (e) => { a[k] = sayi(e.target.value); } }), not && h('small', {}, not));
  const tablo = (l, alan, birim) => { const kutu = h('div', { class: 'rowset' }), ciz = () => kutu.replaceChildren(...l.map((x) => h('div', {}, h('input', { value: x.ad, maxLength: 40, 'aria-label': 'Ad', oninput: (e) => { x.ad = e.target.value; } }), h('input', { value: String(x[alan]).replace('.', ','), inputMode: 'decimal', 'aria-label': birim, oninput: (e) => { x[alan] = sayi(e.target.value); } }), btn('Sil', () => { if (l.length > 1 || alan === 'fiyat') { l.splice(l.indexOf(x), 1); ciz(); } }))), btn('Ekle', () => { l.push({ id: `x${Date.now().toString(36)}`, ad: '', [alan]: 0 }); ciz(); kutu.querySelector('div:last-of-type input').focus(); })); ciz(); return kutu; };
  koyIc($('ayar'), h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Ayarlar'), h('p', { class: 'soft' }, 'Buradaki rakamlar benim tahminim. Kendi rakamlarını yaz. Kaydedince bütün ürünlerin fiyatı yeniden hesaplanır.'))), mesaj,
    h('div', { class: 'two' }, h('div', { class: 'stack' },
      h('div', { class: 'box' }, h('h2', {}, 'Filament (1 kilosu kaç TL)'), tablo(a.malzeme, 'kg', 'Kilo fiyatı')), h('div', { class: 'box' }, h('h2', {}, 'Ek malzeme (tanesi kaç TL)'), tablo(a.ek, 'fiyat', 'Tane fiyatı')),
      h('div', { class: 'box' }, h('h2', {}, 'Makine'), h('div', { class: 'g2' }, num('Yazıcının fiyatı (TL)', 'makineFiyat'), num('Kaç saat çalışır', 'makineOmur', 'Ömrü boyunca'), num('Bakım (saat başı TL)', 'bakim', 'Nozul, tabla, yağ'), num('Ortalama güç (watt)', 'watt'), num('Elektrik (kWh, TL)', 'elektrik', 'Faturandan bak'), num('Bozulan baskı payı (%)', 'fire')))),
      h('div', { class: 'stack' }, h('div', { class: 'box' }, h('h2', {}, 'Emek ve kâr'), num('İşçilik (saat başı TL)', 'iscilik'), num('Ürün başına işçilik (dakika)', 'hazirlik', 'Söküm, temizlik, paketleme'), num('Kâr (%)', 'kar', 'Maliyetin üstüne eklenir'), num('En düşük fiyat (TL)', 'enAz', 'Hiçbir ürün bunun altına inmez'), num('Model ücreti kaç satışa bölünsün', 'modelBol')),
        h('div', { class: 'box' }, h('h2', {}, 'Instagram'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: a.paylas, onchange: (e) => { a.paylas = e.target.checked; } }), 'Her gün kendiliğinden paylaş'), num('Paylaşım saati', 'saat', '0 ile 23 arası. Saat başından sonraki ilk dakikalarda çıkar.')),
        h('div', { class: 'box' }, h('h2', {}, 'Sitede görünenler'), h('label', {}, 'WhatsApp numarası', h('input', { type: 'tel', name: 'whatsapp', value: a.whatsapp ? `+${a.whatsapp}` : '', placeholder: '05xx xxx xx xx', oninput: (e) => { a.whatsapp = e.target.value; } }), h('small', {}, 'Herkes görür. Yazarsan ürünlerde WhatsApp düğmesi çıkar.')), num('Kaç iş gününde kargoya verirsin?', 'kargoGun', 'Ürün sayfasında tarih olarak yazar. 0 yazarsan tarih görünmez.')),
        h('div', { class: 'box' }, h('h2', {}, 'Satış'), num('Paket (TL)', 'paket'), num('Kargo (TL)', 'kargo', 'Fiyata eklenir ve sitede “Kargo ücretsiz” yazar. Müşteri ayrıca ödüyorsa 0 bırak'), num('Shopier komisyonu (%)', 'komisyon', 'KDV dahil. Shopier panelinden kontrol et'), num('Satış başına sabit kesinti (TL)', 'sabit'), num('Diğer kesinti (%)', 'kesinti', 'Mesela banka stopajı'), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: a.ornek, onchange: (e) => { a.ornek = e.target.checked; } }), 'Örnek ürünleri sitede göster')))),
    h('div', { class: 'row' }, btn('Kaydet', (e) => dene(e.target, async () => { veri.ayar = (await api('admin/ayar', a)).ayar; ayar(); soyle('Kaydedildi. Fiyatlar güncellendi.'); mesaj.scrollIntoView({ block: 'center' }); }), false), btn('Çıkış yap', async () => { await api('admin/logout', {}).catch(() => {}); show(false); })));
}

const CIZ = { trend, cizim, urun: urunler, ayar, paylasim };
function tab(name) { soyle(''); for (const s of ['trend', 'cizim', 'urun', 'form', 'paylasim', 'ayar']) $(s).hidden = s !== name; document.querySelectorAll('header nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === name)); CIZ[name]?.(); scrollTo(0, 0); }
document.querySelectorAll('header nav button').forEach((b) => b.addEventListener('click', () => tab(b.dataset.tab)));
async function yenile() { const s = mesaj.textContent; veri = await api('admin/all'); for (const k of Object.keys(CIZ)) if (k !== 'paylasim' && !$(k).hidden) CIZ[k](); if (s) mesaj.textContent = s; yazilar(); }
async function start() { veri = await api('admin/all'); show(true); tab('trend'); yazilar(); }
$('login').addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target, b = f.querySelector('button'), m = f.querySelector('.msg'); b.disabled = true; m.textContent = ''; try { await api('login', { password: f.password.value }); f.reset(); await start(); } catch (err) { m.textContent = err.message; } b.disabled = false; });
start().catch((e) => { show(false); if (!/Oturum/.test(e.message)) $('login').querySelector('.msg').textContent = e.message; });
