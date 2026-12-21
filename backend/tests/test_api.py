"""FastAPI TestClient ve birim testleri — güvenlik, iş kuralları, kapasite ve skorlama."""
from datetime import date, timedelta
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from auth import clear_login_attempts, validate_tc_kimlik
from db import execute_write, run_query
from main import app
from utils import hesapla_oneri_skoru, mesafe_km

client = TestClient(app)


def _login(tc: str, sifre: str) -> str:
    clear_login_attempts(tc)
    res = client.post("/auth/login", json={"tc_kimlik_no": tc, "sifre": sifre})
    assert res.status_code == 200, res.text
    return res.json()["token"]


# --- 1. BİRİM TESTLERİ: mesafe_km, hesapla_oneri_skoru, validate_tc_kimlik ---
def test_mesafe_km_ve_oneri_skoru():
    assert mesafe_km(38.6748, 39.2225, 38.6748, 39.2225) == 0.0
    # Elazığ - Malatya yaklaşık 80-95 km kuş uçuşu
    elazig_malatya = mesafe_km(38.674816, 39.222515, 38.355190, 38.309460)
    assert 80.0 < elazig_malatya < 95.0
    # Eksik koordinatta güvenli varsayılan
    assert mesafe_km(None, None, 38.6, 39.2) == 2.5

    # Skor formülü: Doluluk + Mesafe*0.8 + max(Gecikme, 0)*0.3
    assert hesapla_oneri_skoru(40, 10, 10) == 51.0
    # Negatif gecikme (önde alma) ceza puanı eklemez
    assert hesapla_oneri_skoru(40, 10, -5) == 48.0
    assert hesapla_oneri_skoru(20, 5, 0) < hesapla_oneri_skoru(80, 2, 15)


def test_tc_kimlik_algoritma_dogrulamasi():
    assert validate_tc_kimlik("10000000146") is True
    assert validate_tc_kimlik("11111111111") is False
    assert validate_tc_kimlik("01234567890") is False
    assert validate_tc_kimlik("12345") is False


# --- 2. GİRİŞ BAŞARILI & BAŞARISIZ ---
def test_giris_basarili_ve_basarisiz():
    clear_login_attempts("11111111111")
    ok = client.post("/auth/login", json={"tc_kimlik_no": "11111111111", "sifre": "1234"})
    assert ok.status_code == 200
    body = ok.json()
    assert body["rol"] == "Hasta"
    assert "token" in body

    bad = client.post("/auth/login", json={"tc_kimlik_no": "11111111111", "sifre": "yanlis_sifre"})
    assert bad.status_code == 401
    clear_login_attempts("11111111111")


# --- 3. TOKEN OLMADAN RANDEVU ALMA -> 401 ---
def test_token_olmadan_randevu_401():
    yarin = (date.today() + timedelta(days=1)).isoformat()
    res = client.post(
        "/randevular",
        json={"doktor_id": 2, "randevu_tarihi": yarin, "resmi_saat": "10:00"},
    )
    assert res.status_code == 401


# --- 4. HASTANIN ADMİN UCUNA GİRMESİ -> 403 ---
def test_hasta_admin_ucuna_giremez_403():
    hasta_token = _login("11111111111", "1234")
    res = client.get("/admin/ozet", headers={"Authorization": f"Bearer {hasta_token}"})
    assert res.status_code == 403


# --- 5. ÇİFTE RANDEVU -> 400 & BAŞKASININ RANDEVUSUNU İPTAL -> 403 ---
def test_cifte_randevu_ve_baskasinin_randevusunu_iptal():
    hasta1_token = _login("11111111111", "1234")
    hasta2_token = _login("22222222222", "1234")
    hedef_tarih = (date.today() + timedelta(days=5)).isoformat()
    dr = run_query("SELECT TOP 1 DoktorId FROM dbo.Doktorlar WHERE AktifMi = 1 ORDER BY DoktorId DESC")[0]["DoktorId"]

    # Önce olası eski test kaydını temizle
    execute_write("DELETE FROM dbo.Randevular WHERE DoktorId = %s AND RandevuTarihi = %s", (dr, hedef_tarih))

    try:
        r1 = client.post(
            "/randevular",
            headers={"Authorization": f"Bearer {hasta1_token}"},
            json={"doktor_id": dr, "randevu_tarihi": hedef_tarih, "resmi_saat": "11:00"},
        )
        assert r1.status_code == 200, r1.text

        # Başka hasta aynı doktor + tarih + saate almaya çalışır -> 400 (çifte randevu)
        r_dup = client.post(
            "/randevular",
            headers={"Authorization": f"Bearer {hasta2_token}"},
            json={"doktor_id": dr, "randevu_tarihi": hedef_tarih, "resmi_saat": "11:00"},
        )
        assert r_dup.status_code == 400

        # Dolu saatler ucu '11:00' döndürmeli
        dolu = client.get(f"/doktorlar/{dr}/dolu-saatler?tarih={hedef_tarih}")
        assert dolu.status_code == 200
        assert "11:00" in dolu.json()

        # Hasta 2, Hasta 1'in randevusunu iptal etmeye çalışır -> 403
        rid = run_query(
            "SELECT RandevuId FROM dbo.Randevular WHERE DoktorId = %s AND RandevuTarihi = %s AND ResmiSaat = '11:00'",
            (dr, hedef_tarih),
        )[0]["RandevuId"]
        r_forbid = client.patch(
            f"/randevular/{rid}/iptal",
            headers={"Authorization": f"Bearer {hasta2_token}"},
        )
        assert r_forbid.status_code == 403

        # Hasta 1 kendi randevusunu iptal eder -> 200; ikinci kez iptal -> 400
        r_cancel = client.patch(
            f"/randevular/{rid}/iptal",
            headers={"Authorization": f"Bearer {hasta1_token}"},
        )
        assert r_cancel.status_code == 200
        r_cancel_again = client.patch(
            f"/randevular/{rid}/iptal",
            headers={"Authorization": f"Bearer {hasta1_token}"},
        )
        assert r_cancel_again.status_code == 400
    finally:
        execute_write("DELETE FROM dbo.Randevular WHERE DoktorId = %s AND RandevuTarihi = %s", (dr, hedef_tarih))


# --- 6. KAPASİTE DOLU -> 400 ---
def test_kapasite_dolu_400():
    hasta1_token = _login("11111111111", "1234")
    hasta2_token = _login("22222222222", "1234")
    hedef_tarih = (date.today() + timedelta(days=6)).isoformat()
    dr_row = run_query("SELECT TOP 1 DoktorId, GunlukKapasite FROM dbo.Doktorlar WHERE AktifMi = 1 ORDER BY DoktorId DESC")[0]
    dr_id, eski_kap = dr_row["DoktorId"], dr_row["GunlukKapasite"]

    execute_write("DELETE FROM dbo.Randevular WHERE DoktorId = %s AND RandevuTarihi = %s", (dr_id, hedef_tarih))
    execute_write("UPDATE dbo.Doktorlar SET GunlukKapasite = 1 WHERE DoktorId = %s", (dr_id,))

    try:
        ok = client.post(
            "/randevular",
            headers={"Authorization": f"Bearer {hasta1_token}"},
            json={"doktor_id": dr_id, "randevu_tarihi": hedef_tarih, "resmi_saat": "09:00"},
        )
        assert ok.status_code == 200, ok.text

        dolu = client.post(
            "/randevular",
            headers={"Authorization": f"Bearer {hasta2_token}"},
            json={"doktor_id": dr_id, "randevu_tarihi": hedef_tarih, "resmi_saat": "09:30"},
        )
        assert dolu.status_code == 400
        assert "kapasitesi dolu" in dolu.json()["detail"].lower()
    finally:
        execute_write("DELETE FROM dbo.Randevular WHERE DoktorId = %s AND RandevuTarihi = %s", (dr_id, hedef_tarih))
        execute_write("UPDATE dbo.Doktorlar SET GunlukKapasite = %s WHERE DoktorId = %s", (eski_kap, dr_id))


# --- 7. FAVORİLER & ADMİN ÖZETİ ---
def test_favoriler_ve_admin_ozet():
    hasta_token = _login("11111111111", "1234")
    admin_token = _login("99999999999", "ADMIN")

    f_get = client.get("/favoriler", headers={"Authorization": f"Bearer {hasta_token}"})
    assert f_get.status_code == 200

    adm = client.get(f"/admin/ozet?tarih={date.today().isoformat()}&limit=10", headers={"Authorization": f"Bearer {admin_token}"})
    assert adm.status_code == 200
    assert len(adm.json()["doktor_durumlari"]) <= 10
