// Satış günleri. ara: o günün modellerini bulmak için aranan sözler (İngilizce, çünkü model siteleri İngilizce)
export const GUNLER = [
  { id: 'ramazan', ad: 'Ramazan', gunAd: 'Ramazan’a', gun: '2027-02-08', son: '2027-03-08', ara: ['ramadan', 'islamic lantern'] },
  { id: 'sevgililer', ad: 'Sevgililer Günü', gunAd: 'Sevgililer Günü’ne', gun: '2027-02-14', son: '2027-02-14', ara: ['valentine', 'heart gift'] },
  { id: 'bayram', ad: 'Ramazan Bayramı', gunAd: 'Bayrama', gun: '2027-03-09', son: '2027-03-11', ara: ['candy bowl', 'eid'] },
  { id: 'anneler', ad: 'Anneler Günü', gunAd: 'Anneler Günü’ne', gun: '2027-05-09', son: '2027-05-09', ara: ['mothers day', 'flower vase'] },
  { id: 'babalar', ad: 'Babalar Günü', gunAd: 'Babalar Günü’ne', gun: '2027-06-20', son: '2027-06-20', ara: ['fathers day', 'desk organizer'] },
  { id: 'okul', ad: 'Okula dönüş', gunAd: 'Okulların açılmasına', gun: '2027-09-13', son: '2027-09-30', ara: ['pencil holder', 'book stand'] },
  { id: 'yilbasi', ad: 'Yılbaşı', gunAd: 'Yılbaşına', gun: '2027-12-31', son: '2027-12-31', ara: ['christmas ornament', 'advent calendar'] },
];
export const yakin = (simdi) => GUNLER.map((g) => ({ ...g, kalan: Math.ceil((Date.parse(`${g.gun}T00:00:00+03:00`) - simdi) / 864e5) })).filter((g) => Date.parse(`${g.son}T23:59:59+03:00`) > simdi && g.kalan <= 75);

export const SABIT = [{ id: 'trend', ad: 'Şu an trend' }, { id: 'ev', ad: 'Ev' }, { id: 'masa', ad: 'Masa üstü' }, { id: 'hediye', ad: 'Hediye' }];
