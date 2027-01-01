// Satış günleri. ara: o günün modellerini bulmak için aranan sözler (İngilizce, çünkü model siteleri İngilizce). Her gün sıradaki sözler aranır.
export const GUNLER = [
  { id: 'ramazan', ad: 'Ramazan', gunAd: 'Ramazan’a', gun: '2027-02-08', son: '2027-03-08', ara: ['ramadan', 'islamic lantern', 'crescent moon', 'mosque', 'arabic pattern', 'tealight holder'] },
  { id: 'sevgililer', ad: 'Sevgililer Günü', gunAd: 'Sevgililer Günü’ne', gun: '2027-02-14', son: '2027-02-14', ara: ['valentine', 'heart box', 'rose flower', 'love gift', 'heart keychain', 'ring box'] },
  { id: 'kadinlar', ad: 'Kadınlar Günü', gunAd: 'Kadınlar Günü’ne', gun: '2027-03-08', son: '2027-03-08', ara: ['jewelry holder', 'earring stand', 'flower vase', 'makeup organizer', 'tulip'] },
  { id: 'bayram', ad: 'Ramazan Bayramı', gunAd: 'Bayrama', gun: '2027-03-09', son: '2027-03-11', ara: ['candy bowl', 'eid', 'candy dispenser', 'gift box', 'decorative tray'] },
  { id: 'cocuk', ad: '23 Nisan', gunAd: '23 Nisan’a', gun: '2027-04-23', son: '2027-04-23', ara: ['desk pencil holder', 'balloon decoration', 'kite', 'star ornament'] },
  { id: 'anneler', ad: 'Anneler Günü', gunAd: 'Anneler Günü’ne', gun: '2027-05-09', son: '2027-05-09', ara: ['mothers day', 'self watering planter', 'flower vase', 'plant pot', 'jewelry box'] },
  { id: 'kurban', ad: 'Kurban Bayramı', gunAd: 'Kurban Bayramı’na', gun: '2027-05-16', son: '2027-05-19', ara: ['candy bowl', 'serving stand', 'napkin holder', 'gift box'] },
  { id: 'babalar', ad: 'Babalar Günü', gunAd: 'Babalar Günü’ne', gun: '2027-06-20', son: '2027-06-20', ara: ['fathers day', 'desk organizer', 'tool holder', 'watch stand', 'headphone stand'] },
  { id: 'okul', ad: 'Okula dönüş', gunAd: 'Okulların açılmasına', gun: '2027-09-13', son: '2027-09-30', ara: ['pencil holder', 'book stand', 'bookmark', 'desk organizer', 'bookend'] },
  { id: 'cumhuriyet', ad: 'Cumhuriyet Bayramı', gunAd: '29 Ekim’e', gun: '2027-10-29', son: '2027-10-29', ara: ['star lamp', 'flag stand', 'crescent star'] },
  { id: 'ogretmen', ad: 'Öğretmenler Günü', gunAd: 'Öğretmenler Günü’ne', gun: '2027-11-24', son: '2027-11-24', ara: ['teacher gift', 'pen holder', 'apple desk', 'business card holder'] },
  { id: 'yilbasi', ad: 'Yılbaşı', gunAd: 'Yılbaşına', gun: '2027-12-31', son: '2027-12-31', ara: ['christmas ornament', 'snowflake', 'advent calendar', 'christmas tree', 'snowman', 'gift tag'] },
];
export const yakin = (simdi) => GUNLER.map((g) => ({ ...g, kalan: Math.ceil((Date.parse(`${g.gun}T00:00:00+03:00`) - simdi) / 864e5) })).filter((g) => Date.parse(`${g.son}T23:59:59+03:00`) > simdi && g.kalan <= 75);
export const SABIT = [{ id: 'trend', ad: 'Şu an trend' }, { id: 'ev', ad: 'Ev' }, { id: 'masa', ad: 'Masa üstü' }, { id: 'hediye', ad: 'Hediye' }];
