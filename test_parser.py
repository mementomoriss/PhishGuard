from engines.email_parser import parse_eml

sample_email = b"""From: test@example.com
To: user@example.com
Subject: PhishGuard Test

Merhaba, bu bir test e-postasidir.
https://example.com/login
"""

result = parse_eml(sample_email)

print("GONDEREN:", result["sender"])
print("ALICI:", result["recipient"])
print("KONU:", result["subject"])
print("URL'LER:", result["urls"])
print("EK SAYISI:", len(result["attachments"]))

assert result["sender"] == "test@example.com"
assert result["recipient"] == "user@example.com"
assert len(result["urls"]) == 1

print("\nTEST BASARILI!")