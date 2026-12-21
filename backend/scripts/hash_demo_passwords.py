"""Eski HASH_1234 / HASH_ADMIN veya düz metin şifre kayıtlarını gerçek PBKDF2-SHA256 hash'ine dönüştürür."""
import hashlib
import os
from pathlib import Path
import secrets
import pymssql


def load_env():
    env_path = Path(__file__).resolve().parents[1] / ".env"
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def hash_password(plain: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", plain.encode("utf-8"), bytes.fromhex(salt), 120_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def main():
    load_env()
    conn = pymssql.connect(
        server=os.getenv("MSSQL_HOST", "127.0.0.1"),
        port=int(os.getenv("MSSQL_PORT", "1433")),
        user=os.getenv("MSSQL_USER", "sa"),
        password=os.environ["MSSQL_PASSWORD"],
        database=os.getenv("MSSQL_DB", "HastaneRandevuDB"),
        as_dict=True,
    )
    updated = 0
    try:
        cur = conn.cursor()
        cur.execute("SELECT KullaniciId, SifreHash FROM dbo.Kullanicilar")
        rows = cur.fetchall()
        for row in rows:
            s = row["SifreHash"] or ""
            if s.startswith("pbkdf2_sha256$"):
                continue
            plain = s[5:] if s.startswith("HASH_") else s
            cur.execute(
                "UPDATE dbo.Kullanicilar SET SifreHash = %s WHERE KullaniciId = %s",
                (hash_password(plain), row["KullaniciId"]),
            )
            updated += 1
        conn.commit()
    finally:
        conn.close()
    print(f"Güncellenen kullanıcı şifresi sayısı: {updated}")


if __name__ == "__main__":
    main()
