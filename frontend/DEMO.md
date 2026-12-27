# Demo akışı

Yaklaşık 5 dakika sürer. Bütün adımlar 25 Aralık 2026'da gerçek backend ve boş bir veritabanıyla denendi; puanlar o denemeden alındı.

## Hazırlık

İlk kez kuruyorsanız önce [README](README.md#çalıştırma) içindeki kurulumu yapın (`venv`, `pip install`, `npm ci`).

PowerShell "running scripts is disabled" derse o terminalde önce `Set-ExecutionPolicy -Scope Process RemoteSigned -Force` yazın.

1. **Ayrı bir veritabanı kullanın.** Serbest bırakma ve silme geri alınamaz. Backend'i proje kökünde şöyle başlatın:

   ```powershell
   venv\Scripts\Activate.ps1
   $env:DATABASE_URL = "sqlite:///demo.db"
   python -m backend.database.init_db
   python -m uvicorn backend.main:app --port 8000
   ```

2. Arayüzü ikinci bir terminalde üretim sürümüyle açın:

   ```powershell
   cd frontend
   npm run build
   npm run start
   ```

3. http://127.0.0.1:3000 adresini açın. Kenar çubuğunun altında **API bağlı** yazmalıdır. Pencere 1280 pikselden darsa orada **Bağlı** yazar ve tema seçimi **Görünüm** düğmesinin içindedir.
4. Temayı **Açık** yapın. Projeksiyonda açık tema daha iyi okunur.
5. Dosya penceresinde `frontend/samples` klasörünü hazır tutun.

Bütün adımları bir kez deneyin. Sonra backend'i `Ctrl+C` ile durdurun, `demo.db` dosyasını silin, 1. adımı tekrarlayın, tarayıcı sekmesini yenileyin ve temayı yeniden **Açık** yapın.

## Akış

| # | Ne yapılır | Ne söylenir |
| --- | --- | --- |
| 1 | **Genel bakış** açık, bütün sayılar 0 | "Arayüzde örnek veri yok. Gördüğünüz her sayı backend'den geliyor." |
| 2 | **E-posta analiz et** düğmesine basın, `1-deliver-meeting-notes.eml` dosyasını çerçeveye sürükleyin (veya **Dosya seç**), **E-postayı analiz et**'e basın | "Sıradan bir toplantı e-postası. Puan 0, karar: teslim et." |
| 3 | **Başka e-posta analiz et**, `2-tag-free-shipping.eml` | "Puan 55. 'Ücretsiz' ifadesi ve gönderenden farklı bir adrese giden bağlantı var. Karar: incelemeye al." |
| 4 | **Başka e-posta analiz et**, `3-quarantine-prize-claim.eml` | "Puan 100, karantina. Nedenler tek tek yazıyor: ödül ifadesi, IP adresine giden bağlantı, yüksek spam puanı." |
| 5 | Aynı sayfada **Bağlantılar** ve **Ekler** bölümüne inin | "Bağlantılar `hxxp://192[.]0[.]2[.]44` biçiminde ve tıklanamıyor. Ek, PDF gibi görünen bir `.exe`." |
| 6 | **Başka e-posta analiz et**, `4-hidden-characters.eml` | "Konuda çalıştırılmak istenen bir kod var; arayüz onu yalnızca yazı olarak gösteriyor. Gönderen adında da başka bir adres saklanmış, sistem uyarıyor." |
| 7 | **Tehditler** | "En riskli e-postalar başta. Her birinin altında onu ele veren kanıtlar var." |
| 8 | **Karantina**, aramaya `odul` yazın, **Serbest bırak**, onaylayın | "Türkçe karakter kullanmadan da buluyor. İşlem geri alınamadığı için önce soruyor. Bu e-postayı yalnızca işlevi göstermek için bırakıyorum; gerçekte karantinada kalmalı." |
| 9 | **Genel bakış**, ardından **Koyu** tema | "Sayılar ve grafikler az önceki analizlerle güncellendi. Serbest bırakılan e-posta artık Teslim altında sayılıyor, ama etiketi yeşil değil: denetimler onu tehlikeli bulmuştu." |

Vakit kalırsa iki şey daha gösterilebilir.

**Telefon görünümü:** Chrome'da `F12`, sonra `Ctrl+Shift+M` yapın ve listeden bir telefon seçin. "Telefon için ayrı bir düzen var: sayfalar arasında alttaki sekmelerle geçiliyor, bir toplama dokununca onun e-postaları açılıyor, sıralama gibi seçenekler alttan geliyor." Gerçek telefonla göstermek için: [README](README.md#telefonda-denemek).

**Hata durumu:** backend terminalinde `Ctrl+C` yapıp **Yenile**'ye basın. Sayfa ve kenar çubuğu backend'e ulaşılamadığını yazar. Backend'i yeniden başlatın; sayfa yaklaşık 10 saniye içinde kendiliğinden düzelir. Beklemek istemezseniz **Tekrar dene**'ye basın.

## Dikkat edilecekler

- **Sonuç sayfasını yenilemeyin.** Backend kararın nedenlerini saklamıyor. Yenileyince yalnızca kayıtlı puanlardan çıkarılabilenler (bağlantı ve ağ geçidi) kalır.
- **Hazır örnekleri kullanın.** Karar motoru "odul" ifadesini "module" ve "modül" içinde de buluyor; böyle bir konu beklenmedik biçimde "incelemeye al" sonucu verir.
- **VirusTotal seçeneğini** yalnızca `VT_API_KEY` tanımlıysa ve internet varsa işaretleyin.
- **Gerçek e-posta yüklemeyin.** Gönderen, alıcı, konu ve bağlantılar veritabanına yazılır.

## Sorulabilecek sorular

**Puan nasıl hesaplanıyor? Yapay zekâ mı?**
Hayır, kural tabanlı. Gönderen, konu, bağlantılar ve ağ geçidinin spam puanı ayrı ayrı puanlanıp toplanıyor. 30 ve üzeri inceleme, 70 ve üzeri karantina.

**E-posta gerçekten karantinaya alınıyor mu?**
Bu sürümde hayır. PhishGuard karar verir ve kaydeder; e-postayı tutmaz. Serbest bırakma da yalnızca kayıttaki kararı değiştirir.

**E-postanın metni inceleniyor mu?**
Bağlantılar metinden çıkarılıyor, ancak metindeki ifadeler henüz puana katılmıyor. Şu an konudaki, gönderen adındaki ve gönderen adresindeki ifadelere bakılıyor.

**Neden giriş ekranı yok?**
Backend'de kimlik doğrulama henüz yok. Bu yüzden uygulama yalnızca yerelde çalıştırılıyor; internete açılmadan önce eklenmesi gereken ilk özellik bu.

**Ekler taranıyor mu?**
Hayır. Adları, boyutları ve SHA-256 özetleri listeleniyor; içerikleri taranmıyor. Arayüz bunu yazıyor.
