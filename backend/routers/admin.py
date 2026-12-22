"""Yönetici paneli operasyon özeti, yük dengeleme ve veri yönetimi uç noktaları."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
import pymssql
from auth import require_admin
from db import execute_write, run_query
from models import AdminOzetYanit, MesajYanit, YeniDoktor, YeniHastane, YeniHastaneKlinik
from routers.yogunluk import doktor_yogunluk_sorgula
from utils import default_tarih

router = APIRouter(prefix="/admin", tags=["Yönetici Paneli"])

@router.get("/ozet", response_model=AdminOzetYanit)
def admin_ozet(
    tarih: Optional[str] = Query(default=None, description="YYYY-MM-DD rapor tarihi (varsayılan: bugün)"),
    sehir_id: Optional[int] = Query(default=None, description="Opsiyonel il filtresi (boşsa tüm iller)"),
    limit: int = Query(default=30, ge=1, le=200, description="Listelenecek maksimum hekim sayısı"),
    _admin: dict = Depends(require_admin),
):
    """Seçilen tarih ve opsiyonel il için günlük operasyon özeti, hekim durumları ve akıllı yük dengeleme uyarılarını döndürür."""
    secili_tarih = default_tarih(tarih)
    if sehir_id is not None:
        bugun = run_query(
            """
            SELECT
                ISNULL(SUM(CASE WHEN r.Durum = N'Tamamlandi' THEN 1 ELSE 0 END), 0) AS GelenHasta,
                ISNULL(SUM(CASE WHEN r.Durum = N'Aktif' THEN 1 ELSE 0 END), 0) AS BekleyenHasta,
                ISNULL(SUM(CASE WHEN r.Durum = N'Iptal' THEN 1 ELSE 0 END), 0) AS GelmeyenIptal,
                ISNULL(SUM(DATEDIFF(MINUTE, r.GercekAlinmaSaati, r.MuayeneBitisSaati)), 0) AS ToplamMuayeneDk,
                ISNULL(AVG(DATEDIFF(MINUTE, r.GercekAlinmaSaati, r.MuayeneBitisSaati)), 0) AS OrtMuayeneDk
            FROM dbo.Randevular r
            JOIN dbo.Doktorlar d ON r.DoktorId = d.DoktorId
            JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
            JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
            JOIN dbo.Ilceler i ON h.IlceId = i.IlceId
            WHERE r.RandevuTarihi = %s AND i.SehirId = %s
            """,
            (secili_tarih, sehir_id),
        )[0]
    else:
        bugun = run_query(
            """
            SELECT
                ISNULL(SUM(CASE WHEN Durum = N'Tamamlandi' THEN 1 ELSE 0 END), 0) AS GelenHasta,
                ISNULL(SUM(CASE WHEN Durum = N'Aktif' THEN 1 ELSE 0 END), 0) AS BekleyenHasta,
                ISNULL(SUM(CASE WHEN Durum = N'Iptal' THEN 1 ELSE 0 END), 0) AS GelmeyenIptal,
                ISNULL(SUM(DATEDIFF(MINUTE, GercekAlinmaSaati, MuayeneBitisSaati)), 0) AS ToplamMuayeneDk,
                ISNULL(AVG(DATEDIFF(MINUTE, GercekAlinmaSaati, MuayeneBitisSaati)), 0) AS OrtMuayeneDk
            FROM dbo.Randevular
            WHERE RandevuTarihi = %s
            """,
            (secili_tarih,),
        )[0]

    bugun["Tarih"] = secili_tarih
    bugun["ToplamMuayeneSaat"] = round((bugun["ToplamMuayeneDk"] or 0) / 60.0, 1)

    sehir_ozetleri = run_query(
        """
        SELECT
            SehirId,
            SehirAdi,
            SUM(ToplamKapasite) AS Kap,
            SUM(ToplamRandevu) AS Rnd,
            CASE WHEN SUM(ToplamKapasite) = 0 THEN 0 ELSE (SUM(ToplamRandevu) * 100) / SUM(ToplamKapasite) END AS DolulukYuzdesi
        FROM dbo.fn_IlceYogunluk(%s)
        GROUP BY SehirId, SehirAdi
        HAVING SUM(ToplamKapasite) > 0
        ORDER BY DolulukYuzdesi DESC, SehirAdi
        """,
        (secili_tarih,),
    )
    turkiye_uc = {
        "en_yogun": sehir_ozetleri[0] if sehir_ozetleri else None,
        "en_sakin": sehir_ozetleri[-1] if sehir_ozetleri else None,
    }

    if sehir_id is not None:
        bugunku_randevular = run_query(
            """
            SELECT TOP 60
                r.RandevuId,
                u.Ad + N' ' + u.Soyad AS HastaAdi,
                CONVERT(VARCHAR(5), r.ResmiSaat, 108) AS ResmiSaat,
                r.Durum,
                d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
                d.MuayeneYeri,
                i.IlceAdi,
                h.HastaneAdi,
                k.KlinikAdi
            FROM dbo.Randevular r
            JOIN dbo.Kullanicilar u ON r.HastaId = u.KullaniciId
            JOIN dbo.Doktorlar d ON r.DoktorId = d.DoktorId
            JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
            JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
            JOIN dbo.Ilceler i ON h.IlceId = i.IlceId
            JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
            WHERE r.RandevuTarihi = %s AND i.SehirId = %s AND h.AktifMi = 1
            ORDER BY i.IlceAdi, h.HastaneAdi, k.KlinikAdi,
                     CASE WHEN r.Durum = N'Aktif' THEN 0 WHEN r.Durum = N'Tamamlandi' THEN 1 ELSE 2 END,
                     r.ResmiSaat
            """,
            (secili_tarih, sehir_id),
        )
    else:
        bugunku_randevular = run_query(
            """
            SELECT TOP 60
                r.RandevuId,
                u.Ad + N' ' + u.Soyad AS HastaAdi,
                CONVERT(VARCHAR(5), r.ResmiSaat, 108) AS ResmiSaat,
                r.Durum,
                d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
                d.MuayeneYeri,
                i.IlceAdi,
                h.HastaneAdi,
                k.KlinikAdi
            FROM dbo.Randevular r
            JOIN dbo.Kullanicilar u ON r.HastaId = u.KullaniciId
            JOIN dbo.Doktorlar d ON r.DoktorId = d.DoktorId
            JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
            JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
            JOIN dbo.Ilceler i ON h.IlceId = i.IlceId
            JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
            WHERE r.RandevuTarihi = %s AND h.AktifMi = 1
            ORDER BY i.IlceAdi, h.HastaneAdi, k.KlinikAdi,
                     CASE WHEN r.Durum = N'Aktif' THEN 0 WHEN r.Durum = N'Tamamlandi' THEN 1 ELSE 2 END,
                     r.ResmiSaat
            """,
            (secili_tarih,),
        )

    doktor_durumlari = doktor_yogunluk_sorgula(secili_tarih, sadece_aktif=False, sehir_id=sehir_id)[:limit]

    uyarilar = []
    aktif_doktorlar = [d for d in doktor_durumlari if d.get("AktifMi") and d.get("HastaneAktifMi")]
    for yogun in aktif_doktorlar:
        if (yogun["DolulukYuzdesi"] or 0) >= 80:
            for sakin in aktif_doktorlar:
                if (
                    sakin["HastaneId"] == yogun["HastaneId"]
                    and sakin["KlinikId"] == yogun["KlinikId"]
                    and sakin["DoktorId"] != yogun["DoktorId"]
                    and (sakin["DolulukYuzdesi"] or 0) < 50
                ):
                    uyarilar.append({
                        "baslik": f"{yogun['HastaneAdi']} — {yogun['KlinikAdi']}",
                        "mesaj": f"{yogun['MuayeneYeri']} (%{yogun['DolulukYuzdesi']} Kırmızı) çok yoğun, {sakin['MuayeneYeri']} (%{sakin['DolulukYuzdesi']} Sarı) sakin → Randevuları {sakin['MuayeneYeri']}'e yönlendirin.",
                    })
                    break

    return AdminOzetYanit(
        bugun=bugun,
        turkiye_uc_degerler=turkiye_uc,
        bugunku_randevular=bugunku_randevular,
        doktor_durumlari=doktor_durumlari,
        yuk_dengeleme_uyarilari=uyarilar[:5],
    )

@router.patch("/doktorlar/{doktor_id}/durum", response_model=MesajYanit)
def doktor_durum_degistir(doktor_id: int, _admin: dict = Depends(require_admin)):
    """Hekimin çalışma durumunu (Aktif / İzinli) değiştirir."""
    affected = execute_write(
        "UPDATE dbo.Doktorlar SET AktifMi = CASE WHEN AktifMi = 1 THEN 0 ELSE 1 END WHERE DoktorId = %s",
        (doktor_id,),
    )
    if affected == 0:
        raise HTTPException(status_code=404, detail="Hekim bulunamadı.")
    return MesajYanit(mesaj="Hekim çalışma durumu güncellendi!")

@router.post("/hastaneler", response_model=MesajYanit)
def hastane_ekle(veri: YeniHastane, _admin: dict = Depends(require_admin)):
    """Seçilen ilçeye yeni hastane ekler; koordinat verilmezse ilçenin bağlı olduğu şehrin koordinatını kullanır."""
    ilce_rows = run_query(
        """
        SELECT i.IlceId, s.Enlem, s.Boylam
        FROM dbo.Ilceler i
        JOIN dbo.Sehirler s ON i.SehirId = s.SehirId
        WHERE i.IlceId = %s
        """,
        (veri.ilce_id,),
    )
    if not ilce_rows:
        raise HTTPException(status_code=404, detail="Seçilen ilçe bulunamadı.")

    enlem = veri.enlem if veri.enlem is not None else ilce_rows[0]["Enlem"]
    boylam = veri.boylam if veri.boylam is not None else ilce_rows[0]["Boylam"]

    try:
        execute_write(
            """
            INSERT INTO dbo.Hastaneler (IlceId, HastaneAdi, Adres, Telefon, Enlem, Boylam, AktifMi)
            VALUES (%s, %s, %s, %s, %s, %s, 1)
            """,
            (veri.ilce_id, veri.hastane_adi.strip(), veri.adres.strip(), veri.telefon.strip(), enlem, boylam),
        )
        return MesajYanit(mesaj=f"'{veri.hastane_adi}' veritabanına eklendi!")
    except pymssql.IntegrityError:
        raise HTTPException(status_code=400, detail="Bu ilçede aynı isimde bir hastane zaten kayıtlı.")

@router.get("/hastane-klinikleri", response_model=list[dict[str, Any]])
def hastane_klinikleri_listele(
    ilce_id: Optional[int] = Query(default=None, description="Opsiyonel ilçe filtresi"),
    _admin: dict = Depends(require_admin),
):
    """Hekim ekleme ekranında seçim yapılabilmesi için hastane-klinik eşleşmelerini listeler."""
    if ilce_id is not None:
        return run_query(
            """
            SELECT hk.HastaneKlinikId, h.HastaneId, h.HastaneAdi, k.KlinikId, k.KlinikAdi, h.IlceId
            FROM dbo.Hastane_Klinikleri hk
            JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
            JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
            WHERE h.IlceId = %s AND h.AktifMi = 1
            ORDER BY h.HastaneAdi, k.KlinikAdi
            """,
            (ilce_id,),
        )
    return run_query(
        """
        SELECT TOP 200 hk.HastaneKlinikId, h.HastaneId, h.HastaneAdi, k.KlinikId, k.KlinikAdi, h.IlceId
        FROM dbo.Hastane_Klinikleri hk
        JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
        JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
        WHERE h.AktifMi = 1
        ORDER BY h.HastaneAdi, k.KlinikAdi
        """
    )

@router.post("/hastane-klinikleri", response_model=MesajYanit)
def hastane_klinik_ekle(veri: YeniHastaneKlinik, _admin: dict = Depends(require_admin)):
    """Bir hastaneye yeni bir poliklinik/bölüm bağlar."""
    try:
        execute_write(
            "INSERT INTO dbo.Hastane_Klinikleri (HastaneId, KlinikId) VALUES (%s, %s)",
            (veri.hastane_id, veri.klinik_id),
        )
        return MesajYanit(mesaj="Hastaneye yeni bölüm başarıyla eklendi!")
    except pymssql.IntegrityError:
        raise HTTPException(status_code=400, detail="Bu bölüm seçilen hastanede zaten tanımlı.")

@router.post("/doktorlar", response_model=MesajYanit)
def doktor_ekle(veri: YeniDoktor, _admin: dict = Depends(require_admin)):
    """Seçilen hastane-klinik eşleşmesine yeni hekim ekler."""
    hk_exists = run_query(
        "SELECT 1 AS Ok FROM dbo.Hastane_Klinikleri WHERE HastaneKlinikId = %s",
        (veri.hastane_klinik_id,),
    )
    if not hk_exists:
        raise HTTPException(status_code=404, detail="Seçilen hastane-bölüm eşleşmesi bulunamadı.")

    execute_write(
        """
        INSERT INTO dbo.Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, GunlukKapasite, AktifMi, MuayeneYeri)
        VALUES (%s, %s, %s, %s, %s, 1, %s)
        """,
        (
            veri.hastane_klinik_id,
            veri.unvan.strip(),
            veri.ad.strip(),
            veri.soyad.strip(),
            veri.gunluk_kapasite,
            veri.muayene_yeri.strip(),
        ),
    )
    return MesajYanit(mesaj=f"{veri.unvan} {veri.ad} {veri.soyad} ({veri.muayene_yeri}) eklendi!")
