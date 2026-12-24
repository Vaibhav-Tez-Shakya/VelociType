"""FastAPI application for VelociType with rate limiting, Postgres/SQLite, and rankings."""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
import secrets
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.db import (
    create_room,
    get_global_leaderboard,
    get_room,
    get_room_leaderboard,
    get_session_results,
    init_db,
    insert_score,
)
from app.words import get_test_payload

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"

limiter = Limiter(key_func=get_remote_address)
SESSION_COOKIE = "velocitype_sid"


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="VelociType API",
    description="Fast, minimalist typing speed test backend with rate limiting and rankings.",
    version="0.2.0",
    lifespan=lifespan,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


class TypingResultIn(BaseModel):
    """Validated payload submitted when a typing test finishes."""

    player_name: str = Field(default="Anonymous", max_length=24)
    room_code: str | None = Field(default=None, max_length=16)
    wpm: float = Field(..., ge=0, le=260)
    raw_wpm: float = Field(..., ge=0, le=320)
    accuracy: float = Field(..., ge=0, le=100)
    mode: Literal["time", "words", "quote", "code", "daily", "weak", "custom"]
    mode_value: int = Field(..., ge=1, le=500)
    duration_seconds: float = Field(..., ge=1, le=600)
    correct_chars: int = Field(..., ge=0)
    incorrect_chars: int = Field(..., ge=0)
    extra_chars: int = Field(..., ge=0)
    missed_chars: int = Field(..., ge=0)


class RoomCreateIn(BaseModel):
    """Payload for creating a private friend room."""

    mode: Literal["time", "words", "quote", "code", "daily"] = "time"
    mode_value: int = Field(default=15, ge=1, le=300)


@app.api_route("/api/health", methods=["GET", "HEAD"])
@limiter.limit("120/minute")
async def health_check(request: Request) -> dict[str, str]:
    """Health check endpoint (GET + HEAD for uptime monitors)."""
    return {"status": "ok", "app": "VelociType"}


@app.get("/api/words")
@limiter.limit("60/minute")
async def fetch_words(
    request: Request,
    mode: Literal["time", "words", "quote", "code", "daily", "weak"] = Query(default="time"),
    count: int = Query(default=60, ge=10, le=200),
    punctuation: bool = Query(default=False),
    numbers: bool = Query(default=False),
    language: Literal["python", "javascript", "html", "cpp"] = Query(default="python"),
    focus: str = Query(default="", max_length=12),
) -> dict:
    """Return randomized words, quotes, code snippets, daily seed, or weak-key drills."""
    return get_test_payload(
        mode=mode,
        count=count,
        punctuation=punctuation,
        numbers=numbers,
        language=language,
        focus_chars=focus,
    )


@app.post("/api/results", status_code=201)
@limiter.limit("30/minute")
async def submit_result(
    request: Request,
    response: Response,
    payload: TypingResultIn,
) -> dict:
    """Validate and store a completed typing test result for the caller's session."""
    session_id = request.cookies.get(SESSION_COOKIE)
    if not session_id:
        session_id = secrets.token_urlsafe(24)
        response.set_cookie(
            key=SESSION_COOKIE,
            value=session_id,
            httponly=True,
            samesite="lax",
            max_age=60 * 60 * 24 * 30,
        )

    entry = insert_score(
        session_id=session_id,
        player_name=payload.player_name,
        room_code=payload.room_code,
        wpm=payload.wpm,
        raw_wpm=payload.raw_wpm,
        accuracy=payload.accuracy,
        mode=payload.mode,
        mode_value=payload.mode_value,
        duration_seconds=payload.duration_seconds,
        correct_chars=payload.correct_chars,
        incorrect_chars=payload.incorrect_chars,
        extra_chars=payload.extra_chars,
        missed_chars=payload.missed_chars,
    )
    return {"saved": True, "result": entry}


@app.get("/api/results")
@limiter.limit("60/minute")
async def list_results(request: Request, limit: int = Query(default=15, ge=1, le=50)) -> dict:
    """Return recent test results for the caller's session only."""
    session_id = request.cookies.get(SESSION_COOKIE)
    if not session_id:
        return {"results": []}
    return {"results": get_session_results(session_id, limit=limit)}


@app.get("/api/leaderboard")
@limiter.limit("60/minute")
async def global_leaderboard(
    request: Request,
    mode: Literal["time", "words", "daily"] = Query(default="time"),
    mode_value: int = Query(default=15, ge=1, le=300),
    scope: Literal["all", "daily"] = Query(default="all"),
    limit: int = Query(default=25, ge=1, le=50),
) -> dict:
    """Return global rankings by best WPM for a mode/scope, plus caller's rank."""
    session_id = request.cookies.get(SESSION_COOKIE)
    return get_global_leaderboard(
        mode=mode,
        mode_value=mode_value,
        scope=scope,
        session_id=session_id,
        limit=limit,
    )


@app.post("/api/rooms", status_code=201)
@limiter.limit("20/minute")
async def create_friend_room(request: Request, payload: RoomCreateIn) -> dict:
    """Create a private friend room with a short shareable code."""
    room = create_room(mode=payload.mode, mode_value=payload.mode_value)
    return {"room": room}


@app.get("/api/rooms/{code}")
@limiter.limit("60/minute")
async def fetch_friend_room(request: Request, code: str) -> dict:
    """Fetch friend room details and current room rankings."""
    room = get_room(code)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    session_id = request.cookies.get(SESSION_COOKIE)
    board = get_room_leaderboard(room["code"], session_id=session_id)
    return {"room": room, **board}


if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/robots.txt", include_in_schema=False)
async def serve_robots(request: Request) -> PlainTextResponse:
    """Allow search engines to crawl VelociType and point to sitemap.xml."""
    base_url = str(request.base_url).rstrip("/")
    content = f"User-agent: *\nAllow: /\nSitemap: {base_url}/sitemap.xml\n"
    return PlainTextResponse(content)


@app.get("/sitemap.xml", include_in_schema=False)
async def serve_sitemap(request: Request) -> Response:
    """Serve a dynamic XML sitemap for search engine indexing."""
    base_url = str(request.base_url).rstrip("/")
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"  <url>\n    <loc>{base_url}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n"
        "</urlset>\n"
    )
    return Response(content=xml, media_type="application/xml")


@app.get("/favicon.ico", include_in_schema=False)
async def serve_favicon():
    """Serve the SVG logo as favicon to prevent 404s in browser requests."""
    logo_file = STATIC_DIR / "logo.svg"
    if logo_file.exists():
        return FileResponse(str(logo_file), media_type="image/svg+xml")
    return JSONResponse(status_code=204, content=None)


@app.get("/")
async def serve_index():
    """Serve the frontend entry point when available."""
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return FileResponse(str(index_file))
    return JSONResponse(
        {
            "message": "VelociType API is running.",
            "docs": "/docs",
        }
    )
