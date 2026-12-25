# Proje Atölyesi • Ajan görevleri

Sürüm 2.0 • 24 Aralık 2026 • Görsel Programlama web uygulaması

## İlk ajana gönderilecek mesaj

> BASLA.md, Proje_Atolyesi_PRD_v2.md, AtolyeV2/README.md ve bu görev listesini oku. Önce AtolyeV2 dizininde node --test tests/flow.test.js çalıştır. A01–A03 için mevcut çalışan yerel akışı koru. Supabase ve Vercel test ortamı sağlandıysa aşağıdaki bulut denetimini uygula. Yoksa bunu açıkça raporla ve bağımsız A04 geliştirmesine geç. A04 kapsamında yöneticiye genel ve takım bazlı süre istisnaları, el ile açma ve kapama, geri sayım, site içi duyuru ve 24/1 saat hatırlatma ekle. Z01 için sahte saat, yalnız eksik teslim ve tekrar engelleme testleri yaz. A05 henüz yoksa teslim durumunu bir sorgu arayüzüyle ayır ve testte örnek veri sağla. Öğrenci belgelerine dokunma. Gerçek veriyi, ücretli hizmeti ve dış yayımı kullanma. Değişen dosyaları, komutları, test kanıtını, açık riskleri ve A05 için gereken sözleşmeyi teslim et.

## Mevcut sürüm

- PRD 01–16 kapsam ve kuralları, 17–23 senaryo ve uygulama ayrıntılarını, 24 ilk kod paketinin sınırlarını açıklar. 14. bölümde anlatılan eski proje, teslim edilen AtolyeV2 kaynaklarından önceki provadır.
- Yerel kayıt, yönetici onayı, geç katılım, takım taslağı, kaptan, yayın kilidi, proje adı, dört belge ve temel takvim çalışıyor. Sunucu, POST /api/portal üzerinde PRD 19’daki işlem adlarını kullanır. İşlem bitince gerekiyorsa state ile güncel görünümü al.
- İlk sunucu şemasına geriye dönük yıkıcı değişiklik yapma. Gerekirse sürümlü bir geçiş ve geri dönüş oluştur. Her yeni işlevi kullanıcı oturumu, onay, üyelik, takım ve etkinlik kapsamıyla sına.
- A01–A09 iş numaralarıdır. Kabul listesinde A01 kodu arşiv sınamasıdır. İş numarası ile test kodunu raporda ayrı sütunlarda göster.

## Bulut denetimi • A01–A03

1. Yalıtılmış test projesinde README adımlarını uygula. SQL başlangıç dosyalarını çalışan bir sınıfa tekrar uygulama. Rolün RLS kurallarını aşamadığını ve yanlış etkinliğin kayıtlarını alamadığını kanıtla.
2. İki yönetici, iki öğrenci ve onay bekleyen ayrı tarayıcı oturumları kullan. Gizli tabloları, kişisel kodları ve yetkisiz belge isteklerini kontrol et. Prova girişleri canlı ortamda görünmemeli.
3. Auth işlemi ile PostgreSQL işlemi arasında ağ kesintisi oluşturulan bir testte tutarlılığı kontrol et. Yarım kalan yeni hesabın var olan bir kimliği devralmasını engelle. Şifre değişince eski oturumun kullanılmadığını kanıtla. Gerekli onarım ve yeniden deneme adımlarını yaz.
4. Aynı sınıftan eşzamanlı 46 hesapla kayıt ve giriş gecikmelerini ölç. Bağlantı havuzu, sunucudaki sınıf kilidi, harici kimlik çağrılarının süresi ve istek sınırlarını kontrol et. Gerçek öğrenci kullanma.
5. Ortam kurulmadıysa bulut sonucunu “Çalıştırılamadı” olarak kaydet. Sınıf kayıt bağlantısını canlı kabul testinden önce dağıtma.

## Çalışma sırası

A01–A03 için önce mevcut kodda eksik ve doğrulanmamış alanları değerlendir. A04 temel takvim üzerinden ilerler. Aynı geliştirici bunları sırayla yapabilir. Birden fazla geliştirici çalışırsa ortak sözleşmenin tek sahibi A01 olur. Bağımsız çalışmalar ayrı dallarda yürütülür. A03 bittiğinde kayıt ve takım akışı ayrıca test edilir. Diğer özelliklerin hazır olması beklenmez.

| Görev | Ön koşul | Çalışma alanı önerisi | Kanıt |
| --- | --- | --- | --- |
| A01 Temel yapı | AtolyeV2 | Ortak kod, şema, yerel test düzeni | Boş kurulum ve geri dönüş |
| A02 Üyelik | A01 | Hesaplar, yönetici onayı, kurtarma | K01, K02, K03 |
| A03 Takımlar | A02 | Panel, takım düzenleme ve yayım | T01, T02, Y01 ve UI01’in ilgili kısmı |
| A04 Takvim | A03 | Süreler, duyuru ve hatırlatma | Z01 |
| A05 Teslimler | A04 | Özel dosyalar, sürümler, inceleme | D01, Y01 |
| A06 Arşiv | A05 | Kapasite, arşiv oluşturma ve doğrulama | PRD’deki A01 arşiv testi |
| A07 Program | A03 | Sunum planlama ve canlı görünüm | S01 |
| A08 Oylar | A07 | Tur, sayım, sonuçlar | O01, O02, E01, R01, UI01 |
| A09 Doğrulama | A01–A08 | Uçtan uca testler ve hata kaydı | 15 testin ayrı sonucu |

A03’ten sonra A04–A06 ile A07–A08 eşzamanlı yürütülebilir. A07, A04’ün takvimini değiştirmeden sunum planını sağlar. İki bölüm birleşince sunum başlangıcı için tek kayıt kullanılır. A09 her iki bölümün birleşmiş sürümünü sınar.

## Tüm ajanlar için ortak kurallar

- Sınıfa dönük belge hazırlama. Eski prova dosyalarını değiştirme. Google girişi, zorunlu CSV, sınırlı öğretim elemanı yetkisi, son dosyayı silme ve kura bu kapsamın dışındadır.
- Öğrenciye sıradaki işi söyle. Uygulama Türkçe olsun. Takvimde Europe/Istanbul kullan. Sunucu tarihlerini kesin zaman olarak sakla. Örnek tarih ve kullanıcıları gerçek ortama ekleme.
- Yetkiyi oturumun hesap kimliği üzerinden sunucuda doğrula. İstemciden gelen rol, üye kimliği, takım ve zaman değerlerine güvenme. Kimlik, onay ve etkinlik kapsamını her sorguda koru.
- Yalnız sahte kayıt ve dosya kullan. Gizli anahtarları, oturumları, kodları, şifreleri, oyları ve imzalı bağlantıları günlüklerden ve test kanıtlarından çıkar. Bir görevi doğrulamak için gerçek sınıf hesabı açma.
- Ürün kararını değiştirecek bir belirsizlik varsa etkilenen kısmı ve seçenekleri belirt. Diğer işleri tamamla. Takvim, kota, arşiv ve oylama kurallarını sessizce değiştirme.
- Yeni her veritabanı değişikliğine sürüm ver. Başkasının geçişini değiştirme. Bir dosyada çakışma olursa mevcut kullanıcı değişikliğini koru. Ortak şema değişikliklerini önce sözleşmeye işle.
- Çalışan işlevi test çıktısıyla göster. Denenmemiş bir bulut özelliğini yalnız yerel taklidi geçti diye tamamlandı sayma. Testlerle birlikte yeniden çalıştırma adımlarını yaz.

## A01 • Temel yapı ve veri sözleşmesi

**Görev metni**

> PRD 01–04 ve 12–14’ü temel al. Mevcut JavaScript projesini incele. AtolyeV2 içinde yerel çalıştırma, test komutu, örnek yapılandırma, sürümlü şema ve erişim kurallarını doğrula. Üretim kaynağına bağlanma. Sonraki ajanlara sunucu işlemlerinin girdilerini, beklenen yanıtlarını, hata durumlarını ve örnek kayıtları teslim et.

1. Mevcut v2 test sonucunu kaydet. Deneme oturumu ile gerçek oturum doğrulamasını ayır. Üretim ayarı eksikse deneme hesabına geri düşmeyi engelle.
2. Hesap ile derse katılımı ayrı tut. Bir sonraki sınıfın eski öğrenci, dosya veya oyları görmesini engelleyen etkinlik kimliğini baştan kullan. Çoklu dönem yönetim ekranı eklemek gerekmez.
3. Tek JSON kaydını yeni model olarak kullanma. PRD 13’teki veri gruplarını, benzersizlik şartlarını ve bir işlemde yapılacak değişiklikleri tanımla. İki yönetici hesabını güvenli kurulumdan tanımla.
4. Özel tablolarda satır erişim kurallarını, dosya izinlerini ve yalnız sunucuda kullanılabilecek işlemleri tanımla. Yetkisiz hesabın kişi listesine, taslağa, dosya yoluna ve sayım kayıtlarına doğrudan erişemediğini sına.
5. Taklit edilebilir saat, iki yönetici, bekleyen bir başvuru ve ayrı ayrı 40, 41, 46 onaylı öğrenci üreten örnek veri hazırla. Aynı ad ve farklı e-posta örneği ekle. Gerçek kimlik kullanma.

**Kabul** — Temiz kurulum, test, örnek veriyi kaldırma ve geri dönüş adımları yalıtılmış ortamda çalışır. Gerekli dış hizmet yoksa yerel test ile bekleyen entegrasyonu açıkça ayır. Yönetici anahtarı tarayıcı paketine girmez.

## A02 • Kayıt, onay ve şifre kurtarma

**Görev metni**

> PRD 02–03’ü uygula. Öğrenci ad, soyad, e-posta ve şifreyle başvursun. E-posta doğrulaması isteme. Hasan ve ders sorumlusu aynı onay ve elle ekleme ekranını kullansın. Seçilen cuma 23.00’te yeni genel başvuruyu sunucuda kapat. Mevcut giriş ve kurtarma açık kalsın.

- Bekleyen hesap yalnız kendi durumunu görebilir. Onaylı öğrenciyi takım yayımlanana kadar bekleme ekranına al. Adres boşluklarını ve harf büyüklüğünü tek biçime getir. Aynı isimli kişileri birleştirme.
- Kayıt için ayrı, sunucunun yönettiği bir başvuru kaydı kullan. Kimlik hizmetinde açılmış hesap tek başına uygulama üyeliği sağlamasın. Başvurusu yarıda kalan kullanıcı ikinci kişi olarak oluşmasın.
- Yöneticiler kapanıştan sonra yayım öncesinde geç öğrenciyi elle ekleyebilsin. Bu işlem genel kaydı açmasın. Kimlik kontrolünden sonra yönetici kişiye özel kısa süreli kodu bir kez görsün. Kodu öğrenciye bilinen kanaldan kendisi iletsin.
- Kod hesap ve işlemle sınırlı, süreli ve tek kullanımlı olsun. Yeni kod eskisini geçersiz kılsın. Hatalı deneme sayısını sınırla. Tekrar ve eşzamanlı kullanımın önüne geç. Yeni şifreyi öğrenci belirlesin. Kurtarma sonrası eski oturumun özel verilere erişimini kes.

**Kabul** — K01, K02 ve K03. Seçilen cuma 22.59.59’da yeni kayıt kabul edilir. 23.00.00 ve sonrasında reddedilir. Bu kontrol formun açılma saatine bağlı değildir. Bekleyen hesap iki yönetici ekranına da erişemez.

## A03 • Panel ve takım yayımı

**Görev metni**

> PRD 03–05’i uygula. Onaylı listeden takım taslağı hazırlama, e-posta üzerinden kaptan seçme, son kontrol ve yönetici onayıyla yayımlama akışını tamamla. Öğrenci ve kaptan ortak girişten otomatik olarak doğru panele düşsün. Taslağı öğrencilerden gizle.

1. Yönetimde sol menü, öğrencide kısa üst menü kullan. Masaüstünde takvim solda, belgeler ve sunum sırası sağda dursun. Telefon kartlarını tek sütuna indir. Önerilen renkler buz mavisi zemin, beyaz kart, pastel mor vurgu ve çivit mavisi eylem düğmesidir.
2. Sürükleme, toplu atama tablosu ve takım formu aynı taslağı kullansın. Klavyeyle ve telefonda sürüklemeden de atama yapılabilsin. Kaptan, ilgili takımın kayıtlı üyeleri arasından ad ve e-posta ile seçilsin.
3. 40 onaylı öğrenci için dört takım, 41–46 için beş takım bekle. Her öğrenci bir kez, her takımda bir kaptan, en fazla 10 kişi ve en fazla bir kişilik takım farkı olsun. Kural dışı sayıya otomatik karar verme.
4. İki yönetici aynı taslak üzerinde çalışırken sürüm uyuşmazlığını göster. Son anda gelen yeni öğrenciyi yeniden denetle. Atamaları kendiliğinden değiştirme. Son özette bekleyenleri ve eksikleri göster.
5. Onayla birlikte tek işlemde yayımla. Kaptanı sabitle. Üyenin dosya yüklemesini sunucuda engelle. Takım üyeleri ve kaptan için aynı takımı göster. Yayım öncesinde açık olan oturumu güncelle.

**Kabul** — T01 ve T02. Temsilci ile hoca aynı yetkiye sahiptir. Öğrencide yönetim menüsü görünmez. Yayımın yarıda kalması hiçbir öğrenciye eksik liste göstermez.

### İlk kullanılabilir bölümün provası

Cuma 22.59’da 40. kişi kaydolur ve onaylanır. Saat 23.00’te genel form kapanır. Yönetici 41. kişiyi elle ekler ve kimliğini kontrol eder. Öğrenci kodla şifresini kurar. Son liste 9 + 8 + 8 + 8 + 8 kişilik takımlara ayrılır. Bir yönetici yayımı onaylar. Beş kaptan kendi takımlarının kaptan panelini, diğer 36 öğrenci üye panelini görür. İki yönetici öğrenci sayısına eklenmez.

## A04 • Takvim, duyuru ve hatırlatma

**Görev metni**

> PRD 06’yı uygula. Proje tarihlerini ve üç teslimin bağımsız açılış ve kapanışlarını düzenlenebilir yap. Herkese veya tek takıma ek süre verilebilsin. Değişiklikleri yalnız etkilenen öğrencilere duyur. Eksik teslimleri 24 saat ve 1 saat kala denetle.

- Tek bir sunucu işlemi geçerli açılışı, kapanışı, istisna gerekçesini ve yükleme hakkını hesaplasın. Teslim ekranı, kabul işlemi ve bildirim aynı sonucu kullansın. Tarih girilmediyse örnek tarih gösterme.
- Elle açma, kapatma, genel ve özel ek süre ile düzeltme hakkı çakışırsa sonucu yöneticinin önüne getir. Daha uzun özel izni sessizce kısaltma. Kararı zaman ve aktörle kaydet.
- Tüm sınıfa ve seçili takıma duyuru yazılabilsin. Bildirim üretimi için öneri Supabase Cron ile vadesi gelen kayıtları düzenli taramaktır. Tarayıcıya bağımlı kalma. Bir görevin tekrarı aynı kişiye aynı uyarıyı iki kez üretmesin.
- Eksik dosya yüklendiğinde bekleyen uyarıyı iptal et. Tarih değişince eski takvim sürümünün bildirimini gönderme. Gerçek servis denemesinde kullanıcı sekmeleri kapalı olsun.

**Kabul** — Z01. T02’nin ara raporuna verilen bir saat T03’ü veya final raporunu etkilemez. Uyarı yalnız ilgili takımın üyelerine gider. Yeniden çalışan görev kopya oluşturmaz.

## A05 • Dosyalar ve inceleme

**Görev metni**

> PRD 03, 06–08 ve 13’e göre özel yükleme, indirme, sürüm geçmişi, inceleme ve düzeltmeyi uygula. Takım adına kaptan yükler. Üye kendi takımını kontrol eder. İki yönetici bütün takımlara erişir. Eski sürümü otomatik kaldırma.

1. Ara ve final raporunda PDF için 10’ar MB, sunumda PDF veya PPTX için 30 MB sınırını uygula. Dosya uzantısını, biçimini ve gerçek boyutunu doğrula. Sınır testinde kullanılan bayt sayısını belirt.
2. Sunucu yükleme öncesi rol, takım, süre ve kapasiteyi kontrol etsin. Yeni sürüme özgü özel bir konum ayırsın. Aktarım ardından aynı kontrolleri tekrarlasın. Onaylanmamış aktarım mevcut sürümü etkilemesin.
3. Kesinti, eşzamanlı yükleme veya tekrarlanan tamamlama isteği sürüm kaybına ya da kopya kayda yol açmasın. İndirme için yeniden yetki kontrolü yap. Başka takımın kimliğiyle erişimi engelle.
4. İlk başarılı yüklemenin zamanını, o sıradaki geçerli son tarihi ve zamanında veya geç durumunu koru. Zamanında, geç ve eksik bilgilerini rapor incelemesinden ayrı tut.
5. İnceleme durumları “Teslim edildi”, “Düzeltme istendi” ve “Onaylandı” olsun. Düzeltme açıklaması ve yeni süre tek takımın tek dosyası için geçerli olsun. Eski karar ve notu eski sürümde koru. Yeni sürüm incelemeye dönsün.

**Kabul** — Y01 ve D01. T04, ara raporu zamanında gönderir. Kapanıştan sonra verilen düzeltmeyi 15.00 öncesinde tamamlar. İlk tarih korunur. T04 üyeleri eski ve yeni sürümü, açıklamayı ve inceleme durumunu görebilir. T03 hiçbirine ulaşamaz.

## A06 • Depolama ve onaylı arşiv

**Görev metni**

> PRD 08’i uygula. Kullanılmış alanı ve kalan kapasiteyi göster. %80 ve %95 eşikleri geçildiğinde iki yöneticiye uyarı üret. Eski sürümlerin güvenli kopyası doğrulanıp ayrıca onaylanana kadar bulut dosyalarına dokunma. Denemeleri yalnız sahte dosyalarda yap.

- Kapasiteyi yapılandırmadan oku. Yarım kalmış yüklemeleri de hesaba kat. Eşzamanlı iki isteğin aynı boş alanı iki kez kullanmasını önle. Kendiliğinden silme veya ücretli geçiş yapma.
- Güncel sürümleri seçilemez yap. Eski sürümler için takım, dosya türü, benzersiz sürüm, dosya adı, bayt sayısı ve içerik özeti içeren listeyle ZIP oluştur. Büyük arşivleri tek sunucu yanıtına sığdırmaya çalışma.
- İndirilen yerel ZIP yeniden seçilsin. İçerik listesini ve dosyaları özgün sunucu kayıtlarıyla karşılaştır. Eksik, fazladan eklenmiş, değişmiş veya okunamayan dosya varsa onayı durdur. Yalnızca ZIP’in kendi içindeki listeye güvenme.
- Doğrulamayı değişmez seçime bağla. Açık yönetici onayında sunucu her sürümün hâlâ uygun olduğunu yeniden denetlesin. Başarılı taşıma sonrası geçmiş, notlar ve arşiv kimliği kalsın. Kısmi hatalarda hangi dosyanın nerede olduğunu doğru göster.

**Kabul** — PRD 15’teki A01 arşiv testi. %79, %80, %94 ve %95 örneklerini ayrı ayrı sına. Eksik ZIP, bozuk ZIP, değişmiş seçim ve onaysız oturumda sıfır dosya kaldırılmalı. Başarılı provada çevrimdışı kopyayı açıp içerik kontrolü yap.

## A07 • Sunum programı

**Görev metni**

> PRD 09’a göre üç saatlik oturumu yönet. Sıra, açılış, bitiş ve molaları yönetici elle girebilsin. Otomatik örnek plan isteğe bağlı oluşturulsun. Canlı sayaç ve gecikme halinde kalan takımları topluca kaydırma iki cihazda tutarlı çalışsın.

- Düzenlenebilir örnek dört takımda 35’er, beş takımda 28’er dakika ayırır. Her aralık üç dakikalık oy süresini ve üç dakikalık geçişi içerir. Ortak 40 dakika hazırlık, ara, teknik pay ve kapanış içindir. Öğrenciye zorunlu slayt veya konuşma düzeni gösterme.
- Programdaki takımların sırası sürüklemeyle ve erişilebilir bir diğer kontrolle değiştirilebilsin. Saat çakışmasını ve 180 dakika aşımını işaretle. Kalanları topluca kaydırmadan önce yeni saatleri göster.
- Canlı programı öğrencinin açık ekranına ilet. Kesinti sonrası güncel program sürümünü getir. Önceden tamamlanan sunumları ve sayılan oyları değiştirme. Plan saati geldiğinde oylamayı otomatik açma.

**Kabul** — S01. Başlangıç 13.00, ilk hazırlık 10 dakika ve ikinci takımdan sonra ara 10 dakika olduğunda üçüncü takım dört takımda 14.30, beş takımda 14.16’da başlar. Her iki örnek 16.00’da biter. Ek beş dakika yüzünden oluşan aşımı göster.

## A08 • Oylama ve sonuçlar

**Görev metni**

> PRD 10–11 ve 13’ü uygula. İki yöneticiden biri sunum sonunda tek projeyi oylamaya açsın. Tur 180 saniye sonra sunucu saatine göre kapansın. Öğrenci ve kaptan uygun projeye bir kez 1–10 arası tam sayı verebilsin. Katılımı isimle göster, kişiye bağlı puan tutma.

1. Tek aktif proje kuralını iki yöneticinin aynı anda tur başlatmasına karşı da uygula. Üye, kaptan, yönetici, kendi takımı, kapalı tur ve kullanılmış oy durumlarını sunucuda kontrol et.
2. Telefonda 1–5 ve 6–10 olmak üzere iki sıra büyük düğme göster. Seçmek oy göndermesin. “8 puan gönder” düğmesi seçimi takip etsin. Gönderim sırasında düğmeyi kapat. Bağlantı kesilirse önce katılım durumunu denetle.
3. Katılımda tur, proje ve öğrenci birlikte benzersiz olsun. Ayrı sayım kaydında kimlik olmadan toplam ve adedi aynı işlemde güncelle. Bireysel puanı günlük, analiz, hata raporu, abonelik veya yedeklere ayrıca kaydetme. Yönetici açık turda katılımı görsün. Canlı toplamı ve ortalamayı istemciye gönderme.
4. Tamamlama için aynı turu açınca oy vermiş öğrenci ikinci kez oy kullanamaz. Eşitlik için yeni tur açınca o turun ayrı katılım listesi olur. Her aday en az bir geçerli oy almadan ilgili tur sonuçlanamaz.
5. Sıralama için toplamları ve adetleri çapraz çarparak karşılaştır. Ekrana yuvarlanmış değerlerle eşitlik tespit etme. Eksik oy sıfır puan sayılmaz. Katılım sayısı ve dağılım eşitlik bozmaz.
6. Eşitliğin yalnız ilgili gruptaki sıraları etkilemesini sağla. Gruba dahil takımların üyeleri o turda oy kullanmaz. Bütün sınıfın takımları eşitse tüm öğrenciler kendi takımları hariç yeniden oy verir. Tekrar eşit kalan alt grupta uygun seçmenleri yeniden hesapla.
7. Açık tur, oysuz aday veya devam eden eşitlik yayımı engellesin. Son onayı yönetici versin. Öğrenci yanıtı ilk üç ve kendi sonucuyla sınırlı kalsın. Tüm sonuçlar ve katılım kayıtları yönetici kapsamındadır. Kişisel puan listesi sunma.

**Kabul** — O01, O02, E01, R01 ve UI01. 46 kişi tam katılımda 184 ana oy verir. 40 kişide T01 ve T02 eşitse T03 ve T04’ten 20’şer uygun oy vardır. Bütün takımlar eşitse 40 kişide her projeye 30’ar uygun oy vardır. Canlı sayım, ağ yanıtı ve hata günlüklerinde kişisel puan görünmez.

**Gizlilik sınırı** — Bir projede tek oy olduğunda ortalama o puanı verir. Yeniden açılıştan önce ve sonra az sayıda yeni oy eklenmesi de çıkarım riski yaratır. Yöneticiye bu riski açıkla. Kullanıcının belirlediği asgari bir oy kuralını değiştirme.

## A09 • Bağımsız doğrulama

**Görev metni**

> Birleşmiş yeni sürümü temiz bir test ortamına kur. PRD 15’teki 15 testi tek tek uygula. Paket içindeki kabul-testleri.json beklenen sonuçları özetler. Eski kodda geçen testleri yeni sürümün sonucu olarak kullanma. Sıradan kullanıcı, kaptan, iki yönetici, onaysız kişi ve oturumsuz ziyaretçiyi ayrı oturumlarda dene.

- **K01, K02, K03** — Saat sınırı, açık unutulmuş kayıt formu, yönetici adresiyle sıradan başvuru, reddedilen erişim, geç kişi ve aynı kodla iki eşzamanlı işlem.
- **T01, T02, Y01** — 40’tan 46’ya tüm dağılımlar, iki eşzamanlı yönetici, tek kaptan, eksik üye, yayın öncesi gizlilik, yayından sonra doğru yetkiler ve takımlar arası dosya ayrımı.
- **Z01, D01, A01** — Yönetici istisnası, sekmeler kapalıyken çalışan bildirim, geciken veya yarım kalan yükleme, ilk teslim zamanı ve hatalı arşivde veri koruması.
- **S01, O01, O02** — İki ekranla canlı program, 180 dakika sınırı, 184 geçerli oy, eşzamanlı gönderim, 179. saniye ve tam 180. saniye, aynı turun yeniden açılması.
- **E01, R01, UI01** — Tam ve kısmi eşitlik, tekrar eşit kalan alt grup, sıfır katılım, öğrenciye giden filtrelenmiş sonuç, telefon ve masaüstü kullanım testi.

### Sonucun nasıl kaydedileceği

Her test için “Geçti”, “Kaldı” veya “Çalıştırılamadı” seç. Çalıştırılamayan testte eksik hizmeti veya ortamı belirt. Zaman, test edilen sürüm, senaryo, beklenen, gözlenen, ispat ve düzeltme sorumlusu alanlarını doldur. Gizli bilgiler kanıtta görünmesin.

Özellikle dosya kaybı, yönetim yetkisi sızıntısı, yanlış hesapla erişim, birden fazla sayılan oy, kişisel oy sızıntısı ve yanlış sonuç yayımını önceliklendir. Bir sorun varsa yeniden üretme adımlarını ve etkilenen işlevi bildir.

### Yöneticiye devir

- Yeni sürümü yerelde çalıştırma ve test etme adımlarını, yapılandırma alanlarını, şema sürümünü ve geri dönüş planını teslim et. Gizli değerleri rapora yazma.
- Kullanılacak özel GitHub deposu, Vercel projesi, Supabase projesi ve ücretsiz kullanım koşulları doğrulanmadıysa bunu belirt. Hazırlık görevi içinde üretime yayın yapma.
- Kayıt açılmadan önce yönetim panelinde iki yönetici hesabı ve seçilen cuma tarihi kontrol edilecek. Takımlar kendiliğinden yayımlanmayacak. Proje günleri, özel belge bağlantıları ve sunum saatleri yönetim tarafından kesinleştirilecek.
