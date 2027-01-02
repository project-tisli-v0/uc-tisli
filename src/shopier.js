// Shopier'in resmi bağlantısı (kişisel erişim anahtarı). Ürün ekler; fiyat güncellemeye bazı hesaplarda izin vermiyor.
import { hesapla } from '../public/js/fiyat.js';
import { urunYaz } from './bilgi.js';
const parse = (s, yok = {}) => { try { return JSON.parse(s); } catch { return yok; } };
const hata = (kod, yazi = '') => Object.assign(new Error(kod), { yazi });
const anahtar = (env) => String(env.SHOPIER_ANAHTAR || '').replace(/^[\s"']*Bearer\s+/i, '').replace(/[\s"'\u200b\ufeff]/g, '');
const tek = (s, max) => String(s || '').replace(/[<>]/g, '').replace(/&/g, 've').replace(/\s+/g, ' ').trim().slice(0, max);
async function sor(env, fetcher, method, yol, govde) {
  const k = anahtar(env); if (!k) throw hata('shopier_yok'); if (/[^\x21-\x7e]/.test(k)) throw hata('shopier_anahtar'); let r, s;
  try { r = await fetcher(`https://api.shopier.com/v1/${yol}`, { method, headers: { accept: 'application/json', authorization: `Bearer ${k}`, 'user-agent': '3D-TISLI/1.0 (+https://3d.tisli.com.tr)', ...(govde && { 'content-type': 'application/json' }) }, body: govde && JSON.stringify(govde), signal: AbortSignal.timeout(30000) }); s = await r.text(); } catch { throw hata('shopier_belirsiz'); }
  const j = parse(s, null); if (r.ok) return j;
  const dedi = String(j?.message || j?.error?.message || (typeof j?.error === 'string' ? j.error : '') || (j ? JSON.stringify(j) : s.replace(/<[^>]*>/g, ' '))).replace(/\s+/g, ' ').split(k).join('***').trim().slice(0, 200); console.error('shopier', method, r.status, dedi);
  throw hata(r.status === 401 ? 'shopier_anahtar' : r.status === 403 ? 'shopier_izin' : r.status === 429 ? 'shopier_yavas' : r.status >= 500 ? 'shopier_belirsiz' : 'shopier', `${r.status}${dedi ? `: ${dedi}` : ''}`);
}
const fotolar = (u) => { const l = (u.foto || []).filter((f) => !f.parca && !f.eski); return [...l.filter((f) => !f.saydam && f.k.endsWith('.jpg')), ...l.filter((f) => !f.saydam && !f.k.endsWith('.jpg'))].slice(0, 5); };
// Sonradan değiştirilemeyebileceği için kendiliğinden eklemede bütün fotoğrafların çıkması beklenir
export const shopierHazir = (u) => { const l = fotolar(u); return l.some((f) => !f.ai) || ['sahne', 'sade', 'yakin'].every((c) => l.some((f) => (f.c || 'sahne') === c)); };
const fiyati = (fiyat, a) => ({ price: fiyat.toFixed(2), ...(a.kargo > 0 && { shippingPrice: '0.00' }) });
export function shopierGovde(u, a, adres) {
  const t = u.kaynak?.tur !== 'kendi' && u.kaynak?.kim ? ` Tasarım: ${u.kaynak.kim}${u.kaynak.lisans ? ` (${u.kaynak.lisans})` : ''}.` : '', b = u.bilgi || {}, noktali = (s) => (/[.!?]$/.test(s) ? s : `${s}.`);
  const aciklama = [b.uzun || u.not, b.ozellik?.length && `Özellikler: ${b.ozellik.map((x) => x.replace(/\.$/, '')).join(', ')}.`, u.olcu && `Ölçü: ${u.olcu}.`, `Malzeme: ${a.malzeme.find((m) => m.id === u.malzeme)?.ad || 'PLA'}.`, b.kutuda && `Kutuda: ${noktali(b.kutuda)}`, 'Siparişe özel 3D yazıcıda basılır, yüzeyinde ince katman izleri olur. Fotoğraftaki ortam temsilidir, yanındaki eşyalar ürüne dahil değildir.'].filter(Boolean).join(' ');
  return { title: tek(u.ad, 80), description: tek(aciklama, 1800) + tek(t, 200).replace(/^(?=.)/, ' '), type: 'physical', media: fotolar(u).map((f, i) => ({ type: 'image', url: `${adres}/foto/${f.k}`, placement: i + 1 })), priceData: { currency: 'TRY', ...fiyati(hesapla(u, a).fiyat, a) }, shippingPayer: a.kargo > 0 ? 'sellerPays' : 'buyerPays', stockQuantity: 20, ...(a.kargoGun > 0 && a.kargoGun <= 3 && { dispatchDuration: a.kargoGun }) };
}
const urun = async (env, id) => { const r = await env.DB.prepare('SELECT veri, yayin FROM urun WHERE id = ?').bind(id).first(); if (!r) throw hata('yok'); if (!r.yayin) throw hata('shopier_taslak'); return parse(r.veri); };
export async function shopierEkle(env, a, id, adres, { fetcher = fetch, simdi = Date.now() } = {}) {
  const u = await urun(env, id); if (u.shopier) throw hata('shopier_var'); if (!fotolar(u).length) throw hata('shopier_foto'); if (!anahtar(env)) throw hata('shopier_yok');
  // Aynı ürün iki kez açılmasın: önce yeri alınır
  const al = await env.DB.prepare("UPDATE urun SET veri = json_set(veri, '$.shopierIs', ?) WHERE id = ? AND COALESCE(json_extract(veri, '$.shopierIs'), 0) < ? RETURNING id").bind(simdi, id, simdi - 12e4).first(); if (!al) throw hata('shopier_suruyor');
  try {
    const p = await sor(env, fetcher, 'POST', 'products', shopierGovde(u, a, adres)), q = p?.data || p, no = String(q?.id || ''), url = /^https:\/\/([a-z0-9-]+\.)*shopier\.com\//.test(q?.url || '') ? q.url : no ? `https://www.shopier.com/${encodeURIComponent(no)}` : ''; if (!url) throw hata('shopier_belirsiz');
    await urunYaz(env, id, (x) => { x.shopier = url; x.shopierNo = no; x.shopierFiyat = hesapla(u, a).fiyat; delete x.shopierIs; delete x.shopierHata; }); return { url };
  } catch (e) { await urunYaz(env, id, (x) => { delete x.shopierIs; x.shopierHata = e.message; }); throw e; }
}
export async function shopierFiyat(env, a, id, { fetcher = fetch } = {}) {
  const u = await urun(env, id); if (!u.shopierNo) throw hata('yok'); const f = hesapla(u, a).fiyat;
  await sor(env, fetcher, 'PUT', `products/${encodeURIComponent(u.shopierNo)}`, { priceData: { price: f.toFixed(2) } }); await urunYaz(env, id, (x) => { x.shopierFiyat = f; }); return { fiyat: f };
}
// Saat başı en çok iki ürün. Bir kez hata veren ürün kendiliğinden tekrar denenmez, panelde söylenir.
export async function shopierSira(env, a, adres, secenek) {
  if (!anahtar(env) || !a.shopierOto) return 0; let n = 0;
  for (const r of (await env.DB.prepare('SELECT id, veri FROM urun WHERE yayin = 1 ORDER BY sira DESC LIMIT 300').all()).results) { const u = parse(r.veri); if (u.shopier || u.shopierHata || !u.bilgi?.s || !shopierHazir(u)) continue; try { await shopierEkle(env, a, r.id, adres, secenek); } catch (e) { console.warn('shopier', r.id, e.message); if (/anahtar|izin|yavas/.test(e.message)) { if (e.message === 'shopier_yavas') await urunYaz(env, r.id, (x) => { delete x.shopierHata; }); break; } } if (++n >= 2) break; }
  return n;
}
