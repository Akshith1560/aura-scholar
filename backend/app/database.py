import os

from sqlalchemy.engine import URL, make_url


def database_url(direct: bool = False) -> URL:
    raw = (os.getenv("DIRECT_DATABASE_URL") if direct else None) or os.environ[
        "DATABASE_URL"
    ]
    url = make_url(raw)
    ssl = url.query.get("sslmode")
    if ssl:
        url = url.difference_update_query(["sslmode"]).update_query_dict({"ssl": ssl})
    return url.set(drivername="postgresql+asyncpg")
