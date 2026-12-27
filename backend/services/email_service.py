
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

        # İlk teslimat durumu
        delivery_status = (
            "QUARANTINED"
            if decision == "QUARANTINE"
            else "PENDING"
        )

        email = Email(
            message_id=email_data.get("message_id"),
            sender=email_data.get("sender"),
            recipient=str(email_data.get("recipient", "")),
            subject=email_data.get("subject"),
            delivery_status=delivery_status,
        )

        db.add(email)
        db.flush()

        analysis = AnalysisResult(
            email_id=email.id,
            risk_score=int(risk_score or 0),
            decision=decision,
            summary=summary,
        )

        db.add(analysis)

        for item in urls:
            email_url = EmailURL(
                email_id=email.id,
                url=item.get("url", ""),
                risk_score=item.get("risk_score", 0),
                risk_level=item.get("status", "unknown"),
            )
            db.add(email_url)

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


def update_delivery_status(email_id, status):
    allowed_statuses = {
        "PENDING",
        "DELIVERED",
        "QUARANTINED",
        "FAILED",
    }

    if status not in allowed_statuses:
        raise ValueError("Geçersiz teslimat durumu")

    db = SessionLocal()

    try:
        email = db.query(Email).filter(
            Email.id == email_id
        ).first()

        if email is None:
            raise ValueError("E-posta kaydı bulunamadı")

        email.delivery_status = status
        db.commit()

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()
