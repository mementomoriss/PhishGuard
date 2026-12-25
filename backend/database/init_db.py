from backend.database.connection import engine, Base
from backend.models.email import (
    Email,
    AnalysisResult,
    EmailURL,
    EmailAttachment
)

def init_db():
    Base.metadata.create_all(bind=engine)
    print("PhishGuard veritabanı tabloları oluşturuldu.")

if __name__ == "__main__":
    init_db()