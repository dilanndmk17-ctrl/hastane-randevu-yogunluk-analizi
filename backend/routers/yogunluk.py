"""Tarih bazlı ilçe, doktor, saatlik yoğunluk ve akıllı öneri uç noktaları."""
from typing import Any, Optional
from fastapi import APIRouter, Query
from db import run_query
from models import OneriYanit
from utils import default_tarih, hesapla_oneri_skoru, mesafe_km

router = APIRouter(tags=["Yoğunluk & Akıllı Öneri"])


def doktor_yogunluk_sorgula(
    secili_tarih: str,
    sadece_aktif: bool = True,
    sehir_id: Optional[int] = None,
    klinik_id: Optional[int] = None,
) -> list[dict]:
    where_clauses = []
    params: list[Any] = [secili_tarih]
    if sadece_aktif:
        where_clauses.append("AktifMi = 1 AND HastaneAktifMi = 1")
    if sehir_id is not None:
        where_clauses.append("SehirId = %s")
        params.append(sehir_id)
    if klinik_id is not None:
        where_clauses.append("KlinikId = %s")
        params.append(klinik_id)

    where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""
    return run_query(
        f"SELECT * FROM dbo.fn_DoktorYogunluk(%s) {where_sql} ORDER BY DolulukYuzdesi DESC",
        tuple(params),
    )


@router.get("/yogunluk/iller", response_model=list[dict[str, Any]])
def il_yogunluklari():
    """Bugünkü il bazlı toplam kapasite ve doluluk özetini döndürür."""
    return run_query("SELECT * FROM dbo.vw_IlYogunluk ORDER BY DolulukYuzdesi DESC, SehirAdi")


@router.get("/yogunluk/ilceler/{sehir_id}", response_model=list[dict[str, Any]])
def ilce_yogunluklari(sehir_id: int, tarih: Optional[str] = Query(default=None)):
    """Seçilen ildeki ilçelerin belirtilen tarihteki gerçek kapasiteye dayalı yoğunluklarını döndürür."""
    return run_query(
        "SELECT * FROM dbo.fn_IlceYogunluk(%s) WHERE SehirId = %s ORDER BY DolulukYuzdesi DESC, IlceAdi",
        (default_tarih(tarih), sehir_id),
    )


@router.get("/yogunluk/doktorlar", response_model=list[dict[str, Any]])
def doktor_yogunluklari(
    tarih: Optional[str] = Query(default=None),
    sehir_id: Optional[int] = Query(default=None),
):
    """Aktif hekimlerin belirtilen tarihteki Pol-1/2/3 doluluk, tedavi süresi ve sapma verilerini döndürür."""
    return doktor_yogunluk_sorgula(default_tarih(tarih), sadece_aktif=True, sehir_id=sehir_id)


@router.get("/yogunluk/saatlik/{klinik_id}", response_model=list[dict[str, Any]])
def saatlik_yogunluk(klinik_id: int, tarih: Optional[str] = Query(default=None)):
    """Seçilen kliniğin sabah/öğle/öğleden sonra saat dilimlerine göre randevu dağılımını döndürür."""
    return run_query(
        """
        SELECT
            k.KlinikId,
            k.KlinikAdi,
            CASE
                WHEN DATEPART(HOUR, r.ResmiSaat) < 11 THEN N'09:00 - 11:00 (Sabah)'
                WHEN DATEPART(HOUR, r.ResmiSaat) < 13 THEN N'11:00 - 13:00 (Öğle)'
                ELSE N'13:30 - 16:30 (Öğleden Sonra)'
            END AS SaatDilimi,
            COUNT(r.RandevuId) AS RandevuSayisi
        FROM dbo.Randevular r
        JOIN dbo.Doktorlar d ON r.DoktorId = d.DoktorId AND d.AktifMi = 1
        JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
        JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
        WHERE r.Durum <> N'Iptal' AND k.KlinikId = %s AND r.RandevuTarihi = %s
        GROUP BY k.KlinikId, k.KlinikAdi,
            CASE
                WHEN DATEPART(HOUR, r.ResmiSaat) < 11 THEN N'09:00 - 11:00 (Sabah)'
                WHEN DATEPART(HOUR, r.ResmiSaat) < 13 THEN N'11:00 - 13:00 (Öğle)'
                ELSE N'13:30 - 16:30 (Öğleden Sonra)'
            END
        ORDER BY SaatDilimi
        """,
        (klinik_id, default_tarih(tarih)),
    )


@router.get("/oneri/{sehir_id}/{klinik_id}", response_model=OneriYanit)
def akilli_oneri(
    sehir_id: int,
    klinik_id: int,
    tarih: Optional[str] = Query(default=None),
    lat: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
):
    """Seçilen il ve klinikte yalnızca aktif hekimler arasından doluluk + mesafe + gecikme skoruna göre en uygun hekimi önerir."""
    rows = doktor_yogunluk_sorgula(default_tarih(tarih), sadece_aktif=True, sehir_id=sehir_id, klinik_id=klinik_id)
    if not rows:
        return OneriYanit(oneri=None)

    user_has_coords = lat is not None and lon is not None
    for row in rows:
        ref_lat = lat if user_has_coords else row.get("SehirEnlem")
        ref_lon = lon if user_has_coords else row.get("SehirBoylam")
        row["MesafeKm"] = mesafe_km(ref_lat, ref_lon, row.get("HastaneEnlem"), row.get("HastaneBoylam"))
        row["MesafeKaynagi"] = "Konumunuzdan" if user_has_coords else "İl merkezinden"
        row["OneriSkoru"] = hesapla_oneri_skoru(
            row["DolulukYuzdesi"], row["MesafeKm"], row.get("ResmiSaattenFarkDk")
        )

    rows.sort(key=lambda x: x["OneriSkoru"])
    return OneriYanit(oneri=rows[0])
