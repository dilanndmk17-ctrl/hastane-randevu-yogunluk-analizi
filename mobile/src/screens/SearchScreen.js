import React from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { calcEstimatedTime, getDensityStyle, getNextDays, TIME_SLOTS } from '../config';
import { styles } from '../styles';

const NEXT_7_DAYS = getNextDays(7);

export default function SearchScreen({
  tarih,
  setTarih,
  saat,
  setSaat,
  doluSaatler,
  sehirler,
  ilceler,
  klinikler,
  hastaneler,
  doktorlar,
  ilceYogunluk,
  oneri,
  favoriIds,
  seciliSehir,
  seciliIlce,
  seciliKlinik,
  seciliHastane,
  seciliDoktor,
  onSelectSehir,
  onSelectIlce,
  setSeciliKlinik,
  setSeciliHastane,
  setSeciliDoktor,
  onOpenPicker,
  onOpenDetail,
  onBook,
  onReset,
}) {
  const sehirDoktorlari = seciliSehir ? doktorlar.filter((d) => d.SehirId === seciliSehir.SehirId) : [];

  const getSehirHastanePct = () => {
    const cap = sehirDoktorlari.reduce((a, b) => a + (b.GunlukKapasite || 0), 0);
    const cnt = sehirDoktorlari.reduce((a, b) => a + (b.AlinanRandevu || 0), 0);
    return cap > 0 ? Math.min(Math.round((cnt * 100) / cap), 100) : 0;
  };
  const getIlcePct = () => {
    const f = ilceYogunluk.find((x) => x.IlceId === seciliIlce?.IlceId);
    return f ? Math.min(f.DolulukYuzdesi || 0, 100) : 0;
  };
  const getKlinikPct = () => {
    const m = sehirDoktorlari.filter(
      (d) => d.KlinikId === seciliKlinik?.KlinikId && (!seciliHastane || d.HastaneId === seciliHastane.HastaneId)
    );
    const cap = m.reduce((a, b) => a + (b.GunlukKapasite || 0), 0);
    const cnt = m.reduce((a, b) => a + (b.AlinanRandevu || 0), 0);
    return cap > 0 ? Math.min(Math.round((cnt * 100) / cap), 100) : 0;
  };
  const getHastanePct = () => {
    const m = doktorlar.filter((d) => d.HastaneId === seciliHastane?.HastaneId);
    const cap = m.reduce((a, b) => a + (b.GunlukKapasite || 0), 0);
    const cnt = m.reduce((a, b) => a + (b.AlinanRandevu || 0), 0);
    return cap > 0 ? Math.min(Math.round((cnt * 100) / cap), 100) : 0;
  };
  const getDoktorPct = () => Math.min(seciliDoktor?.DolulukYuzdesi || 0, 100);

  const exactDoctors =
    seciliHastane && seciliKlinik
      ? doktorlar.filter((d) => d.HastaneId === seciliHastane.HastaneId && d.KlinikId === seciliKlinik.KlinikId)
      : [];

  const favoriDoktorlar = doktorlar.filter(
    (d) => favoriIds.includes(d.DoktorId) && (!seciliSehir || d.SehirId === seciliSehir.SehirId)
  );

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

  return (
    <ScrollView contentContainerStyle={styles.formContent}>
      <Text style={styles.fieldLabel}>📅 Randevu Tarihi</Text>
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

      {favoriDoktorlar.length > 0 && (
        <View style={{ marginBottom: 14 }}>
          <Text style={styles.fieldLabel}>⭐ Favori Hekimlerim</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {favoriDoktorlar.map((d) => {
              const dStyle = getDensityStyle(d.DolulukYuzdesi);
              return (
                <TouchableOpacity key={d.DoktorId} style={styles.favChip} onPress={() => setSeciliDoktor(d)}>
                  <View style={[styles.dot, { backgroundColor: dStyle.bg }]} />
                  <Text style={styles.favChipText}>
                    {d.DoktorAdi} ({d.MuayeneYeri}) • %{d.DolulukYuzdesi}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {oneri && (
        <View style={styles.recommendCard}>
          <Text style={styles.recommendTitle}>💡 {seciliSehir?.SehirAdi} İçi En Dengeli & Yakın Öneri</Text>
          <Text style={styles.recommendBody}>
            {oneri.HastaneAdi} — {oneri.MuayeneYeri} ({oneri.DoktorAdi})
          </Text>
          <Text style={styles.recommendSub}>
            Doluluk: %{oneri.DolulukYuzdesi} ({oneri.YogunlukRengi}) • {oneri.MesafeKaynagi || 'İl merkezinden'}: ~{oneri.MesafeKm} km
          </Text>
          <TouchableOpacity style={styles.recommendBtn} onPress={() => setSeciliDoktor(oneri)}>
            <Text style={styles.recommendBtnText}>Hemen Bu Hekimi Seç</Text>
          </TouchableOpacity>
        </View>
      )}

      {renderField(
        '* İl',
        seciliSehir?.SehirAdi,
        () =>
          onOpenPicker(
            'İl Seçiniz (81 İl)',
            sehirler.map((s) => ({ key: String(s.SehirId), label: `${s.SehirId} - ${s.SehirAdi}`, raw: s })),
            (item) => onSelectSehir(item.raw)
          ),
        !!seciliSehir,
        getSehirHastanePct(),
        () => onOpenDetail('il')
      )}

      {renderField(
        'İlçe',
        seciliIlce?.IlceAdi,
        () => {
          if (!seciliSehir) return Alert.alert('Önce İl Seç', 'Lütfen önce bir il seçiniz.');
          onOpenPicker(
            `${seciliSehir.SehirAdi} — İlçe Seçiniz`,
            ilceler.map((i) => ({ key: String(i.IlceId), label: i.IlceAdi, raw: i })),
            (item) => onSelectIlce(item.raw)
          );
        },
        !!seciliIlce,
        getIlcePct(),
        () => onOpenDetail('ilce')
      )}

      {renderField(
        '* Klinik / Poliklinik',
        seciliKlinik?.KlinikAdi,
        () => {
          if (!seciliSehir) return Alert.alert('Önce İl Seç', 'Lütfen önce bir il seçiniz.');
          onOpenPicker(
            'Klinik Seçiniz',
            klinikler.map((k) => ({ key: String(k.KlinikId), label: k.KlinikAdi, raw: k })),
            (item) => {
              setSeciliKlinik(item.raw);
              setSeciliDoktor(null);
            }
          );
        },
        !!seciliKlinik && !!seciliSehir,
        getKlinikPct(),
        () => onOpenDetail('klinik')
      )}

      {renderField(
        'Hastane',
        seciliHastane?.HastaneAdi,
        () => {
          if (!seciliIlce) return Alert.alert('Önce İlçe Seç', 'Lütfen önce ilçe seçiniz.');
          onOpenPicker(
            `${seciliIlce.IlceAdi} — Hastane Seçiniz`,
            hastaneler.map((h) => ({ key: String(h.HastaneId), label: h.HastaneAdi, raw: h })),
            (item) => {
              setSeciliHastane(item.raw);
              setSeciliDoktor(null);
            }
          );
        },
        !!seciliHastane,
        getHastanePct(),
        () => onOpenDetail('hastane')
      )}

      {renderField(
        'Hekim / Muayene Yeri',
        seciliDoktor ? `${seciliDoktor.MuayeneYeri} — ${seciliDoktor.DoktorAdi}` : null,
        () => {
          if (!seciliHastane || !seciliKlinik) {
            return Alert.alert('Önce Hastane ve Klinik Seç', 'Lütfen önce Hastane ve Klinik seçiniz.');
          }
          if (exactDoctors.length === 0) {
            return Alert.alert(
              'Aktif Hekim Bulunamadı',
              `${seciliHastane.HastaneAdi} hastanesinde ${seciliKlinik.KlinikAdi} için aktif hekim yok.`
            );
          }
          onOpenPicker(
            `${seciliHastane.HastaneAdi} — ${seciliKlinik.KlinikAdi}`,
            exactDoctors.map((d) => ({
              key: String(d.DoktorId),
              label: `${d.MuayeneYeri} — ${d.DoktorAdi} (%${d.DolulukYuzdesi})`,
              raw: d,
            })),
            (item) => setSeciliDoktor(item.raw)
          );
        },
        !!seciliDoktor,
        getDoktorPct(),
        () => onOpenDetail('hekim')
      )}

      {seciliDoktor && (
        <View style={styles.etaBox}>
          <Text style={styles.etaText}>
            ⏰ Resmi: <Text style={{ fontWeight: '800' }}>{saat}</Text> → Tahmini Çağrılma:{' '}
            <Text style={{ fontWeight: '800', color: '#0284C7' }}>
              {calcEstimatedTime(saat, seciliDoktor.ResmiSaattenFarkDk || 0)}
            </Text>
          </Text>
        </View>
      )}

      <Text style={styles.fieldLabel}>
        ⏰ Randevu Saati ({tarih}) {seciliDoktor && doluSaatler.length > 0 ? `• ${doluSaatler.length} saat dolu` : ''}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {TIME_SLOTS.map((t) => {
          const isBooked = doluSaatler.includes(t);
          const isSelected = saat === t && !isBooked;
          return (
            <TouchableOpacity
              key={t}
              disabled={isBooked}
              style={[
                styles.timeChip,
                isSelected && styles.timeChipActive,
                isBooked && { backgroundColor: '#E2E8F0', borderColor: '#CBD5E1', opacity: 0.6 },
              ]}
              onPress={() => setSaat(t)}
            >
              <Text
                style={[
                  styles.timeChipText,
                  isSelected && styles.timeChipTextActive,
                  isBooked && { color: '#64748B', textDecorationLine: 'line-through' },
                ]}
              >
                {isBooked ? `${t} Dolu` : t}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.searchBtn} onPress={onBook}>
          <Text style={styles.searchBtnText}>Randevu Oluştur</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.clearBtn} onPress={onReset}>
          <Text style={styles.clearBtnText}>Temizle</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
