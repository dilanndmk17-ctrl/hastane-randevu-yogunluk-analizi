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

const calcEstimatedTime = (saatStr = '09:00', diffMin = 0) => {
  const [h, m] = saatStr.split(':').map(Number);
  const total = h * 60 + m + (diffMin || 0);
  const nh = Math.floor((((total % 1440) + 1440) % 1440) / 60);
  const nm = ((total % 60) + 60) % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
};

export default function App() {
  const [screen, setScreen] = useState('login');
  const [authMode, setAuthMode] = useState('login');
  const [activeTab, setActiveTab] = useState('search');
  const [adminAddTab, setAdminAddTab] = useState('doktor'); // 'doktor' | 'hastane'
  const [user, setUser] = useState({ kullanici_id: 1, ad_soyad: 'Dilan Demirkesen', rol: 'Hasta' });

  const [tc, setTc] = useState('11111111111');
  const [password, setPassword] = useState('1234');
  const [regAd, setRegAd] = useState('');
  const [regSoyad, setRegSoyad] = useState('');
  const [regEmail, setRegEmail] = useState('');

  const [sehirler, setSehirler] = useState([]);
  const [ilceler, setIlceler] = useState([]);
  const [klinikler, setKlinikler] = useState([]);
  const [hastaneler, setHastaneler] = useState([]);
  const [doktorlar, setDoktorlar] = useState([]);
  const [ilceYogunluk, setIlceYogunluk] = useState([]);
  const [saatlikYogunluk, setSaatlikYogunluk] = useState([]);
  const [oneri, setOneri] = useState(null);
  const [favoriIds, setFavoriIds] = useState([1, 2]);
  const [randevularim, setRandevularim] = useState([]);
  const [adminData, setAdminData] = useState(null);

  const [seciliSehir, setSeciliSehir] = useState(null);
  const [seciliIlce, setSeciliIlce] = useState(null);
  const [seciliKlinik, setSeciliKlinik] = useState(null);
  const [seciliHastane, setSeciliHastane] = useState(null);
  const [seciliDoktor, setSeciliDoktor] = useState(null);
  const [tarih] = useState('2026-12-24');
  const [saat, setSaat] = useState('14:30');

  // Admin Veri Ekleme Formları
  const [yeniHastaneAdi, setYeniHastaneAdi] = useState('');
  const [yeniHastaneAdres, setYeniHastaneAdres] = useState('Merkez / Elazığ');
  const [yeniDrAd, setYeniDrAd] = useState('');
  const [yeniDrSoyad, setYeniDrSoyad] = useState('');
  const [yeniDrPol, setYeniDrPol] = useState('Pol-4');

  const [picker, setPicker] = useState({ open: false, title: '', items: [], onSelect: null });
  const [pickerSearch, setPickerSearch] = useState('');
  const [detailType, setDetailType] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (screen === 'main') loadAllData();
  }, [screen]);

  useEffect(() => {
    if (seciliSehir && seciliKlinik) {
      fetch(`${API_URL}/oneri/${seciliSehir.SehirId}/${seciliKlinik.KlinikId}`)
        .then((r) => r.json())
        .then((d) => setOneri(d.oneri))
        .catch(() => setOneri(null));
      fetch(`${API_URL}/yogunluk/saatlik/${seciliKlinik.KlinikId}`)
        .then((r) => r.json())
        .then((d) => setSaatlikYogunluk(d))
        .catch(() => setSaatlikYogunluk([]));
    } else {
      setOneri(null);
    }
  }, [seciliSehir, seciliKlinik]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [sRes, kRes, dRes, rRes, aRes] = await Promise.all([
        fetch(`${API_URL}/sehirler`).then((r) => r.json()),
        fetch(`${API_URL}/klinikler`).then((r) => r.json()),
        fetch(`${API_URL}/yogunluk/doktorlar`).then((r) => r.json()),
        fetch(`${API_URL}/randevular/hasta/${user.kullanici_id}`).then((r) => r.json()),
        fetch(`${API_URL}/admin/ozet`).then((r) => r.json()),
      ]);
      setSehirler(sRes);
      setKlinikler(kRes);
      setDoktorlar(dRes);
      setRandevularim(rRes);
      setAdminData(aRes);
    } catch {
      Alert.alert('Bağlantı Hatası', `Backend'e ulaşılamadı (${API_URL}).`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tc_kimlik_no: tc, sifre: password }),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert('Giriş Başarısız', data.detail || 'Bilgileri kontrol edin.');
      setUser(data);
      setActiveTab(data.rol === 'Yönetici' ? 'admin' : 'search');
      setScreen('main');
    } catch {
      Alert.alert('Bağlantı Hatası', 'Sunucuya ulaşılamadı.');
    }
  };

  const handleRegister = async () => {
    if (!tc || !regAd || !regSoyad || !regEmail || !password) {
      return Alert.alert('Eksik Bilgi', 'Lütfen tüm alanları doldurun.');
    }
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tc_kimlik_no: tc, ad: regAd, soyad: regSoyad, email: regEmail, sifre: password }),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert('Kayıt Hatası', data.detail || 'Kayıt yapılamadı.');
      Alert.alert('Başarılı ✅', data.mesaj);
      setAuthMode('login');
    } catch {
      Alert.alert('Hata', 'Sunucuya ulaşılamadı.');
    }
  };

  const handleSelectSehir = async (sehir) => {
    setSeciliSehir(sehir);
    setSeciliIlce(null);
    setSeciliHastane(null);
    setSeciliDoktor(null);
    setHastaneler([]);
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
    setOneri(null);
  };

  const toggleFavori = (doktorId) => {
    setFavoriIds((prev) => (prev.includes(doktorId) ? prev.filter((id) => id !== doktorId) : [...prev, doktorId]));
  };

  const handleBookAppointment = async () => {
    if (!seciliDoktor) return Alert.alert('Eksik Seçim', 'Randevu almak için bir Hekim seçin.');
    try {
      const res = await fetch(`${API_URL}/randevular`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hasta_id: user.kullanici_id,
          doktor_id: seciliDoktor.DoktorId,
          randevu_tarihi: tarih,
          resmi_saat: saat,
        }),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert('Randevu Alınamadı ⚠️', data.detail || 'Hata oluştu.');
      const tahmini = calcEstimatedTime(saat, seciliDoktor.ResmiSaattenFarkDk || 0);
      Alert.alert(
        'Randevu Oluşturuldu ✅',
        `${seciliDoktor.DoktorAdi} (${seciliDoktor.MuayeneYeri})\nResmi Saat: ${saat}\nTahmini Çağrılma: ${tahmini}`
      );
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
      Alert.alert('Hata', 'İptal işlemi başarısız.');
    }
  };

  const handleToggleDoctorStatus = async (doktorId) => {
    try {
      await fetch(`${API_URL}/admin/doktorlar/${doktorId}/durum`, { method: 'PATCH' });
      loadAllData();
    } catch {
      Alert.alert('Hata', 'Durum güncellenemedi.');
    }
  };

  const handleAddHospital = async () => {
    if (!yeniHastaneAdi.trim()) return Alert.alert('Eksik Bilgi', 'Lütfen hastane adını yazın.');
    try {
      const res = await fetch(`${API_URL}/admin/hastaneler`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ilce_id: 1, hastane_adi: yeniHastaneAdi.trim(), adres: yeniHastaneAdres.trim() || 'Merkez' }),
      });
      const data = await res.json();
      Alert.alert('Başarılı ✅', data.mesaj);
      setYeniHastaneAdi('');
      loadAllData();
    } catch {
      Alert.alert('Hata', 'Hastane eklenemedi.');
    }
  };

  const handleAddDoctor = async () => {
    if (!yeniDrAd.trim() || !yeniDrSoyad.trim()) return Alert.alert('Eksik Bilgi', 'Hekim adı ve soyadını yazın.');
    try {
      const res = await fetch(`${API_URL}/admin/doktorlar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hastane_klinik_id: 1,
          unvan: 'Uzm. Dr.',
          ad: yeniDrAd.trim(),
          soyad: yeniDrSoyad.trim(),
          muayene_yeri: yeniDrPol.trim() || 'Pol-4',
          gunluk_kapasite: 10,
        }),
      });
      const data = await res.json();
      Alert.alert('Başarılı ✅', data.mesaj);
      setYeniDrAd('');
      setYeniDrSoyad('');
      loadAllData();
    } catch {
      Alert.alert('Hata', 'Hekim eklenemedi.');
    }
  };

  const sehirDoktorlari = seciliSehir ? doktorlar.filter((d) => d.SehirId === seciliSehir.SehirId) : [];

  const getSehirHastanePct = () => {
    if (!sehirDoktorlari.length) return 0;
    return Math.min(Math.round(sehirDoktorlari.reduce((a, b) => a + (b.DolulukYuzdesi || 0), 0) / sehirDoktorlari.length), 100);
  };
  const getIlcePct = () => {
    const f = ilceYogunluk.find((x) => x.IlceAdi === seciliIlce?.IlceAdi);
    return f ? Math.min((f.ToplamRandevu || 0) * 10, 100) : 0;
  };
  const getKlinikPct = () => {
    const m = sehirDoktorlari.filter(
      (d) =>
        (d.KlınikId || d.KlinikId) === seciliKlinik?.KlinikId &&
        (!seciliHastane || d.HastaneId === seciliHastane.HastaneId)
    );
    if (!m.length) return 0;
    return Math.min(Math.round(m.reduce((a, b) => a + (b.DolulukYuzdesi || 0), 0) / m.length), 100);
  };
  const getHastanePct = () => {
    const m = doktorlar.filter((d) => d.HastaneId === seciliHastane?.HastaneId);
    if (!m.length) return 0;
    return Math.min(Math.round(m.reduce((a, b) => a + (b.DolulukYuzdesi || 0), 0) / m.length), 100);
  };
  const getDoktorPct = () => Math.min(seciliDoktor?.DolulukYuzdesi || 0, 100);

  if (screen === 'login') {
    return (
      <SafeAreaView style={styles.loginContainer}>
        <View style={styles.loginHeader}>
          <Text style={styles.appBadge}>HASTANE YOĞUNLUK SİSTEMİ</Text>
          <Text style={styles.loginTitle}>{authMode === 'login' ? 'Hoş Geldiniz' : 'Yeni Hasta Kaydı'}</Text>
          <Text style={styles.loginSub}>Akıllı Randevu & Poliklinik Yoğunluk Analizi</Text>
        </View>
        <ScrollView style={styles.loginCard}>
          <View style={styles.roleTabs}>
            <TouchableOpacity style={[styles.roleTab, authMode === 'login' && styles.roleTabActive]} onPress={() => setAuthMode('login')}>
              <Text style={[styles.roleTabText, authMode === 'login' && styles.roleTabTextActive]}>Giriş Yap</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.roleTab, authMode === 'register' && styles.roleTabActive]} onPress={() => setAuthMode('register')}>
              <Text style={[styles.roleTabText, authMode === 'register' && styles.roleTabTextActive]}>Kayıt Ol</Text>
            </TouchableOpacity>
          </View>

          {authMode === 'login' && (
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <TouchableOpacity style={styles.quickFillBtn} onPress={() => { setTc('11111111111'); setPassword('1234'); }}>
                <Text style={styles.quickFillText}>Demo Hasta</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickFillBtn} onPress={() => { setTc('99999999999'); setPassword('ADMIN'); }}>
                <Text style={styles.quickFillText}>Demo Yönetici</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={styles.inputLabel}>T.C. Kimlik Numarası</Text>
          <TextInput style={styles.input} value={tc} onChangeText={setTc} keyboardType="number-pad" maxLength={11} />

          {authMode === 'register' && (
            <>
              <Text style={styles.inputLabel}>Ad</Text>
              <TextInput style={styles.input} value={regAd} onChangeText={setRegAd} placeholder="Adınız" />
              <Text style={styles.inputLabel}>Soyad</Text>
              <TextInput style={styles.input} value={regSoyad} onChangeText={setRegSoyad} placeholder="Soyadınız" />
              <Text style={styles.inputLabel}>E-posta</Text>
              <TextInput style={styles.input} value={regEmail} onChangeText={setRegEmail} keyboardType="email-address" placeholder="ornek@mail.com" />
            </>
          )}

          <Text style={styles.inputLabel}>Şifre</Text>
          <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />

          <TouchableOpacity style={styles.primaryBtn} onPress={authMode === 'login' ? handleLogin : handleRegister}>
            <Text style={styles.primaryBtnText}>{authMode === 'login' ? 'Giriş Yap' : 'Kaydı Tamamla'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (screen === 'detail') {
    let title = '';
    let rows = [];

    if (detailType === 'il') {
      title = `${seciliSehir?.SehirAdi} — Şehir İçi Hastaneler`;
      const hastaneMap = {};
      sehirDoktorlari.forEach((d) => {
        if (!hastaneMap[d.HastaneId]) {
          hastaneMap[d.HastaneId] = { name: d.HastaneAdi, ilce: d.IlceAdi, toplam: 0, sayi: 0, randevu: 0 };
        }
        hastaneMap[d.HastaneId].toplam += d.DolulukYuzdesi || 0;
        hastaneMap[d.HastaneId].sayi += 1;
        hastaneMap[d.HastaneId].randevu += d.AlinanRandevu || 0;
      });
      rows = Object.values(hastaneMap)
        .map((h) => ({
          name: h.name,
          pct: Math.min(Math.round(h.toplam / h.sayi), 100),
          sub: `${h.ilce} İlçesi • ${h.sayi} Poliklinik • ${h.randevu} Randevu`,
        }))
        .sort((a, b) => b.pct - a.pct);
    } else if (detailType === 'ilce') {
      title = `${seciliSehir?.SehirAdi} — İlçe Yoğunluğu`;
      rows = ilceYogunluk.map((x) => ({
        name: x.IlceAdi,
        pct: Math.min((x.ToplamRandevu || 0) * 10, 100),
        sub: `${x.HastaneSayisi} Hastane • ${x.ToplamRandevu} Randevu`,
      }));
    } else if (detailType === 'klinik') {
      title = `${seciliKlinik?.KlinikAdi} — Pol-1 / Pol-2 / Pol-3`;
      rows = sehirDoktorlari
        .filter((d) => (d.KlınikId || d.KlinikId) === seciliKlinik?.KlinikId && (!seciliHastane || d.HastaneId === seciliHastane.HastaneId))
        .map((d) => ({
          doktorId: d.DoktorId,
          name: `${d.MuayeneYeri} — ${d.DoktorAdi}`,
          pct: Math.min(d.DolulukYuzdesi || 0, 100),
          sub: `${d.HastaneAdi} • Tedavi: ${d.OrtTedaviSuresiDk ?? '-'} dk • Resmi Saat: ${
            d.ResmiSaattenFarkDk != null
              ? d.ResmiSaattenFarkDk >= 0
                ? `+${d.ResmiSaattenFarkDk} dk geride`
                : `${d.ResmiSaattenFarkDk} dk önde`
              : 'Zamanında'
          }`,
        }));
    } else if (detailType === 'hastane') {
      title = `${seciliHastane?.HastaneAdi}`;
      rows = doktorlar
        .filter((d) => d.HastaneId === seciliHastane?.HastaneId && (!seciliKlinik || (d.KlınikId || d.KlinikId) === seciliKlinik.KlinikId))
        .map((d) => ({
          doktorId: d.DoktorId,
          name: `${d.KlınikAdi || d.KlinikAdi} • ${d.MuayeneYeri}`,
          pct: Math.min(d.DolulukYuzdesi || 0, 100),
          sub: `${d.DoktorAdi} (${d.AlinanRandevu}/${d.GunlukKapasite} Randevu)`,
        }));
    } else if (detailType === 'hekim') {
      title = `Hekim & Tahmini Çağrılma`;
      rows = doktorlar
        .filter((d) => d.HastaneId === seciliHastane?.HastaneId && (d.KlınikId || d.KlinikId) === seciliKlinik?.KlinikId)
        .map((d) => ({
          doktorId: d.DoktorId,
          name: `${d.MuayeneYeri} — ${d.DoktorAdi}`,
          pct: Math.min(d.DolulukYuzdesi || 0, 100),
          sub: `Resmi ${saat} → Tahmini ${calcEstimatedTime(saat, d.ResmiSaattenFarkDk || 0)} • Tedavi: ${d.OrtTedaviSuresiDk ?? '-'} dk`,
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
          {rows.length === 0 ? (
            <View style={styles.chartCard}><Text style={styles.chartSub}>Bu seçim için kayıtlı poliklinik bulunamadı.</Text></View>
          ) : (
            rows.map((item, idx) => {
              const dStyle = getDensityStyle(item.pct);
              return (
                <View key={idx} style={styles.chartCard}>
                  <View style={styles.chartHeader}>
                    <Text style={styles.chartName}>{item.name}</Text>
                    {item.doktorId && (
                      <TouchableOpacity onPress={() => toggleFavori(item.doktorId)} style={{ marginRight: 8 }}>
                        <Text style={{ fontSize: 18 }}>{favoriIds.includes(item.doktorId) ? '⭐' : '☆'}</Text>
                      </TouchableOpacity>
                    )}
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
            })
          )}
          {detailType === 'klinik' && saatlikYogunluk.length > 0 && (
            <View style={[styles.chartCard, { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD' }]}>
              <Text style={styles.sectionTitle}>📊 Hangi Saat Dilimi Daha Sakin?</Text>
              {saatlikYogunluk.map((s, i) => {
                const maxVal = Math.max(...saatlikYogunluk.map((x) => x.RandevuSayisi), 1);
                const pct = Math.round((s.RandevuSayisi * 100) / maxVal);
                const dStyle = getDensityStyle(pct);
                return (
                  <View key={i} style={{ marginBottom: 10 }}>
                    <View style={styles.chartHeader}>
                      <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A' }}>{s.SaatDilimi}</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>{s.RandevuSayisi} Randevu</Text>
                    </View>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${Math.max(pct, 10)}%`, backgroundColor: dStyle.bg }]} />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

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

  const exactDoctors =
    seciliHastane && seciliKlinik
      ? doktorlar.filter((d) => d.HastaneId === seciliHastane.HastaneId && (d.KlınikId || d.KlinikId) === seciliKlinik.KlinikId)
      : [];

  const favoriDoktorlar = doktorlar.filter((d) => favoriIds.includes(d.DoktorId) && (!seciliSehir || d.SehirId === seciliSehir.SehirId));
  const filteredPickerItems = picker.items.filter((i) => i.label.toLowerCase().includes(pickerSearch.toLowerCase()));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>
          {activeTab === 'search' ? 'Randevu Ara' : activeTab === 'appointments' ? 'Randevularım' : 'Yönetici Paneli'}
        </Text>
        <TouchableOpacity onPress={() => setScreen('login')}>
          <Text style={styles.logoutText}>{user.rol} • Çıkış</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#0284C7" /></View>
      ) : activeTab === 'search' ? (
        <ScrollView contentContainerStyle={styles.formContent}>
          {favoriDoktorlar.length > 0 && (
            <View style={{ marginBottom: 14 }}>
              <Text style={styles.fieldLabel}>⭐ Favori Hekimlerim</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {favoriDoktorlar.map((d) => {
                  const dStyle = getDensityStyle(d.DolulukYuzdesi);
                  return (
                    <TouchableOpacity key={d.DoktorId} style={styles.favChip} onPress={() => setSeciliDoktor(d)}>
                      <View style={[styles.dot, { backgroundColor: dStyle.bg }]} />
                      <Text style={styles.favChipText}>{d.DoktorAdi} ({d.MuayeneYeri}) • %{d.DolulukYuzdesi}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {oneri && (
            <View style={styles.recommendCard}>
              <Text style={styles.recommendTitle}>💡 {seciliSehir?.SehirAdi} İçi En Sakin Öneri</Text>
              <Text style={styles.recommendBody}>{oneri.HastaneAdi} — {oneri.MuayeneYeri} ({oneri.DoktorAdi})</Text>
              <Text style={styles.recommendSub}>Doluluk: %{oneri.DolulukYuzdesi} ({oneri.YogunlukRengi}) • Mesafe: ~{oneri.MesafeKm} km</Text>
              <TouchableOpacity style={styles.recommendBtn} onPress={() => setSeciliDoktor(oneri)}>
                <Text style={styles.recommendBtnText}>Hemen Bu Hekimi Seç</Text>
              </TouchableOpacity>
            </View>
          )}

          {renderField(
            '* İl',
            seciliSehir?.SehirAdi,
            () => openPicker('İl Seçiniz (81 İl)', sehirler.map((s) => ({ key: String(s.SehirId), label: `${s.SehirId} - ${s.SehirAdi}`, raw: s })), (item) => handleSelectSehir(item.raw)),
            !!seciliSehir,
            getSehirHastanePct(),
            () => { setDetailType('il'); setScreen('detail'); }
          )}

          {renderField(
            'İlçe',
            seciliIlce?.IlceAdi,
            () => {
              if (!seciliSehir) return Alert.alert('Önce İl Seç', 'Lütfen önce bir il seçiniz.');
              openPicker(`${seciliSehir.SehirAdi} — İlçe Seçiniz`, ilceler.map((i) => ({ key: String(i.IlceId), label: i.IlceAdi, raw: i })), (item) => handleSelectIlce(item.raw));
            },
            !!seciliIlce,
            getIlcePct(),
            () => { setDetailType('ilce'); setScreen('detail'); }
          )}

          {renderField(
            '* Klinik / Poliklinik',
            seciliKlinik?.KlinikAdi,
            () => {
              if (!seciliSehir) return Alert.alert('Önce İl Seç', 'Lütfen önce bir il seçiniz.');
              openPicker('Klinik Seçiniz', klinikler.map((k) => ({ key: String(k.KlinikId), label: k.KlinikAdi, raw: k })), (item) => { setSeciliKlinik(item.raw); setSeciliDoktor(null); });
            },
            !!seciliKlinik && !!seciliSehir,
            getKlinikPct(),
            () => { setDetailType('klinik'); setScreen('detail'); }
          )}

          {renderField(
            'Hastane',
            seciliHastane?.HastaneAdi,
            () => {
              if (!seciliIlce) return Alert.alert('Önce İlçe Seç', 'Lütfen önce ilçe seçiniz.');
              openPicker(`${seciliIlce.IlceAdi} — Hastane Seçiniz`, hastaneler.map((h) => ({ key: String(h.HastaneId), label: h.HastaneAdi, raw: h })), (item) => { setSeciliHastane(item.raw); setSeciliDoktor(null); });
            },
            !!seciliHastane,
            getHastanePct(),
            () => { setDetailType('hastane'); setScreen('detail'); }
          )}

          {renderField(
            'Hekim / Muayene Yeri',
            seciliDoktor ? `${seciliDoktor.MuayeneYeri} — ${seciliDoktor.DoktorAdi}` : null,
            () => {
              if (!seciliHastane || !seciliKlinik) return Alert.alert('Önce Hastane ve Klinik Seç', 'Lütfen önce Hastane ve Klinik seçiniz.');
              if (exactDoctors.length === 0) return Alert.alert('Hekim Bulunamadı', `${seciliHastane.HastaneAdi} hastanesinde ${seciliKlinik.KlinikAdi} için kayıtlı hekim yok.`);
              openPicker(`${seciliHastane.HastaneAdi} — ${seciliKlinik.KlinikAdi}`, exactDoctors.map((d) => ({ key: String(d.DoktorId), label: `${d.MuayeneYeri} — ${d.DoktorAdi} (%${d.DolulukYuzdesi})`, raw: d })), (item) => setSeciliDoktor(item.raw));
            },
            !!seciliDoktor,
            getDoktorPct(),
            () => { setDetailType('hekim'); setScreen('detail'); }
          )}

          {seciliDoktor && (
            <View style={styles.etaBox}>
              <Text style={styles.etaText}>
                ⏰ Resmi: <Text style={{ fontWeight: '800' }}>{saat}</Text> → Tahmini Çağrılma:{' '}
                <Text style={{ fontWeight: '800', color: '#0284C7' }}>{calcEstimatedTime(saat, seciliDoktor.ResmiSaattenFarkDk || 0)}</Text>
              </Text>
            </View>
          )}

          <Text style={styles.fieldLabel}>Randevu Saati ({tarih})</Text>
          <View style={styles.timeRow}>
            {['09:00', '11:00', '14:30', '15:30'].map((t) => (
              <TouchableOpacity key={t} style={[styles.timeChip, saat === t && styles.timeChipActive]} onPress={() => setSaat(t)}>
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
        <ScrollView contentContainerStyle={styles.formContent}>
          {randevularim.map((r) => (
            <View key={r.RandevuId} style={styles.apptCard}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartName}>{r.DoktorAdi} ({r.MuayeneYeri})</Text>
                <View style={[styles.statusBadge, { backgroundColor: r.Durum === 'Aktif' ? '#DCFCE7' : r.Durum === 'Iptal' ? '#FEE2E2' : '#E0F2FE' }]}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: r.Durum === 'Aktif' ? '#166534' : r.Durum === 'Iptal' ? '#991B1B' : '#075985' }}>{r.Durum}</Text>
                </View>
              </View>
              <Text style={styles.chartSub}>{r.HastaneAdi} • {r.KlinikAdi}</Text>
              <Text style={styles.apptDate}>📅 {r.RandevuTarihi} • Resmi: {r.ResmiSaat} • Tahmini: {calcEstimatedTime(r.ResmiSaat, r.OrtSapmaDk)}</Text>
              {r.Durum === 'Aktif' && (
                <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancelAppointment(r.RandevuId)}>
                  <Text style={styles.cancelBtnText}>Randevuyu İptal Et</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
      ) : (
        /* YENİ GELİŞMİŞ YÖNETİCİ PANELİ: GÜNLÜK OPERASYON + DOKTOR DURUMLARI + VERİ EKLEME */
        <ScrollView contentContainerStyle={styles.formContent}>
          {adminData && (
            <>
              <Text style={styles.sectionTitle}>📊 Bugünkü Muayene & Hasta Özeti</Text>
              <View style={styles.compactKpiRow}>
                <View style={[styles.miniKpi, { borderTopColor: '#22C55E' }]}>
                  <Text style={styles.miniKpiNum}>{adminData.bugun.GelenHasta}</Text>
                  <Text style={styles.miniKpiLabel}>Gelen Hasta</Text>
                </View>
                <View style={[styles.miniKpi, { borderTopColor: '#0284C7' }]}>
                  <Text style={styles.miniKpiNum}>{adminData.bugun.BekleyenHasta}</Text>
                  <Text style={styles.miniKpiLabel}>Bekleyen</Text>
                </View>
                <View style={[styles.miniKpi, { borderTopColor: '#EF4444' }]}>
                  <Text style={styles.miniKpiNum}>{adminData.bugun.GelmeyenIptal}</Text>
                  <Text style={styles.miniKpiLabel}>Gelmeyen/İptal</Text>
                </View>
                <View style={[styles.miniKpi, { borderTopColor: '#F97316' }]}>
                  <Text style={styles.miniKpiNum}>{adminData.bugun.ToplamMuayeneSaat}s</Text>
                  <Text style={styles.miniKpiLabel}>Ort. {adminData.bugun.OrtMuayeneDk} dk</Text>
                </View>
              </View>

              <Text style={styles.sectionTitle}>⚠️ Akıllı Yük Dengeleme Uyarıları</Text>
              {adminData.yuk_dengeleme_uyarilari.length === 0 ? (
                <View style={styles.chartCard}><Text style={styles.chartSub}>Şu an kritik yoğunluk dengesizliği yok.</Text></View>
              ) : (
                adminData.yuk_dengeleme_uyarilari.map((u, idx) => (
                  <View key={idx} style={styles.alertCard}>
                    <Text style={styles.alertTitle}>{u.baslik}</Text>
                    <Text style={styles.alertBody}>{u.mesaj}</Text>
                  </View>
                ))
              )}

              <Text style={styles.sectionTitle}>👨‍⚕️ Canlı Hekim Durumları (Dokun: Aktif/İzinli)</Text>
              {adminData.doktor_durumlari.map((d) => {
                const dStyle = getDensityStyle(d.DolulukYuzdesi);
                return (
                  <View key={d.DoktorId} style={styles.chartCard}>
                    <View style={styles.chartHeader}>
                      <Text style={styles.chartName}>{d.DoktorAdi} ({d.MuayeneYeri})</Text>
                      <TouchableOpacity
                        style={[styles.statusBadge, { backgroundColor: d.AktifMi ? '#DCFCE7' : '#FEE2E2', marginRight: 6 }]}
                        onPress={() => handleToggleDoctorStatus(d.DoktorId)}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: d.AktifMi ? '#166534' : '#991B1B' }}>
                          {d.AktifMi ? 'Aktif' : 'İzinli'}
                        </Text>
                      </TouchableOpacity>
                      <View style={[styles.pctBadge, { backgroundColor: dStyle.bg }]}>
                        <Text style={[styles.pctBadgeText, { color: dStyle.text }]}>%{d.DolulukYuzdesi}</Text>
                      </View>
                    </View>
                    <Text style={styles.chartSub}>
                      {d.HastaneAdi} • {d.KlınikAdi} • Ort. {d.OrtTedaviSuresiDk ?? '-'} dk • Sapma:{' '}
                      {d.ResmiSaattenFarkDk != null ? `${d.ResmiSaattenFarkDk >= 0 ? '+' : ''}${d.ResmiSaattenFarkDk} dk` : '0 dk'}
                    </Text>
                  </View>
                );
              })}

              <Text style={styles.sectionTitle}>➕ Hızlı Veri Ekleme Merkezi</Text>
              <View style={styles.chartCard}>
                <View style={styles.roleTabs}>
                  <TouchableOpacity style={[styles.roleTab, adminAddTab === 'doktor' && styles.roleTabActive]} onPress={() => setAdminAddTab('doktor')}>
                    <Text style={[styles.roleTabText, adminAddTab === 'doktor' && styles.roleTabTextActive]}>+ Hekim Ekle</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.roleTab, adminAddTab === 'hastane' && styles.roleTabActive]} onPress={() => setAdminAddTab('hastane')}>
                    <Text style={[styles.roleTabText, adminAddTab === 'hastane' && styles.roleTabTextActive]}>+ Hastane Ekle</Text>
                  </TouchableOpacity>
                </View>

                {adminAddTab === 'doktor' ? (
                  <>
                    <Text style={styles.fieldLabel}>Hekim Adı</Text>
                    <TextInput style={styles.input} placeholder="Örn: Selin" value={yeniDrAd} onChangeText={setYeniDrAd} />
                    <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Hekim Soyadı</Text>
                    <TextInput style={styles.input} placeholder="Örn: Aydın" value={yeniDrSoyad} onChangeText={setYeniDrSoyad} />
                    <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Muayene Yeri</Text>
                    <TextInput style={styles.input} placeholder="Pol-4" value={yeniDrPol} onChangeText={setYeniDrPol} />
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleAddDoctor}>
                      <Text style={styles.primaryBtnText}>+ Hekimi Kaydet (Fethi Sekin Dahiliye)</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={styles.fieldLabel}>Hastane Adı</Text>
                    <TextInput style={styles.input} placeholder="Örn: Elazığ Yeni Araştırma Hastanesi" value={yeniHastaneAdi} onChangeText={setYeniHastaneAdi} />
                    <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Adres</Text>
                    <TextInput style={styles.input} value={yeniHastaneAdres} onChangeText={setYeniHastaneAdres} />
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleAddHospital}>
                      <Text style={styles.primaryBtnText}>+ Hastaneyi Kaydet</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </>
          )}
        </ScrollView>
      )}

      <View style={styles.tabBar}>
        <TouchableOpacity style={styles.tabBtn} onPress={() => setActiveTab('search')}>
          <Text style={[styles.tabText, activeTab === 'search' && styles.tabTextActive]}>🔍 Randevu Ara</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabBtn} onPress={() => setActiveTab('appointments')}>
          <Text style={[styles.tabText, activeTab === 'appointments' && styles.tabTextActive]}>📅 Randevularım</Text>
        </TouchableOpacity>
        {user.rol === 'Yönetici' && (
          <TouchableOpacity style={styles.tabBtn} onPress={() => setActiveTab('admin')}>
            <Text style={[styles.tabText, activeTab === 'admin' && styles.tabTextActive]}>🛡️ Yönetici</Text>
          </TouchableOpacity>
        )}
      </View>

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
              style={{ minHeight: 160 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => { picker.onSelect(item); setPicker({ ...picker, open: false }); }}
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
  loginHeader: { padding: 24, paddingTop: 40 },
  appBadge: { color: '#BAE6FD', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  loginTitle: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 6 },
  loginSub: { color: '#E0F2FE', fontSize: 13, marginTop: 4 },
  loginCard: { flex: 1, backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22 },
  roleTabs: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 12, padding: 4, marginBottom: 14 },
  roleTab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  roleTabActive: { backgroundColor: '#FFFFFF' },
  roleTabText: { color: '#64748B', fontWeight: '600' },
  roleTabTextActive: { color: '#0284C7', fontWeight: '700' },
  quickFillBtn: { flex: 1, backgroundColor: '#E0F2FE', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  quickFillText: { color: '#0369A1', fontSize: 12, fontWeight: '700' },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 12, fontSize: 15, backgroundColor: '#F8FAFC' },
  primaryBtn: { backgroundColor: '#0284C7', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  topBarTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', flex: 1, textAlign: 'center' },
  backText: { color: '#0284C7', fontSize: 15, fontWeight: '600' },
  logoutText: { color: '#64748B', fontSize: 13, fontWeight: '600' },
  formContent: { padding: 16, paddingBottom: 28 },
  favChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8 },
  favChipText: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
  recommendCard: { backgroundColor: '#FEFCE8', borderWidth: 1, borderColor: '#FACC15', borderRadius: 14, padding: 14, marginBottom: 14 },
  recommendTitle: { fontSize: 13, fontWeight: '800', color: '#854D0E' },
  recommendBody: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  recommendSub: { fontSize: 12, color: '#475569', marginTop: 2 },
  recommendBtn: { marginTop: 10, backgroundColor: '#0284C7', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  recommendBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  etaBox: { backgroundColor: '#F0F9FF', borderWidth: 1, borderColor: '#BAE6FD', borderRadius: 10, padding: 10, marginBottom: 14 },
  etaText: { fontSize: 13, color: '#0F172A' },
  fieldGroup: { marginBottom: 12 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectBox: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13 },
  selectText: { fontSize: 14, color: '#0F172A', flex: 1 },
  placeholderText: { color: '#94A3B8' },
  chevron: { color: '#64748B', marginLeft: 8 },
  densityBtn: { paddingHorizontal: 14, paddingVertical: 13, borderRadius: 10 },
  densityBtnText: { fontSize: 13, fontWeight: '700' },
  timeRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  timeChip: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' },
  timeChipActive: { backgroundColor: '#0284C7', borderColor: '#0284C7' },
  timeChipText: { color: '#334155', fontWeight: '600' },
  timeChipTextActive: { color: '#FFFFFF' },
  actionRow: { flexDirection: 'row', gap: 10 },
  searchBtn: { flex: 2, backgroundColor: '#0284C7', paddingVertical: 15, borderRadius: 10, alignItems: 'center' },
  searchBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  clearBtn: { flex: 1, backgroundColor: '#EF4444', paddingVertical: 15, borderRadius: 10, alignItems: 'center' },
  clearBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  legendRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  chartCard: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  chartName: { fontSize: 13, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 6 },
  pctBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  pctBadgeText: { fontSize: 11, fontWeight: '800' },
  barTrack: { height: 10, backgroundColor: '#F1F5F9', borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 6 },
  chartSub: { fontSize: 12, color: '#64748B', marginTop: 4 },
  apptCard: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  apptDate: { fontSize: 12, fontWeight: '600', color: '#334155', marginTop: 8 },
  cancelBtn: { marginTop: 10, backgroundColor: '#FEE2E2', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  cancelBtnText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  // Kompakt 4'lü Yönetici Operasyon Kartları
  compactKpiRow: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  miniKpi: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 4, borderWidth: 1, borderColor: '#E2E8F0', borderTopWidth: 3, alignItems: 'center' },
  miniKpiNum: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  miniKpiLabel: { fontSize: 10, color: '#64748B', marginTop: 2, fontWeight: '600', textAlign: 'center' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: 8, marginTop: 6 },
  alertCard: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FCA5A5', borderRadius: 14, padding: 12, marginBottom: 10 },
  alertTitle: { fontSize: 13, fontWeight: '800', color: '#991B1B' },
  alertBody: { fontSize: 12, color: '#7F1D1D', marginTop: 4 },
  tabBar: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingVertical: 10 },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  tabText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  tabTextActive: { color: '#0284C7', fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '75%', padding: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  modalClose: { color: '#EF4444', fontWeight: '700' },
  searchInput: { backgroundColor: '#F1F5F9', borderRadius: 10, padding: 10, marginBottom: 10, fontSize: 14 },
  modalItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  modalItemText: { fontSize: 15, color: '#1E293B' },
});