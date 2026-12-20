import os
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.mark.skipif(
    os.getenv("RUN_DB_TESTS") != "1",
    reason="requires migrated and seeded test database",
)
def test_public_catalogue():
    with TestClient(app) as client:
        exams = client.get("/api/v1/exams").raise_for_status().json()
        assert len(exams) == 7
        for exam in exams:
            tree = (
                client.get(f"/api/v1/exams/{exam['id']}/tree").raise_for_status().json()
            )
            assert tree["branch"] == exam["branch"]
            assert len(tree["subjects"]) == 4
            for section in tree["subjects"]:
                assert all(c["topics"] for c in section["chapters"])
                assert sum(len(c["samples"]) for c in section["chapters"]) == 1
        assert client.get(f"/api/v1/exams/{uuid4()}/tree").status_code == 404
