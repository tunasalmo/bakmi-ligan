#!/usr/bin/env python3
"""Validasi statis supabase/schema.sql tanpa server Postgres.

Pakai: python3 scripts/validate-sql.py [path/to/schema.sql]

pglast membungkus libpg_query, jadi memeriksa grammar PostgreSQL asli,
termasuk body plpgsql (parse_plpgsql_json).
"""
import sys
from pglast import parser


def main(path: str) -> None:
    sql = open(path, encoding="utf-8").read()
    stmts = parser.split(sql)
    bad = 0
    for i, s in enumerate(stmts):
        try:
            parser.parse_sql(s)
            print(f"OK   [{i}] {s.strip().splitlines()[0][:70]}")
        except Exception as e:
            bad += 1
            print(f"FAIL [{i}] {e}\n---\n{s}\n---")
    for s in stmts:
        if "language plpgsql" in s.lower():
            try:
                parser.parse_plpgsql_json(s)
                print("OK plpgsql:", s.strip().splitlines()[0][:70])
            except Exception as e:
                bad += 1
                print("FAIL plpgsql:", e)

    # Urutan grant/revoke: revoke besar harus mendahului grant spesifik.
    last_revoke = sql.lower().rfind("revoke all on all")
    first_grant = sql.lower().find("\ngrant ")
    if first_grant != -1 and last_revoke != -1 and first_grant < last_revoke:
        bad += 1
        print("FAIL urutan: ada GRANT sebelum REVOKE ALL (hak akses bisa hilang).")

    # Setiap create policy harus didahului drop policy if exists bernama sama.
    for baris in sql.splitlines():
        teks = baris.strip().lower()
        if teks.startswith("create policy"):
            nama = teks.split()[2]
            if f"drop policy if exists {nama} on" not in sql.lower():
                bad += 1
                print(f"FAIL policy '{nama}' tanpa drop policy if exists (tidak idempotent).")

    print("\nTotal statement:", len(stmts))
    print("GAGAL:", bad)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "supabase/schema.sql")
