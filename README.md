# Şampiyon Çarkı — Kurulum Rehberi

## Ne var, ne yapıyor

- **index.html + champions.js + tips.js**: Siteyi oluşturan statik dosyalar. Koridor ve
  rol (AD/AP/Tank) elle seçilir, sadece şampiyon için gösterişli, ağırlıklı bir çark döner.
  Kazanılan şampiyon için kısa oyun ipucu/kombo bilgisi gösterilir.
- **functions/api/spin.js**: Sonuçları kaydeden Cloudflare Pages Function (30 kayıtta bir
  geçmişi otomatik siler). *Şu an index.html bunu çağırmıyor — istersen tekrar bağlayabiliriz.*
- **functions/api/champions.js**: Canlı (12 saatte bir güncellenen) şampiyon havuzunu KV'den
  okuyup siteye sunan Pages Function.
- **functions/api/combo.js**: Sonuç ekranında gösterilen TÜM şampiyon kombolarını
  mobalytics.gg/lol/champions/{slug}/combos sayfasından canlı çeken Pages Function.
  Kolaydan zora sıralı (Easy → Average → Hard → Severe), örn. "Kolay: W › E › Q".
  Telif hakkı için sayfadaki yazılı açıklama cümleleri KOPYALANMAZ — sadece yetenek
  sırası (tuş etiketleri: Q/W/E/R/F/AA) ve zorluk etiketi çıkarılır, bu bir oyun
  mekaniği notasyonudur. Sonuç 14 gün KV'de önbelleklenir (her çevirmede mobalytics'e
  gidilmez).
- **worker/updater.js**: AYRI bir Cloudflare Worker. Cron Trigger ile 12 saatte bir
  mobalytics.gg/lol/tier-list/high-elo sayfasını tarar, S/A/B tier şampiyonları çıkarır,
  kendi AD/AP/TANK katalogumuzla eşleştirir ve sonucu KV'ye yazar.

Olasılık mantığı: S tier %45, A tier %30, B tier %25 — havuzda hangi tier'lar mevcutsa
SADECE onlar arasında normalize edilir (örn. sadece A+B varsa oran otomatik %54.5/%45.5 olur).

---

## 1) Siteyi Cloudflare Pages'e yükle

Bunu muhtemelen zaten yaptın. Özet:
1. GitHub'da bir repo oluştur, bu klasördeki dosyaları pushla.
2. Cloudflare Dashboard → **Workers & Pages** → **Create application** → **Pages** →
   **Connect to Git** → repoyu seç → deploy et.
3. `xxxx.pages.dev` adresini al.

## 2) KV veritabanını oluştur (canlı şampiyon verisi + geçmiş için ortak)

1. **Workers & Pages** → **KV** → **Create a namespace** → adı `CARKI_KV` olsun.
2. Pages projene dön: **Settings** → **Functions** → **KV namespace bindings** → **Add binding**
   → Variable name: `CARKI_KV`, namespace: az önce oluşturduğun.
3. Kaydet, projeyi yeniden deploy et (Retry deployment).

Bu adımdan sonra `/api/champions` çalışmaya başlar (ama KV boş olduğu için başta hâlâ
yedek listeyi kullanır — bir sonraki adımda dolduracağız).

## 3) Otomatik Güncelleme Worker'ını kur (12 saatte bir mobalytics taraması)

Bu, Pages projesinden **ayrı, bağımsız bir Worker**. Kurulumu tamamen Dashboard'dan,
kod yazmadan yapılabilir:

1. **Workers & Pages** → **Create application** → **Workers** sekmesi → **Create Worker**.
2. İsim ver (örn. `carki-guncelleyici`), **Deploy**'a bas (şimdilik boş "Hello World" ile).
3. **Edit code** (Quick Edit) butonuna tıkla, açılan editördeki tüm kodu sil,
   bu projedeki `worker/updater.js` dosyasının TÜM içeriğini yapıştır. **Save and Deploy**.
4. Worker sayfasında **Settings** → **Variables** → **KV Namespace Bindings** →
   **Add binding** → Variable name: `CARKI_KV`, namespace: 2. adımda oluşturduğun aynı
   namespace. Kaydet.
5. **Settings** → **Triggers** → **Cron Triggers** → **Add Cron Trigger** →
   `0 */12 * * *` yaz (12 saatte bir, 00:00 ve 12:00 UTC'de çalışır). Kaydet.
6. **İlk veriyi hemen doldurmak için**: Worker'ın kendi adresine
   (`carki-guncelleyici.SENIN-HESABIN.workers.dev`) tarayıcıdan git. Bu, `fetch` handler'ı
   tetikler ve mobalytics'i o an tarayıp KV'yi doldurur — 12 saat beklemene gerek kalmaz.
   Dönen JSON'da `totalCount` ve `unclassified` alanlarına bakarak taramanın düzgün
   çalıştığını görebilirsin.

Artık sitene her girişte `/api/champions` güncel veriyi okuyacak ve çark buna göre
kurulacak. Sayfanın altında "Şampiyon listesi X saat önce güncellendi" notu görünür.

### Güvenlik notu (scraping kırılganlığı)

`worker/updater.js`, mobalytics'in sayfa yapısını gerçek zamanlı test edemediğim için
sayfadaki tier rozeti görselleri ve şampiyon linkleri (`/lol/champions/{slug}/build/{rol}`)
gibi kararlı URL kalıplarına dayanıyor. Mobalytics sitesini kökten yeniden tasarlarsa
tarama 0 veya çok az şampiyon bulabilir — bu durumda worker **KV'yi bozmaz**, eski veriyi
korur ve `skipped: true` döner (bkz. `MIN_EXPECTED_CHAMPIONS` güvenlik eşiği). Worker'ın
adresine ara sıra göz atıp `totalCount`'un makul olduğunu (150+) kontrol etmen iyi olur.

### Yeni şampiyon eklenirse ne olur?

Mobalytics'e Rito'nun yeni çıkardığı ve bizim katalogumuzda olmayan bir şampiyon
S/A/B tier'a girerse, worker onu atlar ve `unclassified` listesinde raporlar (worker'ın
adresine girince JSON'da görürsün). Bu durumda `worker/updater.js` içindeki
`CHAMPION_TYPE_LIST` dizisine `["YeniŞampiyon", "AD"]` gibi bir satır ekleyip Worker'ı
yeniden deploy etmen yeterli — aynı satırı `champions.js`'teki yedek listeye de eklemen
site tutarlılığı için iyi olur (zorunlu değil, sadece yedek senaryoda kullanılır).

---

## Kombo verisi (functions/api/combo.js) hakkında

Sonuç ekranındaki "⚔️ Mobalytics Kombosu" kutusu, çıkan şampiyonun mobalytics
kombo sayfasını KV binding'i olan aynı Pages projesi üzerinden anlık çeker — ekstra
kurulum gerekmez, 2. adımdaki KV binding'i zaten yeterli.

Bu da bir scraping işlemi olduğu için aynı kırılganlık uyarısı geçerli: mobalytics
sayfa yapısını değiştirirse kombo kutusu sessizce boş kalır (site bozulmaz, sadece
o kutu görünmez — statik ipucu metni her zaman gösterilmeye devam eder). Hiçbir
kombo bulunamazsa `functions/api/combo.js` KV'yi bozmaz, önceki (varsa) önbelleği korur.

---

## Şampiyon ipuçlarını değiştirmek istersen

`tips.js` dosyasındaki `CHAMPION_TIPS` nesnesinde her şampiyon için tek satırlık bir
ipucu var. Dilediğin gibi düzenleyebilirsin. Listede olmayan (yeni patch) şampiyonlar
için `FALLBACK_TIPS` içindeki role göre genel ipucu otomatik kullanılır.

## Notlar

- Şampiyon görselleri Riot'un herkese açık Data Dragon CDN'inden gelir, ekstra kurulum
  gerekmez.
- Bu proje Riot Games ile bağlantılı değildir, arkadaş grubu eğlencesi için hazırlanmıştır.
