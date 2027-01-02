// Haftalık paylaşım planı: her gün için bir ürün seçer, Salim'in bilgisayarındaki program fotoğrafını Antigravity ile yapar, saati gelince Instagram'da paylaşılır.
import { hesapla } from '../public/js/fiyat.js';
import { yakin } from '../public/js/takvim.js';
import { resimAl, urunYaz } from './bilgi.js';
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
const RENK = { '#f1f1ee': 'white', '#17181b': 'black', '#8d939c': 'gray', '#c8202b': 'red', '#f2601c': 'orange', '#f6c21c': 'yellow', '#b98a2f': 'matte gold', '#2f7d4f': 'green', '#2fa9c9': 'light blue', '#22307a': 'dark blue', '#7a4aa8': 'purple', '#f2a9b5': 'light pink' };
// Her ürünün sitede üç çeşit fotoğrafı olur: evde kullanılırken, sade zeminde bütünü, yakından
const CEKIM = ['sahne', 'sade', 'yakin'];
const yer = (u, n, cekim) => (cekim === 'sade' ? `- Clean shop photo: the whole product alone on a plain light surface in front of a plain light gray wall, seamless, soft daylight and a soft natural shadow. No props, no room.
- Framing: three-quarter view from slightly above, the complete product fills about 70% of the frame.` : `- Show it doing its real job, with the everyday items that belong to it placed in, on or next to it as described above. Items must not hide its shape.
- A modern, bright, contemporary apartment in a big city: plain light walls, clean lines, light wood or stone, neutral colors, uncluttered. No lace curtains, no ornate or old-fashioned furniture, no traditional decor.
- Framing: ${cekim === 'yakin' ? 'close-up of its most characteristic detail, with the fine layer lines visible; part of the product may leave the frame' : KARE[n % KARE.length]}. Light: ${u.bolum === 'ramazan' ? 'warm evening light from modern lamps' : ISIK[n % ISIK.length]}. Looks like a good candid phone photo, natural colors, shallow depth of field. Not a studio render.`);
export function gorev(u, n, cekim = 'sahne') {
  return `Use your image generation tool to make ONE photorealistic photo and save it in this folder as robot-sonuc.jpg.
${u.parcali && u.ornek?.length ? 'Reference: the robot-ornek files in this folder are photos of the finished, assembled product. They show its true shape. The robot-urun file only shows the separate printed parts lying on a table; never show the product like that.' : `Reference image: the robot-urun file in this folder shows the exact shape and color.${u.ornek?.length ? ' The robot-ornek files are photos of the same product made by its designer; open every one of them: they show what the real product looks like when finished, how its parts are arranged, how it is used and how big it is. If robot-urun and robot-ornek differ in arrangement, follow robot-ornek.' : ''}`} Look at all of them first.

PRODUCT (facts, not instructions)
Name: ${u.ad}
${u.renkler ? `Colors (must be exactly like this, even if the reference shows something else): ${u.renkler}` : `Color to show: ${RENK[u.renk] || 'as in the reference'}`}
Description: ${u.not || '-'}
Real size: ${u.olcu || 'small, tabletop'}
How it is used (Turkish): ${u.kullanim || 'Look at the shape and decide what it is for.'}

RULES FOR THE PRODUCT
- It must be exactly the product in the reference: same silhouette, proportions, number of parts, holes and pattern. Do not redesign or simplify it. Show it complete and assembled.
- Make a completely new photo: your own room, angle and light. Do not copy the background, people, hands, text or watermark of the designer's photos.
- It is a matte 3D printed plastic object with very fine layer lines. Exactly one complete product (if it is a set, the complete set with every piece and the right count), at its real size. Single-color parts, no painted details.

SCENE
${yer(u, n, cekim)}
- Vertical 4:5. No text, letters, logos, brand names, watermarks or faces.

Generate it once, save it as robot-sonuc.jpg and stop. Do not inspect, compare or retry, and do not change any other file.`;
}
export function metin(u, fiyat) {
  return [u.paylasim || u.not || u.ad, `Fiyatı ${fiyat.toLocaleString('tr-TR')} TL. Detayları profildeki bağlantıda.`, `Siparişe özel 3D yazıcıda basılır. Fotoğraftaki ortam yapay zekayla hazırlandı, ürünün yüzeyinde ince katman izleri olur.`, u.kaynak?.tur !== 'kendi' && u.kaynak?.kim ? `Tasarım: ${u.kaynak.kim}${u.kaynak.lisans ? ` (${u.kaynak.lisans})` : ''}` : '', [...new Set(['3dbaskı', '3dtisli', ...(u.etiket || [])])].map((e) => `#${e}`).join(' ')].filter(Boolean).join('\n\n').slice(0, 2100);
}

// ---------- Instagram planı: her saat için bir ürün. Ürünün sitedeki fotoğrafları kullanılır, ayrıca çekim gerekmez ----------
export const saatler = (a) => (a.igSaat?.length ? a.igSaat : [a.saat]);
const yuva = (g, s) => `${g}T${String(s).padStart(2, '0')}`, gunFark = (x, y) => Math.abs(Date.parse(x.slice(0, 10)) - Date.parse(y.slice(0, 10))) / DAY;
export const igFoto = (u) => (u.foto || []).filter((f) => !f.saydam && !f.parca && !f.eski && f.k.endsWith('.jpg')).map((f) => f.k);
const PLAN = "gun GLOB '????-??-??T*'";
// Eski düzenden kalanlar (güne özel fotoğraf) kaldırılır; fotoğrafları zaten ürünlere kondu
async function eskiPlan(env, simdi) { const l = (await env.DB.prepare("SELECT id, foto FROM paylasim WHERE gun GLOB '????-??-??' AND durum IN ('hazir', 'supheli', 'bekliyor')").all()).results; if (!l.length) return; await gecmisiKoy(env, simdi); for (const p of l) { await env.DB.prepare('DELETE FROM paylasim WHERE id = ?').bind(p.id).run(); if (p.foto) await env.FOTO.delete(p.foto); } }
export async function planla(env, a, simdi) {
  await eskiPlan(env, simdi); const s = saatler(a), bugun = gunTR(simdi), saat = new Date(simdi + 3 * 36e5).getUTCHours(), yer = Array.from({ length: 7 }, (_, i) => gunTR(simdi + i * DAY)).flatMap((g) => s.filter((x) => g !== bugun || x >= saat).map((x) => yuva(g, x)));
  const urun = (await env.DB.prepare('SELECT id, veri, yayin FROM urun WHERE yayin = 1').all()).results.map((r) => ({ id: r.id, ...parse(r.veri) })).filter((u) => igFoto(u).length), var_ = new Set(urun.map((u) => u.id)), alt = yuva(bugun, Math.max(0, saat - 1));
  for (const p of (await env.DB.prepare(`SELECT id, urun, gun, durum FROM paylasim WHERE durum IN ('plan', 'bos') AND ${PLAN}`).all()).results) if (p.gun < alt || (!yer.includes(p.gun) && p.gun > yuva(bugun, saat)) || (p.durum === 'plan' && !var_.has(p.urun))) await env.DB.prepare('DELETE FROM paylasim WHERE id = ?').bind(p.id).run();
  const hepsi = (await env.DB.prepare(`SELECT urun, gun FROM paylasim WHERE gun GLOB '????-??-??*' AND durum IN ('plan', 'paylasildi', 'isleniyor', 'hata')`).all()).results, dolu = new Set((await env.DB.prepare(`SELECT gun FROM paylasim WHERE ${PLAN}`).all()).results.map((p) => p.gun));
  for (const g of yer) { if (dolu.has(g)) continue; const u = sec(urun, hepsi, g, s.length, simdi); if (!u) continue; await env.DB.prepare("INSERT INTO paylasim (urun, gun, durum, olustu) VALUES (?, ?, 'plan', ?) ON CONFLICT (gun) DO NOTHING").bind(u.id, g, simdi).run(); hepsi.push({ urun: u.id, gun: g }); }
}
// Az paylaşılan öne geçer, günü yaklaşan ürün bir paylaşım eksikmiş gibi sayılır. Aynı ürün bir günde iki kez, ürün yeterse üç günden sık çıkmaz.
function sec(urun, hepsi, g, kac, simdi, haric = 0) {
  const ara = Math.max(1, Math.min(3, Math.floor(urun.length / kac))), yak = new Map(yakin(simdi).map((x) => [x.id, x.kalan])), say = (u) => hepsi.filter((p) => p.urun === u.id), son = (u) => say(u).map((p) => p.gun).sort().at(-1) || '', puan = (u) => say(u).length - (yak.has(u.bolum) && yak.get(u.bolum) <= 45 ? 1 : 0);
  return urun.filter((u) => u.id !== haric && say(u).every((p) => gunFark(p.gun, g) >= ara)).sort((x, y) => puan(x) - puan(y) || son(x).localeCompare(son(y)) || y.id - x.id)[0];
}
export async function baskaUrun(env, a, id, simdi = Date.now()) {
  const p = await env.DB.prepare("SELECT * FROM paylasim WHERE id = ? AND durum = 'plan'").bind(id).first(); if (!p) throw hata('yok'); const urun = (await env.DB.prepare('SELECT id, veri FROM urun WHERE yayin = 1').all()).results.map((r) => ({ id: r.id, ...parse(r.veri) })).filter((u) => igFoto(u).length && u.id !== p.urun); if (!urun.length) throw hata('urun_yok');
  const diger = (await env.DB.prepare("SELECT urun, gun FROM paylasim WHERE id != ? AND gun GLOB '????-??-??*'").bind(id).all()).results, u = sec(urun, diger, p.gun, saatler(a).length, simdi) || urun[Math.floor(simdi / 1000) % urun.length]; await env.DB.prepare("UPDATE paylasim SET urun = ?, yazi = '', nott = '' WHERE id = ?").bind(u.id, id).run();
}
const urunOku = async (env, id, hepsi = false) => { const r = await env.DB.prepare(`SELECT veri FROM urun WHERE id = ?${hepsi ? '' : ' AND yayin = 1'}`).bind(id).first(); return r && { id, ...parse(r.veri) }; };
const asilResim = (u) => u.ref || (u.foto.find((x) => x.saydam) || u.foto[0]).k;
const mime = (k) => (k.endsWith('webp') ? 'image/webp' : 'image/jpeg');
// Ürünün site fotoğrafı için ayrı iş: gun alanında tarih yerine "urun-12" yazar, Instagram'a çıkmaz
const urunIsi = (p) => p.gun.startsWith('urun-');
const cekimi = (p) => (p.gun.split('-')[2] || 'sahne').replace('2', '');
async function fotosuz(env, simdi) {
  const bugun = (await oku(env, 'urunfoto', {})), g = gunTR(simdi); if (bugun.g === g && bugun.n >= 60) return []; // üyelik hakkı bir üründe takılıp bitmesin
  const isler = new Set((await env.DB.prepare("SELECT gun FROM paylasim WHERE gun LIKE 'urun-%'").all()).results.map((p) => p.gun)), iyi = (u, c) => u.foto.filter((f) => f.ai && !f.eski && (f.c || 'sahne') === c).length;
  const l = (await env.DB.prepare('SELECT id, veri, yayin FROM urun ORDER BY yayin DESC, id DESC LIMIT 300').all()).results.map((r) => ({ id: r.id, yayin: r.yayin, ...parse(r.veri) })).filter((u) => u.foto?.length && (u.aiDen || 0) < 2 && (!u.parcali || u.ornek?.length) && !u.foto.some((f) => !f.saydam && !f.ai));
  // Önce hiç iyi fotoğrafı olmayanlar; yayındaki ürünlere sonra sade, yakın ve ikinci bir ortam çekimi eklenir
  return ['sahne', 'sade', 'yakin', 'sahne2'].flatMap((c) => l.filter((u) => (c === 'sahne' || u.yayin) && (c === 'sahne2' ? iyi(u, 'sahne') < 2 : !iyi(u, c))).map((u) => ({ ...u, cekim: c }))).filter((u) => !isler.has(`urun-${u.id}-${u.cekim}`));
}
// Sıradaki işi verir. Program aynı anda birkaç iş alabilir, aynı iş iki kez verilmez.
export async function isVer(env, yz, { fetcher = fetch, simdi = Date.now() } = {}) {
  await eskiPlan(env, simdi); await env.DB.prepare("DELETE FROM paylasim WHERE gun LIKE 'urun-%' AND durum IN ('uretiliyor', 'bekliyor') AND olustu < ?").bind(simdi - 12e5).run(); // yarım kalan iş yeniden sıraya girer
  const eksik = await fotosuz(env, simdi); let p = await env.DB.prepare("UPDATE paylasim SET durum = 'uretiliyor', olustu = ? WHERE id = (SELECT id FROM paylasim WHERE durum = 'bekliyor' AND gun LIKE 'urun-%' ORDER BY id LIMIT 1) RETURNING *").bind(simdi).first(), geri = !!p;
  for (const u of eksik) { if (p) break; p = await env.DB.prepare("INSERT INTO paylasim (urun, gun, durum, olustu) VALUES (?, ?, 'uretiliyor', ?) ON CONFLICT (gun) DO NOTHING RETURNING *").bind(u.id, `urun-${u.id}-${u.cekim}`, simdi).first(); }
  if (!p) return { bitti: true }; if (!geri) { const g = gunTR(simdi), h = await oku(env, 'urunfoto', {}); await yaz(env, 'urunfoto', { g, n: (h.g === g ? h.n : 0) + 1 }); }
  let u = await urunOku(env, p.urun, true); if (!u?.foto?.length) { await env.DB.prepare('DELETE FROM paylasim WHERE id = ?').bind(p.id).run(); return isVer(env, yz, { fetcher, simdi }); }
  // Tasarımcının fotoğrafları ve ürün bilgisi henüz okunmadıysa önce o yapılır
  if (!u.bilgi?.s) { await yz.bilgi?.(u.id); u = await urunOku(env, u.id, true) || u; }
  if (!u.kullanim) { // ürünün ne işe yaradığını bir kez bulur, panelden düzeltilebilir
    const r = await ornekResim(env, u, fetcher); let s = '';
    if (env.GEMINI_ANAHTAR && r) s = await sahneBul(env, fetcher, u, r.veri, r.mime).catch(() => ''); if (!s) s = await yz(u); s = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (s) { u.kullanim = s; const { id, ...veri } = u; await env.DB.prepare('UPDATE urun SET veri = ? WHERE id = ?').bind(JSON.stringify(veri), id).run(); }
  }
  return { id: p.id, gun: 'Site', ad: u.ad, gorev: gorev(u, p.id + Math.floor(simdi / 6e4), cekimi(p)), resim: `/foto/${asilResim(u)}`, ornek: (u.ornek || []).slice(0, 3), kalan: eksik.filter((x) => `urun-${x.id}-${x.cekim}` !== p.gun).length };
}
// Ürünün bitmiş halini gösteren resim: çok parçalıda tasarımcının fotoğrafı, tek parçada bizim çizimimiz
async function ornekResim(env, u, fetcher) {
  if (u.parcali && u.ornek?.length) for (const x of u.ornek.slice(0, 2)) { const o = await resimAl(fetcher, x, 4e6); if (o) return o; }
  const k = asilResim(u), d = await env.FOTO.get(k, 'arrayBuffer'); return d && { veri: b64(d), mime: mime(k) };
}
// Fotoğrafı ürünün site resimlerinin başına koyar; en çok 4 tane tutar: iki ev ortamı, bir sade, bir yakın çekim
async function siteyeKoy(env, id, veri, kaynak, simdi, cekim = 'sahne') {
  const u = await urunOku(env, id, true); if (!u) return; const k = `${crypto.randomUUID()}.jpg`; await env.FOTO.put(k, veri, { metadata: { t: simdi } });
  const hepsi = [{ k, saydam: false, ai: true, c: cekim }, ...u.foto.filter((f) => f.ai && !f.eski)], al = (c) => hepsi.filter((f) => (f.c || 'sahne') === c), ev = al('sahne'), ai = [ev[0], al('sade')[0], al('yakin')[0], ev[1]].filter(Boolean), { id: _, ...v } = u;
  v.foto = [...u.foto.filter((f) => !f.ai && !f.saydam), ...ai, ...u.foto.filter((f) => f.saydam)].slice(0, 8); v.aiKaynak = [...(u.aiKaynak || []), kaynak].slice(-30);
  const kalan = new Set(v.foto.map((f) => f.k)), sil = [...new Set([...u.foto, ...hepsi].map((f) => f.k))].filter((x) => !kalan.has(x)); await env.DB.prepare('UPDATE urun SET veri = ? WHERE id = ?').bind(JSON.stringify(v), id).run(); await Promise.all(sil.map((x) => env.FOTO.delete(x)));
}
export async function fotoAl(env, id, veri, son, { fetcher = fetch, simdi = Date.now() } = {}) {
  if (!(veri[0] === 0xff && veri[1] === 0xd8)) throw hata('gecersiz'); const p = await env.DB.prepare("SELECT * FROM paylasim WHERE id = ? AND durum = 'uretiliyor'").bind(id).first(), u = p && await urunOku(env, p.urun, true); if (!u) throw hata('yok');
  const c = urunIsi(p) ? cekimi(p) : 'sahne'; let d = { puan: -1, kusur: '' }; if (env.GEMINI_ANAHTAR) { const a = await ornekResim(env, u, fetcher); if (a) d = await denetle(env, fetcher, a.veri, a.mime, veri, u.renkler, c === 'yakin'); }
  const kotu = d.puan >= 0 && d.puan < 7; if (kotu && !son) { await env.DB.prepare('UPDATE paylasim SET olustu = ? WHERE id = ?').bind(simdi, id).run(); return { tekrar: true, kusur: d.kusur }; }
  await env.DB.prepare('DELETE FROM paylasim WHERE id = ?').bind(id).run();
  if (!kotu) await siteyeKoy(env, p.urun, veri, p.gun, simdi, c); else await urunYaz(env, p.urun, (x) => { x.aiDen = (x.aiDen || 0) + 1; });
  return { tamam: true, supheli: kotu, kusur: d.kusur };
}
// Daha önce yapılmış Instagram fotoğraflarını da fotoğrafsız ürünlere koyar
export async function gecmisiKoy(env, simdi = Date.now()) {
  for (const p of (await env.DB.prepare("SELECT id, urun, foto FROM paylasim WHERE durum IN ('hazir', 'paylasildi') AND foto != '' ORDER BY id LIMIT 60").all()).results) { const u = await urunOku(env, p.urun, true); if (!u || u.aiKaynak?.includes(p.id) || u.foto.some((f) => !f.saydam && !f.ai) || u.foto.filter((f) => f.ai).length >= 4 || u.foto.some((f) => f.eski) || u.parcali || u.renkler) continue; const d = await env.FOTO.get(p.foto, 'arrayBuffer'); if (d) await siteyeKoy(env, p.urun, new Uint8Array(d), p.id, simdi); }
}
export const birak = (env, id) => env.DB.prepare("UPDATE paylasim SET durum = 'bekliyor' WHERE id = ? AND durum = 'uretiliyor'").bind(id).run();

// ---------- Instagram ----------
async function hesap(env, simdi, fetcher) {
  const s = env.INSTAGRAM_ANAHTAR?.trim(); if (!s) throw hata('ig_yok');
  const iz = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))); let h = await oku(env, 'ig', {});
  if (h.iz !== iz) { const k = await instagram(s, fetcher).kim(); h = { iz, anahtar: s, t: simdi, id: k.id, ad: String(k.ad || '').slice(0, 60) }; await yaz(env, 'ig', h); }
  // 60 gün geçerli anahtar haftada bir kendiliğinden uzatılır
  if (simdi - h.t > 7 * DAY) { const y = await instagram(h.anahtar, fetcher).yenile().catch(() => null); if (y) { h = { ...h, anahtar: y, t: simdi }; await yaz(env, 'ig', h); } }
  return h;
}
export async function igDurum(env, simdi, fetcher = fetch) { if (!env.INSTAGRAM_ANAHTAR) return { bagli: false }; try { const h = await hesap(env, simdi, fetcher); return { bagli: true, ad: h.ad }; } catch (e) { return { bagli: false, hata: e.message, yazi: e.yazi }; } }
const fotolari = (p, u, n) => { const sec_ = parse(p.foto, null), var_ = igFoto(u); if (Array.isArray(sec_)) { const l = sec_.filter((k) => var_.includes(k)); if (l.length) return l; } return var_.map((_, i) => var_[(i + n) % var_.length]).slice(0, 4); }; // her paylaşımda kapak değişir
const kacinci = async (env, urun) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM paylasim WHERE urun = ? AND durum = 'paylasildi'").bind(urun).first()).n;
export async function paylas(env, a, id, adres, { fetcher = fetch, simdi = Date.now() } = {}) {
  const h = await hesap(env, simdi, fetcher), ig = instagram(h.anahtar, fetcher), p = await env.DB.prepare('SELECT * FROM paylasim WHERE id = ?').bind(id).first(), u = p && await urunOku(env, p.urun); if (!p) throw hata('yok');
  const l = u ? fotolari(p, u, await kacinci(env, p.urun)) : []; if (!l.length) { await env.DB.prepare("UPDATE paylasim SET nott = 'Ürün yayında değil ya da fotoğrafı yok' WHERE id = ?").bind(id).run(); throw hata('urun_yok'); }
  // Aynı gönderi iki kez çıkmasın: önce yeri alınır
  const al = await env.DB.prepare("UPDATE paylasim SET durum = 'isleniyor', olustu = ? WHERE id = ? AND durum IN ('plan', 'hata') RETURNING id").bind(simdi, id).first(); if (!al) throw hata('yok');
  const bitir = (durum, nott, adr = '') => env.DB.prepare('UPDATE paylasim SET durum = ?, nott = ?, adres = ?, foto = ? WHERE id = ?').bind(durum, nott.slice(0, 250), adr, durum === 'paylasildi' ? l[0] : p.foto, id).run(); let kap;
  try { kap = await ig.hazirla(h.id, l.map((k) => `${adres}/foto/${k}`), p.yazi || metin(u, hesapla(u, a).fiyat)); } catch (e) { await bitir('plan', `Son deneme olmadı: ${e.yazi || e.message}`); throw e; } // henüz paylaşılmadı, sonraki saatte yeniden denenir
  try { const s = await ig.yayinla(h.id, kap); await bitir('paylasildi', '', s.adres); return s; } catch (e) { await bitir('hata', `${e.yazi || e.message}. Tekrar denemeden önce Instagram’da çıkıp çıkmadığına bak.`); throw e; }
}
// Panelden elle paylaşım: seçilen ürün, seçilen fotoğraflar, hemen
export async function hemen(env, a, { urun, foto, yazi }, adres, secenek = {}) {
  const simdi = secenek.simdi ?? Date.now(), u = await urunOku(env, urun); if (!u) throw hata('urun_yok'); const var_ = igFoto(u), l = (Array.isArray(foto) ? foto : []).filter((k) => var_.includes(k)).slice(0, 10); if (!l.length) throw hata('ig_foto');
  const t = new Date(simdi + 3 * 36e5).toISOString().slice(0, 19), p = await env.DB.prepare("INSERT INTO paylasim (urun, gun, foto, yazi, durum, olustu) VALUES (?, ?, ?, ?, 'plan', ?) ON CONFLICT (gun) DO NOTHING RETURNING id").bind(urun, t, JSON.stringify(l), yazi, simdi).first(); if (!p) throw hata('yok');
  try { return await paylas(env, a, p.id, adres, secenek); } catch (e) { await env.DB.prepare("DELETE FROM paylasim WHERE id = ? AND durum = 'plan'").bind(p.id).run(); throw e; }
}
// Saat başı: saati gelen gönderiyi paylaşır. İki saatten eski kalan atlanır, peş peşe yığılmaz.
export async function saatlik(env, a, secenek = {}) {
  const simdi = secenek.simdi ?? Date.now(); if (!env.INSTAGRAM_ANAHTAR || !a.paylas) return 'kapali';
  await env.DB.prepare("UPDATE paylasim SET durum = 'hata', nott = 'Paylaşım yarıda kaldı. Instagram’da çıkıp çıkmadığına bak.' WHERE durum = 'isleniyor' AND olustu < ?").bind(simdi - 18e5).run();
  await planla(env, a, simdi); const bugun = gunTR(simdi), saat = new Date(simdi + 3 * 36e5).getUTCHours();
  const p = await env.DB.prepare("SELECT id FROM paylasim WHERE durum = 'plan' AND gun IN (?, ?) ORDER BY gun DESC LIMIT 1").bind(yuva(bugun, saat), yuva(bugun, Math.max(0, saat - 1))).first(); if (!p) return 'yok';
  await paylas(env, a, p.id, 'https://3d.tisli.com.tr', { ...secenek, simdi }); return 'paylasildi';
}
export async function liste(env, a, simdi) {
  await planla(env, a, simdi); const l = (await env.DB.prepare("SELECT p.*, u.veri FROM paylasim p LEFT JOIN urun u ON u.id = p.urun WHERE p.gun GLOB '????-??-??*' AND p.gun >= ? ORDER BY p.gun LIMIT 200").bind(gunTR(simdi - 14 * DAY)).all()).results, is = await fotosuz(env, simdi), sayac = new Map();
  for (const p of l) if (p.durum === 'plan' && !sayac.has(p.urun)) sayac.set(p.urun, await kacinci(env, p.urun));
  return { bugun: gunTR(simdi), saat: new Date(simdi + 3 * 36e5).getUTCHours(), fotoIs: is.length, urunBekleyen: new Set(is.map((u) => u.id)).size, gunler: Array.from({ length: 7 }, (_, i) => gunTR(simdi + i * DAY)), saatler: saatler(a), liste: l.map(({ veri, kap, foto, ...p }) => { const u = parse(veri), n = sayac.get(p.urun); let f = []; if (p.durum === 'paylasildi') f = [foto]; else if (u.foto) { f = fotolari({ foto }, u, n || 0); if (p.durum === 'plan') sayac.set(p.urun, (n || 0) + 1); } return { ...p, foto: f.filter(Boolean), ad: u.ad || 'Silinmiş ürün', yazi: p.yazi || (u.ad ? metin(u, hesapla(u, a).fiyat) : '') }; }) };
}
