// Vitrin. Fiyat TL. Shopier bağlantısı yazılınca düğme "Satın al" olur, boşken sipariş e-postası açılır.
// son: sezonun biteceği gün; geçince o bölüm kendiliğinden vitrinden kalkar.
export const SEZON = [
  { id: 'ramazan', ad: 'Ramazan', gun: '2027-02-08', gunAd: 'Ramazan’a', son: '2027-03-11', zemin: '#141b3c', urun: ['ramazan-feneri', 'hilal-cami'] },
  { id: 'sevgililer', ad: 'Sevgililer Günü', gun: '2027-02-14', gunAd: 'Sevgililer Günü’ne', son: '2027-02-14', zemin: '#4a0e1c', urun: ['kalpli-fener', 'koseli-kalp', 'kalp-kutu'] },
  { id: 'ev', ad: 'Ev', urun: ['dalga-vazo'] },
];
export const URUN = {
  'ramazan-feneri': { ad: 'Ramazan feneri', fiyat: 549, zemin: '#141b3c', yazi: '#fff', not: 'Yıldız kafesli sekizgen fener. LED mum içindedir.', boy: '19 cm', shopier: '' },
  'hilal-cami': { ad: 'Hilal cami', fiyat: 399, zemin: '#2b3a78', yazi: '#fff', not: 'Masa ve konsol için ayaklı süs.', boy: '19 × 16 cm', shopier: '' },
  'kalpli-fener': { ad: 'Kalpli fener', fiyat: 499, zemin: '#4a0e1c', yazi: '#fff', not: 'Işığı kalplerden süzülür. LED mum içindedir.', boy: '12 cm', shopier: '' },
  'koseli-kalp': { ad: 'Köşeli kalp', fiyat: 399, zemin: '#f0e0d2', yazi: '#0b0e15', not: 'Ayaklı masa heykeli.', boy: '13 cm', shopier: '' },
  'kalp-kutu': { ad: 'Kalp kutu', fiyat: 349, zemin: '#f2a9b5', yazi: '#0b0e15', not: 'Kapaklı hediye kutusu. Takı ve çikolata için.', boy: '13 cm', shopier: '' },
  'dalga-vazo': { ad: 'Dalga vazo', fiyat: 449, zemin: '#7f9a86', yazi: '#0b0e15', not: 'Kuru çiçek ve dallar için.', boy: '20 cm', shopier: '' },
};
