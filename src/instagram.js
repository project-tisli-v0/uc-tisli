// Instagram'ın resmi paylaşım bağlantısı (Instagram ile giriş). Facebook sayfası gerekmez, hesap profesyonel olmalı.
const KOK = 'https://graph.instagram.com';
export function instagram(anahtar, fetcher) {
  const sor = async (yol, govde) => {
    const r = await fetcher(`${KOK}/v25.0/${yol}`, { method: govde ? 'POST' : 'GET', headers: { authorization: `Bearer ${anahtar}`, ...(govde && { 'content-type': 'application/json' }) }, body: govde && JSON.stringify(govde), signal: AbortSignal.timeout(40000) }), j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) { const h = j.error || {}; throw Object.assign(new Error(h.code === 190 || r.status === 401 ? 'ig_anahtar' : h.code === 10 || h.code === 200 ? 'ig_izin' : 'ig'), { yazi: String(h.error_user_msg || h.message || r.status).slice(0, 250) }); }
    return j;
  };
  return {
    kim: () => sor('me?fields=user_id,username,account_type'),
    async hazirla(id, url, yazi) {
      const { id: kap } = await sor(`${id}/media`, { image_url: url, caption: yazi });
      for (let i = 0; i < 12; i++) { const { status_code: d } = await sor(`${kap}?fields=status_code`); if (d === 'FINISHED') return kap; if (d === 'ERROR' || d === 'EXPIRED') throw Object.assign(new Error('ig'), { yazi: 'Instagram görseli işleyemedi' }); await new Promise((ok) => { setTimeout(ok, 2500); }); }
      throw Object.assign(new Error('ig'), { yazi: 'Instagram görseli zamanında işlemedi' });
    },
    async yayinla(id, kap) { const { id: m } = await sor(`${id}/media_publish`, { creation_id: kap }); const { permalink } = await sor(`${m}?fields=permalink`).catch(() => ({})); return { id: m, adres: /^https:\/\/www\.instagram\.com\//.test(permalink || '') ? permalink : '' }; },
    async yenile() { const r = await fetcher(`${KOK}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(anahtar)}`, { signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({})); return r.ok && j.access_token ? j.access_token : null; },
  };
}
