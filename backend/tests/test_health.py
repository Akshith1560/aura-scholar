from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.mark.parametrize(
    "result,status", [("0.8", 200), (None, 503), (ConnectionError("private"), 503)]
)
def test_health(monkeypatch, result, status):
    engine = MagicMock()
    scalar = AsyncMock()
    if isinstance(result, Exception):
        scalar.side_effect = result
    else:
        scalar.return_value = result
    engine.connect.return_value.__aenter__.return_value.scalar = scalar
    monkeypatch.setattr(app.state, "engine", engine, raising=False)
    response = TestClient(app).get("/health")
    assert response.status_code == status
    assert "private" not in response.text


def test_security_headers_and_no_store() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    client = TestClient(app, raise_server_exceptions=False)
    res = client.get("/nonexistent-security-probe")
    assert res.status_code == 404
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["referrer-policy"] == "no-referrer"
    assert res.headers["cache-control"] == "no-store"
