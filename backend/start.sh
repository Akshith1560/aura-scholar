#!/bin/sh
set -eu
alembic upgrade head
python -m app.seeds.tg_ecet_seed
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
