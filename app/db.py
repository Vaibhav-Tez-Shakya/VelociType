"""Database persistence layer supporting PostgreSQL (DATABASE_URL) and local SQLite."""

from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timezone
import os
from pathlib import Path
import random
import sqlite3
import ssl
from typing import Iterator
from urllib.parse import urlparse

import pg8000.dbapi

BASE_DIR = Path(__file__).resolve().parent.parent
SQLITE_PATH = BASE_DIR / "velocitype.db"

ROOM_PREFIXES = ("APEX", "BOLT", "RAPTOR", "SWIFT", "PULSE", "TURBO", "SPARK", "KEY")


def _get_database_url() -> str:
    return os.environ.get("DATABASE_URL", "").strip()


def is_postgres() -> bool:
    url = _get_database_url()
    return url.startswith("postgres://") or url.startswith("postgresql://")


def _ph(index: int = 1) -> str:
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
    """Create tables and indexes if they do not exist."""
    pk_def = "SERIAL PRIMARY KEY" if is_postgres() else "INTEGER PRIMARY KEY AUTOINCREMENT"
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            CREATE TABLE IF NOT EXISTS scores (
                id {pk_def},
                session_id TEXT NOT NULL,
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
        cur.execute("CREATE INDEX IF NOT EXISTS idx_scores_room ON scores (room_code)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_scores_mode ON scores (mode, mode_value, daily_date)")


def _rows_to_dicts(cursor, rows) -> list[dict]:
    cols = [desc[0] for desc in cursor.description]
    return [dict(zip(cols, row)) for row in rows]


def insert_score(
    *,
    session_id: str,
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
    clean_name = (player_name or "Anonymous").strip()[:24] or "Anonymous"
    clean_room = room_code.strip().upper()[:16] if room_code else None
    p = _ph()

    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            INSERT INTO scores (
                session_id, player_name, room_code, wpm, raw_wpm, accuracy,
                mode, mode_value, duration_seconds, correct_chars,
                incorrect_chars, extra_chars, missed_chars, daily_date, recorded_at
            ) VALUES ({', '.join([p] * 15)})
            """,
            (
                session_id, clean_name, clean_room, wpm, raw_wpm, accuracy,
                mode, mode_value, duration_seconds, correct_chars,
                incorrect_chars, extra_chars, missed_chars, daily_date, recorded_at,
            ),
        )

    return {
        "player_name": clean_name,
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
    session_id: str | None = None,
    limit: int = 25,
) -> dict:
    """Return top unique players by best WPM for a mode, plus caller's rank."""
    p = _ph()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    where_clauses = [f"mode = {p}", f"mode_value = {p}"]
    params: list = [mode, mode_value]

    if scope == "daily":
        where_clauses.append(f"daily_date = {p}")
        params.append(today)

    where_sql = " AND ".join(where_clauses)

    # Fetch all matching scores ordered by WPM desc, accuracy desc, newest first,
    # then deduplicate by session_id in Python so each player appears once.
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT session_id, player_name, wpm, raw_wpm, accuracy, recorded_at
            FROM scores
            WHERE {where_sql}
            ORDER BY wpm DESC, accuracy DESC, id DESC
            LIMIT 500
            """,
            tuple(params),
        )
        raw_rows = _rows_to_dicts(cur, cur.fetchall())

    seen_sessions: set[str] = set()
    ranked: list[dict] = []
    my_entry: dict | None = None

    for row in raw_rows:
        sid = row["session_id"]
        if sid in seen_sessions:
            continue
        seen_sessions.add(sid)
        rank_num = len(ranked) + 1
        is_me = bool(session_id and sid == session_id)
        entry = {
            "rank": rank_num,
            "player_name": row["player_name"],
            "wpm": round(float(row["wpm"])),
            "raw_wpm": round(float(row["raw_wpm"])),
            "accuracy": round(float(row["accuracy"])),
            "recorded_at": row["recorded_at"],
            "is_me": is_me,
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


def get_room_leaderboard(code: str, session_id: str | None = None, limit: int = 25) -> dict:
    """Return ranked best scores for all players in a friend room."""
    p = _ph()
    clean_code = code.strip().upper()[:16]
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            f"""
            SELECT session_id, player_name, wpm, raw_wpm, accuracy, mode, mode_value, recorded_at
            FROM scores
            WHERE room_code = {p}
            ORDER BY wpm DESC, accuracy DESC, id DESC
            LIMIT 300
            """,
            (clean_code,),
        )
        raw_rows = _rows_to_dicts(cur, cur.fetchall())

    seen_sessions: set[str] = set()
    ranked: list[dict] = []
    for row in raw_rows:
        sid = row["session_id"]
        if sid in seen_sessions:
            continue
        seen_sessions.add(sid)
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
                "is_me": bool(session_id and sid == session_id),
            }
        )

    return {"entries": ranked[:limit], "total_players": len(ranked)}
