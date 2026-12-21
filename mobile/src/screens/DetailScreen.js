import React from 'react';
import { ActivityIndicator, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { calcEstimatedTime, getDensityStyle } from '../config';
import { styles } from '../styles';

export default function DetailScreen({
  loading,
  errorMsg,
  detailType,
  tarih,
  saat,
  seciliSehir,
  seciliKlinik,
  seciliHastane,
  doktorlar,
  ilceYogunluk,
  saatlikYogunluk,
  favoriIds,
  onToggleFavori,
  onBack,
}) {
  const sehirDoktorlari = seciliSehir ? doktorlar.filter((d) => d.SehirId === seciliSehir.SehirId) : [];
  let title = '';
  let rows = [];

  if (detailType === 'il') {
    title = `${seciliSehir?.SehirAdi} — Şehir İçi Hastaneler`;
    const hastaneMap = {};
    sehirDoktorlari.forEach((d) => {
      if (!hastaneMap[d.HastaneId]) {
        hastaneMap[d.HastaneId] = { name: d.HastaneAdi, ilce: d.IlceAdi, kapasite: 0, randevu: 0, sayi: 0 };
      }
      hastaneMap[d.HastaneId].kapasite += d.GunlukKapasite || 0;
      hastaneMap[d.HastaneId].randevu += d.AlinanRandevu || 0;
      hastaneMap[d.HastaneId].sayi += 1;
    });
    rows = Object.values(hastaneMap)
      .map((h) => ({
        name: h.name,
        pct: h.kapasite > 0 ? Math.min(Math.round((h.randevu * 100) / h.kapasite), 100) : 0,
        sub: `${h.ilce} • ${h.randevu}/${h.kapasite} Randevu • ${h.sayi} Aktif Hekim`,
      }))
      .sort((a, b) => b.pct - a.pct);
  } else if (detailType === 'ilce') {
    title = `${seciliSehir?.SehirAdi} — İlçe Yoğunluğu (${tarih})`;
    rows = ilceYogunluk.map((x) => ({
      name: x.IlceAdi,
      pct: Math.min(x.DolulukYuzdesi || 0, 100),
      sub: `${x.HastaneSayisi} Hastane • ${x.ToplamRandevu}/${x.ToplamKapasite} Randevu`,
    }));
  } else if (detailType === 'klinik') {
    title = `${seciliKlinik?.KlinikAdi} — Pol-1 / Pol-2 / Pol-3`;
    rows = sehirDoktorlari
      .filter((d) => d.KlinikId === seciliKlinik?.KlinikId && (!seciliHastane || d.HastaneId === seciliHastane.HastaneId))
      .map((d) => ({
        doktorId: d.DoktorId,
        name: `${d.MuayeneYeri} — ${d.DoktorAdi}`,
        pct: Math.min(d.DolulukYuzdesi || 0, 100),
        sub: `${d.HastaneAdi} • ${d.AlinanRandevu}/${d.GunlukKapasite} • Tedavi: ${d.OrtTedaviSuresiDk ?? '-'} dk • Resmi Saat: ${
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
      .filter((d) => d.HastaneId === seciliHastane?.HastaneId && (!seciliKlinik || d.KlinikId === seciliKlinik.KlinikId))
      .map((d) => ({
        doktorId: d.DoktorId,
        name: `${d.KlinikAdi} • ${d.MuayeneYeri}`,
        pct: Math.min(d.DolulukYuzdesi || 0, 100),
        sub: `${d.DoktorAdi} (${d.AlinanRandevu}/${d.GunlukKapasite} Randevu)`,
      }));
  } else if (detailType === 'hekim') {
    title = `Hekim & Tahmini Çağrılma (${tarih})`;
    rows = doktorlar
      .filter((d) => d.HastaneId === seciliHastane?.HastaneId && d.KlinikId === seciliKlinik?.KlinikId)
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
        <TouchableOpacity onPress={onBack}>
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

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0284C7" />
          <Text style={{ marginTop: 10, color: '#64748B' }}>Yoğunluk verileri yükleniyor...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {errorMsg ? (
            <View style={styles.alertCard}>
              <Text style={styles.alertTitle}>Veri Yükleme Hatası</Text>
              <Text style={styles.alertBody}>{errorMsg}</Text>
            </View>
          ) : null}

          {rows.length === 0 ? (
            <View style={styles.chartCard}>
              <Text style={styles.chartSub}>Bu tarih ve seçim için gösterilecek aktif kayıt bulunamadı.</Text>
            </View>
          ) : (
            rows.map((item, idx) => {
              const dStyle = getDensityStyle(item.pct);
              return (
                <View key={idx} style={styles.chartCard}>
                  <View style={styles.chartHeader}>
                    <Text style={styles.chartName}>{item.name}</Text>
                    {item.doktorId && (
                      <TouchableOpacity onPress={() => onToggleFavori(item.doktorId)} style={{ marginRight: 8 }}>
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
              <Text style={styles.sectionTitle}>📊 Hangi Saat Dilimi Daha Sakin? ({tarih})</Text>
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
      )}
    </SafeAreaView>
  );
}
