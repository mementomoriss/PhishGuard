import os

import requests

from backend.core.logger import logger


def forward_to_pmg(content: bytes) -> None:
    """Yüklenen .eml dosyasını yerel aktarıcıya yollar. Hata analizi bozmaz."""
    url = os.getenv("PMG_RELAY_URL", "").rstrip("/")
    if not url:
        return
    try:
        response = requests.post(
            f"{url}/send",
            data=content,
            headers={
                "Content-Type": "message/rfc822",
                "x-api-key": os.getenv("PHISHGUARD_INTERNAL_API_KEY", ""),
                "CF-Access-Client-Id": os.getenv("CF_ACCESS_CLIENT_ID", ""),
                "CF-Access-Client-Secret": os.getenv("CF_ACCESS_CLIENT_SECRET", ""),
            },
            timeout=20,
            allow_redirects=False,
        )
        if response.status_code == 200:
            logger.info("Dosya PMG'ye gönderildi")
        else:
            logger.error("PMG aktarıcısı HTTP %s döndürdü", response.status_code)
    except requests.RequestException:
        logger.exception("PMG aktarıcısına ulaşılamadı")
