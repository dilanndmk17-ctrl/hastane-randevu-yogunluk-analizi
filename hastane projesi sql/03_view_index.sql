-- ============================================================
-- 03_view_index.sql — İndeksler, Tarih Parametreli TVF'ler ve Rapor View'ları
-- ============================================================

USE HastaneRandevuDB;
GO

-- 1. Çifte Randevu Koruması (İptal edilince saat tekrar açılır)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Doktor_Tarih_Saat_Aktif' AND object_id = OBJECT_ID(N'dbo.Randevular'))
CREATE UNIQUE INDEX UX_Doktor_Tarih_Saat_Aktif
ON dbo.Randevular (DoktorId, RandevuTarihi, ResmiSaat)
WHERE Durum <> N'Iptal';
GO

-- 2. Performans İndeksleri
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Randevular_Tarih_Doktor' AND object_id = OBJECT_ID(N'dbo.Randevular'))
CREATE NONCLUSTERED INDEX IX_Randevular_Tarih_Doktor
ON dbo.Randevular (RandevuTarihi, DoktorId)
INCLUDE (Durum, ResmiSaat, GercekAlinmaSaati, MuayeneBitisSaati);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Doktorlar_HastaneKlinikId' AND object_id = OBJECT_ID(N'dbo.Doktorlar'))
CREATE NONCLUSTERED INDEX IX_Doktorlar_HastaneKlinikId
ON dbo.Doktorlar (HastaneKlinikId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Hastaneler_IlceId' AND object_id = OBJECT_ID(N'dbo.Hastaneler'))
CREATE NONCLUSTERED INDEX IX_Hastaneler_IlceId
ON dbo.Hastaneler (IlceId);
GO

-- 3. Tarih Parametreli Inline Table-Valued Functions (Canlı API ve Tarih Bazlı Analizler)
CREATE OR ALTER FUNCTION dbo.fn_DoktorYogunluk (@Tarih DATE)
RETURNS TABLE
AS
RETURN (
    SELECT
        d.DoktorId,
        d.Unvan + N' ' + d.Ad + N' ' + d.Soyad AS DoktorAdi,
        d.MuayeneYeri,
        d.AktifMi,
        s.SehirId,
        s.SehirAdi,
        b.BolgeAdi AS Bolge,
        i.IlceId,
        i.IlceAdi,
        h.HastaneId,
        h.HastaneAdi,
        h.AktifMi AS HastaneAktifMi,
        h.Enlem AS HastaneEnlem,
        h.Boylam AS HastaneBoylam,
        s.Enlem AS SehirEnlem,
        s.Boylam AS SehirBoylam,
        k.KlinikId,
        k.KlinikAdi,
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
    FROM dbo.Doktorlar d
    JOIN dbo.Hastane_Klinikleri hk ON d.HastaneKlinikId = hk.HastaneKlinikId
    JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId
    JOIN dbo.Ilceler i ON h.IlceId = i.IlceId
    JOIN dbo.Sehirler s ON i.SehirId = s.SehirId
    JOIN dbo.Bolgeler b ON s.BolgeId = b.BolgeId
    JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
    LEFT JOIN dbo.Randevular r
        ON d.DoktorId = r.DoktorId
        AND r.Durum <> N'Iptal'
        AND r.RandevuTarihi = @Tarih
    GROUP BY d.DoktorId, d.Unvan, d.Ad, d.Soyad, d.MuayeneYeri, d.AktifMi,
             s.SehirId, s.SehirAdi, b.BolgeAdi, i.IlceId, i.IlceAdi,
             h.HastaneId, h.HastaneAdi, h.AktifMi, h.Enlem, h.Boylam,
             s.Enlem, s.Boylam, k.KlinikId, k.KlinikAdi, d.GunlukKapasite
);
GO

CREATE OR ALTER FUNCTION dbo.fn_IlceYogunluk (@Tarih DATE)
RETURNS TABLE
AS
RETURN (
    SELECT
        s.SehirId,
        s.SehirAdi,
        i.IlceId,
        i.IlceAdi,
        COUNT(DISTINCT h.HastaneId) AS HastaneSayisi,
        ISNULL(SUM(kap.ToplamKapasite), 0) AS ToplamKapasite,
        ISNULL(SUM(kap.AlinanRandevu), 0) AS ToplamRandevu,
        CASE
            WHEN ISNULL(SUM(kap.ToplamKapasite), 0) = 0 THEN 0
            ELSE (ISNULL(SUM(kap.AlinanRandevu), 0) * 100) / SUM(kap.ToplamKapasite)
        END AS DolulukYuzdesi
    FROM dbo.Ilceler i
    JOIN dbo.Sehirler s ON i.SehirId = s.SehirId
    LEFT JOIN dbo.Hastaneler h ON i.IlceId = h.IlceId AND h.AktifMi = 1
    LEFT JOIN (
        SELECT
            hk.HastaneId,
            SUM(d.GunlukKapasite) AS ToplamKapasite,
            SUM(ISNULL(rc.Cnt, 0)) AS AlinanRandevu
        FROM dbo.Hastane_Klinikleri hk
        JOIN dbo.Doktorlar d ON hk.HastaneKlinikId = d.HastaneKlinikId AND d.AktifMi = 1
        LEFT JOIN (
            SELECT DoktorId, COUNT(*) AS Cnt
            FROM dbo.Randevular
            WHERE Durum <> N'Iptal' AND RandevuTarihi = @Tarih
            GROUP BY DoktorId
        ) rc ON d.DoktorId = rc.DoktorId
        GROUP BY hk.HastaneId
    ) kap ON h.HastaneId = kap.HastaneId
    GROUP BY s.SehirId, s.SehirAdi, i.IlceId, i.IlceAdi
);
GO

-- 4. Rapor / Demo Amaçlı Bugünkü View'lar (Doğru Alt Sorgulu Kapasite Toplamı)
CREATE OR ALTER VIEW dbo.vw_DoktorYogunluk AS
SELECT * FROM dbo.fn_DoktorYogunluk(CAST(GETDATE() AS DATE));
GO

CREATE OR ALTER VIEW dbo.vw_IlceYogunluk AS
SELECT * FROM dbo.fn_IlceYogunluk(CAST(GETDATE() AS DATE));
GO

CREATE OR ALTER VIEW dbo.vw_IlYogunluk AS
SELECT
    s.SehirId,
    s.SehirAdi,
    b.BolgeAdi AS Bolge,
    s.Enlem,
    s.Boylam,
    ISNULL(SUM(ilc.HastaneSayisi), 0) AS HastaneSayisi,
    ISNULL(SUM(ilc.ToplamKapasite), 0) AS ToplamKapasite,
    ISNULL(SUM(ilc.ToplamRandevu), 0) AS ToplamRandevu,
    CASE
        WHEN ISNULL(SUM(ilc.ToplamKapasite), 0) = 0 THEN 0
        ELSE (ISNULL(SUM(ilc.ToplamRandevu), 0) * 100) / SUM(ilc.ToplamKapasite)
    END AS DolulukYuzdesi
FROM dbo.Sehirler s
JOIN dbo.Bolgeler b ON s.BolgeId = b.BolgeId
LEFT JOIN dbo.fn_IlceYogunluk(CAST(GETDATE() AS DATE)) ilc ON s.SehirId = ilc.SehirId
GROUP BY s.SehirId, s.SehirAdi, b.BolgeAdi, s.Enlem, s.Boylam;
GO

-- Bölüm Kapasitesi = O bölümdeki aktif hekimlerin GunlukKapasite toplamı (Single Source of Truth)
CREATE OR ALTER VIEW dbo.vw_HastaneKlinikYogunluk AS
SELECT
    h.HastaneId,
    h.HastaneAdi,
    h.IlceId,
    k.KlinikId,
    k.KlinikAdi,
    ISNULL(SUM(d.GunlukKapasite), 0) AS GunlukKapasite,
    ISNULL(SUM(ISNULL(rc.Cnt, 0)), 0) AS AlinanRandevu,
    CASE
        WHEN ISNULL(SUM(d.GunlukKapasite), 0) = 0 THEN 0
        ELSE (ISNULL(SUM(ISNULL(rc.Cnt, 0)), 0) * 100) / SUM(d.GunlukKapasite)
    END AS DolulukYuzdesi
FROM dbo.Hastane_Klinikleri hk
JOIN dbo.Hastaneler h ON hk.HastaneId = h.HastaneId AND h.AktifMi = 1
JOIN dbo.Klinikler k ON hk.KlinikId = k.KlinikId
LEFT JOIN dbo.Doktorlar d ON hk.HastaneKlinikId = d.HastaneKlinikId AND d.AktifMi = 1
LEFT JOIN (
    SELECT DoktorId, COUNT(*) AS Cnt
    FROM dbo.Randevular
    WHERE Durum <> N'Iptal' AND RandevuTarihi = CAST(GETDATE() AS DATE)
    GROUP BY DoktorId
) rc ON d.DoktorId = rc.DoktorId
GROUP BY h.HastaneId, h.HastaneAdi, h.IlceId, k.KlinikId, k.KlinikAdi;
GO
