from email.utils import parseaddr
import re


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
]


def make_decision(analysis_result):

    email = analysis_result.get("email", {})
    urls = analysis_result.get("urls", [])
    pmg = analysis_result.get("pmg", {})
    virustotal = analysis_result.get("virustotal", [])

    reasons = []
    risk_score = 0
    email = analysis_result.get("email", {})
    urls = analysis_result.get("urls", [])
    pmg = analysis_result.get("pmg", {})
    virustotal = analysis_result.get("virustotal", [])

    subject = email.get("subject", "") or ""
    sender = email.get("sender", "") or ""
    # 0. Gönderen adresi analizi
    sender_email = parseaddr(sender)[1].lower()

    if not sender_email or "@" not in sender_email:
        risk_score += 15
        reasons.append("Gönderen e-posta adresi doğrulanamadı.")
    else:
        sender_domain = sender_email.split("@")[-1]

        suspicious_patterns = [
            r"\d{4,}",
            r"[a-z]{5,}\d{3,}",
            r"^[a-z0-9]{20,}$"
        ]

        if any(
            re.search(pattern, sender_domain.split(".")[0])
            for pattern in suspicious_patterns
        ):
            risk_score += 15
            reasons.append(
                "Gönderen alan adında şüpheli karakter örüntüsü var."
            ) 
    # 1. E-posta içeriği
    subject = email.get("subject", "") or ""
    sender = email.get("sender", "") or ""
    body = (
        (email.get("text_body", "") or "")
        + " "
        + (email.get("html_body", "") or "")
    )

    content = (subject + " " + body).lower()

    detected_keywords = [
        keyword
        for keyword in SUSPICIOUS_KEYWORDS
        if keyword in content
    ]

    if detected_keywords:
        risk_score += min(50, len(detected_keywords) * 30)
        reasons.append(
            "Şüpheli e-posta ifadeleri: "
            + ", ".join(detected_keywords)
        )
    # Gönderen ve URL alan adı karşılaştırması
    if sender_email and "@" in sender_email:
        sender_domain = sender_email.split("@")[-1]

        for url_item in urls:
            url_domain = url_item.get("registered_domain", "")

            if not url_domain:
                url_domain = url_item.get("domain", "")

            if url_domain and sender_domain not in url_domain:
                risk_score += 5
                reasons.append(
                    f"Gönderen ve bağlantı alan adı farklı: "
                    f"{sender_domain} / {url_domain}"
                )
                break
    # 2. URL analizi
    max_url_risk = max(
        (url.get("risk_score", 0) for url in urls),
        default=0
    )

    if max_url_risk >= 70:
        risk_score += 70
        reasons.append("Yüksek riskli URL tespit edildi.")

    elif max_url_risk >= 30:
        risk_score += 30
        reasons.append("Orta seviyede URL riski tespit edildi.")

    elif max_url_risk >= 15:
        risk_score += 15
        reasons.append("Şüpheli URL özellikleri tespit edildi.")

    # 3. PMG SpamAssassin puanı
    pmg_score = pmg.get("spam_score")

    if pmg_score is not None:
        if pmg_score >= 10:
            risk_score += 50
            reasons.append("PMG spam puanı çok yüksek.")

        elif pmg_score >= 5:
            risk_score += 25
            reasons.append("PMG spam puanı yüksek.")

    # 4. VirusTotal sonucu
    malicious_count = 0

    if isinstance(virustotal, dict):
        virustotal = [virustotal]

    for result in virustotal:
        if isinstance(result, dict):
            malicious_count += result.get("malicious", 0) or 0

    if malicious_count > 0:
        risk_score = max(risk_score, 100)
        reasons.append(
            "VirusTotal zararlı URL tespit etti."
        )

    # 5. Karar
    risk_score = min(risk_score, 100)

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
