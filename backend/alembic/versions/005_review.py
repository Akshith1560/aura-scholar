"""Persist timers, question snapshots and FSRS learning steps."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "005"
down_revision = "004"


def upgrade():
    op.add_column("quiz_attempts", sa.Column("progress", JSONB()))
    op.add_column("fsrs_cards", sa.Column("question_id", sa.Uuid(), sa.ForeignKey("pyq_questions.id")))
    op.add_column("fsrs_cards", sa.Column("last_review", sa.DateTime(timezone=True)))
    for table in ("fsrs_cards", "user_chapter_mastery"):
        op.add_column(table, sa.Column("step", sa.Integer()))


def downgrade():
    for table in ("fsrs_cards", "user_chapter_mastery"):
        op.drop_column(table, "step")
    op.drop_column("fsrs_cards", "last_review")
    op.drop_column("fsrs_cards", "question_id")
    op.drop_column("quiz_attempts", "progress")
