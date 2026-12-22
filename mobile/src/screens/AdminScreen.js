import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { API_URL, authHeaders, getDensityStyle, getNextDays } from '../config';
import { styles } from '../styles';

const NEXT_DAYS = getNextDays(15);

function groupAppointments(list = []) {
  const tree = {};
  list.forEach((r) => {
    const ilce = r.IlceAdi || 'Merkez';
    const hastane = r.HastaneAdi || 'Hastane';
    const klinik = r.KlinikAdi || 'Poliklinik';
    if (!tree[ilce]) tree[ilce] = {};
    if (!tree[ilce][hastane]) tree[ilce][hastane] = {};
    if (!tree[ilce][hastane][klinik]) tree[ilce][hastane][klinik] = [];
    tree[ilce][hastane][klinik].push(r);
  });
  return tree;
}

export default function AdminScreen({
  token,
  tarih,
  setTarih,
  sehirler,
  adminSehir,
  setAdminSehir,
  adminData,
  onOpenPicker,
  onRefresh,
  onUnauthorized,
}) {
  const [section, setSection] = useState('ozet');
  const [selectedIlceFilter, setSelectedIlceFilter] = useState('Tümü');
  const [adminAddTab, setAdminAddTab] = useState('doktor');

  const [formSehir, setFormSehir] = useState(null);
  const [formIlceler, setFormIlceler] = useState([]);
  const [formIlce, setFormIlce] = useState(null);
  const [yeniHastaneAdi, setYeniHastaneAdi] = useState('');
  const [yeniHastaneAdres, setYeniHastaneAdres] = useState('');

  const [hastaneKlinikleri, setHastaneKlinikleri] = useState([]);
  const [seciliHK, setSeciliHK] = useState(null);
  const [yeniDrAd, setYeniDrAd] = useState('');
  const [yeniDrSoyad, setYeniDrSoyad] = useState('');
  const [yeniDrPol, setYeniDrPol] = useState('Pol-4');

  useEffect(() => {
    setSelectedIlceFilter('Tümü');
  }, [adminSehir, tarih]);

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

  const trEnYogun = adminData.turkiye_uc_degerler?.en_yogun;
  const trEnSakin = adminData.turkiye_uc_degerler?.en_sakin;
  const randevular = adminData.bugunku_randevular || [];
  const ilceListesi = ['Tümü', ...Array.from(new Set(randevular.map((r) => r.IlceAdi || 'Merkez')))];
  const filteredRandevular =
    selectedIlceFilter === 'Tümü'
      ? randevular
      : randevular.filter((r) => (r.IlceAdi || 'Merkez') === selectedIlceFilter);
  const groupedTree = groupAppointments(filteredRandevular);

  return (
    <ScrollView contentContainerStyle={styles.formContent}>
      <Text style={styles.fieldLabel}>📍 Yönetici İl Filtresi</Text>
      <TouchableOpacity
        style={[styles.selectBox, { marginBottom: 12 }]}
        onPress={() =>
          onOpenPicker(
            'Yönetici İli Seçiniz',
            sehirler.map((s) => ({ key: String(s.SehirId), label: `${s.SehirId} - ${s.SehirAdi}`, raw: s })),
            (item) => setAdminSehir(item.raw)
          )
        }
      >
        <Text style={styles.selectText}>{adminSehir ? `${adminSehir.SehirId} - ${adminSehir.SehirAdi}` : 'Elazığ'}</Text>
        <Text style={styles.chevron}>▾</Text>
      </TouchableOpacity>

      <View style={styles.roleTabs}>
        {[
          { key: 'ozet', label: '📊 Özet' },
          { key: 'randevular', label: '📋 Randevular' },
          { key: 'hekimler', label: '👨‍⚕️ Hekimler' },
          { key: 'ekle', label: '➕ Ekle' },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.roleTab, section === t.key && styles.roleTabActive]}
            onPress={() => setSection(t.key)}
          >
            <Text style={[styles.roleTabText, { fontSize: 12 }, section === t.key && styles.roleTabTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {section === 'ozet' && (
        <>
          {(trEnYogun || trEnSakin) && (
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {trEnYogun && (
                <View style={[styles.miniKpi, { borderTopColor: '#EF4444', paddingHorizontal: 8 }]}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#DC2626' }}>🔴 TR EN YOĞUN</Text>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A', marginTop: 2 }}>{trEnYogun.SehirAdi}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#EF4444' }}>%{trEnYogun.DolulukYuzdesi}</Text>
                </View>
              )}
              {trEnSakin && (
                <View style={[styles.miniKpi, { borderTopColor: '#FACC15', paddingHorizontal: 8 }]}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#A16207' }}>🟡 TR EN SAKİN</Text>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A', marginTop: 2 }}>{trEnSakin.SehirAdi}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#CA8A04' }}>%{trEnSakin.DolulukYuzdesi}</Text>
                </View>
              )}
            </View>
          )}

          <Text style={styles.fieldLabel}>📅 Rapor Tarihi</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {NEXT_DAYS.map((day) => (
              <TouchableOpacity
                key={day.iso}
                style={[styles.timeChip, tarih === day.iso && styles.timeChipActive]}
                onPress={() => setTarih(day.iso)}
              >
                <Text style={[styles.timeChipText, tarih === day.iso && styles.timeChipTextActive]}>{day.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.sectionTitle}>📊 {adminSehir?.SehirAdi || 'Elazığ'} — Günlük Özet ({adminData.bugun.Tarih})</Text>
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
        </>
      )}

      {section === 'randevular' && (
        <>
          <Text style={styles.fieldLabel}>İlçeye Göre Filtrele</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {ilceListesi.map((ilce) => (
              <TouchableOpacity
                key={ilce}
                style={[styles.timeChip, selectedIlceFilter === ilce && styles.timeChipActive]}
                onPress={() => setSelectedIlceFilter(ilce)}
              >
                <Text style={[styles.timeChipText, selectedIlceFilter === ilce && styles.timeChipTextActive]}>{ilce}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {Object.keys(groupedTree).length === 0 ? (
            <View style={styles.chartCard}>
              <Text style={styles.chartSub}>Seçili il ve tarihte randevu kaydı bulunmuyor.</Text>
            </View>
          ) : (
            Object.entries(groupedTree).map(([ilceAdi, hastanelerMap]) => (
              <View key={ilceAdi} style={{ marginBottom: 16 }}>
                <View style={{ backgroundColor: '#0284C7', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8 }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>📍 {ilceAdi} İlçesi</Text>
                </View>

                {Object.entries(hastanelerMap).map(([hastaneAdi, kliniklerMap]) => (
                  <View
                    key={hastaneAdi}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 10,
                      borderWidth: 1,
                      borderColor: '#CBD5E1',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 8 }}>
                      🏥 {hastaneAdi}
                    </Text>

                    {Object.entries(kliniklerMap).map(([klinikAdi, items]) => (
                      <View
                        key={klinikAdi}
                        style={{
                          backgroundColor: '#F8FAFC',
                          borderRadius: 10,
                          padding: 10,
                          marginBottom: 8,
                          borderLeftWidth: 3,
                          borderLeftColor: '#0284C7',
                        }}
                      >
                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#0369A1', marginBottom: 6 }}>
                          🩺 {klinikAdi} ({items.length} Randevu)
                        </Text>

                        {items.map((r) => (
                          <View
                            key={r.RandevuId}
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              paddingVertical: 6,
                              borderTopWidth: 1,
                              borderTopColor: '#E2E8F0',
                            }}
                          >
                            <View style={{ flex: 1, marginRight: 8 }}>
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                                {r.ResmiSaat} • {r.HastaAdi}
                              </Text>
                              <Text style={{ fontSize: 11, color: '#64748B' }}>
                                {r.MuayeneYeri} — {r.DoktorAdi}
                              </Text>
                            </View>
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
                        ))}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            ))
          )}
        </>
      )}

      {section === 'hekimler' && (
        <>
          <Text style={styles.sectionTitle}>👨‍⚕️ {adminSehir?.SehirAdi || 'Elazığ'} — Hekim Durumları (Dokun: Aktif/İzinli)</Text>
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
                    {d.IlceAdi} • {d.HastaneAdi} • {d.KlinikAdi} • {d.AlinanRandevu}/{d.GunlukKapasite}
                  </Text>
                </View>
              );
            })
          )}
        </>
      )}

      {section === 'ekle' && (
        <>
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
        </>
      )}
    </ScrollView>
  );
}
