from engines.decision_engine import make_decision


def analyze(subject, body):
    return make_decision({
        "email": {
            "sender": "test@example.com",
            "subject": subject,
            "text_body": body
        },
        "urls": [],
        "pmg": {},
        "virustotal": {}
    })


def test_suspicious_email():
    result = analyze(
        "4000 TL Kazandınız!",
        "Ödülünüzü hemen alın."
    )
    assert result["risk_score"] >= 30
    assert result["decision"] in ["TAG", "QUARANTINE"]


def test_clean_email():
    result = analyze(
        "Toplantı hatırlatması",
        "Yarın saat 10.00'da görüşmek üzere."
    )
    assert result["decision"] == "DELIVER"
    assert result["risk_score"] < 30


def test_account_suspension_phishing():
    result = analyze(
        "Hesabınız askıya alındı",
        "Şifrenizi doğrulayın."
    )
    assert result["risk_score"] >= 30
    assert result["decision"] in ["TAG", "QUARANTINE"]


def test_money_without_reward():
    result = analyze(
        "Fatura bilgilendirmesi",
        "Ödemeniz 4000 TL olarak hesaplandı."
    )
    assert result["decision"] == "DELIVER"