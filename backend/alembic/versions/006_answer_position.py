"""Record the deterministic in-quiz position of each answered question.

The attempt_answers table stores one row per answered question. The new
``position`` column records the item's index within the quiz so that mastery
EWMA is computed over a deterministic, answer-ordered history regardless of
row insertion id.
"""
from alembic import op
import sqlalchemy as sa

revision = "006"
down_revision = "005"


def upgrade():
    op.add_column(
        "attempt_answers", sa.Column("position", sa.Integer(), nullable=True)
    )


def downgrade():
    op.drop_column("attempt_answers", "position")
