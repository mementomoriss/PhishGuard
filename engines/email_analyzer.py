import os
from engines.decision_engine import make_decision
from pathlib import Path

from bs4 import BeautifulSoup
from dotenv import load_dotenv

from engines.email_parser import parse_eml
from engines.url_analyzer import analyze_urls
from engines.virustotal import virustotal_url_scan


# Proje ana dizinindeki .env dosyasını yükle
PROJECT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_DIR / ".env")


def analyze_email_file(eml_path, check_virustotal=True):
    """
    EML dosyasını analiz eder.
    PMG spam sonucunu, URL analizini ve
    isteğe bağlı VirusTotal sonuçlarını birleştirir.
    """

    eml_path = Path(eml_path)

    if not eml_path.is_file():
        raise FileNotFoundError(f"E-posta dosyası bulunamadı: {eml_path}")

    raw_email = eml_path.read_bytes()

    # 1. E-posta ayrıştırma
    email_data = parse_eml(raw_email)

    # 2. URL risk analizi
    url_results = analyze_urls(
        email_data["urls"],
        sender_email=email_data["sender"]
    )

    # 3. VirusTotal kontrolü
    virustotal_results = []

    if check_virustotal:
        for url in email_data["urls"]:
            result = virustotal_url_scan(url)
            virustotal_results.append(result)

    # 4. Sonuçları birleştir
    analysis_result = {
        "email": {
            "sender": email_data["sender"],
            "recipient": email_data["recipient"],
            "subject": email_data["subject"],
            "date": email_data["date"],
            "message_id": email_data["message_id"]
        },

        "pmg": {
            "spam_level": email_data["pmg_spam_level"],
            "spam_score": email_data["pmg_spam_score"]
        },

        "urls": url_results,

        "virustotal": virustotal_results,

        "attachments": email_data["attachments"],

        "summary": {
            "url_count": len(email_data["urls"]),
            "attachment_count": len(email_data["attachments"]),
            "pmg_spam_score": email_data["pmg_spam_score"]
        }
    }
    # Gövde yalnızca puanlamaya verilir; API yanıtına eklenmez.
    # HTML'den sadece görünen metin alınır.
    html_text = BeautifulSoup(
        email_data["html_body"], "html.parser"
    ).get_text(separator=" ")

    analysis_result["decision"] = make_decision({
        **analysis_result,
        "email": {
            **analysis_result["email"],
            "text_body": email_data["text_body"],
            "html_body": html_text,
        },
    })
    return analysis_result