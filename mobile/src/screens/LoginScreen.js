import React, { useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { API_URL } from '../config';
import { styles } from '../styles';

export default function LoginScreen({ onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('login');
  const [tc, setTc] = useState('');
  const [password, setPassword] = useState('');
  const [regAd, setRegAd] = useState('');
  const [regSoyad, setRegSoyad] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!tc.trim() || !password.trim()) {
      return Alert.alert('Eksik Bilgi', 'Lütfen T.C. Kimlik Numarası ve şifrenizi girin.');
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tc_kimlik_no: tc.trim(), sifre: password }),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert('Giriş Başarısız', data.detail || 'Bilgileri kontrol edin.');
      onLoginSuccess(data);
    } catch {
      Alert.alert('Bağlantı Hatası', `Sunucuya ulaşılamadı (${API_URL}).`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async () => {
    if (!tc.trim() || !regAd.trim() || !regSoyad.trim() || !regEmail.trim() || !password.trim()) {
      return Alert.alert('Eksik Bilgi', 'Lütfen tüm alanları doldurun.');
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tc_kimlik_no: tc.trim(),
          ad: regAd.trim(),
          soyad: regSoyad.trim(),
          email: regEmail.trim(),
          sifre: password,
        }),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert('Kayıt Hatası', data.detail || 'Kayıt yapılamadı.');
      Alert.alert('Başarılı ✅', data.mesaj);
      setAuthMode('login');
    } catch {
      Alert.alert('Bağlantı Hatası', 'Sunucuya ulaşılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.loginContainer}>
      <View style={styles.loginHeader}>
        <Text style={styles.appBadge}>HASTANE RANDEVU YOĞUNLUK ANALİZİ</Text>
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
        <TextInput
          style={styles.input}
          value={tc}
          onChangeText={setTc}
          keyboardType="number-pad"
          maxLength={11}
          placeholder="11 haneli T.C. Kimlik No"
        />

        {authMode === 'register' && (
          <>
            <Text style={styles.inputLabel}>Ad</Text>
            <TextInput style={styles.input} value={regAd} onChangeText={setRegAd} placeholder="Adınız" />
            <Text style={styles.inputLabel}>Soyad</Text>
            <TextInput style={styles.input} value={regSoyad} onChangeText={setRegSoyad} placeholder="Soyadınız" />
            <Text style={styles.inputLabel}>E-posta</Text>
            <TextInput style={styles.input} value={regEmail} onChangeText={setRegEmail} keyboardType="email-address" autoCapitalize="none" placeholder="ornek@mail.com" />
          </>
        )}

        <Text style={styles.inputLabel}>Şifre</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder={authMode === 'register' ? 'En az 8 karakter (harf + rakam)' : 'Şifreniz'}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, submitting && { opacity: 0.7 }]}
          disabled={submitting}
          onPress={authMode === 'login' ? handleLogin : handleRegister}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryBtnText}>{authMode === 'login' ? 'Giriş Yap' : 'Kaydı Tamamla'}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
