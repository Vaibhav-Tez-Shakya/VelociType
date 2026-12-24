"""FastAPI application for VelociType with rate limiting and in-memory results."""

from __future__ import annotations

from collections import OrderedDict, deque
from datetime import datetime, timezone
from pathlib import Path
import secrets
from typing import Literal

from fastapi import FastAPI, Query, Request, Response
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.words import get_test_payload

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="VelociType API",
    description="Fast, minimalist typing speed test backend with rate limiting.",
    version="0.1.0",
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Per-session bounded in-memory store (isolated per HTTP-only session cookie).
SESSION_COOKIE = "velocitype_sid"
MAX_SESSIONS = 1000
SESSION_RESULTS: OrderedDict[str, deque[dict]] = OrderedDict()


def _get_or_create_session_bucket(session_id: str) -> deque[dict]:
    """Return the bounded results deque for a session, evicting oldest if full."""
    if session_id in SESSION_RESULTS:
        SESSION_RESULTS.move_to_end(session_id)
        return SESSION_RESULTS[session_id]

    if len(SESSION_RESULTS) >= MAX_SESSIONS:
        SESSION_RESULTS.popitem(last=False)

    bucket: deque[dict] = deque(maxlen=50)
    SESSION_RESULTS[session_id] = bucket
    return bucket


class TypingResultIn(BaseModel):
    """Validated payload submitted when a typing test finishes."""

    wpm: float = Field(..., ge=0, le=350)
    raw_wpm: float = Field(..., ge=0, le=400)
    accuracy: float = Field(..., ge=0, le=100)
    mode: Literal["time", "words", "quote", "code", "daily", "weak", "custom"]
    mode_value: int = Field(..., ge=1, le=500)
    duration_seconds: float = Field(..., gt=0, le=600)
    correct_chars: int = Field(..., ge=0)
    incorrect_chars: int = Field(..., ge=0)
    extra_chars: int = Field(..., ge=0)
    missed_chars: int = Field(..., ge=0)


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

    entry = {
        **payload.model_dump(),
        "recorded_at": datetime.now(timezone.utc).isoformat(),
    }
    bucket = _get_or_create_session_bucket(session_id)
    bucket.appendleft(entry)
    return {"saved": True, "result": entry}


@app.get("/api/results")
@limiter.limit("60/minute")
async def list_results(request: Request, limit: int = Query(default=15, ge=1, le=50)) -> dict:
    """Return recent in-memory test results for the caller's session only."""
    session_id = request.cookies.get(SESSION_COOKIE)
    if not session_id or session_id not in SESSION_RESULTS:
        return {"results": []}
    return {"results": list(SESSION_RESULTS[session_id])[:limit]}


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
            "message": "VelociType API is running. Frontend UI will be added in Step 3 & 4.",
            "docs": "/docs",
        }
    )
