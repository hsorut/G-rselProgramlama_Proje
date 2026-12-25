# Proje Atölyesi • Web uygulaması gereksinimleri

Sürüm 2.0 • 24 Aralık 2026 • Hasan Sorut

## 01. Ürün ve öncelikler

Bir haftalık C# Windows Forms projesi için sınıf yönetim uygulaması. Öğrenci ilk ekranda kendisinden beklenen işi görür. Temsilci ve ders sorumlusu sürecin tamamını yönetir.

> **İlk hedef** — Cuma 23.00’te genel kayıt kendiliğinden kapanır. Geç kalanları yönetici ekler. Cumartesi sabahına kadar takımlar hazırlanır. Öğrenciler listeyi ancak yönetici onaylayıp yayımladığında görür.

### Hangi parça ne zaman gerekli?

| Sıra | Kullanıma açılacak bölüm | Hazır sayılması için |
| --- | --- | --- |
| 1 | Kayıt ve hesap onayı | İki yönetici, onay bekleme ekranı, normal ve geç kayıt, tek kullanımlık kod çalışır. |
| 2 | Takımlar ve kaptanlar | Üç düzenleme yöntemi aynı taslağı kullanır. Yayım kontrolü ve otomatik rol seçimi çalışır. |
| 3 | Teslim ve duyurular | Kaptan dosyayı yükler. Üye kontrol eder. Yönetici düzeltme ister. Sürüm geçmişi korunur. |
| 4 | Sunum ve sonuçlar | Program güncellenir. Oylar bir kez sayılır. Eşitlik öğrenci oylarıyla çözülür. İlk üç yayımlanır. |

### Kapsam ve sorumluluk

- Ürün sahibi sınıf temsilcisi Hasan Sorut’tur. Öğretim elemanı ile temsilcinin yönetim yetkileri aynıdır. İkisi de öğrenci sayısının ve oylamanın dışındadır.
- Tek sınıfta 40–46 öğrenci, 4 veya 5 takım, takım başına en fazla 10 öğrenci. Proje konusu serbesttir. Öğrenci uygulaması sınıfta çalıştırılır.
- Arayüz Türkçe, zamanlar Türkiye saatidir. Cuma tarihi ve ders saatleri yönetimden girilir. Örnek saatler öğrenciye kesin ilan olarak gösterilmez.
- Öğrencilerin çalışmaya başlayabilmesi için siteyi beklemesi gerekmez. Kayıt, takım, teslim ve sunum bilgileri ilgili aşamada öne çıkar.

### Bu belgenin kullanımı

Kayıt, yetki, teslim ve oylama kuralları alınan kararlara dayanır. Takım düzenleme görünümleri, ekran çizimleri, örnek süreler, teknik ayrıntılar ve iş sırası öneridir. İlk sürümün kapsamı ve henüz geliştirilmemiş işlevler 24. sayfadadır. Puanlama ders notunu belirlemez.

## 02. Hesap açma ve onay

Öğrenci paylaşılan bağlantıdan ad, soyad, e-posta ve şifreyle kayıt olur. Google oturumu ve doğrulama e-postası gerekmez. Sınıf listesi başvurulardan oluşur.

### Kayıt yaşam döngüsü

| Durum | Öğrencinin gördüğü | Yönetim veya sistem işlemi |
| --- | --- | --- |
| Kayıt açık | Kayıt ol ve Giriş yap seçenekleri | E-posta biçimi ve tekrarı kontrol edilir. Yeni hesap beklemeye alınır. |
| Onay bekliyor | “Kaydın alındı. Yönetici onayı bekleniyor.” | İki yönetici de adı ve adresi inceleyip onay verebilir. |
| Onaylı | “Kaydın onaylandı. Takımlar hazırlanıyor.” | Onaylı hesap takım taslağına eklenebilir. |
| Yayımlandı | Kendi takımı ve rolüne uygun panel | Üyelik ve kaptanlık, oturumdaki hesap kimliği üzerinden bulunur. |
| Kayıt kapalı | “Kayıt kapandı. Sınıf temsilcisine ulaş.” | Yeni genel başvuru alınmaz. Mevcut hesapların girişi sürer. |

### Cuma gecesi

- Kapanış, seçilen cuma günü Türkiye saatiyle tam 23.00’tür. Başvuru sunucuya ulaştığında saat kontrol edilir. Açık kalmış bir form süreyi uzatamaz.
- Yönetici kapanıştan sonra bekleyen başvuruları inceleyebilir. Geç kalan öğrenciyi takımlar yayımlanmadan önce elle ekleyebilir. Bu işlem genel kayıt sayfasını açmaz.
- Aynı e-posta için iki öğrenci oluşmaz. Baştaki ve sondaki boşluklar temizlenir, adres küçük harfe çevrilir. Aynı adı taşıyan öğrenciler birleştirilmez.

### İlk şifre ve şifre kurtarma

1. Yönetici, elle eklenen veya şifresini unutan öğrencinin kimliğini sınıfta ya da bilinen bir iletişim kanalında doğrular.
2. İlgili hesap için süreli, kişiye özel, tek kullanımlık kod üretir ve özel olarak iletir. Öğrenci kodla kendi şifresini belirler. Şifre yöneticiye gösterilmez.
3. Kullanılmış, süresi dolmuş veya yenilenmiş kod reddedilir. Yanlış denemeler sınırlandırılır. Parola kurtarıldığında eski oturumların erişimi kesilir.

> **Yetki kuralı** — E-posta doğrulanmadığı için yazılan adres tek başına yönetici yetkisi kazandıramaz. İki yönetici hesabı kayıt açılmadan güvenli kurulumla tanımlanır. Yetki kalıcı hesap kimliğine bağlanır.

## 03. Roller ve erişim

Herkes aynı giriş ekranını kullanır. Sistem onay durumunu, takım üyeliğini ve kaptanlığı sunucudan okuyarak uygun paneli açar. Kullanıcı kendine rol veremez.

| İşlem | Üye | Kaptan | Temsilci | Hoca |
| --- | --- | --- | --- | --- |
| Başvuru onayı, elle öğrenci ekleme | Yok | Yok | Var | Var |
| Takım oluşturma ve yayımlama | Yok | Yok | Var | Var |
| Proje adını kaydetme | Yok | Kendi takımı | Tümü | Tümü |
| Dosyayı ve geri bildirimi görme | Kendi takımı | Kendi takımı | Tümü | Tümü |
| Dosya yükleme ve yenileme | Yok | Kendi takımı | Tümü | Tümü |
| İnceleme, onay ve düzeltme | Yok | Yok | Var | Var |
| Takvim, ek süre, duyuru ve arşiv | Yok | Yok | Var | Var |
| Öğrenci oyu verme | Uygunsa | Uygunsa | Yok | Yok |
| Tur açma ve sonuç yayımlama | Yok | Yok | Var | Var |
| Katılımı isimle görüntüleme | Yok | Yok | Var | Var |
| Öğrencinin verdiği puanı görme | Yok | Yok | Yok | Yok |

### Uygulama kuralları

- Onaylanmamış hesap sınıf içeriğini ve diğer öğrencilerin kişisel bilgilerini alamaz. Takım taslağı yalnız yöneticilere açıktır.
- Öğrenci yalnız kendi takımının raporlarına, sunumuna, sürümlerine ve özel duyurularına ulaşır. Diğer takımların sunum sırası ve proje adı gibi ortak bilgiler ayrıca yayımlanır.
- Kaptan yetkisi yayımlanan takım seçimine bağlıdır. Yönetici bir takım adına dosya yüklerse işlemi yapan hesap ve hedef takım ayrı kaydedilir.
- Düğmenin görünürlüğüyle birlikte her okuma, indirme ve yazma işleminde sunucu yetkiyi tekrar denetler. Yasak bilgi istemciye gönderilmez.

> **Kabul** — Üye, kaptanın sayfasını açsa bile dosya yükleyemez. Hoca ve temsilci aynı takım işlemlerini yapabilir. İki yönetici de oy gönderemez. Bir öğrenci başka takımın dosya kimliğiyle indirme yapamaz.

## 04. Takım taslağı ve yayım

Temsilci onaylı listeyi düzenler. Üç düzenleme yöntemi aynı taslağı kullanır. Ders sorumlusu aynı yetkilere sahiptir.

### Önerilen üç düzenleme yöntemi

| Görünüm | İşlem |
| --- | --- |
| Sürükle ve bırak | Atanmamış bir öğrenciyi takım kartına taşı. Kartta üye sayısını ve kalan kapasiteyi göster. |
| Toplu tablo | Ad veya e-postayla bul. Tek kişiye ya da seçili gruba takım ata. Hatalı satırı belirt. |
| Takım formu | Takım adını ve üyeleri seç. Kaptanı yalnız o takımın üyeleri arasından ad ve e-posta ile belirle. |

### Son onaylı sayıya göre dağılım

| Öğrenci | Takım | Dengeli örnek | Öğrenci | Takım | Dengeli örnek |
| --- | --- | --- | --- | --- | --- |
| 40 | 4 | 10 + 10 + 10 + 10 | 44 | 5 | 9 + 9 + 9 + 9 + 8 |
| 41 | 5 | 9 + 8 + 8 + 8 + 8 | 45 | 5 | 9 + 9 + 9 + 9 + 9 |
| 42 | 5 | 9 + 9 + 8 + 8 + 8 | 46 | 5 | 10 + 9 + 9 + 9 + 9 |
| 43 | 5 | 9 + 9 + 9 + 8 + 8 |  |  |  |

### “Kontrol et ve yayımla” işlemi

1. Her onaylı öğrencinin tam bir takıma atandığını kontrol et. Öğrenci sayısına yönetici ve onaysız başvuruları katma. Bekleyen başvuru sayısını ayrıca göster.
2. Takım başına en fazla 10 üye, en fazla bir kişilik büyüklük farkı ve takımın kendi üyelerinden tek kaptan şartını denetle. Hataları öğrenci ve takım bazında listele.
3. 41. öğrenci onaylanırsa beşinci takıma ihtiyaç olduğunu göster. Mevcut atamaları sessizce değiştirme. 40–46 dışına otomatik dağılım kuralı uygulama.
4. Son özeti göster. Yönetici onayladığında listeyi tek işlemde yayımla. Öğrenciler taslağı göremez. Yayımdan sonra kaptanlar sabittir.

> **Eşzamanlı düzenleme** — İki yönetici aynı taslağı açtıysa eski kopyanın yeni kaydı ezmesini önle. Güncel taslağı göster. Yayım anında öğrenci sayısını ve bütün kuralları yeniden denetle.

## 05. Öğrenci ve yönetim panelleri

Bir kullanıcı ekranı açtığında sıradaki işini bulabilmeli. Görselde beğenilen teslim takvimi, şablonlar ve sunum sırası aynı özet sayfasında kalır.

**Örnek yerleşim** — Üstte kısa menü, solda teslim takvimi, sağda belgeler ve altında sunum sırası. Mobilde aynı bilgiler tek sütunda gösterilir.

### Öğrenci ve kaptan

- Hedef üst menüde Özet, Takımım, Teslimler, Duyurular ve Oylama bulunur. Telefonda kartlar tek sütuna iner. Oylama açılınca ilgili ekrana doğrudan geçiş sunulur.
- Özet ekranında teslimler solda, belgeler ve sunum sırası sağdadır. En yakın tarih ve kendi takımının saati vurgulanır. Dosya türü bağlantının yanında görünür.
- Kaptan, proje adını ve yükleme kontrollerini görür. Üyeler dosyaları indirip kontrol eder. Öğrencinin ekranına gereksiz yönetim seçenekleri eklenmez.

### Temsilci ve öğretim elemanı

- Sol menüde Genel bakış, Öğrenciler, Takımlar, Takvim, Teslimler, Sunum, Oylama, Sonuçlar, Duyurular ve Depolama bulunur. Mobilde menü açılıp kapanabilir.
- Genel bakıştan bekleyen kayıt, eksik teslim, düzeltme bekleyen takım ve depolama uyarısına doğrudan geçilir. Boş listelerde o anda ne yapılabileceği açıklanır.

> **Görsel karar** — Buz mavisi zemin, beyaz kartlar, pastel mor ayrıntılar ve çivit mavisi düğmeler. Yazılar koyu ve okunaklıdır. Durum renkleri metinle desteklenir. Çizimdeki içerik ve tonlar örnektir.

## 06. Takvim ve duyurular

Yönetici her teslim için bağımsız tarih ve saat girer. Öğrenci yalnız kendi takımı için geçerli süreyi, kalan zamanı ve kaydın durumunu görür.

| Alan | Yönetimde belirlenen | Öğrencide görünen |
| --- | --- | --- |
| Kayıt | Cuma tarihi ve 23.00 kapanışı | Açık veya kapalı kayıt bilgisi |
| Proje | Başlangıç ve bitiş | Dönem ve geçerli çalışma aralığı |
| Ara rapor | Açılış ve son teslim | Kalan süre, teslim ve inceleme |
| Final raporu | Kendi açılışı ve kapanışı | Son tarih ve yükleme durumu |
| Sunum dosyası | Ayrı açılış ve kapanış | Dosya sınırı ve son tarih |
| Sunum oturumu | Sıra, saat, ara, canlı değişiklikler | Güncel program ve takımın saati |

### Süre değişikliği

- Öneri olarak ara rapor 3. gün 20.00’de, final raporu ve sunum 6. gün 20.00’de teslim edilir. Sınıf gösterimi 7. gündür. Gün ve saatleri yönetici kesinleştirir. Boş alanlarda “Henüz açıklanmadı” görünür.
- Bitiş saatinde otomatik kapanır. Yönetici elle açıp kapatabilir, herkese veya tek takıma ek süre verebilir. Son tarihten önce açılış olmalıdır. Kaydetmeden önce etkilenecek gruplar gösterilir.
- Takım ve dosya bazındaki düzeltme hakkı ayrıca kaydedilir. Genel değişiklik, daha uzun bir özel hakkı sessizce kısaltmamalıdır. Çelişkide yöneticiye hangi saatlerin değişeceği gösterilir.
- Tarayıcıdaki geri sayım bilgilendirir. Sunucu zamanı ve son kayıt anı kabul kararını belirler. Yetki aktarımın başında ve tamamlanmasında kontrol edilir.

### Site içi bildirimler

1. Eksik teslimi olan takımın tüm üyelerine geçerli son saatten 24 saat ve 1 saat önce bildirim oluştur. Teslim yapılmışsa eksik dosya uyarısını durdur.
2. Saat değişince etkilenenleri bilgilendir. Eski zamana bağlı hatırlatmaları geçersiz kıl. Aynı duyuru veya hatırlatmayı tekrar üretme.
3. Temsilci veya hoca tüm sınıfa ya da tek takıma duyuru yazabilir. Takıma özel duyurunun içeriği başka takımlara verilmez.

> **Örnek** — T02’nin ara raporu için bir saat ek süre verildiğinde T03’ün saati ve T02’nin diğer iki teslimi değişmez. T02 raporu yüklediğinde kalan eksik teslim uyarısı iptal olur.

## 07. Teslim, inceleme ve düzeltme

Her takımın üç dosya alanı bulunur. Bir dosyanın ne zaman teslim edildiği ile öğretim elemanının inceleme kararı ayrı gösterilir.

| Dosya | Biçim | Sınır | Öğrencinin işlemi |
| --- | --- | --- | --- |
| Ara rapor | PDF | 10 MB | Kaptan yükler, üye kontrol eder. |
| Final raporu | PDF | 10 MB | Kaptan yükler, üye kontrol eder. |
| Sunum | PDF veya PPTX | 30 MB | Kaptan sunum dosyasını yükler. |

### Dosya akışı

1. Kaptan doğru alanda dosyayı seçer. Sistem dosya türünü, boyutunu, takım yetkisini, süreyi ve boş alanı kontrol eder. Kaynak kod ve çalıştırılabilir dosya teslimi yoktur.
2. Aktarım sürerken ilerleme gösterilir. Başarılı kayıt sonrası ad, boyut, sürüm, tarih, saat ve İndir görünür. Diğer üyeler de dosyayı açabilir.
3. Her başarılı değişiklik yeni bir sürümdür. Aktarım kesilirse önceki dosya güncel kalır. Tekrar denemek aynı teslimin iki kopyasını üretmez.

### İki bağımsız durum

| Gösterge | Kurallar |
| --- | --- |
| Teslim zamanı | Dosya yokken süre açıksa bekleniyor, kapanmışsa eksik. İlk başarılı kayıt, ilgili son tarihe göre zamanında veya geç olarak işaretlenir. |
| Rapor incelemesi | Teslim edildi, Düzeltme istendi veya Onaylandı. İki yönetici de karar verebilir. |
| Düzeltme isteği | Açıklama ve sadece o takım ile dosyaya ait yeni son saat girilir. Yönetici ve ilgili takımın tüm üyeleri açıklamayı okur. |
| Yeniden yükleme | Yeni rapor “Teslim edildi” durumuna döner. Önceki kararlar ve notlar eski sürümle kalır. İlk teslimin tarihi ve zamanında veya geç bilgisi değişmez. |

> **Örnek** — T04 zamanında teslim etti. Hoca ertesi gün saat 15.00’e kadar düzeltme istedi. Kaptan yeni sürümü 14.50’de yükledi. İlk teslim zamanında kalır. Yeni sürüm incelemeye açılır.

## 08. Depolama ve arşiv

Tüm sürümler korunur. Yönetim, saklanan dosyaların boyutunu ve boş alanı izler. Hiçbir işlem kendiliğinden eski sürüm silmez veya ücretli plana geçmez.

| Kullanım | Beklenen davranış |
| --- | --- |
| %80 altı | Kullanılan ve kalan alan ile takım ve tür bazlı boyutlar gösterilir. |
| %80 ve üzeri | İki yöneticiye uyarı gider. Taşınabilecek eski sürümler listelenir. |
| %95 ve üzeri | Kritik kapasite uyarısı ve doğrulanmış arşive taşıma seçeneği öne çıkar. |
| Dosya sığmıyor | Yeni aktarım uygun açıklamayla durur. Güncel dosya ve önceki kayıtlar korunur. |

### Çevrimdışı arşive taşıma

1. Yönetici eski sürümleri seçer. Güncel dosyalar seçime kapalıdır. Seçim ekranı toplam boyutu, sürüm sayısını ve boşalacak alanı gösterir.
2. ZIP, seçilen sürümleri ve doğrulama listesini içerir. Listede takım, dosya türü, sürüm kimliği, ad, boyut ve her dosya için bütünlük özeti bulunur.
3. Yönetici indirdiği kopyayı yeniden seçer. Sistem dosya sayısını, boyutları ve içerik özetlerini doğrular. İndirme düğmesine basmak bu kontrolü tamamlamaz.
4. Doğrulamadan sonra yönetici ayrıca taşıma onayı verir. Sunucu seçimle arşivin aynı olduğunu ve dosyaların hâlâ taşınabilir durumda olduğunu kontrol eder. Değişen seçim yeniden doğrulanır.
5. Yalnız doğrulanan ve onaylanan eski dosyalar buluttan kaldırılır. Sürüm geçmişi, notlar, arşiv kimliği, tarih ve işlemi yapan yönetici saklanır. Geçmişte “Çevrimdışı arşivde” görünür.
6. Kısmi hatada her dosyanın durumu ayrı raporlanır. Güvenli kopyası doğrulanamayan dosyaya dokunulmaz. İndirilmiş arşive gerçek erişim gerekir.

### Örnek kapasite hesabı

Beş takım için bir tam sürüm, 5 × (10 + 10 + 30) = 250 MB edebilir. Dört tam sürüm yaklaşık 1 GB tutar. Trafik, yarım kalan yüklemeler ve arşiv indirmeleri ayrıca izlenir.

> **Kabul** — %80 ve %95 bildirimleri bu eşikler geçildiğinde çalışır. Bozuk arşiv, eksik dosya veya onay verilmemesi durumunda buluttan hiçbir dosya kaldırılmaz.

## 09. Üç saatlik sunum oturumu

Yönetim başlangıç ve bitiş saatlerini kendisi girebilir veya otomatik bir taslağı düzenleyebilir. Sıra ve saatler öğretim elemanı ile temsilcinin kontrolündedir.

### Varsayılan süre önerisi

| Bölüm | 4 takım | 5 takım | Uygulama |
| --- | --- | --- | --- |
| Hazırlık | 10 dk | 10 dk | Oturum başında bir kez |
| Sunum, uygulama ve sorular | 29 dk | 22 dk | İçeriği takım planlar |
| Öğrenci oylaması | 3 dk | 3 dk | Yönetici başlatır |
| Geçiş | 3 dk | 3 dk | Takım başına |
| Takım başına toplam | 35 dk | 28 dk | Tüm takımlar toplam 140 dk |
| Ara | 10 dk | 10 dk | Örnekte ikinci takımdan sonra |
| Teknik pay ve kapanış | 20 dk | 20 dk | Örnekte 10 + 10 dakika |

### Yönetim ekranı

- Takımlar sürüklenerek sıralanır. Her takımın saati elle değiştirilebilir. Ara eklenebilir. Çakışan satırlar ve 180 dakikayı aşan toplam süre görünür biçimde işaretlenir.
- O sırada sunum yapan takım için canlı geri sayım görünür. Yönetici geciken sunumun ardından kalan takımları topluca kaydırabilir. Kaydetmeden önce eski ve yeni saatler gösterilir.
- Öğrencilerin açık ekranı yeni programla güncellenir. Kopan cihaz bağlanınca son sürümü alır. Geçmiş tur kayıtları ve daha önce kullanılan oylar değişmez.
- Programdaki saate gelmek oy verme hakkı açmaz. Ek turlar süreyi aşarsa yönetici uyarılır. Eşitlik çözülmeden sonuç kesinleşmez.

> **Saat testi** — 13.00’te başlayan programda T03 dört takımda 14.30’da, beş takımda 14.16’da başlar. İki örnek de 16.00’da biter. Beş dakikalık toplu kaydırmada yalnız kalan saatler değişir.

## 10. Öğrenci oylaması

Her sunumun ardından temsilci veya öğretim elemanı ilgili takımın turunu açar. Aynı anda tek proje oylamaya açılır. Üç dakikanın sonunda oy kabulü sunucu saatine göre otomatik durur.

**Örnek etkileşim** — İlk sırada 1–5, ikinci sırada 6–10. Öğrenci 8’i seçince tek onay düğmesi “8 puan gönder” olur.

### Telefon ekranı

- Yalnızca açık proje ve takım, kalan süre, iki sırada beşer büyük sayı düğmesi ve tek gönderme düğmesi gösterilir. Puan seçilmeden gönderme etkin olmaz.
- Seçili puan belirginleşir. Puan değiştirilirse “8 puan gönder” gibi düğme metni de değişir. Sayıya dokunmak oy göndermez. Gönderilen oy değiştirilemez.
- Kendi takımı, oy verilmiş tur ve kapalı tur durumlarında kısa açıklama gösterilir. Tur değişince eski seçim temizlenir. Kesintide sunucudaki kayıt kontrol edilir.

### Katılım ve gizlilik

- Yalnız uygun öğrenciler 1–10 arasında tam sayı verebilir. Kendi takımına, ikinci kez, süresi geçmiş tura veya yönetici hesabından oy verilemez.
- Beklenen sayı, onaylı ve yayımlanmış öğrencilerden sunan takımın üyeleri çıkarılarak bulunur. Yönetici oy veren ve vermeyen kişileri görür. Kişiyle puanı eşleştiren kayıt veya liste oluşturulmaz.
- Açık turda yönetici katılımı görür. Tek tek oyları açığa çıkarabilecek canlı puan toplamı ve ortalama gösterilmez.
- Eksik katılımda aynı tur tekrar açılabilir. Önceki oylar korunur. Yalnız henüz oy vermeyenler tamamlar. Her takım en az bir oy almadan sonuç açıklanmaz.

> **Gizlilik sınırı** — Tek geçerli oyu olan bir takımın ortalaması o puanı gösterebilir. Bireysel oy listesi tutulmasa da düşük katılımda puanın çıkarılabilmesi mümkündür. Sonuçtan önce katılım kontrol edilir.

## 11. Eşitlik ve sonuçlar

Takım puanı, geçerli puanların toplamının o takıma verilen oy sayısına bölümüdür. Verilmeyen oylar sıfır sayılmaz. Sıra ana ortalamaların tam değeriyle hesaplanır.

| Takım | Puan toplamı | Geçerli oy | Ortalama |
| --- | --- | --- | --- |
| T01 | 252 | 30 | 8,40 |
| T02 | 287 | 35 | 8,20 |
| T03 | 210 | 25 | 8,40 |

### Ek oylama

1. T01 ile T03 aynı ortalamayı aldı. Bu iki takımın üyeleri kendi eşitlik turunda oy kullanamaz. Geri kalan takımların öğrencileri T01 ve T03’e ayrı ayrı yeniden 1–10 puan verir.
2. Tüm takımlar eşitse özel kural işler. Bütün öğrenciler kendi takımları dışındaki projelere tekrar puan verir. İki yönetici hiçbir koşulda oy vermez.
3. Ek tur yeni bir oy hakkı taşır. Eşit takımların her biri için ayrı katılım ve sayım tutulur. Öğrencinin ekranında sıradaki açık proje görünür. Ek turun geçmiş oyları silinmez.
4. Ek ortalamalar yalnız aynı eşitlik grubunu sıralar. Eşit kalan alt grup tekrar oylanır. Tüm takımlar eşit kaldıkça özel kural tekrarlanır. Kura, rastgele sıralama veya yönetici puanı kullanılmaz.
5. Örnekte ek turda T03 7,20 ve T01 7,00 alırsa sıra T03, T01, T02 olur. T02’nin 8,20 puanı ek turun değerleriyle karşılaştırılmaz.

### Açıklama yetkisi

- Açık tur, oysuz proje veya çözülmeyen eşitlik varken yayım engellenir. Her ek turda da her adayın en az bir oy alması gerekir. Sonuçları yönetici onaylayıp yayımlar.
- Öğrenciler ilk üç takımın adını ve ana ortalamasını görür. Her takım kendi sıra ve puanını da görür. Diğer takımların gizli sonuçları istemci yanıtından çıkarılır.
- Yönetim bütün takım sonuçlarına ve oy sayılarına erişir. Eşitlik turuyla belirlenen sıra belirtilir. Ana ortalama ayrı korunur. Sonuç açıklanınca oylama kapanır.

> **Ayırt edici test** — Tamamlama için yeniden açılan tur önceki oyları tanır. Eşitliği çözmek için açılan yeni tur ise yalnız o turda uygun öğrencilere yeni oy hakkı verir.

## 12. Teknik mimari ve güvenlik

İlk kod paketi JavaScript ile geliştirilmiştir. Özel GitHub deposu, Vercel web uygulaması ve Supabase hizmetleri kullanıcı seçimidir.

| Katman | Sorumluluk |
| --- | --- |
| GitHub | Özel kod deposu, testler, şema değişiklikleri, kurulum açıklamaları. Gerçek öğrenci dosyası ve gizli anahtar depoya girmez. |
| Vercel | Arayüz ve sunucu işlemleri. Her istekte oturumu, onayı, takım kapsamını ve zamanı kontrol eder. |
| Supabase Auth | E-posta ve şifreyle hesap. E-posta doğrulaması kapalıdır. Uygulama onayı bağımsız kontrol edilir. |
| PostgreSQL | Öğrenciler, takımlar, süreler, teslim kayıtları, duyurular, katılım, puan toplamları ve yayın kararları. |
| Özel dosya alanı | Benzersiz sürüm yolları ve yetki kontrolünden sonra kısa ömürlü bağlantılar. İmzalı bağlantı günlüklerde tutulmaz. |

### Kritik uygulama kararları

- Kayıt kapanışı ve yönetici ayrıcalıkları yalnız arayüze dayanamaz. Doğrudan kimlik hizmetinde oluşturulan bir hesap, geçerli ve onaylı uygulama kaydı olmadan sınıf üyeliği kazanamaz.
- Öğrenci tarafından düzenlenebilir profil alanları rol kaynağı değildir. Sunucu anahtarı tarayıcıya verilmez. Veri erişimi varsayılan olarak kapalı tutulur. Servis yetkili işlemlerde kapsam ayrıca doğrulanır.
- Puanlar, ham istek gövdeleri, kurtarma kodları ve parolalar uygulama günlüklerinde bulunmaz. Kodlar tek kullanımlı ve kısa ömürlüdür. Deneme sınırı ve iptal kontrolü uygulanır.
- Vercel Hobby zamanlaması günlük sıklıkla sınırlıdır. Saatlik uyarılar için öneri, Supabase Cron ile vadesi gelen kayıtların taranmasıdır. Plan uygunluğu denemede doğrulanır. Açık tarayıcı gerektirmez.
- Sürüm yüklemesi yetki kontrolünden sonra doğrudan özel depoya yapılır. Başarılı kayıt öncesinde gerçek dosya boyutu, biçimi ve sahipliği yeniden doğrulanır.

> **Ücretsiz kullanım** — Planlama değeri 1 GB dosya alanı, 500 MB veritabanı ve 5 GB veri çıkışıdır. Kotalar ve Vercel Hobby kullanım koşulları canlıya geçmeden tekrar denetlenir. Ücretli geçiş kendiliğinden yapılmaz.

## 13. Veri ve işlem sözleşmeleri

Bu bölüm geliştirme önerisidir. Aynı ürün davranışını koruyarak fiziksel tablo adları seçilebilir. Bütün kayıtlar ilgili ders etkinliğine bağlanır.

| Veri grubu | Asgari kayıtlar ve kurallar |
| --- | --- |
| Hesap ve üyelik | Hesap kimliği, ad, soyad, benzersiz e-posta, başvuru tarihi, onay, rol. Yönetici rolleri güvenilir kurulumdan gelir. |
| Takım | Kod, takım adı, proje adı, üyeler, kaptan kimliği, taslak sürümü ve yayım zamanı. Kaptan ilgili takımın üyesidir. |
| Takvim | Teslim türü, açılma, kapanma, elle müdahale, takım istisnası, düzeltme hakkı ve takvim sürümü. |
| Teslim | Takım, dosya türü, sürüm, yükleyen, ilk ve güncel teslim zamanı, o anki son tarih, boyut, özel yol ve arşiv durumu. |
| İnceleme ve duyuru | Hedef sürüm, karar, not, yönetici, tarih, hedef kitle ve tekrar önleme anahtarı. |
| Sunum ve tur | Planlanan ve gerçekleşen saat, proje, tur kimliği, eşitlik grubu, aşama, açık ve kapalı zamanlar. |
| Oy | Katılım için tur, proje, öğrenci benzersizdir. Ayrı sayım kaydında tur, proje, adet ve toplam vardır. Öğrenci kimliği sayımda bulunmaz. |
| Sonuç ve arşiv | Ana ortalama, ek turlar, sıra, yayınlayan, yayın zamanı. Arşiv kimliği, sürüm listesi, doğrulama ve yönetici onayı. |

### Birlikte tamamlanması gereken işlemler

- Yayımda taslağı kilitle, son öğrenci sayısını yeniden denetle ve takım rollerini birlikte kaydet. Yarım yayımlanmış liste görünmesin.
- Oy kabulünde süre ve üyeliği doğrula. Benzersiz katılım kaydını ekleyip aynı veritabanı işlemi içinde toplamı ve adedi güncelle. Biri başarısızsa işlem bütünüyle geri alınır.
- Yüklemede her denemeyi tek kayıtla ilişkilendir. Kesinti ile oluşan sahipsiz nesne geçerli teslimin yerini alamaz. Arşiv durumu, doğrulanmış gerçek dosya işlemini yansıtmalıdır.
- Yönetim geçmişi aktör, zaman, hedef ve eylemi içerir. Hassas kullanıcı verisi ve kişisel puan günlüğe yazılmaz.

## 14. Eski provadan geçiş

Mevcut kod geliştirmenin başlangıç noktasıdır. Canlı sınıf için yeni sürüm ayrı çalışma alanında hazırlanır. İlk kod paketi bu geçişi başlatır. Eski prova ayrı tutulur.

| Dosya | Gözlenen davranış | Yeni sürümde gereken |
| --- | --- | --- |
| api/portal.js | Google kimlik belirteci kullanır. | E-posta ve şifre, onay, hesap kimliği, kurtarma kodu. |
| lib/core.js | Tam CSV listesiyle başlar. İlk çalışmada liste kilitlenir. | Bireysel kayıt, geç ekleme, taslak ve yönetici yayımı. |
| lib/core.js | Hocayı izleyici sayar. Eşitlikte dağılım ve kura uygular. | Eşit yönetim yetkisi, ek tur ve görünürlük kuralları. |
| lib/http.js | Eski dosyayı yeni teslimden sonra kaldırır. | Sürüm kaydı ve onaylı çevrimdışı arşiv. |
| public/main.js | Sabit sıra ve ortak final kapanışı üretir. | Düzenlenebilir program, bağımsız süreler, iki farklı menü. |
| kurulum.sql | Durumu tek JSON kaydında tutar. | Sürümlü geçiş, ayrı erişim alanları ve eşzamanlı oy işlemi. |
| demo.js ve test.js | Örnek hesaplar ve eski kurallar. | Prova oturumlarını üretimden ayır. Yeni akışlar için testleri genişlet. |

### Yayından önce

1. Gerçek verinin bulunup bulunmadığını kontrol et. Veri varsa yedek ve geri dönüş denemesi olmadan eski şemayı kaldırma.
2. Öğrenciye sunulacak dosyalar Hasan’ın son onayladığı kopyalardan bağlanır. Eski paketteki Google girişini ve kura kuralını anlatan dosyalar otomatik yayımlanmaz.
3. Deneme hesaplarını üretimden çıkar. İki yönetici hesabı, cuma tarihi, kayıt durumu ve gerçek adres denetlenir. Sahte verilerle birden fazla cihazda prova yapılır.
4. Etkinlikten sonra erişim ve saklama süresi ders sorumlusuyla belirlenir. Otomatik veri silme veya sonraki sınıfa veri taşıma varsayılmaz.

> **Kontrol** — Eski test paketi 46 öğrencide 184 oyu sınar. Başarılı eski test, yeni kayıt, çoklu cihaz, sürüm, ek tur ve bulut işlevlerinin kabulü anlamına gelmez.

## 15. Kabul testleri

Test ortamında sahte kullanıcılar ve denetlenebilir saat kullanılacak. Her sonuç için beklenen davranış, gözlenen davranış ve test kanıtı aynı görevde kaydedilecek.

| Kod | Deneme | Beklenen sonuç |
| --- | --- | --- |
| K01 | Cuma 22.59, 23.00 ve 23.01 | İlk başvuru alınır. Son iki genel başvuru reddedilir. Yönetici elle ekleyebilir. |
| K02 | Onaysız hesap ve yönetici adresi | Özel veri veya yönetim yetkisi verilemez. |
| K03 | Aynı kodla iki eşzamanlı deneme | En fazla biri başarılıdır. Süresi dolan ve başka hesaba ait kod reddedilir. |
| T01 | 40, 41 ve 46 öğrenci | 4, 5 ve 5 takım. Çift atama, kaptansız takım, dengesizlik ve fazla üye yayımı durdurur. |
| T02 | İki yönetici ve eski taslak | Güncel kayıt ezilmez. Yayım öncesi liste gizlidir. Sonrasında doğru rol açılır. |
| Y01 | Üye, kaptan, hoca, temsilci | Üye okuyabilir. Kaptan kendi takımına yükler. İki yönetici yönetir, oy veremez. |
| Z01 | Özel uzatma, 24 ve 1 saat | Yalnız ilgili takıma bildirim gider. Tamamlanmış teslimde uyarı durur. |
| D01 | Kesinti, boyut sınırı, düzeltme | Eski sürüm kaybolmaz. İlk teslim zamanı korunur. Diğer alanlar etkilenmez. |
| A01 | %80, %95, eksik ZIP, onaysız işlem | Uyarı oluşur. Arşiv doğrulanıp onaylanana kadar bulutta kayıp olmaz. |
| S01 | 4 ve 5 takım, gecikme | Her iki örnek 180 dk. Değişiklik ekrana yansır. Aşım ve çakışma uyarısı görülür. |
| O01 | 46 öğrenci, tüm uygun oylar | On kişilik ekip 36, diğer dört ekip 37’şer oy alır. Toplam 184 oy. |
| O02 | Süre sonu ve çift cihaz | 180 saniyede kapanır. Tek oy sayılır. Aynı tur açılınca önceki oy korunur. |
| E01 | Kısmi, tam ve tekrarlanan eşitlik | Doğru seçmenler yeniden oy verir. Eşitlik dışındaki sıralar değişmez. Kura yoktur. |
| R01 | Tabloda dördüncü ve beşinci | Her öğrenci ilk üçü ve kendi sonucunu görür. Diğer gizli bilgiler ağ yanıtında yoktur. |
| UI01 | Telefon ve masaüstü | Menü role uygun, puanlar iki sıra, onay tek düğmedir. Seçim tek başına gönderim yapmaz. |

## 16. Geliştirme ve teslim sırası

Görevlerin bağımlılıkları ajan dosyasında açıklanır. İlk iki aşama öğrenci kayıtları ve takım yayımına öncelik verir.

| İş paketi | Görev | Tamamlanma kanıtı |
| --- | --- | --- |
| Başlangıç | A01 • Temel yapı ve veri sözleşmesi | Ayrı geliştirme ortamı, şema, geri dönüş ve test verisi. |
| Kayıt | A02 • Üyelik ve onay | Başvuru, onay, kapanış ve kod akışının testi. |
| Takımlar | A03 • Panel ve takım yayımı | Üç düzenleme yöntemi, yönetici onayı ve doğru panel. |
| Takvim | A04 • Süre ve duyurular | Takıma özel istisna ve tekrarsız hatırlatmalar. |
| İnceleme | A05 • Dosyalar ve notlar | Sürüm geçmişi ve dosya bazında düzeltme. |
| Arşiv | A06 • Kapasite ve ZIP | Sağlam ve bozuk arşivle güvenli taşıma provası. |
| Sunum | A07 • Canlı program | İki cihazda sayaç, uyarı ve toplu kaydırma. |
| Oylama | A08 • Katılım ve sıralama | Tekil oy, ek turlar ve kısıtlı sonuçlar. |
| Kontrol | A09 • Uçtan uca doğrulama | 15 kabul testi, açık sorunlar ve dağıtım raporu. |

### Resmî teknik başvuru bağlantıları

- [Supabase · Kota ve fiyatlar](https://supabase.com/pricing)
- [Supabase · Kayıt ve doğrulama](https://supabase.com/docs/guides/auth/general-configuration)
- [Supabase · Özel dosya alanları](https://supabase.com/docs/guides/storage/buckets/fundamentals)
- [Supabase · Sunucudan hesap açma](https://supabase.com/docs/reference/javascript/auth-admin-createuser)
- [Supabase · Zamanlama](https://supabase.com/docs/guides/cron)
- [Vercel · Hobby koşulları](https://vercel.com/legal/terms)
- [Vercel · Zamanlama sınırları](https://vercel.com/docs/cron-jobs/usage-and-pricing)
- [OWASP · Şifre kurtarma](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)

> **Durum** — Eklerde yer alan 17–24. bölümler güncel belgeleri, işlem sözleşmesini, örnek olayları, kurulum ve kabul ölçütlerini açıklar.


## 17. Öğrencinin ilk oturumu

Öğrenci, verilen bağlantıdan tek hesap açar. Sayfa, bekleyen kişiye kimin işlem yapacağını söyler. Kaptan olmak için ayrı bir giriş ekranı veya kod yoktur.

| Aşama | Ekrandaki ana mesaj | Yapılabilecek işlem |
| --- | --- | --- |
| İlk ziyaret | Kayıt açık veya kayıt kapalı | Giriş, uygunsa kayıt ve kişisel kod kullanma |
| Başvuru | Kaydın alındı. Yönetici onayı bekleniyor. | Durumu yenile veya çıkış yap |
| Onay sonrası | Takımlar hazırlanıyor. | Kılavuzu aç, şablonları indir |
| Takımlar açıklandı | Takım kodu, kaptan ve ekip | Üye bilgilerini kontrol et |
| Kaptan | Proje adını kaydet | İlgili teslim açılınca dosya gönder |
| Oylama | Açık proje ve kalan süre | Uygun öğrenci bir puan seçip onaylar |

### Paneldeki dört güncel dosya

| Belge | İndirme adı | Biçim |
| --- | --- | --- |
| Ara rapor | 01_Ara_Rapor_Sablonu_Sade.docx | Word |
| Final raporu | 02_Final_Raporu_Sablonu_Sade.docx | Word |
| Proje kılavuzu | 03_Proje_Kilavuzu_Site.pdf | PDF |
| Örnek proje | 04_Ornek_Proje.pdf | PDF |

- Word şablonu indirilir, doldurulur ve PDF olarak teslim edilir. Şablonu indirmek teslim oluşturmaz. Kılavuzun giriş adımı e-posta, şifre ve yönetici onayını açıklar.
- Örnek proje Laboratuvar Dolabı’dır. Öğrencinin proje konusu serbesttir. Örnek uygulamanın gösterim süresi bütün takımlara zorunlu kılınmaz.
- Sunucu yalnız izinli dört belge kimliğini kabul eder. PRD, yönetim talimatı, takım taslağı ve düzenlenebilir kılavuz kaynağı öğrenciye açılmaz.

> **Deneme** — Onaysız oturumla indirmenin reddedildiğini dene. Sonra aynı hesabı onayla. Her dosyanın adını, biçimini ve içerik bütünlüğünü kontrol et.

## 18. Cuma gecesi yönetim provası

Kapanış ve takım yayımı iki ayrı olaydır. Kapanıştan sonra öğrenciler giriş yapabilir. Kaptanlar ancak son kontrol ve yayımdan sonra belirlenmiş olur.

| Zaman | Yönetici işlemi | Beklenen sistem davranışı |
| --- | --- | --- |
| Kayıt öncesi | İki yönetici hesabını kur, cuma gününü seç. | 23.00 Türkiye saati görünür. |
| 22.59 | Son başvuruyu onayla. | 40 öğrenci, dört takım ve en çok 10 üye. |
| 23.00 | Formu daha önce açmış bir öğrenci kaydolmayı dener. | Sunucu kaydı reddeder. Mevcut giriş sürer. |
| 23.05 | 41. kişinin kimliğini doğrula ve elle ekle. | Beşinci takım açılır. Diğer atamalar korunur. |
| Gece | Takım listesini düzenle, kaptanları seç. | Taslakta 9, 8, 8, 8 ve 8 kişi vardır. |
| Son kontrol | Kaptanları, bekleyenleri ve açıkta kalanları incele. | Her takımda tek kaptan ve tüm onaylı kişiler birer kez. |
| Cumartesi sabahı | Listeyi onayla ve yayımla. | Beş kaptan ve 36 üye görünümü. İki yönetici sayıya dahil olmaz. |

### Dört takımdan beş takıma geçiş

Dört takımda 10’ar kişi varsa son öğrenciyi T05’e ekle. T01’den bir, diğer üç takımdan ikişer öğrenci taşı. T05’in sekiz üyesi olur. Kaptan taşınırsa boşalan kaptanlığı yayım öncesi yeniden seç. Taşıma kararını yönetici verir.

### Yayım hataları

- Çift atama, açıkta kalan kişi veya eksik kaptan varsa ilgili satırı göster. Yönetici taslağı yayımdan önce tekrar inceleyebilir.
- İki yönetici aynı kaydı değiştirirse ikinci işlem durur. Güncel sürümü getirip değişikliği tekrar uygula. Öğrencilere kısmi liste gösterme.
- Kapanıştan sonra yeni genel kayıt kabul edilmez. Yayım öncesi istisna yönetici eklemesidir. Kesin yayım sonrası sınıf ve kaptan listesi kilitlenir.

> **Örnek saatler** — 22.59 ve 23.05 prova içindir. Kapanış seçilen cuma 23.00’tür. Sabah otomatik yayım yapılmaz.

## 19. Sunucu işlem sözleşmesi

İlk kod paketinde tüm tarayıcı işlemleri aynı kökendeki /api/portal adresine POST ile gider. Gövde JSON biçimindedir. X-Atolye başlığı 2 değerini taşır.

| İşlem | Girdi | Başarı ve erişim |
| --- | --- | --- |
| config | Oturum gerekmez | Kayıt durumu, kapanış ve sunucu saati |
| register | first, last, email, password | Bekleyen öğrenci oturumu |
| login / logout | E-posta ve şifre / oturum | Yeni oturum veya oturumu kapatma |
| state | Oturum | Hesaba göre süzülmüş görünüm |
| registration | day, revision | Yönetici seçilen cuma gününü kaydeder. |
| decision | id, status, revision | Kararı kaydet. Yeni sürümü state ile al. |
| manual | Ad, soyad, adres, teyit, sürüm | Yöneticiye ilk şifre kodu ve bitişi |
| code / redeem | Hedef ve teyit / adres, kod, şifre | Tek kullanımlık kod veya yenilenmiş oturum |
| draft / publish | revision, teams, yayımda confirm | Tek işlemde taslak veya kesin liste |
| calendar | start, end, talk, slots, version | Bağımsız tarih ve sürüm denetimi |
| title | idx, title | İlgili takımın kaptanı veya yönetici |
| document | id | İzinli dosyanın içeriği |

### Hata durumları

- 400 biçim veya kural hatası. Hatalı alanı düzelt. 401 oturum geçersiz. Tekrar giriş göster. 403 erişim hakkı yok. Özel alanları gösterme.
- 404 tanımsız kaynak. 409 eski taslak, kapanmış kayıt veya kilitli liste. Güncel durumu göster. 429 yoğun deneme. 503 kurulum veya servis sorunu.
- Sunucu reddettiğinde başarı mesajı gösterme. Yayım bağlantı hatasıyla kesilirse güncel listeyi yeniden oku. Sonucu bilmeden aynı işlemi otomatik tekrarlama.

> **Yetki sınırı** — Sunucu hesap türünü, öğrenci durumunu ve takım üyeliğini her işlemde yeniden okur. İstemcinin verdiği rol veya saat yetki kazandırmaz.

## 20. Teslimde zaman ve sürüm

Bu bölüm teslim modülünün uygulama sözleşmesidir. Her kayıt, aynı etkinlik içindeki tek takım ve tek teslim türüne aittir.

| Durum | Örnek | Kabul sonucu |
| --- | --- | --- |
| Açılmadı | Açılış 10.00, deneme 09.59 | Yükleme reddedilir. |
| Açık | 10.00’dan itibaren | Kaptan dosya seçebilir. |
| Süre bitti | Bitiş 20.00, kayıt tam 20.00 | Normal yükleme kapanır. |
| Aktarım yarıda | Eski sürüm v1, v2 kesiliyor | v1 görünür ve indirilebilir kalır. |
| Bireysel uzatma | T02, ara rapor, 21.00 | Başka takıma veya alana taşınmaz. |
| Düzeltme | İlk teslim 19.50, ertesi gün v2 | İlk zaman korunur. v2 incelemeye açılır. |
| İki kez tamamlama | Aynı aktarım kimliği | Yalnız bir sürüm oluşur. |

### Önerilen uygulama ayrıntıları

1. Başlangıç dahil, bitiş hariç aralık kullan. Genel saat, özel süre ve düzeltme bitişini ayrı alanlarda sakla. Yönetici elle kapatırsa bunun geçerli bir istisnayı etkilediğini önce göster.
2. Son saat ileri alındıysa yetkili yeni bitiş esas alınır. Süresi geçmiş alan yalnız geç teslime açılırsa eski bitişi karşılaştırma için sakla. Önceden oluşmuş ilk teslim etiketini geriye dönük değiştirme.
3. Aktarıma giriş, dosyayı özel depoya yazma ve kayıt onayını ayrı adımlar olarak izle. Son denetim bitmeden sürüm numarası, teslim durumu ve öğrenci bildirimi üretme.
4. Hatırlatma anahtarında etkinlik, takım, tür, takvim sürümü, eşik ve alıcı bulunsun. Tekrar denenen görev kopya üretmesin. Kapanış saati değişince eski görev geçersiz olsun.

> **Kapasite** — Arşiv için yeni dosya oluşturmak ek alan gerektirebilir. Çevrimdışı arşivde tek kopyaya düşmeden önce yöneticiye saklama sorumluluğunu ve seçilen dosyaları göster.

## 21. Oy motoru için sınama verisi

Bir sunumun oylaması ile eşitlik turunun oyları farklı kimlik taşır. Tekrar açılan eksik tur aynı kimliği kullanır. Aşağıdaki sayılar tam katılımı gösterir.

| Öğrenci | Takım büyüklükleri | Proje başına uygun oy | Toplam |
| --- | --- | --- | --- |
| 40 | 10, 10, 10, 10 | 30, 30, 30, 30 | 120 |
| 41 | 9, 8, 8, 8, 8 | 32, 33, 33, 33, 33 | 164 |
| 42 | 9, 9, 8, 8, 8 | 33, 33, 34, 34, 34 | 168 |
| 43 | 9, 9, 9, 8, 8 | 34, 34, 34, 35, 35 | 172 |
| 44 | 9, 9, 9, 9, 8 | 35, 35, 35, 35, 36 | 176 |
| 45 | 9, 9, 9, 9, 9 | 36, 36, 36, 36, 36 | 180 |
| 46 | 10, 9, 9, 9, 9 | 36, 37, 37, 37, 37 | 184 |

### Kesin sıralama

- A ve B için toplam A × adet B ile toplam B × adet A karşılaştırılır. 252 / 30 ile 210 / 25 gerçekte eşittir. 251 / 30 ile 259 / 31 ekranda bir basamakta 8,4 görünebilir fakat ilk değer daha büyüktür.
- 40 öğrencide T01 ve T02 eşitse T03 ve T04 üyeleri iki projenin her birine tekrar oy verir. Her aday için en fazla 20 geçerli oy vardır. İlk tur puanları ek oylarla birleştirilmez.
- Dört takımın tamamı eşitse herkes diğer üç takımı puanlar. Sonra yalnız T02 ve T04 eşit kalırsa bu iki takımın dışındakiler aralarındaki sırayı belirler.
- 180. saniyede gelen oy kabul edilmez. Aynı hesaptan iki cihazla eşzamanlı gönderimde bir katılım ve bir artış olmalıdır. Açık turda yalnız katılım görüntülenir.

> **Yayımdan önce** — Tur kapanmış, her aday en az bir oy almış ve eşitlikler çözülmüş olmalıdır. Program aşımı kura için gerekçe değildir. Sonuçları yalnız yönetici onayı kesinleştirir.

## 22. Yönetim ekranı örneği

Yönetici önce kayıt durumunu ve bekleyen başvuruları görür. Sınıf listesi oluşunca takımlar hazırlanır. Görseldeki hesaplar ve sayılar yalnız prova içindir.

**Yönetici görünümü** · Sol menü, kayıt sayıları, bekleyen başvurular, kontrol adımları ve dört güncel dosya.

### Kullanım denetimleri

- Telefon ekranında liste ve işlem düğmeleri taşmamalı. Sürüklemenin yanında seçimle atama olmalı. Öğrenci adı ile e-postası aynı satırda ayırt edilebilmeli.
- Kalıcı yayım öncesi takım adı, kişi sayısı ve kaptan açıkça görülmeli. İptal seçeneği taslağı değiştirmemeli.
- Başvuru onayı, kod verme ve yayım işlemleri ayrı olmalı. Bekleyen öğrenci ile yanlış e-posta sahibi birbiriyle otomatik birleştirilmemeli.

> **Rol denetimi** — Hem hoca hem temsilci aynı sınıfı yönetir. İki hesap öğrenci ekranındaki puanlama ve takım üyesi sayısının dışındadır.

## 23. Kurulum ve veri ayrımı

Yerel prova, kalıcı yerel kurulum ve bulut sürümü üç ayrı çalışma ortamıdır. Ortamların kendiliğinden öğrenci verisi kopyalamasına izin verilmez.

| Ortam | Kimlik ve veri | Amaç |
| --- | --- | --- |
| Yerel prova | Bellekteki örnek sınıf, sahte kişiler | Arayüz ve yayın akışını denemek |
| Kalıcı yerel | Node.js 24, yerel SQLite, iki kurulum bağlantısı | Tek bilgisayarda kayıt ve veri kalıcılığı |
| Bulut hedefi | Özel GitHub, Vercel ve Supabase Auth ile PostgreSQL | Farklı cihazlardan gerçek sınıf erişimi |

### İlk sürümde kullanılan teknik değerler

Şifre 10–128 karakterdir. Oturum 8 saat sürer. Şifre kodu 15 dakika geçerlidir ve 5 hatalı denemeden sonra yenisi gerekir. Bunlar ilk sürüm için seçilmiş teknik varsayılanlardır. Takvimdeki gerçek tarihler yönetici girene kadar boş kalır.

### Bulut hazırlığı

1. Özel projede yalnız uygulama dizinini kullan. Gerçek kişileri, yerel veritabanını, gizli değerleri ve test hesaplarını sürüm geçmişine ekleme.
2. Ayrı bir test projesinde şemayı kur. İki gerçek yönetici hesabının kimliklerini doğru sınıfa bağla. Herkese açık doğrudan üyeliği kapat. Uygulama üzerinden yapılan kayıt yönetici onayı beklesin.
3. Sunucu sırlarını yalnız çalıştığı ortamda tanımla. Kimlik hizmetinde oluşan kayıt ile sınıf başvurusu ayrı işlemlerdir. Yarım kalan başvuruyu yönetici incelemeden bir üyeye bağlama.
4. Test sınıfında kayıt, kod, yayım ve kapsam denetimlerini gerçek bulut servisleriyle tekrarla. Cihaz saatini değiştirmenin kapanışı etkilemediğini göster.
5. İki yönetici oturumu, doğru cuma, yedekten dönüş, ücretsiz kota, güvenli adres ve belgeler doğrulandıktan sonra sınıf bağlantısı paylaşılabilir.

> **Geri dönüş** — Yeni kurulumu ayrı veritabanı veya şemada dene. Hatalı dağıtımda bir önceki çalışan sürüme dön. Çalışan sınıfın tablolarını veya eski sürümlerini topluca silme.

## 24. İlk sürüm ve teslim ölçütleri

Bu sürümde öncelik kayıt ve takım yayımıdır. PRD’nin kapsamı uygulamanın hedefini gösterir. İlk kod paketinin sınırları aşağıdadır.

| Parça | İlk paketin durumu | Sonraki kontrol |
| --- | --- | --- |
| Yerel hesaplar | Kayıt, giriş, bekleme, onay ve tek kullanımlık kod | Gerçek Supabase oturumu |
| Sınıf ve takım | Atama, taslak, kaptan seçimi, yayım ve kilit | İki cihazla bulut provası |
| Belgeler | Dört güncel dosya ve yetkili indirme | Gerçek alan adında indirme |
| Takvim | Kayıt kapanışı, proje ve üç teslim aralığı | İstisnalar, uyarılar ve duyurular |
| Teslim | Ürün kuralları tanımlı | Özel depoya yükleme ve inceleme |
| Arşiv | Doğrulama ve onay kuralları tanımlı | Bozuk ZIP ve kısmi hata denemesi |
| Sunum ve oy | Süreler, ek turlar ve gizlilik tanımlı | Canlı program, oylama ve yayım |
| Dağıtım | Kurulum dosyaları hazır | Gerçek hizmet ayarları ve kabul |

### Geliştirme sırası

1. Önce kayıt ve takım işlevlerini iki ayrı tarayıcıda doğrula. İlk kayıt bağlantısı için gerekli bulut kontrollerini tamamlarken öğrencilerin çalışmasını geciktirme.
2. Takvim istisnalarını ve site içi bildirimleri ekle. Ardından sürümlü teslim ve incelemeyi doğrula. İndirilemeyen bir sürümü teslim edilmiş sayma.
3. Program ve oylama akışını sınıf verisi olmadan dene. 40 ve 46 kişilik örneklerle prova yap. Son olarak 15 kabul testinin her biri için kanıt veya açık hata oluştur.

> **Teslim kuralı** — Sadece yerel denemesi yapılan işlevi canlı kullanım için doğrulanmış sayma. Başarılı bir eski prova yeni sürümdeki yetki, dosya ve oylama testlerinin yerini tutmaz.
