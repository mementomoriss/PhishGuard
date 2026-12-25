import os
import base64
import requests
from pathlib import Path
from dotenv import load_dotenv

# Proje ana dizinindeki .env dosyasını yükle
PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / ".env")


def virustotal_url_scan(url):
    api_key = os.getenv("VT_API_KEY")

    if not api_key:
        return {
            "url": url,
            "status": "error",
            "message": "VirusTotal API anahtarı bulunamadı."
        }

    url_id = base64.urlsafe_b64encode(
        url.encode("utf-8")
    ).decode("utf-8").strip("=")

    endpoint = (
        f"https://www.virustotal.com/api/v3/urls/{url_id}"
    )

    headers = {
        "x-apikey": api_key,
        "accept": "application/json"
    }

    try:
        response = requests.get(
            endpoint,
            headers=headers,
            timeout=20
        )

        if response.status_code == 200:
            data = response.json()
            attributes = data["data"]["attributes"]
            stats = attributes.get("last_analysis_stats", {})

            return {
                "url": url,
                "status": "success",
                "harmless": stats.get("harmless", 0),
                "malicious": stats.get("malicious", 0),
                "suspicious": stats.get("suspicious", 0),
                "undetected": stats.get("undetected", 0)
            }

        if response.status_code == 404:
            return {
                "url": url,
                "status": "not_found",
                "message": "Bu URL için kayıtlı rapor bulunamadı."
            }

        if response.status_code == 401:
            message = "API anahtarı geçersiz veya yetkisiz."
        elif response.status_code == 429:
            message = "API istek kotası aşıldı."
        else:
            message = f"VirusTotal API hatası: {response.status_code}"

        return {
            "url": url,
            "status": "error",
            "message": message
        }

    except requests.RequestException as error:
        return {
            "url": url,
            "status": "error",
            "message": str(error)
        }