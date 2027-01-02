// Instagram'ın resmi paylaşım bağlantısı. Facebook sayfası gerekmez, hesap profesyonel olmalı.
// Yeni uygulamalar "Unified login" anahtarı verir (graph.facebook.com, süresi dolmaz); eski "Instagram login" anahtarı IG ile başlar (60 gün).
export function instagram(anahtar, fetcher) {
  const eski = anahtar.startsWith('IG'), KOK = eski ? 'https://graph.instagram.com' : 'https://graph.facebook.com';
  const sor = async (yol, govde) => {
    const r = await fetcher(`${KOK}/${eski ? 'v25.0' : 'v27.0'}/${yol}`, { method: govde ? 'POST' : 'GET', headers: { authorization: `Bearer ${anahtar}`, ...(govde && { 'content-type': 'application/json' }) }, body: govde && JSON.stringify(govde), signal: AbortSignal.timeout(40000) }), j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) { const h = j.error || {}; throw Object.assign(new Error(h.code === 190 || r.status === 401 ? 'ig_anahtar' : h.code === 10 || (h.code >= 200 && h.code < 300) ? 'ig_izin' : 'ig'), { yazi: String(h.error_user_msg || h.message || r.status).slice(0, 250) }); }
    return j;
  };
  return {
    async kim() {
      if (eski) { const k = await sor('me?fields=user_id,username'); return { id: String(k.user_id || k.id), ad: k.username }; }
      const { data: l = [] } = await sor('me/assigned_instagram_accounts?fields=id,username&limit=50'); if (!l.length) throw Object.assign(new Error('ig_hesap'), { yazi: '' });
      const k = l.length === 1 ? l[0] : l.find((x) => /3d/i.test(x.username) && /tisli/i.test(x.username)); if (!k) throw Object.assign(new Error('ig_hesap'), { yazi: `Görünen hesaplar: ${l.map((x) => x.username).join(', ')}`.slice(0, 200) });
      return { id: String(k.id), ad: k.username };
    },
    // Birden çok fotoğraf kaydırmalı gönderi olur; o kabul edilmezse ilk fotoğrafla tek gönderi yapılır
    async hazirla(id, url, yazi) {
      const ac = async (g) => (await sor(`${id}/media`, g)).id;
      const bekle = async (kap) => { for (let i = 0; i < 10; i++) { const { status_code: d } = await sor(`${kap}?fields=status_code`); if (d === 'FINISHED') return kap; if (d === 'ERROR' || d === 'EXPIRED') throw Object.assign(new Error('ig'), { yazi: 'Instagram görseli işleyemedi' }); await new Promise((ok) => { setTimeout(ok, 2500); }); } throw Object.assign(new Error('ig'), { yazi: 'Instagram görseli zamanında işlemedi' }); };
      if (url.length > 1) try { const l = []; for (const u of url) l.push(await ac({ image_url: u, is_carousel_item: true })); for (const k of l) await bekle(k); return await bekle(await ac({ media_type: 'CAROUSEL', children: l.join(','), caption: yazi })); } catch (e) { if (e.message !== 'ig') throw e; console.warn('kaydirmali', e.yazi); }
      return bekle(await ac({ image_url: url[0], caption: yazi }));
    },
    async yayinla(id, kap) { const { id: m } = await sor(`${id}/media_publish`, { creation_id: kap }); const { permalink } = await sor(`${m}?fields=permalink`).catch(() => ({})); return { id: m, adres: /^https:\/\/www\.instagram\.com\//.test(permalink || '') ? permalink : '' }; },
    async yenile() { if (!eski) return null; const r = await fetcher(`${KOK}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(anahtar)}`, { signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({})); return r.ok && j.access_token ? j.access_token : null; },
  };
}
