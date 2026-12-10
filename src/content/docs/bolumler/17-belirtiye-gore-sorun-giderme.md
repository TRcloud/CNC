---
title: "Belirtiye Göre Sorun Giderme (Forumlarda En Sık Şikayetler)"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 17. bölümü.
draft: false
---

Aşağıdaki liste, Arduino/Pololu/OpenBuilds/Lightburn/Carbide3D gibi forumlarda ve GRBL dokümanlarında en sık tekrarlayan şikayetlerden derlenmiştir. Önce en ucuz/hızlı kontrolden başlayın.

### 17.1 Motor titriyor ama dönmüyor
1. **Bobin bağlantısı:** Kötü krimp/konnektör yüzünden bir bobin hiç bağlı olmayabilir. Multimetreyle her bobinin sürücü ucunda iletimini ölçün.
2. **Bobin çiftleri karışık:** A+/A− bir bobin, B+/B− diğer bobin olmalı. Tahmin yerine multimetreyle bobin çiftlerini bulun.
3. **6 telli motor:** Yalnızca orta uçlarla bağlanırsa yarım bobin kullanılır. Datasheet'e göre dış uçları (tam bobin) kullanın, orta ucu boş bırakın.
4. **Vref:** Rastgele ayarlanmışsa motor titreyip güç alamayabilir; formülden hesaplayıp ayarlayın.
5. **Çok hızlı / ivmesiz:** Rezonans bölgesinde titreme olur. `$110–$112`'yi ve `$120–$122`'yi (örn. 50) düşürün, mikro adım kullanın.
6. **`$0` ve `$1`:** Sürücü çok kısa/çok uzun darbede bozulabilir; `$0=10` ve makul bir `$1` ile deneyin.
7. **Güç kaynağı yetersiz:** Voltaj düşüyorsa motor güç alamaz; akım kapasitesini kontrol edin.
8. **Yöntem:** Tek sürücü ve tek motorla basit bir test sketch'i çalıştırın, sonra GRBL'e geçin. Sorun sürücü/motor/kablo mu, ayar mı, böylece ayrılır.

### 17.2 Hiç hareket yok / motor kilitlenmiyor
- **Motor gücü açık mı?** USB tek başına step motorları sürmez; mavi klemense 12–24 V gerekir (özellikle ALARM:8/9 sırasında sık unutulur).
- `D8` EN pini: motorlar boşta kilitli olmalıysa `$1=255`. `$4` ters ayarı kontrol edin.
- Sürücü ters veya yanlış soketteyse (EN/GND eşleşmesi) çalışmaz veya yanar.
- `Grbl 1.1h` mesajı geliyor ama komutlar cevap vermiyorsa baud ve port seçimini kontrol edin.

### 17.3 Adım kaçırma / konum kayması
- **Hız-ivme yüksek:** Duruş noktasını bulun, ardından %10–20 altına inin (`$110–$112`, `$120–$122`).
- **Vref düşük** veya sürücü ısınınca termal koruma devreye giriyor (soğutucu + fan).
- **Mekanik:** Kasnak/kaplin set vidaları gevşek, kayış gevşek veya aşırı gergin, vida/ray sürtünmesi.
- **Kesme kaynaklı:** Bozuk/yetersiz spindle (düşük, dengesiz devir) uç kapmasına ve eksenlerin kaymasına yol açabilir. Forumda adım kaybı sebebi spindle çıkmış, değiştirilince geçmiştir.
- **Step hızı:** `error:12` sınırına yaklaşılmasın (Bölüm 16.2).
- Konum kaymasında `G91` ile test hareketleri yapıp her seferinde başlangıca dönülüp dönülmediğini ölçün; tek yönlü kayıyorsa mekanik, rastgeleyse elektrik/EMI genelde sebeptir.

### 17.4 Sürücü ısınıyor / yandı
- A4988 soğutucu ve hava akımı olmadan yaklaşık 1 A civarının üstünde ısınma/arıza riski taşır; 1,5 A motorlar için DRV8825 veya iyi soğutma (soğutucu + fan) kullanın. Vref'i motorun anma akımının ~%75'ine ayarlayın.
- Sürücüler enerji varken takılıp sökülmüşse veya ters takılmışsa yanar; sırayla yeni sürücü, Vref, sonra motor.
- Vref formülü sürücüye göre farklıdır (A4988 ≠ DRV8825). Rsense değerini kartın üzerinden okuyun.

### 17.5 Yanlış mesafe / ölçek
- Mikro adım jumper'ı ile `$100–$102` uyuşmalı. A4988 ile DRV8825'te aynı jumper farklı adım verir (Bölüm 3).
- Kasnak dişi/vida adımı yanlış girilmişse oran sabit sapar; Bölüm 5.5 ile kalibre edin.

### 17.6 Kendi kendine `ALARM:1` / hard limit
- Önce `?` ile `Pn:` alanına bakın: switch gerçekten mi tetikli, yoksa parazit mi?
- Switch tipi (NC/NO) ile `$5` uyuşmuyorsa anında tetiklenir.
- EMI: ekranlı kablo, 100 nF kondansatör, ferrit, kabloları güç hatlarından ayırın (Bölüm 13). Spindle başlayınca oluyorsa spindle uçlarına kondansatör ekleyin.
- Sinyal/USB kabloları ile güç kablolarını aynı kanalda taşımayın; kesişmeleri gerekiyorsa dik açıyla.
- Makine gövdesini, spindle'ı tek bir yıldız topraklama noktasına bağlayın.

### 17.7 Homing sorunları
- **Eksen switch'ten uzaklaşıyor:** `$23` ile homing yönünü çevirin.
- **Switch hemen tetikleniyor / hiç tetiklenmiyor:** NC/NO ile `$5` uyumsuz veya kablo kopuk.
- **ALARM:8:** Switch bırakılmıyor; sıkışık switch, parazit, `$27` küçük, motor gücü kapalı.
- **ALARM:9:** Switch bulunamıyor; kablo, yön, `$130–$132`, mekanik (kayış/kaplin), çift Y motorlu şasilerde iki motorun senkron dönmemesi (bir motor/sürücü arızası veya bağlantısı).
- Homing sırası varsayılan olarak önce Z, sonra X ve Y'dir.

### 17.8 Firmware yüklenmiyor (`avrdude: stk500_getsync() not in sync`)
1. Kart (Arduino Uno) ve doğru port seçili mi?
2. **Shield takılıyken yüklemeyin;** Bluetooth/offline kontrolcü/RX-TX (D0/D1) bağlantıları yüklemeyi bozar. Hepsini çıkarın.
3. Port başka bir program tarafından kullanılıyor (Candle, seri monitör) — kapatın.
4. Sadece şarj eden kablo olabilir; veri kablosu deneyin, doğrudan bilgisayara takın (hub kullanmayın).
5. Reset butonuna basıp yeniden yüklemeyi deneyin.
6. CH340 sürücüsü kurulu mu? Sorun sürüyorsa farklı bir sürücü sürümü veya bootloader yeniden yazımı gerekebilir.

### 17.9 Candle/UGS bağlanamıyor veya iş sırasında kopuyor
- **Port yok:** CH340 sürücüsü kurulu mu? Şarj kablosu mu? Linux/Mac'te kullanıcıyı `dialout` grubuna ekleyin.
- **Anlamsız karakterler:** Baud 115200 olmalı.
- İş sırasında kopma: Bölüm 12 (kablo, güç tasarrufu, ferrit) ve spindle EMI'si.
- `error:8` sürüyorsa aktarım modunu senkrona alın veya ekranlı yeni USB kablosu deneyin.


### 17.11 Z-probe çalışmıyor
- Probe kablosunu **A5 (SCL)** pinine, dönüş (GND) ucunu GND'ye bağlayın; bakır plakaya GND, uca A5.
- Testi: `G38.2 Z-25 F100` gönderin ve ucu/plakayı topraklı bir kabloyla elle dokundurun; Z durmalı.
- `?` ile `Pn:P` alanını izleyin: temas olunca görünmeli, temas yokken görünmemeli (görünüyorsa `ALARM:4`).
- Zayıf lehim/GND bağlantısı sık sebeptir; Shield'daki lehimleri kontrol edin.
- `$6` yalnızca tersleme içindir; tersleme için harici pull-down gerekir.

### 17.12 Kazıma kalitesi: bakır bazı yerlerde alınmıyor / uç kırılıyor
- **Yüzey düz değil:** Height map kullanın (Bölüm 7); tablayı ve spindle dikliğini (Bölüm 21) kontrol edin.
- **V-bit derinliği:** Küçük Z farkları kesim genişliğini belirgin değiştirir; derinliği 0,01 mm adımlarla ayarlayın.
- **Dar aralıkta pas sayısı artırmak çözmez:** Daha ince uç, daha sığ kesim veya tasarımı değiştirin.
- **Delik kaymaları:** Gerber ve Excellon dosyalarında birim, orijin ve ayna ayarları aynı olmalı.
- **Uç çizip geçiyor:** Spindle'ın hareketten önce çalıştığını, güvenli Z yüksekliğini ve RPM'i kontrol edin.
