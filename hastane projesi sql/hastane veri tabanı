CREATE DATABASE HastaneRandevuDB;
GO
USE HastaneRandevuDB;

CREATE TABLE Sehirler (
    SehirId INT PRIMARY KEY ,
    SehirAdi NVARCHAR(50) NOT NULL UNIQUE,
    Bolge NVARCHAR(50) NOT NULL,
    Enlem DECIMAL(9,6) NULL,
    Boylam DECIMAL(9,6) NULL
);
CREATE TABLE Ilceler(
    IlceId INT IDENTITY (1,1) PRIMARY KEY ,
    SehirId INT NOT NULL,
    IlceAdi NVARCHAR(60) NOT NULL,
    FOREIGN KEY (SehirId) REFERENCES Sehirler(SehirId) 
);

CREATE TABLE HASTANELER(
    HastaneId INT IDENTITY (1,1) PRIMARY KEY,
    IlceId INT NOT NULL REFERENCES  Ilceler(IlceId),
    HastaneAdi NVARCHAR(150) NOT NULL ,
    Adres NVARCHAR(150) NULL,
    TELEFON NVARCHAR(30) NULL,
    ENLEM DECIMAL (9,6) NULL ,
    BOYLAM DECIMAL (9,6) NULL ,
    AktifMi BIT NOT NULL DEFAULT 1 
);

CREATE TABLE Klınikler(
    KlınikId INT IDENTITY(1,1) PRIMARY KEY,
    KlınikAdi NVARCHAR(100) NOT NULL UNIQUE,
    OTM_SURE INT NOT NULL DEFAULT 15
);

CREATE TABLE Hastane_klınkleri(
    Hastane_klınkId INT IDENTITY(1,1) PRIMARY KEY,
    HastaneId INT NOT NULL REFERENCES HASTANELER(HastaneId),
    KlınikId INT NOT NULL REFERENCES Klınikler(KlınikId),
    GUNLUK_KAP INT NOT NULL DEFAULT 40,
    UNIQUE(HastaneId,KlınikId)
);
CREATE TABLE roller(
    rolId INT IDENTITY(1,1) PRIMARY KEY,
    rolAdi NVARCHAR(30) NOT NULL UNIQUE 
); 

CREATE TABLE Kullanicilar (
    KullaniciId INT IDENTITY(1,1) PRIMARY KEY,
    RolId INT NOT NULL REFERENCES roller(rolId), 
    TcKimlikNo CHAR(11) NOT NULL UNIQUE,             
    Ad NVARCHAR(50) NOT NULL,
    Soyad NVARCHAR(50) NOT NULL,
    Email NVARCHAR(100) NOT NULL UNIQUE,
    SifreHash NVARCHAR(255) NOT NULL,   
    Telefon NVARCHAR(20) NULL,
    KayitTarihi DATETIME2 NOT NULL DEFAULT GETDATE()   
);
CREATE TABLE Doktorlar (
    DoktorId INT IDENTITY(1,1) PRIMARY KEY,
    HastaneKlinikId INT NOT NULL REFERENCES Hastane_klınkleri(Hastane_klınkId),
    Unvan NVARCHAR(40) NOT NULL,  
    Ad NVARCHAR(50) NOT NULL,
    Soyad NVARCHAR(50) NOT NULL,
    GunlukKapasite INT NOT NULL DEFAULT 25,
    AktifMi BIT NOT NULL DEFAULT 1,
    MuayeneYeri NVARCHAR(40) NOT NULL DEFAULT N'Pol-1'
);
CREATE TABLE Randevular (
    RandevuId INT IDENTITY(1,1) PRIMARY KEY,
    HastaId INT NOT NULL REFERENCES Kullanicilar(KullaniciId), 
    DoktorId INT NOT NULL REFERENCES Doktorlar(DoktorId),    
    RandevuTarihi DATE NOT NULL,                               
    
    ResmiSaat TIME NOT NULL, 
    GercekAlinmaSaati TIME NULL,   
    MuayeneBitisSaati TIME NULL,                 
    Durum NVARCHAR(20) NOT NULL DEFAULT N'Aktif'
        CHECK (Durum IN (N'Aktif', N'Tamamlandi', N'Iptal')),
    OlusturmaTarihi DATETIME2 NOT NULL DEFAULT GETDATE()
);