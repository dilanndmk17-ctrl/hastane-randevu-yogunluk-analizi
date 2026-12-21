"""İl, ilçe, hastane, klinik ve doktor dolu saatleri seçim listeleri."""
from typing import Any, Optional
from fastapi import APIRouter, Query
from db import run_query
from utils import default_tarih

router = APIRouter(tags=["Seçim Listeleri"])


@router.get("/sehirler", response_model=list[dict[str, Any]])
def sehirleri_getir():
    """Türkiye'nin 81 ilini bölge ve koordinat bilgileriyle döndürür."""
    return run_query(
        """
        SELECT s.SehirId, s.SehirAdi, b.BolgeAdi AS Bolge, s.Enlem, s.Boylam
        FROM dbo.Sehirler s
        JOIN dbo.Bolgeler b ON s.BolgeId = b.BolgeId
        ORDER BY s.SehirId
        """
    )


@router.get("/ilceler/{sehir_id}", response_model=list[dict[str, Any]])
def ilceleri_getir(sehir_id: int):
    """Seçilen ile ait ilçeleri (UNIQUE kısıtı sayesinde tekrarsız) döndürür."""
    return run_query(
        "SELECT IlceId, IlceAdi FROM dbo.Ilceler WHERE SehirId = %s ORDER BY IlceAdi",
        (sehir_id,),
    )


@router.get("/hastaneler/{ilce_id}", response_model=list[dict[str, Any]])
def hastaneleri_getir(ilce_id: int):
    """Seçilen ilçedeki aktif hastaneleri (UNIQUE kısıtı sayesinde tekrarsız) döndürür."""
    return run_query(
        """
        SELECT HastaneId, HastaneAdi, Adres, Telefon, Enlem, Boylam
        FROM dbo.Hastaneler
        WHERE IlceId = %s AND AktifMi = 1
        ORDER BY HastaneAdi
        """,
        (ilce_id,),
    )


@router.get("/klinikler", response_model=list[dict[str, Any]])
def klinikleri_getir():
    """Sistemdeki tüm poliklinik/klinik türlerini ortalama muayene süresiyle döndürür."""
    return run_query(
        "SELECT KlinikId, KlinikAdi, OrtSure AS OrtMuayeneSuresiDk FROM dbo.Klinikler ORDER BY KlinikAdi"
    )


@router.get("/doktorlar/{doktor_id}/dolu-saatler", response_model=list[str])
def doktor_dolu_saatler(doktor_id: int, tarih: Optional[str] = Query(default=None)):
    """Seçilen hekimin belirtilen tarihteki iptal edilmemiş (dolu) randevu saatlerini HH:MM olarak döndürür."""
    secili_tarih = default_tarih(tarih)
    rows = run_query(
        """
        SELECT CONVERT(VARCHAR(5), ResmiSaat, 108) AS Saat
        FROM dbo.Randevular
        WHERE DoktorId = %s AND RandevuTarihi = %s AND Durum <> N'Iptal'
        ORDER BY ResmiSaat
        """,
        (doktor_id, secili_tarih),
    )
    return [r["Saat"] for r in rows]
