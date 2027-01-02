// Ürün sayfasının yazıları ve fotoğraf çekiminin bilgileri: modelin kendi sayfası ve fotoğrafları okunur, her ürün için bir kez yapılır.
import { b64, bilgiSor } from './gemini.js';
import { thingiverse } from './thingiverse.js';
const parse = (s, yok = {}) => { try { return JSON.parse(s); } catch { return yok; } };
const t = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const mimeBul = (d) => (d[0] === 0x89 ? 'image/png' : d[0] === 0x52 ? 'image/webp' : 'image/jpeg');
export async function resimAl(fetcher, adres, max = 2e6) { try { const c = await fetcher(adres, { signal: AbortSignal.timeout(15000) }); if (!c.ok || Number(c.headers.get('content-length') || 0) > max) return null; const d = new Uint8Array(await c.arrayBuffer()); return d.length && d.length <= max ? { veri: b64(d), mime: mimeBul(d) } : null; } catch { return null; } }
// Tasarımcının resmi yalnızca değiştirmeye izin veren lisanslarda örnek olarak kullanılır
export const ornekOlur = (tur, lisans) => ['isim', 'serbest'].includes(tur) && !/no.?deriv|(^|[^a-z])nd([^a-z]|$)/i.test(lisans || '');
export function bilgiOku(b) {
  return { s: 1, uzun: String(b?.uzun ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 1500), ozellik: (Array.isArray(b?.ozellik) ? b.ozellik : []).map((x) => t(x, 120)).filter(Boolean).slice(0, 8), kutuda: t(b?.kutuda, 300) };
}
export const urunYaz = async (env, id, fn) => { const r = await env.DB.prepare('SELECT veri FROM urun WHERE id = ?').bind(id).first(); if (!r) return null; const u = parse(r.veri); fn(u); await env.DB.prepare('UPDATE urun SET veri = ? WHERE id = ?').bind(JSON.stringify(u), id).run(); return u; };
// Yapay fotoğrafları eskitir: yenisi gelince kaldırılır. Paylaşılmamış Instagram fotoğrafları da yeniden sıraya girer.
export const eskit = (u) => { u.aiDen = 0; for (const f of u.foto || []) if (f.ai) f.eski = true; };
export async function planiYenile(env, id) {
  const l = (await env.DB.prepare("SELECT id, foto FROM paylasim WHERE urun = ? AND durum IN ('hazir', 'supheli')").bind(id).all()).results;
  for (const p of l) { await env.DB.prepare("UPDATE paylasim SET durum = 'bekliyor', foto = '', nott = '' WHERE id = ?").bind(p.id).run(); if (p.foto) await env.FOTO.delete(p.foto); }
}
export async function bilgiYap(env, id, yz, { fetcher = fetch } = {}) {
  const r = await env.DB.prepare('SELECT veri FROM urun WHERE id = ?').bind(id).first(); if (!r) return null;
  const u = parse(r.veri), adres = [u.kaynak?.url, u.aday].find((x) => /thingiverse\.com\/thing:\d+/.test(x || '')); let m = null;
  if (adres && env.THINGIVERSE_ANAHTAR) m = await thingiverse(env, fetcher).model(adres).catch((e) => { console.warn('bilgi', e.message); return null; });
  const ornek = m && ornekOlur(u.kaynak?.tur, m.lisans) ? m.resim : u.ornek || [], veri = JSON.stringify({ ad: u.ad, kisa: u.not, olcu: u.olcu, baslik: m?.ad || '', aciklama: t(m?.anlatim, 2500), parcali: !!u.parcali });
  let o = null, gordu = false;
  if (env.GEMINI_ANAHTAR) {
    const k = u.ref || (u.foto?.find((f) => f.saydam) || u.foto?.find((f) => !f.ai))?.k, d = k && await env.FOTO.get(k, 'arrayBuffer'), bizim = d && { veri: b64(d), mime: k.endsWith('webp') ? 'image/webp' : 'image/jpeg' }, onun = (await Promise.all(ornek.slice(0, 2).map((x) => resimAl(fetcher, x)))).filter(Boolean);
    o = await bilgiSor(env, fetcher, veri, bizim, onun).catch(() => null); gordu = !!(o && bizim && onun.length);
  }
  o ||= await yz(veri); if (!o?.uzun) throw new Error('bilgi');
  let yeniden = false;
  const son = await urunYaz(env, id, (x) => {
    x.bilgi = bilgiOku(o); x.ornek = ornek.slice(0, 3); x.renkler ||= t(o.renkler, 300); x.kullanim ||= t(o.sahne, 400);
    // Dosyadaki parçalar tabla üstünde diziliyse bizim çizimimiz ürünün bitmiş hali değildir
    if (gordu && o.ayri === true && !x.parcali) { x.parcali = true; x.olcu = ''; for (const f of x.foto || []) if (f.saydam) f.parca = true; }
    if ((x.parcali || x.renkler) && x.ornek.length && x.foto?.some((f) => f.ai && !f.eski)) { eskit(x); yeniden = true; }
  });
  if (yeniden || ((son?.parcali || son?.renkler) && son.ornek.length && !u.bilgi?.s)) await planiYenile(env, id);
  return son;
}
// Saat başı birkaç ürün; panel açılınca panel de kalanları yaptırır
export async function bilgiEksik(env, yz, n, secenek) { for (const r of (await env.DB.prepare('SELECT id, veri FROM urun ORDER BY yayin DESC, id DESC LIMIT 300').all()).results.filter((x) => !parse(x.veri).bilgi?.s).slice(0, n)) await bilgiYap(env, r.id, yz, secenek).catch((e) => console.warn('bilgi', r.id, e.message)); }
