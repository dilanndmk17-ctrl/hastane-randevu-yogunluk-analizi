"""Veritabanı bağlantı yardımcıları ve .env yükleyici."""
from contextlib import contextmanager
import os
from pathlib import Path
from fastapi import HTTPException
import pymssql


def load_env_file() -> None:
    env_path = Path(__file__).resolve().parent / ".env"
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


load_env_file()


def get_connection():
    password = os.getenv("MSSQL_PASSWORD")
    if not password:
        raise HTTPException(
            status_code=500,
            detail="MSSQL_PASSWORD tanımlı değil. backend/.env.example dosyasını backend/.env olarak kopyalayıp ayarlayın.",
        )
    try:
        return pymssql.connect(
            server=os.getenv("MSSQL_HOST", "127.0.0.1"),
            port=int(os.getenv("MSSQL_PORT", "1433")),
            user=os.getenv("MSSQL_USER", "sa"),
            password=password,
            database=os.getenv("MSSQL_DB", "HastaneRandevuDB"),
            as_dict=True,
        )
    except pymssql.Error as exc:
        raise HTTPException(status_code=503, detail=f"Veritabanına bağlanılamadı: {exc}")


@contextmanager
def db_cursor(commit: bool = False):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        yield cursor
        if commit:
            conn.commit()
    except HTTPException:
        if commit:
            conn.rollback()
        raise
    except pymssql.IntegrityError:
        if commit:
            conn.rollback()
        raise
    except pymssql.Error as exc:
        if commit:
            conn.rollback()
        raise HTTPException(status_code=500, detail=f"Veritabanı sorgu hatası: {exc}")
    finally:
        conn.close()


def run_query(sql: str, params: tuple = ()) -> list[dict]:
    with db_cursor(commit=False) as cursor:
        cursor.execute(sql, params)
        return cursor.fetchall()


def execute_write(sql: str, params: tuple = ()) -> int:
    with db_cursor(commit=True) as cursor:
        cursor.execute(sql, params)
        return cursor.rowcount
