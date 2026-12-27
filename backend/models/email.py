
from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Text, DateTime,
    ForeignKey, JSON
)
from sqlalchemy.orm import relationship

from backend.database.connection import Base


class Email(Base):
    __tablename__ = "emails"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(String(500), nullable=True, index=True)
    sender = Column(String(500), nullable=True)
    recipient = Column(Text, nullable=True)
    subject = Column(Text, nullable=True)
    received_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
    delivery_status = Column(
        String(30),
        nullable=False,
        default="PENDING"
)
    analysis = relationship(
        "AnalysisResult",
        back_populates="email",
        uselist=False,
        cascade="all, delete-orphan"
    )


class AnalysisResult(Base):
    __tablename__ = "analysis_results"

    id = Column(Integer, primary_key=True, index=True)
    email_id = Column(
        Integer,
        ForeignKey("emails.id", ondelete="CASCADE"),
        nullable=False,
        unique=True
    )
    risk_score = Column(Integer, default=0)
    decision = Column(String(30), nullable=False)
    summary = Column(JSON, nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    email = relationship("Email", back_populates="analysis")


class EmailURL(Base):
    __tablename__ = "email_urls"

    id = Column(Integer, primary_key=True, index=True)
    email_id = Column(
        Integer,
        ForeignKey("emails.id", ondelete="CASCADE"),
        nullable=False
    )
    url = Column(Text, nullable=False)
    risk_score = Column(Integer, default=0)
    risk_level = Column(String(30), nullable=True)


class EmailAttachment(Base):
    __tablename__ = "email_attachments"

    id = Column(Integer, primary_key=True, index=True)
    email_id = Column(
        Integer,
        ForeignKey("emails.id", ondelete="CASCADE"),
        nullable=False
    )
    filename = Column(String(500), nullable=True)
    sha256 = Column(String(64), nullable=True)
    scan_result = Column(String(100), nullable=True)
