import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { API_URL, authHeaders, getDensityStyle, getNextDays } from '../config';
import { styles } from '../styles';

const NEXT_7_DAYS = getNextDays(7);

export default function AdminScreen({
  token,
  tarih,
  setTarih,
  sehirler,
  adminData,
  onOpenPicker,
  onRefresh,
  onUnauthorized,
}) {
  const [adminAddTab, setAdminAddTab] = useState('doktor');

  // Hastane ekleme için dinamik İl / İlçe seçimi (sabit ilce_id: 1 kaldırıldı!)
  const [formSehir, setFormSehir] = useState(null);
  const [formIlceler, setFormIlceler] = useState([]);
  const [formIlce, setFormIlce] = useState(null);
  const [yeniHastaneAdi, setYeniHastaneAdi] = useState('');
  const [yeniHastaneAdres, setYeniHastaneAdres] = useState('');

  // Hekim ekleme için dinamik Hastane + Bölüm (HastaneKlinikId) seçimi
  const [hastaneKlinikleri, setHastaneKlinikleri] = useState([]);
  const [seciliHK, setSeciliHK] = useState(null);
  const [yeniDrAd, setYeniDrAd] = useState('');
  const [yeniDrSoyad, setYeniDrSoyad] = useState('');
  const [yeniDrPol, setYeniDrPol] = useState('Pol-4');

  useEffect(() => {
    const query = formIlce ? `?ilce_id=${formIlce.IlceId}` : '';
    fetch(`${API_URL}/admin/hastane-klinikleri${query}`, { headers: authHeaders(token) })
      .then((res) => {
        if (res.status === 401) {
          onUnauthorized();
          return [];
        }
        return res.json();
      })
      .then((d) => setHastaneKlinikleri(Array.isArray(d) ? d : []))
      .catch(() => setHastaneKlinikleri([]));
  }, [formIlce, token]);

  const handleSelectFormSehir = async (sehir) => {
    setFormSehir(sehir);
    setFormIlce(null);
    setSeciliHK(null);
    try {
      const res = await fetch(`${API_URL}/ilceler/${sehir.SehirId}`);
      const list = await res.json();
      setFormIlceler(Array.isArray(list) ? list : []);
    } catch {
      setFormIlceler([]);
    }
  };

  const handleToggleDoctorStatus = async (doktorId) => {
    try {
      const res = await fetch(`${API_URL}/admin/doktorlar/${doktorId}/durum`, {
        method: 'PATCH',
        headers: authHeaders(token),
      });
      if (res.status === 401) return onUnauthorized();
      if (!res.ok) {
        const err = await res.json();
        return Alert.alert('Yetki Hatası', err.detail || 'Durum güncellenemedi.');
      }
      onRefresh();
    } catch {
      Alert.alert('Bağlantı Hatası', 'Durum güncellenemedi.');
    }
  };

  const handleAddHospital = async () => {
    if (!formIlce) return Alert.alert('Eksik Seçim', 'Lütfen önce İl ve İlçe seçin.');
    if (!yeniHastaneAdi.trim()) return Alert.alert('Eksik Bilgi', 'Lütfen hastane adını yazın.');
    try {
      const res = await fetch(`${API_URL}/admin/hastaneler`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          ilce_id: formIlce.IlceId,
          hastane_adi: yeniHastaneAdi.trim(),
          adres: yeniHastaneAdres.trim() || `${formIlce.IlceAdi} / ${formSehir?.SehirAdi || ''}`,
        }),
      });
      if (res.status === 401) return onUnauthorized();
      const data = await res.json();
      if (!res.ok) return Alert.alert('Hata', data.detail || 'Hastane eklenemedi.');
      Alert.alert('Başarılı ✅', data.mesaj);
      setYeniHastaneAdi('');
      setYeniHastaneAdres('');
      onRefresh();
    } catch {
      Alert.alert('Bağlantı Hatası', 'Hastane eklenemedi.');
    }
  };

  const handleAddDoctor = async () => {
    if (!seciliHK) return Alert.alert('Eksik Seçim', 'Lütfen hekimin görev yapacağı Hastane & Bölümü seçin.');
    if (!yeniDrAd.trim() || !yeniDrSoyad.trim()) return Alert.alert('Eksik Bilgi', 'Hekim adı ve soyadını yazın.');
    try {
      const res = await fetch(`${API_URL}/admin/doktorlar`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          hastane_klinik_id: seciliHK.HastaneKlinikId,
          unvan: 'Uzm. Dr.',
          ad: yeniDrAd.trim(),
          soyad: yeniDrSoyad.trim(),
          muayene_yeri: yeniDrPol.trim() || 'Pol-4',
          gunluk_kapasite: 10,
        }),
      });
      if (res.status === 401) return onUnauthorized();
      const data = await res.json();
      if (!res.ok) return Alert.alert('Hata', data.detail || 'Hekim eklenemedi.');
      Alert.alert('Başarılı ✅', data.mesaj);
      setYeniDrAd('');
      setYeniDrSoyad('');
      onRefresh();
    } catch {
      Alert.alert('Bağlantı Hatası', 'Hekim eklenemedi.');
    }
  };

  if (!adminData) {
    return (
      <View style={styles.formContent}>
        <View style={styles.chartCard}>
          <Text style={styles.chartSub}>Yönetici verileri henüz yüklenemedi.</Text>
        </View>
      </View>
    );
  }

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
      {adminData.doktor_durumlari.length === 0 ? (
        <View style={styles.chartCard}>
          <Text style={styles.chartSub}>Gösterilecek hekim kaydı bulunamadı.</Text>
        </View>
      ) : (
        adminData.doktor_durumlari.map((d) => {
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
                {d.HastaneAdi} • {d.KlinikAdi} • {d.AlinanRandevu}/{d.GunlukKapasite} • Ort. {d.OrtTedaviSuresiDk ?? '-'} dk
              </Text>
            </View>
          );
        })
      )}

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
            <Text style={styles.fieldLabel}>Hastane & Poliklinik Seçin</Text>
            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                onOpenPicker(
                  'Hastane & Bölüm Seçiniz',
                  hastaneKlinikleri.map((hk) => ({
                    key: String(hk.HastaneKlinikId),
                    label: `${hk.HastaneAdi} — ${hk.KlinikAdi}`,
                    raw: hk,
                  })),
                  (item) => setSeciliHK(item.raw)
                )
              }
            >
              <Text style={[styles.selectText, !seciliHK && styles.placeholderText]} numberOfLines={1}>
                {seciliHK ? `${seciliHK.HastaneAdi} — ${seciliHK.KlinikAdi}` : '-Hastane & Bölüm Seçin-'}
              </Text>
              <Text style={styles.chevron}>▾</Text>
            </TouchableOpacity>

            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Hekim Adı</Text>
            <TextInput style={styles.input} placeholder="Örn: Selin" value={yeniDrAd} onChangeText={setYeniDrAd} />
            <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Hekim Soyadı</Text>
            <TextInput style={styles.input} placeholder="Örn: Aydın" value={yeniDrSoyad} onChangeText={setYeniDrSoyad} />
            <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Muayene Yeri</Text>
            <TextInput style={styles.input} placeholder="Pol-4" value={yeniDrPol} onChangeText={setYeniDrPol} />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddDoctor}>
              <Text style={styles.primaryBtnText}>+ Hekimi Kaydet</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.fieldLabel}>İl Seçin</Text>
            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                onOpenPicker(
                  'İl Seçiniz',
                  sehirler.map((s) => ({ key: String(s.SehirId), label: `${s.SehirId} - ${s.SehirAdi}`, raw: s })),
                  (item) => handleSelectFormSehir(item.raw)
                )
              }
            >
              <Text style={[styles.selectText, !formSehir && styles.placeholderText]}>
                {formSehir ? formSehir.SehirAdi : '-İl Seçin-'}
              </Text>
              <Text style={styles.chevron}>▾</Text>
            </TouchableOpacity>

            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>İlçe Seçin</Text>
            <TouchableOpacity
              style={styles.selectBox}
              onPress={() => {
                if (!formSehir) return Alert.alert('Önce İl Seçin', 'Lütfen önce bir il seçin.');
                onOpenPicker(
                  `${formSehir.SehirAdi} — İlçe Seçiniz`,
                  formIlceler.map((i) => ({ key: String(i.IlceId), label: i.IlceAdi, raw: i })),
                  (item) => setFormIlce(item.raw)
                );
              }}
            >
              <Text style={[styles.selectText, !formIlce && styles.placeholderText]}>
                {formIlce ? formIlce.IlceAdi : '-İlçe Seçin-'}
              </Text>
              <Text style={styles.chevron}>▾</Text>
            </TouchableOpacity>

            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Hastane Adı</Text>
            <TextInput
              style={styles.input}
              placeholder="Örn: Yeni Devlet Hastanesi"
              value={yeniHastaneAdi}
              onChangeText={setYeniHastaneAdi}
            />
            <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Adres</Text>
            <TextInput
              style={styles.input}
              placeholder="Mahalle / İlçe"
              value={yeniHastaneAdres}
              onChangeText={setYeniHastaneAdres}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddHospital}>
              <Text style={styles.primaryBtnText}>+ Hastaneyi Kaydet</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}
