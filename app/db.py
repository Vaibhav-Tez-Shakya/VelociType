"""Database persistence layer supporting PostgreSQL (DATABASE_URL) and local SQLite."""

from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import os
from pathlib import Path
import random
import secrets
import sqlite3
import ssl
from typing import Iterator
from urllib.parse import urlparse

import pg8000.dbapi

BASE_DIR = Path(__file__).resolve().parent.parent
SQLITE_PATH = BASE_DIR / "velocitype.db"

ROOM_PREFIXES = ("APEX", "BOLT", "RAPTOR", "SWIFT", "PULSE", "TURBO", "SPARK", "KEY")
PBKDF2_ITERATIONS = 210_000


def _get_database_url() -> str:
    return os.environ.get("DATABASE_URL", "").strip()


def is_postgres() -> bool:
    url = _get_database_url()
    return url.startswith("postgres://") or url.startswith("postgresql://")


def _ph() -> str:
    """Return parameter placeholder for active DB engine."""
    return "%s" if is_postgres() else "?"


@contextmanager
def get_conn() -> Iterator:
    """Yield a DB connection and commit/close cleanly."""
    url = _get_database_url()
    if is_postgres():
        parsed = urlparse(url)
        ssl_ctx = ssl.create_default_context()
        conn = pg8000.dbapi.connect(
            user=parsed.username,
            password=parsed.password,
            host=parsed.hostname,
            port=parsed.port or 5432,
            database=parsed.path.lstrip("/"),
            ssl_context=ssl_ctx,
        )
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()
    else:
        conn = sqlite3.connect(str(SQLITE_PATH))
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()


def init_db() -> None:
    """Create tables and indexes if they do not exist, migrating existing schemas."""
    pk_def = "SERIAL PRIMARY KEY" if is_postgres() else "INTEGER PRIMARY KEY AUTOINCREMENT"
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            CREATE TABLE IF NOT EXISTS users (
                id {pk_def},
                username TEXT NOT NULL UNIQUE,
                username_lower TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS auth_sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            f"""
            CREATE TABLE IF NOT EXISTS scores (
                id {pk_def},
                session_id TEXT NOT NULL,
                user_id INTEGER,
                player_name TEXT NOT NULL DEFAULT 'Anonymous',
                room_code TEXT,
                wpm REAL NOT NULL,
                raw_wpm REAL NOT NULL,
                accuracy REAL NOT NULL,
                mode TEXT NOT NULL,
                mode_value INTEGER NOT NULL,
                duration_seconds REAL NOT NULL,
                correct_chars INTEGER NOT NULL,
                incorrect_chars INTEGER NOT NULL,
                extra_chars INTEGER NOT NULL,
                missed_chars INTEGER NOT NULL,
                daily_date TEXT NOT NULL,
                recorded_at TEXT NOT NULL
            )
            """
        )
        # Safe migration for existing scores tables created before user_id was added
        try:
            cur.execute("ALTER TABLE scores ADD COLUMN user_id INTEGER")
        except Exception:
            if is_postgres():
                conn.rollback()

        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS rooms (
                code TEXT PRIMARY KEY,
                mode TEXT NOT NULL DEFAULT 'time',
                mode_value INTEGER NOT NULL DEFAULT 15,
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute("CREATE INDEX IF NOT EXISTS idx_scores_session ON scores (session_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_scores_user ON scores (user_id)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_scores_room ON scores (room_code)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_scores_mode ON scores (mode, mode_value, daily_date)")


def _rows_to_dicts(cursor, rows) -> list[dict]:
    cols = [desc[0] for desc in cursor.description]
    return [dict(zip(cols, row)) for row in rows]


# --- Password Hashing & Auth Helpers ---
def hash_password(password: str) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256 with a random 16-byte salt."""
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored PBKDF2 hash in constant time."""
    try:
        salt, expected_hex = stored_hash.split("$", 1)
    except ValueError:
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS)
    return hmac.compare_digest(dk.hex(), expected_hex)


def create_user(username: str, password: str) -> dict | None:
    """Register a new user. Returns user dict or None if username is taken."""
    clean = username.strip()
    lower = clean.lower()
    pw_hash = hash_password(password)
    now = datetime.now(timezone.utc).isoformat()
    p = _ph()

    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(f"SELECT id FROM users WHERE username_lower = {p}", (lower,))
        if cur.fetchone():
            return None

        if is_postgres():
            cur.execute(
                f"INSERT INTO users (username, username_lower, password_hash, created_at) VALUES ({p}, {p}, {p}, {p}) RETURNING id",
                (clean, lower, pw_hash, now),
            )
            user_id = cur.fetchone()[0]
        else:
            cur.execute(
                f"INSERT INTO users (username, username_lower, password_hash, created_at) VALUES ({p}, {p}, {p}, {p})",
                (clean, lower, pw_hash, now),
            )
            user_id = cur.lastrowid

    return {"id": int(user_id), "username": clean, "created_at": now}


def authenticate_user(username: str, password: str) -> dict | None:
    """Verify credentials and return user dict, or None if invalid."""
    lower = username.strip().lower()
    p = _ph()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"SELECT id, username, password_hash, created_at FROM users WHERE username_lower = {p}",
            (lower,),
        )
        rows = _rows_to_dicts(cur, cur.fetchall())
        if not rows:
            return None
        user = rows[0]
        if not verify_password(password, user["password_hash"]):
            return None
        return {"id": int(user["id"]), "username": user["username"], "created_at": user["created_at"]}


def create_auth_session(user_id: int) -> str:
    """Create a 30-day auth session token for a user."""
    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    expires = now + timedelta(days=30)
    p = _ph()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"INSERT INTO auth_sessions (token, user_id, created_at, expires_at) VALUES ({p}, {p}, {p}, {p})",
            (token, user_id, now.isoformat(), expires.isoformat()),
        )
    return token


def get_user_by_token(token: str | None) -> dict | None:
    """Return user dict for a valid non-expired auth token, else None."""
    if not token:
        return None
    p = _ph()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT u.id, u.username, s.expires_at
            FROM auth_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = {p}
            """,
            (token,),
        )
        rows = _rows_to_dicts(cur, cur.fetchall())
        if not rows:
            return None
        row = rows[0]
        if datetime.fromisoformat(row["expires_at"]) < datetime.now(timezone.utc):
            cur.execute(f"DELETE FROM auth_sessions WHERE token = {p}", (token,))
            return None
        return {"id": int(row["id"]), "username": row["username"]}


def delete_auth_session(token: str | None) -> None:
    """Invalidate an auth session token."""
    if not token:
        return
    p = _ph()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(f"DELETE FROM auth_sessions WHERE token = {p}", (token,))


def get_user_daily_streak(user_id: int) -> int:
    """Count consecutive UTC days (ending today or yesterday) with a completed daily run."""
    p = _ph()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT DISTINCT daily_date
            FROM scores
            WHERE user_id = {p} AND mode = 'daily'
            ORDER BY daily_date DESC
            LIMIT 60
            """,
            (user_id,),
        )
        dates = [row[0] for row in cur.fetchall()]

    if not dates:
        return 0

    today = datetime.now(timezone.utc).date()
    latest = datetime.strptime(dates[0], "%Y-%m-%d").date()
    if (today - latest).days > 1:
        return 0

    streak = 0
    expected = latest
    for d_str in dates:
        d = datetime.strptime(d_str, "%Y-%m-%d").date()
        if d == expected:
            streak += 1
            expected = expected - timedelta(days=1)
        else:
            break
    return streak


def get_user_stats(user_id: int) -> dict:
    """Return synced Personal Bests per mode, run count, and daily streak for a user."""
    p = _ph()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT mode, mode_value, MAX(wpm) AS best_wpm, COUNT(*) AS cnt
            FROM scores
            WHERE user_id = {p}
            GROUP BY mode, mode_value
            """,
            (user_id,),
        )
        rows = _rows_to_dicts(cur, cur.fetchall())

    pbs: dict[str, int] = {}
    total_runs = 0
    for row in rows:
        key = f"{row['mode']}-{row['mode_value']}"
        pbs[key] = round(float(row["best_wpm"]))
        total_runs += int(row["cnt"])
    return {"pbs": pbs, "runs": total_runs, "daily_streak": get_user_daily_streak(user_id)}


def get_user_history(user_id: int, limit: int = 25) -> list[dict]:
    """Return recent completed tests for a signed-in user."""
    p = _ph()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT wpm, raw_wpm, accuracy, mode, mode_value, duration_seconds, recorded_at
            FROM scores
            WHERE user_id = {p}
            ORDER BY id DESC
            LIMIT {p}
            """,
            (user_id, limit),
        )
        return _rows_to_dicts(cur, cur.fetchall())


# --- Scores, Global Leaderboard & Friend Rooms ---
def insert_score(
    *,
    session_id: str,
    user_id: int | None,
    player_name: str,
    room_code: str | None,
    wpm: float,
    raw_wpm: float,
    accuracy: float,
    mode: str,
    mode_value: int,
    duration_seconds: float,
    correct_chars: int,
    incorrect_chars: int,
    extra_chars: int,
    missed_chars: int,
) -> dict:
    """Persist a completed typing test result."""
    now = datetime.now(timezone.utc)
    daily_date = now.strftime("%Y-%m-%d")
    recorded_at = now.isoformat()
    clean_name = (player_name or "Guest").strip()[:24] or "Guest"
    clean_room = room_code.strip().upper()[:16] if room_code else None
    p = _ph()

    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            INSERT INTO scores (
                session_id, user_id, player_name, room_code, wpm, raw_wpm, accuracy,
                mode, mode_value, duration_seconds, correct_chars,
                incorrect_chars, extra_chars, missed_chars, daily_date, recorded_at
            ) VALUES ({', '.join([p] * 16)})
            """,
            (
                session_id, user_id, clean_name, clean_room, wpm, raw_wpm, accuracy,
                mode, mode_value, duration_seconds, correct_chars,
                incorrect_chars, extra_chars, missed_chars, daily_date, recorded_at,
            ),
        )

    return {
        "player_name": clean_name,
        "verified": user_id is not None,
        "room_code": clean_room,
        "wpm": wpm,
        "raw_wpm": raw_wpm,
        "accuracy": accuracy,
        "mode": mode,
        "mode_value": mode_value,
        "duration_seconds": duration_seconds,
        "correct_chars": correct_chars,
        "incorrect_chars": incorrect_chars,
        "extra_chars": extra_chars,
        "missed_chars": missed_chars,
        "recorded_at": recorded_at,
    }


def get_session_results(session_id: str, limit: int = 15) -> list[dict]:
    """Return recent results for a specific session."""
    p = _ph()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT player_name, room_code, wpm, raw_wpm, accuracy, mode, mode_value,
                   duration_seconds, correct_chars, incorrect_chars, extra_chars,
                   missed_chars, recorded_at
            FROM scores
            WHERE session_id = {p}
            ORDER BY id DESC
            LIMIT {p}
            """,
            (session_id, limit),
        )
        return _rows_to_dicts(cur, cur.fetchall())


def get_global_leaderboard(
    *,
    mode: str = "time",
    mode_value: int = 15,
    scope: str = "all",
    user_id: int | None = None,
    limit: int = 25,
) -> dict:
    """Choice A: Return top signed-in accounts by best WPM for a mode, plus caller's rank."""
    p = _ph()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    where_clauses = ["s.user_id IS NOT NULL", f"s.mode = {p}", f"s.mode_value = {p}"]
    params: list = [mode, mode_value]

    if scope == "daily":
        where_clauses.append(f"s.daily_date = {p}")
        params.append(today)

    where_sql = " AND ".join(where_clauses)

    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT s.user_id, u.username AS player_name, s.wpm, s.raw_wpm, s.accuracy, s.recorded_at
            FROM scores s
            JOIN users u ON u.id = s.user_id
            WHERE {where_sql}
            ORDER BY s.wpm DESC, s.accuracy DESC, s.id DESC
            LIMIT 500
            """,
            tuple(params),
        )
        raw_rows = _rows_to_dicts(cur, cur.fetchall())

    seen_users: set[int] = set()
    ranked: list[dict] = []
    my_entry: dict | None = None

    for row in raw_rows:
        uid = int(row["user_id"])
        if uid in seen_users:
            continue
        seen_users.add(uid)
        rank_num = len(ranked) + 1
        is_me = bool(user_id is not None and uid == user_id)
        entry = {
            "rank": rank_num,
            "player_name": row["player_name"],
            "wpm": round(float(row["wpm"])),
            "raw_wpm": round(float(row["raw_wpm"])),
            "accuracy": round(float(row["accuracy"])),
            "recorded_at": row["recorded_at"],
            "is_me": is_me,
            "verified": True,
        }
        ranked.append(entry)
        if is_me:
            my_entry = entry

    return {
        "entries": ranked[:limit],
        "my_rank": my_entry,
        "total_players": len(ranked),
    }


def create_room(mode: str = "time", mode_value: int = 15) -> dict:
    """Create a shareable friend room with a short code."""
    p = _ph()
    now = datetime.now(timezone.utc).isoformat()

    with get_conn() as conn:
        cur = conn.cursor()
        for _ in range(10):
            code = f"{random.choice(ROOM_PREFIXES)}-{random.randint(10, 99)}"
            cur.execute(f"SELECT code FROM rooms WHERE code = {p}", (code,))
            if not cur.fetchone():
                cur.execute(
                    f"INSERT INTO rooms (code, mode, mode_value, created_at) VALUES ({p}, {p}, {p}, {p})",
                    (code, mode, mode_value, now),
                )
                return {"code": code, "mode": mode, "mode_value": mode_value, "created_at": now}

    raise RuntimeError("Could not allocate unique room code")


def get_room(code: str) -> dict | None:
    """Fetch a friend room by code."""
    p = _ph()
    clean_code = code.strip().upper()[:16]
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"SELECT code, mode, mode_value, created_at FROM rooms WHERE code = {p}",
            (clean_code,),
        )
        rows = _rows_to_dicts(cur, cur.fetchall())
        return rows[0] if rows else None


def get_room_leaderboard(
    code: str,
    session_id: str | None = None,
    user_id: int | None = None,
    limit: int = 25,
) -> dict:
    """Return ranked best scores for all players (accounts + guests) in a friend room."""
    p = _ph()
    clean_code = code.strip().upper()[:16]
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT s.session_id, s.user_id, COALESCE(u.username, s.player_name) AS player_name,
                   s.wpm, s.raw_wpm, s.accuracy, s.mode, s.mode_value, s.recorded_at
            FROM scores s
            LEFT JOIN users u ON u.id = s.user_id
            WHERE s.room_code = {p}
            ORDER BY s.wpm DESC, s.accuracy DESC, s.id DESC
            LIMIT 300
            """,
            (clean_code,),
        )
        raw_rows = _rows_to_dicts(cur, cur.fetchall())

    seen_actors: set[str] = set()
    ranked: list[dict] = []
    for row in raw_rows:
        actor_key = f"u:{row['user_id']}" if row["user_id"] is not None else f"s:{row['session_id']}"
        if actor_key in seen_actors:
            continue
        seen_actors.add(actor_key)
        is_me = bool(
            (user_id is not None and row["user_id"] == user_id)
            or (session_id and row["session_id"] == session_id)
        )
        ranked.append(
            {
                "rank": len(ranked) + 1,
                "player_name": row["player_name"],
                "wpm": round(float(row["wpm"])),
                "raw_wpm": round(float(row["raw_wpm"])),
                "accuracy": round(float(row["accuracy"])),
                "mode": row["mode"],
                "mode_value": row["mode_value"],
                "recorded_at": row["recorded_at"],
                "is_me": is_me,
                "verified": row["user_id"] is not None,
            }
        )

    return {"entries": ranked[:limit], "total_players": len(ranked)}
