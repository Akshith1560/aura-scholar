import hashlib
import os
import secrets
from collections import OrderedDict
from datetime import UTC, datetime, timedelta
from time import monotonic
from typing import Annotated
from uuid import UUID, uuid4

import httpx
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field, SecretStr
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.api.v1.exams import session
from app.models import LoginSession, User

DB = Annotated[AsyncSession, Depends(session)]
hasher = PasswordHasher()
buckets: OrderedDict[str, tuple[float, int]] = OrderedDict()


def limit(key: str, maximum: int) -> None:
    now = monotonic()
    start, n = buckets.get(key, (now, 0))
    if now - start >= 60:
        start, n = now, 0
    if n >= maximum:
        raise HTTPException(429, "Try again in a minute")
    buckets[key] = (start, n + 1)
    buckets.move_to_end(key)
    if len(buckets) > 10000:
        buckets.popitem(last=False)


async def guard(request: Request, response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"
    origin = request.headers.get("origin")
    if request.method != "GET" and (
        (origin and origin not in request.app.state.origins)
        or request.headers.get("sec-fetch-site") == "cross-site"
    ):
        raise HTTPException(403, "Origin not allowed")
    if len(os.getenv("JWT_SECRET", "")) < 32:
        raise HTTPException(503, "Configure JWT_SECRET")
    limit("ip:" + (request.client.host if request.client else "unknown"), 30)


router = APIRouter(
    prefix="/api/v1/auth", tags=["Accounts"], dependencies=[Depends(guard)]
)


class Email(BaseModel):
    email: EmailStr


class Credentials(Email):
    password: SecretStr = Field(min_length=12, max_length=256)


class Registration(Credentials):
    name: str = Field(min_length=1, max_length=80, pattern=r"\S")


class Code(Email):
    code: SecretStr = Field(min_length=8, max_length=8)


def profile(user: User) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email}


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def denied() -> HTTPException:
    return HTTPException(401, "Invalid or expired credentials")


async def issue(db: AsyncSession, user: User, response: Response) -> dict:
    now = datetime.now(UTC)
    raw = secrets.token_urlsafe(48)
    sid = uuid4()
    db.add(
        LoginSession(
            id=sid,
            user_id=user.id,
            digest=digest(raw),
            purpose="refresh",
            expires=now + timedelta(days=14),
        )
    )
    token = jwt.encode(
        {"sub": str(user.id), "sid": str(sid), "exp": now + timedelta(minutes=15)},
        os.environ["JWT_SECRET"],
        algorithm="HS256",
    )
    result = profile(user)
    await db.commit()
    for name, value, ttl, path in [
        ("access", token, 900, "/api/v1"),
        ("refresh", raw, 1209600, "/api/v1/auth"),
    ]:
        response.set_cookie(
            name,
            value,
            max_age=ttl,
            path=path,
            secure=True,
            httponly=True,
            samesite="lax",
        )
    return result


async def current_user(request: Request, db: DB) -> User:
    try:
        claims = jwt.decode(
            request.cookies.get("access", ""),
            os.environ["JWT_SECRET"],
            algorithms=["HS256"],
            options={"require": ["exp", "sub", "sid"]},
        )
        uid, sid = UUID(claims["sub"]), UUID(claims["sid"])
    except (jwt.InvalidTokenError, ValueError, KeyError):
        raise denied() from None
    user = await db.scalar(
        select(User)
        .join(LoginSession)
        .where(
            User.id == uid,
            LoginSession.id == sid,
            LoginSession.purpose == "refresh",
            LoginSession.expires > datetime.now(UTC),
        )
    )
    if not user:
        raise denied()
    limit(str(uid), 60)
    return user


Account = Annotated[User, Depends(current_user)]


@router.post("/register", status_code=201)
async def register(data: Registration, response: Response, db: DB) -> dict:
    user = User(
        email=data.email.lower(),
        name=data.name.strip(),
        role="student",
        timezone="Asia/Kolkata",
        daily_hours_weekday=2,
        daily_hours_weekend=3,
        password_hash=await run_in_threadpool(
            hasher.hash, data.password.get_secret_value()
        ),
    )
    db.add(user)
    try:
        await db.flush()
    except IntegrityError:
        raise HTTPException(409, "Unable to register this email") from None
    return await issue(db, user, response)


@router.post("/login")
async def login(data: Credentials, response: Response, db: DB) -> dict:
    email = data.email.lower()
    limit("login:" + email, 8)
    user = await db.scalar(select(User).where(User.email == email))
    if not user or not user.password_hash:
        raise denied()
    try:
        await run_in_threadpool(
            hasher.verify, user.password_hash, data.password.get_secret_value()
        )
    except VerificationError:
        raise denied() from None
    return await issue(db, user, response)


@router.get("/me")
async def me(user: Account) -> dict:
    return profile(user)


async def consume(db: AsyncSession, raw: str, purpose: str) -> User:
    uid = await db.scalar(
        delete(LoginSession)
        .where(
            LoginSession.digest == digest(raw),
            LoginSession.purpose == purpose,
            LoginSession.expires > datetime.now(UTC),
        )
        .returning(LoginSession.user_id)
    )
    if not uid:
        raise denied()
    return await db.get_one(User, uid)


@router.post("/refresh")
async def refresh(request: Request, response: Response, db: DB) -> dict:
    return await issue(
        db, await consume(db, request.cookies.get("refresh", ""), "refresh"), response
    )


@router.post("/logout", status_code=204)
async def logout(request: Request, response: Response, db: DB) -> None:
    await db.execute(
        delete(LoginSession).where(
            LoginSession.digest == digest(request.cookies.get("refresh", "")),
            LoginSession.purpose == "refresh",
        )
    )
    await db.commit()
    response.delete_cookie("access", path="/api/v1", secure=True, httponly=True)
    response.delete_cookie("refresh", path="/api/v1/auth", secure=True, httponly=True)


def email_digest_input(email: str, code: str) -> str:
    return os.environ["JWT_SECRET"] + "|" + email + "|" + code


@router.post("/magic-link", status_code=202)
async def send_code(data: Email, db: DB) -> dict:
    email = data.email.lower()
    limit("send:" + email, 2)
    if not os.getenv("RESEND_API_KEY") or not os.getenv("EMAIL_FROM"):
        raise HTTPException(503, "Email delivery is disabled")
    user = await db.scalar(select(User).where(User.email == email))
    if user:
        code = f"{secrets.randbelow(10**8):08d}"
        await db.execute(
            delete(LoginSession).where(
                LoginSession.user_id == user.id, LoginSession.purpose == "otp"
            )
        )
        db.add(
            LoginSession(
                user_id=user.id,
                purpose="otp",
                digest=digest(email_digest_input(email, code)),
                expires=datetime.now(UTC) + timedelta(minutes=10),
            )
        )
        async with httpx.AsyncClient(timeout=8) as client:
            try:
                result = await client.post(
                    "https://api.resend.com/emails",
                    headers={"Authorization": "Bearer " + os.environ["RESEND_API_KEY"]},
                    json={
                        "from": os.environ["EMAIL_FROM"],
                        "to": [email],
                        "subject": "Aura Scholar sign-in",
                        "text": f"Your sign-in code is {code}. It expires in ten minutes.",
                    },
                )
                result.raise_for_status()
            except httpx.HTTPError:
                raise HTTPException(502, "Email delivery failed") from None
        await db.commit()
    return {"message": "If registered, check your email."}


@router.post("/verify")
async def verify(data: Code, response: Response, db: DB) -> dict:
    email = data.email.lower()
    limit("verify:" + email, 5)
    return await issue(
        db,
        await consume(
            db, email_digest_input(email, data.code.get_secret_value()), "otp"
        ),
        response,
    )
