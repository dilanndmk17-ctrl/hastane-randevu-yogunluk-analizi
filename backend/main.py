import math
import os
import pymssql
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Hastane Randevu ve Yoğunluk Analiz API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_connection():
    return pymssql.connect(
        server=os.getenv("MSSQL_HOST", "127.0.0.1"),
        port=int(os.getenv("MSSQL_PORT", "1433")),
        user=os.getenv("MSSQL_USER", "sa"),
        password=os.getenv("MSSQL_PASSWORD", "StrongPassword!123"),
        database=os.getenv("MSSQL_DB", "HastaneRandevuDB"),
        as_dict=True,
    )


def run_query(sql: str, params: tuple = ()):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, params)
        return cursor.fetchall()
    finally:
        conn.close()


def mesafe_km(lat1, lon1, lat2, lon2):
    if None in (lat1, lon1, lat2, lon2):
        return 2.5
    r = 6371.0
    p1, p2 = math.radians(float(lat1)), math.radians(float(lat2))
    dp = math.radians(float(lat2) - float(lat1))
    dl = math.radians(float(lon2) - float(lon1))
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


class GirisIstegi(BaseModel):
    tc_kimlik_no: str
    sifre: str


class KayitIstegi(BaseModel):
    tc_kimlik_no: str
    ad: str
    soyad: str
    email: str
    sifre: str
    telefon: str = "05000000000"


class RandevuOlustur(BaseModel):
    hasta_id: int
    doktor_id: int
    randevu_tarihi: str
    resmi_saat: str


class YeniHastane(BaseModel):
    ilce_id: int
    hastane_adi: str
    adres: str = "Merkez"
    telefon: str = "0424 000 00 00"


class YeniDoktor(BaseModel):
    hastane_klinik_id: int = 1
    unvan: str = "Uzm. Dr."
    ad: str
    soyad: str
    muayene_yeri: str = "Pol-4"
    gunluk_kapasite: int = 10


@app.get("/")
def ana_sayfa():
    return {"durum": "Aktif", "mesaj": "Hastane Randevu & Yoğunluk API çalışıyor!"}


@app.post("/auth/login")
def giris_yap(veri: GirisIstegi):
    rows = run_query(
        """
        SELECT k.KullaniciId, k.TcKimlikNo, k.Ad, k.Soyad, k.SifreHash, r.rolAdi
        FROM Kullanicilar k
        JOIN roller r ON k.RolId = r.rolId
        WHERE k.TcKimlikNo = %s
        """,
        (veri.tc_kimlik_no.strip(),),
    )
    if not rows:
        raise HTTPException(status_code=401, detail="Bu T.C. Kimlik Numarası ile kayıtlı kullanıcı bulunamadı.")
    u = rows[0]
    sifre_giris = veri.sifre.strip()
    if u["SifreHash"] not in (sifre_giris, f"HASH_{sifre_giris}", f"HASH_{sifre_giris.upper()}"):
        raise HTTPException(status_code=401, detail="Şifre hatalı! (Demo: 1234 veya ADMIN)")
    rol_norm = "Yönetici" if "yönetici" in u["rolAdi"].lower() or "admin" in u["rolAdi"].lower() else "Hasta"
    return {
        "kullanici_id": u["KullaniciId"],
        "ad_soyad": f"{u['Ad']} {u['Soyad']}",
        "rol": rol_norm,
    }


@app.post("/auth/register")
def kayit_ol(veri: KayitIstegi):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO Kullanicilar (RolId, TcKimlikNo, Ad, Soyad, Email, SifreHash, Telefon)
            VALUES (1, %s, %s, %s, %s, %s, %s)
            """,
            (veri.tc_kimlik_no.strip(), veri.ad.strip(), veri.soyad.strip(), veri.email.strip(), veri.sifre.strip(), veri.telefon.strip()),
        )
        conn.commit()
        return {"mesaj": "Kaydınız oluşturuldu! Şimdi giriş yapabilirsiniz."}
    except pymssql.IntegrityError:
        raise HTTPException(status_code=400, detail="Bu T.C. Kimlik No veya E-posta zaten kayıtlı.")
    finally:
        conn.close()


# --- TEKRARSIZ GERÇEK SEÇİM LİSTELERİ ---
@app.get("/sehirler")
def sehirleri_getir():
    return run_query("SELECT SehirId, SehirAdi, Bolge, Enlem, Boylam FROM Sehirler ORDER BY SehirId")


@app.get("/ilceler/{sehir_id}")
def ilceleri_getir(sehir_id: int):
    return run_query(
        "SELECT MIN(IlceId) AS IlceId, IlceAdi FROM Ilceler WHERE SehirId = %s GROUP BY IlceAdi ORDER BY IlceAdi",
        (sehir_id,),
    )


@app.get("/hastaneler/{ilce_id}")
def hastaneleri_getir(ilce_id: int):
    return run_query(
        """
        SELECT MIN(HastaneId) AS HastaneId, HastaneAdi, MAX(Adres) AS Adres,
               MAX(TELEFON) AS TELEFON, MAX(ENLEM) AS ENLEM, MAX(BOYLAM) AS BOYLAM
        FROM HASTANELER
        WHERE IlceId = %s AND AktifMi = 1
        GROUP BY HastaneAdi
        ORDER BY HastaneAdi
        """,
        (ilce_id,),
    )


@app.get("/klinikler")
def klinikleri_getir():
    return run_query("SELECT KlınikId AS KlinikId, KlınikAdi AS KlinikAdi, OTM_SURE AS OrtMuayeneSuresiDk FROM Klınikler ORDER BY KlınikAdi")


# --- YOĞUNLUK ANALİZLERİ ---
@app.get("/yogunluk/ilceler/{sehir_id}")
def ilce_yogunluklari(sehir_id: int):
    return run_query(
        """
        SELECT SehirId, SehirAdi, MIN(IlceId) AS IlceId, IlceAdi,
               SUM(HastaneSayisi) AS HastaneSayisi, SUM(ToplamRandevu) AS ToplamRandevu
        FROM vw_IlceYogunluk
        WHERE SehirId = %s
        GROUP BY SehirId, SehirAdi, IlceAdi
        ORDER BY SUM(ToplamRandevu) DESC
        """,
        (sehir_id,),
    )


@app.get("/yogunluk/doktorlar")
def doktor_yogunluklari():
    return run_query("SELECT * FROM vw_DoktorYogunluk ORDER BY DolulukYuzdesi DESC")


@app.get("/yogunluk/saatlik/{klinik_id}")
def saatlik_yogunluk(klinik_id: int):
    return run_query("SELECT * FROM vw_SaatlikYogunluk WHERE KlınikId = %s ORDER BY SaatDilimi", (klinik_id,))


@app.get("/oneri/{sehir_id}/{klinik_id}")
def akilli_oneri(sehir_id: int, klinik_id: int):
    rows = run_query(
        """
        SELECT * FROM vw_DoktorYogunluk
        WHERE SehirId = %s AND KlınikId = %s
        ORDER BY DolulukYuzdesi ASC, ISNULL(ResmiSaattenFarkDk, 0) ASC
        """,
        (sehir_id, klinik_id),
    )
    if not rows:
        return {"oneri": None}
    best = rows[0]
    best["MesafeKm"] = mesafe_km(best.get("SehirEnlem"), best.get("SehirBoylam"), best.get("HastaneEnlem"), best.get("HastaneBoylam"))
    return {"oneri": best}


# --- RANDEVULARIM, OLUŞTURMA & İPTAL ---
@app.post("/randevular")
def randevu_olustur(veri: RandevuOlustur):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, Durum)
            VALUES (%s, %s, %s, %s, N'Aktif')
            """,
            (veri.hasta_id, veri.doktor_id, veri.randevu_tarihi, veri.resmi_saat),
        )
        conn.commit()
        return {"mesaj": "Randevunuz başarıyla oluşturuldu!"}
    except pymssql.IntegrityError:
        raise HTTPException(status_code=400, detail="Bu doktorun seçilen tarih ve saatinde zaten aktif bir randevusu var!")
    finally:
        conn.close()


@app.get("/randevular/hasta/{hasta_id}")
def hasta_randevulari(hasta_id: int):
    return run_query(
        """
        SELECT TOP 30
            r.RandevuId, r.RandevuTarihi,
            CONVERT(VARCHAR(5), r.ResmiSaat, 108) AS ResmiSaat,
            r.Durum,
            d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
            d.MuayeneYeri, h.HastaneAdi, k.KlınikAdi AS KlinikAdi,
            ISNULL(v.ResmiSaattenFarkDk, 0) AS OrtSapmaDk
        FROM Randevular r
        JOIN Doktorlar d ON r.DoktorId = d.DoktorId
        JOIN Hastane_klınkleri hk ON d.HastaneKlinikId = hk.Hastane_klınkId
        JOIN HASTANELER h ON hk.HastaneId = h.HastaneId
        JOIN Klınikler k ON hk.KlınikId = k.KlınikId
        LEFT JOIN vw_DoktorYogunluk v ON d.DoktorId = v.DoktorId
        WHERE r.HastaId = %s
        ORDER BY r.RandevuId DESC
        """,
        (hasta_id,),
    )


@app.patch("/randevular/{randevu_id}/iptal")
def randevu_iptal(randevu_id: int):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE Randevular SET Durum = N'Iptal' WHERE RandevuId = %s", (randevu_id,))
        conn.commit()
        return {"mesaj": "Randevu iptal edildi, yoğunluk otomatik güncellendi!"}
    finally:
        conn.close()


# --- GELİŞMİŞ YÖNETİCİ PANELİ (GÜNLÜK OPERASYON + DOKTOR DURUMLARI + VERİ EKLEME) ---
@app.get("/admin/ozet")
def admin_ozet():
    bugun = run_query(
        """
        SELECT
            ISNULL(SUM(CASE WHEN Durum = N'Tamamlandi' THEN 1 ELSE 0 END), 0) AS GelenHasta,
            ISNULL(SUM(CASE WHEN Durum = N'Aktif' THEN 1 ELSE 0 END), 0) AS BekleyenHasta,
            ISNULL(SUM(CASE WHEN Durum = N'Iptal' THEN 1 ELSE 0 END), 0) AS GelmeyenIptal,
            ISNULL(SUM(DATEDIFF(MINUTE, GercekAlinmaSaati, MuayeneBitisSaati)), 0) AS ToplamMuayeneDk,
            ISNULL(AVG(DATEDIFF(MINUTE, GercekAlinmaSaati, MuayeneBitisSaati)), 0) AS OrtMuayeneDk
        FROM Randevular
        """
    )[0]
    bugun["ToplamMuayeneSaat"] = round((bugun["ToplamMuayeneDk"] or 0) / 60.0, 1)

    doktor_durumlari = run_query(
        """
        SELECT TOP 15 v.*, d.AktifMi
        FROM vw_DoktorYogunluk v
        JOIN Doktorlar d ON v.DoktorId = d.DoktorId
        WHERE v.SehirId = 23
        ORDER BY v.DolulukYuzdesi DESC
        """
    )

    uyarilar = []
    for yogun in doktor_durumlari:
        if (yogun["DolulukYuzdesi"] or 0) >= 80:
            for sakin in doktor_durumlari:
                if (
                    sakin["HastaneId"] == yogun["HastaneId"]
                    and sakin["KlınikId"] == yogun["KlınikId"]
                    and sakin["DoktorId"] != yogun["DoktorId"]
                    and (sakin["DolulukYuzdesi"] or 0) < 50
                ):
                    uyarilar.append({
                        "baslik": f"{yogun['HastaneAdi']} — {yogun['KlınikAdi']}",
                        "mesaj": f"{yogun['MuayeneYeri']} (%{yogun['DolulukYuzdesi']} Kırmızı) çok yoğun, {sakin['MuayeneYeri']} (%{sakin['DolulukYuzdesi']} Sarı) sakin → Randevuları {sakin['MuayeneYeri']}'e yönlendirin.",
                    })
                    break

    return {
        "bugun": bugun,
        "doktor_durumlari": doktor_durumlari,
        "yuk_dengeleme_uyarilari": uyarilar[:5],
    }


@app.patch("/admin/doktorlar/{doktor_id}/durum")
def doktor_durum_degistir(doktor_id: int):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE Doktorlar SET AktifMi = CASE WHEN AktifMi = 1 THEN 0 ELSE 1 END WHERE DoktorId = %s", (doktor_id,))
        conn.commit()
        return {"mesaj": "Hekim çalışma durumu güncellendi!"}
    finally:
        conn.close()


@app.post("/admin/hastaneler")
def hastane_ekle(veri: YeniHastane):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO HASTANELER (IlceId, HastaneAdi, Adres, TELEFON, ENLEM, BOYLAM, AktifMi)
            VALUES (%s, %s, %s, %s, 38.6748, 39.2225, 1)
            """,
            (veri.ilce_id, veri.hastane_adi, veri.adres, veri.telefon),
        )
        conn.commit()
        return {"mesaj": f"'{veri.hastane_adi}' veritabanına eklendi!"}
    finally:
        conn.close()


@app.post("/admin/doktorlar")
def doktor_ekle(veri: YeniDoktor):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, GunlukKapasite, AktifMi, MuayeneYeri)
            VALUES (%s, %s, %s, %s, %s, 1, %s)
            """,
            (veri.hastane_klinik_id, veri.unvan.strip(), veri.ad.strip(), veri.soyad.strip(), veri.gunluk_kapasite, veri.muayene_yeri.strip()),
        )
        conn.commit()
        return {"mesaj": f"{veri.unvan} {veri.ad} {veri.soyad} ({veri.muayene_yeri}) eklendi!"}
    finally:
        conn.close()