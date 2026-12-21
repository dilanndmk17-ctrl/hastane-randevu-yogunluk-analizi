"""Kimlik doğrulama, PBKDF2 şifre hashleme, Bearer token, TC kontrolü ve giriş hız sınırlaması."""
import base64
import hashlib
import hmac
import json
import logging
import os
import secrets
import time
from typing import Optional
from fastapi import Depends, Header, HTTPException
from db import load_env_file

load_env_file()
logger = logging.getLogger("hastane.auth")

_env_secret = os.getenv("AUTH_SECRET")
if not _env_secret:
    logger.warning(
        "UYARI: AUTH_SECRET ortam değişkeni tanımlı değil! Geçici rastgele anahtar üretildi; "
        "sunucu her yeniden başlatıldığında mevcut oturum token'ları geçersiz olacaktır."
    )
    AUTH_SECRET = secrets.token_hex(32)
else:
    AUTH_SECRET = _env_secret

TOKEN_TTL_SECONDS = 60 * 60 * 24  # 24 saat

# Bellek içi giriş deneme limiti: aynı T.C. için 5 hatalı denemede 5 dk bekleme
MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_SECONDS = 5 * 60
_login_attempts: dict[str, dict] = {}


def check_login_rate_limit(tc: str) -> None:
    rec = _login_attempts.get(tc)
    if not rec:
        return
    now = time.time()
    locked_until = rec.get("locked_until", 0)
    if locked_until > now:
        kalan_sn = int(locked_until - now)
        raise HTTPException(
            status_code=429,
            detail=f"Çok fazla hatalı giriş denemesi. Lütfen {kalan_sn} saniye sonra tekrar deneyin.",
        )


def record_failed_login(tc: str) -> None:
    now = time.time()
    rec = _login_attempts.get(tc, {"count": 0, "locked_until": 0})
    if rec.get("locked_until", 0) <= now and rec["count"] >= MAX_LOGIN_ATTEMPTS:
        rec["count"] = 0
    rec["count"] += 1
    if rec["count"] >= MAX_LOGIN_ATTEMPTS:
        rec["locked_until"] = now + LOCKOUT_SECONDS
    _login_attempts[tc] = rec


def clear_login_attempts(tc: str) -> None:
    _login_attempts.pop(tc, None)


def validate_tc_kimlik(tc: str) -> bool:
    """T.C. Kimlik Numarası 11 hane, ilk hane 0 olamaz, 10. ve 11. hane algoritma kontrolü."""
    tc = tc.strip()
    if len(tc) != 11 or not tc.isdigit() or tc[0] == "0":
        return False
    digits = [int(c) for c in tc]
    odd_sum = sum(digits[0:9:2])
    even_sum = sum(digits[1:8:2])
    d10 = ((odd_sum * 7) - even_sum) % 10
    d11 = sum(digits[:10]) % 10
    return digits[9] == d10 and digits[10] == d11


def validate_password_strength(password: str) -> None:
    pwd = password.strip()
    has_letter = any(ch.isalpha() for ch in pwd)
    has_digit = any(ch.isdigit() for ch in pwd)
    if len(pwd) < 8 or not has_letter or not has_digit:
        raise HTTPException(
            status_code=400,
            detail="Şifre en az 8 karakter olmalı ve en az bir harf ile bir rakam içermelidir.",
        )


def hash_password(plain_password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), bytes.fromhex(salt), 120_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def verify_password(plain_password: str, stored_hash: str) -> tuple[bool, bool]:
    """(eslesti_mi, yeniden_hashlenmeli_mi) döndürür."""
    if not stored_hash:
        return False, False
    if stored_hash.startswith("pbkdf2_sha256$"):
        parts = stored_hash.split("$")
        if len(parts) != 3:
            return False, False
        _, salt_hex, expected_hex = parts
        dk = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), bytes.fromhex(salt_hex), 120_000)
        return hmac.compare_digest(dk.hex(), expected_hex), False
    # Geriye dönük geçici uyumluluk: eski HASH_1234 / düz metin kayıtları ilk başarılı girişte PBKDF2'ye yükseltilir.
    legacy_ok = stored_hash in (plain_password, f"HASH_{plain_password}", f"HASH_{plain_password.upper()}")
    return legacy_ok, legacy_ok


def create_token(payload: dict) -> str:
    body = {**payload, "exp": int(time.time()) + TOKEN_TTL_SECONDS}
    b64 = base64.urlsafe_b64encode(json.dumps(body, ensure_ascii=False).encode("utf-8")).decode("ascii")
    sig = hmac.new(AUTH_SECRET.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def decode_token(token: str) -> dict:
    try:
        b64, sig = token.split(".", 1)
    except ValueError:
        raise HTTPException(status_code=401, detail="Geçersiz oturum anahtarı.")
    expected = hmac.new(AUTH_SECRET.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise HTTPException(status_code=401, detail="Oturum imzası doğrulanamadı.")
    data = json.loads(base64.urlsafe_b64decode(b64.encode("ascii")).decode("utf-8"))
    if data.get("exp", 0) < int(time.time()):
        raise HTTPException(status_code=401, detail="Oturum süreniz doldu, lütfen tekrar giriş yapın.")
    return data


def require_auth(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Bu işlem için giriş yapmanız gerekiyor.")
    return decode_token(authorization.split(" ", 1)[1].strip())


def require_admin(user: dict = Depends(require_auth)) -> dict:
    if user.get("rol") != "Yönetici":
        raise HTTPException(status_code=403, detail="Bu işlem yalnızca Yönetici yetkisiyle yapılabilir.")
    return user
