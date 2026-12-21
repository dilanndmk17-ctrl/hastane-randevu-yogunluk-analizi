USE HastaneRandevuDB;
GO
INSERT INTO roller(rolAdi)
VALUES
('hasta'),
('yönetici');

INSERT INTO Sehirler (SehirId, SehirAdi, Bolge, Enlem, Boylam)
VALUES
(23, N'Elazığ',     N'Doğu Anadolu',      38.674816, 39.222515),
    (44, N'Malatya',    N'Doğu Anadolu',      38.355190, 38.309460),
    (62, N'Tunceli',    N'Doğu Anadolu',      39.107986, 39.540167),
    (12, N'Bingöl',     N'Doğu Anadolu',      38.885465, 40.496625),
    (21, N'Diyarbakır', N'Güneydoğu Anadolu', 37.914410, 40.230629);

INSERT INTO Ilceler (SehirId, IlceAdi)
VALUES
    (23, N'Merkez'),
    (23, N'Kovancılar'),
    (23, N'Karakoçan'),
    (23, N'Palu');

INSERT INTO HASTANELER (IlceId, HastaneAdi, Adres, TELEFON, ENLEM, BOYLAM, AktifMi)
VALUES
    (1, N'Fethi Sekin Şehir Hastanesi',  N'Ulukent Mah. Elazığ',  N'0424 606 60 00', 38.678900, 39.254200, 1),
    (1, N'Fırat Üniversitesi Hastanesi', N'Üniversite Mah. Elazığ', N'0424 233 35 55', 38.681200, 39.201500, 1),
    (1, N'Elazığ Harput Devlet Hastanesi', N'Merkez / Elazığ',     N'0424 238 10 00', 38.672500, 39.218000, 1),
    (2, N'Kovancılar Devlet Hastanesi',  N'Kovancılar / Elazığ',  N'0424 611 20 10', 38.716500, 39.865400, 1);

    INSERT INTO Klınikler (KlınikAdi, OTM_SURE)
VALUES
    (N'İç Hastalıkları (Dahiliye)', 35),
    (N'Göz Hastalıkları',           25),
    (N'Kardiyoloji',                40),
    (N'Ortopedi ve Travmatoloji',   30);

INSERT INTO Hastane_klınkleri (hastaneId,KlınikId,Gunluk_kap)
VALUES
(1,1,10),
(1,2,5),
(3,4,6),
(4,2,5);

INSERT INTO Kullanicilar (RolId, TcKimlikNo, Ad, Soyad, Email, SifreHash, Telefon)
VALUES
    (1, '11111111111', N'Dilan',  N'Demirkesen', N'dilan@ornek.com',  N'HASH_1234', N'05001112233'),
    (1, '22222222222', N'Ayşe',   N'Yılmaz',     N'ayse@ornek.com',   N'HASH_1234', N'05002223344'),
    (1, '33333333333', N'Mehmet', N'Kaya',       N'mehmet@ornek.com', N'HASH_1234', N'05003334455'),
    (2, '99999999999', N'Admin',  N'Yönetici',   N'admin@ornek.com',  N'HASH_ADMIN', N'05009998877');

INSERT INTO Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, GunlukKapasite, AktifMi)
VALUES
    (1, N'Uzm. Dr.',  N'Ahmet',  N'Yılmaz', 10, 1),
    (1, N'Doç. Dr.',  N'Elif',   N'Demir',  10, 1), 
    (3, N'Prof. Dr.', N'Murat',  N'Kaya',   12, 1),
    (4, N'Uzm. Dr.',  N'Zeynep', N'Çelik',  15, 1);


INSERT INTO Randevular (HastaId,DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
VALUES
   
    (1, 1, '2026-12-24', '09:00', '09:15', '09:50', N'Tamamlandi'),
    (2, 1, '2026-12-24', '09:30', '09:48', '10:25', N'Tamamlandi'),
    (3, 1, '2026-12-24', '10:00', '10:20', '10:55', N'Tamamlandi'),
    (1, 1, '2026-12-24', '10:30', '10:48', '11:23', N'Tamamlandi'),
    (2, 1, '2026-12-24', '11:00', NULL,    NULL,    N'Aktif'),
    (3, 1, '2026-12-24', '11:30', NULL,    NULL,    N'Aktif'),
    (1, 1, '2026-12-24', '13:30', NULL,    NULL,    N'Aktif'),
    (2, 1, '2026-12-24', '14:00', NULL,    NULL,    N'Aktif'),  

        (1, 3, '2026-12-24', '09:30', '09:38', '10:08', N'Tamamlandi'),
    (2, 3, '2026-12-24', '10:30', '10:40', '11:10', N'Tamamlandi'),
    (3, 3, '2026-12-24', '11:00', NULL,    NULL,    N'Aktif'),
        (1, 4, '2026-12-24', '14:00', '13:55', '14:20', N'Tamamlandi'),
    (2, 4, '2026-12-24', '15:00', '14:56', '15:20', N'Tamamlandi');

USE HastaneRandevuDB;
GO


SELECT
    h.HastaneAdi,
    k.KlınikAdi,
    d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS Doktor,
    COUNT(r.RandevuId) AS AlinanRandevu,
    d.GunlukKapasite,
    (COUNT(r.RandevuId) * 100) / d.GunlukKapasite AS DolulukYuzdesi,
    CASE
        WHEN (COUNT(r.RandevuId) * 100) / d.GunlukKapasite >= 80 THEN N'Kırmızı (Çok Yoğun)'
        WHEN (COUNT(r.RandevuId) * 100) / d.GunlukKapasite >= 50 THEN N'Turuncu (Orta Yoğun)'
        ELSE N'Sarı (Az Yoğun)'
    END AS YogunlukRengi,
    AVG(DATEDIFF(MINUTE, r.GercekAlinmaSaati, r.MuayeneBitisSaati)) AS OrtTedaviSuresiDk,
    AVG(DATEDIFF(MINUTE, r.ResmiSaat, r.GercekAlinmaSaati)) AS ResmiSaattenFarkDk
FROM Doktorlar d
JOIN Hastane_klınkleri hk ON d.HastaneKlinikId = hk.Hastane_klınkId
JOIN HASTANELER h ON hk.HastaneId = h.HastaneId
JOIN Klınikler k ON hk.KlınikId = k.KlınikId
LEFT JOIN Randevular r ON d.DoktorId = r.DoktorId AND r.Durum <> N'Iptal'
GROUP BY h.HastaneAdi, k.KlınikAdi, d.Unvan, d.Ad, d.Soyad, d.GunlukKapasite
ORDER BY DolulukYuzdesi DESC;

USE HastaneRandevuDB;


INSERT INTO Sehirler (SehirId, SehirAdi, Bolge, Enlem, Boylam)
SELECT v.SehirId, v.SehirAdi, v.Bolge, v.Enlem, v.Boylam
FROM (VALUES
    (1,  N'Adana',          N'Akdeniz',           37.000000, 35.321333),
    (2,  N'Adıyaman',       N'Güneydoğu Anadolu', 37.764751, 38.278561),
    (3,  N'Afyonkarahisar', N'Ege',               38.750714, 30.556692),
    (4,  N'Ağrı',           N'Doğu Anadolu',      39.719074, 43.050591),
    (5,  N'Amasya',         N'Karadeniz',         40.649910, 35.835319),
    (6,  N'Ankara',         N'İç Anadolu',        39.933365, 32.859741),
    (7,  N'Antalya',        N'Akdeniz',           36.896891, 30.713323),
    (8,  N'Artvin',         N'Karadeniz',         41.182778, 41.818333),
    (9,  N'Aydın',          N'Ege',               37.856041, 27.841631),
    (10, N'Balıkesir',      N'Marmara',           39.648369, 27.882610),
    (11, N'Bilecik',        N'Marmara',           40.145129, 29.979870),
    (12, N'Bingöl',         N'Doğu Anadolu',      38.885465, 40.496625),
    (13, N'Bitlis',         N'Doğu Anadolu',      38.400578, 42.109490),
    (14, N'Bolu',           N'Karadeniz',         40.739194, 31.608909),
    (15, N'Burdur',         N'Akdeniz',           37.720278, 30.290833),
    (16, N'Bursa',          N'Marmara',           40.188528, 29.060964),
    (17, N'Çanakkale',      N'Marmara',           40.155312, 26.414160),
    (18, N'Çankırı',        N'İç Anadolu',        40.601342, 33.613422),
    (19, N'Çorum',          N'Karadeniz',         40.550556, 34.955556),
    (20, N'Denizli',        N'Ege',               37.776520, 29.086390),
    (21, N'Diyarbakır',     N'Güneydoğu Anadolu', 37.914410, 40.230629),
    (22, N'Edirne',         N'Marmara',           41.681808, 26.562269),
    (23, N'Elazığ',         N'Doğu Anadolu',      38.674816, 39.222515),
    (24, N'Erzincan',       N'Doğu Anadolu',      39.750000, 39.500000),
    (25, N'Erzurum',        N'Doğu Anadolu',      39.904318, 41.267885),
    (26, N'Eskişehir',      N'İç Anadolu',        39.776667, 30.520556),
    (27, N'Gaziantep',      N'Güneydoğu Anadolu', 37.066222, 37.383320),
    (28, N'Giresun',        N'Karadeniz',         40.912811, 38.389530),
    (29, N'Gümüşhane',      N'Karadeniz',         40.460278, 39.481389),
    (30, N'Hakkari',        N'Doğu Anadolu',      37.574444, 43.740833),
    (31, N'Hatay',          N'Akdeniz',           36.401849, 36.349810),
    (32, N'Isparta',        N'Akdeniz',           37.764771, 30.556561),
    (33, N'Mersin',         N'Akdeniz',           36.812104, 34.641481),
    (34, N'İstanbul',       N'Marmara',           41.008238, 28.978359),
    (35, N'İzmir',          N'Ege',               38.423734, 27.142826),
    (36, N'Kars',           N'Doğu Anadolu',      40.601338, 43.097452),
    (37, N'Kastamonu',      N'Karadeniz',         41.388710, 33.782730),
    (38, N'Kayseri',        N'İç Anadolu',        38.731220, 35.478729),
    (39, N'Kırklareli',     N'Marmara',           41.733333, 27.216667),
    (40, N'Kırşehir',       N'İç Anadolu',        39.142500, 34.170833),
    (41, N'Kocaeli',        N'Marmara',           40.853270, 29.881520),
    (42, N'Konya',          N'İç Anadolu',        37.874642, 32.493156),
    (43, N'Kütahya',        N'Ege',               39.416667, 29.983333),
    (44, N'Malatya',        N'Doğu Anadolu',      38.355190, 38.309460),
    (45, N'Manisa',         N'Ege',               38.619100, 27.428900),
    (46, N'Kahramanmaraş',  N'Akdeniz',           37.585833, 36.937147),
    (47, N'Mardin',         N'Güneydoğu Anadolu', 37.321163, 40.724477),
    (48, N'Muğla',          N'Ege',               37.215278, 28.363611),
    (49, N'Muş',            N'Doğu Anadolu',      38.743293, 41.506482),
    (50, N'Nevşehir',       N'İç Anadolu',        38.624423, 34.723969),
    (51, N'Niğde',          N'İç Anadolu',        37.966667, 34.683333),
    (52, N'Ordu',           N'Karadeniz',         40.983879, 37.876411),
    (53, N'Rize',           N'Karadeniz',         41.020050, 40.523449),
    (54, N'Sakarya',        N'Marmara',           40.756878, 30.378137),
    (55, N'Samsun',         N'Karadeniz',         41.286670, 36.330000),
    (56, N'Siirt',          N'Güneydoğu Anadolu', 37.933333, 41.950000),
    (57, N'Sinop',          N'Karadeniz',         42.023140, 35.153069),
    (58, N'Sivas',          N'İç Anadolu',        39.747662, 37.017879),
    (59, N'Tekirdağ',       N'Marmara',           40.983333, 27.516667),
    (60, N'Tokat',          N'Karadeniz',         40.316667, 36.550000),
    (61, N'Trabzon',        N'Karadeniz',         41.002697, 39.716763),
    (62, N'Tunceli',        N'Doğu Anadolu',      39.107986, 39.540167),
    (63, N'Şanlıurfa',      N'Güneydoğu Anadolu', 37.167404, 38.795515),
    (64, N'Uşak',           N'Ege',               38.682301, 29.408190),
    (65, N'Van',            N'Doğu Anadolu',      38.494167, 43.380000),
    (66, N'Yozgat',         N'İç Anadolu',        39.818081, 34.814689),
    (67, N'Zonguldak',      N'Karadeniz',         41.456409, 31.798731),
    (68, N'Aksaray',        N'İç Anadolu',        38.368690, 34.036980),
    (69, N'Bayburt',        N'Karadeniz',         40.255169, 40.224880),
    (70, N'Karaman',        N'İç Anadolu',        37.175930, 33.228748),
    (71, N'Kırıkkale',      N'İç Anadolu',        39.846821, 33.515251),
    (72, N'Batman',         N'Güneydoğu Anadolu', 37.881168, 41.135090),
    (73, N'Şırnak',         N'Güneydoğu Anadolu', 37.516389, 42.461111),
    (74, N'Bartın',         N'Karadeniz',         41.634444, 32.337500),
    (75, N'Ardahan',        N'Doğu Anadolu',      41.110481, 42.702171),
    (76, N'Iğdır',          N'Doğu Anadolu',      39.916667, 44.033333),
    (77, N'Yalova',         N'Marmara',           40.650000, 29.266667),
    (78, N'Karabük',        N'Karadeniz',         41.206100, 32.620350),
    (79, N'Kilis',          N'Güneydoğu Anadolu', 36.718399, 37.121220),
    (80, N'Osmaniye',       N'Akdeniz',           37.074167, 36.247778),
    (81, N'Düzce',          N'Karadeniz',         40.843849, 31.156540)
) AS v(SehirId, SehirAdi, Bolge, Enlem, Boylam)
WHERE NOT EXISTS (SELECT 1 FROM Sehirler s WHERE s.SehirId = v.SehirId);
GO

SELECT COUNT(*) AS ToplamSehirSayisi FROM Sehirler;
GO
USE HastaneRandevuDB;
GO

-- ============================================================
-- 1. 81 İLİN TAMAMINA OTOMATİK MERKEZ İLÇE & ÖRNEK HASTANE
-- ============================================================

-- Henüz ilçesi olmayan 76 ile 'Merkez' ilçesi ekle
INSERT INTO Ilceler (SehirId, IlceAdi)
SELECT s.SehirId, N'Merkez'
FROM Sehirler s
WHERE NOT EXISTS (SELECT 1 FROM Ilceler i WHERE i.SehirId = s.SehirId);
GO

-- Henüz hastanesi olmayan ilçelere örnek Devlet/Şehir Hastanesi ekle
INSERT INTO HASTANELER (IlceId, HastaneAdi, Adres, TELEFON, ENLEM, BOYLAM, AktifMi)
SELECT i.IlceId, s.SehirAdi + N' Eğitim ve Araştırma Hastanesi', s.SehirAdi + N' Merkez', N'0000 000 00 00', s.Enlem, s.Boylam, 1
FROM Ilceler i
JOIN Sehirler s ON i.SehirId = s.SehirId
WHERE i.IlceAdi = N'Merkez'
  AND NOT EXISTS (SELECT 1 FROM HASTANELER h WHERE h.IlceId = i.IlceId);
GO

-- ============================================================
-- 2. ÇİFTE RANDEVU KORUMASI (İPTAL EDİLİNCE SAAT TEKRAR AÇILIR)
-- ============================================================
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Doktor_Tarih_Saat_Aktif')
CREATE UNIQUE INDEX UX_Doktor_Tarih_Saat_Aktif
ON Randevular (DoktorId, RandevuTarihi, ResmiSaat)
WHERE Durum <> N'Iptal';
GO

-- ============================================================
-- 3. FİGMA 5 DETAY EKRANI İÇİN HAZIR ANALİZ VIEW'LARI
-- ============================================================

-- DETAY 1: İl Bazlı Yoğunluk Analizi
CREATE OR ALTER VIEW vw_IlYogunluk AS
SELECT
    s.SehirId,
    s.SehirAdi,
    s.Bolge,
    s.Enlem,
    s.Boylam,
    COUNT(DISTINCT h.HastaneId) AS HastaneSayisi,
    COUNT(r.RandevuId) AS ToplamRandevu,
    ISNULL(SUM(DISTINCT d.GunlukKapasite), 20) AS ToplamKapasite,
    CASE
        WHEN ISNULL(SUM(DISTINCT d.GunlukKapasite), 0) = 0 THEN 0
        ELSE (COUNT(r.RandevuId) * 100) / SUM(DISTINCT d.GunlukKapasite)
    END AS DolulukYuzdesi
FROM Sehirler s
LEFT JOIN Ilceler i ON s.SehirId = i.SehirId
LEFT JOIN HASTANELER h ON i.IlceId = h.IlceId
LEFT JOIN Hastane_klınkleri hk ON h.HastaneId = hk.HastaneId
LEFT JOIN Doktorlar d ON hk.Hastane_klınkId = d.HastaneKlinikId
LEFT JOIN Randevular r ON d.DoktorId = r.DoktorId AND r.Durum <> N'Iptal'
GROUP BY s.SehirId, s.SehirAdi, s.Bolge, s.Enlem, s.Boylam;
GO

-- DETAY 2: İlçe Bazlı Yoğunluk Analizi
CREATE OR ALTER VIEW vw_IlceYogunluk AS
SELECT
    s.SehirId,
    s.SehirAdi,
    i.IlceId,
    i.IlceAdi,
    COUNT(DISTINCT h.HastaneId) AS HastaneSayisi,
    COUNT(r.RandevuId) AS ToplamRandevu
FROM Ilceler i
JOIN Sehirler s ON i.SehirId = s.SehirId
LEFT JOIN HASTANELER h ON i.IlceId = h.IlceId
LEFT JOIN Hastane_klınkleri hk ON h.HastaneId = hk.HastaneId
LEFT JOIN Doktorlar d ON hk.Hastane_klınkId = d.HastaneKlinikId
LEFT JOIN Randevular r ON d.DoktorId = r.DoktorId AND r.Durum <> N'Iptal'
GROUP BY s.SehirId, s.SehirAdi, i.IlceId, i.IlceAdi;
GO

-- DETAY 3: Klinik Günlük Yoğunluk Tahmini
CREATE OR ALTER VIEW vw_KlinikGunlukYogunluk AS
SELECT
    k.KlınikId,
    k.KlınikAdi,
    k.OTM_SURE AS OrtMuayeneSuresiDk,
    r.RandevuTarihi,
    COUNT(r.RandevuId) AS AlinanRandevu,
    AVG(DATEDIFF(MINUTE, r.ResmiSaat, r.GercekAlinmaSaati)) AS OrtSapmaDk
FROM Klınikler k
JOIN Hastane_klınkleri hk ON k.KlınikId = hk.KlınikId
JOIN Doktorlar d ON hk.Hastane_klınkId = d.HastaneKlinikId
JOIN Randevular r ON d.DoktorId = r.DoktorId AND r.Durum <> N'Iptal'
GROUP BY k.KlınikId, k.KlınikAdi, k.OTM_SURE, r.RandevuTarihi;
GO

-- DETAY 4: Hastane & Poliklinik Karşılaştırması
CREATE OR ALTER VIEW vw_HastaneKlinikYogunluk AS
SELECT
    h.HastaneId,
    h.HastaneAdi,
    h.IlceId,
    h.ENLEM,
    h.BOYLAM,
    k.KlınikId,
    k.KlınikAdi,
    hk.GUNLUK_KAP AS GunlukKapasite,
    COUNT(r.RandevuId) AS AlinanRandevu,
    (COUNT(r.RandevuId) * 100) / hk.GUNLUK_KAP AS DolulukYuzdesi,
    AVG(DATEDIFF(MINUTE, r.GercekAlinmaSaati, r.MuayeneBitisSaati)) AS OrtTedaviSuresiDk,
    AVG(DATEDIFF(MINUTE, r.ResmiSaat, r.GercekAlinmaSaati)) AS ResmiSaattenFarkDk
FROM Hastane_klınkleri hk
JOIN HASTANELER h ON hk.HastaneId = h.HastaneId
JOIN Klınikler k ON hk.KlınikId = k.KlınikId
LEFT JOIN Doktorlar d ON hk.Hastane_klınkId = d.HastaneKlinikId
LEFT JOIN Randevular r ON d.DoktorId = r.DoktorId AND r.Durum <> N'Iptal'
GROUP BY h.HastaneId, h.HastaneAdi, h.IlceId, h.ENLEM, h.BOYLAM, k.KlınikId, k.KlınikAdi, hk.GUNLUK_KAP;
GO


CREATE OR ALTER VIEW vw_DoktorYogunluk AS
SELECT
    d.DoktorId,
    d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
    h.HastaneId,
    h.HastaneAdi,
    k.KlınikId,
    k.KlınikAdi,
    d.GunlukKapasite,
    COUNT(r.RandevuId) AS AlinanRandevu,
    (COUNT(r.RandevuId) * 100) / d.GunlukKapasite AS DolulukYuzdesi,
    CASE
        WHEN (COUNT(r.RandevuId) * 100) / d.GunlukKapasite >= 80 THEN N'Kırmızı'
        WHEN (COUNT(r.RandevuId) * 100) / d.GunlukKapasite >= 50 THEN N'Turuncu'
        ELSE N'Sarı'
    END AS YogunlukRengi,
    AVG(DATEDIFF(MINUTE, r.GercekAlinmaSaati, r.MuayeneBitisSaati)) AS OrtTedaviSuresiDk,
    AVG(DATEDIFF(MINUTE, r.ResmiSaat, r.GercekAlinmaSaati)) AS ResmiSaattenFarkDk
FROM Doktorlar d
JOIN Hastane_klınkleri hk ON d.HastaneKlinikId = hk.Hastane_klınkId
JOIN HASTANELER h ON hk.HastaneId = h.HastaneId
JOIN Klınikler k ON hk.KlınikId = k.KlınikId
LEFT JOIN Randevular r ON d.DoktorId = r.DoktorId AND r.Durum <> N'Iptal'
GROUP BY d.DoktorId, d.Unvan, d.Ad, d.Soyad, h.HastaneId, h.HastaneAdi, k.KlınikId, k.KlınikAdi, d.GunlukKapasite;
GO

SELECT * FROM vw_DoktorYogunluk ORDER BY DolulukYuzdesi DESC;

USE HastaneRandevuDB;
GO


INSERT INTO Hastane_klınkleri (HastaneId, KlınikId, GUNLUK_KAP)
SELECT h.HastaneId, k.KlınikId, 10
FROM HASTANELER h
CROSS JOIN Klınikler k
WHERE k.KlınikId IN (1, 2)
  AND NOT EXISTS (
      SELECT 1 FROM Hastane_klınkleri hk
      WHERE hk.HastaneId = h.HastaneId AND hk.KlınikId = k.KlınikId
  );


INSERT INTO Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, GunlukKapasite, AktifMi)
SELECT
    hk.Hastane_klınkId,
    CASE WHEN hk.KlınikId = 1 THEN N'Uzm. Dr.' ELSE N'Op. Dr.' END,
    s.SehirAdi,
    CASE WHEN hk.KlınikId = 1 THEN N'Dahiliye Hekimi' ELSE N'Göz Hekimi' END,
    10,
    1
FROM Hastane_klınkleri hk
JOIN HASTANELER h ON hk.HastaneId = h.HastaneId
JOIN Ilceler i ON h.IlceId = i.IlceId
JOIN Sehirler s ON i.SehirId = s.SehirId
WHERE NOT EXISTS (
    SELECT 1 FROM Doktorlar d WHERE d.HastaneKlinikId = hk.Hastane_klınkId
);


;WITH Saatler AS (
    SELECT 1 AS Sira, CAST('09:00' AS TIME) AS Saat UNION ALL
    SELECT 2, '09:30' UNION ALL
    SELECT 3, '10:00' UNION ALL
    SELECT 4, '10:30' UNION ALL
    SELECT 5, '11:00' UNION ALL
    SELECT 6, '13:30' UNION ALL
    SELECT 7, '14:00' UNION ALL
    SELECT 8, '14:30' UNION ALL
    SELECT 9, '15:00'
)
INSERT INTO Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
SELECT
    1,
    d.DoktorId,
    '2026-12-24',
    st.Saat,
    DATEADD(MINUTE, (ABS(CHECKSUM(d.DoktorId)) % 25) - 5, st.Saat),
    DATEADD(MINUTE, (ABS(CHECKSUM(d.DoktorId)) % 25) + 20, st.Saat),
    N'Tamamlandi'
FROM Doktorlar d
JOIN Saatler st ON st.Sira <= (ABS(CHECKSUM(d.DoktorId)) % 9) + 1
WHERE NOT EXISTS (
    SELECT 1 FROM Randevular r
    WHERE r.DoktorId = d.DoktorId
      AND r.RandevuTarihi = '2026-12-24'
      AND r.ResmiSaat = st.Saat
);
GO

SELECT TOP 10 SehirAdi, DolulukYuzdesi, ToplamRandevu
FROM vw_IlYogunluk
ORDER BY DolulukYuzdesi DESC;

USE HastaneRandevuDB;
GO

-- 1. Doktorlar tablosuna MuayeneYeri (Pol-1, Pol-2, Pol-3) kolonu ekle
IF COL_LENGTH('Doktorlar', 'MuayeneYeri') IS NULL
    ALTER TABLE Doktorlar ADD MuayeneYeri NVARCHAR(40) NOT NULL DEFAULT N'Pol-1';
GO

-- 2. Fethi Sekin Dahiliye için Pol-1 (Kırmızı), Pol-2 (Sarı), Pol-3 (Turuncu) kur
UPDATE Doktorlar SET MuayeneYeri = N'Pol-1' WHERE DoktorId = 1;
UPDATE Doktorlar SET MuayeneYeri = N'Pol-2' WHERE DoktorId = 2;

IF NOT EXISTS (SELECT 1 FROM Doktorlar WHERE Ad = N'Kemal' AND Soyad = N'Arslan')
INSERT INTO Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, GunlukKapasite, AktifMi, MuayeneYeri)
VALUES (1, N'Uzm. Dr.', N'Kemal', N'Arslan', 10, 1, N'Pol-3');
GO

-- Pol-2 (Elif Demir) için 2 sakin randevu (%20 Sarı)
INSERT INTO Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
SELECT 1, 2, '2026-12-24', s.Saat, s.Gercek, s.Bitis, N'Tamamlandi'
FROM (VALUES
    (CAST('09:00' AS TIME), CAST('09:00' AS TIME), CAST('09:22' AS TIME)),
    (CAST('10:00' AS TIME), CAST('09:58' AS TIME), CAST('10:20' AS TIME))
) s(Saat, Gercek, Bitis)
WHERE NOT EXISTS (
    SELECT 1 FROM Randevular r WHERE r.DoktorId = 2 AND r.RandevuTarihi = '2026-12-24' AND r.ResmiSaat = s.Saat
);

-- Pol-3 (Kemal Arslan) için 6 orta yoğun randevu (%60 Turuncu)
DECLARE @KemalId INT = (SELECT TOP 1 DoktorId FROM Doktorlar WHERE Ad = N'Kemal' AND Soyad = N'Arslan');
IF @KemalId IS NOT NULL
INSERT INTO Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
SELECT 1, @KemalId, '2026-12-24', s.Saat, DATEADD(MINUTE, 9, s.Saat), DATEADD(MINUTE, 36, s.Saat), N'Tamamlandi'
FROM (VALUES
    (CAST('09:00' AS TIME)), (CAST('09:30' AS TIME)), (CAST('10:00' AS TIME)),
    (CAST('10:30' AS TIME)), (CAST('11:00' AS TIME)), (CAST('14:00' AS TIME))
) s(Saat)
WHERE NOT EXISTS (
    SELECT 1 FROM Randevular r WHERE r.DoktorId = @KemalId AND r.RandevuTarihi = '2026-12-24' AND r.ResmiSaat = s.Saat
);
GO

-- 3. Büyük illere ek ilçeler ekle
INSERT INTO Ilceler (SehirId, IlceAdi)
SELECT v.SehirId, v.IlceAdi
FROM (VALUES
    (34, N'Kadıköy'), (34, N'Beşiktaş'), (34, N'Üsküdar'),
    (6, N'Çankaya'), (6, N'Keçiören'),
    (35, N'Konak'), (35, N'Bornova'),
    (44, N'Battalgazi'), (44, N'Yeşilyurt')
) v(SehirId, IlceAdi)
WHERE NOT EXISTS (SELECT 1 FROM Ilceler i WHERE i.SehirId = v.SehirId AND i.IlceAdi = v.IlceAdi);
GO

-- 4. vw_DoktorYogunluk VIEW'ını MuayeneYeri + AktifMi + İl/İlçe + Koordinat ile güncelle
CREATE OR ALTER VIEW vw_DoktorYogunluk AS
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
LEFT JOIN Randevular r ON d.DoktorId = r.DoktorId AND r.Durum <> N'Iptal'
GROUP BY d.DoktorId, d.Unvan, d.Ad, d.Soyad, d.MuayeneYeri, d.AktifMi, s.SehirId, s.SehirAdi, i.IlceId, i.IlceAdi,
         h.HastaneId, h.HastaneAdi, h.ENLEM, h.BOYLAM, s.Enlem, s.Boylam, k.KlınikId, k.KlınikAdi, d.GunlukKapasite;
GO

-- 4b. vw_IlceYogunluk VIEW'ını gerçek kapasiteye göre güncelle
CREATE OR ALTER VIEW vw_IlceYogunluk AS
SELECT
    s.SehirId,
    s.SehirAdi,
    i.IlceId,
    i.IlceAdi,
    COUNT(DISTINCT h.HastaneId) AS HastaneSayisi,
    ISNULL(SUM(d.GunlukKapasite), 0) AS ToplamKapasite,
    COUNT(r.RandevuId) AS ToplamRandevu
FROM Ilceler i
JOIN Sehirler s ON i.SehirId = s.SehirId
LEFT JOIN HASTANELER h ON i.IlceId = h.IlceId AND h.AktifMi = 1
LEFT JOIN Hastane_klınkleri hk ON h.HastaneId = hk.HastaneId
LEFT JOIN Doktorlar d ON hk.Hastane_klınkId = d.HastaneKlinikId AND d.AktifMi = 1
LEFT JOIN Randevular r ON d.DoktorId = r.DoktorId AND r.Durum <> N'Iptal'
GROUP BY s.SehirId, s.SehirAdi, i.IlceId, i.IlceAdi;
GO

-- 5. Saatlik Yoğunluk VIEW'ı (Hangi saat dilimi daha sakin?)
CREATE OR ALTER VIEW vw_SaatlikYogunluk AS
SELECT
    k.KlınikId,
    k.KlınikAdi,
    CASE
        WHEN DATEPART(HOUR, r.ResmiSaat) < 11 THEN N'09:00 - 11:00 (Sabah)'
        WHEN DATEPART(HOUR, r.ResmiSaat) < 13 THEN N'11:00 - 13:00 (Öğle)'
        ELSE N'13:30 - 16:00 (Öğleden Sonra)'
    END AS SaatDilimi,
    COUNT(r.RandevuId) AS RandevuSayisi
FROM Randevular r
JOIN Doktorlar d ON r.DoktorId = d.DoktorId
JOIN Hastane_klınkleri hk ON d.HastaneKlinikId = hk.Hastane_klınkId
JOIN Klınikler k ON hk.KlınikId = k.KlınikId
WHERE r.Durum <> N'Iptal'
GROUP BY k.KlınikId, k.KlınikAdi,
    CASE
        WHEN DATEPART(HOUR, r.ResmiSaat) < 11 THEN N'09:00 - 11:00 (Sabah)'
        WHEN DATEPART(HOUR, r.ResmiSaat) < 13 THEN N'11:00 - 13:00 (Öğle)'
        ELSE N'13:30 - 16:00 (Öğleden Sonra)'
    END;
GO



-- ============================================================
-- BÖLÜM: TEKRAR ÇALIŞTIRILABİLİR MİGRASYON (A.1 - A.7)
-- Mevcut veritabanını PascalCase, 3NF (Bolgeler, Favoriler),
-- tekrarsız kayıtlar, indeksler ve tarihli TVF'lere yükseltir.
-- ============================================================
USE HastaneRandevuDB;
GO

-- A.1 Tablo ve Kolon Yeniden Adlandırma (sp_rename)
IF OBJECT_ID(N'dbo.Klınikler', N'U') IS NOT NULL
    EXEC sp_rename N'dbo.Klınikler', N'Klinikler';
IF COL_LENGTH(N'dbo.Klinikler', N'KlınikId') IS NOT NULL
    EXEC sp_rename N'dbo.Klinikler.KlınikId', N'KlinikId', N'COLUMN';
IF COL_LENGTH(N'dbo.Klinikler', N'KlınikAdi') IS NOT NULL
    EXEC sp_rename N'dbo.Klinikler.KlınikAdi', N'KlinikAdi', N'COLUMN';
IF COL_LENGTH(N'dbo.Klinikler', N'OTM_SURE') IS NOT NULL
    EXEC sp_rename N'dbo.Klinikler.OTM_SURE', N'OrtSure', N'COLUMN';

IF OBJECT_ID(N'dbo.Hastane_klınkleri', N'U') IS NOT NULL
    EXEC sp_rename N'dbo.Hastane_klınkleri', N'Hastane_Klinikleri';
IF COL_LENGTH(N'dbo.Hastane_Klinikleri', N'Hastane_klınkId') IS NOT NULL
    EXEC sp_rename N'dbo.Hastane_Klinikleri.Hastane_klınkId', N'HastaneKlinikId', N'COLUMN';
IF COL_LENGTH(N'dbo.Hastane_Klinikleri', N'KlınikId') IS NOT NULL
    EXEC sp_rename N'dbo.Hastane_Klinikleri.KlınikId', N'KlinikId', N'COLUMN';
IF COL_LENGTH(N'dbo.Hastane_Klinikleri', N'GUNLUK_KAP') IS NOT NULL
    EXEC sp_rename N'dbo.Hastane_Klinikleri.GUNLUK_KAP', N'GunlukKap', N'COLUMN';

IF EXISTS (SELECT 1 FROM sys.tables WHERE name = N'roller' COLLATE Latin1_General_CS_AS)
    EXEC sp_rename N'dbo.roller', N'Roller';
IF COL_LENGTH('dbo.Roller', 'rolId') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roller') AND name = N'RolId' COLLATE Latin1_General_CS_AS)
    EXEC sp_rename N'dbo.Roller.rolId', N'RolId', N'COLUMN';
IF COL_LENGTH('dbo.Roller', 'rolAdi') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Roller') AND name = N'RolAdi' COLLATE Latin1_General_CS_AS)
    EXEC sp_rename N'dbo.Roller.rolAdi', N'RolAdi', N'COLUMN';

IF EXISTS (SELECT 1 FROM sys.tables WHERE name = N'HASTANELER' COLLATE Latin1_General_CS_AS)
    EXEC sp_rename N'dbo.HASTANELER', N'Hastaneler';
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Hastaneler') AND name = N'TELEFON' COLLATE Latin1_General_CS_AS)
    EXEC sp_rename N'dbo.Hastaneler.TELEFON', N'Telefon', N'COLUMN';
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Hastaneler') AND name = N'ENLEM' COLLATE Latin1_General_CS_AS)
    EXEC sp_rename N'dbo.Hastaneler.ENLEM', N'Enlem', N'COLUMN';
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Hastaneler') AND name = N'BOYLAM' COLLATE Latin1_General_CS_AS)
    EXEC sp_rename N'dbo.Hastaneler.BOYLAM', N'Boylam', N'COLUMN';
GO

-- A.2 Tekrar Eden İlçe ve Hastane Kayıtlarını Temizle (FK'leri en küçük Id'ye taşı, fazlaları sil)
;WITH IlceMap AS (
    SELECT IlceId, MIN(IlceId) OVER (PARTITION BY SehirId, IlceAdi) AS KeepId
    FROM dbo.Ilceler
)
UPDATE h
SET h.IlceId = m.KeepId
FROM dbo.Hastaneler h
JOIN IlceMap m ON h.IlceId = m.IlceId
WHERE m.IlceId <> m.KeepId;

;WITH IlceMap AS (
    SELECT IlceId, MIN(IlceId) OVER (PARTITION BY SehirId, IlceAdi) AS KeepId
    FROM dbo.Ilceler
)
DELETE i FROM dbo.Ilceler i
JOIN IlceMap m ON i.IlceId = m.IlceId
WHERE m.IlceId <> m.KeepId;

;WITH HastaneMap AS (
    SELECT HastaneId, MIN(HastaneId) OVER (PARTITION BY IlceId, HastaneAdi) AS KeepId
    FROM dbo.Hastaneler
)
UPDATE d
SET d.HastaneKlinikId = hkKeep.HastaneKlinikId
FROM dbo.Doktorlar d
JOIN dbo.Hastane_Klinikleri hkDup ON d.HastaneKlinikId = hkDup.HastaneKlinikId
JOIN HastaneMap hm ON hkDup.HastaneId = hm.HastaneId AND hm.HastaneId <> hm.KeepId
JOIN dbo.Hastane_Klinikleri hkKeep ON hkKeep.HastaneId = hm.KeepId AND hkKeep.KlinikId = hkDup.KlinikId;

;WITH HastaneMap AS (
    SELECT HastaneId, MIN(HastaneId) OVER (PARTITION BY IlceId, HastaneAdi) AS KeepId
    FROM dbo.Hastaneler
)
UPDATE hk
SET hk.HastaneId = hm.KeepId
FROM dbo.Hastane_Klinikleri hk
JOIN HastaneMap hm ON hk.HastaneId = hm.HastaneId AND hm.HastaneId <> hm.KeepId
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.Hastane_Klinikleri hk2
    WHERE hk2.HastaneId = hm.KeepId AND hk2.KlinikId = hk.KlinikId
);

;WITH HastaneMap AS (
    SELECT HastaneId, MIN(HastaneId) OVER (PARTITION BY IlceId, HastaneAdi) AS KeepId
    FROM dbo.Hastaneler
)
DELETE hk FROM dbo.Hastane_Klinikleri hk
JOIN HastaneMap hm ON hk.HastaneId = hm.HastaneId
WHERE hm.HastaneId <> hm.KeepId;

;WITH HastaneMap AS (
    SELECT HastaneId, MIN(HastaneId) OVER (PARTITION BY IlceId, HastaneAdi) AS KeepId
    FROM dbo.Hastaneler
)
DELETE h FROM dbo.Hastaneler h
JOIN HastaneMap hm ON h.HastaneId = hm.HastaneId
WHERE hm.HastaneId <> hm.KeepId;

IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = N'UQ_Ilceler_Sehir_Ad')
    ALTER TABLE dbo.Ilceler ADD CONSTRAINT UQ_Ilceler_Sehir_Ad UNIQUE (SehirId, IlceAdi);
IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = N'UQ_Hastaneler_Ilce_Ad')
    ALTER TABLE dbo.Hastaneler ADD CONSTRAINT UQ_Hastaneler_Ilce_Ad UNIQUE (IlceId, HastaneAdi);
GO

-- A.3 Favoriler Tablosu
IF OBJECT_ID(N'dbo.Favoriler', N'U') IS NULL
CREATE TABLE dbo.Favoriler (
    FavoriId INT IDENTITY(1,1) PRIMARY KEY,
    KullaniciId INT NOT NULL REFERENCES dbo.Kullanicilar(KullaniciId),
    DoktorId INT NOT NULL REFERENCES dbo.Doktorlar(DoktorId),
    EklenmeTarihi DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT UQ_Favoriler_Kullanici_Doktor UNIQUE (KullaniciId, DoktorId)
);
GO

-- A.4 Kapasite Tutarlılığı: Hastane_Klinikleri.GunlukKap kolonunu kaldır (tek kaynak Doktorlar.GunlukKapasite)
IF COL_LENGTH('dbo.Hastane_Klinikleri', 'GunlukKap') IS NOT NULL
BEGIN
    DECLARE @dfName NVARCHAR(200);
    SELECT @dfName = dc.name
    FROM sys.default_constraints dc
    JOIN sys.columns c ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
    WHERE dc.parent_object_id = OBJECT_ID('dbo.Hastane_Klinikleri') AND c.name = N'GunlukKap';
    IF @dfName IS NOT NULL EXEC(N'ALTER TABLE dbo.Hastane_Klinikleri DROP CONSTRAINT ' + @dfName);
    ALTER TABLE dbo.Hastane_Klinikleri DROP COLUMN GunlukKap;
END
GO

-- A.6 Bolgeler Lookup Tablosu (3NF Normalizasyon)
IF OBJECT_ID(N'dbo.Bolgeler', N'U') IS NULL
CREATE TABLE dbo.Bolgeler (
    BolgeId INT IDENTITY(1,1) PRIMARY KEY,
    BolgeAdi NVARCHAR(50) NOT NULL UNIQUE
);

IF COL_LENGTH('dbo.Sehirler', 'Bolge') IS NOT NULL
BEGIN
    INSERT INTO dbo.Bolgeler (BolgeAdi)
    SELECT DISTINCT s.Bolge FROM dbo.Sehirler s
    WHERE s.Bolge IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.Bolgeler b WHERE b.BolgeAdi = s.Bolge);

    IF COL_LENGTH('dbo.Sehirler', 'BolgeId') IS NULL
        ALTER TABLE dbo.Sehirler ADD BolgeId INT NULL REFERENCES dbo.Bolgeler(BolgeId);

    EXEC(N'UPDATE s SET s.BolgeId = b.BolgeId FROM dbo.Sehirler s JOIN dbo.Bolgeler b ON s.Bolge = b.BolgeAdi WHERE s.BolgeId IS NULL');
    EXEC(N'ALTER TABLE dbo.Sehirler ALTER COLUMN BolgeId INT NOT NULL');
    EXEC(N'ALTER TABLE dbo.Sehirler DROP COLUMN Bolge');
END
GO
