#!/usr/bin/env python3
"""MemoryGuard: a small, local-first memory store for AI prototypes.

- Persistent SQLite storage
- Source + confidence metadata
- Optional expiration (--ttl-days)
- Contradiction warnings (same subject + key, different value)
- Search, recall, forget (soft delete), purge, integrity check

Contradiction detection is exact subject/key matching, not semantic.
Confidence is caller-supplied, not verified. This is a prototype foundation.

Examples:
  python memoryguard.py remember project language Python --source notes --confidence 0.95
  python memoryguard.py remember project language Kotlin --source chat --confidence 0.7
  python memoryguard.py recall project
  python memoryguard.py search kotlin
  python memoryguard.py forget 2
  python memoryguard.py check
"""
from __future__ import annotations

import argparse
import os
import sqlite3
import sys
import time
from pathlib import Path

DEFAULT_DB = Path(os.environ.get("MEMORYGUARD_DB", Path.home() / ".memoryguard.sqlite3"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS memories (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    subject     TEXT NOT NULL,
    fact_key    TEXT NOT NULL,
    fact_value  TEXT NOT NULL,
    source      TEXT NOT NULL DEFAULT 'unknown',
    confidence  REAL NOT NULL DEFAULT 0.5 CHECK (confidence BETWEEN 0 AND 1),
    created_at  REAL NOT NULL,
    expires_at  REAL,
    active      INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_subject_key ON memories(subject, fact_key);
"""


def connect(db_path=DEFAULT_DB) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn


def _live_clause() -> str:
    return "active = 1 AND (expires_at IS NULL OR expires_at > ?)"


def find_conflicts(conn, subject, key, value):
    rows = conn.execute(
        f"SELECT * FROM memories WHERE lower(subject)=lower(?) AND lower(fact_key)=lower(?) "
        f"AND {_live_clause()}",
        (subject, key, time.time()),
    ).fetchall()
    return [r for r in rows if r["fact_value"].strip().lower() != value.strip().lower()]


def remember(conn, subject, key, value, source="unknown", confidence=0.5, ttl_days=None):
    """Store a memory. Never overwrites. Returns (new_id, conflicting_rows)."""
    if not 0 <= confidence <= 1:
        raise ValueError("confidence must be between 0 and 1")
    conflicts = find_conflicts(conn, subject, key, value)
    now = time.time()
    expires = now + ttl_days * 86400 if ttl_days else None
    cur = conn.execute(
        "INSERT INTO memories (subject, fact_key, fact_value, source, confidence, created_at, expires_at) "
        "VALUES (?,?,?,?,?,?,?)",
        (subject, key, value, source, confidence, now, expires),
    )
    conn.commit()
    return cur.lastrowid, conflicts


def recall(conn, subject, include_inactive=False):
    q = "SELECT * FROM memories WHERE lower(subject)=lower(?)"
    params = [subject]
    if not include_inactive:
        q += f" AND {_live_clause()}"
        params.append(time.time())
    return conn.execute(q + " ORDER BY fact_key, created_at DESC", params).fetchall()


def search(conn, text):
    like = f"%{text.lower()}%"
    return conn.execute(
        f"SELECT * FROM memories WHERE {_live_clause()} AND "
        "(lower(subject) LIKE ? OR lower(fact_key) LIKE ? OR lower(fact_value) LIKE ?) "
        "ORDER BY created_at DESC",
        (time.time(), like, like, like),
    ).fetchall()


def forget(conn, memory_id):
    cur = conn.execute("UPDATE memories SET active = 0 WHERE id = ?", (memory_id,))
    conn.commit()
    return cur.rowcount > 0


def purge_expired(conn):
    cur = conn.execute("DELETE FROM memories WHERE expires_at IS NOT NULL AND expires_at <= ?", (time.time(),))
    conn.commit()
    return cur.rowcount


def integrity(conn):
    return conn.execute("PRAGMA integrity_check").fetchone()[0]


def _fmt(row) -> str:
    ts = time.strftime("%Y-%m-%d", time.localtime(row["created_at"]))
    exp = ""
    if row["expires_at"]:
        exp = " expires " + time.strftime("%Y-%m-%d", time.localtime(row["expires_at"]))
    state = "" if row["active"] else " [forgotten]"
    return (f"#{row['id']} {row['subject']}.{row['fact_key']} = {row['fact_value']}  "
            f"(source: {row['source']}, conf: {row['confidence']:.2f}, saved {ts}{exp}){state}")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="MemoryGuard: reliable, transparent AI memory.")
    ap.add_argument("--db", default=str(DEFAULT_DB), help="path to SQLite file")
    sub = ap.add_subparsers(dest="cmd", required=True)

    r = sub.add_parser("remember", help="store a fact")
    r.add_argument("subject"); r.add_argument("key"); r.add_argument("value")
    r.add_argument("--source", default="unknown")
    r.add_argument("--confidence", type=float, default=0.5)
    r.add_argument("--ttl-days", type=float, default=None, help="auto-expire after N days")

    c = sub.add_parser("recall", help="show memories about a subject")
    c.add_argument("subject"); c.add_argument("--all", action="store_true", help="include forgotten/expired")

    s = sub.add_parser("search", help="search all memories"); s.add_argument("text")
    f = sub.add_parser("forget", help="deactivate a memory by id"); f.add_argument("id", type=int)
    sub.add_parser("purge", help="permanently delete expired memories")
    sub.add_parser("check", help="run database integrity check")

    args = ap.parse_args(argv)
    conn = connect(args.db)

    if args.cmd == "remember":
        try:
            mid, conflicts = remember(conn, args.subject, args.key, args.value,
                                      args.source, args.confidence, args.ttl_days)
        except ValueError as e:
            print(f"Error: {e}", file=sys.stderr)
            return 2
        print(f"Stored memory #{mid}.")
        if conflicts:
            print(f"WARNING: conflicts with {len(conflicts)} existing memory(ies). Nothing was overwritten:")
            for row in conflicts:
                print("  " + _fmt(row))
    elif args.cmd == "recall":
        rows = recall(conn, args.subject, args.all)
        print("\n".join(_fmt(x) for x in rows) if rows else "No memories found.")
    elif args.cmd == "search":
        rows = search(conn, args.text)
        print("\n".join(_fmt(x) for x in rows) if rows else "No matches.")
    elif args.cmd == "forget":
        print("Forgotten." if forget(conn, args.id) else f"No memory with id {args.id}.")
    elif args.cmd == "purge":
        print(f"Purged {purge_expired(conn)} expired memories.")
    elif args.cmd == "check":
        print(f"Integrity check: {integrity(conn)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
