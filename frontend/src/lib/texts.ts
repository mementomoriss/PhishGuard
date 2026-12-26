/**
 * Every text of the interface, in Turkish. `{name}` marks a place that format() or
 * <RichText> fills in. The texts of the errors are listed by the code of the error.
 */
const texts = {
  meta: {
    description: "Şüpheli e-postaları PhishGuard ile inceleme konsolu.",
  },

  nav: {
    label: "Ana menü",
    dashboard: "Genel bakış",
    analysis: "E-posta analizi",
    analysisShort: "Analiz",
    quarantine: "Karantina",
    threats: "Tehditler",
    skip: "Ana içeriğe geç",
    back: "Geri",
    activity: { running: "Sürüyor", ready: "Hazır", failed: "Başarısız" },
    activityStatus: {
      ready: "Analiz bitti. Sonuç, E-posta analizi sayfasında.",
      failed: "Analiz başarısız oldu. Nedeni, E-posta analizi sayfasında.",
    },
  },

  preferences: {
    settings: "Ayarlar",
    title: "Görünüm",
    theme: "Tema",
    themes: { system: "Sistem", light: "Açık", dark: "Koyu" },
  },

  apiStatus: {
    checking: "API denetleniyor",
    online: "API bağlı",
    offline: "API'ye ulaşılamıyor",
    not_configured: "API ayarlanmamış",
    short: {
      checking: "Bağlanıyor",
      online: "Bağlı",
      offline: "Çevrimdışı",
      not_configured: "Ayar yok",
    },
  },

  common: {
    analyzeEmail: "E-posta analiz et",
    refresh: "Yenile",
    refreshing: "Yenileniyor",
    tryAgain: "Tekrar dene",
    trying: "Deneniyor",
    updated: "Güncelleme:",
    notProvided: "Bilgi yok",
    noSubject: "Konu yok",
    noSender: "Gönderen yok",
    nameIsAddress: "Gönderen adında farklı bir adres geçiyor:",
    hiddenCharacter: "gizli karakter {code}",
    omitted: "{count} karakter daha",
    loading: "Yükleniyor",
    showMore: "{count} tane daha göster",
    copied: "Kopyalandı",
    copyFailed: "Kopyalanamadı",
    close: "Kapat",
    yesterday: "Dün",
  },

  decision: {
    label: "Karar",
    DELIVER: "Teslim",
    TAG: "İnceleme",
    QUARANTINE: "Karantina",
    unknown: "Bilgi yok",
    note: "Karar: {decision}",
    released: "Serbest bırakıldı",
  },

  /** The totals on a phone, in as few letters as possible. */
  tiles: {
    DELIVER: "Güvenli",
    TAG: "Şüpheli",
    QUARANTINE: "Karantinada",
    safeNote: "Güvenli sayısına serbest bırakılanlar dahildir.",
    average: "Ortalama puan",
  },

  score: {
    label: "Risk puanı",
    outOf: "/ {max}",
    scale: "Puan 0 ile 100 arasındadır. Bulunan sinyallerin toplamıdır, olasılık değildir.",
  },

  table: {
    email: "E-posta",
    analyzed: "Analiz tarihi",
    score: "Risk puanı",
    decision: "Karar",
    actions: "İşlemler",
  },

  errors: {
    no_file: {
      title: "Önce bir dosya seçin",
      body: "Bir .eml dosyası seçip analizi başlatın.",
    },
    multiple_files: {
      title: "Tek seferde bir dosya",
      body: "Yalnızca bir .eml dosyası seçin veya bırakın.",
    },
    wrong_type: {
      title: "Bu bir .eml dosyası değil",
      body: "PhishGuard, .eml olarak kaydedilmiş e-postaları okur. Outlook .msg dosyaları, PDF'ler ve ekran görüntüleri desteklenmez.",
    },
    empty_file: {
      title: "Bu dosya boş",
      body: "E-postayı posta uygulamanızdan yeniden kaydedip yeni dosyayı seçin.",
    },
    too_large: {
      title: "Bu dosya çok büyük",
      body: "Sınır {limit}.",
    },
    header_too_long: {
      title: "Bu e-postanın başlık bölümü çok uzun",
      body: "Bu uygulama, gönderen ve konu gibi başlık satırlarında en fazla 64 kB kabul eder. Olağan e-postalar bunun çok altında kalır.",
    },
    file_changed: {
      title: "Bu dosya artık okunamıyor",
      body: "Siz seçtikten sonra değiştirilmiş, taşınmış veya silinmiş. Dosyayı yeniden seçin.",
    },
    forbidden: {
      title: "İstek engellendi",
      body: "Bu sekmeyi yenileyip tekrar deneyin.",
    },
    not_configured: {
      title: "API adresi ayarlanmamış",
      body: "Bu uygulamayı çalıştıran sunucuda BACKEND_API_URL değerini ayarlayıp uygulamayı yeniden başlatın.",
    },
    unreachable: {
      title: "PhishGuard API'sine ulaşılamıyor",
      body: "API'nin çalıştığını kontrol edip tekrar deneyin.",
    },
    timeout: {
      title: "API zamanında yanıt vermedi",
      body: "Birazdan tekrar deneyin.",
    },
    not_found: {
      title: "Bu API'de istenen uç nokta yok",
      body: "API, bu uygulamanın beklediğinden eski bir sürüm olabilir.",
    },
    rejected: {
      title: "API, isteği reddetti",
      body: "API adresini ve erişim ayarlarını kontrol edin.",
    },
    analysis_failed: {
      title: "API bu e-postayı analiz edemedi",
      body: "Bir iç hata bildirdi. Ayrıntılar API günlüğünde.",
    },
    record_not_found: {
      title: "Bu e-posta kayıtlarda yok",
      body: "Daha önce silinmiş olabilir.",
    },
    not_quarantined: {
      title: "Bu e-posta artık karantinada değil",
      body: "Daha önce serbest bırakılmış olabilir.",
    },
    server_error: {
      title: "API bir hata bildirdi",
      body: "Tekrar deneyin. Sorun sürerse API günlüğüne bakın.",
    },
    invalid_response: {
      title: "API beklenmeyen bir yanıt gönderdi",
      body: "Veri doğrulanamadığı için hiçbir şey gösterilmiyor.",
    },
    offline: {
      title: "Bu uygulamaya ulaşılamıyor",
      body: "Ağ bağlantınızı kontrol edip tekrar deneyin.",
    },
    cancelled: {
      title: "Analiz iptal edildi",
      body: "PhishGuard beklemeyi bıraktı. API, analizi yine de tamamlayıp kaydedebilir.",
    },
    analysisRejected: "Dosyanın eksiksiz bir e-posta olduğunu kontrol edin.",
    analysisTimeout:
      "API, analizi yine de tamamlayıp kaydedebilir. Tekrar denemeden önce Genel bakış sayfasına bakın.",
    maybeStored:
      "E-posta API'ye ulaştıysa kaydedilmiş olabilir. Tekrar denemeden önce Genel bakış sayfasına bakın.",
    status: "HTTP durum kodu: {status}",
    fields: "Alanlar: {fields}",
    /** Stands for the name of a field when the answer as a whole is wrong. */
    wholeAnswer: "yanıtın tamamı",
    notJson: "yanıtın tamamı (JSON değil)",
    longAnswer: "yanıtın tamamı ({limit} sınırını aşıyor)",
  },

  dashboard: {
    title: "Genel bakış",
    description: "PhishGuard'ın analiz ettiği e-postalar ve verilen kararlar.",
    figures: "Toplamlar",
    total: "Toplam e-posta",
    totalNote: "Analiz edilen tüm e-postalar",
    safe: "Güvenli e-posta",
    safeNote: "Karar: Teslim, serbest bırakılanlar dahil",
    suspicious: "Şüpheli e-posta",
    quarantined: "Karantinada",
    recent: "Son e-postalar",
    recentScope: "API'den gelen son {count} e-posta",
    filter: "Karara göre filtrele",
    all: "Tümü",
    noMatch: "Son e-postalar arasında bu kararı alan yok.",
    showAll: "Tümünü göster",
    distribution: "Karar dağılımı",
    distributionScope: "{count} e-posta",
    distributionGap: "Toplamdaki {count} e-postanın kararı sayılmamış.",
    distributionEmpty: "Henüz karşılaştırılacak karar yok.",
    scores: "Risk puanları",
    scoresAxis: "Puan aralığına göre e-posta sayısı",
    scoresRange: "Puan aralığı",
    scoresCount: "E-posta",
    scoresEmpty: "API bu e-postalar için puan vermiyor.",
    average: "Kayıtlı tüm e-postaların ortalaması: {score}",
    empty: {
      title: "Henüz analiz edilen e-posta yok",
      body: "Puanını ve kararını burada görmek için bir .eml dosyası yükleyin.",
    },
  },

  analysis: {
    title: "E-posta analizi",
    description:
      "Kaydedilmiş bir e-posta yükleyin. PhishGuard göndereni, konuyu, bağlantıları ve ağ geçidi puanını denetleyip karar verir.",
    file: "E-posta dosyası",
    drop: "Bir .eml dosyasını buraya bırakın",
    choose: "Bir .eml dosyası seçin",
    dropActive: "Bu dosyayı seçmek için bırakın",
    browse: "Dosya seç",
    limit: "Tek dosya, en fazla {limit}",
    replace: "Değiştir",
    remove: "Kaldır",
    removeFile: "{name} dosyasını kaldır",
    selected: "Seçilen dosya: {name}",
    virusTotal: "Bağlantıları VirusTotal ile denetle",
    virusTotalNote:
      "E-postadaki her bağlantıyı dış bir hizmet olan VirusTotal'a gönderir. Bağlantılar kişisel kodlar içerebilir. Denetim, bağlantı başına 20 saniyeye kadar sürebilir.",
    submit: "E-postayı analiz et",
    privacy:
      "Dosya yalnızca PhishGuard API'sine gider. Bu tarayıcı dosyayı saklamaz. API; göndereni, alıcıyı, konuyu, bağlantıları ve ek adlarını sonuçla birlikte kaydeder.",
    checks: "Neler denetlenir",
    checksList: {
      sender: {
        name: "Gönderen",
        text: "Adresin eksiksiz olup olmadığı ve alan adının otomatik üretilmiş gibi görünüp görünmediği.",
      },
      subject: {
        name: "Konu ve gönderen adı",
        text: "Oltalamada sık geçen ifadeler ve bir ödülün yanında geçen para tutarı.",
      },
      links: {
        name: "Bağlantılar",
        text: "Şifrelenmemiş bağlantılar, IP adresleri, çok uzun bağlantılar ve gönderenden farklı alan adları.",
      },
      gateway: {
        name: "Posta ağ geçidi",
        text: "Varsa Proxmox Mail Gateway'in eklediği spam puanı.",
      },
      attachments: {
        name: "Ekler",
        text: "SHA-256 özetleriyle listelenir. İçerikleri taranmaz.",
      },
    },
    scale: "Puan, kararı nasıl belirler",
    scaleNote: "VirusTotal bir bağlantıyı zararlı bulursa karar her zaman Karantina olur.",
    export: {
      title: "E-posta .eml olarak nasıl kaydedilir",
      gmail: { name: "Gmail", steps: "E-postayı açıp Diğer > İletiyi indir yolunu izleyin." },
      outlookWeb: {
        name: "Web'de Outlook",
        steps: "E-postayı açıp Diğer eylemler > İndir yolunu izleyin. Sorulursa EML'yi seçin.",
      },
      outlookNew: {
        name: "Yeni Outlook",
        steps: "E-postayı açıp Diğer eylemler > Farklı kaydet yolunu izleyin.",
      },
      appleMail: {
        name: "Apple Mail",
        steps: "E-postayı seçip Dosya > Farklı Kaydet > Ham İleti Kaynağı yolunu izleyin.",
      },
      note: "Menü adları sürümden sürüme değişebilir.",
      onComputer:
        "Bu adımlar bilgisayar içindir. Dosyayı bilgisayarda kaydedip telefonunuza gönderin.",
    },
    running: {
      title: "{name} analiz ediliyor",
      body: "PhishGuard API'sinin yanıtı bekleniyor.",
      slow: "Hâlâ sürüyor. Büyük e-postalar ve VirusTotal denetimleri daha uzun sürer.",
      leave: "Bu arada başka sayfalara geçebilirsiniz.",
      elapsed: "Geçen süre",
      cancel: "İptal",
    },
    session: {
      title: "Bu sekmede analiz edilenler",
      note: "Kararların nedenleriyle birlikte bellekte tutulur. Tarayıcı sekmesini yenilemek veya kapatmak bu listeyi siler.",
    },
  },

  result: {
    title: "Analiz sonucu",
    analyzedAt: "Analiz: {time}",
    another: "Başka e-posta analiz et",
    verdict: {
      DELIVER: {
        title: "Teslim et",
        clean: "Düşük risk. Yapılan denetimler belirgin bir şey bulmadı.",
        noted: "Düşük risk. Denetimler aşağıda listelenen küçük sinyaller buldu.",
        unknown: "Düşük risk.",
        released: "Karantinadan serbest bırakıldı. Risk puanı değişmedi.",
      },
      TAG: {
        title: "İncelemeye al",
        summary: "Şüpheli. Güvenmeden önce bu e-postayı inceleyin.",
      },
      QUARANTINE: {
        title: "Karantinaya al",
        summary: "Yüksek risk. Bu e-postayı alıcısından uzak tutun.",
      },
    },
    reasons: "Bu kararın nedenleri",
    reasonsBeforeRelease: "Karantina kararının nedenleri",
    noReasons: "API bu karar için bir neden bildirmedi.",
    reasonsNotStored: "API, nedenleri kaydetmiyor.",
    reasonsFromScores: "Bunlar kayıtlı puanlardan anlaşılıyor. API, diğer nedenleri kaydetmiyor.",
    analyzeAgain:
      "Hepsini görmek için .eml dosyasını yeniden analiz edin. Bu, yeni bir kayıt ekler.",
    links: "Bağlantılar",
    linksNote:
      "Yanlışlıkla açılmamaları için yeniden yazıldı. 15 ve üzeri bağlantı puanı risk puanını artırır.",
    virusTotalNotRequested: "Bağlantılar VirusTotal ile denetlenmedi.",
    noLinks: "Bu e-postada bağlantı bulunamadı.",
    link: "Bağlantı",
    linkScore: "Bağlantı puanı",
    findings: "Bulgular",
    noFindings: "Bulgu yok",
    copyLink: "Zararsızlaştırılmış bağlantıyı kopyala",
    nonAsciiHost: "Alan adı ASCII dışı harfler içeriyor. DNS'in kullandığı biçimde gösteriliyor.",
    virusTotal: "VirusTotal",
    attachments: "Ekler",
    attachmentsNote: "SHA-256 özetleriyle listelendi. İçerikleri taranmadı.",
    noAttachments: "Bu e-postada ek yok.",
    attachmentName: "Ad",
    attachmentHash: "SHA-256",
    unnamedAttachment: "Dosya adı yok",
    copyHash: "SHA-256 özetini kopyala",
    message: "E-posta bilgileri",
    file: "Dosya",
    to: "Alıcı",
    date: "E-postada yazan tarih",
    messageId: "İleti kimliği",
    nameHasAddress: "Gönderen adında farklı bir adres geçiyor: {address}",
    gateway: "Ağ geçidi spam puanı",
    noGateway: "Bu e-postada puan yok",
    record: "Kayıt no",
    sessionCopy:
      "Bu e-posta artık PhishGuard kayıtlarında yok. Gördüğünüz, bu tarayıcı sekmesindeki kopyadır.",
    tabCopy: "Gördüğünüz, bu tarayıcı sekmesindeki kopyadır.",
    actionsNeedRecord: "Serbest bırak ve Sil düğmeleri, kayıt okunabildiğinde görünür.",
    notFound: {
      title: "Bu e-posta kayıtlarda yok",
      body: "Kayıt silinmiş veya sayfanın adresi yanlış yazılmış olabilir.",
    },
    deleted: {
      title: "Kayıt silindi",
      body: "PhishGuard bu e-postayı artık listelemiyor.",
      action: "Karantinaya git",
    },
  },

  reasons: {
    types: {
      sender: "Gönderen",
      wording: "İfade",
      link: "Bağlantı",
      gateway: "Posta ağ geçidi",
      virustotal: "VirusTotal",
      other: "Diğer",
    },
    sender_unverified: "Gönderen alanında eksiksiz bir e-posta adresi yok.",
    sender_pattern: "Gönderenin alan adı otomatik üretilmiş gibi görünüyor.",
    suspicious_phrases: "Oltalamada sık geçen ifadeler: {phrases}",
    money_and_reward: "Bir para tutarı, ödül veya kazanç ifadesiyle birlikte geçiyor.",
    domain_mismatch:
      "Bir bağlantı {linkDomain} adresine gidiyor, gönderen ise {senderDomain} kullanıyor.",
    link_risk_high: "En riskli bağlantının puanı 70 veya üzerinde.",
    link_risk_medium: "En riskli bağlantının puanı 30 veya üzerinde.",
    link_risk_noted: "En riskli bağlantının puanı 15 veya üzerinde.",
    gateway_spam_very_high: "Spam puanı 10 veya üzerinde.",
    gateway_spam_high: "Spam puanı 5 veya üzerinde.",
    gateway_spam_unreadable: "Spam puanı okunamadı.",
    virustotal_malicious: "En az bir VirusTotal motoru bir bağlantıyı zararlı buluyor.",
    nothing_significant: "Yapılan denetimler belirgin bir risk bulmadı.",
  },

  linkRisk: { high: "Yüksek", medium: "Orta", low: "Düşük", invalid: "Geçersiz" },

  linkFindings: {
    plain_http: "Şifrelenmemiş (HTTP)",
    long_url: "200 karakterden uzun",
    ip_host: "Alan adı yerine IP adresi",
    external_domain: "Gönderenden farklı alan adı",
    no_valid_host: "Geçerli alan adı yok",
  },

  virusTotal: {
    flagged: "{total} motordan {count} tanesi zararlı buldu",
    suspicious: "{count} motor şüpheli buldu",
    clear: "{total} motorun hiçbiri işaretlemedi",
    noEngines: "Raporda motor sonucu yok",
    noReport: "Rapor yok",
    missing: "Bu bağlantı için yanıt yok",
    failed: {
      no_api_key: "Denetlenemedi: VirusTotal API anahtarı ayarlanmamış",
      unauthorized: "Denetlenemedi: API anahtarı reddedildi",
      quota: "Denetlenemedi: kota doldu",
      other: "Denetlenemedi",
    },
  },

  quarantine: {
    title: "Karantina",
    description: "PhishGuard'ın karantinaya alınmasına karar verdiği e-postalar.",
    recordsOnly:
      "Bunlar karar kayıtlarıdır. PhishGuard e-postaları tutmaz, bu yüzden serbest bırakma ve silme yalnızca kaydı değiştirir.",
    search: "Gönderen veya konu ara",
    clearSearch: "Aramayı temizle",
    period: "Dönem",
    periods: { all: "Tüm zamanlar", day: "Son 24 saat", week: "Son 7 gün", month: "Son 30 gün" },
    sort: "Sıralama",
    sorts: {
      newest: "Önce en yeni",
      oldest: "Önce en eski",
      highest: "En yüksek puan",
      lowest: "En düşük puan",
    },
    count: "{count} e-posta",
    countFiltered: "{total} e-postadan {count} tanesi",
    pageScope: "Arama, dönem ve sıralama yalnızca bu sayfada.",
    pages: "Karantina sayfaları",
    pageOf: "Sayfa {page} / {pages}",
    newer: "Daha yeni",
    older: "Daha eski",
    moreReasons: "ve {count} neden daha",
    reasonsNotStored:
      "API, nedenleri kaydetmiyor. Yalnızca bu tarayıcı sekmesinde analiz edilenler için görünür.",
    noMatch: {
      title: "Eşleşen karantina kaydı yok",
      body: "Aramayı veya dönemi değiştirin.",
      action: "Filtreleri temizle",
    },
    noMatchOnPage: {
      title: "Bu sayfada eşleşen kayıt yok",
      body: "Diğer sayfalara da bakın veya aramayı ya da dönemi değiştirin.",
    },
    empty: {
      title: "Karantinada e-posta yok",
      body: "Karantina kararı alan e-postalar burada görünür.",
    },
  },

  threats: {
    title: "Tehditler",
    description: "PhishGuard'ın incelemeye veya karantinaya aldığı e-postalar, en risklisi başta.",
    figures: "Tehdit toplamları",
    total: "Tehdit e-postası",
    totalNote: "İnceleme veya karantina kararı alan",
    average: "Ortalama risk puanı",
    averageNote: "Bu e-postalar için, 100 üzerinden",
    top: "En yüksek risk",
    topNote: "En yüksek puanlı {count} tehdit e-postası",
    rank: "Sıra",
    signals: "Sinyaller",
    moreSignals: "ve {count} sinyal daha",
    phrases: "Oltalamada sık geçen ifadeler.",
    indicators: "Göstergeler",
    gatewayScore: "Puan: {score}",
    moreIndicators: "ve {count} tane daha",
    sentTo: "Alıcı:",
    noDetails: "Bu e-postanın ayrıntıları yüklenemedi.",
    reasonsNotStored:
      "API, nedenleri kaydetmediği için sinyaller yalnızca bu tarayıcı sekmesinde analiz edilen e-postalarda eksiksizdir.",
    empty: {
      title: "Tehdit yok",
      body: "Kayıtlı e-postaların hiçbiri inceleme veya karantina kararı almadı.",
    },
  },

  record: {
    release: {
      button: "Serbest bırak",
      pending: "Serbest bırakılıyor",
      title: "Bu e-posta serbest bırakılsın mı?",
      body: "PhishGuard kaydındaki karar Karantina yerine Teslim olur. Bu işlem buradan geri alınamaz. PhishGuard e-postayı tutmadığı için hiçbir şey gönderilmez.",
      done: "{subject} serbest bırakıldı. Kayıtlı karar artık Teslim.",
    },
    delete: {
      button: "Sil",
      pending: "Siliniyor",
      title: "Bu kayıt silinsin mi?",
      body: "Kayıt, bağlantıları ve ek adlarıyla birlikte PhishGuard'dan kalıcı olarak silinir. E-postanın kendisine dokunulmaz.",
      done: "{subject} kaydı silindi.",
    },
    cancel: "Vazgeç",
    dismiss: "Bildirimi kapat",
    withoutSubject: "Konusu olmayan e-posta",
    uncertain: "Değişiklik yine de yapılmış olabilir. Bu pencereyi kapatınca kayıt yeniden okunur.",
  },

  notFound: {
    title: "Sayfa bulunamadı",
    body: "Adres yanlış yazılmış veya eskimiş olabilir.",
    action: "Genel bakışa git",
  },

  crash: {
    title: "Bu sayfa gösterilemedi",
    body: "Uygulamanın kendisinde bir sorun oluştu. Sekmeyi yenilemeden tekrar denerseniz bu sekmedeki analiz sonuçları korunur.",
    reference: "Referans: {digest}",
  },
};

/**
 * A browser may end a line after any hyphen, also after the one in "e-posta". The
 * invisible word joiner forbids that. The texts are plain data, so JSON holds them.
 */
function keepWordsWhole<T>(plain: T): T {
  return JSON.parse(JSON.stringify(plain).replace(/e-(?=posta)/gi, "$&\u2060")) as T;
}

export const t = keepWordsWhole(texts);
