"""Zaman dilimleri, mesafe (Haversine) ve öneri skor hesaplama yardımcıları."""
from datetime import date
import math
from typing import Optional

TIME_SLOTS = [
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
    "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
]


def default_tarih(tarih: Optional[str]) -> str:
    return tarih.strip() if tarih and tarih.strip() else date.today().isoformat()


def parse_iso_date(tarih_str: str) -> date:
    return date.fromisoformat(tarih_str.strip())


def mesafe_km(lat1, lon1, lat2, lon2) -> float:
    """İki enlem/boylam noktası arasındaki kuş uçuşu mesafeyi km cinsinden döndürür (Haversine)."""
    if None in (lat1, lon1, lat2, lon2):
        return 2.5
    r = 6371.0
    p1, p2 = math.radians(float(lat1)), math.radians(float(lat2))
    dp = math.radians(float(lat2) - float(lat1))
    dl = math.radians(float(lon2) - float(lon1))
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


def hesapla_oneri_skoru(doluluk_yuzdesi: float, mesafe: float, gecikme_dk: Optional[float] = 0) -> float:
    """
    Öneri Skoru = DolulukYuzdesi + (MesafeKm * 0.8) + (max(GecikmeDk, 0) * 0.3)
    Düşük skor daha sakin, daha yakın ve daha zamanında muayene eden hekimi gösterir.
    """
    gecikme = max(float(gecikme_dk or 0), 0.0)
    return round(float(doluluk_yuzdesi or 0) + float(mesafe or 0) * 0.8 + gecikme * 0.3, 2)
