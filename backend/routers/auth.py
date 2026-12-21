"""Kimlik doğrulama (giriş ve kayıt) uç noktaları."""
from fastapi import APIRouter, HTTPException
import pymssql
from auth import (
    check_login_rate_limit,
    clear_login_attempts,
    create_token,
    hash_password,
    record_failed_login,
    validate_password_strength,
    validate_tc_kimlik,
    verify_password,
)
from db import execute_write, run_query
from models import GirisIstegi, GirisYanit, KayitIstegi, MesajYanit

router = APIRouter(prefix="/auth", tags=["Kimlik Doğrulama"])


@router.post("/login", response_model=GirisYanit)
def giris_yap(veri: GirisIstegi):
    """T.C. Kimlik No ve şifre ile giriş yapar, 24 saat geçerli imzalı Bearer Token döndürür."""
    tc = veri.tc_kimlik_no.strip()
    check_login_rate_limit(tc)

    rows = run_query(
        """
        SELECT k.KullaniciId, k.TcKimlikNo, k.Ad, k.Soyad, k.SifreHash, r.RolAdi
        FROM dbo.Kullanicilar k
        JOIN dbo.Roller r ON k.RolId = r.RolId
        WHERE k.TcKimlikNo = %s
        """,
        (tc,),
    )
    if not rows:
        record_failed_login(tc)
        raise HTTPException(status_code=401, detail="T.C. Kimlik Numarası veya şifre hatalı.")

    u = rows[0]
    ok, needs_upgrade = verify_password(veri.sifre.strip(), u["SifreHash"])
    if not ok:
        record_failed_login(tc)
        raise HTTPException(status_code=401, detail="T.C. Kimlik Numarası veya şifre hatalı.")

    clear_login_attempts(tc)
    if needs_upgrade:
        execute_write(
            "UPDATE dbo.Kullanicilar SET SifreHash = %s WHERE KullaniciId = %s",
            (hash_password(veri.sifre.strip()), u["KullaniciId"]),
        )

    rol_norm = "Yönetici" if "yönetici" in u["RolAdi"].lower() or "admin" in u["RolAdi"].lower() else "Hasta"
    ad_soyad = f"{u['Ad']} {u['Soyad']}"
    token = create_token({"uid": u["KullaniciId"], "rol": rol_norm, "ad_soyad": ad_soyad})
    return GirisYanit(token=token, kullanici_id=u["KullaniciId"], ad_soyad=ad_soyad, rol=rol_norm)


@router.post("/register", response_model=MesajYanit)
def kayit_ol(veri: KayitIstegi):
    """Yeni hasta kaydı oluşturur; T.C. algoritması, e-posta formatı ve şifre gücü doğrulanır."""
    tc = veri.tc_kimlik_no.strip()
    if not validate_tc_kimlik(tc):
        raise HTTPException(status_code=400, detail="Geçersiz T.C. Kimlik Numarası (10. ve 11. hane kuralı sağlanmıyor).")
    validate_password_strength(veri.sifre)

    hasta_rol = run_query("SELECT TOP 1 RolId FROM dbo.Roller WHERE LOWER(RolAdi) = N'hasta'")
    rol_id = hasta_rol[0]["RolId"] if hasta_rol else 1

    try:
        execute_write(
            """
            INSERT INTO dbo.Kullanicilar (RolId, TcKimlikNo, Ad, Soyad, Email, SifreHash, Telefon)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                rol_id,
                tc,
                veri.ad.strip(),
                veri.soyad.strip(),
                str(veri.email).strip().lower(),
                hash_password(veri.sifre.strip()),
                veri.telefon.strip(),
            ),
        )
        return MesajYanit(mesaj="Kaydınız güvenle oluşturuldu! Şimdi giriş yapabilirsiniz.")
    except pymssql.IntegrityError:
        raise HTTPException(status_code=400, detail="Bu T.C. Kimlik No veya E-posta zaten kayıtlı.")
