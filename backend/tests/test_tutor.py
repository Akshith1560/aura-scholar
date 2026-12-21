import asyncio
import json
import os
from io import BytesIO
from uuid import uuid4

import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from PIL import Image

from app.ai import gateway, prompts
from app.api.v1.auth import buckets
from app.api.v1.tutor import prepare_image
from app.main import app


def test_image_and_mode():
    assert prompts.choose("auto", "I have 20 minutes", False) == "recommend"
    assert prompts.choose("auto", "Help me plan", False) == "mentor"
    assert prompts.choose("voice", "Help me plan", False) == "voice"
    assert prompts.choose("auto", "hello", True) == "solve"
    assert prompts.choose("auto", "What is a matrix?", False) == "socratic"
    assert prompts.choose("auto", "explain friction", False) == "simplify"
    with pytest.raises(HTTPException):
        prepare_image(b"not a picture")
    file = BytesIO()
    Image.new("RGB", (4, 4)).save(file, format="PNG")
    assert prepare_image(file.getvalue()).startswith("data:image/jpeg;base64,")


def test_gateway(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "auto")
    monkeypatch.setenv("GEMINI_API_KEY", "unit")
    monkeypatch.setenv("OPENAI_API_KEY", "unit")
    monkeypatch.setenv("OPENAI_BASE_URL", "https://example.org/v1")
    calls = []

    def handle(request):
        calls.append(request.url.host)
        if len(calls) == 1:
            return httpx.Response(403)
        return httpx.Response(
            200,
            text='data: {"choices":[{"delta":{"content":"hello"}}]}\n\ndata: [DONE]\n\n',
        )

    client = httpx.AsyncClient
    monkeypatch.setattr(
        httpx, "AsyncClient", lambda **kw: client(transport=httpx.MockTransport(handle))
    )

    async def consume():
        return [s async for s in gateway.stream([])]

    assert asyncio.run(consume()) == ["hello"]
    assert calls == ["generativelanguage.googleapis.com", "example.org"]


@pytest.mark.skipif(os.getenv("RUN_DB_TESTS") != "1", reason="requires seeded database")
def test_stream_and_ownership(monkeypatch):
    buckets.clear()
    monkeypatch.setenv("JWT_SECRET", str(uuid4()))
    monkeypatch.setenv("LLM_PROVIDER", "gemini")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    calls = []

    async def fake(messages):
        calls.append(messages)
        yield "First "
        yield "step"

    async def broken(messages):
        yield "incomplete"
        raise gateway.Unavailable()

    monkeypatch.setattr(gateway, "stream", fake)
    with TestClient(app, base_url="https://testserver") as client:

        def register():
            client.post(
                "/api/v1/auth/register",
                json={
                    "email": f"{uuid4()}@example.org",
                    "name": "Learner",
                    "password": str(uuid4()),
                },
            ).raise_for_status()

        root = "/api/v1/tutor/threads"
        register()
        exam = client.get("/api/v1/exams").json()[0]["id"]
        thread = client.post(root, json={"exam_id": exam}).raise_for_status().json()
        path = root + "/" + thread["id"]
        text = {"text": "What should I study today?"}
        assert client.post(path + "/stream", json=text).status_code == 503
        monkeypatch.setenv("GEMINI_API_KEY", "unit-only")
        result = client.post(path + "/stream", json=text).raise_for_status()
        assert "event: done" in result.text and result.text.count("event: delta") == 2
        facts = json.loads(calls[0][-1]["content"])["study_data"]
        assert facts["get_priority_queue"][0]["mastery"] is None
        assert facts["get_readiness_projection"] is None
        saved = client.get(path + "/messages").json()
        assert [m["content"] for m in saved] == [text["text"], "First step"]
        monkeypatch.setattr(gateway, "stream", broken)
        assert "event: error" in client.post(path + "/stream", json=text).text
        assert saved == client.get(path + "/messages").json()
        register()
        assert client.get(root).json() == []
        assert client.get(path + "/messages").status_code == 404
        assert client.post(path + "/stream", json=text).status_code == 404
