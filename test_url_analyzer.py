from engines.url_analyzer import analyze_url


def test_safe_https_url():
    result = analyze_url("https://example.com/login")
    assert result["risk_score"] < 15


def test_http_url():
    result = analyze_url("http://example.com/login")
    assert result["risk_score"] >= 10


def test_ip_address_url():
    result = analyze_url("http://192.168.1.1/test")
    assert result["risk_score"] >= 30


def test_long_url():
    url = "https://example.com/" + "a" * 250
    result = analyze_url(url)
    assert result["risk_score"] >= 5