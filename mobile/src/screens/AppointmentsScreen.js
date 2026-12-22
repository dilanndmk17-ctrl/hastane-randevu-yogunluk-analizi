import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { calcEstimatedTime } from '../config';
import { styles } from '../styles';

export default function AppointmentsScreen({ randevularim, onCancel, yeniRandevu }) {
  const isYeni = (r) =>
    yeniRandevu &&
    r.DoktorId === yeniRandevu.DoktorId &&
    String(r.RandevuTarihi).slice(0, 10) === yeniRandevu.RandevuTarihi &&
    String(r.ResmiSaat).slice(0, 5) === yeniRandevu.ResmiSaat;
  const sirali = [...randevularim].sort((a, b) => (isYeni(b) ? 1 : 0) - (isYeni(a) ? 1 : 0));
  return (
    <ScrollView contentContainerStyle={styles.formContent}>
      {randevularim.length === 0 ? (
        <View style={styles.chartCard}>
          <Text style={styles.chartSub}>Henüz kayıtlı randevunuz bulunmuyor.</Text>
        </View>
      ) : (
        sirali.map((r) => (
          <View
            key={r.RandevuId}
            style={[
              styles.apptCard,
              r.Durum === 'Aktif' && {
                backgroundColor: 'rgba(34, 197, 94, 0.14)',
                borderColor: 'rgba(22, 163, 74, 0.45)',
              },
              isYeni(r) && { borderWidth: 2, borderColor: 'rgba(22, 163, 74, 0.85)' },
            ]}
          >
            {isYeni(r) && (
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#15803D', marginBottom: 6 }}>✨ Yeni oluşturuldu</Text>
            )}
            <View style={styles.chartHeader}>
              <Text style={styles.chartName}>
                {r.DoktorAdi} ({r.MuayeneYeri})
              </Text>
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
            <Text style={styles.chartSub}>
              {r.HastaneAdi} • {r.KlinikAdi}
            </Text>
            <Text style={styles.apptDate}>
              📅 {r.RandevuTarihi} • Resmi: {r.ResmiSaat} • Tahmini: {calcEstimatedTime(r.ResmiSaat, r.OrtSapmaDk)}
            </Text>
            {r.Durum === 'Aktif' && (
              <TouchableOpacity style={styles.cancelBtn} onPress={() => onCancel(r.RandevuId)}>
                <Text style={styles.cancelBtnText}>Randevuyu İptal Et</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}
