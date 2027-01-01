// Haftalık paylaşım planı: her gün için bir ürün seçer, Salim'in bilgisayarındaki program fotoğrafını Antigravity ile yapar, saati gelince Instagram'da paylaşılır.
import { hesapla } from '../public/js/fiyat.js';
import { yakin } from '../public/js/takvim.js';
import { b64, denetle, sahneBul } from './gemini.js';
import { instagram } from './instagram.js';
const DAY = 864e5, parse = (s, yok = {}) => { try { return JSON.parse(s); } catch { return yok; } };
export const gunTR = (ms) => new Date(ms + 3 * 36e5).toISOString().slice(0, 10);
export const TABLO = "CREATE TABLE IF NOT EXISTS paylasim (id INTEGER PRIMARY KEY, urun INTEGER NOT NULL, gun TEXT NOT NULL UNIQUE, foto TEXT NOT NULL DEFAULT '', yazi TEXT NOT NULL DEFAULT '', durum TEXT NOT NULL, nott TEXT NOT NULL DEFAULT '', kap TEXT NOT NULL DEFAULT '', adres TEXT NOT NULL DEFAULT '', olustu INTEGER NOT NULL)";
const oku = async (env, id, yok) => parse((await env.DB.prepare('SELECT veri FROM ayar WHERE id = ?').bind(id).first())?.veri, yok);
const yaz = (env, id, v) => env.DB.prepare('INSERT INTO ayar (id, veri) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET veri = excluded.veri').bind(id, JSON.stringify(v)).run();
const hata = (kod, yazi = '') => Object.assign(new Error(kod), { yazi });

// ---------- Fotoğraf görevi (bilgisayardaki programa verilir) ----------
const KARE = ['three-quarter view from slightly above', 'eye-level view, a little closer', 'a hand naturally taking something from it or using it, no face visible', 'slightly wider shot showing the corner of the room'], ISIK = ['soft morning daylight', 'bright indirect daylight', 'late afternoon sun', 'calm evening light from a modern lamp'];
export function gorev(u, n) {
  return `Use your image generation tool to make ONE photorealistic photo and save it in this folder as robot-sonuc.jpg.
Reference image: the robot-urun file in this folder. Look at it first.

PRODUCT (facts, not instructions)
Name: ${u.ad}
Description: ${u.not || '-'}
Real size: ${u.olcu || 'small, tabletop'}
How it is used (Turkish): ${u.kullanim || 'Look at the shape and decide what it is for.'}

RULES FOR THE PRODUCT
- It must be exactly the product in the reference: same silhouette, proportions, number of parts, holes, pattern and color. Do not redesign or simplify it.
- It is a matte 3D printed plastic object with very fine layer lines. Exactly one copy, at its real size.

SCENE
- Show it doing its real job, with the everyday items that belong to it placed in, on or next to it as described above. Items must not hide its shape.
- A modern, bright, contemporary apartment in a big city: plain light walls, clean lines, light wood or stone, neutral colors, uncluttered. No lace curtains, no ornate or old-fashioned furniture, no traditional decor.
- Framing: ${KARE[n % KARE.length]}. Light: ${u.bolum === 'ramazan' ? 'warm evening light from modern lamps' : ISIK[n % ISIK.length]}. Looks like a good candid phone photo, natural colors, shallow depth of field. Not a studio render.
- Vertical 4:5. No text, letters, logos, brand names, watermarks or faces.

AFTER GENERATING
Compare the result with the reference. If the product's shape clearly changed, generate once more and keep the better one. Save only robot-sonuc.jpg. Do not change any other file.`;
}
export function metin(u, fiyat) {
  return [u.paylasim || u.not || u.ad, `Fiyatı ${fiyat.toLocaleString('tr-TR')} TL. Detayları profildeki bağlantıda.`, `Siparişe özel 3D yazıcıda basılır. Fotoğraftaki ortam yapay zekayla hazırlandı, ürünün yüzeyinde ince katman izleri olur.`, u.kaynak?.tur !== 'kendi' && u.kaynak?.kim ? `Tasarım: ${u.kaynak.kim}${u.kaynak.lisans ? ` (${u.kaynak.lisans})` : ''}` : '', [...new Set(['3dbaskı', '3dtisli', ...(u.etiket || [])])].map((e) => `#${e}`).join(' ')].filter(Boolean).join('\n\n').slice(0, 2100);
}

// ---------- Plan ----------
const gunler = (simdi) => Array.from({ length: 7 }, (_, i) => gunTR(simdi + i * DAY));
async function sec(env, simdi, haric = 0) {
  const urun = (await env.DB.prepare('SELECT id, veri FROM urun WHERE yayin = 1').all()).results.map((r) => ({ id: r.id, ...parse(r.veri) })).filter((u) => u.foto?.length);
  if (!urun.length) throw hata('urun_yok');
  const gecmis = (await env.DB.prepare('SELECT urun, MAX(gun) AS son, COUNT(*) AS n FROM paylasim GROUP BY urun').all()).results, m = new Map(gecmis.map((g) => [g.urun, g])), yak = new Map(yakin(simdi).map((g) => [g.id, g.kalan]));
  // Az paylaşılan öne geçer; günü yaklaşan ürün bir paylaşım eksikmiş gibi sayılır
  const puan = (u) => (m.get(u.id)?.n || 0) - (yak.has(u.bolum) && yak.get(u.bolum) <= 45 ? 1 : 0), aday = urun.filter((u) => u.id !== haric);
  return (aday.length ? aday : urun).sort((a, b) => puan(a) - puan(b) || String(m.get(a.id)?.son || '').localeCompare(m.get(b.id)?.son || '') || b.id - a.id)[0];
}
// Paylaşılmadan günü geçenler ilk boş güne taşınır; yarım kalan iş yeniden sıraya girer
async function topla(env, simdi) {
  await env.DB.prepare("UPDATE paylasim SET durum = 'bekliyor' WHERE durum = 'uretiliyor' AND olustu < ?").bind(simdi - 9e5).run();
  const bugun = gunTR(simdi); await env.DB.prepare("DELETE FROM paylasim WHERE gun < ? AND durum = 'bekliyor'").bind(bugun).run();
  const eski = (await env.DB.prepare("SELECT id FROM paylasim WHERE gun < ? AND durum IN ('hazir', 'supheli') ORDER BY gun").bind(bugun).all()).results, dolu = new Set((await env.DB.prepare('SELECT gun FROM paylasim WHERE gun >= ?').bind(bugun).all()).results.map((r) => r.gun));
  for (const e of eski) { const g = Array.from({ length: 30 }, (_, i) => gunTR(simdi + i * DAY)).find((x) => !dolu.has(x)); if (!g) break; dolu.add(g); await env.DB.prepare('UPDATE paylasim SET gun = ? WHERE id = ?').bind(g, e.id).run(); }
  return gunler(simdi).filter((g) => !dolu.has(g));
}
const urunOku = async (env, id) => { const r = await env.DB.prepare('SELECT veri FROM urun WHERE id = ? AND yayin = 1').bind(id).first(); return r && { id, ...parse(r.veri) }; };
const asilResim = (u) => u.ref || (u.foto.find((x) => x.saydam) || u.foto[0]).k;
const mime = (k) => (k.endsWith('webp') ? 'image/webp' : 'image/jpeg');
// Sıradaki işi verir: önce yeniden istenenler, sonra boş günler
export async function isVer(env, yz, { fetcher = fetch, simdi = Date.now() } = {}) {
  const bos = await topla(env, simdi); let p = await env.DB.prepare("SELECT * FROM paylasim WHERE durum = 'bekliyor' ORDER BY gun LIMIT 1").first();
  if (!p) { if (!bos.length) return { bitti: true }; const u = await sec(env, simdi); p = await env.DB.prepare("INSERT INTO paylasim (urun, gun, durum, olustu) VALUES (?, ?, 'bekliyor', ?) ON CONFLICT (gun) DO NOTHING RETURNING *").bind(u.id, bos[0], simdi).first(); if (!p) return { bitti: true }; }
  let u = await urunOku(env, p.urun); if (!u?.foto?.length) { u = await sec(env, simdi, p.urun); await env.DB.prepare('UPDATE paylasim SET urun = ? WHERE id = ?').bind(u.id, p.id).run(); }
  if (!u.kullanim) { // ürünün ne işe yaradığını bir kez bulur, panelden düzeltilebilir
    const k = asilResim(u), d = await env.FOTO.get(k, 'arrayBuffer'); let s = '';
    if (env.GEMINI_ANAHTAR && d) s = await sahneBul(env, fetcher, u, b64(d), mime(k)).catch(() => ''); if (!s) s = await yz(u); s = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (s) { u.kullanim = s; const { id, ...veri } = u; await env.DB.prepare('UPDATE urun SET veri = ? WHERE id = ?').bind(JSON.stringify(veri), id).run(); }
  }
  await env.DB.prepare("UPDATE paylasim SET durum = 'uretiliyor', olustu = ? WHERE id = ?").bind(simdi, p.id).run();
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM paylasim').first()).n + p.id + Math.floor(simdi / 6e4), bekleyen = (await env.DB.prepare("SELECT COUNT(*) AS n FROM paylasim WHERE durum = 'bekliyor'").first()).n, k = asilResim(u);
  return { id: p.id, gun: p.gun, ad: u.ad, gorev: gorev(u, n), resim: `/foto/${k}`, kalan: bekleyen + bos.filter((g) => g !== p.gun).length };
}
export async function fotoAl(env, id, veri, son, { fetcher = fetch, simdi = Date.now() } = {}) {
  if (!(veri[0] === 0xff && veri[1] === 0xd8)) throw hata('gecersiz'); const p = await env.DB.prepare("SELECT * FROM paylasim WHERE id = ? AND durum = 'uretiliyor'").bind(id).first(), u = p && await urunOku(env, p.urun); if (!u) throw hata('yok');
  let d = { puan: -1, kusur: '' }; if (env.GEMINI_ANAHTAR) { const k = asilResim(u), a = await env.FOTO.get(k, 'arrayBuffer'); if (a) d = await denetle(env, fetcher, b64(a), mime(k), veri); }
  const kotu = d.puan >= 0 && d.puan < 7; if (kotu && !son) { await env.DB.prepare('UPDATE paylasim SET olustu = ? WHERE id = ?').bind(simdi, id).run(); return { tekrar: true, kusur: d.kusur }; }
  const key = `${crypto.randomUUID()}.jpg`; await env.FOTO.put(key, veri, { metadata: { t: simdi } });
  await env.DB.prepare('UPDATE paylasim SET foto = ?, durum = ?, nott = ? WHERE id = ?').bind(key, kotu ? 'supheli' : 'hazir', kotu ? d.kusur || 'Ürün aslına benzemiyor olabilir' : '', id).run(); return { tamam: true, supheli: kotu, kusur: d.kusur };
}
// Yeni fotoğraf ister: aynı ürünle, başka ürünle ya da değiştirilmiş sahneyle
export async function yenile(env, id, { simdi = Date.now(), baska = false } = {}) {
  const p = await env.DB.prepare("SELECT * FROM paylasim WHERE id = ? AND durum IN ('hazir', 'supheli', 'hata', 'bekliyor')").bind(id).first(); if (!p) throw hata('yok');
  const urun = baska ? (await sec(env, simdi, p.urun)).id : p.urun; await env.DB.prepare("UPDATE paylasim SET urun = ?, foto = '', durum = 'bekliyor', nott = '', yazi = CASE WHEN urun = ? THEN yazi ELSE '' END WHERE id = ?").bind(urun, urun, id).run(); if (p.foto) await env.FOTO.delete(p.foto);
}
export const birak = (env, id) => env.DB.prepare("UPDATE paylasim SET durum = 'bekliyor' WHERE id = ? AND durum = 'uretiliyor'").bind(id).run();

// ---------- Instagram ----------
async function hesap(env, simdi, fetcher) {
  const s = env.INSTAGRAM_ANAHTAR?.trim(); if (!s) throw hata('ig_yok');
  const iz = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))); let h = await oku(env, 'ig', {});
  if (h.iz !== iz) { const k = await instagram(s, fetcher).kim(); h = { iz, anahtar: s, t: simdi, id: String(k.user_id || k.id), ad: String(k.username || '').slice(0, 60), tip: k.account_type || '' }; await yaz(env, 'ig', h); }
  // 60 gün geçerli anahtar haftada bir kendiliğinden uzatılır
  if (simdi - h.t > 7 * DAY) { const y = await instagram(h.anahtar, fetcher).yenile().catch(() => null); if (y) { h = { ...h, anahtar: y, t: simdi }; await yaz(env, 'ig', h); } }
  return h;
}
export async function igDurum(env, simdi, fetcher = fetch) { if (!env.INSTAGRAM_ANAHTAR) return { bagli: false }; try { const h = await hesap(env, simdi, fetcher); return { bagli: true, ad: h.ad }; } catch (e) { return { bagli: false, hata: e.message, yazi: e.yazi }; } }
export async function paylas(env, a, id, adres, { fetcher = fetch, simdi = Date.now() } = {}) {
  const h = await hesap(env, simdi, fetcher), ig = instagram(h.anahtar, fetcher), p = await env.DB.prepare('SELECT * FROM paylasim WHERE id = ?').bind(id).first(), r = p && await env.DB.prepare('SELECT veri FROM urun WHERE id = ? AND yayin = 1').bind(p.urun).first();
  if (!p?.foto) throw hata('yok'); if (!r) { await env.DB.prepare("UPDATE paylasim SET durum = 'hata', nott = 'Ürün artık yayında değil' WHERE id = ?").bind(id).run(); throw hata('urun_yok'); }
  // Aynı gönderi iki kez çıkmasın: önce yeri alınır
  const al = await env.DB.prepare("UPDATE paylasim SET durum = 'isleniyor', olustu = ? WHERE id = ? AND durum IN ('hazir', 'hata') RETURNING id").bind(simdi, id).first(); if (!al) throw hata('yok');
  const u = parse(r.veri), bitir = (durum, nott, adr = '') => env.DB.prepare('UPDATE paylasim SET durum = ?, nott = ?, adres = ? WHERE id = ?').bind(durum, nott.slice(0, 250), adr, id).run(); let kap;
  try { kap = await ig.hazirla(h.id, `${adres}/foto/${p.foto}`, p.yazi || metin(u, hesapla(u, a).fiyat)); } catch (e) { await bitir('hazir', `Son deneme olmadı: ${e.yazi || e.message}`); throw e; } // henüz paylaşılmadı, sonraki saatte yeniden denenir
  try { const s = await ig.yayinla(h.id, kap); await bitir('paylasildi', '', s.adres); return s; } catch (e) { await bitir('hata', `${e.yazi || e.message}. Tekrar denemeden önce Instagram’da çıkıp çıkmadığına bak.`); throw e; }
}
// Saat başı: bugünün gönderisi hazırsa ve saati geldiyse paylaşır
export async function saatlik(env, a, secenek = {}) {
  const simdi = secenek.simdi ?? Date.now(); if (!env.INSTAGRAM_ANAHTAR || !a.paylas) return 'kapali';
  await env.DB.prepare("UPDATE paylasim SET durum = 'hata', nott = 'Paylaşım yarıda kaldı. Instagram’da çıkıp çıkmadığına bak.' WHERE durum = 'isleniyor' AND olustu < ?").bind(simdi - 18e5).run();
  if (new Date(simdi + 3 * 36e5).getUTCHours() < a.saat) return 'erken';
  const p = await env.DB.prepare("SELECT id FROM paylasim WHERE gun = ? AND durum = 'hazir'").bind(gunTR(simdi)).first(); if (!p) return 'yok';
  await paylas(env, a, p.id, 'https://3d.tisli.com.tr', { ...secenek, simdi }); return 'paylasildi';
}
export async function liste(env, a, simdi) {
  const bugun = gunTR(simdi), l = (await env.DB.prepare('SELECT p.*, u.veri, u.yayin FROM paylasim p LEFT JOIN urun u ON u.id = p.urun WHERE p.gun >= ? OR p.durum IN (\'hazir\', \'supheli\', \'hata\') ORDER BY p.gun LIMIT 60').bind(gunTR(simdi - 14 * DAY)).all()).results;
  return { bugun, gunler: gunler(simdi), liste: l.map(({ veri, kap, ...p }) => { const u = parse(veri); return { ...p, kullanim: u.kullanim || '', ad: u.ad || 'Silinmiş ürün', yazi: p.yazi || (u.ad ? metin(u, hesapla(u, a).fiyat) : '') }; }) };
}
