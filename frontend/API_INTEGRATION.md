# API entegrasyonu

Bu belge, web arayüzünün PhishGuard FastAPI backend'iyle nasıl konuştuğunu anlatır. Backend'de bir uç, alan adı veya Türkçe cümle değiştirilecekse önce buraya bakın.

Aşağıdaki şemalar 25 Aralık 2026'da `3ea2fc4` commit'indeki kaynak kod okunarak ve çalışan API'ye gerçek istekler atılarak doğrulandı.

## İstek yolu

```
Tarayıcı  →  Next.js sunucusu  →  FastAPI
```

Tarayıcı FastAPI'ye hiçbir zaman doğrudan bağlanmaz.

- Sayfaların verisini Next.js sunucusu okur (Server Component).
- Tarayıcıdan başlayan dört istek kendi `/api/...` adreslerimize gider: analiz, serbest bırakma, silme ve bağlantı durumu.

Bunun sonucunda backend adresi tarayıcıya sızmaz, CORS ayarı gerekmez ve backend'in cevabı ekrana gelmeden önce sunucuda denetlenir. FastAPI'deki CORS ayarına (`localhost:5173`) bu arayüz için dokunmaya gerek yoktur.

Backend ile konuşan tek dosya [`src/lib/server/backend.ts`](src/lib/server/backend.ts), tarayıcı tarafındaki tek dosya [`src/lib/api/client.ts`](src/lib/api/client.ts).

## Yapılandırma

Bütün değişkenler yalnızca sunucuda okunur. Örnekleri [`.env.example`](.env.example) dosyasında.

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `BACKEND_API_URL` | Yerelde `http://127.0.0.1:8000` | Backend'in son adresi; yönlendirmeler izlenmez. Vercel'de varsayılanı yoktur, yazılması zorunludur. |
| `MAX_UPLOAD_MB` | Yerelde 10, Vercel'de 4 | En büyük `.eml` boyutu. Vercel 4,5 MB üzerindeki istekleri reddeder. |
| `BACKEND_READ_TIMEOUT_MS` | 8000 | Okuma, serbest bırakma ve silme için bekleme süresi. |
| `BACKEND_ANALYZE_TIMEOUT_MS` | 110000 | Analiz için bekleme süresi. |

## Kullanılan uçlar

| Uç | Nerede kullanılıyor |
| --- | --- |
| `GET /health` | Kenar çubuğundaki bağlantı durumu |
| `GET /dashboard/stats` | Genel bakış: toplamlar, karar dağılımı, ortalama puan |
| `GET /dashboard/recent?limit=50` | Genel bakış: son e-postalar, puan dağılımı |
| `POST /analyze?check_virustotal=…` | E-posta analizi: yükleme |
| `GET /emails/{id}` | Tek bir e-postanın sonucu, Tehditler sayfasındaki sinyaller |
| `GET /quarantine?limit=100&offset=…` | Karantina: liste ve sayfalama |
| `POST /quarantine/{id}/release` | Karantina ve sonuç sayfası: serbest bırakma |
| `DELETE /quarantine/{id}` | Karantina ve sonuç sayfası: silme |
| `GET /reports/threats` | Tehditler: toplamlar ve en riskli on e-posta |

Backend'deki uçların `GET /` dışında hepsi kullanılıyor.

## Doğrulanan cevaplar

### `GET /dashboard/stats`

```json
{
  "total_emails": 24,
  "delivered_emails": 11,
  "tagged_emails": 9,
  "quarantined_emails": 4,
  "threat_emails": 13,
  "average_risk_score": 42.5,
  "distribution": { "delivered": 11, "tagged": 9, "quarantined": 4 }
}
```

Dört sayı ve ortalama zorunludur. Biri eksikse arayüz tahmin yürütmez, hata gösterir. `threat_emails` ve `distribution` okunmuyor; aynı sayılar üstteki alanlarda var.

### `GET /dashboard/recent` ve `GET /quarantine`

```json
{
  "count": 1,
  "total": 4,
  "emails": [
    {
      "id": 27,
      "sender": "Ödül Merkezi <destek@guvenlik78213.example>",
      "recipient": "user@example.com",
      "subject": "Ödülünüz hazır: hemen tıklayın",
      "risk_score": 100,
      "decision": "QUARANTINE",
      "created_at": "2026-12-25T17:36:28.910363"
    }
  ]
}
```

`total` yalnızca `/quarantine` cevabında var. `limit` en çok 100 olabilir; Karantina sayfası 100'er kayıt okur. `id` zorunludur. Diğer alanlardan biri eksikse veya okunamıyorsa satır yine görünür ve o değerin yerinde bilgi olmadığı yazar.

### `GET /reports/threats`

```json
{
  "total_threats": 13,
  "tagged_emails": 9,
  "quarantined_emails": 4,
  "average_threat_risk": 58.08,
  "top_threats": [
    {
      "id": 26,
      "sender": "…",
      "subject": "…",
      "risk_score": 100,
      "decision": "QUARANTINE",
      "created_at": "…"
    }
  ]
}
```

`top_threats` en çok on kayıt içerir. Bağlantı ve ağ geçidi bilgisi bu cevapta olmadığı için arayüz her kayıt için ayrıca `GET /emails/{id}` okur.

### `GET /emails/{id}`

```json
{
  "id": 35,
  "sender": "Ödül Merkezi <destek@guvenlik78213.example>",
  "recipient": "user@example.com",
  "subject": "Ödülünüz hazır: hemen tıklayın",
  "message_id": "<claim-4471@guvenlik78213.example>",
  "received_at": null,
  "risk_score": 100,
  "decision": "QUARANTINE",
  "summary": { "url_count": 2, "attachment_count": 1, "pmg_spam_score": 11.4 },
  "urls": [
    {
      "url": "http://192.0.2.44/giris/dogrula",
      "risk_score": 45,
      "risk_level": "Yüksek yapısal risk"
    }
  ],
  "attachments": [
    { "filename": "odul_formu.pdf.exe", "sha256": "e29a8a09…", "scan_result": "unknown" }
  ],
  "created_at": "2026-12-25T17:45:38.918530"
}
```

`received_at` şu an hep `null`, `scan_result` hep `"unknown"`; ikisi de gösterilmiyor. Kayıt yoksa 404 döner.

`id`, `risk_score`, `decision`, `urls` (her birinde `url`) ve `attachments` zorunludur. Bunlardan biri eksikse sayfa kaydı göstermez, hata yazar.

### `POST /analyze`

`multipart/form-data`, alan adı `file`. Cevabın üst düzey alanları: `email`, `pmg`, `urls`, `virustotal`, `attachments`, `summary`, `decision`, `database_id`. Gerçek cevap örnekleri [`tests/unit/fixtures/`](tests/unit/fixtures) klasöründe.

Zorunlu olanlar `database_id`, `decision.decision` (`DELIVER`, `TAG`, `QUARANTINE`) ve `decision.risk_score` (0–100). Bunlar olmadan güvenilir bir sonuç gösterilemeyeceği için cevap reddedilir. Ayrıca `urls` içindeki her bağlantıda `url`, `virustotal` içindeki her sonuçta `url` ve `status` bulunmalıdır.

Geri kalan her alan eksik olabilir. Eksik bir metnin yerinde "Bilgi yok" yazar; `urls` veya `attachments` yoksa liste boş, bir bağlantının puanı yoksa 0 sayılır. `sha256` yalnızca 64 onaltılık basamaktan oluşuyorsa gösterilir.

Dosyanın gerçek adı backend'e gönderilmez, hep `message.eml` olarak gider. Backend yalnızca uzantıya bakıyor ve dosya adları kişi veya vaka bilgisi içerebiliyor.

Başlık bölümü (ilk boş satıra kadar) 64 KB'ı aşan dosya backend'e gönderilmez. Gönderen, alıcı ve konu her listede yer aldığı için, megabaytlarca uzunlukta tek bir konu bütün listeleri açılmaz hale getiriyordu. Gerçek e-postaların başlığı bu sınırın çok altındadır.

### `POST /quarantine/{id}/release` ve `DELETE /quarantine/{id}`

| Durum | Anlamı | Arayüzde |
| --- | --- | --- |
| 200 | İşlem yapıldı | Liste ve sayılar yeniden okunur |
| 400 | E-posta karantinada değil | "Bu e-posta artık karantinada değil" |
| 404 | Kayıt yok | "Bu e-posta kayıtlarda yok" |

Backend'in davranışı arayüzde aynen anlatılıyor:

- **Serbest bırakma** yalnızca kayıttaki kararı `DELIVER` yapar. Risk puanı değişmez, e-posta gönderilmez ve geri alma ucu yoktur.
- **Silme** kaydı, bağlantılarını ve ek adlarını kalıcı olarak siler.
- PhishGuard e-postanın kendisini tutmadığı için iki işlem de yalnızca kaydı etkiler.

**İşlemden önceki denetim.** SQLite, silinen son kaydın numarasını sıradaki e-postaya veriyor. Açık kalmış eski bir sekmede "Sil" düğmesine basmak bu yüzden başka bir e-postayı silebilirdi. Arayüz işlemden hemen önce `GET /emails/{id}` okur ve `created_at` değerini ekrandaki kayıtla karşılaştırır. Farklıysa işlem gönderilmez, "Bu e-posta kayıtlarda yok" yazar. Cevap geliyor ama çözülemiyorsa işlem yine gönderilir; aksi halde bozuk bir kayıt silinemezdi.

Backend serbest bırakılan e-postayı ayrıca işaretlemiyor. Arayüz bunu "karar `DELIVER`, puan 70 veya üzeri" kuralından anlıyor; karar motoru bu puanla hiçbir zaman `DELIVER` vermediği için kural güvenlidir.

## Zaman bilgisi

SQLite saat dilimini saklamadığı için `created_at` bazı veritabanlarında `Z` olmadan gelir. Backend zamanı UTC yazdığından arayüz bu değeri UTC sayar ve kullanıcının saat diliminde gösterir.

## Zaman aşımı ve yeniden deneme

| İstek | Bekleme | Otomatik tekrar |
| --- | --- | --- |
| Okuma (`GET`) | 8 sn. Tehditler sayfasındaki on ayrıntı için 4 sn; gelmeyen ayrıntı listeyi bekletmez | Bağlantı hatası veya 504 dışındaki 5xx durumunda bir kez; süre dolunca tekrarlanmaz |
| Bağlantı durumu | 4 sn | 30 saniyede bir, sorun varken 10 saniyede bir. Sayfa yenilenince veya bağlantı hatası görünce hemen |
| Analiz | 110 sn | Yok |
| Serbest bırakma, silme | Önceki denetim için 8 sn, işlem için 8 sn | Yok |

Analiz her çağrıda yeni kayıt oluşturduğu için kendiliğinden tekrarlanmaz. İstek gönderilip kullanılabilir bir cevap gelmediyse (süre doldu, bağlantı koptu, cevap okunamadı) işlem backend'de tamamlanmış olabilir. Arayüz bunu söyler: analizde tekrar denemeden önce Genel bakış sayfasına bakmayı önerir, serbest bırakma ve silmede pencere kapanınca kaydı yeniden okur.

## Hatalar

Backend'in `detail` metni ekrana veya loga aktarılmaz, çünkü içinde dosya yolu ya da bağlantı bilgisi olabilir. Yalnızca durum kodu kullanılır.

| Backend | Arayüz |
| --- | --- |
| Bağlanılamıyor, yönlendirme, 502, 503 | "PhishGuard API'sine ulaşılamıyor" |
| Süre doldu, 408, 504 | "API zamanında yanıt vermedi" |
| 404 (uç yok) | "Bu API'de istenen uç nokta yok" |
| 413 | "Bu dosya çok büyük" |
| Diğer 4xx | "API, isteği reddetti" |
| `/analyze` için 5xx | "API bu e-postayı analiz edemedi" |
| Diğer 5xx | "API bir hata bildirdi" |
| Beklenmeyen veya 8 MB'tan büyük gövde | "API beklenmeyen bir yanıt gönderdi" ve sorunlu alanların adı |

## Backend'e bağlı metinler

Arayüz, karar motorunun cümlelerini tanıyıp kendi metniyle gösterir ([`src/lib/domain/reasons.ts`](src/lib/domain/reasons.ts)); böylece nedeni türüne göre ayırır ve yanına kanıtını koyar. Tanınmayan bir cümle olduğu gibi gösterilir, yani yeni bir kural arayüzü bozmaz ama "Diğer" başlığıyla görünür.

[`tests/unit/backend-contract.test.ts`](tests/unit/backend-contract.test.ts) backend kaynak kodunu okur ve şunlardan biri değişince hata verir: uçlar ve alan adları, neden cümleleri, puan eşikleri, bağlantı bulguları, dosya boyutu sınırı. Backend'i değiştirdikten sonra `npm test` çalıştırmak yeterlidir.

## Backend için öneriler

Backend koduna dokunulmadı. Aşağıdakiler test sırasında ortaya çıktı.

### Karar doğruluğunu etkileyenler

1. **E-posta gövdesi analiz edilmiyor.** `engines/email_analyzer.py:49-56` karar motoruna `text_body` ve `html_body` göndermiyor. Konusu "Merhaba", gövdesi "5000 TL hediye kazandiniz. Hemen tiklayin, sifrenizi dogrulayin" olan deneme e-postası 0 puanla `DELIVER` aldı. `make_decision` gövdeyi zaten okuyabiliyor. Gövdeyi yalnızca karar için iletip `/analyze` cevabına koymamak gerekir, aksi halde e-posta içeriği cevapta taşınır.
2. **İfadeler kelime sınırına bakılmadan aranıyor.** `engines/decision_engine.py:105-110` "odul" ifadesini "module" içinde de buluyor. Konusu "Python module update for Monday" olan zararsız e-posta 50 puanla `TAG` aldı. `re.search(rf"\b{re.escape(ifade)}", content)` gibi, kelime başına bakan bir arama bunu çözer. Aynı sorun ödül kuralındaki `reward_terms` listesinde de var.
3. **Aynı ifade iki kez sayılıyor.** Listede hem `ücretsiz` hem `ucretsiz` var; metin zaten sadeleştirildiği için ikisi de eşleşiyor. "Ücretsiz kargo" 30 yerine 50 puan alıyor. Listede tek yazım bırakmak yeterli.
4. **Alt alan adı farklı sayılıyor.** `engines/decision_engine.py:164` `mail.example.com` göndericisini `example.com` bağlantısından farklı buluyor (+5).
5. **Gönderen alan adı `>` ile bitiyor.** `engines/url_analyzer.py:28` `Ad <a@b.com>` biçiminde `b.com>` üretiyor. Bu yüzden "Harici alan adı" bulgusu çoğu e-postada hiç çıkmıyor. `email.utils.parseaddr` kullanmak çözer. Puanı değiştirmez, yalnızca bulgu eksik kalır.
6. **Sahte bir gönderen, gerçek adresi gizleyebiliyor.** `From: support@bank.com <x@evil.example>` satırında Python yalnızca ilk adresi bırakıyor. Kayda ve ekrana sadece `support@bank.com` geçiyor, gerçek adres kayboluyor. Bunu arayüz düzeltemez, çünkü gerçek adres ona hiç gelmiyor. `engines/email_parser.py` içindeki `"sender"` satırında şu işlev kullanılabilir:

   ```python
   def read_sender(msg):
       sender = str(msg.get("From", ""))
       raw = next((value for name, value in msg.raw_items() if name.lower() == "from"), "")
       addresses = re.findall(r"<\s*([^<>\s]+@[^<>\s]+)\s*>", raw)
       if addresses and addresses[-1] not in sender:
           return raw.encode("utf-8", "surrogateescape").decode("utf-8", "replace")
       return sender
   ```

   Python 3.14 ile 17 farklı başlıkta denendi: yalnızca bu tür satırlar değişti, sıradan ve Türkçe karakterli olanlar aynı kaldı. Bundan sonra arayüz iki adresi de gösterir ve "Gönderen adında farklı bir adres geçiyor" uyarısını kendiliğinden verir. Karar motoru da adresi doğrulayamadığı için 15 puan ekler.

### Arayüzü zenginleştirecekler

7. **Kararın nedenleri saklanmıyor.** Analizden sonra sayfa yenilenince "Bu kararın nedenleri" bölümünde yalnızca kayıtlı bağlantı ve ağ geçidi puanlarından çıkarılabilenler kalıyor. `backend/services/email_service.py:51-56` içinde tek satır yeter, veritabanı değişikliği gerekmez:

   ```python
   summary={**summary, "reasons": decision_data.get("reasons", [])},
   ```

   Arayüz `GET /emails/{id}` cevabındaki `summary.reasons` alanını şimdiden okuyor. Bu satırdan sonra yapılan analizlerin nedenleri sonuç ve Tehditler sayfalarında kendiliğinden görünür.
8. **Serbest bırakma geri alınamıyor** ve kimin yaptığı kaydedilmiyor. Zamanı yalnızca `logs/phishguard.log` dosyasında.
9. **`email_watcher.py` sonuçları veritabanına yazmıyor.** Otomatik izlenen e-postalar yalnızca `processed/` klasörüne gidiyor, arayüzde görünmüyor.

### Eksik uçlar

İlk üç sınır ilgili sayfada kullanıcıya da söylenir.

| Backend'de olmayan | Arayüze etkisi |
| --- | --- |
| Karantinada arama ve sıralama | Arama ve sıralama ekrandaki 100 kayıtla sınırlı |
| Bütün e-postaların sayfalı listesi | Genel bakış son 50 e-postayı gösterir; daha eskileri listelenemez |
| Tehditlerin tam listesi | Tehditler yalnızca en riskli on e-postayı gösterir |
| Zamana göre istatistik | Eğilim veya önceki haftayla karşılaştırma yok |
| Serbest bırakmayı geri alma, onaylama, işlem geçmişi | Bu işlemler arayüzde yer almaz |

### Güvenlik ve kurulum

10. **Kimlik doğrulama yok.** API'ye ulaşan herkes kayıtları okuyabilir, serbest bırakabilir ve silebilir. API ve arayüz bu haliyle internete açılmamalı.
11. **İsteğin hangi alan adıyla geldiği denetlenmiyor.** Kötü niyetli bir site, alan adını sonradan `127.0.0.1` adresine çevirerek (DNS rebinding) kullanıcının tarayıcısı üzerinden API'ye ulaşmayı deneyebilir. FastAPI'nin hazır denetimi API'ye doğrudan gelen istekleri durdurur; ayrı bir kopyada denendi, yabancı adla gelen istek 400 alıyor:

    ```python
    from fastapi.middleware.trustedhost import TrustedHostMiddleware

    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
    ```

    Backend başka bir adreste yayınlanırsa o ad da listeye eklenmelidir. Aynı yol arayüzün adresi üzerinden de denenebilir ve bu ayar onu kapatmaz; tam çözüm için arayüzde `src/proxy.ts` ve `src/lib/server/same-origin.ts` de aynı ad listesine bakmalıdır.
12. **`.env` yolu sabit.** `backend/database/connection.py:7` yalnızca `C:/PhishGuard/.env` dosyasını okuyor. API açılırken `engines/email_analyzer.py` proje kökündeki `.env` dosyasını da yüklüyor, ama `init_db` yüklemiyor. Bu yüzden başka bir klasörde `DATABASE_URL` ortam değişkeni olarak verilmelidir. `connection.py` içinde de proje kökündeki `.env` dosyasını okumak bunu çözer.
13. **`requirements.txt` yok.** Kurulum için gereken paketler README'de listelendi.
14. **VirusTotal sorguları sunucuyu bekletiyor.** `/analyze` `async` tanımlı ama `requests` ile bekliyor; bağlantı başına 20 saniyeye kadar diğer istekler de duruyor. Fonksiyonu `def` yapıp `await file.read()` yerine `file.file.read()` yazmak yeterli olur; FastAPI `def` fonksiyonları ayrı bir iş parçacığında çalıştırır.
15. **Silinen kaydın numarası yeniden veriliyor.** Arayüz bunu işlemden önceki denetimle yakalıyor, ama API'yi doğrudan kullanan bir istemci yanlış kaydı değiştirebilir. `backend/models/email.py` içindeki `Email` sınıfına `__table_args__ = {"sqlite_autoincrement": True}` eklemek çözer. Ayrı bir kopyada denendi. Var olan veritabanı dosyasının yeniden oluşturulması gerekir.
16. **Gönderen, alıcı ve konu sınırsız uzunlukta saklanıyor.** Arayüz çok uzun başlıklı dosyayı göndermiyor, ama API'ye doğrudan yüklenen bir dosya yine bütün listeleri açılmaz hale getirebilir. `engines/email_parser.py` içinde alıcı ve konuyu 1.000 karakterle sınırlamak (`str(msg.get("Subject", ""))[:1000]`) sorunu kaynağında çözer. Gönderen aynı biçimde kesilmemeli: gerçek adres satırın sonundadır ve kaybolur. 1.000 karakteri aşan gönderende yalnızca adres saklanmalı: `sender if len(sender) <= 1000 else (parseaddr(sender)[1] or sender)[:1000]` (`from email.utils import parseaddr`).
17. **Veritabanı dosyası git'e girebilir.** README'deki kurulumda `phishguard.db` proje kökünde oluşuyor ve gönderen, alıcı, konu ve bağlantıları içeriyor. Kökteki `.gitignore` dosyasına `*.db` satırı eklenmeli.
