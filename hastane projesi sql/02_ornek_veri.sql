USE HastaneRandevuDB;

GO

INSERT INTO dbo.Roller (RolAdi)
SELECT v.RolAdi
FROM (VALUES (N'Hasta'), (N'Yönetici')) v(RolAdi)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Roller r WHERE r.RolAdi = v.RolAdi);

INSERT INTO dbo.Bolgeler (BolgeAdi)
SELECT v.BolgeAdi
FROM (VALUES
    (N'Akdeniz'), (N'Doğu Anadolu'), (N'Ege'), (N'Güneydoğu Anadolu'),
    (N'İç Anadolu'), (N'Karadeniz'), (N'Marmara')
) v(BolgeAdi)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Bolgeler b WHERE b.BolgeAdi = v.BolgeAdi);

INSERT INTO dbo.Sehirler (SehirId, SehirAdi, BolgeId, Enlem, Boylam)
SELECT v.SehirId, v.SehirAdi, b.BolgeId, v.Enlem, v.Boylam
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
) v(SehirId, SehirAdi, BolgeAdi, Enlem, Boylam)
JOIN dbo.Bolgeler b ON b.BolgeAdi = v.BolgeAdi
WHERE NOT EXISTS (SELECT 1 FROM dbo.Sehirler s WHERE s.SehirId = v.SehirId);

INSERT INTO dbo.Ilceler (SehirId, IlceAdi)
SELECT s.SehirId, N'Merkez'
FROM dbo.Sehirler s
WHERE NOT EXISTS (SELECT 1 FROM dbo.Ilceler i WHERE i.SehirId = s.SehirId AND i.IlceAdi = N'Merkez');

INSERT INTO dbo.Ilceler (SehirId, IlceAdi)
SELECT v.SehirId, v.IlceAdi
FROM (VALUES
    (23, N'Kovancılar'), (23, N'Karakoçan'), (23, N'Palu'),
    (34, N'Kadıköy'), (34, N'Beşiktaş'), (34, N'Üsküdar'), (34, N'Başakşehir'),
    (34, N'Fatih'), (34, N'Şişli'), (34, N'Bakırköy'), (34, N'Kartal'),
    (34, N'Ümraniye'), (34, N'Pendik'),
    (6, N'Çankaya'), (6, N'Keçiören'),
    (35, N'Konak'), (35, N'Bornova'),
    (44, N'Battalgazi'), (44, N'Yeşilyurt')
) v(SehirId, IlceAdi)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Ilceler i WHERE i.SehirId = v.SehirId AND i.IlceAdi = v.IlceAdi);

GO

DECLARE @ElazigMerkez INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 23 AND IlceAdi = N'Merkez');
DECLARE @Kovancilar INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 23 AND IlceAdi = N'Kovancılar');
DECLARE @Basaksehir INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Başakşehir');
DECLARE @Kadikoy INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Kadıköy');
DECLARE @Uskudar INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Üsküdar');
DECLARE @Fatih INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Fatih');
DECLARE @Sisli INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Şişli');
DECLARE @Bakirkoy INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Bakırköy');
DECLARE @Kartal INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Kartal');
DECLARE @Umraniye INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Ümraniye');
DECLARE @Besiktas INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Beşiktaş');
DECLARE @Pendik INT = (SELECT IlceId FROM dbo.Ilceler WHERE SehirId = 34 AND IlceAdi = N'Pendik');

INSERT INTO dbo.Hastaneler (IlceId, HastaneAdi, Adres, Telefon, Enlem, Boylam, AktifMi)
SELECT v.IlceId, v.HastaneAdi, v.Adres, v.Telefon, v.Enlem, v.Boylam, 1
FROM (VALUES
    (@ElazigMerkez, N'Fethi Sekin Şehir Hastanesi',                       N'Ulukent Mah. Elazığ',            N'0424 606 60 00', 38.678900, 39.254200),
    (@ElazigMerkez, N'Fırat Üniversitesi Hastanesi',                      N'Üniversite Mah. Elazığ',         N'0424 233 35 55', 38.681200, 39.201500),
    (@ElazigMerkez, N'Elazığ Harput Devlet Hastanesi',                    N'Merkez / Elazığ',                N'0424 238 10 00', 38.672500, 39.218000),
    (@Kovancilar,   N'Kovancılar Devlet Hastanesi',                       N'Kovancılar / Elazığ',            N'0424 611 20 10', 38.716500, 39.865400),
    (@Basaksehir,   N'Başakşehir Çam ve Sakura Şehir Hastanesi',          N'Başakşehir / İstanbul',          N'0212 909 60 00', 41.106600, 28.779800),
    (@Kadikoy,      N'Göztepe Prof. Dr. Süleyman Yalçın Şehir Hastanesi', N'Merdivenköy, Kadıköy / İstanbul', N'0216 606 52 00', 40.985400, 29.057400),
    (@Kadikoy,      N'Haydarpaşa Numune Eğitim ve Araştırma Hastanesi',   N'Tıbbiye Cad. Kadıköy / İstanbul', N'0216 542 32 32', 41.003300, 29.022600),
    (@Uskudar,      N'Dr. Siyami Ersek Göğüs Kalp ve Damar Cerrahisi EAH',N'Selimiye, Üsküdar / İstanbul',   N'0216 542 44 44', 41.004900, 29.024900),
    (@Uskudar,      N'Üsküdar Devlet Hastanesi',                          N'Barbaros, Üsküdar / İstanbul',   N'0216 474 79 00', 41.016300, 29.035500),
    (@Fatih,        N'İstanbul Üniversitesi İstanbul Tıp Fakültesi (Çapa)',N'Topkapı, Fatih / İstanbul',     N'0212 414 20 00', 41.018200, 28.934700),
    (@Fatih,        N'İÜ-Cerrahpaşa Tıp Fakültesi Hastanesi',             N'Cerrahpaşa, Fatih / İstanbul',   N'0212 414 30 00', 41.004400, 28.938300),
    (@Fatih,        N'Haseki Eğitim ve Araştırma Hastanesi',              N'Aksaray, Fatih / İstanbul',      N'0212 529 44 00', 41.009100, 28.943000),
    (@Sisli,        N'Prof. Dr. Cemil Taşcıoğlu Şehir Hastanesi',         N'Darülaceze, Şişli / İstanbul',   N'0212 314 55 55', 41.061900, 28.975600),
    (@Sisli,        N'Şişli Hamidiye Etfal Eğitim ve Araştırma Hastanesi',N'Şişli / İstanbul',               N'0212 373 50 00', 41.058300, 28.986600),
    (@Bakirkoy,     N'Bakırköy Dr. Sadi Konuk Eğitim ve Araştırma Hst.',  N'Zuhuratbaba, Bakırköy / İstanbul',N'0212 414 71 71', 40.994900, 28.873200),
    (@Kartal,       N'Kartal Dr. Lütfi Kırdar Şehir Hastanesi',           N'Cevizli, Kartal / İstanbul',     N'0216 458 30 00', 40.916300, 29.176300),
    (@Umraniye,     N'Ümraniye Eğitim ve Araştırma Hastanesi',            N'Elmalıkent, Ümraniye / İstanbul',N'0216 632 18 18', 41.031900, 29.104600),
    (@Besiktas,     N'Beşiktaş Sait Çiftçi Devlet Hastanesi',             N'Sinanpaşa, Beşiktaş / İstanbul', N'0212 227 29 50', 41.050400, 29.006700),
    (@Pendik,       N'Marmara Üniversitesi Pendik Eğitim ve Araştırma Hst.',N'Fevzi Çakmak, Pendik / İstanbul',N'0216 625 45 45', 40.888700, 29.261100)
) v(IlceId, HastaneAdi, Adres, Telefon, Enlem, Boylam)
WHERE v.IlceId IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Hastaneler h WHERE h.IlceId = v.IlceId AND h.HastaneAdi = v.HastaneAdi);

INSERT INTO dbo.Hastaneler (IlceId, HastaneAdi, Adres, Telefon, Enlem, Boylam, AktifMi)
SELECT i.IlceId, s.SehirAdi + N' Eğitim ve Araştırma Hastanesi', s.SehirAdi + N' Merkez', N'0424 000 00 00', s.Enlem, s.Boylam, 1
FROM dbo.Ilceler i
JOIN dbo.Sehirler s ON i.SehirId = s.SehirId
WHERE i.IlceAdi = N'Merkez' AND s.SehirId NOT IN (23, 34)
  AND NOT EXISTS (SELECT 1 FROM dbo.Hastaneler h WHERE h.IlceId = i.IlceId AND h.HastaneAdi = s.SehirAdi + N' Eğitim ve Araştırma Hastanesi');

GO

INSERT INTO dbo.Klinikler (KlinikAdi, OrtSure)
SELECT v.KlinikAdi, v.OrtSure
FROM (VALUES
    (N'İç Hastalıkları (Dahiliye)', 35),
    (N'Göz Hastalıkları',           25),
    (N'Kardiyoloji',                40),
    (N'Ortopedi ve Travmatoloji',   30)
) v(KlinikAdi, OrtSure)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Klinikler k WHERE k.KlinikAdi = v.KlinikAdi);

INSERT INTO dbo.Hastane_Klinikleri (HastaneId, KlinikId)
SELECT h.HastaneId, k.KlinikId
FROM dbo.Hastaneler h
JOIN dbo.Ilceler i ON h.IlceId = i.IlceId
CROSS JOIN dbo.Klinikler k
WHERE (k.KlinikAdi IN (N'İç Hastalıkları (Dahiliye)', N'Göz Hastalıkları') OR i.SehirId = 34)
  AND NOT EXISTS (SELECT 1 FROM dbo.Hastane_Klinikleri hk WHERE hk.HastaneId = h.HastaneId AND hk.KlinikId = k.KlinikId);

GO

DECLARE @HastaRol INT = (SELECT RolId FROM dbo.Roller WHERE RolAdi = N'Hasta');
DECLARE @AdminRol INT = (SELECT RolId FROM dbo.Roller WHERE RolAdi = N'Yönetici');

INSERT INTO dbo.Kullanicilar (RolId, TcKimlikNo, Ad, Soyad, Email, SifreHash, Telefon)
SELECT v.RolId, v.Tc, v.Ad, v.Soyad, v.Email, v.SifreHash, v.Tel
FROM (VALUES
    (@HastaRol, '11111111111', N'Dilan',  N'Demirkesen', N'dilan@ornek.com',  N'pbkdf2_sha256$0ee2f47958c2850c0ead8b4dcfcf2c09$8b317883aa933d10aea604f7eb327f76ec03afdbc858eae6b9c12857195a611c', N'05001112233'),
    (@HastaRol, '22222222222', N'Ayşe',   N'Yılmaz',     N'ayse@ornek.com',   N'pbkdf2_sha256$0ee2f47958c2850c0ead8b4dcfcf2c09$8b317883aa933d10aea604f7eb327f76ec03afdbc858eae6b9c12857195a611c', N'05002223344'),
    (@HastaRol, '33333333333', N'Mehmet', N'Kaya',       N'mehmet@ornek.com', N'pbkdf2_sha256$0ee2f47958c2850c0ead8b4dcfcf2c09$8b317883aa933d10aea604f7eb327f76ec03afdbc858eae6b9c12857195a611c', N'05003334455'),
    (@AdminRol, '99999999999', N'Admin',  N'Yönetici',   N'admin@ornek.com',  N'pbkdf2_sha256$de86bdc47febff1a3465a64496691016$71010e130ec9ea85700427c3f5ee457cdde3a2f8986a37a8f51c3076f94f4738', N'05009998877')
) v(RolId, Tc, Ad, Soyad, Email, SifreHash, Tel)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Kullanicilar k WHERE k.TcKimlikNo = v.Tc);

GO

DECLARE @FethiDahiliye INT = (
    SELECT hk.HastaneKlinikId
    FROM dbo.Hastane_Klinikleri hk
    JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
    JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
    WHERE h.HastaneAdi = N'Fethi Sekin Şehir Hastanesi' AND k.KlinikAdi = N'İç Hastalıkları (Dahiliye)'
);

INSERT INTO dbo.Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, MuayeneYeri, GunlukKapasite, AktifMi)
SELECT @FethiDahiliye, v.Unvan, v.Ad, v.Soyad, v.Pol, 10, 1
FROM (VALUES
    (N'Uzm. Dr.', N'Ahmet', N'Yılmaz', N'Pol-1'),
    (N'Doç. Dr.', N'Elif',  N'Demir',  N'Pol-2'),
    (N'Uzm. Dr.', N'Kemal', N'Arslan', N'Pol-3')
) v(Unvan, Ad, Soyad, Pol)
WHERE @FethiDahiliye IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Doktorlar d WHERE d.HastaneKlinikId = @FethiDahiliye AND d.MuayeneYeri = v.Pol);

DECLARE @CamSakuraDahiliye INT = (
    SELECT hk.HastaneKlinikId
    FROM dbo.Hastane_Klinikleri hk
    JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
    JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
    WHERE h.HastaneAdi = N'Başakşehir Çam ve Sakura Şehir Hastanesi' AND k.KlinikAdi = N'İç Hastalıkları (Dahiliye)'
);

INSERT INTO dbo.Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, MuayeneYeri, GunlukKapasite, AktifMi)
SELECT @CamSakuraDahiliye, v.Unvan, v.Ad, v.Soyad, v.Pol, 10, 1
FROM (VALUES
    (N'Prof. Dr.', N'Serkan', N'Yıldız', N'Pol-1'),
    (N'Doç. Dr.',  N'Zehra',  N'Kaya',   N'Pol-2'),
    (N'Uzm. Dr.',  N'Burak',  N'Öztürk', N'Pol-3')
) v(Unvan, Ad, Soyad, Pol)
WHERE @CamSakuraDahiliye IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Doktorlar d WHERE d.HastaneKlinikId = @CamSakuraDahiliye AND d.MuayeneYeri = v.Pol);

DECLARE @GoztepeDahiliye INT = (
    SELECT hk.HastaneKlinikId
    FROM dbo.Hastane_Klinikleri hk
    JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
    JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
    WHERE h.HastaneAdi = N'Göztepe Prof. Dr. Süleyman Yalçın Şehir Hastanesi' AND k.KlinikAdi = N'İç Hastalıkları (Dahiliye)'
);

INSERT INTO dbo.Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, MuayeneYeri, GunlukKapasite, AktifMi)
SELECT @GoztepeDahiliye, v.Unvan, v.Ad, v.Soyad, v.Pol, 10, 1
FROM (VALUES
    (N'Doç. Dr.', N'Merve', N'Şahin', N'Pol-1'),
    (N'Uzm. Dr.', N'Emre',  N'Çetin', N'Pol-2'),
    (N'Uzm. Dr.', N'Selin', N'Koç',   N'Pol-3')
) v(Unvan, Ad, Soyad, Pol)
WHERE @GoztepeDahiliye IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Doktorlar d WHERE d.HastaneKlinikId = @GoztepeDahiliye AND d.MuayeneYeri = v.Pol);

INSERT INTO dbo.Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, MuayeneYeri, GunlukKapasite, AktifMi)
SELECT
    hk.HastaneKlinikId,
    CASE WHEN k.KlinikAdi LIKE N'İç%' THEN N'Uzm. Dr.' WHEN k.KlinikAdi LIKE N'Kardiyoloji%' THEN N'Prof. Dr.' ELSE N'Op. Dr.' END,
    s.SehirAdi,
    CASE WHEN k.KlinikAdi LIKE N'İç%' THEN N'Dahiliye Hekimi' WHEN k.KlinikAdi LIKE N'Göz%' THEN N'Göz Hekimi' WHEN k.KlinikAdi LIKE N'Kardiyoloji%' THEN N'Kardiyoloji Hekimi' ELSE N'Ortopedi Hekimi' END,
    N'Pol-1',
    10,
    1
FROM dbo.Hastane_Klinikleri hk
JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
JOIN dbo.Ilceler i ON h.IlceId = i.IlceId
JOIN dbo.Sehirler s ON i.SehirId = s.SehirId
JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
WHERE NOT EXISTS (SELECT 1 FROM dbo.Doktorlar d WHERE d.HastaneKlinikId = hk.HastaneKlinikId);

GO

DECLARE @Bugun DATE = CAST(GETDATE() AS DATE);
DECLARE @Hasta1 INT = (SELECT TOP 1 KullaniciId FROM dbo.Kullanicilar WHERE TcKimlikNo = '11111111111');
DECLARE @DrPol1 INT = (SELECT TOP 1 DoktorId FROM dbo.Doktorlar WHERE Ad = N'Ahmet' AND Soyad = N'Yılmaz');
DECLARE @DrPol2 INT = (SELECT TOP 1 DoktorId FROM dbo.Doktorlar WHERE Ad = N'Elif' AND Soyad = N'Demir');
DECLARE @DrPol3 INT = (SELECT TOP 1 DoktorId FROM dbo.Doktorlar WHERE Ad = N'Kemal' AND Soyad = N'Arslan');

IF @DrPol1 IS NOT NULL
INSERT INTO dbo.Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
SELECT @Hasta1, @DrPol1, @Bugun, v.Saat,
       CASE WHEN v.Durum = N'Tamamlandi' THEN DATEADD(MINUTE, 16, v.Saat) END,
       CASE WHEN v.Durum = N'Tamamlandi' THEN DATEADD(MINUTE, 48, v.Saat) END,
       v.Durum
FROM (VALUES
    (CAST('09:00' AS TIME), N'Tamamlandi'), (CAST('09:30' AS TIME), N'Tamamlandi'),
    (CAST('10:00' AS TIME), N'Tamamlandi'), (CAST('10:30' AS TIME), N'Tamamlandi'),
    (CAST('11:00' AS TIME), N'Aktif'),      (CAST('11:30' AS TIME), N'Aktif'),
    (CAST('13:30' AS TIME), N'Aktif'),      (CAST('14:00' AS TIME), N'Aktif')
) v(Saat, Durum)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Randevular r WHERE r.DoktorId = @DrPol1 AND r.RandevuTarihi = @Bugun AND r.ResmiSaat = v.Saat);

IF @DrPol2 IS NOT NULL
INSERT INTO dbo.Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
SELECT @Hasta1, @DrPol2, @Bugun, v.Saat, v.Saat, DATEADD(MINUTE, 22, v.Saat), N'Tamamlandi'
FROM (VALUES (CAST('09:00' AS TIME)), (CAST('10:00' AS TIME))) v(Saat)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Randevular r WHERE r.DoktorId = @DrPol2 AND r.RandevuTarihi = @Bugun AND r.ResmiSaat = v.Saat);

IF @DrPol3 IS NOT NULL
INSERT INTO dbo.Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
SELECT @Hasta1, @DrPol3, @Bugun, v.Saat, DATEADD(MINUTE, 9, v.Saat), DATEADD(MINUTE, 36, v.Saat), N'Tamamlandi'
FROM (VALUES
    (CAST('09:00' AS TIME)), (CAST('09:30' AS TIME)), (CAST('10:00' AS TIME)),
    (CAST('10:30' AS TIME)), (CAST('11:00' AS TIME)), (CAST('14:00' AS TIME))
) v(Saat)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Randevular r WHERE r.DoktorId = @DrPol3 AND r.RandevuTarihi = @Bugun AND r.ResmiSaat = v.Saat);

;WITH Saatler AS (
    SELECT 1 AS Sira, CAST('09:00' AS TIME) AS Saat UNION ALL
    SELECT 2, '09:30' UNION ALL SELECT 3, '10:00' UNION ALL SELECT 4, '10:30' UNION ALL
    SELECT 5, '11:00' UNION ALL SELECT 6, '13:30' UNION ALL SELECT 7, '14:00' UNION ALL
    SELECT 8, '14:30' UNION ALL SELECT 9, '15:00'
)
INSERT INTO dbo.Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
SELECT @Hasta1, d.DoktorId, @Bugun, st.Saat,
       DATEADD(MINUTE, (ABS(CHECKSUM(d.DoktorId)) % 25) - 5, st.Saat),
       DATEADD(MINUTE, (ABS(CHECKSUM(d.DoktorId)) % 25) + 20, st.Saat),
       N'Tamamlandi'
FROM dbo.Doktorlar d
JOIN Saatler st ON st.Sira <= (ABS(CHECKSUM(d.DoktorId)) % 9) + 1
WHERE d.DoktorId NOT IN (ISNULL(@DrPol1, -1), ISNULL(@DrPol2, -1), ISNULL(@DrPol3, -1))
  AND NOT EXISTS (
      SELECT 1 FROM dbo.Randevular r
      WHERE r.DoktorId = d.DoktorId AND r.RandevuTarihi = @Bugun AND r.ResmiSaat = st.Saat
  );

IF @Hasta1 IS NOT NULL AND @DrPol1 IS NOT NULL
INSERT INTO dbo.Favoriler (KullaniciId, DoktorId)
SELECT @Hasta1, v.DoktorId
FROM (VALUES (@DrPol1), (@DrPol2)) v(DoktorId)
WHERE v.DoktorId IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Favoriler f WHERE f.KullaniciId = @Hasta1 AND f.DoktorId = v.DoktorId);
