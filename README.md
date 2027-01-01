# 3D TIŞLI

- `/panel` : trend modeller, çizim önerileri, ürünler, fiyat ayarları
- `src/worker.js` : sunucu; her gece 03.00'ten sonra trend taraması, bitene kadar saat başı
- `src/cults.js` : Cults3D bağlantısı, lisans ayıklama, yasaklı marka sözleri
- `src/thingiverse.js` : Thingiverse bağlantısı
- `public/robot.ps1` : bilgisayarda çalışan foto programı (Antigravity ile)
- `src/gemini.js` : sahne bulma ve fotoğraf denetimi (ücretsiz katman)
- `src/instagram.js`, `src/paylasim.js` : haftalık plan ve otomatik paylaşım
- `src/fikir.js` : elle yazılmış çizim önerileri
- `public/js/atolye.js` : ürün resmi ve Instagram videosu üretimi
- `public/js/fiyat.js` : fiyat hesabı (rakamlar panelin Ayarlar bölümünde)
- `public/js/takvim.js` : özel günler ve site bölümleri

Gizli değerler yalnızca Cloudflare'de Secret olarak durur: PANEL_SIFRE, CULTS_KULLANICI, CULTS_ANAHTAR, THINGIVERSE_ANAHTAR, GEMINI_ANAHTAR, INSTAGRAM_ANAHTAR
