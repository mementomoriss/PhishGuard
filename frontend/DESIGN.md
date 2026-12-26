# Tasarım sistemi

Bu belge PhishGuard arayüzündeki tasarım kararlarını ve gerekçelerini anlatır. Renkler, yazı boyutları ve ortak ölçüler tek yerdedir: [`src/app/globals.css`](src/app/globals.css). İki istisna vardır: sekme ikonunun renkleri kendi dosyasında, sütun genişlikleri ilgili bileşendedir.

## Yaklaşım

Arayüzü kullanan kişi bir e-postaya güvenilip güvenilmeyeceğine karar vermek ister. Bu yüzden ekranlar hep aynı sırayı izler: önce karar, sonra nedeni, sonra kanıtı.

Kararları üç kural belirliyor:

1. **Her rengin tek bir anlamı vardır.** Kırmızı durdurur: tehlikeli e-posta veya silme. Amber dikkat ister: şüpheli e-posta veya bir sorun. Yeşil yolunda demektir: güvenli e-posta, çalışan API, biten işlem. Mavi yalnızca süren veya sonucu hazır analizi ve üzerine gelinen konuyu gösterir. Logo dışında geri kalan her şey nötrdür.
2. **Arayüz bildiğinden fazlasını söylemez.** Backend'in vermediği trend, yüzde değişim veya ilerleme çubuğu yoktur. Bir bilgi eksikse yerinde nedeni yazar.
3. **Düzen çizgi ve hizalamayla kurulur.** İçerik gölgeli kartlara bölünmez; listeleri ince bir çerçeve sınırlar. Böylece geniş ekrana çok kayıt sığar ve göz satırları kolay izler. Telefonda aynı işi bölümlerin arasındaki zemin şeritleri görür.

## Risk ölçeği

Ürünün tekrar eden tek grafik öğesi, zarfların üzerindeki yönlendirme kodunu andıran çubuk dizisidir. Çubuklar backend'in karar eşiklerinde (30 ve 70) aralanır; ölçek bu sayede renk olmadan da okunur.

| Yer | Biçim |
| --- | --- |
| Tablo satırları | 10 çubuk, yanında sayı |
| Sonuç sayfası | 100 çubuk |
| Telefonda e-posta kartları ve sonuç | 10 parçalı halka, ortasında sayı |
| E-posta analizi rehberi | Eşikleri açıklayan renkli ölçek |
| Genel bakış puan dağılımı | Aynı eşiklerde aralanan sütunlar |
| Analiz sürerken | Hareket eden çubuklar; ilerleme oranı göstermez |
| Logo | G harfinin halkası: aynı üç renk, aynı oranlar |

Ölçeğin rengi puanın aralığını, etiketin rengi kararı gösterir. İkisi yalnızca karantinadan serbest bırakılan e-postalarda ayrışır; orada etiket renksizdir ve "Serbest bırakıldı" yazar.

## Logo

Logo, adın kısaltmasıdır: düz renklerle çizilmiş kalın ve geometrik bir "PG". İki harf aynı ızgarada durur; çizgi kalınlığı yüksekliğin beşte biridir ve bütün eğriler çember parçasıdır.

- G'nin halkası risk ölçeğidir: üstte yeşil, solda amber, altta kırmızı, ölçekle aynı 30/40/30 oranında. P harfi ve G'nin kolu mavidir.
- Google'ın dört renkli, düz logo dilinden yararlanır ama G'sinin kopyası değildir: harfin çizimi, renklerin sırası ve tonları farklıdır. Sahte gönderenleri yakalayan bir ürünün logosu başka bir markanınkiyle karışmamalı.
- Koyu temada renkler açılır. Sekme ikonu ([`src/app/icon.svg`](src/app/icon.svg)) aynı çizimdir ve 16 pikselde de okunur.

## Renk

| Token | Kullanım |
| --- | --- |
| `canvas`, `surface`, `raised` | Zemin, içerik yüzeyi, açılan pencereler |
| `hover`, `selected` | Üzerine gelinen ve seçili öğeler. `selected` telefonda düğmelerin, alanların ve renksiz kutuların zeminidir |
| `line`, `control`, `track` | Ayırıcı çizgi, form kenarlığı, grafiklerin boş bölümü |
| `text`, `muted` | Ana ve ikincil metin |
| `faint` | Yalnızca süs ikonları |
| `brand` | Birincil düğme, işaretli onay kutusu, bekleme çubukları |
| `accent` | Süren veya sonucu hazır analiz, üzerine gelinen konu, metin seçimi |
| `logo-*` | Yalnızca logo |
| `deliver`, `tag`, `quarantine` | Kararlar ve durumlar. Düz hali işaretler ve grafikler, `-text` yazılar, `-tint` zeminler içindir |
| `danger` | Silme. Düz hali silen düğmeyi doldurur; `-text` ve `-tint` onay penceresini açan düğme içindir |

- Her token açık ve koyu değerini birlikte taşır (`light-dark()`). Bileşenlerde temaya özel renk yazılmaz.
- Koyu tema açık temanın tersi değildir. Yüzeyler yükseldikçe açılır, karar renkleri koyu zemine göre ayrıca seçilmiştir.
- Tailwind'in hazır renkleri kapalıdır. Token olmayan bir renk derlenmez.
- Kontrast otomatik test edilir ([`tests/unit/tokens.test.ts`](tests/unit/tokens.test.ts)): metinde en az 4,5:1, işaretlerde en az 3:1.

### Renklerin anlamı

| Renk | E-postada | Arayüzde |
| --- | --- | --- |
| Kırmızı | Karantina, 70 ve üzeri puan, yüksek riskli bağlantı, VirusTotal'ın zararlı bulgusu | Silme düğmesi |
| Amber | Şüpheli karar, 30–69 puan, orta riskli bağlantı, VirusTotal'ın şüpheli bulgusu, gönderen adındaki farklı adres | Hata iletisi, ulaşılamayan API, başarısız analiz |
| Yeşil | Güvenli karar, 30'un altındaki puan | Çalışan API, tamamlanan işlem |

- "Sil" listede kırmızı çerçeve ve yazıyla durur; telefonda çerçevenin yerini açık kırmızı bir zemin alır. Dolu kırmızı, onay penceresinde işi yapan düğmeye ayrılmıştır. Her satırda dolu kırmızı bir düğme olsaydı risk çubuklarını bastırır, silmeyi de asıl iş gibi gösterirdi.
- "Serbest bırak" yeşil değildir. Yeşil bir düğme, tehlikeli bulunan bir e-postanın güvenli olduğunu söylerdi. Serbest bırakılan e-postanın "Teslim" etiketi de aynı nedenle renksizdir.

### Kararların gösterimi

| Karar | Backend'de | Renk | İkon | Toplamlardaki adı (telefonda) |
| --- | --- | --- | --- | --- |
| Teslim | `DELIVER` | Yeşil | Daire | Güvenli e-posta (Güvenli) |
| İnceleme | `TAG` | Amber | Üçgen | Şüpheli e-posta (Şüpheli) |
| Karantina | `QUARANTINE` | Kırmızı | Sekizgen | Karantinada |

Karar, gösterildiği her yerde yazı ve ikonla birlikte gelir. İkonların dış hatları farklı olduğu için gri tonlamada da ayırt edilir. Üç renk, renk körlüğü simülasyonuyla da denetlendi.

## Yazı

Yazı tipi her yerde Open Sans'tır. E-postadan gelen metinde fontun iki seçeneği açılır: büyük `I` ve `J` tırnaklı, sıfır ortası çizgili yazılır. Böylece `paypaI` ile `paypal` veya `0` ile `O` karışmaz; sahte adresler tam da bu benzerlikten yararlanır. Bağlantıların alan adında ve gönderenin adresinde harflerin arası biraz daha açıktır (`letters-apart`, 0,04 em); yoksa bu yazı tipinde `rnicrosoft`, `microsoft` gibi okunuyordu. Kod ve adresler için ikinci bir yazı tipine de gerek kalmaz.

Dosya projenin içindedir ([`src/app/fonts/`](src/app/fonts)), dışarıya istek gitmez. Yalnızca Latin harflerini ve 400–700 ağırlıklarını içerir (35 KB). Diğer alfabeler bilgisayarın kendi yazı tipiyle görünür. SIL Open Font License metni dosyanın yanındadır.

| Ad | Boyut / satır | Telefonda | Kullanım |
| --- | --- | --- | --- |
| `tab` | – | 11 / 14 px | Sekmelerin adı |
| `caption` | 12 / 16 px | aynı | Grafik ekseni, sayı altı notu, kartta saat |
| `label` | 13 / 20 px | 13 / 18 px | Tablo başlığı, ikincil bilgi |
| `body` | 14 / 22 px | 14 / 20 px | Gövde metni |
| `lead` | – | 15 / 20 px | E-posta kartında konu |
| `section` | 16 / 24 px | 16 / 22 px | Bölüm başlığı |
| `title` | 20 / 28 px | 20 / 26 px | Sayfa başlığı |
| `figure` | 28 / 36 px | 24 / 28 px | Toplamlar |
| `verdict` | 32 / 40 px | 20 / 26 px | Analiz kararı |
| `score` | – | 32 / 32 px | Sonuç halkasındaki puan |

Telefondaki boyutlar Instagram ve Facebook'unkilere yakındır, nasıl ölçüldükleri [Telefon](#telefon) bölümündedir. Ağırlıklar 400, 500 ve 600'dür; telefonda başlıklar ve büyük sayılar 700'dür. Sayılar sabit genişlikte yazılır, böylece sütunlarda hizalı durur. Ölçüler `rem` olduğu için tarayıcının yazı boyutu ayarına uyar. Dokunmatik ekranda alanların içindeki yazı 16 px'tir; daha küçük olsaydı iPhone alana dokununca sayfayı büyütürdü.

## Ölçüler

| Konu | Karar |
| --- | --- |
| Boşluk | Bölümler ve listeler arasında 4 px'in katları, küçük öğelerin içinde 2 px'in katları |
| Düğme ve alan yüksekliği | 36 px, tablette 44 px. Telefonda da 36 px görünür, ama çevresindeki 4 px de düğmeye aittir: parmak 44 px bulur. Orada arama alanı 40 px; dosya seçen, analizi başlatan ve onay penceresindeki düğmeler 44 px'tir. Tema ve karar seçicilerinde yükseklik grubun tamamına aittir; telefonda her seçenek 32 px görünen, 44 px'e dokunulan ayrı bir düğmedir |
| Liste içi boşluk | Kenar ile yazı arasında 16 px, satırın üstünde ve altında 12 px (telefonda 14) |
| Telefonun çubukları | Üstteki 48 px, alttaki 52 px. Çentik, yuvarlak köşe ve iPhone'un alt çizgisi için gereken pay bunlara eklenir |
| Köşe yarıçapı | Etiket 4, düğme 6, panel ve liste çerçevesi 8 px. Telefonda 4, 8 ve 12 px; alttan açılan pencerede 16 px. Telefonda arama, seçim düğmeleri ve karar filtresi tam yuvarlaktır |
| Gölge | Yalnızca sayfanın üzerinde duranlarda: pencereler, serbest bırakma ve silme bildirimi |
| İkon | Lucide; metin yanında 14–20 px, düğmede tek başına 16–24 px, sekmelerde 24 px, toplam kutularında 20 px, kararda 32 px (telefonda 20). Boş sayfada 24 px, yükleme alanında 28 px; ikisi de telefonda 64 px'lik bir daire içinde 28 px |
| Katman | Telefonun çubukları ile serbest bırakma ve silme bildirimi 10, içeriğe atlama bağlantısı 20. Pencereler tarayıcının kendi üst katmanını kullanır |
| İçerik genişliği | En çok 1472 px, iki yandaki 32'şer px boşluk dahil. Paragrafta 65 karakter (yaklaşık 480–600 px), bir iki cümlelik açıklama ve uyarılarda 800 px |

## Hareket

Hareket yalnızca bir şey bildirdiğinde kullanılır:

- Üzerine gelme rengi 100 ms'de değişir.
- Yükleme iskeleti 320 ms sonra belirir. React onu en az 300 ms ekranda tuttuğu için daha kısa bir bekleme, hızlı cevaplarda da iskeletin bir an görünüp kaybolmasına yol açardı.
- Risk ölçeği sonuç açılınca bir kez dolar (480 ms).
- Telefonda pencereler alt kenardan yükselir (220 ms), basılan düğme hafifçe küçülür ve toplam kutuları sayfayı kendi e-postalarına kaydırır.
- Bekleme sırasında çubuklar ve yenileme ikonu hareket eder.

İşletim sisteminde hareketi azaltma seçiliyse bunların hepsi durur.

## Yerleşim

| Genişlik | Gezinme | İçerik |
| --- | --- | --- |
| 768 px altı (telefon) | Altta dört sekme, üstte her sayfada aynı çubuk | [Telefona göre](#telefon) çizilmiş tek sütun |
| 768–1279 px | Etiketli ikon şeridi | Tek geniş sütun, özetler altta yan yana |
| 1280 px ve üzeri | Kenar çubuğu | Ana içerik ve sağda özet sütunu |

Sonuç sayfası hangi e-posta olduğunu söyleyerek başlar: konu, gönderen ve adres uyarısı her genişlikte kararın üstündedir. E-postanın diğer bilgileri 1280 px'ten itibaren sağda, daha dar ekranda en sonda durur.

### Telefon

Telefon görünümü geniş ekranın daraltılmış hâli değildir. Aynı verileri gösterir, ama düzeni tek elle ve başparmakla kullanıma göre ayrıca çizilmiştir.

Ölçüler insanların telefonda alıştığı ölçülerdir. Instagram ve Facebook'un herkese açık sayfaları 26 Aralık 2026'da 393 px genişliğinde açılıp ölçüldü:

| | Instagram | Facebook | PhishGuard |
| --- | --- | --- | --- |
| Gövde yazısı | 14 px | 15 px | 14 px |
| İkincil yazı | 12 px | 12–13 px | 12–13 px |
| Bölüm başlığı, sayfa adı | 16, 20 px | 17, 24 px | 16, 20 px |
| Düğme | 36 px, kayıt formunda 42–44 px | 36 px | 36 px, asıl işlemde 44 px |
| Arama | 40 px | – | 40 px |
| Üst ve alt çubuk | 44, 45–50 px | – | 48, 52 px |
| İkon | 24 px | 24 px | 24 px |
| Kenar boşluğu | 16 px | 16 px | 16 px |

Open Sans aynı boyutta onların yazı tipinden biraz daha büyük görünür; 14 px bu yüzden Facebook'un 15'ine denktir. Çubuklar biraz daha yüksektir, çünkü sekmelerin adları da yazar ve üstteki logo da bir bağlantıdır.

- **Sekmeler:** Genel bakış, Analiz, Karantina ve Tehditler her sayfada altta, başparmağın altında durur. Sıraları kenar çubuğundakiyle aynıdır. Açık sayfanın sekmesine yeniden basmak sayfanın başına götürür, filtreler kalır. Sayı rozeti yoktur: kırmızı yalnızca tehlike ve silme demektir, "okunmamış" gibi bir bilgi de backend'de yoktur.
- **Üst çubuk:** Logo, "PhishGuard" ve ayarlar. Her sayfada aynıdır, sayfa değişince ve kaydırınca yerinde durur. Logoya basınca ilk sayfa açılır. Telefon yan çevrilince çubuk sayfayla birlikte kayar ve yer içeriğe kalır.
- **Sayfanın adı:** Sayfanın içinde, en üstte başlık olarak durur; altında verinin okunduğu saat, sağında yenileme düğmesi vardır. Sonuç sayfasında başlığın solunda geri oku bulunur; gelinen listeye, filtreleriyle birlikte kalınan yere döner.
- **Toplamlar:** İkişerli duran dört kutu. Dokununca saydıkları e-postalar açılır. Güvenli, Şüpheli ve Karantinada kutuları kendi renklerindedir. Karantinada dışındakiler Genel bakış'taki listeyi filtreler; o liste son 50 e-postayı kapsar ve bunu başlığında yazar. "Güvenli" sayısına serbest bırakılanların da girdiği kutuların altında yazar.
- **Liste:** Tablo yerine alt alta kartlar vardır. Üstte puan halkası, gönderenin adı, altında adresi ve sağda kısa saat ("15:20", "Dün 02:44", "24 Ara 20:04"); altında ekran genişliğinde en çok iki satır konu; en altta karar durur. Kartın her yeri e-postayı açar. Gönderenin adresi kısaltılmaz. Yalnızca 240 karakteri aşan bir adres kesilir ve kesildiği yazılır; o zaman da sonu kalır, çünkü kime ait olduğunu sonu söyler.
- **İşlemler:** Karantinadaki her kartta "Serbest bırak" ve "Sil" yan yana, eşit genişlikte iki düğmedir. Kararın yerinde dururlar, çünkü o sayfada bütün kararlar aynıdır. İkisi de önce sorar. Soru penceresinde "Vazgeç" en altta, başparmağa en yakın yerdedir. Telefon yan çevrilince iki düğme yan yana durur, böylece sorunun tamamı görünür.
- **Çift dokunma:** Parmağın altına yeni gelen bir şey ilk 0,4 saniye dokunuşa cevap vermez: açılan pencere, pencere kapanınca altından çıkan sayfa, pencerede beliren hata, analiz başlayınca çıkan "İptal", listeye eklenen kartlar. İkinci dokunuş bu yüzden hiçbir şeyi onaylamaz, yeniden göndermez, iptal etmez veya açmaz.
- **Karantina sayfaları:** Aramanın yalnızca açık sayfayı kapsadığı listenin hemen üstünde yazar. İlk sayfada "Daha eski", ancak sayfanın tamamı gösterilince çıkar. "25 tane daha göster" ile alt alta dursalardı aynı işi yapıyor sanılır, aradaki kayıtlar atlanırdı.
- **Tehditler:** Her kartta e-postayı ele veren en ağır iki sinyal ve her birinin en çok iki kanıtı durur. Kalanların sayısı yazılır, hepsi sonuç sayfasındadır.
- **Bölümler:** Bölümler ve kartlar ekranın bir kenarından ötekine uzanır. Aralarını 8 px'lik bir zemin şeridi ayırır; çerçeve ve gölge yoktur.
- **E-posta analizi:** Dosya seçme düğmesi ekran genişliğindedir. Dosya seçilince "E-postayı analiz et" ve "Değiştir" alt alta durur. Kaydetme yardımı, puanın anlamı ve nelerin denetlendiği altta kapalı üç başlıktır.
- **Sonuç:** Kararın renginde bir zeminde büyük puan halkası, altında karar ve iki düğme durur. Düğmeler ekranın altına sabitlenmez, çünkü nedenlerden önce basılmaya çağırırlardı.
- **Yana yatık ve büyütülmüş ekran:** Telefon yana yatırılınca sekmeler alçalır, sonuç sayfasında halka karar yazısının soluna geçer. Sayfa iki katına büyütülünce yan yana duranlar alt alta gelir ve hiçbir şey yana taşmaz.
- **Haberler:** API'ye ulaşılamadığını sekmelerin üstündeki bir satır söyler. Başka sayfadayken süren analizin durumu ("Sürüyor", "Hazır", "Başarısız") sekmesinde, adının yerinde yazar. Serbest bırakma ve silme bildirimi sekmelerin hemen üstünde belirir. Üçü de sayfanın üzerinde durur, altındakileri itmez.

### E-posta analizi sayfası

Sayfa her an tek bir işi öne çıkarır ve düğmeyi, etkilediği şeyin yanına koyar:

1. Başta yalnızca yükleme alanı ve içinde "Dosya seç" vardır. Gönderilecek bir şey yokken analiz düğmesi de görünmez.
2. Dosya seçilince aynı çerçevede dosyanın adı, altında VirusTotal seçeneği ve "E-postayı analiz et" durur.
3. Analiz sürerken çerçevenin yerini geçen süre ve "İptal" alır, sonra sonuç açılır.
4. Analiz başarısız olursa nedeni çerçevenin içinde yazar ve dosya seçili kalır. Yeniden denemek için aynı düğmeye basılır.

1024 px ve üzerinde alanın yüksekliği ilk üç adımda aynıdır, altındakiler yerinde kalır. Puanın anlamını anlatan rehber 1024 px'ten itibaren sağda, daha dar ekranda formun ardındadır. Nelerin denetlendiği en altta yazar.

### Dar ekranda tablolar

Tablo, pencerenin değil kendi genişliğine bakar: yer daraldıkça sütunlar sırayla e-postanın altına iner. E-posta listeleri telefonda tablo olmaktan çıkar; bağlantı ve ek tabloları tek sütuna iner. Hiçbir sayfa yana kaymaz, telefonda iki katına büyütülünce de. Uzun adresler satır içinde bölünür.

### Yerinde duran ekran

Tıklamak, filtrelemek veya beklemek sayfayı yana kaydırmaz ve düğmeleri yerinden oynatmaz. Aşağı doğru yalnızca yeni gelen içerik yer açar: açılan yardım metni, hata iletisi, geniş ekranda serbest bırakma ve silme bildirimi.

- Kaydırma çubuğunun yeri, kaydıracak bir şey olmasa da boş durur. Kısa sayfadan uzun sayfaya geçince veya bir bölüm açılınca içerik yana kaymaz.
- Tarih, puan ve karar sütunlarının genişliği tablonun genişliğinden hesaplanır, satırlardan değil. Filtre değişince sütunlar yerinde kalır.
- Yenile düğmesinin yazısı değişmez, yalnızca ikonu döner. Çalışırken yazısı değişen onay düğmesi, baştan en uzun yazısı kadar geniştir.
- Karantina sayfaları arasındaki iki bağlantı her sayfada aynı yerdedir. Gidilecek sayfa yoksa soluk görünür.
- Bir pencere açıkken arkadaki sayfa kaydırılmaz.
- Süren analizin durumu menüde öteki öğeleri itmez: kenar çubuğunda adın yanında, ikon şeridinde ve telefonda adın yerinde yazar.

## Bileşen kararları

- **Tablo:** İnce bir çerçevesi, hafif koyu zeminli bir başlığı ve satırlar arasında yatay çizgileri vardır. Üzerine gelinen satır kenardan kenara renklenir, yazılar çerçeveye değmez. Konu satırın başlığı ve ayrıntıya giden bağlantıdır; gönderen altında durur.
- **Karantina nedenleri:** Ayrı sütunda değil, bilindiğinde e-postanın altında yazar. Backend nedenleri saklamadığı için sütun neredeyse her satırda boş kalırdı.
- **Birincil düğme:** Dolu düğme sıradaki iştir. Bir sayfada yalnızca bir tane bulunur; onay penceresinin kendi düğmesi vardır.
- **Karar filtresi:** Telefonda dört seçenek yan yana duran ayrı düğmelerdir; seçili olan koyudur, sayıları yazılmaz. Sayfa iki katına büyütülünce ikişerli iki satır olur.
- **Sıralama ve dönem:** Geniş ekranda tarayıcının kendi açılır listesidir. Telefonda seçenekler alttan açılan pencerede, 48 px'lik satırlardadır; tarayıcının orada çizdiği liste ekrandan taşabiliyordu.
- **Grafik:** Karar dağılımı halka yerine ortak başlangıçlı yatay çubuklarla gösterilir, çünkü uzunluk karşılaştırmak açı karşılaştırmaktan kolaydır. Bütün değerler yazılıdır, fareyle üzerine gelmek gerekmez.
- **Onay penceresi:** Serbest bırakma ve silme geri alınamadığı için onay ister. Odak "Vazgeç" düğmesinde başlar ve işlemin yalnızca kaydı etkilediği yazılır. Silmeyi onaylayan düğme dolu kırmızıdır. Cevap gelmezse pencere, değişikliğin yine de yapılmış olabileceğini söyler ve kapanınca kaydı yeniden okutur.
- **Mesajlar:** Bildirim balonu kullanılmaz. Her mesaj ilgili olduğu yerde durur ve kendiliğinden kaybolmaz. Tek istisna serbest bırakma ve silme bildirimidir: satırı listeden çıktığı için, liste kaydırılsa da görünür kalır. Geniş ekranda üstte, telefonda sekmelerin üstünde durur. Onu da kullanıcı kapatır.
- **Süren analiz:** Kullanıcı başka sayfadayken menüde "Sürüyor", "Hazır" veya "Başarısız" yazar. Sonuç hazır olunca aynı öğe doğrudan onu açar.
- **Bağlantılar:** E-postadaki adresler `hxxp://ornek[.]com` biçiminde yazılır ve tıklanamaz. Gerçek alan adı kalın gösterilir.

## Durumlar

| Durum | Ne gösterilir |
| --- | --- |
| Başlangıç | Yükleme alanı, puanın anlamı, nelerin denetlendiği |
| Yükleniyor | Gerçek başlık, veri yerine iskelet |
| Analiz sürüyor | Geçen süre ve iptal düğmesi |
| Boş | Neden boş olduğu ve sonraki adım |
| Hata | Ne olduğu, ne yapılabileceği, uygunsa "Tekrar dene" |
| Backend kapalı | Sayfada açıklama, kenar çubuğunda bağlantı durumu; telefonda sekmelerin üstünde bir satır |
| Kısmi veri | Okunabilen bölümler görünür, okunamayan bölüm kendi hatasını gösterir |
| Backend'in vermediği bilgi | Tahmin yerine kısa bir not, örneğin "API, nedenleri kaydetmiyor" |

## Metin dili

- Arayüz yalnızca Türkçedir; tarayıcının dili bunu değiştirmez. Bütün metinler [`src/lib/texts.ts`](src/lib/texts.ts) dosyasındadır. Tek istisna `src/app/global-error.tsx`: uygulama hiç açılamazsa görünen metinler orada yazılıdır.
- Sayı, tarih ve boyutlar Türkçe yazılır: 1.284, %79, 26 Ara 2026, 1,5 MB.
- Düğmeler yaptıkları işi söyler: "E-postayı analiz et", "Serbest bırak", "Sil".
- Hata mesajı önce ne olduğunu, sonra ne yapılacağını söyler. Kullanıcıyı suçlamaz.
- Puan "olasılık" diye anılmaz. Backend puanı sinyalleri toplayarak hesaplar.
- "e-posta" satır sonunda ikiye bölünmez. Tireden sonraki görünmez birleştirici karakteri aynı dosya kendisi ekler; metinlere yazmak gerekmez.

## Erişilebilirlik

Hedef WCAG 2.2 AA. Tasarımı doğrudan etkileyen kararlar:

- Bütün işlemler klavyeyle yapılır. Sürükleyip bırakmanın yanında dosya seçme düğmesi vardır.
- Odak, klavyeyle gezinirken her öğede görünür: düğme ve bağlantıların çevresinde yazı renginde 2 px çerçeve belirir, metin kutularının ve açılır listelerin kendi kenarlığı yazı rengine döner. Fareyle tıklamak hiçbir öğede çerçeve çıkarmaz, kutuların kenarlığını da değiştirmez; tıklanan metin kutusunda yalnızca imleç yanıp söner.
- Analiz başlayınca, bitince veya hata verince ve bir pencere kapanınca odak ilgili yere taşınır. Basılan düğme işini bitirip kaybolursa odak onun yerine gelen içeriğe geçer.
- Odaklanan öğe, yerinde duran çubukların veya bildirimin altında kalmaz.
- Telefonda düğmelerin, sekmelerin ve kartların dokunulan alanı en az 44 × 44 px'tir. Arama alanı 40 px yüksekliğinde ve ekran genişliğindedir.
- Windows'un karşıtlık temalarında seçili öğeler sistemin seçim rengini alır.
- Grafiklerin ekran okuyucu için metin karşılığı vardır.
- Bilgisayarda yüzde 400, telefonda yüzde 200 büyütmede yana kaydırma gerekmez.

Nelerin gerçekten test edildiği [README](README.md#testler) içindedir.

## Bilerek yapılmayanlar

Gradyan, neon, parlama ve cam efekti; süs amaçlı grafik; karşılama bölümü; profil veya bildirim gibi çalışmayan alanlar; onaylama ya da geri yükleme gibi backend'de karşılığı olmayan düğmeler.

Telefonda ayrıca:

- **Yana kaydırarak silme yok.** Silme ve serbest bırakma geri alınamaz, bu yüzden bir parmak hareketiyle başlamaz.
- **Aşağı çekerek yenileme yok.** Tarayıcı sekmeyi baştan yükler ve yalnızca o sekmenin bildiği analiz nedenleri silinirdi. Yenileme düğmesi yalnızca veriyi yeniden okur.
- **Sonsuz kaydırma yok.** Liste, altındaki düğmeyle adım adım uzar. Sayfanın sonunda duran bilgilere böylece ulaşılabilir.

## Yararlanılan kaynaklar

Hiçbir ürünün görünümü kopyalanmadı. Kaynaklardan şu kararlar çıktı:

| Kaynak | Arayüzdeki karşılığı |
| --- | --- |
| IBM Carbon: [data table](https://carbondesignsystem.com/components/data-table/usage/), [status indicators](https://carbondesignsystem.com/patterns/status-indicator-pattern/), [type sets](https://carbondesignsystem.com/elements/typography/type-sets/) | Durumun en az iki işaretle (renk, şekil, yazı) gösterilmesi, küçük ve sıkı yazı ölçeği |
| Material Design ve Android: [window size classes](https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes), [adaptive navigation](https://developer.android.com/develop/adaptive-apps/guides/build-adaptive-navigation) | Genişliğe göre alt sekmeler, ikon şeridi ve kenar çubuğu |
| Nielsen Norman Group: [ten heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [error messages](https://www.nngroup.com/articles/error-message-guidelines/), [skeleton screens](https://www.nngroup.com/articles/skeleton-screens/), [dashboards](https://www.nngroup.com/articles/dashboards-preattentive/) | Hata metinlerinin yapısı, bekleme durumları, halka yerine çubuk grafik |
| W3C: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) ve [radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) örnekleri | Kontrast, odak yönetimi, 320 px yeniden akış, sürüklemeye alternatif |
| [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui), [Vercel](https://vercel.com/design/guidelines), [Cloudflare Kumo](https://kumo-ui.com/), [GitHub Primer](https://primer.style/product/getting-started/foundations/color-usage/), [Stripe](https://stripe.com/blog/accessible-color-systems) | Geri planda kalan gezinme, az sayıda anlamsal renk, kısmi hata gösterimi |
| [Microsoft Defender](https://learn.microsoft.com/en-us/defender-office-365/mdo-email-entity-page), [VirusTotal](https://docs.virustotal.com/docs/results-reports), [Sublime](https://docs.sublime.security/docs/attack-score) | Önce karar, sonra neden, sonra kanıt sırası; zararsızlaştırılmış bağlantılar |

m3.material.io sayfalarının metni otomatik okunamadığı için Material kuralları Android belgelerinden ve [material-web](https://github.com/material-components/material-web) token dosyalarından alındı.
