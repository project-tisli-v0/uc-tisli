// Cults3D'nin resmi GraphQL bağlantısı. Dosyaların kendisini vermez; ad, resim, beğeni ve lisans bilgisini verir.
const KOK = [
  ['name', '(locale: EN)'], ['shortUrl', ''], ['url', '(locale: EN)'], ['illustrationImageUrl', ''], ['likesCount', ''], ['downloadsCount', ''], ['publishedAt', ''], ['madeWithAi', ''],
  ['price', '(currency: EUR)', [['cents', '']]], ['creator', '', [['nick', '']]], ['license', '', [['code', ''], ['name', '(locale: EN)'], ['spdxId', '']]],
];
const yaz = (f) => f.map(([n, a, s]) => `${n}${a}${s ? ` { ${yaz(s)} }` : ''}`).join(' ');
const sil = (f, ad) => f.filter((x) => x[0] !== ad).map((x) => (x[2] ? [x[0], x[1], sil(x[2], ad)] : x)).filter((x) => !x[2] || x[2].length);
const sade = (f, ad) => f.map((x) => (x[0] === ad ? [x[0], ''] : x[2] ? [x[0], x[1], sade(x[2], ad)] : x));

const bekle = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
// bilgi: önceki taramalarda öğrenilen alanlar. ara: iki istek arasındaki bekleme. sabir: Cults "yavaşla" derse en çok beklenecek süre
export function cults(env, fetcher = fetch, { bilgi, ara = 2500, sabir = 20000 } = {}) {
  let alan = bilgi?.alan?.length ? bilgi.alan : KOK, son = 0; const yasak = new Set(bilgi?.yasak || []);
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(`${(env.CULTS_KULLANICI || '').trim()}:${(env.CULTS_ANAHTAR || '').trim()}`)));
  async function sor(query, hak = 1) {
    const kalan = son + ara - Date.now(); if (kalan > 0) await bekle(kalan);
    const r = await fetcher('https://cults3d.com/graphql', { method: 'POST', headers: { authorization: `Basic ${b64}`, 'content-type': 'application/json', accept: 'application/json', 'user-agent': '3D-TISLI/1.0 (+https://3d.tisli.com.tr)' }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(20000) });
    son = Date.now();
    if (r.status === 401) throw new Error('sifre');
    if (r.status === 429) {
      const sn = Number(r.headers.get('retry-after')) || 0, ms = sn ? sn * 1000 : sabir / 2, yazi = (await r.text().catch(() => '')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      if (hak && ms <= sabir) { await bekle(ms); return sor(query, hak - 1); }
      throw Object.assign(new Error('yavas'), { acilis: sn ? Date.now() + sn * 1000 : 0, not: [sn ? `${sn} saniye bekle dedi` : '', yazi].filter(Boolean).join(', ') });
    }
    const j = await r.json().catch(() => null);
    if (!j) throw new Error(`cevap ${r.status}`);
    return j;
  }
  // Cults bir alanın adını değiştirirse tarama durmasın: hata veren alanı çıkarıp yeniden sorar
  const liste = async function liste(islem, arg, limit = 50, offset = 0) {
    for (let t = 0; t < 8; t++) {
      const a = Object.entries({ ...arg, limit, offset }).filter(([k]) => !yasak.has(k)).map(([k, v]) => `${k}: ${v}`).join(', ');
      const j = await sor(`{ ${islem}(${a}) { results { ${yaz(alan)} } } }`);
      if (!j.errors?.length) return j.data?.[islem]?.results?.filter(Boolean) ?? [];
      let degisti = false;
      for (const { message = '' } of j.errors) {
        let m;
        if ((m = message.match(/Field '(\w+)' doesn't exist on type '(\w+)'/)) && m[1] !== islem) { alan = sil(alan, m[1]); degisti = true; }
        else if (/doesn't accept argument|has an invalid value/.test(message)) {
          const f = message.match(/Field '(\w+)'/)?.[1], k = message.match(/argument '(\w+)'/i)?.[1];
          if (!f || !k || yasak.has(k)) continue;
          if (f === islem) yasak.add(k); else alan = sade(alan, f);
          degisti = true;
        } else if ((m = message.match(/[Ff]ield '(\w+)' returns/))) { alan = sil(alan, m[1]); degisti = true; }
      }
      if (!degisti) throw new Error(`${String(j.errors[0].message).slice(0, 200)}`);
    }
    throw new Error('alan');
  };
  liste.bilgi = () => ({ alan, yasak: [...yasak] });
  return liste;
}

// Baskısı satılabilir mi? Emin olunmayan her lisans "belirsiz" sayılır ve satışa alınmaz.
export function lisans(l) {
  const s = [l?.code, l?.spdxId, l?.name].filter(Boolean).join(' ').toLowerCase();
  if (!s) return 'belirsiz';
  if (/non[\s-]?commercial|private|personal|(^|[^a-z])nc([^a-z]|$)/.test(s)) return 'izin';
  if (/cults[_\s-]*(-\s*)?(cu|commercial)|commercial use/.test(s)) return 'ticari';
  if (/cc0|public domain/.test(s)) return 'serbest';
  if (/(^|[^a-z])cc[_\s-]by|creative commons.*attribution|attribution.*creative commons/.test(s)) return 'isim';
  return 'belirsiz';
}
// Marka, karakter, silah ve yetişkin içerikleri: lisansı ne olursa olsun satılmaz
const YASAK = /\b(pok[eé]mon|pikachu|charizard|disney|mickey|minnie|stitch|marvel|avengers|spider-?man|iron ?man|batman|superman|joker|deadpool|groot|star ?wars|mandalorian|grogu|baby yoda|darth|stormtrooper|harry potter|hogwarts|lego|minecraft|roblox|fortnite|mario|luigi|zelda|nintendo|switch ?2?|playstation|ps[45]|xbox|sonic|kirby|among us|labubu|hello kitty|sanrio|kuromi|barbie|naruto|one ?piece|luffy|dragon ?ball|goku|demon slayer|anime|one punch|genshin|warhammer|40k|d&d|funko|simpsons|rick and morty|shrek|minions?|toy story|cars|hulk|nike|adidas|jordan|gucci|louis vuitton|apple|iphone|airpods|samsung|tesla|bmw|mercedes|audi|porsche|ferrari|ford|toyota|honda|volkswagen|vw|whatsapp|instagram|spotify|netflix|youtube|tiktok|coca[- ]?cola|starbucks|stanley|nfl|nba|fifa|uefa|fc|world cup|messi|ronaldo|galatasaray|fenerbah[cç]e|be[sş]ikta[sş]|trabzonspor|kpop|bts|squid game|wednesday|stranger things|hollow knight|silksong|gta|tomb raider|jurassic|gun|pistol|rifle|glock|ar-?15|suppressor|magazine|ammo|airsoft|knife|dagger|karambit|sword|katana|grenade|weapon|brass knuckles|nsfw|sexy|nude|naked|pin-?up|erotic|dildo|penis|boobs|hentai|waifu|bong|grinder|weed|vape|trump|erdo[gğ]an|atat[uü]rk|putin)\b/i;
export const yasakli = (ad) => YASAK.test(ad);

const resim = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)cults3d\.com$/.test(x.hostname) ? x.href : ''; } catch { return ''; } };
const adres = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)cults3d\.com$/.test(x.hostname) ? x.href : ''; } catch { return ''; } };
export function aday(r, simdi, mevsim = '') {
  const ad = String(r.name || '').replace(/\s+/g, ' ').trim().slice(0, 140), url = adres(r.url) || adres(r.shortUrl);
  if (!ad || !url || yasakli(ad)) return null;
  const gun = Math.max(1, (simdi - (Date.parse(r.publishedAt) || simdi - 90 * 864e5)) / 864e5), begeni = Math.max(0, r.likesCount | 0), indirme = Math.max(0, r.downloadsCount | 0);
  return { id: url, site: 'Cults', ad, url, resim: resim(r.illustrationImageUrl), begeni, indirme, gun: Math.round(gun), yapay: !!r.madeWithAi, ucret: Math.max(0, (r.price?.cents | 0) / 100), kim: String(r.creator?.nick || '').slice(0, 60), tur: lisans(r.license), lisans: String(r.license?.name || r.license?.code || '').slice(0, 90), mevsim, hiz: (begeni * 3 + indirme) / (gun + 3) * (mevsim ? 1.8 : 1) };
}
