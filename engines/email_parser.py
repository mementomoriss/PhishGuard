import hashlib
import re

from email import policy
from email.parser import BytesParser

from bs4 import BeautifulSoup


def extract_urls(text, html_content=None):
    urls = set()

    pattern = r'https?://[^\s<>"\']+'

    if text:
        found_urls = re.findall(pattern, text)

        for url in found_urls:
            url = url.rstrip(".,;:!?)]}")
            urls.add(url)

    if html_content:
        soup = BeautifulSoup(html_content, "html.parser")

        for link in soup.find_all("a", href=True):
            url = link.get("href", "").strip()

            if url.startswith(("http://", "https://")):
                urls.add(url)

    return sorted(urls)


def parse_eml(raw_email):
    msg = BytesParser(policy=policy.default).parsebytes(raw_email)
    spam_header = str(msg.get("X-SPAM-LEVEL", ""))
    spam_match = re.search(r"Spam detection results:\s*(-?\d+(?:\.\d+)?)", spam_header)

    pmg_spam_score = float(spam_match.group(1)) if spam_match else None
    email_data = {
        "sender": str(msg.get("From", "")),
        "recipient": str(msg.get("To", "")),
        "reply_to": str(msg.get("Reply-To", "")),
        "return_path": str(msg.get("Return-Path", "")),
        "subject": str(msg.get("Subject", "")),
        "date": str(msg.get("Date", "")),
        "message_id": str(msg.get("Message-ID", "")),

        "authentication_results": str(
            msg.get("Authentication-Results", "")
        ),

        "pmg_spam_level": str(
            msg.get("X-SPAM-LEVEL", "")
        ),
        "pmg_spam_score": pmg_spam_score,
        "received_headers": [
            str(value) for value in msg.get_all("Received", [])
        ],

        "text_body": "",
        "html_body": "",
        "urls": [],
        "attachments": []
    }

    text_parts = []
    html_parts = []

    for part in msg.walk():
        if part.is_multipart():
            continue

        content_type = part.get_content_type()
        filename = part.get_filename()
        disposition = part.get_content_disposition()

        if disposition == "attachment" or filename:
            payload = part.get_payload(decode=True) or b""

            email_data["attachments"].append({
                "filename": filename or "unnamed_attachment",
                "content_type": content_type,
                "size": len(payload),
                "sha256": hashlib.sha256(payload).hexdigest()
            })
            continue

        if content_type in ("text/plain", "text/html"):
            try:
                content = part.get_content()
            except Exception:
                payload = part.get_payload(decode=True)
                content = (
                    payload.decode("utf-8", errors="replace")
                    if payload else ""
                )

            if isinstance(content, str):
                if content_type == "text/plain":
                    text_parts.append(content)
                else:
                    html_parts.append(content)

    email_data["text_body"] = "\n".join(text_parts)
    email_data["html_body"] = "\n".join(html_parts)

    html_text = ""

    if email_data["html_body"]:
        soup = BeautifulSoup(
            email_data["html_body"],
            "html.parser"
        )
        html_text = soup.get_text(separator=" ")

    combined_text = (
        email_data["text_body"] + "\n" + html_text
    )

    email_data["urls"] = extract_urls(
        combined_text,
        email_data["html_body"]
    )

    return email_data