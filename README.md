# Şampiyon Çarkı — Cloudflare Pages Kurulumu

Bu proje tamamen Cloudflare'in ücretsiz katmanıyla çalışır:
- **Cloudflare Pages**: siteyi barındırır (index.html, champions.js)
- **Pages Functions**: `/api/spin` uç noktası (functions/api/spin.js)
- **Workers KV**: sonuçların kaydedildiği veritabanı (ücretsiz katmanda günlük 1000 yazma / 100.000 okuma — 3 kişilik kullanım için fazlasıyla yeterli)

## 1. Adım — GitHub'a yükle (önerilen yöntem)

1. GitHub'da yeni, boş bir repo oluştur (örn. `sampiyon-carki`).
2. Bu klasördeki tüm dosyaları (index.html, champions.js, functions/ klasörü, README.md) o repoya yükle.

Eğer GitHub kullanmak istemezsen, "Doğrudan yükleme" (Direct Upload) ile de dosyaları Cloudflare'e sürükleyip bırakabilirsin — GitHub şart değil, aşağıda o seçenek de var.

## 2. Adım — Cloudflare Pages projesi oluştur

1. https://dash.cloudflare.com adresine gir, ücretsiz hesap aç/giriş yap.
2. Sol menüden **Workers & Pages** > **Create application** > **Pages** sekmesine git.
3. **GitHub'a bağlan** seçeneğiyle repoyu seç ve deploy et.
   - Build ayarları: bu proje statik olduğu için "Build command" ve "Build output directory" boş / kök dizin (`/`) bırakılabilir; framework preset "None" seçilebilir.
   - GitHub istemiyorsan: **Upload assets** (Direct Upload) seçeneğiyle klasördeki dosyaları doğrudan sürükleyip bırakabilirsin.
4. Deploy tamamlanınca sana `xxxx.pages.dev` şeklinde ücretsiz bir adres verecek. İstersen sonradan kendi alan adını da bağlayabilirsin.

## 3. Adım — KV veritabanını oluştur ve bağla

1. Cloudflare Dashboard'da **Workers & Pages** > **KV** kısmına git, **Create a namespace** de.
2. İsim olarak `CARKI_KV` yaz (isim istediğin gibi olabilir, önemli olan sonraki adımda doğru bağlamak).
3. Pages projene geri dön: **Settings** > **Functions** > **KV namespace bindings** > **Add binding**.
   - Variable name: `CARKI_KV`
   - KV namespace: az önce oluşturduğun namespace'i seç.
4. Kaydet ve projeyi yeniden deploy et (Settings sayfasında "Retry deployment" ya da yeni bir commit push).

Bu adımdan sonra site veri kaydetmeye başlar. KV bağlanmadan `/api/spin` çağrıları hata verir; site yine açılır ama sonuçlar kaydedilmez.

## 4. Adım — 3 kişiyle paylaş

`xxxx.pages.dev` linkini arkadaşlarınla paylaş. Herkes aynı siteyi kullanır, kayıtlar ortak KV üzerinde tutulur — yani "Geçmişi göster" herkesin son 30 çevirişini gösterir.

## Nasıl çalışıyor

1. Kullanıcı ismini girer.
2. Çark 1: **Koridor** (TOP / MID / JUNGLE / ADC / SUPPORT)
3. Çark 2: **AP / AD**
4. Çark 3: seçilen koridor + tipe uygun şampiyon havuzundan bir şampiyon
5. Sonuç `/api/spin`'e POST edilir, KV'de `history` listesine eklenir.
6. Liste 30 kayda ulaştığında otomatik olarak sıfırlanır (30. kişi sonucunu görür, ardından geçmiş temizlenir).
7. "Geçmişi göster" bağlantısı `/api/spin` (GET) ile mevcut listeyi çeker.

## Şampiyon listesini değiştirmek istersen

`champions.js` dosyasındaki `CHAMPION_POOL` nesnesini düzenle. Her koridor için `AD` ve `AP` dizilerine istediğin şampiyonu ekleyip çıkarabilirsin. İsimler Türkçe apostrof/boşluk içerebilir (örn. "Kai'Sa", "Miss Fortune") — görsel için Data Dragon ID eşleşmesi gerekiyorsa `DDRAGON_ID_OVERRIDES` nesnesine ekleme yapman gerekebilir (örn. yeni eklediğin şampiyonun görseli çıkmazsa).

## Notlar

- Şampiyon görselleri Riot'un herkese açık Data Dragon CDN'inden çekilir, ekstra kurulum gerekmez.
- Şampiyon havuzu tahmini/genel bir AP-AD ayrımıdır; dilediğiniz gibi düzenleyebilirsiniz.
- Bu proje Riot Games ile bağlantılı değildir, sadece topluluk/arkadaş grubu eğlencesi için hazırlanmıştır.
