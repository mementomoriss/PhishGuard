"""Bu bilgisayarda çalışır: HTTP ile gelen .eml dosyasını PMG'ye SMTP ile verir."""
import hmac
import os
import smtplib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KEY = os.environ.get("PHISHGUARD_INTERNAL_API_KEY", "")
PMG_HOST = os.environ.get("PMG_SMTP_HOST", "192.168.56.10")
# Alıcı sabittir: dosyadaki adreslere hiçbir zaman posta gitmez.
RECIPIENT = "test@phishguard.local"
MAX_BYTES = 10 * 1024 * 1024


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, text):
        self.send_response(status)
        self.end_headers()
        self.wfile.write(text.encode())

    def do_POST(self):
        given = self.headers.get("x-api-key", "")
        if self.path != "/send" or not hmac.compare_digest(given.encode(), KEY.encode()):
            return self.reply(401, "yetkisiz")
        length = int(self.headers.get("Content-Length") or 0)
        if not 0 < length <= MAX_BYTES:
            return self.reply(413, "boyut uygun değil")
        content = self.rfile.read(length)
        content = content.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
        try:
            with smtplib.SMTP(PMG_HOST, 25, timeout=15) as smtp:
                # Boş gönderen: geri dönen (bounce) posta oluşmaz.
                smtp.sendmail("", [RECIPIENT], content)
        except (OSError, smtplib.SMTPException) as error:
            print("PMG'ye gönderilemedi:", error)
            return self.reply(502, "PMG kabul etmedi")
        print("PMG'ye gönderildi,", length, "bayt")
        self.reply(200, "gonderildi")


if __name__ == "__main__":
    if not KEY:
        raise SystemExit("Önce PHISHGUARD_INTERNAL_API_KEY değerini ayarlayın.")
    print("Aktarıcı çalışıyor: http://127.0.0.1:8025")
    ThreadingHTTPServer(("127.0.0.1", 8025), Handler).serve_forever()
