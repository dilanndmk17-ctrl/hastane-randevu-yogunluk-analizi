SET NOCOUNT ON;

DECLARE @Adlar TABLE (Sira INT PRIMARY KEY, Ad NVARCHAR(50));
INSERT INTO @Adlar (Sira, Ad) VALUES
    (0, N'Ahmet'), (1, N'Ayşe'), (2, N'Mehmet'), (3, N'Fatma'), (4, N'Mustafa'), (5, N'Zeynep'),
    (6, N'Ali'), (7, N'Elif'), (8, N'Hüseyin'), (9, N'Emine'), (10, N'Hasan'), (11, N'Hatice'),
    (12, N'İbrahim'), (13, N'Merve'), (14, N'Murat'), (15, N'Esra'), (16, N'Ömer'), (17, N'Büşra'),
    (18, N'Yusuf'), (19, N'Seda'), (20, N'Burak'), (21, N'Gamze'), (22, N'Emre'), (23, N'Derya'),
    (24, N'Serkan'), (25, N'Özlem'), (26, N'Kemal'), (27, N'Sibel'), (28, N'Oğuz'), (29, N'Pınar'),
    (30, N'Cem'), (31, N'Nur'), (32, N'Tolga'), (33, N'Ebru'), (34, N'Volkan'), (35, N'Aslı'),
    (36, N'Selim'), (37, N'Dilek'), (38, N'Kaan'), (39, N'Tuba'), (40, N'Barış'), (41, N'Gizem');

DECLARE @Soyadlar TABLE (Sira INT PRIMARY KEY, Soyad NVARCHAR(50));
INSERT INTO @Soyadlar (Sira, Soyad) VALUES
    (0, N'Yılmaz'), (1, N'Kaya'), (2, N'Demir'), (3, N'Şahin'), (4, N'Çelik'), (5, N'Yıldız'),
    (6, N'Yıldırım'), (7, N'Öztürk'), (8, N'Aydın'), (9, N'Özdemir'), (10, N'Arslan'), (11, N'Doğan'),
    (12, N'Kılıç'), (13, N'Aslan'), (14, N'Çetin'), (15, N'Kara'), (16, N'Koç'), (17, N'Kurt'),
    (18, N'Özkan'), (19, N'Şimşek'), (20, N'Polat'), (21, N'Erdoğan'), (22, N'Güneş'), (23, N'Aksoy'),
    (24, N'Bulut'), (25, N'Karaca'), (26, N'Tekin'), (27, N'Ünal'), (28, N'Korkmaz'), (29, N'Avcı'),
    (30, N'Taş'), (31, N'Akın'), (32, N'Uçar'), (33, N'Bozkurt'), (34, N'Kalkan'), (35, N'Turan'),
    (36, N'Gök'), (37, N'Karataş');

DECLARE @CerrahiKlinikler TABLE (KlinikAdi NVARCHAR(100) PRIMARY KEY);
INSERT INTO @CerrahiKlinikler VALUES
    (N'Göz Hastalıkları'), (N'Genel Cerrahi'), (N'Ortopedi ve Travmatoloji'), (N'Kulak Burun Boğaz (KBB)'),
    (N'Kadın Hastalıkları ve Doğum'), (N'Beyin ve Sinir Cerrahisi'), (N'Kalp ve Damar Cerrahisi'), (N'Üroloji');

;WITH Yer AS (
    SELECT d.DoktorId, d.Unvan, d.Ad, d.Soyad,
           ROW_NUMBER() OVER (ORDER BY d.DoktorId) AS Rn,
           CASE WHEN c.KlinikAdi IS NULL THEN 0 ELSE 1 END AS Cerrahi
    FROM dbo.Doktorlar d
    JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
    JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
    LEFT JOIN @CerrahiKlinikler c ON c.KlinikAdi = k.KlinikAdi
    WHERE d.Ad LIKE N'Dr. %' OR d.Soyad LIKE N'% Hekimi' OR d.Soyad LIKE N'Pol-%'
)
UPDATE y
SET Ad = a.Ad,
    Soyad = s.Soyad,
    Unvan = CASE y.Rn % 6
                WHEN 0 THEN N'Prof. Dr.'
                WHEN 1 THEN N'Doç. Dr.'
                ELSE CASE WHEN y.Cerrahi = 1 THEN N'Op. Dr.' ELSE N'Uzm. Dr.' END
            END
FROM Yer y
JOIN @Adlar a ON a.Sira = y.Rn % 42
JOIN @Soyadlar s ON s.Sira = (y.Rn * 7 + y.Rn / 42) % 38;

DECLARE @ElazigGoz INT = (
    SELECT hk.HastaneKlinikId
    FROM dbo.Hastane_Klinikleri hk
    JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
    JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
    WHERE h.HastaneAdi = N'Elazığ Eğitim ve Araştırma Hastanesi' AND k.KlinikAdi = N'Göz Hastalıkları'
);

DECLARE @Pol TABLE (MuayeneYeri NVARCHAR(20) PRIMARY KEY, Unvan NVARCHAR(30), Ad NVARCHAR(50), Soyad NVARCHAR(50), Hedef INT);
INSERT INTO @Pol VALUES
    (N'Pol-1', N'Prof. Dr.', N'Murat',  N'Aydoğdu',  9),
    (N'Pol-2', N'Op. Dr.',   N'Zeynep', N'Karataş',  8),
    (N'Pol-3', N'Doç. Dr.',  N'Hakan',  N'Özbey',    9),
    (N'Pol-4', N'Op. Dr.',   N'Selin',  N'Demirtaş', 6),
    (N'Pol-5', N'Uzm. Dr.',  N'Emre',   N'Kılınç',   7);

IF @ElazigGoz IS NOT NULL
BEGIN
    UPDATE d
    SET Unvan = p.Unvan, Ad = p.Ad, Soyad = p.Soyad, GunlukKapasite = 10, AktifMi = 1
    FROM dbo.Doktorlar d
    JOIN @Pol p ON p.MuayeneYeri = d.MuayeneYeri
    WHERE d.HastaneKlinikId = @ElazigGoz;

    INSERT INTO dbo.Doktorlar (HastaneKlinikId, Unvan, Ad, Soyad, MuayeneYeri, GunlukKapasite, AktifMi)
    SELECT @ElazigGoz, p.Unvan, p.Ad, p.Soyad, p.MuayeneYeri, 10, 1
    FROM @Pol p
    WHERE NOT EXISTS (SELECT 1 FROM dbo.Doktorlar d WHERE d.HastaneKlinikId = @ElazigGoz AND d.MuayeneYeri = p.MuayeneYeri);

    DECLARE @Bugun DATE = CAST(GETDATE() AS DATE);
    DECLARE @Simdi TIME = CAST(GETDATE() AS TIME);

    DELETE r
    FROM dbo.Randevular r
    JOIN dbo.Doktorlar d ON r.DoktorId = d.DoktorId
    WHERE d.HastaneKlinikId = @ElazigGoz AND r.RandevuTarihi = @Bugun;

    ;WITH Saatler AS (
        SELECT * FROM (VALUES
            (1, CAST('09:00' AS TIME)), (2, CAST('09:30' AS TIME)), (3, CAST('10:00' AS TIME)),
            (4, CAST('10:30' AS TIME)), (5, CAST('11:00' AS TIME)), (6, CAST('11:30' AS TIME)),
            (7, CAST('13:30' AS TIME)), (8, CAST('14:00' AS TIME)), (9, CAST('14:30' AS TIME)),
            (10, CAST('15:00' AS TIME))
        ) v(Sira, Saat)
    ),
    Hastalar AS (
        SELECT KullaniciId, ROW_NUMBER() OVER (ORDER BY KullaniciId) - 1 AS Sira, COUNT(*) OVER () AS Toplam
        FROM dbo.Kullanicilar k
        JOIN dbo.Roller r ON k.RolId = r.RolId
        WHERE r.RolAdi = N'hasta' AND k.TcKimlikNo <> '11111111111'
    ),
    Plan_ AS (
        SELECT d.DoktorId, st.Sira, st.Saat,
               (ABS(CHECKSUM(d.DoktorId)) % 20) + 2 AS GecikmeDk
        FROM dbo.Doktorlar d
        JOIN @Pol p ON p.MuayeneYeri = d.MuayeneYeri
        JOIN Saatler st ON st.Sira <= p.Hedef
        WHERE d.HastaneKlinikId = @ElazigGoz
    )
    INSERT INTO dbo.Randevular (HastaId, DoktorId, RandevuTarihi, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati, Durum)
    SELECT h.KullaniciId, pl.DoktorId, @Bugun, pl.Saat,
           CASE WHEN pl.Saat < @Simdi THEN DATEADD(MINUTE, pl.GecikmeDk, pl.Saat) END,
           CASE WHEN pl.Saat < @Simdi THEN DATEADD(MINUTE, pl.GecikmeDk + 22, pl.Saat) END,
           CASE WHEN pl.Saat < @Simdi THEN N'Tamamlandi' ELSE N'Aktif' END
    FROM Plan_ pl
    JOIN Hastalar h ON h.Sira = (pl.DoktorId + pl.Sira) % h.Toplam;

    DECLARE @Dilan INT = (SELECT KullaniciId FROM dbo.Kullanicilar WHERE TcKimlikNo = '11111111111');
    IF @Dilan IS NOT NULL
    BEGIN
        DELETE FROM dbo.Favoriler WHERE KullaniciId = @Dilan;
        INSERT INTO dbo.Favoriler (KullaniciId, DoktorId)
        SELECT @Dilan, d.DoktorId
        FROM dbo.Doktorlar d
        WHERE d.HastaneKlinikId = @ElazigGoz AND d.MuayeneYeri IN (N'Pol-4', N'Pol-5');
    END;
END;
