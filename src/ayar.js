// Başlangıç rakamları tahmindir. Salim panelden değiştirince veritabanındaki geçerli olur.
export const AYAR = {
  malzeme: [{ id: 'pla', ad: 'PLA', kg: 700 }, { id: 'silk', ad: 'PLA Silk (parlak)', kg: 850 }, { id: 'petg', ad: 'PETG', kg: 750 }, { id: 'abs', ad: 'ABS', kg: 750 }, { id: 'asa', ad: 'ASA', kg: 1000 }, { id: 'tpu', ad: 'TPU (esnek)', kg: 950 }],
  ek: [{ id: 'led', ad: 'LED mum', fiyat: 25 }, { id: 'nfc', ad: 'NFC etiketi', fiyat: 12 }, { id: 'miknatis', ad: 'Mıknatıs', fiyat: 4 }, { id: 'halka', ad: 'Anahtarlık halkası', fiyat: 3 }],
  fire: 10, elektrik: 7, watt: 150, makineFiyat: 50000, makineOmur: 5000, bakim: 2, iscilik: 200, hazirlik: 15, modelBol: 10,
  paket: 25, kargo: 0, komisyon: 7.19, sabit: 0.59, kesinti: 0, kar: 60, enAz: 199, ornek: true, paylas: true, saat: 20, igSaat: [], shopierOto: false, kargoGun: 3, whatsapp: '',
};
const SINIR = { fire: 100, elektrik: 100, watt: 3000, makineFiyat: 5e6, makineOmur: 1e5, bakim: 1000, iscilik: 1e4, hazirlik: 600, modelBol: 1000, paket: 5000, kargo: 5000, komisyon: 50, sabit: 100, kesinti: 40, kar: 1000, enAz: 1e5, saat: 23, kargoGun: 30 };
const sayi = (v, max, yok) => { const x = Number(v); return Number.isFinite(x) && x >= 0 ? Math.min(max, x) : yok; };
export function ayarOku(b, eski = AYAR) {
  const o = { ...eski };
  for (const [k, max] of Object.entries(SINIR)) o[k] = sayi(b?.[k], max, eski[k]);
  for (const k of ['makineOmur', 'modelBol']) o[k] = Math.max(1, o[k]);
  const liste = (l, alan) => l.slice(0, 20).map((x) => ({ id: String(x?.id ?? '').replace(/[^a-z0-9]/g, '').slice(0, 20), ad: String(x?.ad ?? '').trim().slice(0, 40), [alan]: sayi(x?.[alan], 1e5, 0) })).filter((x) => x.id && x.ad);
  if (Array.isArray(b?.malzeme)) { const l = liste(b.malzeme, 'kg'); if (l.length) o.malzeme = l; }
  if (Array.isArray(b?.ek)) o.ek = liste(b.ek, 'fiyat');
  o.saat = Math.floor(o.saat); if (Array.isArray(b?.igSaat)) o.igSaat = [...new Set(b.igSaat.map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x <= 23))].sort((x, y) => x - y).slice(0, 8); if (typeof b?.shopierOto === 'boolean') o.shopierOto = b.shopierOto; o.kargoGun = Math.floor(o.kargoGun); if (typeof b?.whatsapp === 'string') { const n = b.whatsapp.replace(/\D/g, '').replace(/^00/, '').replace(/^0/, '90').replace(/^5(?=\d{9}$)/, '905'); o.whatsapp = n.length >= 11 && n.length <= 15 ? n : ''; } if (typeof b?.paylas === 'boolean') o.paylas = b.paylas;
  if (typeof b?.ornek === 'boolean') o.ornek = b.ornek;
  return o;
}
