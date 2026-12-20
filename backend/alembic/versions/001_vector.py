from alembic import op
revision = "001"
down_revision = None

def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

def downgrade() -> None:
    # The database may share this extension with other schemas.
    op.execute("SELECT 1")
