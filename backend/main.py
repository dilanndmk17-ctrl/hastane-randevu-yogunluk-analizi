"""Hastane Randevu ve Yoğunluk Analiz Sistemi — FastAPI Ana Uygulama Giriş Noktası."""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db import load_env_file
from models import DurumYanit
from routers import admin, auth, favori, lookup, randevu, yogunluk

load_env_file()

app = FastAPI(
    title="Hastane Randevu ve Yoğunluk Analiz API",
    description="81 ilde tarih bazlı poliklinik (Pol-1/2/3) yoğunluk analizi, akıllı öneri, randevu yönetimi ve yönetici karar destek API'si.",
    version="2.0.0",
)

# CORS kökenleri .env'den okunur (varsayılan: yerel Expo/Web geliştirme portları)
_raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:8081,http://localhost:19006,http://127.0.0.1:8081,http://127.0.0.1:19006",
)
allowed_origins = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(lookup.router)
app.include_router(yogunluk.router)
app.include_router(randevu.router)
app.include_router(favori.router)
app.include_router(admin.router)


@app.get("/", response_model=DurumYanit, tags=["Sistem"])
def ana_sayfa():
    """API sağlık ve çalışma durumu kontrolü."""
    return DurumYanit(durum="Aktif", mesaj="Hastane Randevu & Yoğunluk API çalışıyor!")
