# Hastane Randevu ve Yoğunluk Analiz Sistemi

Türkiye genelindeki hastanelerin randevu yoğunluklarını analiz eden ve hastaya sade bir deneyimle en uygun seçeneği sunan mobil uygulama projesi.

# Ekran Tasarımları ve Tasarım Kararlarım

| Ekran Tasarımı | Nasıl ve Neden Böyle Yaptım? |
| :--- | :--- |
| <img src="./tasarimlar/Giriş 2 - Mavi Kapak %26 Kart.png" width="220" /> | **1. Giriş Ekranı:** Sağlık temasına uygun güven veren mavi kapak ve yüzen beyaz kart kullandım. Hasta ve Yönetici girişlerini tek uygulamada sekmeyle ayırdım. |
| <img src="./tasarimlar/Sayfa 2 - MHRS Randevu Ara.png" width="220" /> | **2. Randevu Ara (MHRS Tarzı):** Hastanın kafası karışmasın diye sade ve tanıdık MHRS düzenini korudum. Bir alan doldurulduğunda hemen yanında yoğunluğa göre **Sarı / Turuncu / Kırmızı** renkli `Yoğunluk` tuşu çıkıyor; boş alanlarda kalabalık yapmıyor. |
| <img src="./tasarimlar/Detay 1 - İl Yoğunluk %26 Grafik.png" width="220" /> | **3. İl Yoğunluk Detayı:** İl yanındaki tuşa basıldığında seçilen şehrin ve civar illerin yoğunluk grafiği ile en sakin komşu il önerisi açılıyor. |
| <img src="./tasarimlar/Detay 2 - İlçe Yoğunluk %26 Grafik.png" width="220" /> | **4. İlçe Yoğunluk Detayı:** Seçilen ilçe, civar ilçeler ve ilçedeki hastanelerin doluluk oranları grafikle karşılaştırılıyor. |
| <img src="./tasarimlar/Detay 3 - Klinik Yoğunluk %26 Grafik.png" width="220" /> | **5. Klinik Yoğunluk Detayı:** Seçilen polikliniğin önümüzdeki 6 gün boyunca yoğunluk tahmini ve en sakin gün önerisi gösteriliyor. |
| <img src="./tasarimlar/Detay 4 - Hastane Yoğunluk %26 Grafik.png" width="220" /> | **6. Hastane Yoğunluk Detayı:** Aynı bölümün yakındaki diğer hastanelerdeki yoğunluğu ve tahmini bekleme farkı karşılaştırılıyor. |
| <img src="./tasarimlar/Detay 5 - Hekim Yoğunluk %26 Grafik.png" width="220" /> | **7. Hekim Yoğunluk Detayı:** Doktorun saat dilimlerine göre yoğunluğu, ortalama tedavi süresi ve resmî saatten önde/geride alınma tahmini sunuluyor. |