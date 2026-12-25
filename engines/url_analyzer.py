
import ipaddress
from urllib.parse import urlparse

import tldextract


def analyze_url(url, sender_email=None):
    parsed = urlparse(url)

    hostname = (parsed.hostname or "").lower()

    if not hostname:
        return {
            "url": url,
            "domain": "",
            "risk_score": 0,
            "status": "Geçersiz URL",
            "findings": ["Geçerli bir alan adı bulunamadı."]
        }

    extracted = tldextract.extract(hostname)
    registered_domain = extracted.top_domain_under_public_suffix

    sender_domain = ""

    if sender_email and "@" in sender_email:
        sender_domain = sender_email.rsplit("@", 1)[1].lower()

    sender_registered = (
        tldextract.extract(sender_domain).top_domain_under_public_suffix
        if sender_domain else ""
    )

    score = 0
    findings = []

    # HTTP kontrolü
    if parsed.scheme.lower() == "http":
        score += 10
        findings.append("HTTP kullanılıyor")

    # Uzun URL kontrolü
    if len(url) > 200:
        score += 5
        findings.append("Uzun URL / takip parametreleri")

    # IP adresi kontrolü
    try:
        ipaddress.ip_address(hostname)
        score += 35
        findings.append("IP adresi üzerinden bağlantı")
    except ValueError:
        pass

    # Gönderen alan adı ilişkisi
    if (
        registered_domain
        and sender_registered
        and registered_domain != sender_registered
    ):
        domain_relation = "Harici alan adı"
        findings.append("Harici alan adı")
    elif registered_domain and sender_registered:
        domain_relation = "Aynı ana alan adı"
    else:
        domain_relation = "Karşılaştırılamadı"

    score = min(score, 100)

    if score >= 30:
        status = "Yüksek yapısal risk"
    elif score >= 15:
        status = "Orta yapısal risk"
    else:
        status = "Düşük yapısal risk"

    return {
        "url": url,
        "domain": hostname,
        "registered_domain": registered_domain,
        "protocol": parsed.scheme.lower(),
        "length": len(url),
        "domain_relation": domain_relation,
        "risk_score": score,
        "status": status,
        "findings": findings
    }


def analyze_urls(urls, sender_email=None):
    return [
        analyze_url(url, sender_email)
        for url in urls
    ]
