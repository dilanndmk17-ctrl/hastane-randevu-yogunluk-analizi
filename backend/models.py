"""FastAPI Pydantic istek ve yanıt modelleri (Swagger /docs şemaları)."""
from typing import Any, Optional
from pydantic import BaseModel, EmailStr, Field

class MesajYanit(BaseModel):
    mesaj: str

class DurumYanit(BaseModel):
    durum: str
    mesaj: str

class GirisIstegi(BaseModel):
    tc_kimlik_no: str = Field(..., min_length=11, max_length=11, description="11 haneli T.C. Kimlik Numarası")
    sifre: str = Field(..., min_length=1, description="Kullanıcı şifresi")

class GirisYanit(BaseModel):
    token: str
    kullanici_id: int
    ad_soyad: str
    rol: str

class KayitIstegi(BaseModel):
    tc_kimlik_no: str = Field(..., min_length=11, max_length=11, description="Geçerli 11 haneli T.C. Kimlik Numarası")
    ad: str = Field(..., min_length=2, max_length=50)
    soyad: str = Field(..., min_length=2, max_length=50)
    email: EmailStr
    sifre: str = Field(..., min_length=8, description="En az 8 karakter, harf ve rakam içermeli")
    telefon: str = "05000000000"

class RandevuOlustur(BaseModel):
    doktor_id: int
    randevu_tarihi: str = Field(..., description="YYYY-MM-DD formatında randevu tarihi")
    resmi_saat: str = Field(..., description="HH:MM formatında randevu saati (TIME_SLOTS içinden)")

class YeniHastane(BaseModel):
    ilce_id: int
    hastane_adi: str = Field(..., min_length=2, max_length=150)
    adres: str = "Merkez"
    telefon: str = "0424 000 00 00"
    enlem: Optional[float] = None
    boylam: Optional[float] = None

class YeniHastaneKlinik(BaseModel):
    hastane_id: int
    klinik_id: int

class YeniDoktor(BaseModel):
    hastane_klinik_id: int = Field(..., description="Hastane_Klinikleri.HastaneKlinikId değeri (zorunlu)")
    unvan: str = "Uzm. Dr."
    ad: str = Field(..., min_length=2, max_length=50)
    soyad: str = Field(..., min_length=2, max_length=50)
    muayene_yeri: str = "Pol-1"
    gunluk_kapasite: int = Field(default=10, ge=1, le=100)

class OneriYanit(BaseModel):
    oneri: Optional[dict[str, Any]] = None

class AdminOzetYanit(BaseModel):
    bugun: dict[str, Any]
    turkiye_uc_degerler: dict[str, Any] = {}
    bugunku_randevular: list[dict[str, Any]] = []
    doktor_durumlari: list[dict[str, Any]]
    yuk_dengeleme_uyarilari: list[dict[str, str]]
