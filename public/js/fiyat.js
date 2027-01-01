// Fiyat motoru. Hem panel hem sunucu aynı hesabı kullanır. Rakamlar burada değil, panelin Ayarlar bölümündedir.
const n = (v) => (Number.isFinite(+v) ? +v : 0);
export function hesapla(u, a) {
  const m = a.malzeme.find((x) => x.id === u.malzeme) || a.malzeme[0], fire = 1 + n(a.fire) / 100, saat = n(u.saat);
  const ekler = (u.ekler || []).reduce((s, e) => s + n(a.ek.find((x) => x.id === e.id)?.fiyat) * n(e.adet), 0);
  const kalem = [
    ['Filament', n(u.gram) * n(m.kg) / 1000 * fire],
    ['Elektrik', saat * n(a.watt) / 1000 * n(a.elektrik) * fire],
    ['Makine payı', saat * (n(a.makineFiyat) / Math.max(1, n(a.makineOmur)) + n(a.bakim)) * fire],
    ['İşçilik', n(u.dk ?? a.hazirlik) / 60 * n(a.iscilik)],
    ['Ek malzeme', ekler],
    ['Model ücreti payı', n(u.modelUcret) / Math.max(1, n(a.modelBol))],
    ['Paket', n(a.paket)], ['Kargo', n(a.kargo)],
  ];
  const maliyet = kalem.reduce((s, k) => s + k[1], 0), kes = Math.min(0.9, (n(a.komisyon) + n(a.kesinti)) / 100);
  const ham = (maliyet * (1 + n(u.kar ?? a.kar) / 100) + n(a.sabit)) / (1 - kes);
  const oneri = Math.max(n(a.enAz), Math.ceil((ham + 1) / 10) * 10 - 1), fiyat = n(u.elle) > 0 ? Math.round(n(u.elle)) : oneri;
  return { kalem: kalem.filter((k) => k[1] > 0), maliyet, oneri, fiyat, kesinti: fiyat * kes + n(a.sabit), kalan: fiyat * (1 - kes) - n(a.sabit) - maliyet };
}
// Dilimleyici çıktısı yoksa dosyadan kaba tahmin: 3 duvar + %15 dolgu
export const YOGUNLUK = { pla: 1.24, silk: 1.24, petg: 1.27, abs: 1.04, asa: 1.07, tpu: 1.21 };
export function tahmin({ hacim, alan }, malzeme) {
  const kabuk = Math.min(hacim, alan * 1.1), cm3 = (kabuk + (hacim - kabuk) * 0.15) / 1000, gram = cm3 * (YOGUNLUK[malzeme] || 1.24);
  return { gram: Math.max(1, Math.round(gram)), saat: Math.max(0.2, Math.round(gram / 28 * 10) / 10) };
}
