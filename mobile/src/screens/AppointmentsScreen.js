import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { calcEstimatedTime } from '../config';
import { styles } from '../styles';

export default function AppointmentsScreen({ randevularim, onCancel }) {
  return (
    <ScrollView contentContainerStyle={styles.formContent}>
      {randevularim.length === 0 ? (
        <View style={styles.chartCard}>
          <Text style={styles.chartSub}>Henüz kayıtlı randevunuz bulunmuyor.</Text>
        </View>
      ) : (
        randevularim.map((r) => (
          <View key={r.RandevuId} style={styles.apptCard}>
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
