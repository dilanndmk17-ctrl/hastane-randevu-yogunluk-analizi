"""Randevu oluşturma, listeleme ve iptal uç noktaları (iş kuralları + sahiplik kontrolü)."""
from datetime import date, timedelta
from typing import Any
from fastapi import APIRouter, Depends, HTTPException
import pymssql
from auth import require_auth
from db import execute_write, run_query
from models import MesajYanit, RandevuOlustur
from utils import TIME_SLOTS, parse_iso_date

router = APIRouter(prefix="/randevular", tags=["Randevular"])


def _hasta_randevulari_getir(hasta_id: int) -> list[dict]:
    return run_query(
        """
        SELECT TOP 30
            r.RandevuId, r.RandevuTarihi,
            CONVERT(VARCHAR(5), r.ResmiSaat, 108) AS ResmiSaat,
            r.Durum,
            d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
            d.MuayeneYeri, h.HastaneAdi, k.KlinikAdi,
            ISNULL(sap.OrtSapmaDk, 0) AS OrtSapmaDk
        FROM dbo.Randevular r
        JOIN dbo.Doktorlar d ON r.DoktorId = d.DoktorId
        JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
        JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
        JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
        LEFT JOIN (
            SELECT DoktorId, RandevuTarihi, AVG(DATEDIFF(MINUTE, ResmiSaat, GercekAlinmaSaati)) AS OrtSapmaDk
            FROM dbo.Randevular
            WHERE Durum <> N'Iptal' AND GercekAlinmaSaati IS NOT NULL
            GROUP BY DoktorId, RandevuTarihi
        ) sap ON d.DoktorId = sap.DoktorId AND r.RandevuTarihi = sap.RandevuTarihi
        WHERE r.HastaId = %s
        ORDER BY r.RandevuId DESC
        """,
        (hasta_id,),
    )


@router.post("", response_model=MesajYanit)
def randevu_olustur(veri: RandevuOlustur, user: dict = Depends(require_auth)):
    """Tarih aralığı, saat dilimi, aktif hekim/hastane, günlük kapasite ve aynı gün aynı klinik kuralını doğrulayarak randevu oluşturur."""
    try:
        hedef_tarih = parse_iso_date(veri.randevu_tarihi)
    except ValueError:
        raise HTTPException(status_code=400, detail="Geçersiz tarih formatı. YYYY-MM-DD olmalıdır.")

    bugun = date.today()
    if hedef_tarih < bugun:
        raise HTTPException(status_code=400, detail="Geçmiş bir tarihe randevu alınamaz.")
    if hedef_tarih > bugun + timedelta(days=15):
        raise HTTPException(status_code=400, detail="En fazla 15 gün sonrası için randevu alınabilir.")

    saat = veri.resmi_saat.strip()
    if saat not in TIME_SLOTS:
        raise HTTPException(status_code=400, detail="Geçersiz saat dilimi. Lütfen 09:00-11:30 veya 13:00-16:30 aralığından seçin.")

    doc_rows = run_query(
        """
        SELECT d.DoktorId, d.AktifMi AS DoktorAktifMi, d.GunlukKapasite,
               h.AktifMi AS HastaneAktifMi, hk.KlinikId
        FROM dbo.Doktorlar d
        JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
        JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
        WHERE d.DoktorId = %s
        """,
        (veri.doktor_id,),
    )
    if not doc_rows:
        raise HTTPException(status_code=404, detail="Seçilen hekim bulunamadı.")
    doc = doc_rows[0]
    if not doc["HastaneAktifMi"]:
        raise HTTPException(status_code=400, detail="Seçilen hastane şu an pasif durumda, randevu alınamaz.")
    if not doc["DoktorAktifMi"]:
        raise HTTPException(status_code=400, detail="Bu hekim şu an izinli/pasif durumda, randevu alınamaz.")

    # Aynı hasta aynı gün aynı klinikte ikinci aktif randevu alamasın
    ayni_klinik = run_query(
        """
        SELECT COUNT(*) AS Cnt
        FROM dbo.Randevular r
        JOIN dbo.Doktorlar d ON r.DoktorId = d.DoktorId
        JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
        WHERE r.HastaId = %s AND r.RandevuTarihi = %s AND hk.KlinikId = %s AND r.Durum = N'Aktif'
        """,
        (user["uid"], hedef_tarih.isoformat(), doc["KlinikId"]),
    )[0]["Cnt"]
    if ayni_klinik > 0:
        raise HTTPException(status_code=400, detail="Aynı gün aynı klinikte zaten aktif bir randevunuz bulunuyor.")

    # Günlük kapasite kontrolü (iptal edilmemiş tüm randevular kapasiteden sayılır)
    dolu_sayisi = run_query(
        """
        SELECT COUNT(*) AS Cnt
        FROM dbo.Randevular
        WHERE DoktorId = %s AND RandevuTarihi = %s AND Durum <> N'Iptal'
        """,
        (veri.doktor_id, hedef_tarih.isoformat()),
    )[0]["Cnt"]
    if dolu_sayisi >= doc["GunlukKapasite"]:
        raise HTTPException(status_code=400, detail="Hekimin bu günkü kapasitesi dolu.")

    try:
        execute_write(
            """
            INSERT INTO dbo.Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, Durum)
            VALUES (%s, %s, %s, %s, N'Aktif')
            """,
            (user["uid"], veri.doktor_id, hedef_tarih.isoformat(), saat),
        )
        return MesajYanit(mesaj="Randevunuz başarıyla oluşturuldu!")
    except pymssql.IntegrityError:
        raise HTTPException(status_code=400, detail="Bu doktorun seçilen tarih ve saatinde zaten aktif bir randevusu var!")


@router.get("/benim", response_model=list[dict[str, Any]])
def kendi_randevularim(user: dict = Depends(require_auth)):
    """Giriş yapmış hastanın kendi aktif, tamamlanan ve iptal edilmiş randevularını döndürür."""
    return _hasta_randevulari_getir(user["uid"])


@router.get("/hasta/{hasta_id}", response_model=list[dict[str, Any]])
def hasta_randevulari(hasta_id: int, user: dict = Depends(require_auth)):
    """Hastanın randevularını döndürür (sadece kendi hesabı veya Yönetici erişebilir)."""
    if user["uid"] != hasta_id and user["rol"] != "Yönetici":
        raise HTTPException(status_code=403, detail="Başka bir hastanın randevularını görüntüleyemezsiniz.")
    return _hasta_randevulari_getir(hasta_id)


@router.patch("/{randevu_id}/iptal", response_model=MesajYanit)
def randevu_iptal(randevu_id: int, user: dict = Depends(require_auth)):
    """Yalnızca 'Aktif' durumundaki randevuyu (sahiplik veya Yönetici yetkisiyle) iptal eder."""
    rows = run_query("SELECT HastaId, Durum FROM dbo.Randevular WHERE RandevuId = %s", (randevu_id,))
    if not rows:
        raise HTTPException(status_code=404, detail="Randevu bulunamadı.")
    if rows[0]["HastaId"] != user["uid"] and user["rol"] != "Yönetici":
        raise HTTPException(status_code=403, detail="Yalnızca kendi randevunuzu iptal edebilirsiniz.")
    if rows[0]["Durum"] != "Aktif":
        raise HTTPException(status_code=400, detail=f"'{rows[0]['Durum']}' durumundaki randevu iptal edilemez.")

    execute_write("UPDATE dbo.Randevular SET Durum = N'Iptal' WHERE RandevuId = %s", (randevu_id,))
    return MesajYanit(mesaj="Randevu iptal edildi, yoğunluk otomatik güncellendi!")
