import os
import pymssql
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Hastane Randevu ve Yoğunluk Analiz API")

# Mobil uygulamanın (React Native / Expo) bağlanabilmesi için CORS izni
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# MSSQL Veritabanı Bağlantı Fonksiyonu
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

# Yeni randevu oluşturma veri modeli
class RandevuOlustur(BaseModel):
    hasta_id: int
    doktor_id: int
    randevu_tarihi: str  # Örn: "2026-12-24"
    resmi_saat: str      # Örn: "14:30"

@app.get("/")
def ana_sayfa():
    return {"durum": "Aktif", "mesaj": "Hastane Randevu & Yoğunluk API çalışıyor!"}

# --- MHRS RANDEVU ARA SEÇİM LİSTELERİ ---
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

# --- 5 FİGMA DETAY EKRANI İÇİN CANLI YOĞUNLUK ANALİZLERİ (VIEW'LARDAN!) ---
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

# --- RANDEVU OLUŞTURMA & İPTAL ---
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