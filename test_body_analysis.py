from engines.email_analyzer import analyze_email_file


def analyze(tmp_path, body, content_type="text/plain"):
    path = tmp_path / "test.eml"
    path.write_text(
        "From: a@example.com\nSubject: Bilgilendirme\n"
        f"Content-Type: {content_type}; charset=utf-8\n\n{body}\n",
        encoding="utf-8",
    )
    return analyze_email_file(path, check_virustotal=False)


def test_plain_body_is_scored(tmp_path):
    result = analyze(tmp_path, "Hesabınız askıya alındı. Şifrenizi doğrulayın.")
    assert result["decision"]["decision"] == "TAG"
    assert "text_body" not in result["email"]


def test_html_body_is_scored(tmp_path):
    result = analyze(tmp_path, "<p>Ödül <b>kazandınız</b></p>", "text/html")
    assert result["decision"]["decision"] != "DELIVER"


def test_module_is_not_a_prize(tmp_path):
    result = analyze(tmp_path, "Yeni ders modülü yayında.")
    assert result["decision"]["risk_score"] == 0


def test_cargo_payment_is_flagged(tmp_path):
    result = analyze(tmp_path, "Kargonuz beklemede, ödeme yapın.")
    assert result["decision"]["decision"] == "TAG"
