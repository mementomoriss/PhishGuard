# PhishGuard web arayüzü

PhishGuard'ın FastAPI backend'i için Türkçe web arayüzü. `.eml` dosyası yüklenir, backend analiz eder, arayüz kararı ve nedenlerini gösterir. Analiz edilen e-postalar Genel bakış, Karantina ve Tehditler sayfalarında izlenir.

Ekrandaki her sayı ve kayıt çalışan backend'den gelir. Uygulamada örnek veri modu yoktur.

| Belge | İçerik |
| --- | --- |
| [API_INTEGRATION.md](API_INTEGRATION.md) | Backend bağlantısı, doğrulanmış şemalar, backend için öneriler |
| [DESIGN.md](DESIGN.md) | Tasarım kararları ve kaynakları |
| [DEMO.md](DEMO.md) | Pazartesi sunumu için akış |

## Çalıştırma

Gerekenler: Node.js 24 ve Python 3.

PowerShell "running scripts is disabled" diyerek komutları reddederse, o terminalde önce `Set-ExecutionPolicy -Scope Process RemoteSigned -Force` yazın. Her yeni terminalde bir kez gerekir.

### 1. Backend

Proje kökünde, PowerShell ile:

```powershell
python -m venv venv
venv\Scripts\Activate.ps1
pip install fastapi uvicorn python-multipart sqlalchemy python-dotenv requests beautifulsoup4 tldextract

$env:DATABASE_URL = "sqlite:///phishguard.db"
python -m backend.database.init_db
python -m uvicorn backend.main:app --port 8000
```

Veritabanı dosyası proje kökünde oluşur ve e-posta bilgisi içerir; git'e eklemeyin. `C:/PhishGuard/.env` dosyasında `DATABASE_URL` zaten tanımlıysa `$env:` satırı gerekmez. VirusTotal denetimi isteğe bağlıdır ve proje kökündeki `.env` dosyasında `VT_API_KEY` ister.

### 2. Arayüz

Yeni bir terminalde:

```powershell
cd frontend
npm ci
npm run dev
```

`npm ci` sırasındaki `ERESOLVE` uyarıları beklenir ve kurulumu etkilemez: Next.js'in kullandığı ESLint eklentileri ESLint 10'u henüz listelerine almadı.

Adres: http://127.0.0.1:3000. Backend başka bir adresteyse `.env.example` dosyasını `.env.local` adıyla kopyalayıp `BACKEND_API_URL` değerini değiştirin.

Sunumda hızlı olan üretim sürümünü kullanın. `npm run dev` açıksa önce o terminalde `Ctrl+C` ile durdurun; ikisi aynı adresi kullanır:

```powershell
npm run build
npm run start
```

#### Telefonda denemek

Uygulama olağan hâliyle yalnızca bu bilgisayardan açılır. Telefon görünümüne bilgisayarda bakmak için Chrome'da `F12`, sonra `Ctrl+Shift+M` yeterlidir.

Aynı Wi-Fi ağındaki gerçek bir telefondan açmak için `npm run start` yerine şunu yazın:

```powershell
npx next start -H 0.0.0.0
```

Windows güvenlik duvarı sorarsa özel ağlar için izin verin. Sonra telefonun tarayıcısına `http://192.168.1.20:3000` gibi bir adres yazın; ortadaki sayı bilgisayarın `ipconfig` komutunda "IPv4" yanında görünen adresidir. Giriş ekranı olmadığı için bunu yalnızca güvendiğiniz bir ağda yapın. Kopyalama düğmeleri bu adreste çalışmaz: tarayıcılar kopyalamaya yalnızca `https` ile ya da aynı bilgisayarda izin verir.

## Ekranlar

| Sayfa | Ne yapar |
| --- | --- |
| Genel bakış | Toplamlar, karar dağılımı, puan dağılımı ve son 50 e-posta |
| E-posta analizi | `.eml` yükleme, karar ve nedenleri, bağlantılar, ekler |
| Karantina | Karantina kayıtları; arama, dönem ve sıralama, serbest bırakma, silme |
| Tehditler | En riskli on e-posta, her birinde riske işaret eden sinyaller ve bunların kanıtları |

Telefonun kendi görünümü vardır: logo ve ayarlar her sayfada üstte durur, sayfalar arasında alttaki sekmelerle geçilir. Toplamlar dokununca kendi e-postalarını açar, listeler alt alta kartlardır, seçenekler alttan açılır.

Tema (sistem, açık, koyu) kenar çubuğundan, tablette **Görünüm** düğmesinden, telefonda sağ üstteki dişliden değişir.

## Komutlar

| Komut | İş |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` / `npm run start` | Üretim sürümü |
| `npm run check` | Lint, tip denetimi, birim testleri ve derleme |
| `npm test` | Birim testleri |
| `npm run test:e2e` | Tarayıcı testleri. İlk kullanımdan önce `npx playwright install` |

Bütün tarayıcılarda test için `ALL_BROWSERS=1`, çalışan gerçek backend ile test için `REAL_BACKEND_URL` ortam değişkeni verilir. İkincisi veritabanında beş kayıt bırakır; ayrı bir veritabanı kullanın.

## Teknolojiler

| Seçim | Neden |
| --- | --- |
| Next.js 16 (App Router), React 19 | Sayfa verisi sunucuda okunur, backend adresi tarayıcıya gitmez, Vercel derleme ayarlarını kendisi algılar |
| TypeScript, `strict` | Eksik bir metin veya ele alınmamış bir hata kodu derlemede görünür |
| Zod | Backend cevabını çalışırken denetler. Yalnızca sunucuda çalışır, tarayıcıya yük getirmez |
| Tailwind CSS 4 | Tasarım token'larını tek dosyada toplar |
| Lucide | Tek tip ikonlar; yalnızca kullanılanlar pakete girer |
| Vitest, Playwright, axe-core | Birim, tarayıcı ve erişilebilirlik testleri |

Bilerek eklenmeyenler:

- **shadcn/ui ve Radix:** Pencere, menü ve seçim kutuları tarayıcının kendi `<dialog>`, `popover` ve form öğeleriyle yapıldı. Odak yönetimi hazır gelir.
- **Recharts:** İki basit çubuk grafik birkaç SVG dikdörtgeninden oluşur.
- **TanStack Query:** Veriler sunucuda okunur, tarayıcıda yönetilecek bir önbellek kalmaz.
- **next-themes:** Tema çerezde tutulur ve ilk HTML doğru temayla gelir. Bu yüzden yanlış tema bir an bile görünmez.

TypeScript 6 kullanılıyor, çünkü ESLint'in TypeScript desteği henüz 7'yi kapsamıyor.

## Klasörler

```
src/app/            Sayfalar ve /api uçları
src/features/       Ekranlara ait bileşenler (dashboard, analysis, quarantine, threats) ve
                    paylaştıkları: emails (liste satırları), records (serbest bırakma, silme)
src/components/     Ortak arayüz parçaları ve uygulama iskeleti
src/lib/server/     Backend istemcisi, şemalar, yükleme denetimi (yalnızca sunucu)
src/lib/api/        Tarayıcının kendi /api uçlarımıza yaptığı çağrılar
src/lib/domain/     Türler, karar eşikleri, karar nedenleri
src/lib/security/   CSP, bağlantı zararsızlaştırma, gizli karakterler
src/lib/texts.ts    Arayüzün metinleri (uygulama hiç açılamazsa görünenler src/app/global-error.tsx içinde)
samples/            Deneme e-postaları (uydurma içerik)
tests/              Birim testleri, tarayıcı testleri, testlere özel sahte backend
```

## Testler

Son çalıştırma: 26 Aralık 2026, Windows 11, Node.js 24. Tarayıcı testleri Chromium'da koştu. Firefox'ta aynı gün, telefon ölçüleri son hâlini almadan önce 181 test geçti; WebKit'te son denenen 25 Aralık'taki sürümdür.

| Kapsam | Sayı |
| --- | --- |
| Birim testleri (Vitest): şemalar, karar ve neden kuralları, güvenlik işlevleri, metinler, renk kontrastı | 349 |
| Tarayıcı testleri (Chromium) | 185 |
| Backend kapalıyken | 6 |
| Gerçek PhishGuard backend'i ile: yükleme, serbest bırakma, silme | 6 |

Tarayıcı testleri dört ekranı; yükleme, boş, hata ve zaman aşımı durumlarını; klavyeyle kullanımı; güvenlik başlıklarını; 320 ile 2560 piksel arası genişlikleri kapsar. Tıklamanın, filtrenin ve beklemenin hiçbir şeyi yerinden oynatmadığı da denetlenir. Her sayfa açık ve koyu temada axe ile WCAG 2.2 AA kurallarına göre denetlenir. Konsolda beklenmeyen bir hata veya başka bir adrese giden istek testi düşürür.

`tests/unit/backend-contract.test.ts` bu depodaki backend kodunu okur; arayüzün dayandığı bir uç, alan, cümle veya sınır orada değişirse test düşer. Analiz cevabının ve tek e-posta kaydının şema testleri gerçek backend'den kaydedilmiş cevaplarla, toplam ve liste testleri elle yazılmış örneklerle çalışır.

**Denenemeyenler:** ekran okuyucu (NVDA, VoiceOver), gerçek telefon, macOS ve iOS üzerinde Safari (yalnızca WebKit motoru denendi), Vercel ortamı ve gerçek anahtarla VirusTotal.

## Performans

Üretim sürümü, 1284 e-postalık test backend'i ile bu bilgisayarda ölçüldü (Lighthouse 13.9 ve Playwright). İnternet gecikmesi ve gerçek kullanıcı verisi içermez; yayınlandıktan sonra yeniden ölçülmelidir.

| Ölçüt | Hedef | Telefon (yavaş 4G, 4 kat yavaş işlemci) | Masaüstü |
| --- | --- | --- | --- |
| LCP | ≤ 2,5 sn | 0,9 sn; sunucu yeni açıldığında bir kez 2,5 sn | 0,2–0,3 sn |
| INP | ≤ 200 ms | en kötü 168 ms | en kötü 32 ms |
| CLS | ≤ 0,1 | 0 | 0 |
| Lighthouse performans | | 95–100 | 100 |
| Lighthouse erişilebilirlik, en iyi uygulamalar | | 100, 100 | 100, 100 |

INP; menü, tema, filtre, arama, pencere ve form etkileşimleriyle laboratuvarda ölçüldü. SEO puanı 60'tır, çünkü uygulama arama motorlarına bilerek kapalıdır.

## Güvenlik

E-postadan gelen her şey güvenilmez kabul edilir: konu, gönderen, bağlantı, dosya adı ve backend'in cevabı.

| Risk | Önlem | Doğrulama |
| --- | --- | --- |
| XSS, HTML enjeksiyonu | E-posta metni yalnızca metin olarak yazılır. `dangerouslySetInnerHTML` lint kuralıyla yasak. E-postanın HTML gövdesi hiç alınmaz | Tarayıcı testi |
| İçerik güvenliği | Üretim sürümünde her sayfada yeni nonce ile CSP; `unsafe-inline` ve `unsafe-eval` yok | Tarayıcı testi |
| Zararlı bağlantı | Adresler `hxxp://ornek[.]com` biçiminde ve tıklanamaz. Tarayıcı bu adreslere istek göndermez | Tarayıcı testi |
| İzleme pikseli, dış kaynak | CSP dış görsele ve isteğe izin vermez | Birim ve tarayıcı testi |
| Yanıltıcı karakterler | Görünmeyen ve yön değiştiren Unicode karakterler `U+202E` gibi bir etiketle gösterilir | Birim ve tarayıcı testi |
| Başka siteden istek (CSRF) | Yükleme, serbest bırakma ve silme yalnızca aynı kökenden kabul edilir | Tarayıcı testi |
| Zararlı yükleme | Uzantı, boş dosya, sayı ve boyut denetimi hem tarayıcıda hem sunucuda. Başlığı 64 KB'ı aşan dosyayı sunucu reddeder. Yükleme alanının dışına bırakılan dosya veya bağlantı tarayıcıda açılmaz | Birim ve tarayıcı testi |
| Çift gönderim | Analiz sürerken ikinci istek gönderilmez. Uygulama, değişiklik yapan hiçbir isteği kendiliğinden tekrarlamaz | Birim ve tarayıcı testi |
| Yanlış kaydı değiştirme | Serbest bırakma ve silmeden önce numaranın hâlâ ekrandaki e-postaya ait olduğu denetlenir | Birim ve tarayıcı testi |
| Veri sızması | Cevaplar önbelleğe alınmaz. Dosya, sonuçlar ve arama metni tarayıcı deposuna yazılmaz. Backend hata metni gösterilmez ve loglanmaz | Birim ve tarayıcı testi |
| Gizli bilgi | Ortam değişkenleri yalnızca sunucuda okunur | Kod ve paket incelemesi |
| Tıklama tuzağı | `X-Frame-Options: DENY`, `frame-ancestors 'none'` | Tarayıcı testi |
| Açık yönlendirme | Kullanıcıdan veya backend'den gelen bir adrese yönlendirme yoktur. Backend'in yönlendirmesi izlenmez | Kod incelemesi, birim testi |
| Bağımlılıklar | Sürümler sabit. `npm audit` 25 Aralık 2026'da açık bulmadı | `npm audit` |

**Bu arayüzün sağlamadıkları:**

- **Giriş ve yetki yok.** Adrese ulaşan herkes kayıtları görür, serbest bırakır ve siler. Backend'de de kimlik doğrulama bulunmuyor.
- **İsteğin hangi adla geldiği denetlenmez.** Kötü niyetli bir site, alan adını bu bilgisayarın adresine çevirip (DNS rebinding) yerel kayıtlara ulaşmayı deneyebilir. Çözüm backend'de başlar: [API_INTEGRATION.md](API_INTEGRATION.md#güvenlik-ve-kurulum).
- **İstek sınırı yok.** Tek bir sekme aynı anda bir analiz çalıştırır; kötü niyetli istemciyi durdurmak backend'in veya barındırma hizmetinin işidir.
- **Ekler taranmaz.** Backend yalnızca ad, tür, boyut ve SHA-256 değerini verir.
- Buradaki denetimler backend'in kendi denetimlerinin yerine geçmez.
- Bağımsız bir sızma testi yapılmadı.

## Vercel'e hazırlık

Proje Vercel'e uygun yazıldı, ancak **yayınlanmadı ve Vercel üzerinde denenmedi**. Yayınlarken:

1. Projeyi içe aktarırken **Root Directory** olarak `frontend` seçin. Diğer ayarlar otomatik algılanır.
2. `BACKEND_API_URL` ortam değişkenine Vercel'in ulaşabildiği bir HTTPS adresi yazın. Vercel sizin bilgisayarınızdaki `127.0.0.1` adresine erişemez.
3. **Deployment Protection** ayarını **All Deployments** yapın. Standart koruma üretim adresini kapsamaz ve uygulamada giriş ekranı yoktur.
4. Backend'i de koruma altına alın; aksi halde API doğrudan açık kalır.

Bilinmesi gerekenler: Vercel fonksiyonları 4,5 MB üzerindeki istekleri reddeder, bu yüzden dosya sınırı orada 4 MB'tır. Uygulama bir analizi en çok 110 saniye bekler; Vercel fonksiyonunun süre sınırı 120 saniyeye ayarlıdır.

## Sınırlamalar

- **Nedenler saklanmıyor.** Backend kararın nedenlerini yalnızca analiz cevabında veriyor. Sayfa yenilenince yalnızca kayıtlı puanlardan çıkarılabilenler (bağlantı ve ağ geçidi) kalır; arayüz bunu yerinde belirtir. Çözümü backend'de tek satır: [API_INTEGRATION.md](API_INTEGRATION.md#backend-için-öneriler).
- **Karantina bir kayıt listesidir.** PhishGuard e-postayı tutmaz; serbest bırakma ve silme yalnızca kaydı değiştirir.
- **Karantina araması sayfa bazlıdır.** Arama, dönem ve sıralama açık sayfadaki en çok 100 kayıt içinde çalışır (ekranda önce 25'i görünür), çünkü backend'de arama ucu yok. Arayüz bunu yazar.
- **Tehditler on kayıtla sınırlıdır.** Backend en riskli onunu verir.
- **Yarıda bırakılan işlemin hatası bildirilmez.** Serbest bırakma veya silme sürerken tarayıcının Geri düğmesine basılır ve işlem başarısız olursa arayüz bunu söylemez. Kayıt listede kalır.
- **Tarayıcı bir isteği kendisi tekrarlayabilir.** Bağlantı, cevap gelmeden koparsa bazı tarayıcılar aynı isteği bir kez daha gönderir; uygulama bunu engelleyemez. Sonuç en çok ikinci bir analiz kaydıdır.
- **Yükleme elle yapılır.** `email_watcher.py` sonuçlarını veritabanına yazmadığı için burada görünmez.

## Varsayımlar

- `created_at` UTC'dir; backend öyle yazar ama SQLite saat dilimini saklamaz.
- Puanı 70 veya üzeri olup kararı `DELIVER` olan e-posta, karantinadan serbest bırakılmıştır.
- Arayüzü tek bir ekip, güvenilen bir ağda kullanır.

## Sonraki adımlar

1. Backend'e kimlik doğrulama ve işlem kaydı (kim, ne zaman serbest bıraktı).
2. Kararın nedenlerinin saklanması.
3. Backend'de arama ve sıralama; böylece Karantina bütün arşivde arar.
4. `email_watcher.py` sonuçlarının veritabanına yazılması.
5. Zamana göre istatistik ucu; o zaman gerçek bir eğilim grafiği çizilebilir.

## Agent Skills

Skill, yapay zekâ kodlama yardımcısının uyduğu yazılı yönergedir; uygulamanın parçası değildir. Geliştirme sırasında şu skill'ler incelendi, lisansları ve içerikleri okunduktan sonra [`.claude/skills/`](../.claude/skills) altına kuruldu. Hiçbiri çalıştırılabilir betik içermez. Kaynak ve sürümleri [NOTICE.md](../.claude/skills/NOTICE.md) dosyasındadır.

| Skill | Nerede kullanıldı |
| --- | --- |
| frontend-design (Anthropic) | Görsel kimlik, yazı tipi ve risk ölçeği |
| web-design-guidelines (Vercel) | Form, odak ve metin denetimi |
| react-best-practices, composition-patterns (Vercel) | Sunucu ve istemci ayrımı, veri akışı, bileşen sınırları |
| accessibility, performance, core-web-vitals, best-practices (Addy Osmani) | WCAG, ölçüm ve güvenlik başlıkları denetimi |
