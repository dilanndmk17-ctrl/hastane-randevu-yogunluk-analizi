import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  API_URL,
  authHeaders,
  calcEstimatedTime,
  clearSession,
  getNextDays,
  loadSession,
  saveSession,
} from './src/config';
import { styles } from './src/styles';
import AdminScreen from './src/screens/AdminScreen';
import AppointmentsScreen from './src/screens/AppointmentsScreen';
import DetailScreen from './src/screens/DetailScreen';
import LoginScreen from './src/screens/LoginScreen';
import SearchScreen from './src/screens/SearchScreen';

const DEFAULT_DATE = getNextDays(7)[0].iso;

export default function App() {
  const [booting, setBooting] = useState(true);
  const [screen, setScreen] = useState('login');
  const [activeTab, setActiveTab] = useState('search');
  const [user, setUser] = useState(null);

  const [tarih, setTarih] = useState(DEFAULT_DATE);
  const [saat, setSaat] = useState('14:30');
  const [doluSaatler, setDoluSaatler] = useState([]);

  const [sehirler, setSehirler] = useState([]);
  const [ilceler, setIlceler] = useState([]);
  const [klinikler, setKlinikler] = useState([]);
  const [hastaneler, setHastaneler] = useState([]);
  const [doktorlar, setDoktorlar] = useState([]);
  const [ilceYogunluk, setIlceYogunluk] = useState([]);
  const [saatlikYogunluk, setSaatlikYogunluk] = useState([]);
  const [oneri, setOneri] = useState(null);
  const [favoriIds, setFavoriIds] = useState([]);
  const [randevularim, setRandevularim] = useState([]);
  const [adminData, setAdminData] = useState(null);

  const [seciliSehir, setSeciliSehir] = useState(null);
  const [seciliIlce, setSeciliIlce] = useState(null);
  const [seciliKlinik, setSeciliKlinik] = useState(null);
  const [seciliHastane, setSeciliHastane] = useState(null);
  const [seciliDoktor, setSeciliDoktor] = useState(null);

  const [picker, setPicker] = useState({ open: false, title: '', items: [], onSelect: null });
  const [pickerSearch, setPickerSearch] = useState('');
  const [detailType, setDetailType] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Uygulama açılışında SecureStore'dan oturumu geri yükle
  useEffect(() => {
    (async () => {
      const saved = await loadSession();
      if (saved && saved.token) {
        setUser(saved);
        setActiveTab(saved.rol === 'Yönetici' ? 'admin' : 'search');
        setScreen('main');
      }
      setBooting(false);
    })();
  }, []);

  const handleLogout = async (expired = false) => {
    await clearSession();
    setUser(null);
    setAdminData(null);
    setFavoriIds([]);
    setRandevularim([]);
    setScreen('login');
    if (expired) {
      Alert.alert('Oturum Süresi Doldu', 'Güvenlik nedeniyle lütfen tekrar giriş yapın.');
    }
  };

  const loadAllData = async (activeUser = user, activeDate = tarih) => {
    if (!activeUser) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const headers = authHeaders(activeUser.token);
      const [sResp, kResp, dResp, rResp, fResp] = await Promise.all([
        fetch(`${API_URL}/sehirler`),
        fetch(`${API_URL}/klinikler`),
        fetch(`${API_URL}/yogunluk/doktorlar?tarih=${activeDate}`),
        fetch(`${API_URL}/randevular/benim`, { headers }),
        fetch(`${API_URL}/favoriler`, { headers }),
      ]);

      if (rResp.status === 401 || fResp.status === 401) {
        return handleLogout(true);
      }

      const [sRes, kRes, dRes, rRes, fRes] = await Promise.all([
        sResp.json(),
        kResp.json(),
        dResp.json(),
        rResp.json(),
        fResp.json(),
      ]);

      setSehirler(Array.isArray(sRes) ? sRes : []);
      setKlinikler(Array.isArray(kRes) ? kRes : []);
      setDoktorlar(Array.isArray(dRes) ? dRes : []);
      setRandevularim(Array.isArray(rRes) ? rRes : []);
      setFavoriIds(Array.isArray(fRes) ? fRes.map((x) => x.DoktorId) : []);

      if (activeUser.rol === 'Yönetici') {
        const aResp = await fetch(`${API_URL}/admin/ozet?tarih=${activeDate}`, { headers });
        if (aResp.status === 401) return handleLogout(true);
        if (aResp.ok) setAdminData(await aResp.json());
      }
    } catch {
      setErrorMsg(`Backend sunucusuna ulaşılamadı (${API_URL}).`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (screen === 'main' && user) {
      loadAllData(user, tarih);
    }
  }, [screen, tarih]);

  // Seçilen doktorun o tarihteki dolu saatlerini çek (#16)
  useEffect(() => {
    if (!seciliDoktor) {
      setDoluSaatler([]);
      return;
    }
    fetch(`${API_URL}/doktorlar/${seciliDoktor.DoktorId}/dolu-saatler?tarih=${tarih}`)
      .then((r) => r.json())
      .then((d) => setDoluSaatler(Array.isArray(d) ? d : []))
      .catch(() => setDoluSaatler([]));
  }, [seciliDoktor, tarih]);

  useEffect(() => {
    if (seciliSehir) {
      fetch(`${API_URL}/yogunluk/ilceler/${seciliSehir.SehirId}?tarih=${tarih}`)
        .then((r) => r.json())
        .then((d) => setIlceYogunluk(Array.isArray(d) ? d : []))
        .catch(() => setIlceYogunluk([]));
    }
  }, [seciliSehir, tarih]);

  useEffect(() => {
    if (seciliSehir && seciliKlinik) {
      fetch(`${API_URL}/oneri/${seciliSehir.SehirId}/${seciliKlinik.KlinikId}?tarih=${tarih}`)
        .then((r) => r.json())
        .then((d) => setOneri(d.oneri || null))
        .catch(() => setOneri(null));
      fetch(`${API_URL}/yogunluk/saatlik/${seciliKlinik.KlinikId}?tarih=${tarih}`)
        .then((r) => r.json())
        .then((d) => setSaatlikYogunluk(Array.isArray(d) ? d : []))
        .catch(() => setSaatlikYogunluk([]));
    } else {
      setOneri(null);
    }
  }, [seciliSehir, seciliKlinik, tarih]);

  const handleSelectSehir = async (sehir) => {
    setSeciliSehir(sehir);
    setSeciliIlce(null);
    setSeciliHastane(null);
    setSeciliDoktor(null);
    setHastaneler([]);
    try {
      const ilceList = await fetch(`${API_URL}/ilceler/${sehir.SehirId}`).then((r) => r.json());
      setIlceler(Array.isArray(ilceList) ? ilceList : []);
    } catch {
      setIlceler([]);
    }
  };

  const handleSelectIlce = async (ilce) => {
    setSeciliIlce(ilce);
    setSeciliHastane(null);
    setSeciliDoktor(null);
    try {
      const hList = await fetch(`${API_URL}/hastaneler/${ilce.IlceId}`).then((r) => r.json());
      setHastaneler(Array.isArray(hList) ? hList : []);
    } catch {
      setHastaneler([]);
    }
  };

  const handleReset = () => {
    setSeciliSehir(null);
    setSeciliIlce(null);
    setSeciliKlinik(null);
    setSeciliHastane(null);
    setSeciliDoktor(null);
    setIlceler([]);
    setHastaneler([]);
    setDoluSaatler([]);
    setOneri(null);
  };

  const handleBookAppointment = async () => {
    if (!seciliDoktor) return Alert.alert('Eksik Seçim', 'Randevu almak için bir Hekim seçin.');
    if (doluSaatler.includes(saat)) return Alert.alert('Saat Dolu', 'Lütfen boş bir saat dilimi seçin.');
    try {
      const res = await fetch(`${API_URL}/randevular`, {
        method: 'POST',
        headers: authHeaders(user?.token),
        body: JSON.stringify({
          doktor_id: seciliDoktor.DoktorId,
          randevu_tarihi: tarih,
          resmi_saat: saat,
        }),
      });
      if (res.status === 401) return handleLogout(true);
      const data = await res.json();
      if (!res.ok) return Alert.alert('Randevu Alınamadı ⚠️', data.detail || 'Hata oluştu.');
      const tahmini = calcEstimatedTime(saat, seciliDoktor.ResmiSaattenFarkDk || 0);
      Alert.alert(
        'Randevu Oluşturuldu ✅',
        `${seciliDoktor.DoktorAdi} (${seciliDoktor.MuayeneYeri})\nTarih: ${tarih}\nResmi Saat: ${saat}\nTahmini Çağrılma: ${tahmini}`
      );
      loadAllData(user, tarih);
      setActiveTab('appointments');
    } catch {
      Alert.alert('Bağlantı Hatası', 'Sunucuya bağlanılamadı.');
    }
  };

  const handleCancelAppointment = async (randevuId) => {
    try {
      const res = await fetch(`${API_URL}/randevular/${randevuId}/iptal`, {
        method: 'PATCH',
        headers: authHeaders(user?.token),
      });
      if (res.status === 401) return handleLogout(true);
      const data = await res.json();
      if (!res.ok) return Alert.alert('İptal Edilemedi', data.detail || 'İşlem başarısız.');
      Alert.alert('İptal Edildi ✅', data.mesaj);
      loadAllData(user, tarih);
    } catch {
      Alert.alert('Bağlantı Hatası', 'İptal işlemi başarısız.');
    }
  };

  const toggleFavori = async (doktorId) => {
    const isFav = favoriIds.includes(doktorId);
    try {
      const res = await fetch(`${API_URL}/favoriler/${doktorId}`, {
        method: isFav ? 'DELETE' : 'POST',
        headers: authHeaders(user?.token),
      });
      if (res.status === 401) return handleLogout(true);
      if (res.ok) {
        setFavoriIds((prev) => (isFav ? prev.filter((id) => id !== doktorId) : [...prev, doktorId]));
      }
    } catch {
      Alert.alert('Bağlantı Hatası', 'Favori güncellenemedi.');
    }
  };

  const openPicker = (title, items, onSelect) => {
    setPickerSearch('');
    setPicker({ open: true, title, items, onSelect });
  };

  if (booting) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#0284C7" />
      </SafeAreaView>
    );
  }

  if (screen === 'login' || !user) {
    return (
      <LoginScreen
        onLoginSuccess={async (loggedUser) => {
          await saveSession(loggedUser);
          setUser(loggedUser);
          setActiveTab(loggedUser.rol === 'Yönetici' ? 'admin' : 'search');
          setScreen('main');
        }}
      />
    );
  }

  if (screen === 'detail') {
    return (
      <DetailScreen
        loading={loading}
        errorMsg={errorMsg}
        detailType={detailType}
        tarih={tarih}
        saat={saat}
        seciliSehir={seciliSehir}
        seciliKlinik={seciliKlinik}
        seciliHastane={seciliHastane}
        doktorlar={doktorlar}
        ilceYogunluk={ilceYogunluk}
        saatlikYogunluk={saatlikYogunluk}
        favoriIds={favoriIds}
        onToggleFavori={toggleFavori}
        onBack={() => setScreen('main')}
      />
    );
  }

  const filteredPickerItems = picker.items.filter((i) =>
    i.label.toLowerCase().includes(pickerSearch.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>
          {activeTab === 'search' ? 'Randevu Ara' : activeTab === 'appointments' ? 'Randevularım' : 'Yönetici Paneli'}
        </Text>
        <TouchableOpacity onPress={() => handleLogout(false)}>
          <Text style={styles.logoutText}>{user.rol} • Çıkış</Text>
        </TouchableOpacity>
      </View>

      {errorMsg ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 10 }}>
          <View style={styles.alertCard}>
            <Text style={styles.alertTitle}>Bağlantı Sorunu</Text>
            <Text style={styles.alertBody}>{errorMsg}</Text>
          </View>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0284C7" />
          <Text style={{ marginTop: 10, color: '#64748B' }}>Veriler yükleniyor...</Text>
        </View>
      ) : activeTab === 'search' ? (
        <SearchScreen
          tarih={tarih}
          setTarih={setTarih}
          saat={saat}
          setSaat={setSaat}
          doluSaatler={doluSaatler}
          sehirler={sehirler}
          ilceler={ilceler}
          klinikler={klinikler}
          hastaneler={hastaneler}
          doktorlar={doktorlar}
          ilceYogunluk={ilceYogunluk}
          oneri={oneri}
          favoriIds={favoriIds}
          seciliSehir={seciliSehir}
          seciliIlce={seciliIlce}
          seciliKlinik={seciliKlinik}
          seciliHastane={seciliHastane}
          seciliDoktor={seciliDoktor}
          onSelectSehir={handleSelectSehir}
          onSelectIlce={handleSelectIlce}
          setSeciliKlinik={setSeciliKlinik}
          setSeciliHastane={setSeciliHastane}
          setSeciliDoktor={setSeciliDoktor}
          onOpenPicker={openPicker}
          onOpenDetail={(type) => {
            setDetailType(type);
            setScreen('detail');
          }}
          onBook={handleBookAppointment}
          onReset={handleReset}
        />
      ) : activeTab === 'appointments' ? (
        <AppointmentsScreen randevularim={randevularim} onCancel={handleCancelAppointment} />
      ) : (
        <AdminScreen
          token={user.token}
          tarih={tarih}
          setTarih={setTarih}
          sehirler={sehirler}
          adminData={adminData}
          onOpenPicker={openPicker}
          onRefresh={() => loadAllData(user, tarih)}
          onUnauthorized={() => handleLogout(true)}
        />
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
            <TextInput
              style={styles.searchInput}
              placeholder="Ara..."
              value={pickerSearch}
              onChangeText={setPickerSearch}
            />
            <FlatList
              data={filteredPickerItems}
              keyExtractor={(item) => item.key}
              style={{ minHeight: 160 }}
              ListEmptyComponent={
                <Text style={{ textAlign: 'center', color: '#64748B', paddingVertical: 20 }}>
                  Eşleşen kayıt bulunamadı.
                </Text>
              }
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
