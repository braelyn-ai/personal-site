"""Anonymous club visits and daily totals, separate from the page view log."""

from alembic import op
import sqlalchemy as sa


revision = "d164af71c80e"
down_revision = "c9d0e1f2a3b4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "club_visits",
        sa.Column("visit", sa.Uuid(), primary_key=True),
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("device", sa.String(8), nullable=False),
        sa.Column("sequence", sa.Integer(), nullable=False),
        sa.Column("snapshot", sa.JSON(), nullable=False),
    )
    op.create_index("ix_club_visits_day", "club_visits", ["day"])
    op.create_table(
        "club_daily",
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("device", sa.String(8), primary_key=True),
        sa.Column("totals", sa.JSON(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("club_daily")
    op.drop_table("club_visits")
