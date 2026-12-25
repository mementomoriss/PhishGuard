from engines.virustotal import virustotal_url_scan


def test_virustotal_example():
    result = virustotal_url_scan("https://example.com/")

    assert isinstance(result, dict)
    assert result.get("status") not in [None, "error"]
    assert "harmless" in result
    assert "malicious" in result