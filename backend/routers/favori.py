"""Kullanıcı favori hekim uç noktaları (veritabanında Favoriler tablosunda saklanır)."""
from typing import Any
from fastapi import APIRouter, Depends, HTTPException
import pymssql
from auth import require_auth
from db import execute_write, run_query
from models import MesajYanit

router = APIRouter(prefix="/favoriler", tags=["Favoriler"])


@router.get("", response_model=list[dict[str, Any]])
def favorileri_getir(user: dict = Depends(require_auth)):
    """Giriş yapmış kullanıcının favori hekimlerini döndürür."""
    return run_query(
        """
        SELECT f.FavoriId, f.DoktorId, f.EklenmeTarihi,
               d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
               d.MuayeneYeri, h.HastaneAdi, k.KlinikAdi
        FROM dbo.Favoriler f
        JOIN dbo.Doktorlar d ON f.DoktorId = d.DoktorId
        JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
        JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
        JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
        WHERE f.KullaniciId = %s
        ORDER BY f.EklenmeTarihi DESC
        """,
        (user["uid"],),
    )


@router.post("/{doktor_id}", response_model=MesajYanit)
def favori_ekle(doktor_id: int, user: dict = Depends(require_auth)):
    """Belirtilen hekimi kullanıcının favorilerine ekler."""
    exists = run_query("SELECT 1 AS Ok FROM dbo.Doktorlar WHERE DoktorId = %s", (doktor_id,))
    if not exists:
        raise HTTPException(status_code=404, detail="Hekim bulunamadı.")
    try:
        execute_write(
            "INSERT INTO dbo.Favoriler (KullaniciId, DoktorId) VALUES (%s, %s)",
            (user["uid"], doktor_id),
        )
    except pymssql.IntegrityError:
        return MesajYanit(mesaj="Bu hekim zaten favorilerinizde.")
    return MesajYanit(mesaj="Hekim favorilerinize eklendi.")


@router.delete("/{doktor_id}", response_model=MesajYanit)
def favori_sil(doktor_id: int, user: dict = Depends(require_auth)):
    """Belirtilen hekimi kullanıcının favorilerinden çıkarır."""
    execute_write(
        "DELETE FROM dbo.Favoriler WHERE KullaniciId = %s AND DoktorId = %s",
        (user["uid"], doktor_id),
    )
    return MesajYanit(mesaj="Hekim favorilerinizden çıkarıldı.")
