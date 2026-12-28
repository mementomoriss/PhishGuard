
from email.utils import parseaddr
from urllib.parse import urlparse
import re
import unicodedata


SUSPICIOUS_KEYWORDS = [
    "kazandınız",
    "kazandiniz",
    "ödül",
    "odul",
    "ücretsiz",
    "ucretsiz",
    "hediye",
    "ödülünüz",
    "odulunuz",
    "hesabınız askıya alındı",
    "şifrenizi doğrulayın",
    "sifrenizi dogrulayin",
    "hemen tıklayın",
    "hemen tiklayin",
    "para kazanın",
    "para kazanin",
    "ödemeniz bekliyor",
    "odemeniz bekliyor",
    "şifrenizle giriş",
    "şifrenizi güncelleyin",
    "hesabınızı doğrulayın",
    "hesabınız kapatılacak",
    "verify your password",
    "verify your account",
    "account is suspended",
    "account has been suspended",
    "ödeme yapın",
    "kargonuz beklemede",
    "teslimat ücreti",
    "gümrük ücreti",
    "kotanız doldu",
    "hemen doğrulayın",
    "acil işlem",
]


def normalize_text(text):
    """Türkçe karakterleri normalize ederek metni karşılaştırılabilir yapar."""
    text = str(text or "").lower()
    text = text.replace("ı", "i")

    text = unicodedata.normalize("NFKD", text)

    text = "".join(
        char for char in text
        if not unicodedata.combining(char)
    )

    return text


def make_decision(analysis_result):

    email = analysis_result.get("email", {})
    urls = analysis_result.get("urls", []) or []
    pmg = analysis_result.get("pmg", {}) or {}
    virustotal = analysis_result.get("virustotal", []) or []

    reasons = []
    risk_score = 0

    # 1. E-posta bilgileri
    subject = email.get("subject", "") or ""
    sender = email.get("sender", "") or ""

    body = (
        (email.get("text_body", "") or "")
        + " "
        + (email.get("html_body", "") or "")
    )

    # Gönderenin görünen adı da analize dahil edilir.
    sender_name, sender_email = parseaddr(sender)
    sender_email = sender_email.lower()

    content = normalize_text(
        subject + " " + sender_name + " " + sender + " " + body
    )

    # 2. Gönderen adresi analizi
    if not sender_email or "@" not in sender_email:
        risk_score += 15
        reasons.append(
            "Gönderen e-posta adresi doğrulanamadı."
        )

    else:
        sender_domain = sender_email.split("@")[-1]
        domain_name = sender_domain.split(".")[0]

        suspicious_patterns = [
            r"\d{4,}",
            r"[a-z]{5,}\d{3,}",
            r"^[a-z0-9]{20,}$"
        ]

        if any(
            re.search(pattern, domain_name)
            for pattern in suspicious_patterns
        ):
            risk_score += 15
            reasons.append(
                "Gönderen alan adında şüpheli karakter örüntüsü var."
            )

    # 3. Şüpheli kelime analizi
    # "ödül" ve "odul" aynı ifadedir; bir kez sayılır.
    unique_keywords = {}

    for keyword in SUSPICIOUS_KEYWORDS:
        unique_keywords.setdefault(normalize_text(keyword), keyword)

    # Kelime başından eşleştir: "modül" içindeki "odul" sayılmaz.
    detected_keywords = [
        keyword
        for normalized_keyword, keyword in unique_keywords.items()
        if re.search(r"\b" + re.escape(normalized_keyword), content)
    ]

    if detected_keywords:
        risk_score += min(50, len(detected_keywords) * 30)

        reasons.append(
            "Şüpheli e-posta ifadeleri: "
            + ", ".join(detected_keywords)
        )

    # 4. Para miktarı ve ödül analizi
    money_pattern = r"\b\d[\d.,]*\s*(tl|₺|try|usd|eur)\b"

    has_money_amount = bool(
        re.search(money_pattern, content)
    )

    reward_terms = [
        "kazandiniz",
        "odul",
        "hediye",
        "para kazanin",
        "tanimlandi"
    ]

    has_reward_context = any(
        re.search(r"\b" + term, content)
        for term in reward_terms
    )

    if has_money_amount and has_reward_context:
        risk_score += 20

        reasons.append(
            "Para miktarı ile ödül/kazanç ifadesi birlikte tespit edildi."
        )

    # 5. Gönderen ve URL alan adı karşılaştırması
    if sender_email and "@" in sender_email:

        sender_domain = sender_email.split("@")[-1]

        for url_item in urls:

            url_domain = (
                url_item.get("registered_domain", "")
                or url_item.get("domain", "")
            )

            if not url_domain:
                continue

            url_domain = url_domain.lower()

            if sender_domain != url_domain:
                risk_score += 5

                reasons.append(
                    f"Gönderen ve bağlantı alan adı farklı: "
                    f"{sender_domain} / {url_domain}"
                )

                break

    # 6. URL risk analizi
    max_url_risk = max(
        (
            url.get("risk_score", 0) or 0
            for url in urls
        ),
        default=0
    )

    if max_url_risk >= 70:
        risk_score += 70
        reasons.append(
            "Yüksek riskli URL tespit edildi."
        )

    elif max_url_risk >= 30:
        risk_score += 30
        reasons.append(
            "Orta seviyede URL riski tespit edildi."
        )

    elif max_url_risk >= 15:
        risk_score += 15
        reasons.append(
            "Şüpheli URL özellikleri tespit edildi."
        )

    # 7. PMG SpamAssassin analizi
    pmg_score = pmg.get("spam_score")

    if pmg_score is not None:

        try:
            pmg_score = float(pmg_score)

            if pmg_score >= 10:
                risk_score += 50
                reasons.append(
                    "PMG spam puanı çok yüksek."
                )

            elif pmg_score >= 5:
                risk_score += 25
                reasons.append(
                    "PMG spam puanı yüksek."
                )

        except (ValueError, TypeError):
            reasons.append(
                "PMG spam puanı sayısal olarak okunamadı."
            )

    # 8. VirusTotal analizi
    malicious_count = 0

    if isinstance(virustotal, dict):
        virustotal = [virustotal]

    for result in virustotal:

        if not isinstance(result, dict):
            continue

        try:
            malicious_count += int(
                result.get("malicious", 0) or 0
            )
        except (ValueError, TypeError):
            continue

    if malicious_count > 0:
        risk_score = max(risk_score, 100)

        reasons.append(
            "VirusTotal zararlı URL tespit etti."
        )

    # 9. Nihai risk puanı
    risk_score = min(max(risk_score, 0), 100)

    # 10. Karar mekanizması
    if malicious_count > 0 or risk_score >= 70:

        decision = "QUARANTINE"
        label = "Yüksek Risk / Karantinaya Al"

    elif risk_score >= 30:

        decision = "TAG"
        label = "Şüpheli / İnceleme Gerekli"

    else:

        decision = "DELIVER"
        label = "Düşük Risk / Teslim Et"

    if not reasons:
        reasons.append(
            "Mevcut kontrollerde belirgin risk bulunmadı."
        )

    return {
        "decision": decision,
        "label": label,
        "risk_score": risk_score,
        "reasons": reasons
    }
