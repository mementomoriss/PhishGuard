
from backend.database.connection import SessionLocal
from backend.models.email import (
    Email,
    AnalysisResult,
    EmailURL,
    EmailAttachment,
)


def save_analysis(result):
    db = SessionLocal()

    try:
        email_data = result.get("email", {})
        summary = result.get("summary", {})
        decision_data = result.get("decision", {})
        urls = result.get("urls", [])
        attachments = result.get("attachments", [])

        # Karar motorunun hesapladigi risk puanini kullan.
        # Karar motorunda puan yoksa URL risk puanlarina geri don.
        if isinstance(decision_data, dict):
            risk_score = decision_data.get(
                "risk_score",
                max(
                    (item.get("risk_score", 0) for item in urls),
                    default=0,
                ),
            )
            decision = decision_data.get("decision", "DELIVER")
        else:
            risk_score = max(
                (item.get("risk_score", 0) for item in urls),
                default=0,
            )
            decision = str(decision_data or "DELIVER")

        # E-posta kaydini olustur.
        email = Email(
            message_id=email_data.get("message_id"),
            sender=email_data.get("sender"),
            recipient=str(email_data.get("recipient", "")),
            subject=email_data.get("subject"),
        )

        db.add(email)
        db.flush()

        # Analiz sonucunu kaydet.
        analysis = AnalysisResult(
            email_id=email.id,
            risk_score=int(risk_score or 0),
            decision=decision,
            summary=summary,
        )

        db.add(analysis)

        # E-postadaki URL'leri kaydet.
        for item in urls:
            email_url = EmailURL(
                email_id=email.id,
                url=item.get("url", ""),
                risk_score=item.get("risk_score", 0),
                risk_level=item.get("status", "unknown"),
            )
            db.add(email_url)

        # E-posta eklerini kaydet.
        for item in attachments:
            attachment = EmailAttachment(
                email_id=email.id,
                filename=item.get("filename"),
                sha256=item.get("sha256"),
                scan_result=item.get("scan_result", "unknown"),
            )
            db.add(attachment)

        db.commit()

        return email.id

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()
