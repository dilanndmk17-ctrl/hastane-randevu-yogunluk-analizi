# 🏥 Hastane Randevu Yoğunluk Analizi

Türkiye'nin **81 ili** genelinde hastane, ilçe, poliklinik (`Pol-1`, `Pol-2`, `Pol-3`) ve hekim bazlı randevu yoğunluklarını tarih bazlı analiz eden; hastaya sade MHRS deneyimiyle **en dengeli/yakın seçeneği ve tahmini çağrılma saatini** sunan uçtan uca mobil uygulama projesi.

> **Veri Notu:** Proje, KVKK ve veri güvenliği ilkeleri gereği canlı MHRS sistemine yetkisiz erişim yapmadan, tamamen ayrı ve şeffaf **simülasyon/demo veri seti** ile çalışmaktadır; mimarisi gelecekte resmî API entegrasyonuna hazır modüler yapıdadır.

---

## 📄 Proje Sunumu ve Raporu

* 📊 **[Proje Sunumu (PDF)](./dokumanlar/Hastane_Randevu_Yogunluk_Analizi_Sunum.pdf)** — Problem tanımı, 3 katmanlı mimari, Figma tasarımları, 11 tablolu ER diyagramı, normalizasyon ve yoğunluk algoritmaları.
* 📝 **[Proje Raporu (PDF)](./dokumanlar/Hastane_Randevu_Yogunluk_Analizi_Rapor.pdf)** — Sistem mimarisi, veritabanı tasarımı, iş kuralları ve **sunum sonrasında hocalarımızın yönelttiği sorulara/geri bildirimlere verilen detaylı cevaplar**.

---

## 🎓 Sunum Sonrası Hoca Soruları ve Geri Bildirim Yanıtları

Sunum sonrasında öğretim üyelerimizin yönelttiği sorular ve değerlendirmeler dikkate alınarak hem **Proje Raporu'nun 5. bölümünde** detaylı şekilde cevaplanmış hem de uygulama arayüzünde gerekli iyileştirmeler yapılmıştır:

1. **Mahmut Hoca — *"Randevu tahminine gerek var mı?"***
   * **Cevap:** Evet, gerek vardır. Resmî randevu saati planlanan zamandır; gerçek muayeneye alınma saati ise gün içindeki gecikmelere göre sapma gösterir. Sistem, hekimin o günkü ortalama gecikmesini (`ResmiSaat` ile `GercekAlinmaSaati` farkının ortalaması) resmî saate ekleyerek **tahmini çağrılma saati** sunar. Bu sayede hasta gününü ve ulaşımını doğru planlar, bekleme alanındaki yığılma azalır ve hastane yönetimi kronik gecikme yaşayan poliklinikleri tespit edebilir.
2. **Mahmut Hoca — *"Hastanın giriş verileri ve muayene bilgileri o gün içinde mi giriliyor?"***
   * **Cevap:** Evet, sistem verilerin olay gerçekleştiği anda (gün içinde canlı olarak) kaydedilmesine göre tasarlanmıştır: randevu alındığında `Aktif` kaydı doluluğu günceller, hasta içeri alındığında `GercekAlinmaSaati` gecikme/tahmin hesabına yansır, muayene bittiğinde `MuayeneBitisSaati` ve `Tamamlandi` durumu ortalama muayene süresini günceller, iptal durumunda ise doluluk anında düşer ve saat yeniden açılır.
3. **Mehmet Hoca — *"Yönetici panelinde randevular alt alta ve çok karışık görünüyor, düzeltilmeli."***
   * **Uygulanan Düzeltme & Cevap:** Bu geri bildirim doğrultusunda Yönetici Paneli yeniden düzenlenerek 4 ayrı sekmeye (`Özet`, `Randevular`, `Hekimler`, `Ekle`) ayrıldı. Randevular artık tek bir karmaşık liste yerine **`İlçe → Hastane → Poliklinik`** hiyerarşisinde gruplandırılmakta, ilçe filtreleriyle daraltılabilmekte ve her grup içinde `Aktif` / `Tamamlandi` / `Iptal` durum rozetleri ile saate göre sıralı gösterilmektedir.

---

## 🛠️ Kullanılan Teknolojiler & Mimari

| Katman | Teknoloji | Görevi |
| :--- | :--- | :--- |
| **Mobil Uygulama** | React Native + Expo (`expo-secure-store`) | iOS & Android modüler arayüz (`mobile/src/screens/`), kalıcı oturum, Hasta + Yönetici |
| **Backend API** | Python + FastAPI + Uvicorn | Modüler REST API (`db`, `auth`, `models`, `utils`, `routers/`), PBKDF2 + Bearer RBAC |
| **Veritabanı** | Microsoft SQL Server (MSSQL) | 11 ilişkisel tablo (3NF), 81 il, performans indeksleri, tarih parametreli TVF ve View'lar |
| **UI/UX Tasarım** | Figma | 7 özgün mobil ekran tasarımı |
| **Test** | pytest + FastAPI TestClient | Otomatik güvenlik, kapasite, çifte randevu ve skorlama testleri |

---

## 🗄️ Veritabanı ER Diyagramı (MSSQL — 11 Tablo, 3NF)

```mermaid
erDiagram
    Bolgeler {
        INT BolgeId PK
        NVARCHAR BolgeAdi UK
    }
    Sehirler {
        INT SehirId PK
        NVARCHAR SehirAdi UK
        INT BolgeId FK
        DECIMAL Enlem
        DECIMAL Boylam
    }
    Ilceler {
        INT IlceId PK
        INT SehirId FK
        NVARCHAR IlceAdi
    }
    Hastaneler {
        INT HastaneId PK
        INT IlceId FK
        NVARCHAR HastaneAdi
        NVARCHAR Adres
        NVARCHAR Telefon
        DECIMAL Enlem
        DECIMAL Boylam
        BIT AktifMi
    }
    Klinikler {
        INT KlinikId PK
        NVARCHAR KlinikAdi UK
        INT OrtSure
    }
    Hastane_Klinikleri {
        INT HastaneKlinikId PK
        INT HastaneId FK
        INT KlinikId FK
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
        INT RolId PK
        NVARCHAR RolAdi UK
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
    Favoriler {
        INT FavoriId PK
        INT KullaniciId FK
        INT DoktorId FK
        DATETIME2 EklenmeTarihi
    }

    Bolgeler ||--o{ Sehirler : "kapsar"
    Sehirler ||--o{ Ilceler : "barindirir"
    Ilceler ||--o{ Hastaneler : "icerir"
    Hastaneler ||--o{ Hastane_Klinikleri : "sunar"
    Klinikler ||--o{ Hastane_Klinikleri : "baglanir"
    Hastane_Klinikleri ||--o{ Doktorlar : "gorevlendirir"
    Roller ||--o{ Kullanicilar : "tanimlar"
    Kullanicilar ||--o{ Randevular : "olusturur"
    Doktorlar ||--o{ Randevular : "muayene_eder"
    Kullanicilar ||--o{ Favoriler : "kaydeder"
    Doktorlar ||--o{ Favoriler : "favorilenir"
```

---

## 📐 Normalizasyon (1NF / 2NF / 3NF) ve Tasarım Kararları

* **1NF (Atomik Değerler):** Tüm kolonlar tek ve bölünemez değer taşır (`Ad` ve `Soyad` ayrıdır; her randevu tek bir tarih ve saat satırıdır; tekrarlı grup yoktur).
* **2NF (Tam Fonksiyonel Bağımlılık):** Çoktan-çoğa (`M:N`) ilişkiler ara tablolarla çözülmüştür: `Hastane_Klinikleri(HastaneId, KlinikId)` ve `Favoriler(KullaniciId, DoktorId)` birleşik benzersiz kısıt (`UNIQUE`) taşır; hiçbir anahtar dışı alan anahtarın yalnızca bir parçasına bağımlı değildir.
* **3NF (Geçişli Bağımlılıkların Kaldırılması):**
  * `Bolgeler` tablosu ayrılarak 7 coğrafi bölge adının 81 il satırında tekrarlanması önlenmiştir (`SehirId → BolgeId → BolgeAdi`).
  * `Roller` tablosu ile rol adları `Kullanicilar`'dan ayrılmıştır (`KullaniciId → RolId → RolAdi`).
  * `Ilceler` ve `Hastaneler` tablolarına `UNIQUE(SehirId, IlceAdi)` ve `UNIQUE(IlceId, HastaneAdi)` kısıtları eklenerek tekrarlı kayıt oluşumu veritabanı seviyesinde engellenmiştir.
* **Kapasite Tek Doğruluk Kaynağı (`GunlukKap` Kararı):** `Hastane_Klinikleri.GunlukKap` kolonu kaldırılmıştır. Bölüm kapasitesi, o bölümdeki **aktif hekimlerin** `Doktorlar.GunlukKapasite` toplamından (`vw_HastaneKlinikYogunluk` ve `fn_IlceYogunluk(@Tarih)`) dinamik hesaplanır. Böylece bir hekim izinli yapıldığında veya yeni hekim eklendiğinde veri tutarsızlığı oluşmaz.
* **Randevu Durumu (`CHECK` Kararı):** `Randevular.Durum` sabit 3 yaşam döngüsü değerinden (`Aktif`, `Tamamlandi`, `Iptal`) oluştuğu ve ek meta veri gerektirmediği için ayrı lookup tablosu yerine `CHECK` kısıtı ile korunmuştur.
* **Tarih Bazlı Fonksiyonlar & View'lar:** Canlı sorgular `@Tarih` parametreli inline table-valued function'lar (`fn_DoktorYogunluk(@Tarih)`, `fn_IlceYogunluk(@Tarih)`) ile çalışır; `vw_IlYogunluk`, `vw_IlceYogunluk`, `vw_DoktorYogunluk` ve `vw_HastaneKlinikYogunluk` bugünkü tarih için özet rapor/demo görünümü sunar.

---

## ⚖️ İş Kuralları

* **Doluluk Yüzdesi Formülü:**
  $$\text{Doluluk (\%)} = \left\lfloor \frac{\text{İptal Edilmemiş Günlük Randevu Sayısı}}{\text{Aktif Günlük Kapasite}} \times 100 \right\rfloor$$
* **Yoğunluk Renk Eşikleri:**
  * 🟡 **Sarı (Az Yoğun):** `%0 – %49`
  * 🟠 **Turuncu (Orta Yoğun):** `%50 – %79`
  * 🔴 **Kırmızı (Çok Yoğun):** `%80 – %100`
* **Tahmini Çağrılma Saati:**
  $$\text{Tahmini Saat} = \text{Resmî Saat} + \text{Hekimin Ortalama Gecikmesi (dk)}$$
  *(Ortalama gecikme = `AVG(DATEDIFF(MINUTE, ResmiSaat, GercekAlinmaSaati))`)*
* **Akıllı Öneri Skoru (düşük skor = daha iyi seçenek):**
  $$\text{Skor} = \text{Doluluk (\%)} + (\text{Mesafe (km)} \times 0.8) + (\max(\text{Gecikme (dk)}, 0) \times 0.3)$$
  * *Ağırlık Gerekçesi:* Yoğunluk (`1.0`) ana karar kriteridir; `0.8` katsayısı 10 km daha uzak bir hastanenin yalnızca en az %8 daha sakinse tercih edilmesini sağlar; `0.3` gecikme katsayısı eşit doluluktaki hekimler arasında zamanında muayene edeni öne çıkarır.
* **Randevu & İptal Kuralları:**
  * Geçmiş tarihe veya 15 günden ileriye randevu alınamaz; saat yalnızca mesai slotlarından (`09:00–11:30`, `13:00–16:30`, 30 dk aralık) seçilebilir.
  * Pasif hastane veya izinli (`AktifMi = 0`) hekime randevu verilemez.
  * Hekimin günlük kapasitesi dolduğunda veya aynı hastanın aynı gün aynı klinikte aktif randevusu varsa sistem `400` döner.
  * Aynı doktor + tarih + saatte çifte aktif randevu `UX_Doktor_Tarih_Saat_Aktif` (`WHERE Durum <> 'Iptal'`) filtrelenmiş indeksi ile engellenir.
  * Yalnızca `Aktif` durumundaki randevular (sahibi veya Yönetici tarafından) iptal edilebilir.

---

## 🔌 API Uç Noktaları

| Metot | Yol | Yetki | Açıklama |
| :---: | :--- | :--- | :--- |
| `GET` | `/` | Herkese Açık | API sağlık kontrolü |
| `POST` | `/auth/login` | Herkese Açık | Giriş yapar, imzalı Bearer Token döner (5 hatalı denemede 5 dk limit) |
| `POST` | `/auth/register` | Herkese Açık | Yeni hasta kaydı (TC algoritma, `EmailStr`, 8+ karakter harf+rakam şifre) |
| `GET` | `/sehirler` | Herkese Açık | 81 il, bölge ve koordinat listesi |
| `GET` | `/ilceler/{sehir_id}` | Herkese Açık | İle ait tekrarsız ilçeler |
| `GET` | `/hastaneler/{ilce_id}` | Herkese Açık | İlçedeki aktif hastaneler |
| `GET` | `/klinikler` | Herkese Açık | Klinik listesi ve ortalama süreleri |
| `GET` | `/doktorlar/{id}/dolu-saatler?tarih=` | Herkese Açık | Hekimin seçili gündeki dolu saat slotları |
| `GET` | `/yogunluk/iller` | Herkese Açık | İl bazlı günlük kapasite & doluluk özeti |
| `GET` | `/yogunluk/ilceler/{sehir_id}?tarih=` | Herkese Açık | Gerçek kapasiteye göre tarih bazlı ilçe yoğunluğu |
| `GET` | `/yogunluk/doktorlar?tarih=&sehir_id=` | Herkese Açık | Aktif hekimlerin Pol-1/2/3 doluluk ve sapma verileri |
| `GET` | `/yogunluk/saatlik/{klinik_id}?tarih=` | Herkese Açık | Sabah/öğle/öğleden sonra saat dilimi yoğunluğu |
| `GET` | `/oneri/{sehir_id}/{klinik_id}?tarih=&lat=&lon=` | Herkese Açık | Aktif hekimler içinden doluluk+mesafe+gecikme skorlu öneri |
| `GET` | `/favoriler` | Hasta / Yönetici | Kullanıcının favori hekimleri |
| `POST` | `/favoriler/{doktor_id}` | Hasta / Yönetici | Hekimi favorilere ekler |
| `DELETE` | `/favoriler/{doktor_id}` | Hasta / Yönetici | Hekimi favorilerden çıkarır |
| `POST` | `/randevular` | Hasta / Yönetici | Tüm iş kurallarıyla yeni randevu oluşturur |
| `GET` | `/randevular/benim` | Hasta / Yönetici | Oturum açan hastanın kendi randevuları |
| `GET` | `/randevular/hasta/{hasta_id}` | Sahibi / Yönetici | Hastanın randevuları (başkasına `403`) |
| `PATCH` | `/randevular/{id}/iptal` | Sahibi / Yönetici | Sadece `Aktif` randevuyu iptal eder |
| `GET` | `/admin/ozet?tarih=&sehir_id=&limit=` | Yönetici | Günlük operasyon özeti, hekim durumları, yük dengeleme uyarıları |
| `PATCH` | `/admin/doktorlar/{id}/durum` | Yönetici | Hekimi Aktif / İzinli yapar |
| `POST` | `/admin/hastaneler` | Yönetici | Seçilen ilçeye yeni hastane ekler |
| `GET` | `/admin/hastane-klinikleri?ilce_id=` | Yönetici | Hastane-bölüm eşleşmelerini listeler |
| `POST` | `/admin/hastane-klinikleri` | Yönetici | Hastaneye yeni bölüm bağlar |
| `POST` | `/admin/doktorlar` | Yönetici | Seçilen hastane-bölüme yeni hekim ekler |

---

## 🎨 Ekran Tasarımları ve Tasarım Kararlarım

| Ekran Tasarımı | Nasıl ve Neden Böyle Yaptım? |
| :--- | :--- |
| <img src="./tasarimlar/Giriş 2 - Mavi Kapak %26 Kart.png" width="220" /> | **1. Giriş & Kayıt Ekranı:** Güven veren mavi kapak ve yüzen beyaz kart. Hasta ve Yönetici girişleri MSSQL + PBKDF2 doğrulamalı tek uygulamada toplandı. |
| <img src="./tasarimlar/Sayfa 2 - MHRS Randevu Ara.png" width="220" /> | **2. Randevu Ara (MHRS Tarzı):** Sade MHRS düzeni korundu. Alan doldurulunca yanında **Sarı / Turuncu / Kırmızı** canlı `Yoğunluk` butonu çıkar; dolu saatler devre dışı bırakılır. |
| <img src="./tasarimlar/Detay 1 - İl Yoğunluk %26 Grafik.png" width="220" /> | **3. Şehir İçi Hastane & Akıllı Öneri:** İl yanındaki buton yalnızca seçili ilin içindeki hastaneleri karşılaştırır; İl + Klinik seçilince en dengeli öneri kartı çıkar. |
| <img src="./tasarimlar/Detay 2 - İlçe Yoğunluk %26 Grafik.png" width="220" /> | **4. İlçe Yoğunluk Detayı:** Gerçek aktif hekim kapasitesine göre ilçe bazlı doluluk oranları grafikle karşılaştırılır. |
| <img src="./tasarimlar/Detay 3 - Klinik Yoğunluk %26 Grafik.png" width="220" /> | **5. Klinik (Pol-1 / Pol-2 / Pol-3) & Saatlik Detay:** Aynı polikliniğin farklı odaları ve en sakin saat dilimleri grafikle gösterilir. |
| <img src="./tasarimlar/Detay 4 - Hastane Yoğunluk %26 Grafik.png" width="220" /> | **6. Hastane Yoğunluk Detayı:** Seçili hastanedeki polikliniklerin doluluk oranları listelenir. |
| <img src="./tasarimlar/Detay 5 - Hekim Yoğunluk %26 Grafik.png" width="220" /> | **7. Hekim Yoğunluk Detayı:** Doktorun doluluğu, ortalama tedavi süresi ve resmî saatten önde/geride tahmini çağrılma saati sunulur. |

---

## 🚀 Kurulum, Çalıştırma ve Testler

1. **Veritabanı (MSSQL — Sıfırdan Temiz Kurulum):**
   `hastane projesi sql/` klasöründeki dosyaları sırayla çalıştırın:
   * `01_sema.sql` → 11 tablo + benzersiz kısıtlar
   * `02_ornek_veri.sql` → 7 bölge, 81 il, PBKDF2 demo kullanıcılar ve bugünkü tarihli simülasyon verileri
   * `03_view_index.sql` → Çifte randevu indeksi, performans indeksleri, `@Tarih` TVF'leri ve rapor View'ları
2. **Backend (FastAPI):**
   ```zsh
   cd backend
   cp .env.example .env   # MSSQL_PASSWORD, AUTH_SECRET ve CORS_ORIGINS ayarlayın
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
   > **Güvenlik Notu (`AUTH_SECRET`):** `.env` içinde sabit bir `AUTH_SECRET` tanımlanmazsa uygulama uyarı verip rastgele geçici bir anahtar üretir; bu durumda sunucu her yeniden başlatıldığında mevcut kullanıcı oturumları geçersiz olur.
3. **Otomatik Testler (`pytest`):**
   ```zsh
   cd backend
   source .venv/bin/activate
   pytest -v
   ```
4. **Mobil Uygulama (Expo):**
   ```zsh
   cd mobile
   npm install
   npx expo start
   ```
   *(API adresi geliştirme bilgisayarının IP'sinden otomatik algılanır; dilerseniz `EXPO_PUBLIC_API_URL` ile özel adres verebilirsiniz.)*

---

## 🔮 Bilinen Sınırlamalar ve Gelecek Çalışmalar

* **Resmî MHRS Entegrasyonu:** Şu an şeffaf simülasyon verisi kullanılmaktadır; resmî Sağlık Bakanlığı/MHRS servisleri açıldığında modüler adaptör katmanı ile canlı veriye bağlanabilir.
* **Anlık Bildirimler (Push Notifications):** Firebase Cloud Messaging (FCM) ile randevu hatırlatma ve sıra yaklaşınca bildirim gönderimi eklenebilir.
* **Canlı Harita & GPS Konum:** `expo-location` ve etkileşimli harita (`react-native-maps`) ile hastanelerin gerçek kullanıcı konumundan yol tarifi ve harita üzerinde renkli pinlerle gösterimi sağlanabilir.
* **Makine Öğrenmesi ile Yoğunluk Tahmini:** Geçmiş randevu, mevsim ve gün verileriyle zaman serisi / regresyon modelleri kullanılarak gelecek günlerin yoğunluk ve gecikme tahmini yapılabilir.
