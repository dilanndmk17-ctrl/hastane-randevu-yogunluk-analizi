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
import { API_URL, authHeaders, calcEstimatedTime, getNextDays } from './src/config';
import { styles } from './src/styles';
import AdminScreen from './src/screens/AdminScreen';
import AppointmentsScreen from './src/screens/AppointmentsScreen';
import DetailScreen from './src/screens/DetailScreen';
import LoginScreen from './src/screens/LoginScreen';
import SearchScreen from './src/screens/SearchScreen';

const DEFAULT_DATE = getNextDays(7)[0].iso;

export default function App() {
  const [screen, setScreen] = useState('login'); // 'login' | 'main' | 'detail'
  const [activeTab, setActiveTab] = useState('search'); // 'search' | 'appointments' | 'admin'
  const [user, setUser] = useState(null);

  const [tarih, setTarih] = useState(DEFAULT_DATE);
  const [saat, setSaat] = useState('14:30');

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

  const [picker, setPicker] = useState({ open: false, title: '', items: [], onSelect: null });
  const [pickerSearch, setPickerSearch] = useState('');
  const [detailType, setDetailType] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadAllData = async (activeUser = user, activeDate = tarih) => {
    if (!activeUser) return;
    setLoading(true);
    try {
      const headers = authHeaders(activeUser.token);
      const requests = [
        fetch(`${API_URL}/sehirler`).then((r) => r.json()),
        fetch(`${API_URL}/klinikler`).then((r) => r.json()),
        fetch(`${API_URL}/yogunluk/doktorlar?tarih=${activeDate}`).then((r) => r.json()),
        fetch(`${API_URL}/randevular/benim`, { headers }).then((r) => r.json()),
      ];
      if (activeUser.rol === 'Yönetici') {
        requests.push(fetch(`${API_URL}/admin/ozet?tarih=${activeDate}`, { headers }).then((r) => r.json()));
      }
      const [sRes, kRes, dRes, rRes, aRes] = await Promise.all(requests);
      setSehirler(Array.isArray(sRes) ? sRes : []);
      setKlinikler(Array.isArray(kRes) ? kRes : []);
      setDoktorlar(Array.isArray(dRes) ? dRes : []);
      setRandevularim(Array.isArray(rRes) ? rRes : []);
      if (aRes) setAdminData(aRes);
    } catch {
      Alert.alert('Bağlantı Hatası', `Backend'e ulaşılamadı (${API_URL}).`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (screen === 'main' && user) {
      loadAllData(user, tarih);
    }
  }, [screen, tarih]);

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
    } catch {}
  };

  const handleSelectIlce = async (ilce) => {
    setSeciliIlce(ilce);
    setSeciliHastane(null);
    setSeciliDoktor(null);
    try {
      const hList = await fetch(`${API_URL}/hastaneler/${ilce.IlceId}`).then((r) => r.json());
      setHastaneler(Array.isArray(hList) ? hList : []);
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

  const handleBookAppointment = async () => {
    if (!seciliDoktor) return Alert.alert('Eksik Seçim', 'Randevu almak için bir Hekim seçin.');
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
      Alert.alert('Hata', 'Sunucuya bağlanılamadı.');
    }
  };

  const handleCancelAppointment = async (randevuId) => {
    try {
      const res = await fetch(`${API_URL}/randevular/${randevuId}/iptal`, {
        method: 'PATCH',
        headers: authHeaders(user?.token),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert('Hata', data.detail || 'İptal edilemedi.');
      Alert.alert('İptal Edildi ✅', data.mesaj);
      loadAllData(user, tarih);
    } catch {
      Alert.alert('Hata', 'İptal işlemi başarısız.');
    }
  };

  const toggleFavori = (doktorId) => {
    setFavoriIds((prev) => (prev.includes(doktorId) ? prev.filter((id) => id !== doktorId) : [...prev, doktorId]));
  };

  const openPicker = (title, items, onSelect) => {
    setPickerSearch('');
    setPicker({ open: true, title, items, onSelect });
  };

  if (screen === 'login' || !user) {
    return (
      <LoginScreen
        onLoginSuccess={(loggedUser) => {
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
        <TouchableOpacity
          onPress={() => {
            setUser(null);
            setAdminData(null);
            setScreen('login');
          }}
        >
          <Text style={styles.logoutText}>{user.rol} • Çıkış</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0284C7" />
        </View>
      ) : activeTab === 'search' ? (
        <SearchScreen
          tarih={tarih}
          setTarih={setTarih}
          saat={saat}
          setSaat={setSaat}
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
          adminData={adminData}
          onRefresh={() => loadAllData(user, tarih)}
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
