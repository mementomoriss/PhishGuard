# PhishGuard arayüzü: çalışma kuralları

FastAPI backend'i için Next.js arayüzü. Kurulum ve komutlar [README.md](README.md), backend sözleşmesi [API_INTEGRATION.md](API_INTEGRATION.md), tasarım kararları [DESIGN.md](DESIGN.md) dosyasındadır.

Next.js 16 kullanılıyor. API'leri ve kuralları eski sürümlerden farklıdır; kod yazmadan önce ilgili sayfayı `node_modules/next/dist/docs/` altından okuyun.

## Değişmeyen kurallar

- **Sahte veri yok.** Uygulama yalnızca backend'in verdiğini gösterir. Uydurma veri yalnızca `tests/` ve `samples/` (deneme e-postaları) altındadır.
- **Backend'de olmayan işlem eklenmez** ve çalışıyormuş gibi gösterilmez.
- **POST ve DELETE istekleri kendiliğinden tekrarlanmaz.**
- **E-postadan gelen her şey güvenilmezdir.** `UntrustedText` ve `DefangedUrl` ile, yalnızca metin olarak yazılır; `aria-label` ve `title` gibi özniteliklerde `revealAsText` kullanılır. HTML gövdesi gösterilmez, dış görsel yüklenmez, içerik tarayıcı deposuna veya loga yazılmaz.
- **Gizli bilgi ve adresler koda yazılmaz.** Ayarlar yalnızca `src/lib/server/config.ts` içinde okunur (`src/proxy.ts` yalnızca `NODE_ENV` değerine bakar).
- Push ve yayınlama yalnızca açıkça istendiğinde yapılır.

## Kod

- Sayfalar veriyi sunucuda okur (`src/lib/server/backend.ts`). Tarayıcı yalnızca bu uygulamanın `/api` uçlarını çağırır.
- Hatalar fırlatılmaz, `Result<T>` olarak döner. Her hata kodunun `src/lib/texts.ts` içinde bir metni vardır.
- Arayüz yalnızca Türkçedir ve bütün metinleri `src/lib/texts.ts` dosyasındadır. Tek istisna `src/app/global-error.tsx`: uygulama hiç açılamazsa görünen metinler orada yazılıdır. Sayı ve tarihler `src/lib/format.ts` ile yazılır. Kod ve yorumlar İngilizcedir.
- Renk, boşluk ve yazı boyutu `src/app/globals.css` içindeki token'lardan gelir. Kırmızı tehlike veya silme, amber şüphe veya sorun, yeşil güvenli veya tamamlanmış demektir; süs için kullanılmazlar.
- Sütunlu listeler `src/components/ui/table.tsx` ile yapılır. Çerçeve ve iç boşluk oradan gelir. Dar ekranda sütunlarını her tablo kendisi gizler (`@max-table-*:hidden`) ve ilk hücrede gösterir (e-posta tablolarında tarih için `FoldedDate`).
- **Telefon (768 px altı) ayrıca tasarlanır, geniş ekranın küçültülmüşü değildir.** Alttaki sekmeler, her sayfada aynı kalan üst çubuk (`top-bar.tsx`), kenardan kenara bölümler (`phone-section`, `phone-edge`) ve alttan açılan pencereler (`sheet.tsx`) oraya aittir. E-posta listeleri orada tablo değil `src/features/emails/email-list.tsx` olur: bir listeye bilgi eklerken ikisini de düzenleyin. `max-md:` ile yazılan bir değişiklik geniş ekranı etkilemez.
- **Telefondaki ölçüler Instagram ve Facebook'unkilerdir** ([DESIGN.md](DESIGN.md#telefon)): 14 px yazı, 36 px düğme, 16 px kenar boşluğu. Ne büyütülür ne de sıkıştırılır; sığmayan şey çıkarılır ya da başka yere gider. 36 px'lik düğmenin dokunulan alanı `REACH_ON_PHONE` ile 44 px olur. Seçenekler tarayıcının listesiyle değil `select.tsx` ile alttan açılır. `short:` yana yatırılmış telefon, `tiny:` iki katına büyütülmüş sayfa içindir.
- Tıklamak, filtrelemek veya beklemek sayfayı yana kaydırmaz ve düğmeleri yerinden oynatmaz, fareyle tıklanan kutunun çerçevesi değişmez. Çalışırken yazısı değişen düğme `SteadyLabel` kullanır. Parmağın altına yeni gelen şey ilk 0,4 saniye dokunuşa cevap vermez (`animate-open` veya `ignoreSecondTap`), yoksa çift dokunma ona basar. `tests/e2e/behaviour.spec.ts` ve `phone.spec.ts` bunları denetler.
- Dolu renkli düğme, sıradaki işi yapan düğmedir ve etkilediği şeyin yanında durur.
- Üretim sürümünde CSP satır içi stile izin vermez: `style` özelliği ve satır içi `<script>` çalışmaz. `npm run dev` satır içi stile izin verir, bu yüzden hata orada görünmez; `npm run build` ile deneyin.
- `Suspense` içindeki, alt öğeleri olan bir `<svg>` istemci bileşeninde olmalıdır. Sunucuda üretilirse React onu parçalı gönderirken satır içi stil kullanır ve CSP bunu engeller.

## Backend değişince

1. Şemalar `src/lib/server/parse-analysis.ts` ve `parse-records.ts`, türler `src/lib/domain/types.ts` içinde güncellenir.
2. `tests/stub-backend/server.mjs` yeni davranışa uydurulur.
3. `API_INTEGRATION.md` güncellenir.
4. `REAL_BACKEND_URL` verilerek gerçek backend ile de test edilir. Veritabanında beş kayıt bırakır; ayrı bir veritabanı kullanın.

## Bitirmeden önce

`npm run check` ve `npm run test:e2e` hatasız geçmelidir.
