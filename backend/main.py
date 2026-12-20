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


class RandevuOlustur(BaseModel):
    hasta_id: int
    doktor_id: int
    randevu_tarihi: str  # Örn: "2026-12-24"
    resmi_saat: str      # Örn: "14:30"

@app.get("/")
def ana_sayfa():
    return {"durum": "Aktif", "mesaj": "Hastane Randevu & Yoğunluk API çalışıyor!"}

@app.get("/sehirler")
def sehirleri_getir():
    return run_query("SELECT SehirId, SehirAdi, Bolge, Enlem, Boylam FROM Sehirler ORDER BY SehirId")

@app.get("/ilceler/{sehir_id}")
def ilceleri_getir(sehir_id: int):
    return run_query("SELECT IlceId, IlceAdi FROM Ilceler WHERE SehirId = %s ORDER BY IlceAdi", (sehir_id,))

@app.get("/hastaneler/{ilce_id}")
def hastaneleri_getir(ilce_id: int):
    return run_query(
        "SELECT HastaneId, HastaneAdi, Adres, TELEFON, ENLEM, BOYLAM FROM HASTANELER WHERE IlceId = %s AND AktifMi = 1",
        (ilce_id,),
    )

@app.get("/klinikler")
def klinikleri_getir():
    return run_query("SELECT KlınikId AS KlinikId, KlınikAdi AS KlinikAdi, OTM_SURE AS OrtMuayeneSuresiDk FROM Klınikler ORDER BY KlınikAdi")


@app.get("/yogunluk/iller")
def il_yogunluklari():
    return run_query("SELECT * FROM vw_IlYogunluk ORDER BY DolulukYuzdesi DESC, SehirAdi")

@app.get("/yogunluk/ilceler/{sehir_id}")
def ilce_yogunluklari(sehir_id: int):
    return run_query("SELECT * FROM vw_IlceYogunluk WHERE SehirId = %s ORDER BY ToplamRandevu DESC", (sehir_id,))

@app.get("/yogunluk/klinikler")
def klinik_yogunluklari():
    return run_query("SELECT * FROM vw_KlinikGunlukYogunluk ORDER BY RandevuTarihi")

@app.get("/yogunluk/hastaneler")
def hastane_yogunluklari():
    return run_query("SELECT * FROM vw_HastaneKlinikYogunluk ORDER BY DolulukYuzdesi DESC")

@app.get("/yogunluk/doktorlar")
def doktor_yogunluklari():
    return run_query("SELECT * FROM vw_DoktorYogunluk ORDER BY DolulukYuzdesi DESC")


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
        # --- HASTA RANDEVULARIM (AKTİF / TAMAMLANAN / İPTAL) ---
@app.get("/randevular/hasta/{hasta_id}")
def hasta_randevulari(hasta_id: int):
    return run_query(
        """
        SELECT TOP 30
            r.RandevuId,
            r.RandevuTarihi,
            CONVERT(VARCHAR(5), r.ResmiSaat, 108) AS ResmiSaat,
            r.Durum,
            d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
            h.HastaneAdi,
            k.KlınikAdi AS KlinikAdi
        FROM Randevular r
        JOIN Doktorlar d ON r.DoktorId = d.DoktorId
        JOIN Hastane_klınkleri hk ON d.HastaneKlinikId = hk.Hastane_klınkId
        JOIN HASTANELER h ON hk.HastaneId = h.HastaneId
        JOIN Klınikler k ON hk.KlınikId = k.KlınikId
        WHERE r.HastaId = %s
        ORDER BY r.RandevuId DESC
        """,
        (hasta_id,),
    )


# --- YÖNETİCİ (ADMİN) ÖZET & YENİ HASTANE EKLEME ---
class YeniHastane(BaseModel):
    ilce_id: int
    hastane_adi: str
    adres: str = "Merkez"
    telefon: str = "0424 000 00 00"


@app.get("/admin/ozet")
def admin_ozet():
    ozet = run_query(
        """
        SELECT
            (SELECT COUNT(*) FROM Sehirler) AS ToplamSehir,
            (SELECT COUNT(*) FROM HASTANELER WHERE AktifMi = 1) AS ToplamHastane,
            (SELECT COUNT(*) FROM Doktorlar WHERE AktifMi = 1) AS ToplamDoktor,
            (SELECT COUNT(*) FROM Randevular WHERE Durum = N'Aktif') AS AktifRandevu,
            (SELECT COUNT(*) FROM Randevular WHERE Durum = N'Iptal') AS IptalRandevu
        """
    )[0]
    en_yogun = run_query("SELECT TOP 5 SehirAdi, Bolge, DolulukYuzdesi, ToplamRandevu FROM vw_IlYogunluk ORDER BY DolulukYuzdesi DESC")
    return {"ozet": ozet, "en_yogun_iller": en_yogun}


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
        return {"mesaj": f"'{veri.hastane_adi}' veritabanına başarıyla eklendi!"}
    finally:
        conn.close()