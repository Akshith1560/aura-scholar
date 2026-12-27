import uuid
from datetime import date, datetime

import sqlalchemy as sa
from pgvector.sqlalchemy import Vector
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, TSVECTOR
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4,
        server_default=sa.text("gen_random_uuid()"),
    )


class User(Base):
    __tablename__ = "users"
    email: Mapped[str] = mapped_column()
    name: Mapped[str] = mapped_column()
    password_hash: Mapped[str | None] = mapped_column()
    role: Mapped[str] = mapped_column()
    timezone: Mapped[str] = mapped_column()
    daily_hours_weekday: Mapped[float] = mapped_column()
    daily_hours_weekend: Mapped[float] = mapped_column()
    target_exam_id: Mapped[uuid.UUID | None] = mapped_column(
        sa.ForeignKey(
            "exams.id", name="fk_user_target_exam", use_alter=True, ondelete="SET NULL"
        ),
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )
    __table_args__ = (sa.UniqueConstraint("email"),)


class Exam(Base):
    __tablename__ = "exams"
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        sa.ForeignKey("users.id"), index=True
    )
    name: Mapped[str] = mapped_column()
    code: Mapped[str] = mapped_column()
    branch: Mapped[str | None] = mapped_column()
    total_marks: Mapped[float] = mapped_column()
    total_questions: Mapped[int] = mapped_column()
    duration_minutes: Mapped[int] = mapped_column()
    marks_correct: Mapped[float] = mapped_column()
    marks_negative: Mapped[float] = mapped_column()
    exam_date: Mapped[date | None] = mapped_column()
    target_score: Mapped[float | None] = mapped_column()
    is_public: Mapped[bool] = mapped_column()
    syllabus_year: Mapped[int | None] = mapped_column()
    source_url: Mapped[str | None] = mapped_column()
    __table_args__ = (
        sa.CheckConstraint(
            "total_marks>0 AND total_questions>0 AND duration_minutes>0"
        ),
        sa.Index(
            "public_exam_code",
            "code",
            unique=True,
            postgresql_where=sa.text("user_id IS NULL"),
        ),
    )


class Subject(Base):
    __tablename__ = "subjects"
    exam_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("exams.id"), index=True)
    name: Mapped[str] = mapped_column()
    weightage_marks: Mapped[float] = mapped_column()
    weightage_pct: Mapped[float] = mapped_column()
    display_order: Mapped[int] = mapped_column()
    color_token: Mapped[str] = mapped_column()
    __table_args__ = (
        sa.UniqueConstraint("exam_id", "name"),
        sa.CheckConstraint("weightage_pct BETWEEN 0 AND 100"),
    )


class Chapter(Base):
    __tablename__ = "chapters"
    subject_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("subjects.id"), index=True
    )
    name: Mapped[str] = mapped_column()
    display_order: Mapped[int] = mapped_column()
    weightage_marks: Mapped[float] = mapped_column()
    weight_basis: Mapped[str] = mapped_column()
    pyq_frequency_5yr: Mapped[int | None] = mapped_column()
    trend_score: Mapped[float | None] = mapped_column()
    estimated_hours: Mapped[float | None] = mapped_column()
    prerequisite_ids: Mapped[list[uuid.UUID]] = mapped_column(ARRAY(sa.Uuid))
    difficulty_avg: Mapped[float | None] = mapped_column()
    is_high_yield: Mapped[bool | None] = mapped_column()
    __table_args__ = (
        sa.UniqueConstraint("subject_id", "name"),
        sa.CheckConstraint("weightage_marks>=0"),
    )


class Subtopic(Base):
    __tablename__ = "subtopics"
    chapter_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("chapters.id"), index=True
    )
    name: Mapped[str] = mapped_column()
    key_formulas: Mapped[list] = mapped_column(JSONB)
    pyq_count: Mapped[int | None] = mapped_column()
    __table_args__ = (sa.UniqueConstraint("chapter_id", "name"),)


class DocumentSource(Base):
    candidates: Mapped[list | None] = mapped_column(JSONB)
    __tablename__ = "document_sources"
    user_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("users.id"), index=True)
    exam_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("exams.id"), index=True)
    filename: Mapped[str] = mapped_column()
    doc_type: Mapped[str] = mapped_column()
    storage_key: Mapped[str] = mapped_column()
    status: Mapped[str] = mapped_column()
    progress_pct: Mapped[int] = mapped_column()
    error_message: Mapped[str | None] = mapped_column()
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )
    __table_args__ = (sa.CheckConstraint("progress_pct BETWEEN 0 AND 100"),)


class IngestionJob(Base):
    __tablename__ = "ingestion_jobs"
    source_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("document_sources.id"), index=True
    )
    status: Mapped[str] = mapped_column()
    attempts: Mapped[int] = mapped_column()
    available_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )
    locked_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True))
    error_message: Mapped[str | None] = mapped_column()
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )
    __table_args__ = (sa.Index("pending_jobs", "status", "available_at"),)


class DocumentChunk(Base):
    __tablename__ = "document_chunks"
    source_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("document_sources.id"), index=True
    )
    chapter_id: Mapped[uuid.UUID | None] = mapped_column(
        sa.ForeignKey("chapters.id"), index=True
    )
    page_number: Mapped[int] = mapped_column()
    content: Mapped[str] = mapped_column()
    __table_args__ = (
        sa.Index("chunk_search", "search_tsv", postgresql_using="gin"),
        sa.Index(
            "chunk_semantic",
            "embedding",
            postgresql_using="hnsw",
            postgresql_ops={"embedding": "vector_cosine_ops"},
        ),
    )
    search_tsv: Mapped[str] = mapped_column(
        TSVECTOR,
        sa.Computed("to_tsvector('english'::regconfig, content)", persisted=True),
    )
    embedding: Mapped[list[float] | None] = mapped_column(Vector(768))


class Question(Base):
    source_number: Mapped[int | None] = mapped_column()
    __tablename__ = "pyq_questions"
    exam_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("exams.id"), index=True)
    chapter_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("chapters.id"), index=True
    )
    subtopic_id: Mapped[uuid.UUID | None] = mapped_column(
        sa.ForeignKey("subtopics.id"), index=True
    )
    year: Mapped[int | None] = mapped_column()
    question_text: Mapped[str] = mapped_column()
    options: Mapped[list] = mapped_column(JSONB)
    correct_option: Mapped[int] = mapped_column()
    solution_markdown: Mapped[str] = mapped_column()
    difficulty: Mapped[int] = mapped_column()
    bloom_level: Mapped[str] = mapped_column()
    source_doc_id: Mapped[uuid.UUID | None] = mapped_column(
        sa.ForeignKey("document_sources.id"), index=True
    )
    source_url: Mapped[str | None] = mapped_column()
    kind: Mapped[str] = mapped_column()
    formula_or_concept: Mapped[str] = mapped_column()
    __table_args__ = (
        sa.CheckConstraint("difficulty BETWEEN 1 AND 5"),
        sa.CheckConstraint(
            "jsonb_typeof(options)='array' AND correct_option>=0 AND correct_option<jsonb_array_length(options)"
        ),
        sa.CheckConstraint(
            "(kind='practice' AND year IS NULL) OR (kind='pyq' AND year IS NOT NULL AND (source_doc_id IS NOT NULL OR source_url IS NOT NULL))"
        ),
    )


class ChapterMastery(Base):
    step: Mapped[int | None] = mapped_column()
    __tablename__ = "user_chapter_mastery"
    user_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("users.id"), index=True)
    chapter_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("chapters.id"), index=True
    )
    accuracy_ewma: Mapped[float] = mapped_column()
    avg_time_sec: Mapped[float] = mapped_column()
    questions_attempted: Mapped[int] = mapped_column()
    questions_correct: Mapped[int] = mapped_column()
    mastery_score: Mapped[float] = mapped_column()
    fsrs_stability: Mapped[float] = mapped_column()
    fsrs_difficulty: Mapped[float] = mapped_column()
    last_reviewed_at: Mapped[datetime | None] = mapped_column(
        sa.DateTime(timezone=True)
    )
    next_review_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True))
    elapsed_days: Mapped[int] = mapped_column()
    scheduled_days: Mapped[int] = mapped_column()
    reps: Mapped[int] = mapped_column()
    lapses: Mapped[int] = mapped_column()
    state: Mapped[str] = mapped_column()
    __table_args__ = (
        sa.UniqueConstraint("user_id", "chapter_id"),
        sa.CheckConstraint(
            "mastery_score BETWEEN 0 AND 1 AND accuracy_ewma BETWEEN 0 AND 1"
        ),
    )


class Card(Base):
    step: Mapped[int | None] = mapped_column()
    last_review: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True))
    question_id: Mapped[uuid.UUID | None] = mapped_column(sa.ForeignKey('pyq_questions.id'))
    __tablename__ = "fsrs_cards"
    user_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("users.id"), index=True)
    chapter_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("chapters.id"), index=True
    )
    front_md: Mapped[str] = mapped_column()
    back_md: Mapped[str] = mapped_column()
    card_type: Mapped[str] = mapped_column()
    stability: Mapped[float] = mapped_column()
    difficulty: Mapped[float] = mapped_column()
    due_at: Mapped[datetime] = mapped_column(sa.DateTime(timezone=True))
    elapsed_days: Mapped[int] = mapped_column()
    scheduled_days: Mapped[int] = mapped_column()
    reps: Mapped[int] = mapped_column()
    lapses: Mapped[int] = mapped_column()
    state: Mapped[str] = mapped_column()


class StudyPlan(Base):
    __tablename__ = "study_plans"
    user_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("users.id"), index=True)
    exam_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("exams.id"), index=True)
    plan_date: Mapped[date] = mapped_column()
    energy_level: Mapped[str] = mapped_column()
    blocks: Mapped[list] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )
    __table_args__ = (sa.UniqueConstraint("user_id", "exam_id", "plan_date"),)


class QuizAttempt(Base):
    progress: Mapped[dict | None] = mapped_column(JSONB)
    __tablename__ = "quiz_attempts"
    user_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("users.id"), index=True)
    exam_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("exams.id"), index=True)
    mode: Mapped[str] = mapped_column()
    total_questions: Mapped[int] = mapped_column()
    score: Mapped[float | None] = mapped_column()
    max_score: Mapped[float] = mapped_column()
    duration_sec: Mapped[int] = mapped_column()
    started_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )
    completed_at: Mapped[datetime | None] = mapped_column(sa.DateTime(timezone=True))


class AttemptAnswer(Base):
    __tablename__ = "attempt_answers"
    attempt_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("quiz_attempts.id"), index=True
    )
    question_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("pyq_questions.id"), index=True
    )
    position: Mapped[int | None] = mapped_column()
    selected_option: Mapped[int | None] = mapped_column()
    is_correct: Mapped[bool] = mapped_column()
    time_spent_sec: Mapped[int] = mapped_column()
    mistake_type: Mapped[str | None] = mapped_column()
    confidence_level: Mapped[int | None] = mapped_column()
    __table_args__ = (sa.UniqueConstraint("attempt_id", "question_id"),)


class MistakeLog(Base):
    __tablename__ = "mistake_logs"
    user_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("users.id"), index=True)
    question_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("pyq_questions.id"), index=True
    )
    chapter_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("chapters.id"), index=True
    )
    mistake_type: Mapped[str] = mapped_column()
    ai_diagnosis: Mapped[str | None] = mapped_column()
    resolved: Mapped[bool] = mapped_column()
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )


class ChatThread(Base):
    __tablename__ = "chat_threads"
    user_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("users.id"), index=True)
    exam_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("exams.id"), index=True)
    chapter_id: Mapped[uuid.UUID | None] = mapped_column(
        sa.ForeignKey("chapters.id"), index=True
    )
    mode: Mapped[str] = mapped_column()
    title: Mapped[str] = mapped_column()
    updated_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    thread_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("chat_threads.id"), index=True
    )
    role: Mapped[str] = mapped_column()
    content: Mapped[str] = mapped_column()
    citations: Mapped[list] = mapped_column(JSONB)
    tool_calls: Mapped[list] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )


class StudySession(Base):
    __tablename__ = "study_sessions"
    user_id: Mapped[uuid.UUID] = mapped_column(sa.ForeignKey("users.id"), index=True)
    chapter_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("chapters.id"), index=True
    )
    duration_minutes: Mapped[int] = mapped_column()
    session_type: Mapped[str] = mapped_column()
    completed_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True), server_default=sa.func.now()
    )


class LoginSession(Base):
    __tablename__ = "login_sessions"
    user_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("users.id", ondelete="CASCADE")
    )
    digest: Mapped[str] = mapped_column(unique=True)
    expires: Mapped[datetime] = mapped_column(sa.DateTime(timezone=True))
    purpose: Mapped[str]
