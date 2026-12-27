import os

from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import FastAPI, UploadFile, File, HTTPException, Query, Header, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import func, desc, inspect, text

from engines.email_analyzer import analyze_email_file
from backend.services.email_service import save_analysis
from backend.services.pmg_service import PMGService
from backend.services.pmg_forward import forward_to_pmg
from backend.database.connection import SessionLocal
from backend.models.email import (
    Email,
    AnalysisResult,
    EmailURL,
    EmailAttachment
)
from backend.core.logger import logger
from fastapi.responses import JSONResponse
from email import policy
from email.parser import BytesParser

app = FastAPI(
    title="PhishGuard API",
    description="E-posta güvenlik ve tehdit analiz sistemi",
    version="1.1.0"
)
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.exception(
        "Beklenmeyen API hatası | Path: %s | Method: %s",
        request.url.path,
        request.method
    )

    return JSONResponse(
        status_code=500,
        content={
            "detail": "Sunucu tarafında beklenmeyen bir hata oluştu."
        }
    )
@app.on_event("startup")
async def startup_event():
    from backend.database.connection import engine, Base

    Base.metadata.create_all(bind=engine)

    # create_all mevcut tabloya sütun eklemez; eksikse burada eklenir.
    columns = {column["name"] for column in inspect(engine).get_columns("emails")}
    if "delivery_status" not in columns:
        with engine.begin() as connection:
            connection.execute(text(
                "ALTER TABLE emails ADD COLUMN delivery_status "
                "VARCHAR(30) NOT NULL DEFAULT 'PENDING'"
            ))
            connection.execute(text(
                "UPDATE emails SET delivery_status = 'QUARANTINED' WHERE id IN "
                "(SELECT email_id FROM analysis_results WHERE decision = 'QUARANTINE')"
            ))

    logger.info("PhishGuard API başlatıldı ve veritabanı tabloları kontrol edildi")

# React frontend bağlantısı
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "PhishGuard API çalışıyor"}


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": "PhishGuard"
    }


@app.get("/pmg/health")
def pmg_health():
    try:
        pmg = PMGService()
        pmg.login(os.getenv("PMG_PASSWORD", ""))
        pmg.get_version()
        return {"connected": True}
    except Exception as error:
        logger.exception("PMG bağlantı testi başarısız")
        response = getattr(error, "response", None)
        return {
            "connected": False,
            "error": type(error).__name__,
            "status": getattr(response, "status_code", None),
        }


# Dashboard istatistikleri
@app.get("/dashboard/stats")
def dashboard_stats():

    db = SessionLocal()

    try:
        total_emails = db.query(
            func.count(Email.id)
        ).scalar() or 0

        delivered = db.query(
            func.count(AnalysisResult.id)
        ).filter(
            AnalysisResult.decision == "DELIVER"
        ).scalar() or 0

        tagged = db.query(
            func.count(AnalysisResult.id)
        ).filter(
            AnalysisResult.decision == "TAG"
        ).scalar() or 0

        quarantined = db.query(
            func.count(AnalysisResult.id)
        ).filter(
            AnalysisResult.decision == "QUARANTINE"
        ).scalar() or 0

        average_risk = db.query(
            func.avg(AnalysisResult.risk_score)
        ).scalar()

        return {
            "total_emails": total_emails,
            "delivered_emails": delivered,
            "tagged_emails": tagged,
            "quarantined_emails": quarantined,
            "threat_emails": tagged + quarantined,
            "average_risk_score": round(float(average_risk or 0), 2),
            "distribution": {
                "delivered": delivered,
                "tagged": tagged,
                "quarantined": quarantined
            }
        }

    finally:
        db.close()


# Son analiz edilen e-postalar
@app.get("/dashboard/recent")
def dashboard_recent(limit: int = Query(default=10, ge=1, le=100)):

    db = SessionLocal()

    try:
        records = (
            db.query(Email, AnalysisResult)
            .join(
                AnalysisResult,
                Email.id == AnalysisResult.email_id
            )
            .order_by(desc(AnalysisResult.created_at))
            .limit(limit)
            .all()
        )

        results = []

        for email, analysis in records:
            results.append({
                "id": email.id,
                "sender": email.sender,
                "recipient": email.recipient,
                "subject": email.subject,
                "risk_score": analysis.risk_score,
                "decision": analysis.decision,
                "created_at": analysis.created_at
            })

        return {
            "count": len(results),
            "emails": results
        }

    finally:
        db.close()
# Tehdit raporlama
@app.get("/reports/threats")
def threat_report():

    db = SessionLocal()

    try:
        total_threats = db.query(
            func.count(AnalysisResult.id)
        ).filter(
            AnalysisResult.decision.in_(["TAG", "QUARANTINE"])
        ).scalar() or 0

        tagged = db.query(
            func.count(AnalysisResult.id)
        ).filter(
            AnalysisResult.decision == "TAG"
        ).scalar() or 0

        quarantined = db.query(
            func.count(AnalysisResult.id)
        ).filter(
            AnalysisResult.decision == "QUARANTINE"
        ).scalar() or 0

        average_risk = db.query(
            func.avg(AnalysisResult.risk_score)
        ).filter(
            AnalysisResult.decision.in_(["TAG", "QUARANTINE"])
        ).scalar()

        top_threats = (
            db.query(Email, AnalysisResult)
            .join(
                AnalysisResult,
                Email.id == AnalysisResult.email_id
            )
            .filter(
                AnalysisResult.decision.in_(["TAG", "QUARANTINE"])
            )
            .order_by(desc(AnalysisResult.risk_score))
            .limit(10)
            .all()
        )

        return {
            "total_threats": total_threats,
            "tagged_emails": tagged,
            "quarantined_emails": quarantined,
            "average_threat_risk": round(float(average_risk or 0), 2),
            "top_threats": [
                {
                    "id": email.id,
                    "sender": email.sender,
                    "subject": email.subject,
                    "risk_score": analysis.risk_score,
                    "decision": analysis.decision,
                    "created_at": analysis.created_at
                }
                for email, analysis in top_threats
            ]
        }

    finally:
        db.close()
# E-posta detayları
@app.get("/emails/{email_id}")
def get_email_detail(email_id: int):

    db = SessionLocal()

    try:
        record = (
            db.query(Email, AnalysisResult)
            .join(
                AnalysisResult,
                Email.id == AnalysisResult.email_id
            )
            .filter(Email.id == email_id)
            .first()
        )

        if not record:
            raise HTTPException(
                status_code=404,
                detail="E-posta bulunamadı."
            )

        email, analysis = record

        urls = (
            db.query(EmailURL)
            .filter(EmailURL.email_id == email_id)
            .all()
        )

        attachments = (
            db.query(EmailAttachment)
            .filter(EmailAttachment.email_id == email_id)
            .all()
        )

        return {
            "id": email.id,
            "sender": email.sender,
            "recipient": email.recipient,
            "subject": email.subject,
            "message_id": email.message_id,
            "received_at": email.received_at,
            "risk_score": analysis.risk_score,
            "decision": analysis.decision,
            "summary": analysis.summary,
            "urls": [
                {
                    "url": item.url,
                    "risk_score": item.risk_score,
                    "risk_level": item.risk_level
                }
                for item in urls
            ],
            "attachments": [
                {
                    "filename": item.filename,
                    "sha256": item.sha256,
                    "scan_result": item.scan_result
                }
                for item in attachments
            ],
            "created_at": analysis.created_at
        }

    finally:
        db.close()
# Karantinaya alınan e-postalar
@app.get("/pmg/quarantine/list")
def list_pmg_quarantine(x_api_key: str = Header(None)):
    api_key = os.getenv("PHISHGUARD_INTERNAL_API_KEY")
    if not api_key or x_api_key != api_key:
        raise HTTPException(status_code=401, detail="Yetkisiz erişim")
    password = os.getenv("PMG_PASSWORD")

    if not password:
        raise HTTPException(status_code=503, detail="PMG_PASSWORD yapılandırılmamış")

    try:
        pmg = PMGService()
        pmg.login(password)

        users = pmg.get_spam_users()
        emails = []

        for user in users:
            for mail in pmg.get_spam_quarantine(user["mail"]):
                emails.append({
                    "id": mail.get("id"),
                    "source": "pmg",
                    "sender": mail.get("from"),
                    "recipient": user["mail"],
                    "subject": mail.get("subject"),
                    "risk_score": mail.get("spamlevel"),
                    "decision": "QUARANTINE",
                    "created_at": mail.get("time")
                })

        return {"count": len(emails), "emails": emails}

    except Exception:
        logger.exception("PMG karantina sorgusu başarısız")
        raise HTTPException(status_code=502, detail="PMG karantina bilgileri alınamadı")


# Veritabanındaki karantina kayıtları (web arayüzü bunu kullanır)
@app.get("/quarantine")
def get_quarantine(
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0)
):

    db = SessionLocal()

    try:
        query = (
            db.query(Email, AnalysisResult)
            .join(
                AnalysisResult,
                Email.id == AnalysisResult.email_id
            )
            .filter(
                AnalysisResult.decision == "QUARANTINE"
            )
        )

        total = query.count()

        records = (
            query
            .order_by(desc(AnalysisResult.created_at))
            .offset(offset)
            .limit(limit)
            .all()
        )

        results = []

        for email, analysis in records:
            results.append({
                "id": email.id,
                "sender": email.sender,
                "recipient": email.recipient,
                "subject": email.subject,
                "risk_score": analysis.risk_score,
                "decision": analysis.decision,
                "created_at": analysis.created_at
            })

        return {
            "count": len(results),
            "total": total,
            "emails": results
        }

    finally:
        db.close()

# Karantinadaki e-postayı teslim edilecek olarak işaretle
@app.post("/quarantine/{email_id}/release")
def release_quarantined_email(email_id: int):

    db = SessionLocal()

    try:
        analysis = db.query(AnalysisResult).filter(
            AnalysisResult.email_id == email_id
        ).first()

        if not analysis:
            raise HTTPException(
                status_code=404,
                detail="E-posta bulunamadı."
            )

        if analysis.decision != "QUARANTINE":
            raise HTTPException(
                status_code=400,
                detail="Bu e-posta karantinada değil."
            )

        analysis.decision = "DELIVER"
        db.commit()

        logger.info(
            "Karantina kaydı teslim edilecek olarak güncellendi | ID: %s",
            email_id
        )

        return {
            "message": "E-posta teslim edilecek olarak işaretlendi.",
            "email_id": email_id,
            "decision": "DELIVER"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        logger.exception(
            "Karantina kaydı güncellenirken hata oluştu | ID: %s",
            email_id
        )
        raise HTTPException(
            status_code=500,
            detail="Karantina kaydı güncellenemedi."
        )

    finally:
        db.close()

# Karantinadaki e-postayı sil
@app.delete("/quarantine/{email_id}")
def delete_quarantined_email(email_id: int):

    db = SessionLocal()

    try:
        email = db.query(Email).filter(
            Email.id == email_id
        ).first()

        if not email:
            raise HTTPException(
                status_code=404,
                detail="E-posta bulunamadı."
            )

        analysis = db.query(AnalysisResult).filter(
            AnalysisResult.email_id == email_id
        ).first()

        if not analysis or analysis.decision != "QUARANTINE":
            raise HTTPException(
                status_code=400,
                detail="Bu e-posta karantinada değil."
            )

        db.query(EmailURL).filter(
            EmailURL.email_id == email_id
        ).delete(synchronize_session=False)

        db.query(EmailAttachment).filter(
            EmailAttachment.email_id == email_id
        ).delete(synchronize_session=False)

        db.delete(analysis)
        db.delete(email)
        db.commit()

        logger.info(
            "Karantina e-postası silindi | ID: %s",
            email_id
        )

        return {
            "message": "Karantina e-postası silindi.",
            "email_id": email_id
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        logger.exception(
            "Karantina e-postası silinirken hata oluştu | ID: %s",
            email_id
        )
        raise HTTPException(
            status_code=500,
            detail="E-posta silinemedi."
        )

    finally:
        db.close()

# E-posta analiz endpoint'i
@app.post("/analyze")
async def analyze_email(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    check_virustotal: bool = Query(default=False)
):
    if not file.filename or not file.filename.lower().endswith(".eml"):
        raise HTTPException(
            status_code=400,
            detail="Lütfen .eml uzantılı bir e-posta dosyası yükleyin."
        )

    temp_path = None

    try:
        content = await file.read()

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Dosya boş."
            )

        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Dosya boyutu 10 MB sınırını aşıyor."
            )
        try:
            parsed_email = BytesParser(
                policy=policy.default
            ).parsebytes(content)

            if not parsed_email.get("From") and not parsed_email.get("Subject"):
                raise HTTPException(
                    status_code=400,
                    detail="Geçersiz e-posta dosyası."
                )

        except HTTPException:
            raise

        except Exception:
            raise HTTPException(
                status_code=400,
                detail="E-posta dosyası okunamadı."
            )
        logger.info(
            "E-posta analizi başlatıldı | Boyut: %s bytes | VirusTotal: %s",
            len(content),
            check_virustotal
        )

        with NamedTemporaryFile(
            delete=False,
            suffix=".eml"
        ) as temp_file:
            temp_file.write(content)
            temp_path = Path(temp_file.name)

        result = analyze_email_file(
            temp_path,
            check_virustotal=check_virustotal
        )

        email_id = save_analysis(result)
        result["database_id"] = email_id
        # Yanıtı bekletmeden dosyayı PMG'ye de gönder.
        background_tasks.add_task(forward_to_pmg, content)

        decision_data = result.get("decision", {})
        decision = decision_data.get("decision", "UNKNOWN")
        risk_score = decision_data.get("risk_score", 0)

        logger.info(
            "E-posta analizi tamamlandı | ID: %s | Karar: %s | Risk: %s",
            email_id,
            decision,
            risk_score
        )

        return result

    except HTTPException:
        raise

    except Exception:
        logger.exception("E-posta analizi sırasında beklenmeyen hata oluştu.")

        raise HTTPException(
            status_code=500,
            detail="E-posta analizi sırasında sunucu hatası oluştu."
        )

    finally:
        if temp_path and temp_path.exists():
            temp_path.unlink()

@app.get("/pmg/quarantine")
def get_pmg_quarantine(x_api_key: str = Header(None)):
    api_key = os.getenv("PHISHGUARD_INTERNAL_API_KEY")

    if not api_key or x_api_key != api_key:
        raise HTTPException(status_code=401, detail="Yetkisiz erişim")

    password = os.getenv("PMG_PASSWORD")
    if not password:
        raise HTTPException(status_code=503, detail="PMG_PASSWORD yapılandırılmamış")

    pmg = PMGService()

    try:
        pmg.login(password)
        users = pmg.get_spam_users()
        emails = []

        for user in users:
            emails.extend(pmg.get_spam_quarantine(user["mail"]))

        return {"count": len(emails), "emails": emails}

    except Exception:
        logger.exception("PMG karantina sorgusu başarısız")
        raise HTTPException(status_code=502, detail="PMG karantina bilgileri alınamadı")