# Proje Atölyesi (v2)

Görsel Programlama dersi C# Windows Forms proje haftası için sınıf yönetim uygulaması. Kayıt, yönetici onayı, üç görünümlü takım taslağı ve yayım, teslim takvimi ve takım bazlı süre istisnaları, sürüm geçmişli dosya teslimi ve inceleme, doğrulanmış çevrimdışı ZIP arşivi, 180 dakikalık canlı sunum programı ve gizli puanlı öğrenci oylamasını içerir.

## Gereksinimler

- **Node.js 24+** (`node:sqlite` yerleşik modülü kullanılır)

## Çalıştırma Modları

`AtolyeV2` klasörü içinde:

1. **Yerel prova (bellekte örnek 41/40 kişilik sınıf ve rol değiştirici):**
   ```bash
   npm run demo
   ```
   Tarayıcıda `http://127.0.0.1:4173` adresini açın. Sağ üst hesap menüsünden veya alt çubuktan **Prova hesabını değiştir** ile kaptan, üye, sınıf temsilcisi, ders sorumlusu, onay bekleyen ve onaylı öğrenci görünümlerini deneyebilirsiniz.

2. **Kalıcı yerel kurulum (SQLite + iki yönetici kurulum bağlantısı):**
   ```bash
   npm run setup
   npm start
   ```
   `npm run setup` komutu `private/` klasöründe `atolye.sqlite` veritabanını oluşturur ve iki yönetici (`kurulum-rep.url`, `kurulum-teacher.url`) için 60 dakika geçerli tek kullanımlık kurulum bağlantılarını yazar. Öğrenciye açılacak 4 onaylı şablon/kılavuz dosyasını `private/documents/` klasörüne aşağıdaki adlarla koyduğunuzda indirmeye açılır:
   - `01_Ara_Rapor_Sablonu_Sade.docx`
   - `02_Final_Raporu_Sablonu_Sade.docx`
   - `03_Proje_Kilavuzu_Site.pdf`
   - `04_Ornek_Proje.pdf`

3. **Önyüz derleme ve testler:**
   ```bash
   npm run build
   npm test
   npm run test:ui
   ```

## Ortam Değişkenleri (`.env.example`)

- `PORT` — Varsayılan `4173`
- `ATOLYE_DATA` — Kalıcı SQLite ve kurulum dosyaları dizini (varsayılan `./private`)
- `ATOLYE_DOCS` — Onaylı 4 öğrenci belgesinin dizini (varsayılan `./private/documents`)
- `ATOLYE_CAPACITY` — Bayt cinsinden toplam dosya depolama kotası (varsayılan `1000000000` / 1 GB)
