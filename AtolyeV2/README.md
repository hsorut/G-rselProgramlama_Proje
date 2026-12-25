# Proje Atölyesi (v2)

Görsel Programlama dersi C# Windows Forms proje haftası için sınıf yönetim uygulaması (4 takım, öğrenci kaydı, yönetici onayı, takım taslağı ve yayım, teslim takvimi, PDF/PPTX yükleme ve inceleme, doğrulanmış ZIP arşivi, 180 dk canlı sunum programı ve gizli puanlı öğrenci oylaması).

## Yerelde Çalıştırma

`AtolyeV2` klasörü içinde (Node.js 24+):

```bash
npm run demo     # Bellekte örnek verilerle prova modu
npm run setup    # Kalıcı yerel SQLite ve 2 yönetici kurulum bağlantısı oluşturur
npm start        # Kalıcı yerel sunucu (http://127.0.0.1:4173)
npm test         # Sunucu ve kabul testleri
npm run test:ui  # Tarayıcı (Playwright) arayüz testi
```

## Canlıya Alma (Railway — Kalıcı SQLite + Tek Sunucu)

1. `AtolyeV2` klasörünü özel bir GitHub deposuna yükleyin (`private/`, `node_modules/` ve `.sqlite` dosyaları `.gitignore` ile dışarıda tutulur).
2. Öğrencilerin indireceği 4 şablon/kılavuz dosyasını GitHub'a dahil etmek isterseniz `AtolyeV2/documents/` klasörü açıp içine koyabilirsiniz:
   - `01_Ara_Rapor_Sablonu_Sade.docx`
   - `02_Final_Raporu_Sablonu_Sade.docx`
   - `03_Proje_Kilavuzu_Site.pdf`
   - `04_Ornek_Proje.pdf`
3. **Railway.app** üzerinde **New Project → Deploy from GitHub repo** seçip deponuzu bağlayın (`Dockerfile` ve `railway.json` otomatik tanınır).
4. Servisinize sağ tıklayıp **Add Volume** deyin ve Mount Path olarak **`/data`** girin (veritabanı ve tüm öğrenci PDF'leri burada kalıcı olarak saklanır, sunucu yeniden başlasa da silinmez).
5. Servisin **Variables** sekmesine şu değişkenleri ekleyin:
   - `ATOLYE_DATA` = `/data`
   - `ATOLYE_SETUP_KEY` = `KendinizeOzelGizliKurulumSifresi2026` *(en az 12 karakter, tek kullanımlık)*
6. **Settings → Networking → Generate Domain** butonuna basın (`https://...up.railway.app` adresiniz oluşur).
7. İlk girişte yönetici hesabınızı kurmak için tarayıcıdan şu adrese gidin:
   `https://SIZIN-ADRESINIZ.up.railway.app/#kurulum=KendinizeOzelGizliKurulumSifresi2026`
8. Giriş yaptıktan sonra:
   - Öğrenci kaydı otomatik olarak açılır (`Yeni hesap oluştur` butonu aktifleşir).
   - Ders sorumlusuna (Hocaya) yönetici hesabı açtırmak için Genel Bakış ekranındaki **"2. yönetici (Hoca) linki üret"** butonuna basıp çıkan tek kullanımlık linki iletebilirsiniz.
