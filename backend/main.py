

from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import FastAPI, UploadFile, File, HTTPException, Query

from engines.email_analyzer import analyze_email_file
from backend.services.email_service import save_analysis

app = FastAPI(
    title="PhishGuard API",
    description="E-posta güvenlik ve tehdit analiz sistemi",
    version="1.0.0"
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


@app.post("/analyze")
async def analyze_email(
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
            raise HTTPException(status_code=400, detail="Dosya boş.")

        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Dosya boyutu 10 MB sınırını aşıyor."
            )

        with NamedTemporaryFile(delete=False, suffix=".eml") as temp_file:
            temp_file.write(content)
            temp_path = Path(temp_file.name)

        result = analyze_email_file(
            temp_path,
            check_virustotal=check_virustotal
        )

        email_id = save_analysis(result)
        result["database_id"] = email_id

        return result

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"E-posta analizi başarısız: {str(error)}"
        )

    finally:
        if temp_path and temp_path.exists():
            temp_path.unlink()
