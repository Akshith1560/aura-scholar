"""Opaque object keys. Never use the supplied filename as a path."""

import os
from pathlib import Path
from uuid import UUID


def transfer(key: str, body: bytes | None = None) -> bytes:
    key = str(UUID(key))
    backend = os.getenv("STORAGE_BACKEND") or "local"
    if backend == "local":
        root = Path(os.getenv("UPLOAD_DIR", "/tmp/aura-uploads"))
        root.mkdir(mode=0o700, parents=True, exist_ok=True)
        path = root / key
        if body is None:
            return path.read_bytes()
        with path.open("xb") as stream:
            stream.write(body)
        return b""
    if backend not in {"r2", "s3"}:
        raise ValueError("Unknown object store")
    import boto3

    client = boto3.client(
        "s3",
        endpoint_url=os.getenv("R2_ENDPOINT") or None,
        aws_access_key_id=os.getenv("R2_ACCESS_KEY_ID") or None,
        aws_secret_access_key=os.getenv("R2_SECRET_ACCESS_KEY") or None,
        region_name=os.getenv("AWS_REGION", "auto" if backend == "r2" else "us-east-1"),
    )
    bucket = os.environ["R2_BUCKET"]
    if body is not None:
        client.put_object(Bucket=bucket, Key=key, Body=body)
        return b""
    return client.get_object(Bucket=bucket, Key=key)["Body"].read()
