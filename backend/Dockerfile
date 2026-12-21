FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.9.30 /uv /bin/uv
WORKDIR /srv
COPY pyproject.toml uv.lock ./
RUN --mount=type=secret,id=ca,target=/run/secrets/ca.pem \
    if [ -f /run/secrets/ca.pem ]; then export SSL_CERT_FILE=/run/secrets/ca.pem; fi; \
    uv sync --frozen --no-dev
ENV PATH="/srv/.venv/bin:$PATH"
COPY app app
COPY alembic alembic
COPY alembic.ini start.sh ./
RUN mkdir /srv/uploads && chown 10001 /srv/uploads
USER 10001
CMD ["./start.sh"]
