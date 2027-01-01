// Thingiverse'in resmi bağlantısı (App Token ile). Arama sonucunda lisans yazmazsa modelin kendi sayfasından doğrulanır.
import { lisans, yasakli } from './cults.js';
const uygunAdres = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)thingiverse\.com$/.test(x.hostname) ? x.href : ''; } catch { return ''; } };

export function thingiverse(env, fetcher) {
  async function al(yol) {
    const r = await fetcher(`https://api.thingiverse.com${yol}`, { headers: { authorization: `Bearer ${env.THINGIVERSE_ANAHTAR.trim()}`, accept: 'application/json', 'user-agent': '3D-TISLI/1.0 (+https://3d.tisli.com.tr)' }, signal: AbortSignal.timeout(20000) });
    if (r.status === 401) throw new Error('sifre');
    if (r.status === 429) { const sn = Number(r.headers.get('retry-after')) || 0; throw Object.assign(new Error('yavas'), { acilis: sn ? Date.now() + sn * 1000 : 0 }); }
    if (r.status === 403) throw Object.assign(new Error('kapali'), { not: (await r.text().catch(() => '')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`cevap ${r.status}`);
    return r.json().catch(() => null);
  }
  // bilinen: daha önce lisansı doğrulanmış modeller, yeniden sorulmaz
  return async function liste({ soz = '', lisansi, gun, mevsim = '' }, simdi, bilinen, basliklar) {
    const q = new URLSearchParams({ type: 'things', sort: 'popular', per_page: '30', page: '1' });
    if (lisansi) q.set('license', lisansi);
    if (gun) q.set('posted_after', `now-${gun}d`);
    const j = await al(`/search/${encodeURIComponent(soz)}?${q}`), hits = Array.isArray(j) ? j : j?.hits || [], out = [];
    let sorulan = 0;
    for (const h of [...hits].sort((a, b) => (b?.like_count | 0) - (a?.like_count | 0))) {
      const ad = String(h?.name || '').replace(/\s+/g, ' ').trim().slice(0, 140), url = uygunAdres(h?.public_url);
      if (!ad || !url || h.is_nsfw) continue;
      basliklar.push(ad);
      if (yasakli(ad)) continue;
      const tarih = Date.parse(h.created_at || h.added) || 0;
      if (gun && tarih && simdi - tarih > (gun + 30) * 864e5) continue; // tarih süzgeci çalışmadıysa eskileri alma
      let l = h.license || bilinen.get(url)?.lisans, yapay = !!h.is_ai;
      if (!l) { if (sorulan++ >= 5) continue; const d = await al(`/things/${Number(h.id)}`); l = d?.license; yapay ||= !!d?.is_ai; }
      const gunu = Math.max(1, (simdi - (tarih || simdi - 90 * 864e5)) / 864e5), begeni = Math.max(0, h.like_count | 0), kayit = Math.max(0, h.collect_count | 0);
      out.push({ id: url, site: 'Thingiverse', ad, url, resim: uygunAdres(h.preview_image) || uygunAdres(h.thumbnail), begeni, kayit, gun: Math.round(gunu), yapay, ucret: 0, kim: String(h.creator?.name || '').slice(0, 60), tur: lisans({ name: l }), lisans: String(l || '').slice(0, 90), mevsim, hiz: (begeni * 3 + kayit) / (gunu + 3) * (mevsim ? 1.8 : 1) });
    }
    return out;
  };
}
