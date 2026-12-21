"""Keep machine-extracted paper candidates private until review."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "004"
down_revision = "003"


def upgrade() -> None:
    op.add_column("document_sources", sa.Column("candidates", JSONB(), nullable=True))


def downgrade() -> None:
    op.drop_column("document_sources", "candidates")
