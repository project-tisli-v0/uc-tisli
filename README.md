# 3D TIŞLI

- `/panel` : trend modeller, çizim önerileri, ürünler, fiyat ayarları
- `src/worker.js` : sunucu; her sabah 07.17'de trend taraması
- `src/cults.js` : Cults3D bağlantısı, lisans ayıklama, yasaklı marka sözleri
- `src/fikir.js` : elle yazılmış çizim önerileri
- `public/js/fiyat.js` : fiyat hesabı (rakamlar panelin Ayarlar bölümünde)
- `public/js/takvim.js` : özel günler ve site bölümleri

Gizli değerler yalnızca Cloudflare'de Secret olarak durur: PANEL_SIFRE, CULTS_KULLANICI, CULTS_ANAHTAR
