import os
import time
from io import BytesIO
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.ai.ingestion import parse, split
from app.ai.rag import fuse
from app.main import app
from app.storage import transfer


def test_storage(tmp_path, monkeypatch):
    monkeypatch.setenv("UPLOAD_DIR", str(tmp_path))
    monkeypatch.setenv("STORAGE_BACKEND", "local")
    key = str(uuid4())
    transfer(key, b"hello")
    assert transfer(key) == b"hello"
    with pytest.raises(ValueError):
        transfer("../other")
    img = BytesIO()
    Image.new("RGB", (1, 1)).save(img, format="PNG")
    assert parse(img.getvalue()) == ("image/png", [""])
    assert parse(b"hello") == ("text/plain", ["hello"])


def test_chunks_and_ranking():
    rows = split(["x" * 2000, "test"])
    assert [len(row[1]) for row in rows] == [1600, 600, 4]
    assert rows[-1] == (2, "test")
    assert fuse(["a", "b"], ["b", "c"])[0] == "b"
    for pages in [[""], ["\0"], ["a" * 300001]]:
        with pytest.raises(ValueError):
            split(pages)


def wait_for(client, job_id):
    for _ in range(60):
        result = (
            client.get("/api/v1/ingestion/jobs/" + job_id).raise_for_status().json()
        )
        if result["status"] in {"failed", "ready"}:
            return result
        time.sleep(0.4)
    pytest.fail("Job never finished")


@pytest.mark.skipif(
    os.getenv("RUN_DB_TESTS") != "1", reason="requires seeded disposable PostgreSQL"
)
def test_private_documents(tmp_path, monkeypatch):
    monkeypatch.setenv("JWT_SECRET", str(uuid4()))
    monkeypatch.setenv("UPLOAD_DIR", str(tmp_path))
    monkeypatch.setenv("STORAGE_BACKEND", "local")
    monkeypatch.setenv("ENABLE_DOCUMENT_AI", "false")
    auth = "/api/v1/auth/"
    docs = "/api/v1/ingestion/"
    with TestClient(app, base_url="https://testserver") as client:
        exam = client.get("/api/v1/exams").json()[0]["id"]
        assert client.get(docs + "jobs").status_code == 401
        data = {
            "email": f"{uuid4()}@example.org",
            "name": "Test",
            "password": str(uuid4()),
        }
        assert (
            client.post(
                auth + "register",
                json=data,
                headers={"Origin": "https://other.invalid"},
            ).status_code
            == 403
        )
        first = client.post(auth + "register", json=data).raise_for_status()
        assert (
            "password" not in first.text and "HttpOnly" in first.headers["set-cookie"]
        )
        refresh = client.cookies.get("refresh")
        assert client.post(auth + "refresh").status_code == 200
        assert (
            client.post(
                auth + "refresh", headers={"Cookie": "refresh=" + refresh}
            ).status_code
            == 401
        )
        assert client.get(auth + "me").json() == first.json()

        def upload(body):
            return (
                client.post(
                    docs + "upload",
                    data={"exam_id": exam},
                    files={"file": ("notes.txt", body, "text/plain")},
                )
                .raise_for_status()
                .json()["id"]
            )

        job = upload(b"Capacitance is measured in farads.")
        assert wait_for(client, job)["status"] == "ready"
        params = {"exam_id": exam, "q": "capacitance"}
        assert client.get(docs + "search", params=params).json()[0]["page"] == 1
        assert client.post(docs + "jobs/" + job + "/retry").status_code == 409
        failed = upload(b"\0")
        assert wait_for(client, failed)["status"] == "failed"
        assert client.post(docs + "jobs/" + failed + "/retry").status_code == 202
        token = client.cookies.get("access")
        assert client.post(auth + "logout").status_code == 204
        assert (
            client.get(auth + "me", headers={"Cookie": "access=" + token}).status_code
            == 401
        )
        assert client.post(auth + "login", json=data).status_code == 200
        data["email"] = f"{uuid4()}@example.org"
        client.post(auth + "register", json=data).raise_for_status()
        assert client.get(docs + "jobs/" + job).status_code == 404
        assert client.post(docs + "jobs/" + failed + "/retry").status_code == 404
        assert client.get(docs + "search", params=params).json() == []


@pytest.mark.skipif(
    os.getenv("RUN_DB_TESTS") != "1", reason="requires disposable PostgreSQL"
)
def test_otp_once(monkeypatch):
    import re

    import httpx

    from app.api.v1.auth import buckets

    buckets.clear()
    monkeypatch.setenv("JWT_SECRET", str(uuid4()))
    monkeypatch.setenv("RESEND_API_KEY", "test-only")
    monkeypatch.setenv("EMAIL_FROM", "test@example.org")
    sent = []

    async def capture(self, url, **kwargs):
        sent.append(kwargs["json"]["text"])
        return httpx.Response(200, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx.AsyncClient, "post", capture)
    with TestClient(app, base_url="https://testserver") as client:
        identity = {"email": f"{uuid4()}@example.org"}
        auth = "/api/v1/auth/"
        client.post(
            auth + "register",
            json={**identity, "password": str(uuid4()), "name": "Email test"},
        ).raise_for_status()
        client.post(auth + "logout").raise_for_status()
        client.post(auth + "magic-link", json=identity).raise_for_status()
        proof = {**identity, "code": re.search(r"\d{8}", sent[0])[0]}
        assert client.post(auth + "verify", json=proof).status_code == 200
        assert client.post(auth + "verify", json=proof).status_code == 401


def test_extraction_checks_source_and_answer(monkeypatch):
    import asyncio
    import json

    from app.ai import papers

    item = {
        "number": 1,
        "stem": "1 + 1?",
        "page": 1,
        "options": ["1", "2"],
        "year": None,
        "answer_index": 1,
        "unit": 0,
        "bloom": "Apply",
        "concept": "addition",
        "difficulty": 1,
    }

    async def simulated(method, params):
        return {"candidates": [{"content": {"parts": [{"text": json.dumps([item])}]}}]}

    monkeypatch.setattr(papers, "gemini", simulated)

    def extract():
        return asyncio.run(papers.extract(["1 + 1? 1 2"], [{"topic": "Arithmetic"}]))

    assert extract()[0]["topic"]["topic"] == "Arithmetic"
    for key in ("page", "answer_index", "unit"):
        original = item[key]
        item[key] = 100
        with pytest.raises(ValueError):
            extract()
        item[key] = original


def test_provider_contracts(monkeypatch):
    import asyncio
    from unittest.mock import MagicMock

    import boto3

    from app.ai import ingestion

    store = MagicMock()
    monkeypatch.setenv("STORAGE_BACKEND", "r2")
    monkeypatch.setenv("R2_BUCKET", "test-bucket")
    monkeypatch.setattr(boto3, "client", lambda *a, **kw: store)
    key = str(uuid4())
    transfer(key, b"file")
    store.put_object.assert_called_once_with(
        Bucket="test-bucket", Key=key, Body=b"file"
    )
    store.get_object.return_value = {"Body": BytesIO(b"file")}
    assert transfer(key) == b"file"
    monkeypatch.setenv("ENABLE_DOCUMENT_AI", "true")
    monkeypatch.setenv("GEMINI_API_KEY", "test-only")

    async def simulated(method, params):
        if "requests" in params:
            return {"embeddings": [{"values": [0.5] * 768} for _ in params["requests"]]}
        return {"candidates": [{"content": {"parts": [{"text": '["page one"]'}]}}]}

    monkeypatch.setattr(ingestion, "gemini", simulated)
    assert len(asyncio.run(ingestion.embed(["page"] * 33))) == 33
    assert asyncio.run(ingestion.transcribe(b"image", "image/png", 1)) == ["page one"]
    with pytest.raises(ValueError):
        asyncio.run(ingestion.transcribe(b"image", "image/png", 2))


def test_pdf_extract():
    from pypdf import PdfWriter

    pdf = PdfWriter()
    pdf.add_blank_page(width=100, height=100)
    data = BytesIO()
    pdf.write(data)
    assert parse(data.getvalue()) == ("application/pdf", [""])


def test_validation_does_not_echo_credentials(monkeypatch):
    monkeypatch.setattr(app.state, "engine", None, raising=False)
    monkeypatch.setenv("JWT_SECRET", str(uuid4()))
    response = TestClient(app).post(
        "/api/v1/auth/login", json={"email": "user@example.org", "password": "shortpw"}
    )
    assert response.status_code == 422
    assert "shortpw" not in response.text
