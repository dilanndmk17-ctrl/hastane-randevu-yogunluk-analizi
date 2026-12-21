import React, { useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { API_URL, authHeaders, getDensityStyle, getNextDays } from '../config';
import { styles } from '../styles';

const NEXT_7_DAYS = getNextDays(7);

export default function AdminScreen({ token, tarih, setTarih, adminData, onRefresh }) {
  const [adminAddTab, setAdminAddTab] = useState('doktor');
  const [yeniHastaneAdi, setYeniHastaneAdi] = useState('');
  const [yeniHastaneAdres, setYeniHastaneAdres] = useState('Merkez / Elazığ');
  const [yeniDrAd, setYeniDrAd] = useState('');
  const [yeniDrSoyad, setYeniDrSoyad] = useState('');
  const [yeniDrPol, setYeniDrPol] = useState('Pol-4');

  const handleToggleDoctorStatus = async (doktorId) => {
    try {
      const res = await fetch(`${API_URL}/admin/doktorlar/${doktorId}/durum`, {
        method: 'PATCH',
        headers: authHeaders(token),
      });
      if (!res.ok) {
        const err = await res.json();
        return Alert.alert('Yetki Hatası', err.detail || 'Durum güncellenemedi.');
      }
      onRefresh();
    } catch {
      Alert.alert('Hata', 'Durum güncellenemedi.');
    }
  };

  const handleAddHospital = async () => {
    if (!yeniHastaneAdi.trim()) return Alert.alert('Eksik Bilgi', 'Lütfen hastane adını yazın.');
    try {
      const res = await fetch(`${API_URL}/admin/hastaneler`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          ilce_id: 1,
          hastane_adi: yeniHastaneAdi.trim(),
          adres: yeniHastaneAdres.trim() || 'Merkez',
        }),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert('Hata', data.detail || 'Hastane eklenemedi.');
      Alert.alert('Başarılı ✅', data.mesaj);
      setYeniHastaneAdi('');
      onRefresh();
    } catch {
      Alert.alert('Hata', 'Hastane eklenemedi.');
    }
  };

  const handleAddDoctor = async () => {
    if (!yeniDrAd.trim() || !yeniDrSoyad.trim()) return Alert.alert('Eksik Bilgi', 'Hekim adı ve soyadını yazın.');
    try {
      const res = await fetch(`${API_URL}/admin/doktorlar`, {
        method: 'POST',
        headers: authHeaders(token),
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
      if (!res.ok) return Alert.alert('Hata', data.detail || 'Hekim eklenemedi.');
      Alert.alert('Başarılı ✅', data.mesaj);
      setYeniDrAd('');
      setYeniDrSoyad('');
      onRefresh();
    } catch {
      Alert.alert('Hata', 'Hekim eklenemedi.');
    }
  };

  if (!adminData) return null;

  return (
    <ScrollView contentContainerStyle={styles.formContent}>
      <Text style={styles.fieldLabel}>📅 Rapor Tarihi</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {NEXT_7_DAYS.map((day) => (
          <TouchableOpacity
            key={day.iso}
            style={[styles.timeChip, tarih === day.iso && styles.timeChipActive]}
            onPress={() => setTarih(day.iso)}
          >
            <Text style={[styles.timeChipText, tarih === day.iso && styles.timeChipTextActive]}>{day.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.sectionTitle}>📊 Günlük Muayene & Hasta Özeti ({adminData.bugun.Tarih})</Text>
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
        <View style={styles.chartCard}>
          <Text style={styles.chartSub}>Seçili tarihte kritik yoğunluk dengesizliği yok.</Text>
        </View>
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
              <Text style={styles.chartName}>
                {d.DoktorAdi} ({d.MuayeneYeri})
              </Text>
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
              {d.HastaneAdi} • {d.KlınikAdi} • {d.AlinanRandevu}/{d.GunlukKapasite} • Ort. {d.OrtTedaviSuresiDk ?? '-'} dk
            </Text>
          </View>
        );
      })}

      <Text style={styles.sectionTitle}>➕ Hızlı Veri Ekleme Merkezi</Text>
      <View style={styles.chartCard}>
        <View style={styles.roleTabs}>
          <TouchableOpacity
            style={[styles.roleTab, adminAddTab === 'doktor' && styles.roleTabActive]}
            onPress={() => setAdminAddTab('doktor')}
          >
            <Text style={[styles.roleTabText, adminAddTab === 'doktor' && styles.roleTabTextActive]}>+ Hekim Ekle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.roleTab, adminAddTab === 'hastane' && styles.roleTabActive]}
            onPress={() => setAdminAddTab('hastane')}
          >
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
            <TextInput
              style={styles.input}
              placeholder="Örn: Elazığ Yeni Araştırma Hastanesi"
              value={yeniHastaneAdi}
              onChangeText={setYeniHastaneAdi}
            />
            <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Adres</Text>
            <TextInput style={styles.input} value={yeniHastaneAdres} onChangeText={setYeniHastaneAdres} />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddHospital}>
              <Text style={styles.primaryBtnText}>+ Hastaneyi Kaydet</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}
