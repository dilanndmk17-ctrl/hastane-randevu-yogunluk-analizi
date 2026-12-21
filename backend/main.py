import base64
from datetime import date
import hashlib
import hmac
import json
import math
import os
from pathlib import Path
import secrets
import time
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pymssql


# --- .env DOSYASINI HARİCİ PAKET GEREKTİRMEDEN YÜKLE ---
def _load_env_file():
    env_path = Path(__file__).resolve().parent / ".env"
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


_load_env_file()

AUTH_SECRET = os.getenv("AUTH_SECRET") or secrets.token_hex(32)
TOKEN_TTL_SECONDS = 60 * 60 * 24  # 24 saat

app = FastAPI(title="Hastane Randevu ve Yoğunluk Analiz API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- VERİTABANI BAĞLANTISI (.env'DEN OKUNUR, KODDA SABİT ŞİFRE YOK!) ---
def get_connection():
    password = os.getenv("MSSQL_PASSWORD")
    if not password:
        raise HTTPException(
            status_code=500,
            detail="MSSQL_PASSWORD ortam değişkeni tanımlı değil. backend/.env.example dosyasını backend/.env olarak kopyalayıp ayarlayın.",
        )
    return pymssql.connect(
        server=os.getenv("MSSQL_HOST", "127.0.0.1"),
        port=int(os.getenv("MSSQL_PORT", "1433")),
        user=os.getenv("MSSQL_USER", "sa"),
        password=password,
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


# --- ŞİFRE HASHLEME (PBKDF2-HMAC-SHA256 + SALT) ---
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
    # Eski demo kayıtları için geçici geriye dönük uyumluluk -> ilk girişte otomatik PBKDF2'ye yükseltilir
    legacy_ok = stored_hash in (plain_password, f"HASH_{plain_password}", f"HASH_{plain_password.upper()}")
    return legacy_ok, legacy_ok


# --- İMZALI BEARER TOKEN (AUTH & ROL KONTROLÜ) ---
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


# --- YARDIMCILAR ---
def default_tarih(tarih: Optional[str]) -> str:
    return tarih.strip() if tarih and tarih.strip() else date.today().isoformat()


def mesafe_km(lat1, lon1, lat2, lon2):
    if None in (lat1, lon1, lat2, lon2):
        return 2.5
    r = 6371.0
    p1, p2 = math.radians(float(lat1)), math.radians(float(lat2))
    dp = math.radians(float(lat2) - float(lat1))
    dl = math.radians(float(lon2) - float(lon1))
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


# --- İSTEK MODELLERİ ---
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


# --- KİMLİK DOĞRULAMA (PBKDF2 HASH + BEARER TOKEN) ---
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
        raise HTTPException(status_code=401, detail="T.C. Kimlik Numarası veya şifre hatalı.")
    u = rows[0]
    ok, needs_upgrade = verify_password(veri.sifre.strip(), u["SifreHash"])
    if not ok:
        raise HTTPException(status_code=401, detail="T.C. Kimlik Numarası veya şifre hatalı.")

    if needs_upgrade:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                "UPDATE Kullanicilar SET SifreHash = %s WHERE KullaniciId = %s",
                (hash_password(veri.sifre.strip()), u["KullaniciId"]),
            )
            conn.commit()
        finally:
            conn.close()

    rol_norm = "Yönetici" if "yönetici" in u["rolAdi"].lower() or "admin" in u["rolAdi"].lower() else "Hasta"
    ad_soyad = f"{u['Ad']} {u['Soyad']}"
    token = create_token({"uid": u["KullaniciId"], "rol": rol_norm, "ad_soyad": ad_soyad})
    return {
        "token": token,
        "kullanici_id": u["KullaniciId"],
        "ad_soyad": ad_soyad,
        "rol": rol_norm,
    }


@app.post("/auth/register")
def kayit_ol(veri: KayitIstegi):
    if len(veri.tc_kimlik_no.strip()) != 11 or not veri.tc_kimlik_no.strip().isdigit():
        raise HTTPException(status_code=400, detail="T.C. Kimlik Numarası 11 haneli rakam olmalıdır.")
    if len(veri.sifre.strip()) < 4:
        raise HTTPException(status_code=400, detail="Şifre en az 4 karakter olmalıdır.")
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO Kullanicilar (RolId, TcKimlikNo, Ad, Soyad, Email, SifreHash, Telefon)
            VALUES (1, %s, %s, %s, %s, %s, %s)
            """,
            (
                veri.tc_kimlik_no.strip(),
                veri.ad.strip(),
                veri.soyad.strip(),
                veri.email.strip(),
                hash_password(veri.sifre.strip()),
                veri.telefon.strip(),
            ),
        )
        conn.commit()
        return {"mesaj": "Kaydınız güvenle oluşturuldu! Şimdi giriş yapabilirsiniz."}
    except pymssql.IntegrityError:
        raise HTTPException(status_code=400, detail="Bu T.C. Kimlik No veya E-posta zaten kayıtlı.")
    finally:
        conn.close()


# --- TEKRARSIZ SEÇİM LİSTELERİ ---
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


# --- TARİH BAZLI & GERÇEK KAPASİTELİ YOĞUNLUK ANALİZLERİ ---
def _doktor_yogunluk_sorgula(secili_tarih: str, sadece_aktif: bool = True, sehir_id: Optional[int] = None, klinik_id: Optional[int] = None):
    where_clauses = []
    params = [secili_tarih]
    if sadece_aktif:
        where_clauses.append("d.AktifMi = 1 AND h.AktifMi = 1")
    if sehir_id is not None:
        where_clauses.append("s.SehirId = %s")
        params.append(sehir_id)
    if klinik_id is not None:
        where_clauses.append("k.KlınikId = %s")
        params.append(klinik_id)

    where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""
    sql = f"""
        SELECT
            d.DoktorId,
            d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
            d.MuayeneYeri,
            d.AktifMi,
            s.SehirId,
            s.SehirAdi,
            i.IlceId,
            i.IlceAdi,
            h.HastaneId,
            h.HastaneAdi,
            h.ENLEM AS HastaneEnlem,
            h.BOYLAM AS HastaneBoylam,
            s.Enlem AS SehirEnlem,
            s.Boylam AS SehirBoylam,
            k.KlınikId,
            k.KlınikAdi,
            d.GunlukKapasite,
            COUNT(r.RandevuId) AS AlinanRandevu,
            CASE WHEN d.GunlukKapasite = 0 THEN 0 ELSE (COUNT(r.RandevuId) * 100) / d.GunlukKapasite END AS DolulukYuzdesi,
            CASE
                WHEN d.GunlukKapasite > 0 AND (COUNT(r.RandevuId) * 100) / d.GunlukKapasite >= 80 THEN N'Kırmızı'
                WHEN d.GunlukKapasite > 0 AND (COUNT(r.RandevuId) * 100) / d.GunlukKapasite >= 50 THEN N'Turuncu'
                ELSE N'Sarı'
            END AS YogunlukRengi,
            AVG(DATEDIFF(MINUTE, r.GercekAlinmaSaati, r.MuayeneBitisSaati)) AS OrtTedaviSuresiDk,
            AVG(DATEDIFF(MINUTE, r.ResmiSaat, r.GercekAlinmaSaati)) AS ResmiSaattenFarkDk
        FROM Doktorlar d
        JOIN Hastane_klınkleri hk ON d.HastaneKlinikId = hk.Hastane_klınkId
        JOIN HASTANELER h ON hk.HastaneId = h.HastaneId
        JOIN Ilceler i ON h.IlceId = i.IlceId
        JOIN Sehirler s ON i.SehirId = s.SehirId
        JOIN Klınikler k ON hk.KlınikId = k.KlınikId
        LEFT JOIN Randevular r
            ON d.DoktorId = r.DoktorId
            AND r.Durum <> N'Iptal'
            AND r.RandevuTarihi = %s
        {where_sql}
        GROUP BY d.DoktorId, d.Unvan, d.Ad, d.Soyad, d.MuayeneYeri, d.AktifMi,
                 s.SehirId, s.SehirAdi, i.IlceId, i.IlceAdi, h.HastaneId, h.HastaneAdi,
                 h.ENLEM, h.BOYLAM, s.Enlem, s.Boylam, k.KlınikId, k.KlınikAdi, d.GunlukKapasite
        ORDER BY DolulukYuzdesi DESC
    """
    return run_query(sql, tuple(params))


@app.get("/yogunluk/ilceler/{sehir_id}")
def ilce_yogunluklari(sehir_id: int, tarih: Optional[str] = Query(default=None)):
    secili_tarih = default_tarih(tarih)
    return run_query(
        """
        SELECT
            s.SehirId,
            s.SehirAdi,
            MIN(i.IlceId) AS IlceId,
            i.IlceAdi,
            COUNT(DISTINCT h.HastaneId) AS HastaneSayisi,
            ISNULL(SUM(kap.ToplamKapasite), 0) AS ToplamKapasite,
            ISNULL(SUM(kap.AlinanRandevu), 0) AS ToplamRandevu,
            CASE
                WHEN ISNULL(SUM(kap.ToplamKapasite), 0) = 0 THEN 0
                ELSE (ISNULL(SUM(kap.AlinanRandevu), 0) * 100) / SUM(kap.ToplamKapasite)
            END AS DolulukYuzdesi
        FROM Ilceler i
        JOIN Sehirler s ON i.SehirId = s.SehirId
        LEFT JOIN HASTANELER h ON i.IlceId = h.IlceId AND h.AktifMi = 1
        LEFT JOIN (
            SELECT
                hk.HastaneId,
                SUM(d.GunlukKapasite) AS ToplamKapasite,
                SUM(ISNULL(rc.Cnt, 0)) AS AlinanRandevu
            FROM Hastane_klınkleri hk
            JOIN Doktorlar d ON hk.Hastane_klınkId = d.HastaneKlinikId AND d.AktifMi = 1
            LEFT JOIN (
                SELECT DoktorId, COUNT(*) AS Cnt
                FROM Randevular
                WHERE Durum <> N'Iptal' AND RandevuTarihi = %s
                GROUP BY DoktorId
            ) rc ON d.DoktorId = rc.DoktorId
            GROUP BY hk.HastaneId
        ) kap ON h.HastaneId = kap.HastaneId
        WHERE s.SehirId = %s
        GROUP BY s.SehirId, s.SehirAdi, i.IlceAdi
        ORDER BY DolulukYuzdesi DESC, i.IlceAdi
        """,
        (secili_tarih, sehir_id),
    )


@app.get("/yogunluk/doktorlar")
def doktor_yogunluklari(tarih: Optional[str] = Query(default=None), sehir_id: Optional[int] = Query(default=None)):
    return _doktor_yogunluk_sorgula(default_tarih(tarih), sadece_aktif=True, sehir_id=sehir_id)


@app.get("/yogunluk/saatlik/{klinik_id}")
def saatlik_yogunluk(klinik_id: int, tarih: Optional[str] = Query(default=None)):
    secili_tarih = default_tarih(tarih)
    return run_query(
        """
        SELECT
            k.KlınikId,
            k.KlınikAdi,
            CASE
                WHEN DATEPART(HOUR, r.ResmiSaat) < 11 THEN N'09:00 - 11:00 (Sabah)'
                WHEN DATEPART(HOUR, r.ResmiSaat) < 13 THEN N'11:00 - 13:00 (Öğle)'
                ELSE N'13:30 - 16:30 (Öğleden Sonra)'
            END AS SaatDilimi,
            COUNT(r.RandevuId) AS RandevuSayisi
        FROM Randevular r
        JOIN Doktorlar d ON r.DoktorId = d.DoktorId AND d.AktifMi = 1
        JOIN Hastane_klınkleri hk ON d.HastaneKlinikId = hk.Hastane_klınkId
        JOIN Klınikler k ON hk.KlınikId = k.KlınikId
        WHERE r.Durum <> N'Iptal' AND k.KlınikId = %s AND r.RandevuTarihi = %s
        GROUP BY k.KlınikId, k.KlınikAdi,
            CASE
                WHEN DATEPART(HOUR, r.ResmiSaat) < 11 THEN N'09:00 - 11:00 (Sabah)'
                WHEN DATEPART(HOUR, r.ResmiSaat) < 13 THEN N'11:00 - 13:00 (Öğle)'
                ELSE N'13:30 - 16:30 (Öğleden Sonra)'
            END
        ORDER BY SaatDilimi
        """,
        (klinik_id, secili_tarih),
    )


# --- AKILLI ÖNERİ (YALNIZCA AKTİF HEKİMLER + GERÇEK MESAFE VE DOLULUK SKORLAMASI) ---
@app.get("/oneri/{sehir_id}/{klinik_id}")
def akilli_oneri(
    sehir_id: int,
    klinik_id: int,
    tarih: Optional[str] = Query(default=None),
    lat: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
):
    rows = _doktor_yogunluk_sorgula(default_tarih(tarih), sadece_aktif=True, sehir_id=sehir_id, klinik_id=klinik_id)
    if not rows:
        return {"oneri": None}

    user_has_coords = lat is not None and lon is not None
    for row in rows:
        ref_lat = lat if user_has_coords else row.get("SehirEnlem")
        ref_lon = lon if user_has_coords else row.get("SehirBoylam")
        row["MesafeKm"] = mesafe_km(ref_lat, ref_lon, row.get("HastaneEnlem"), row.get("HastaneBoylam"))
        row["MesafeKaynagi"] = "Konumunuzdan" if user_has_coords else "İl merkezinden"
        # Hem doluluğu hem mesafeyi dengeli ağırlıkla sırala (düşük skor = daha iyi seçenek)
        row["_skor"] = (row["DolulukYuzdesi"] or 0) + (row["MesafeKm"] * 0.8) + max(row.get("ResmiSaattenFarkDk") or 0, 0) * 0.3

    rows.sort(key=lambda x: x["_skor"])
    best = rows[0]
    best.pop("_skor", None)
    return {"oneri": best}


# --- RANDEVU OLUŞTURMA, LİSTELEME & İPTAL (YETKİ + SAHİPLİK + AKTİF HEKİM KONTROLÜ) ---
@app.post("/randevular")
def randevu_olustur(veri: RandevuOlustur, user: dict = Depends(require_auth)):
    doc_rows = run_query("SELECT AktifMi FROM Doktorlar WHERE DoktorId = %s", (veri.doktor_id,))
    if not doc_rows:
        raise HTTPException(status_code=404, detail="Seçilen hekim bulunamadı.")
    if not doc_rows[0]["AktifMi"]:
        raise HTTPException(status_code=400, detail="Bu hekim şu an izinli/pasif durumda, randevu alınamaz.")

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, Durum)
            VALUES (%s, %s, %s, %s, N'Aktif')
            """,
            (user["uid"], veri.doktor_id, veri.randevu_tarihi, veri.resmi_saat),
        )
        conn.commit()
        return {"mesaj": "Randevunuz başarıyla oluşturuldu!"}
    except pymssql.IntegrityError:
        raise HTTPException(status_code=400, detail="Bu doktorun seçilen tarih ve saatinde zaten aktif bir randevusu var!")
    finally:
        conn.close()


@app.get("/randevular/benim")
def kendi_randevularim(user: dict = Depends(require_auth)):
    return _hasta_randevulari_getir(user["uid"])


@app.get("/randevular/hasta/{hasta_id}")
def hasta_randevulari(hasta_id: int, user: dict = Depends(require_auth)):
    if user["uid"] != hasta_id and user["rol"] != "Yönetici":
        raise HTTPException(status_code=403, detail="Başka bir hastanın randevularını görüntüleyemezsiniz.")
    return _hasta_randevulari_getir(hasta_id)


def _hasta_randevulari_getir(hasta_id: int):
    return run_query(
        """
        SELECT TOP 30
            r.RandevuId, r.RandevuTarihi,
            CONVERT(VARCHAR(5), r.ResmiSaat, 108) AS ResmiSaat,
            r.Durum,
            d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
            d.MuayeneYeri, h.HastaneAdi, k.KlınikAdi AS KlinikAdi,
            ISNULL(sap.OrtSapmaDk, 0) AS OrtSapmaDk
        FROM Randevular r
        JOIN Doktorlar d ON r.DoktorId = d.DoktorId
        JOIN Hastane_klınkleri hk ON d.HastaneKlinikId = hk.Hastane_klınkId
        JOIN HASTANELER h ON hk.HastaneId = h.HastaneId
        JOIN Klınikler k ON hk.KlınikId = k.KlınikId
        LEFT JOIN (
            SELECT DoktorId, RandevuTarihi, AVG(DATEDIFF(MINUTE, ResmiSaat, GercekAlinmaSaati)) AS OrtSapmaDk
            FROM Randevular
            WHERE Durum <> N'Iptal' AND GercekAlinmaSaati IS NOT NULL
            GROUP BY DoktorId, RandevuTarihi
        ) sap ON d.DoktorId = sap.DoktorId AND r.RandevuTarihi = sap.RandevuTarihi
        WHERE r.HastaId = %s
        ORDER BY r.RandevuId DESC
        """,
        (hasta_id,),
    )


@app.patch("/randevular/{randevu_id}/iptal")
def randevu_iptal(randevu_id: int, user: dict = Depends(require_auth)):
    rows = run_query("SELECT HastaId FROM Randevular WHERE RandevuId = %s", (randevu_id,))
    if not rows:
        raise HTTPException(status_code=404, detail="Randevu bulunamadı.")
    if rows[0]["HastaId"] != user["uid"] and user["rol"] != "Yönetici":
        raise HTTPException(status_code=403, detail="Yalnızca kendi randevunuzu iptal edebilirsiniz.")

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE Randevular SET Durum = N'Iptal' WHERE RandevuId = %s", (randevu_id,))
        conn.commit()
        return {"mesaj": "Randevu iptal edildi, yoğunluk otomatik güncellendi!"}
    finally:
        conn.close()


# --- YÖNETİCİ PANELİ (YALNIZCA YÖNETİCİ TOKEN'I İLE ERİŞİLEBİLİR!) ---
@app.get("/admin/ozet")
def admin_ozet(tarih: Optional[str] = Query(default=None), _admin: dict = Depends(require_admin)):
    secili_tarih = default_tarih(tarih)
    bugun = run_query(
        """
        SELECT
            ISNULL(SUM(CASE WHEN Durum = N'Tamamlandi' THEN 1 ELSE 0 END), 0) AS GelenHasta,
            ISNULL(SUM(CASE WHEN Durum = N'Aktif' THEN 1 ELSE 0 END), 0) AS BekleyenHasta,
            ISNULL(SUM(CASE WHEN Durum = N'Iptal' THEN 1 ELSE 0 END), 0) AS GelmeyenIptal,
            ISNULL(SUM(DATEDIFF(MINUTE, GercekAlinmaSaati, MuayeneBitisSaati)), 0) AS ToplamMuayeneDk,
            ISNULL(AVG(DATEDIFF(MINUTE, GercekAlinmaSaati, MuayeneBitisSaati)), 0) AS OrtMuayeneDk
        FROM Randevular
        WHERE RandevuTarihi = %s
        """,
        (secili_tarih,),
    )[0]
    bugun["Tarih"] = secili_tarih
    bugun["ToplamMuayeneSaat"] = round((bugun["ToplamMuayeneDk"] or 0) / 60.0, 1)

    doktor_durumlari = _doktor_yogunluk_sorgula(secili_tarih, sadece_aktif=False, sehir_id=23)[:15]

    uyarilar = []
    aktif_doktorlar = [d for d in doktor_durumlari if d.get("AktifMi")]
    for yogun in aktif_doktorlar:
        if (yogun["DolulukYuzdesi"] or 0) >= 80:
            for sakin in aktif_doktorlar:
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
def doktor_durum_degistir(doktor_id: int, _admin: dict = Depends(require_admin)):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE Doktorlar SET AktifMi = CASE WHEN AktifMi = 1 THEN 0 ELSE 1 END WHERE DoktorId = %s", (doktor_id,))
        conn.commit()
        return {"mesaj": "Hekim çalışma durumu güncellendi!"}
    finally:
        conn.close()


@app.post("/admin/hastaneler")
def hastane_ekle(veri: YeniHastane, _admin: dict = Depends(require_admin)):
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
def doktor_ekle(veri: YeniDoktor, _admin: dict = Depends(require_admin)):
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
