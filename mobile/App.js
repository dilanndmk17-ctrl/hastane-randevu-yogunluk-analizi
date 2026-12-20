import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = 'http://10.192.159.190:8000';

const getDensityStyle = (pct = 0) => {
  if (pct >= 80) return { bg: '#EF4444', text: '#FFFFFF', label: 'Çok Yoğun' };
  if (pct >= 50) return { bg: '#F97316', text: '#FFFFFF', label: 'Orta Yoğun' };
  return { bg: '#FACC15', text: '#1E293B', label: 'Az Yoğun' };
};

export default function App() {
  const [screen, setScreen] = useState('login'); // 'login' | 'main' | 'detail'
  const [activeTab, setActiveTab] = useState('search'); // 'search' | 'appointments' | 'admin'
  const [role, setRole] = useState('Hasta'); // 'Hasta' | 'Yönetici'
  const [tc, setTc] = useState('11111111111');
  const [password, setPassword] = useState('1234');

  // Canlı listeler
  const [sehirler, setSehirler] = useState([]);
  const [ilceler, setIlceler] = useState([]);
  const [klinikler, setKlinikler] = useState([]);
  const [hastaneler, setHastaneler] = useState([]);
  const [doktorlar, setDoktorlar] = useState([]);
  const [randevularim, setRandevularim] = useState([]);
  const [adminData, setAdminData] = useState(null);

  // Yoğunluk VIEW verileri
  const [ilYogunluk, setIlYogunluk] = useState([]);
  const [ilceYogunluk, setIlceYogunluk] = useState([]);
  const [klinikYogunluk, setKlinikYogunluk] = useState([]);
  const [hastaneYogunluk, setHastaneYogunluk] = useState([]);

  // MHRS Seçimleri
  const [seciliSehir, setSeciliSehir] = useState(null);
  const [seciliIlce, setSeciliIlce] = useState(null);
  const [seciliKlinik, setSeciliKlinik] = useState(null);
  const [seciliHastane, setSeciliHastane] = useState(null);
  const [seciliDoktor, setSeciliDoktor] = useState(null);
  const [tarih] = useState('2026-12-24');
  const [saat, setSaat] = useState('14:30');

  // Admin yeni hastane formu
  const [yeniHastaneAdi, setYeniHastaneAdi] = useState('');
  const [yeniHastaneAdres, setYeniHastaneAdres] = useState('Merkez / Elazığ');

  // Modal & Detay
  const [picker, setPicker] = useState({ open: false, title: '', items: [], onSelect: null });
  const [pickerSearch, setPickerSearch] = useState('');
  const [detailType, setDetailType] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (screen === 'main') {
      loadAllData();
    }
  }, [screen]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [sRes, kRes, ilYRes, kYRes, hYRes, dRes, rRes, aRes] = await Promise.all([
        fetch(`${API_URL}/sehirler`).then((r) => r.json()),
        fetch(`${API_URL}/klinikler`).then((r) => r.json()),
        fetch(`${API_URL}/yogunluk/iller`).then((r) => r.json()),
        fetch(`${API_URL}/yogunluk/klinikler`).then((r) => r.json()),
        fetch(`${API_URL}/yogunluk/hastaneler`).then((r) => r.json()),
        fetch(`${API_URL}/yogunluk/doktorlar`).then((r) => r.json()),
        fetch(`${API_URL}/randevular/hasta/1`).then((r) => r.json()),
        fetch(`${API_URL}/admin/ozet`).then((r) => r.json()),
      ]);
      setSehirler(sRes);
      setKlinikler(kRes);
      setIlYogunluk(ilYRes);
      setKlinikYogunluk(kYRes);
      setHastaneYogunluk(hYRes);
      setDoktorlar(dRes);
      setRandevularim(rRes);
      setAdminData(aRes);
    } catch {
      Alert.alert('Bağlantı Hatası', `Backend'e ulaşılamadı (${API_URL}).`);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSehir = async (sehir) => {
    setSeciliSehir(sehir);
    setSeciliIlce(null);
    setSeciliHastane(null);
    setSeciliDoktor(null);
    try {
      const [ilceList, ilceYog] = await Promise.all([
        fetch(`${API_URL}/ilceler/${sehir.SehirId}`).then((r) => r.json()),
        fetch(`${API_URL}/yogunluk/ilceler/${sehir.SehirId}`).then((r) => r.json()),
      ]);
      setIlceler(ilceList);
      setIlceYogunluk(ilceYog);
    } catch {}
  };

  const handleSelectIlce = async (ilce) => {
    setSeciliIlce(ilce);
    setSeciliHastane(null);
    setSeciliDoktor(null);
    try {
      const hList = await fetch(`${API_URL}/hastaneler/${ilce.IlceId}`).then((r) => r.json());
      setHastaneler(hList);
    } catch {}
  };

  const handleReset = () => {
    setSeciliSehir(null);
    setSeciliIlce(null);
    setSeciliKlinik(null);
    setSeciliHastane(null);
    setSeciliDoktor(null);
    setIlceler([]);
    setHastaneler([]);
  };

  const handleBookAppointment = async () => {
    if (!seciliDoktor) {
      return Alert.alert('Eksik Seçim', 'Randevu oluşturmak için lütfen bir Hekim seç.');
    }
    try {
      const res = await fetch(`${API_URL}/randevular`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hasta_id: 1,
          doktor_id: seciliDoktor.DoktorId,
          randevu_tarihi: tarih,
          resmi_saat: saat,
        }),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert('Randevu Alınamadı ⚠️', data.detail || 'Hata oluştu.');
      Alert.alert('Randevu Oluşturuldu ✅', `${seciliDoktor.DoktorAdi}\n${tarih} - ${saat}`);
      loadAllData();
      setActiveTab('appointments');
    } catch {
      Alert.alert('Hata', 'Sunucuya bağlanılamadı.');
    }
  };

  const handleCancelAppointment = async (randevuId) => {
    try {
      const res = await fetch(`${API_URL}/randevular/${randevuId}/iptal`, { method: 'PATCH' });
      const data = await res.json();
      Alert.alert('İptal Edildi ✅', data.mesaj);
      loadAllData();
    } catch {
      Alert.alert('Hata', 'İptal işlemi başarısız oldu.');
    }
  };

  const handleAddHospital = async () => {
    if (!yeniHastaneAdi.trim()) {
      return Alert.alert('Eksik Bilgi', 'Lütfen hastane adını yaz.');
    }
    try {
      const res = await fetch(`${API_URL}/admin/hastaneler`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ilce_id: 1,
          hastane_adi: yeniHastaneAdi.trim(),
          adres: yeniHastaneAdres.trim() || 'Merkez',
          telefon: '0424 200 00 00',
        }),
      });
      const data = await res.json();
      Alert.alert('Başarılı ✅', data.mesaj);
      setYeniHastaneAdi('');
      loadAllData();
    } catch {
      Alert.alert('Hata', 'Hastane eklenemedi.');
    }
  };

  // Güncel yüzdeler
  const getIlPct = () => {
    const f = ilYogunluk.find((x) => x.SehirId === seciliSehir?.SehirId);
    return f ? Math.min(f.DolulukYuzdesi || 0, 100) : 0;
  };
  const getIlcePct = () => {
    const f = ilceYogunluk.find((x) => x.IlceId === seciliIlce?.IlceId);
    return f ? Math.min((f.ToplamRandevu || 0) * 10, 100) : 0;
  };
  const getKlinikPct = () => {
    const m = hastaneYogunluk.filter((x) => (x.KlınikId || x.KlinikId) === seciliKlinik?.KlinikId);
    if (!m.length) return 25;
    return Math.min(Math.round(m.reduce((a, b) => a + (b.DolulukYuzdesi || 0), 0) / m.length), 100);
  };
  const getHastanePct = () => {
    const m = hastaneYogunluk.filter((x) => x.HastaneId === seciliHastane?.HastaneId);
    if (!m.length) return 20;
    return Math.min(Math.round(m.reduce((a, b) => a + (b.DolulukYuzdesi || 0), 0) / m.length), 100);
  };
  const getDoktorPct = () => Math.min(seciliDoktor?.DolulukYuzdesi || 0, 100);

  // =========================================================================
  // 1. GİRİŞ EKRANI
  // =========================================================================
  if (screen === 'login') {
    return (
      <SafeAreaView style={styles.loginContainer}>
        <View style={styles.loginHeader}>
          <Text style={styles.appBadge}>HASTANE YOĞUNLUK SİSTEMİ</Text>
          <Text style={styles.loginTitle}>Hoş Geldiniz</Text>
          <Text style={styles.loginSub}>Akıllı Randevu ve Canlı Yoğunluk Analizi</Text>
        </View>
        <View style={styles.loginCard}>
          <View style={styles.roleTabs}>
            {['Hasta', 'Yönetici'].map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.roleTab, role === r && styles.roleTabActive]}
                onPress={() => {
                  setRole(r);
                  setTc(r === 'Hasta' ? '11111111111' : '99999999999');
                }}
              >
                <Text style={[styles.roleTabText, role === r && styles.roleTabTextActive]}>{r} Girişi</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.inputLabel}>T.C. Kimlik Numarası</Text>
          <TextInput style={styles.input} value={tc} onChangeText={setTc} keyboardType="number-pad" maxLength={11} />
          <Text style={styles.inputLabel}>Şifre</Text>
          <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => {
              setActiveTab(role === 'Yönetici' ? 'admin' : 'search');
              setScreen('main');
            }}
          >
            <Text style={styles.primaryBtnText}>Giriş Yap</Text>
          </TouchableOpacity>
          <Text style={styles.demoNote}>
            Demo Hesap: {role === 'Hasta' ? 'Dilan Demirkesen (Hasta)' : 'Admin Yönetici'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // =========================================================================
  // 2. YOĞUNLUK & GRAFİK DETAY EKRANI (Detay 1–5)
  // =========================================================================
  if (screen === 'detail') {
    let title = '';
    let rows = [];

    if (detailType === 'il') {
      title = `Bölge & İl Yoğunluğu (${seciliSehir?.Bolge || ''})`;
      const sameRegion = ilYogunluk.filter((x) => x.Bolge === seciliSehir?.Bolge);
      rows = (sameRegion.length ? sameRegion : ilYogunluk).slice(0, 12).map((x) => ({
        name: `${x.SehirId === seciliSehir?.SehirId ? '📍 ' : ''}${x.SehirAdi}`,
        pct: Math.min(x.DolulukYuzdesi || 0, 100),
        sub: `${x.Bolge} • ${x.HastaneSayisi} Hastane • ${x.ToplamRandevu} Randevu`,
      }));
    } else if (detailType === 'ilce') {
      title = `İlçe Yoğunluğu — ${seciliSehir?.SehirAdi || ''}`;
      rows = ilceYogunluk.map((x) => ({
        name: x.IlceAdi,
        pct: Math.min((x.ToplamRandevu || 0) * 10, 100),
        sub: `${x.HastaneSayisi} Hastane • ${x.ToplamRandevu} Randevu`,
      }));
    } else if (detailType === 'klinik') {
      title = `Klinik Analizi — ${seciliKlinik?.KlinikAdi || ''}`;
      rows = klinikYogunluk.slice(0, 10).map((x) => ({
        name: `${x.KlınikAdi || x.KlinikAdi} (${x.RandevuTarihi})`,
        pct: Math.min((x.AlinanRandevu || 0) * 10, 100),
        sub: `Ort. Süre: ${x.OrtMuayeneSuresiDk} dk • Sapma: ${
          x.OrtSapmaDk != null ? (x.OrtSapmaDk >= 0 ? `+${x.OrtSapmaDk} dk geride` : `${x.OrtSapmaDk} dk önde`) : 'Normal'
        }`,
      }));
    } else if (detailType === 'hastane') {
      title = 'Hastane Karşılaştırması';
      const filtered = seciliIlce
        ? hastaneYogunluk.filter((x) => x.IlceId === seciliIlce.IlceId)
        : hastaneYogunluk;
      rows = (filtered.length ? filtered : hastaneYogunluk).slice(0, 10).map((x) => ({
        name: `${x.HastaneAdi} (${x.KlınikAdi || x.KlinikAdi})`,
        pct: Math.min(x.DolulukYuzdesi || 0, 100),
        sub: `${x.AlinanRandevu}/${x.GunlukKapasite} Randevu • Tedavi: ${x.OrtTedaviSuresiDk ?? '-'} dk`,
      }));
    } else if (detailType === 'hekim') {
      title = 'Hekim Yoğunluğu & Sapma';
      const filtered = seciliHastane
        ? doktorlar.filter((x) => x.HastaneId === seciliHastane.HastaneId)
        : doktorlar;
      rows = (filtered.length ? filtered : doktorlar).slice(0, 10).map((x) => ({
        name: x.DoktorAdi,
        pct: Math.min(x.DolulukYuzdesi || 0, 100),
        sub: `${x.HastaneAdi} • Tedavi: ${x.OrtTedaviSuresiDk ?? '-'} dk • Resmi Saat: ${
          x.ResmiSaattenFarkDk != null
            ? x.ResmiSaattenFarkDk >= 0
              ? `+${x.ResmiSaattenFarkDk} dk geride`
              : `${x.ResmiSaattenFarkDk} dk önde`
            : 'Normal'
        }`,
      }));
    }

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => setScreen('main')}>
            <Text style={styles.backText}>← Geri</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle} numberOfLines={1}>{title}</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#FACC15' }]} /><Text style={styles.legendText}>Az (%0-49)</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#F97316' }]} /><Text style={styles.legendText}>Orta (%50-79)</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#EF4444' }]} /><Text style={styles.legendText}>Çok (%80+)</Text></View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {rows.map((item, idx) => {
            const dStyle = getDensityStyle(item.pct);
            return (
              <View key={idx} style={styles.chartCard}>
                <View style={styles.chartHeader}>
                  <Text style={styles.chartName}>{item.name}</Text>
                  <View style={[styles.pctBadge, { backgroundColor: dStyle.bg }]}>
                    <Text style={[styles.pctBadgeText, { color: dStyle.text }]}>%{item.pct}</Text>
                  </View>
                </View>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${Math.max(item.pct, 6)}%`, backgroundColor: dStyle.bg }]} />
                </View>
                <Text style={styles.chartSub}>{item.sub}</Text>
              </View>
            );
          })}
          <Text style={styles.simNote}>* Veriler canlı MSSQL veritabanındaki simülasyon kayıtlarından hesaplanmaktadır.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // =========================================================================
  // 3. ANA EKRAN (ALT SEKMELER: Randevu Ara | Randevularım | Yönetici)
  // =========================================================================
  const openPicker = (title, items, onSelect) => {
    setPickerSearch('');
    setPicker({ open: true, title, items, onSelect });
  };

  const renderField = (label, valueText, onPress, showDensity, densityPct, onDensityPress) => {
    const dStyle = getDensityStyle(densityPct);
    return (
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <View style={styles.fieldRow}>
          <TouchableOpacity style={styles.selectBox} onPress={onPress}>
            <Text style={[styles.selectText, !valueText && styles.placeholderText]} numberOfLines={1}>
              {valueText || '-FARK ETMEZ-'}
            </Text>
            <Text style={styles.chevron}>▾</Text>
          </TouchableOpacity>
          {showDensity && (
            <TouchableOpacity style={[styles.densityBtn, { backgroundColor: dStyle.bg }]} onPress={onDensityPress}>
              <Text style={[styles.densityBtnText, { color: dStyle.text }]}>Yoğunluk</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const filteredDoktorlar = doktorlar.filter((d) => {
    if (seciliHastane && d.HastaneId !== seciliHastane.HastaneId) return false;
    if (seciliKlinik && (d.KlınikId || d.KlinikId) !== seciliKlinik.KlinikId) return false;
    return true;
  });

  const filteredPickerItems = picker.items.filter((i) =>
    i.label.toLowerCase().includes(pickerSearch.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>
          {activeTab === 'search' ? 'Randevu Ara' : activeTab === 'appointments' ? 'Randevularım' : 'Yönetici Paneli'}
        </Text>
        <TouchableOpacity onPress={() => setScreen('login')}>
          <Text style={styles.logoutText}>{role} • Çıkış</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0284C7" />
          <Text style={{ marginTop: 10, color: '#64748B' }}>MSSQL verileri yükleniyor...</Text>
        </View>
      ) : activeTab === 'search' ? (
        <ScrollView contentContainerStyle={styles.formContent}>
          {renderField(
            '* İl',
            seciliSehir?.SehirAdi,
            () =>
              openPicker(
                'İl Seçiniz (81 İl)',
                sehirler.map((s) => ({ key: String(s.SehirId), label: `${s.SehirId} - ${s.SehirAdi}`, raw: s })),
                (item) => handleSelectSehir(item.raw)
              ),
            !!seciliSehir,
            getIlPct(),
            () => { setDetailType('il'); setScreen('detail'); }
          )}

          {renderField(
            'İlçe',
            seciliIlce?.IlceAdi,
            () => {
              if (!seciliSehir) return Alert.alert('Önce İl Seç', 'Lütfen önce bir il seçiniz.');
              openPicker(
                'İlçe Seçiniz',
                ilceler.map((i) => ({ key: String(i.IlceId), label: i.IlceAdi, raw: i })),
                (item) => handleSelectIlce(item.raw)
              );
            },
            !!seciliIlce,
            getIlcePct(),
            () => { setDetailType('ilce'); setScreen('detail'); }
          )}

          {renderField(
            '* Klinik',
            seciliKlinik?.KlinikAdi,
            () =>
              openPicker(
                'Klinik Seçiniz',
                klinikler.map((k) => ({ key: String(k.KlinikId), label: k.KlinikAdi, raw: k })),
                (item) => { setSeciliKlinik(item.raw); setSeciliDoktor(null); }
              ),
            !!seciliKlinik,
            getKlinikPct(),
            () => { setDetailType('klinik'); setScreen('detail'); }
          )}

          {renderField(
            'Hastane',
            seciliHastane?.HastaneAdi,
            () => {
              if (!seciliIlce) return Alert.alert('Önce İlçe Seç', 'Lütfen önce ilçe seçiniz.');
              openPicker(
                'Hastane Seçiniz',
                hastaneler.map((h) => ({ key: String(h.HastaneId), label: h.HastaneAdi, raw: h })),
                (item) => { setSeciliHastane(item.raw); setSeciliDoktor(null); }
              );
            },
            !!seciliHastane,
            getHastanePct(),
            () => { setDetailType('hastane'); setScreen('detail'); }
          )}

          {renderField(
            'Hekim',
            seciliDoktor?.DoktorAdi,
            () =>
              openPicker(
                'Hekim Seçiniz',
                (filteredDoktorlar.length ? filteredDoktorlar : doktorlar).slice(0, 40).map((d) => ({
                  key: String(d.DoktorId),
                  label: `${d.DoktorAdi} (${d.HastaneAdi})`,
                  raw: d,
                })),
                (item) => setSeciliDoktor(item.raw)
              ),
            !!seciliDoktor,
            getDoktorPct(),
            () => { setDetailType('hekim'); setScreen('detail'); }
          )}

          <Text style={styles.fieldLabel}>Randevu Saati ({tarih})</Text>
          <View style={styles.timeRow}>
            {['09:00', '11:00', '14:30', '15:30'].map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.timeChip, saat === t && styles.timeChipActive]}
                onPress={() => setSaat(t)}
              >
                <Text style={[styles.timeChipText, saat === t && styles.timeChipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.searchBtn} onPress={handleBookAppointment}>
              <Text style={styles.searchBtnText}>Randevu Oluştur</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.clearBtn} onPress={handleReset}>
              <Text style={styles.clearBtnText}>Temizle</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : activeTab === 'appointments' ? (
        /* RANDEVULARIM & İPTAL */
        <ScrollView contentContainerStyle={styles.formContent}>
          {randevularim.map((r) => (
            <View key={r.RandevuId} style={styles.apptCard}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartName}>{r.DoktorAdi}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        r.Durum === 'Aktif' ? '#DCFCE7' : r.Durum === 'Iptal' ? '#FEE2E2' : '#E0F2FE',
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: r.Durum === 'Aktif' ? '#166534' : r.Durum === 'Iptal' ? '#991B1B' : '#075985',
                    }}
                  >
                    {r.Durum}
                  </Text>
                </View>
              </View>
              <Text style={styles.chartSub}>{r.HastaneAdi} • {r.KlinikAdi}</Text>
              <Text style={styles.apptDate}>📅 {r.RandevuTarihi}   ⏰ {r.ResmiSaat}</Text>
              {r.Durum === 'Aktif' && (
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => handleCancelAppointment(r.RandevuId)}
                >
                  <Text style={styles.cancelBtnText}>Randevuyu İptal Et</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
      ) : (
        /* YÖNETİCİ PANELİ */
        <ScrollView contentContainerStyle={styles.formContent}>
          {adminData && (
            <>
              <View style={styles.kpiGrid}>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiNum}>{adminData.ozet.ToplamSehir}</Text>
                  <Text style={styles.kpiLabel}>Toplam İl</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiNum}>{adminData.ozet.ToplamHastane}</Text>
                  <Text style={styles.kpiLabel}>Aktif Hastane</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiNum}>{adminData.ozet.ToplamDoktor}</Text>
                  <Text style={styles.kpiLabel}>Toplam Hekim</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={[styles.kpiNum, { color: '#0284C7' }]}>{adminData.ozet.AktifRandevu}</Text>
                  <Text style={styles.kpiLabel}>Aktif Randevu</Text>
                </View>
              </View>

              <Text style={styles.sectionTitle}>En Yoğun 5 İl (Canlı Rapor)</Text>
              {adminData.en_yogun_iller.map((il, i) => {
                const pct = Math.min(il.DolulukYuzdesi || 0, 100);
                const dStyle = getDensityStyle(pct);
                return (
                  <View key={i} style={styles.chartCard}>
                    <View style={styles.chartHeader}>
                      <Text style={styles.chartName}>{il.SehirAdi} ({il.Bolge})</Text>
                      <View style={[styles.pctBadge, { backgroundColor: dStyle.bg }]}>
                        <Text style={[styles.pctBadgeText, { color: dStyle.text }]}>%{pct}</Text>
                      </View>
                    </View>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${Math.max(pct, 6)}%`, backgroundColor: dStyle.bg }]} />
                    </View>
                  </View>
                );
              })}

              <Text style={styles.sectionTitle}>Yeni Hastane Ekle (MSSQL'e Canlı Yaz)</Text>
              <View style={styles.chartCard}>
                <Text style={styles.fieldLabel}>Hastane Adı</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Örn: Elazığ Yeni Araştırma Hastanesi"
                  value={yeniHastaneAdi}
                  onChangeText={setYeniHastaneAdi}
                />
                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Adres</Text>
                <TextInput
                  style={styles.input}
                  value={yeniHastaneAdres}
                  onChangeText={setYeniHastaneAdres}
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleAddHospital}>
                  <Text style={styles.primaryBtnText}>+ Hastaneyi Kaydet</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      )}

      {/* ALT MENÜ (TAB BAR) */}
      <View style={styles.tabBar}>
        <TouchableOpacity style={styles.tabBtn} onPress={() => setActiveTab('search')}>
          <Text style={[styles.tabText, activeTab === 'search' && styles.tabTextActive]}>🔍 Randevu Ara</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabBtn} onPress={() => setActiveTab('appointments')}>
          <Text style={[styles.tabText, activeTab === 'appointments' && styles.tabTextActive]}>📅 Randevularım</Text>
        </TouchableOpacity>
        {role === 'Yönetici' && (
          <TouchableOpacity style={styles.tabBtn} onPress={() => setActiveTab('admin')}>
            <Text style={[styles.tabText, activeTab === 'admin' && styles.tabTextActive]}>🛡️ Yönetici</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Seçim Modalı */}
      <Modal visible={picker.open} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{picker.title}</Text>
              <TouchableOpacity onPress={() => setPicker({ ...picker, open: false })}>
                <Text style={styles.modalClose}>Kapat</Text>
              </TouchableOpacity>
            </View>
            <TextInput style={styles.searchInput} placeholder="Ara..." value={pickerSearch} onChangeText={setPickerSearch} />
            <FlatList
              data={filteredPickerItems}
              keyExtractor={(item) => item.key}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    picker.onSelect(item);
                    setPicker({ ...picker, open: false });
                  }}
                >
                  <Text style={styles.modalItemText}>{item.label}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loginContainer: { flex: 1, backgroundColor: '#0284C7' },
  loginHeader: { padding: 28, paddingTop: 48 },
  appBadge: { color: '#BAE6FD', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  loginTitle: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', marginTop: 6 },
  loginSub: { color: '#E0F2FE', fontSize: 14, marginTop: 4 },
  loginCard: { flex: 1, backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24 },
  roleTabs: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 12, padding: 4, marginBottom: 20 },
  roleTab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  roleTabActive: { backgroundColor: '#FFFFFF' },
  roleTabText: { color: '#64748B', fontWeight: '600' },
  roleTabTextActive: { color: '#0284C7', fontWeight: '700' },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 12, fontSize: 15, backgroundColor: '#F8FAFC' },
  primaryBtn: { backgroundColor: '#0284C7', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  demoNote: { textAlign: 'center', color: '#94A3B8', fontSize: 12, marginTop: 16 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  topBarTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A', flex: 1, textAlign: 'center' },
  backText: { color: '#0284C7', fontSize: 15, fontWeight: '600' },
  logoutText: { color: '#64748B', fontSize: 13, fontWeight: '600' },
  formContent: { padding: 16, paddingBottom: 28 },
  fieldGroup: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectBox: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13 },
  selectText: { fontSize: 14, color: '#0F172A', flex: 1 },
  placeholderText: { color: '#94A3B8' },
  chevron: { color: '#64748B', marginLeft: 8 },
  densityBtn: { paddingHorizontal: 14, paddingVertical: 13, borderRadius: 10 },
  densityBtnText: { fontSize: 13, fontWeight: '700' },
  timeRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  timeChip: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' },
  timeChipActive: { backgroundColor: '#0284C7', borderColor: '#0284C7' },
  timeChipText: { color: '#334155', fontWeight: '600' },
  timeChipTextActive: { color: '#FFFFFF' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  searchBtn: { flex: 2, backgroundColor: '#0284C7', paddingVertical: 15, borderRadius: 10, alignItems: 'center' },
  searchBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  clearBtn: { flex: 1, backgroundColor: '#EF4444', paddingVertical: 15, borderRadius: 10, alignItems: 'center' },
  clearBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  legendRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  chartCard: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  chartName: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 8 },
  pctBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  pctBadgeText: { fontSize: 12, fontWeight: '800' },
  barTrack: { height: 10, backgroundColor: '#F1F5F9', borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 6 },
  chartSub: { fontSize: 12, color: '#64748B', marginTop: 6 },
  simNote: { textAlign: 'center', color: '#94A3B8', fontSize: 11, marginTop: 12, marginBottom: 24 },
  // Appointments
  apptCard: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  apptDate: { fontSize: 13, fontWeight: '600', color: '#334155', marginTop: 8 },
  cancelBtn: { marginTop: 10, backgroundColor: '#FEE2E2', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  cancelBtnText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  // Admin
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  kpiCard: { width: '48%', backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
  kpiNum: { fontSize: 26, fontWeight: '800', color: '#0F172A' },
  kpiLabel: { fontSize: 12, color: '#64748B', marginTop: 4, fontWeight: '600' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 10, marginTop: 6 },
  // TabBar
  tabBar: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingVertical: 10 },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  tabText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  tabTextActive: { color: '#0284C7', fontWeight: '800' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '75%', padding: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  modalClose: { color: '#EF4444', fontWeight: '700' },
  searchInput: { backgroundColor: '#F1F5F9', borderRadius: 10, padding: 10, marginBottom: 10, fontSize: 14 },
  modalItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  modalItemText: { fontSize: 15, color: '#1E293B' },
});