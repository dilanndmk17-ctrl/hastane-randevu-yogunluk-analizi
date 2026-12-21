IF DB_ID(N'HastaneRandevuDB') IS NULL
    CREATE DATABASE HastaneRandevuDB;

GO

USE HastaneRandevuDB;

GO

IF OBJECT_ID(N'dbo.Bolgeler', N'U') IS NULL
CREATE TABLE dbo.Bolgeler (
    BolgeId INT IDENTITY(1,1) PRIMARY KEY,
    BolgeAdi NVARCHAR(50) NOT NULL UNIQUE
);

IF OBJECT_ID(N'dbo.Sehirler', N'U') IS NULL
CREATE TABLE dbo.Sehirler (
    SehirId INT PRIMARY KEY,
    SehirAdi NVARCHAR(50) NOT NULL UNIQUE,
    BolgeId INT NOT NULL REFERENCES dbo.Bolgeler(BolgeId),
    Enlem DECIMAL(9,6) NULL,
    Boylam DECIMAL(9,6) NULL
);

IF OBJECT_ID(N'dbo.Ilceler', N'U') IS NULL
CREATE TABLE dbo.Ilceler (
    IlceId INT IDENTITY(1,1) PRIMARY KEY,
    SehirId INT NOT NULL REFERENCES dbo.Sehirler(SehirId),
    IlceAdi NVARCHAR(60) NOT NULL,
    CONSTRAINT UQ_Ilceler_Sehir_Ad UNIQUE (SehirId, IlceAdi)
);

IF OBJECT_ID(N'dbo.Hastaneler', N'U') IS NULL
CREATE TABLE dbo.Hastaneler (
    HastaneId INT IDENTITY(1,1) PRIMARY KEY,
    IlceId INT NOT NULL REFERENCES dbo.Ilceler(IlceId),
    HastaneAdi NVARCHAR(150) NOT NULL,
    Adres NVARCHAR(150) NULL,
    Telefon NVARCHAR(30) NULL,
    Enlem DECIMAL(9,6) NULL,
    Boylam DECIMAL(9,6) NULL,
    AktifMi BIT NOT NULL DEFAULT 1,
    CONSTRAINT UQ_Hastaneler_Ilce_Ad UNIQUE (IlceId, HastaneAdi)
);

IF OBJECT_ID(N'dbo.Klinikler', N'U') IS NULL
CREATE TABLE dbo.Klinikler (
    KlinikId INT IDENTITY(1,1) PRIMARY KEY,
    KlinikAdi NVARCHAR(100) NOT NULL UNIQUE,
    OrtSure INT NOT NULL DEFAULT 15
);

IF OBJECT_ID(N'dbo.Hastane_Klinikleri', N'U') IS NULL
CREATE TABLE dbo.Hastane_Klinikleri (
    HastaneKlinikId INT IDENTITY(1,1) PRIMARY KEY,
    HastaneId INT NOT NULL REFERENCES dbo.Hastaneler(HastaneId),
    KlinikId INT NOT NULL REFERENCES dbo.Klinikler(KlinikId),
    CONSTRAINT UQ_Hastane_Klinik UNIQUE (HastaneId, KlinikId)
);

IF OBJECT_ID(N'dbo.Roller', N'U') IS NULL
CREATE TABLE dbo.Roller (
    RolId INT IDENTITY(1,1) PRIMARY KEY,
    RolAdi NVARCHAR(30) NOT NULL UNIQUE
);

IF OBJECT_ID(N'dbo.Kullanicilar', N'U') IS NULL
CREATE TABLE dbo.Kullanicilar (
    KullaniciId INT IDENTITY(1,1) PRIMARY KEY,
    RolId INT NOT NULL REFERENCES dbo.Roller(RolId),
    TcKimlikNo CHAR(11) NOT NULL UNIQUE,
    Ad NVARCHAR(50) NOT NULL,
    Soyad NVARCHAR(50) NOT NULL,
    Email NVARCHAR(100) NOT NULL UNIQUE,
    SifreHash NVARCHAR(255) NOT NULL,
    Telefon NVARCHAR(20) NULL,
    KayitTarihi DATETIME2 NOT NULL DEFAULT GETDATE()
);

IF OBJECT_ID(N'dbo.Doktorlar', N'U') IS NULL
CREATE TABLE dbo.Doktorlar (
    DoktorId INT IDENTITY(1,1) PRIMARY KEY,
    HastaneKlinikId INT NOT NULL REFERENCES dbo.Hastane_Klinikleri(HastaneKlinikId),
    Unvan NVARCHAR(40) NOT NULL,
    Ad NVARCHAR(50) NOT NULL,
    Soyad NVARCHAR(50) NOT NULL,
    MuayeneYeri NVARCHAR(40) NOT NULL DEFAULT N'Pol-1',
    GunlukKapasite INT NOT NULL DEFAULT 10,
    AktifMi BIT NOT NULL DEFAULT 1
);

IF OBJECT_ID(N'dbo.Randevular', N'U') IS NULL
CREATE TABLE dbo.Randevular (
    RandevuId INT IDENTITY(1,1) PRIMARY KEY,
    HastaId INT NOT NULL REFERENCES dbo.Kullanicilar(KullaniciId),
    DoktorId INT NOT NULL REFERENCES dbo.Doktorlar(DoktorId),
    RandevuTarihi DATE NOT NULL,
    ResmiSaat TIME NOT NULL,
    GercekAlinmaSaati TIME NULL,
    MuayeneBitisSaati TIME NULL,
    Durum NVARCHAR(20) NOT NULL DEFAULT N'Aktif'
        CONSTRAINT CK_Randevular_Durum CHECK (Durum IN (N'Aktif', N'Tamamlandi', N'Iptal')),
    OlusturmaTarihi DATETIME2 NOT NULL DEFAULT GETDATE()
);

IF OBJECT_ID(N'dbo.Favoriler', N'U') IS NULL
CREATE TABLE dbo.Favoriler (
    FavoriId INT IDENTITY(1,1) PRIMARY KEY,
    KullaniciId INT NOT NULL REFERENCES dbo.Kullanicilar(KullaniciId),
    DoktorId INT NOT NULL REFERENCES dbo.Doktorlar(DoktorId),
    EklenmeTarihi DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT UQ_Favoriler_Kullanici_Doktor UNIQUE (KullaniciId, DoktorId)
);
