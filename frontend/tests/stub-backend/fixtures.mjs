/**
 * Invented data for automated tests. The app never loads this file: it is served
 * by tests/stub-backend/server.mjs, a separate process that only tests start.
 * Every answer follows backend/main.py field by field.
 */
const MINUTE = 60_000;

const LONG_SUBJECT =
  "RE: FW: RE: Confirmation required for the updated supplier agreement, appendix C, revised delivery schedule and outstanding invoices for the fourth quarter before Friday 17:00";
const LONG_ADDRESS =
  "notifications-no-reply-account-verification-department.secure-session-4481920@mail.accounts.billing-support.verification.example";

/** The newest emails: [subject, sender, score, decision, minutes ago] */
const RECENT = [
  ["Ödülünüz hazır: hemen tıklayın", "Destek <destek@guvenlik78213.example>", 100, "QUARANTINE", 4],
  ["Q4 budget review", "Mara Lindqvist <mara@northwind.example>", 0, "DELIVER", 11],
  ["Your parcel could not be delivered", "Parcel Service <notice@parcel4471.example>", 45, "TAG", 26],
  ["Team lunch on Thursday", "Efe Aydın <efe@northwind.example>", 0, "DELIVER", 48],
  [LONG_SUBJECT, `Accounts <${LONG_ADDRESS}>`, 80, "QUARANTINE", 73],
  ["Invoice 2026-1187", "Billing <billing@contoso.example>", 5, "DELIVER", 95],
  ["", "newsletter@fabrikam.example", 20, "DELIVER", 130],
  ["Şifrenizi doğrulayın", "IT Helpdesk <it@helpdesk90210.example>", 95, "QUARANTINE", 190],
  ["Weekly security digest", "Security Team <security@northwind.example>", 5, "DELIVER", 260],
  ["Password expires today", '"it@northwind.example" <x@mailer5521.example>', 60, "TAG", 340],
  ["Onboarding checklist", "People Ops <people@northwind.example>", 0, "DELIVER", 600],
  ["Ücretsiz kargo fırsatı", "Kampanya <info@promo-mail.example>", 35, "TAG", 900],
  ["Meeting notes, 22 December", "Jonas Weber <jonas@northwind.example>", 0, "DELIVER", 1500],
  ["Contract \u202Efdp.exe", "Legal\u200B <legal@conto\u200Bso.example>", 70, "QUARANTINE", 2200],
  ["Shared files", "share@conto\u200Bso.example", 75, "QUARANTINE", 2600],
  ["Server maintenance window", "Operations <ops@northwind.example>", 10, "DELIVER", 3100],
  ["Gift card request", "Director <director@northvvind.example>", 65, "TAG", 4700],
  ["Holiday calendar", "People Ops <people@northwind.example>", 0, "DELIVER", 8800],
  ["Receipt for your order", "Shop <orders@shop.example>", 15, "DELIVER", 11000],
];

/** Together with the older emails below. One quarantined email more than a page holds. */
export const TOTALS = { DELIVER: 1011, TAG: 172, QUARANTINE: 101 };

const OLDER = {
  DELIVER: {
    subjects: ["Order confirmation", "Project update", "Travel plan", "Expense report"],
    sender: "Northwind <mail@northwind.example>",
    score: (n) => (n % 5) * 5,
  },
  TAG: {
    subjects: ["Limited offer", "Account notice", "Parcel waiting"],
    sender: "Offers <info@promo-mail.example>",
    score: (n) => 30 + (n % 8) * 5,
  },
  QUARANTINE: {
    subjects: ["Confirm your account", "Prize claim", "Unpaid customs fee"],
    sender: "Support <support@account3391.example>",
    score: (n) => 70 + (n % 6) * 5,
  },
};

/** Fills up to TOTALS with emails older than RECENT, the three decisions mixed. */
function olderEmails() {
  const left = Object.entries(TOTALS).flatMap(([decision, total]) =>
    Array.from({ length: total - RECENT.filter((row) => row[3] === decision).length }, (_, n) => {
      const { subjects, sender, score } = OLDER[decision];
      return [`${subjects[n % subjects.length]} ${n + 1}`, sender, score(n), decision];
    }),
  );
  // The step shares no factor with the length, so it visits every email once.
  return left.map((_, index) => [...left[(index * 523) % left.length], 11_500 + index * 97]);
}

const record = ({ id, mail, score, decision, urls, attachments, spam, createdAt }) => ({
  id,
  sender: mail.sender,
  recipient: mail.recipient,
  subject: mail.subject,
  message_id: mail.message_id,
  received_at: null,
  risk_score: score,
  decision,
  summary: summary(urls, attachments, spam),
  urls: urls.map(({ url, risk_score, status }) => ({ url, risk_score, risk_level: status })),
  attachments: attachments.map(({ filename, sha256 }) => ({
    filename,
    sha256,
    scan_result: "unknown",
  })),
  // SQLite drops the offset, so the API sends UTC without saying so.
  created_at: createdAt.toISOString().replace("Z", "000"),
});

/** The database at the start of a test, the newest email first. */
export function storedEmails(now) {
  const rows = [...RECENT, ...olderEmails()];
  return rows.map(([subject, sender, score, decision, minutes], index) =>
    record({
      id: rows.length - index,
      mail: email(subject, sender),
      score,
      decision,
      urls: decision === "QUARANTINE" ? [PHISHING_LINK] : [],
      attachments: [],
      spam: score === 100 ? 11.4 : null,
      createdAt: new Date(now - minutes * MINUTE),
    }),
  );
}

/** What the database keeps of an answer to POST /analyze: no reasons, no findings. */
export function toStoredEmail(result, createdAt = new Date()) {
  return record({
    id: result.database_id,
    mail: result.email,
    score: result.decision.risk_score,
    decision: result.decision.decision,
    urls: result.urls,
    attachments: result.attachments,
    spam: result.pmg.spam_score,
    createdAt,
  });
}

const email = (subject, sender) => ({
  sender,
  recipient: "user@northwind.example",
  subject,
  date: "Tue, 22 Dec 2026 09:14:00 +0300",
  message_id: "<20261222.0614.77@mailer.example>",
});

const summary = (urls, attachments, score) => ({
  url_count: urls.length,
  attachment_count: attachments.length,
  pmg_spam_score: score,
});

function analysis({ mail, urls = [], attachments = [], virustotal = [], spam = null, decision }) {
  return {
    email: mail,
    pmg: { spam_level: spam === null ? "" : `Spam detection results: ${spam}`, spam_score: spam },
    urls,
    virustotal,
    attachments,
    summary: summary(urls, attachments, spam),
    decision,
  };
}

const PHISHING_LINK = {
  url: "http://192.0.2.44/giris/dogrula",
  domain: "192.0.2.44",
  registered_domain: "",
  protocol: "http",
  length: 31,
  domain_relation: "Karşılaştırılamadı",
  risk_score: 45,
  status: "Yüksek yapısal risk",
  findings: ["HTTP kullanılıyor", "IP adresi üzerinden bağlantı"],
};

const LONG_LINK = {
  url: `https://user:pw@login.accounts.verification.example:8443/${"session/".repeat(20)}?next=https://evil.example/collect&id=${"a1b2c3".repeat(30)}`,
  domain: "login.accounts.verification.example",
  registered_domain: "verification.example",
  protocol: "https",
  length: 410,
  domain_relation: "Harici alan adı",
  risk_score: 5,
  status: "Düşük yapısal risk",
  findings: ["Uzun URL / takip parametreleri", "Harici alan adı"],
};

const LOOKALIKE_LINK = {
  url: "https://northwınd.example/login",
  domain: "northwınd.example",
  registered_domain: "northwınd.example",
  protocol: "https",
  length: 32,
  domain_relation: "Harici alan adı",
  risk_score: 0,
  status: "Düşük yapısal risk",
  findings: ["Harici alan adı"],
};

const INVALID_LINK = {
  url: "https:///no-host\u202E",
  domain: "",
  risk_score: 0,
  status: "Geçersiz URL",
  findings: ["Geçerli bir alan adı bulunamadı."],
};

/** Answers to POST /analyze, without the `database_id` that the server adds. */
export const ANALYSES = {
  clean: analysis({
    mail: email("Q4 budget review", "Mara Lindqvist <mara@northwind.example>"),
    decision: {
      decision: "DELIVER",
      label: "Düşük Risk / Teslim Et",
      risk_score: 0,
      reasons: ["Mevcut kontrollerde belirgin risk bulunmadı."],
    },
  }),
  tag: analysis({
    mail: email("Ücretsiz kargo fırsatı", "Kampanya <info@promo-mail.example>"),
    urls: [LOOKALIKE_LINK],
    decision: {
      decision: "TAG",
      label: "Şüpheli / İnceleme Gerekli",
      risk_score: 35,
      reasons: [
        "Şüpheli e-posta ifadeleri: ücretsiz",
        "Gönderen ve bağlantı alan adı farklı: promo-mail.example / northwınd.example",
      ],
    },
  }),
  quarantine: analysis({
    mail: email(
      "Ödülünüz hazır: hemen tıklayın",
      '"destek@northwind.example" <destek@guvenlik78213.example>',
    ),
    urls: [LONG_LINK, PHISHING_LINK, LOOKALIKE_LINK, INVALID_LINK],
    virustotal: [
      { url: LONG_LINK.url, status: "success", harmless: 60, malicious: 0, suspicious: 0, undetected: 34 },
      { url: PHISHING_LINK.url, status: "success", harmless: 51, malicious: 14, suspicious: 2, undetected: 27 },
      { url: LOOKALIKE_LINK.url, status: "not_found", message: "Bu URL için kayıtlı rapor bulunamadı." },
      { url: INVALID_LINK.url, status: "error", message: "HTTPSConnectionPool(host='10.0.0.5'): refused" },
    ],
    attachments: [
      {
        filename: "fatura_\u202Efdp.exe",
        content_type: "application/octet-stream",
        size: 21,
        sha256: "e0f500ecaea0cd5efa6df0e4694f8a2453f7ce086feea2c17177d0e8d4cfff5a",
      },
      {
        filename: "unnamed_attachment",
        content_type: "image/png",
        size: 48211,
        sha256: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
      },
    ],
    spam: 11.4,
    decision: {
      decision: "QUARANTINE",
      label: "Yüksek Risk / Karantinaya Al",
      risk_score: 100,
      reasons: [
        "Gönderen alan adında şüpheli karakter örüntüsü var.",
        "Şüpheli e-posta ifadeleri: ödül, ödülünüz, hemen tıklayın",
        "Gönderen ve bağlantı alan adı farklı: guvenlik78213.example / verification.example",
        "Orta seviyede URL riski tespit edildi.",
        "PMG spam puanı çok yüksek.",
        "VirusTotal zararlı URL tespit etti.",
      ],
    },
  }),
  markup: analysis({
    mail: email(
      '<img src=x onerror="document.title=1"><script>alert(1)</script>',
      '"<b>Bold</b>" <markup@northwind.example>',
    ),
    decision: {
      decision: "DELIVER",
      label: "Düşük Risk / Teslim Et",
      risk_score: 15,
      reasons: ["<a href='javascript:alert(1)'>New backend sentence</a>"],
    },
  }),
};
