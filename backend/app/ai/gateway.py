"""Streaming chat completions, including Gemini's OpenAI-compatible interface."""

import asyncio
import json
import os
from collections.abc import AsyncIterator

import httpx


class Unavailable(RuntimeError):
    pass


def providers():
    gemini = (
        "https://generativelanguage.googleapis.com/v1beta/openai",
        os.getenv("GEMINI_API_KEY"),
        os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
    )
    other = (
        os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/"),
        os.getenv("OPENAI_API_KEY"),
        os.getenv("OPENAI_MODEL", "gpt-4.1-mini"),
    )
    name = os.getenv("LLM_PROVIDER") or "gemini"
    routes = {"gemini": [gemini], "openai": [other], "auto": [gemini, other]}.get(
        name, []
    )
    return [
        (url, key, model)
        for url, key, model in routes
        if key and url.startswith("https://")
    ]


async def stream(messages: list[dict]) -> AsyncIterator[str]:
    emitted = False
    async with httpx.AsyncClient(timeout=httpx.Timeout(45, connect=8)) as client:
        for url, key, model in providers():
            for attempt in range(2):
                try:
                    async with client.stream(
                        "POST",
                        url + "/chat/completions",
                        headers={"Authorization": "Bearer " + key},
                        json={
                            "model": model,
                            "messages": messages,
                            "stream": True,
                            "max_tokens": 4096,
                        },
                    ) as result:
                        result.raise_for_status()
                        async for line in result.aiter_lines():
                            if not line.startswith("data:"):
                                continue
                            payload = line[5:].strip()
                            if payload == "[DONE]":
                                if emitted:
                                    return
                                break
                            data = json.loads(payload)
                            if "error" in data:
                                raise Unavailable()
                            choices = data.get("choices") or []
                            if not choices:
                                continue
                            choice = choices[0]
                            part = choice.get("delta", {}).get("content")
                            if isinstance(part, str) and part:
                                emitted = True
                                yield part
                            if choice.get("finish_reason") == "stop" and emitted:
                                return
                            if choice.get("finish_reason"):
                                raise Unavailable()
                        raise Unavailable()
                except (
                    httpx.HTTPError,
                    ValueError,
                    Unavailable,
                    AttributeError,
                    TypeError,
                ) as exc:
                    if emitted:
                        raise Unavailable() from None
                    if isinstance(
                        exc, httpx.HTTPStatusError
                    ) and exc.response.status_code not in (429, 500, 502, 503, 504):
                        break
                    if attempt == 0:
                        await asyncio.sleep(0.4)
    raise Unavailable()
