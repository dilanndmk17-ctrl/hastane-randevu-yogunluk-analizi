# 🏥 Hastane Randevu ve Yoğunluk Analiz Sistemi

Türkiye'nin **81 ili** genelinde hastane, ilçe, poliklinik (`Pol-1`, `Pol-2`, `Pol-3`) ve hekim bazlı randevu yoğunluklarını canlı analiz eden; hastaya sade MHRS deneyimiyle **en sakin seçeneği ve tahmini çağrılma saatini** sunan uçtan uca mobil uygulama projesi.

> **Veri Notu:** Proje, KVKK ve veri güvenliği ilkeleri gereği canlı MHRS sistemine yetkisiz erişim yapmadan, tamamen ayrı ve şeffaf **simülasyon/demo veri seti** ile çalışmaktadır; mimarisi gelecekte resmî API entegrasyonuna hazır modüler yapıdadır.

---

## 🛠️ Kullanılan Teknolojiler & Mimari

| Katman | Teknoloji | Görevi |
| :--- | :--- | :--- |
| **Mobil Uygulama** | React Native + Expo | iOS & Android tek kod tabanlı arayüz (Hasta + Yönetici) |
| **Backend API** | Python + FastAPI + Uvicorn | REST API, gerçek giriş/kayıt, km mesafe & karar destek |
| **Veritabanı** | Microsoft SQL Server (MSSQL) | 9 ilişkisel tablo, 81 il, çifte randevu engeli ve canlı `VIEW`'lar |
| **UI/UX Tasarım** | Figma | 7 özgün mobil ekran tasarımı |

---

## ✨ Öne Çıkan Özellikler

* **MHRS Tarzı Minimalist Randevu Ara:** Boş alanlarda ekranı yormaz; ilçe, poliklinik, hastane veya hekim seçildiğinde yanında doluluğa göre **Sarı (%0–49)**, **Turuncu (%50–79)** veya **Kırmızı (%80–100)** canlı `Yoğunluk` butonu çıkar.
* **Pol-1 / Pol-2 / Pol-3 Karşılaştırması:** Aynı bölüm içindeki farklı muayene odalarının ve hekimlerin yoğunluğunu yan yana grafikle karşılaştırır.
* **💡 Akıllı Öneri Kartı (km Mesafeli):** İl + Klinik seçildiğinde en sakin polikliniği enlem/boylam mesafesiyle birlikte önerir.
* **⏰ Tahmini Çağrılma Saati:** Hekimin resmî saat ile gerçek içeri alma saati arasındaki farkı hesaplayıp hastaya tahmini çağrılma saatini gösterir.
* **📊 Hangi Saat Daha Sakin?:** Sabah, öğle ve öğleden sonra yoğunluk dağılımını grafikle sunar.
* **⭐ Favori Hekimler & 📅 Randevularım / İptal:** Tek tıkla favori hekim seçimi, çifte randevu engeli ve iptal edildiğinde yoğunluğun anında düşmesi.
* **🛡️ Yönetici Karar Destek Paneli:** Canlı özet kartları, aşırı yoğun poliklinikten sakin polikliniğe **akıllı yük dengeleme uyarıları** ve yeni hastane ekleme.

---

## 🗄️ Veritabanı ER Diyagramı (MSSQL — 9 Tablo)

```mermaid
erDiagram
    Sehirler {
        INT SehirId PK
        NVARCHAR SehirAdi UK
        NVARCHAR Bolge
        DECIMAL Enlem
        DECIMAL Boylam
    }
    Ilceler {
        INT IlceId PK
        INT SehirId FK
        NVARCHAR IlceAdi
    }
    HASTANELER {
        INT HastaneId PK
        INT IlceId FK
        NVARCHAR HastaneAdi
        NVARCHAR Adres
        NVARCHAR TELEFON
        DECIMAL ENLEM
        DECIMAL BOYLAM
        BIT AktifMi
    }
    Klinikler {
        INT KlinikId PK
        NVARCHAR KlinikAdi UK
        INT OTM_SURE
    }
    Hastane_Klinikleri {
        INT Hastane_KlinikId PK
        INT HastaneId FK
        INT KlinikId FK
        INT GUNLUK_KAP
    }
    Doktorlar {
        INT DoktorId PK
        INT HastaneKlinikId FK
        NVARCHAR Unvan
        NVARCHAR Ad
        NVARCHAR Soyad
        NVARCHAR MuayeneYeri
        INT GunlukKapasite
        BIT AktifMi
    }
    Roller {
        INT rolId PK
        NVARCHAR rolAdi UK
    }
    Kullanicilar {
        INT KullaniciId PK
        INT RolId FK
        CHAR TcKimlikNo UK
        NVARCHAR Ad
        NVARCHAR Soyad
        NVARCHAR Email UK
        NVARCHAR SifreHash
        NVARCHAR Telefon
        DATETIME2 KayitTarihi
    }
    Randevular {
        INT RandevuId PK
        INT HastaId FK
        INT DoktorId FK
        DATE RandevuTarihi
        TIME ResmiSaat
        TIME GercekAlinmaSaati
        TIME MuayeneBitisSaati
        NVARCHAR Durum
        DATETIME2 OlusturmaTarihi
    }

    Sehirler ||--o{ Ilceler : "barindirir"
    Ilceler ||--o{ HASTANELER : "icerir"
    HASTANELER ||--o{ Hastane_Klinikleri : "sunar"
    Klinikler ||--o{ Hastane_Klinikleri : "baglanir"
    Hastane_Klinikleri ||--o{ Doktorlar : "gorevlendirir"
    Roller ||--o{ Kullanicilar : "tanimlar"
    Kullanicilar ||--o{ Randevular : "olusturur"
    Doktorlar ||--o{ Randevular : "muayene_eder"
```

---

## 🎨 Ekran Tasarımları ve Tasarım Kararlarım

| Ekran Tasarımı | Nasıl ve Neden Böyle Yaptım? |
| :--- | :--- |
| <img src="./tasarimlar/Giriş 2 - Mavi Kapak %26 Kart.png" width="220" /> | **1. Giriş & Kayıt Ekranı:** Sağlık temasına uygun güven veren mavi kapak ve yüzen beyaz kart kullandım. Hasta ve Yönetici girişlerini MSSQL doğrulamalı tek uygulamada topladım. |
| <img src="./tasarimlar/Sayfa 2 - MHRS Randevu Ara.png" width="220" /> | **2. Randevu Ara (MHRS Tarzı):** Sade ve tanıdık MHRS düzenini korudum. Alan doldurulduğunda hemen yanında yoğunluğa göre **Sarı / Turuncu / Kırmızı** renkli `Yoğunluk` tuşu çıkıyor. |
| <img src="./tasarimlar/Detay 1 - İl Yoğunluk %26 Grafik.png" width="220" /> | **3. Bölgesel / Akıllı Öneri Detayı:** Kullanıcı geri bildirimiyle sadeleştirilerek İl + Klinik seçildiğinde en sakin ve en yakın poliklinik önerisine dönüştürüldü. |
| <img src="./tasarimlar/Detay 2 - İlçe Yoğunluk %26 Grafik.png" width="220" /> | **4. İlçe Yoğunluk Detayı:** Seçilen ildeki ilçelerin ve ilçedeki hastanelerin doluluk oranları grafikle karşılaştırılıyor. |
| <img src="./tasarimlar/Detay 3 - Klinik Yoğunluk %26 Grafik.png" width="220" /> | **5. Klinik (Pol-1 / Pol-2 / Pol-3) & Saatlik Detay:** Aynı polikliniğin farklı odalarının yoğunluğu ve hangi saat diliminin daha sakin olduğu grafikle gösteriliyor. |
| <img src="./tasarimlar/Detay 4 - Hastane Yoğunluk %26 Grafik.png" width="220" /> | **6. Hastane Yoğunluk Detayı:** Hastanelerdeki poliklinik yoğunlukları ve doluluk oranları karşılaştırılıyor. |
| <img src="./tasarimlar/Detay 5 - Hekim Yoğunluk %26 Grafik.png" width="220" /> | **7. Hekim Yoğunluk Detayı:** Doktorun yoğunluğu, ortalama tedavi süresi ve resmî saatten önde/geride alınma tahmini sunuluyor. |

---

## 🚀 Kurulum ve Çalıştırma

1. **Veritabanı (MSSQL):** `hastane projesi sql/` klasöründeki `hastane veri tabanı` ve `ornek_veriler.sql` dosyalarını `HastaneRandevuDB` üzerinde çalıştırın.
2. **Backend (FastAPI):**
   ```zsh
   cd backend
   cp .env.example .env   # MSSQL_PASSWORD ve AUTH_SECRET değerlerini doldurun
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
3. **Mobil Uygulama (Expo):**
   ```zsh
   cd mobile
   npm install
   npx expo start
   ```
   *(API adresi geliştirme bilgisayarının IP'sinden otomatik algılanır; dilerseniz `EXPO_PUBLIC_API_URL` ile özel adres verebilirsiniz.)*