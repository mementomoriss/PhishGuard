import os
import requests
from dotenv import load_dotenv

load_dotenv()

PMG_URL = os.getenv("PMG_URL", "").rstrip("/")
PMG_USER = os.getenv("PMG_USER", "")
PMG_VERIFY_SSL = os.getenv("PMG_VERIFY_SSL", "true").lower() == "true"


class PMGService:
    def __init__(self):
        self.session = requests.Session()
        self.session.verify = PMG_VERIFY_SSL
        # Cloudflare Access servis token'ı
        self.session.headers.update({
            "CF-Access-Client-Id": os.getenv("CF_ACCESS_CLIENT_ID", ""),
            "CF-Access-Client-Secret": os.getenv("CF_ACCESS_CLIENT_SECRET", ""),
        })
        self.ticket = None
        self.csrf_token = None

    def login(self, password):
        response = self.session.post(
            f"{PMG_URL}/api2/json/access/ticket",
            data={
                "username": PMG_USER,
                "password": password,
            },
            timeout=15,
        )
        response.raise_for_status()

        data = response.json()["data"]
        self.ticket = data["ticket"]
        self.csrf_token = data.get("CSRFPreventionToken")
        self.session.cookies.set("PMGAuthCookie", self.ticket)

        return True

    def get_version(self):
        response = self.session.get(
            f"{PMG_URL}/api2/json/version",
            timeout=15,
        )
        response.raise_for_status()
        return response.json()["data"]

    def get_spam_users(self):
        response = self.session.get(
            f"{PMG_URL}/api2/json/quarantine/spamusers",
            timeout=15,
        )
        response.raise_for_status()
        return response.json()["data"]

    def get_spam_quarantine(self, mail):
        response = self.session.get(
            f"{PMG_URL}/api2/json/quarantine/spam",
            params={"pmail": mail},
            timeout=15,
        )
        response.raise_for_status()
        return response.json()["data"]