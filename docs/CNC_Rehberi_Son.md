# Arduino Uno + CNC Shield v3.0 + GRBL v1.1h Teknik Kılavuzu

Vref akım hesabı, mikro adım jumper'ları, pin lojiği, GRBL ayarları, tam hata/alarm sözlüğü, sorun giderme, kazıma parametreleri ve firmware derleme ayarları.

> **Önemli not:** Klon kartlar birbirinden farklı olabilir. Pin yerleşimi, direnç değeri ve sürücü yönü için her zaman kendi kartınızın üzerindeki yazıları ve datasheet'i esas alın. İşaretli "doğrulayın" notlarını atlamayın.

---

## 1. Donanım Kurulumu ve Sürücü Yerleşimi

CNC Shield v3.0, Arduino Uno üzerine oturur; step sürücüleri, limit switch'leri ve spindle/lazer çıkışlarını yönetir. Sürücüyü ters takmak, enerji verildiği anda sürücünün yanmasına neden olabilir.

**Sürücü yönü (en güvenilir kural):** Potansiyometrenin hangi tarafa baktığına **güvenmeyin**. Sürücü kartındaki **EN, GND, VMOT** gibi pin yazılarını Shield soketindeki yazılarla eşleştirin. A4988'de pot genellikle güç klemensine doğru, DRV8825'te ters yöne bakar; klonlarda değişebilir. Takmadan önce iki kartı yan yana koyup pin isimlerini kontrol edin.

- **Soğutucu:** Alüminyum soğutucuyu çipin ortasına yapıştırın, yan pinlere temas etmesin.
- **Güç beslemesi:** Mavi klemense 12–24 V DC. A4988 en fazla 35 V, DRV8825 en fazla 45 V dayanır; ancak Shield üzerindeki kondansatör ve voltaj sıçramaları nedeniyle 24 V'u aşmamanız önerilir.
- **Kondansatör:** Shield'da 100 µF (veya daha büyük) elektrolitik kondansatör bulunduğunu kontrol edin. Bazı klonlarda eksiktir; eksikse güç klemensine ekleyin (gerilim değeri besleme geriliminizin en az 1,5 katı olsun).
- **Sigorta:** Güç hattının (+) tarafına sigorta ekleyin (örneğin 5–10 A, toplam motor akımına göre).
- **Güç kaynağı seçimi:** Toplam akım ihtiyacı kabaca `motor sayısı × motor akımı × 0,7` + spindle akımı kadardır; kaynağı bunun üstünde seçin.
- **A ekseni (4. eksen) klonlama:** Çift Y motorlu şasi için 4. sürücüyü A-AXIS soketine takın ve klonlama jumper'larını Shield üzerindeki yazıya göre **Y eksenini seçecek** şekilde yerleştirin. A sürücüsünün mikro adım jumper'ları ve Vref'i Y ile **aynı** olmalıdır. İkinci motor ters dönüyorsa o motorun konnektörünü ters çevirin (`$3` ile yalnızca Y'nin her iki motoru birlikte döner).

> **Kritik uyarı:** Step motor kablolarını (A+, A-, B+, B-) veya sürücüleri enerji varken takıp sökmek sürücüyü anında bozar. Tüm kablolama ve jumper değişikliklerini güç tamamen kesikken (USB dahil) yapın.

### Motor bobin çiftlerini bulma
4 telli motorda hangi iki telin aynı bobin olduğunu multimetreyle bulun: bobin çifti arasında yaklaşık 1–5 Ω direnç okunur; farklı bobinler arasında açık devre görülür. Çiftler karışırsa motor titrer ama dönmez. Bobin çiftlerinden biri ters bağlanırsa sadece dönüş yönü değişir.

---

## 2. A4988 Vref (Akım Sınırlama) Ayarı

Kart üzerindeki akım algılama direncini (Rsense) büyüteçle okuyun: R100 = 0,10 Ω, R200 = 0,20 Ω, R050 = 0,05 Ω.

```
Vref = Imax × 8 × Rsense
```

Örnek: 1,5 A motor, R100 → Vref = 1,5 × 8 × 0,10 = **1,20 V**. Isınmayı azaltmak için bu değerin %70–80'i (yaklaşık 0,85–0,95 V) ile başlayın.

| Motor Anma Akımı | R100 Tam Vref | R100 Güvenli Vref (~%75) | R200 Güvenli Vref (~%75) |
|---|---|---|---|
| 1,0 A | 0,80 V | 0,60 V | 1,20 V |
| 1,5 A | 1,20 V | 0,90 V | 1,80 V |
| 1,7 A | 1,36 V | 1,02 V | 2,04 V |
| 2,0 A (sınır) | 1,60 V | 1,20 V (aktif fan şart) | 2,40 V (aktif fan şart) |

### Multimetre ile ölçüm
1. Motorları çıkarın; Arduino'yu USB ile bağlayın (sürücünün lojik beslemesi USB'den gelir, Vref ölçümü için yeterlidir).
2. Multimetre DC voltaj (20 V) kademesinde olsun.
3. Siyah prob Shield GND'ye, kırmızı prob pot gövdesinin metaline.
4. Küçük bir tornavidayla (tercihen plastik/seramik) çevirin: saat yönü artırır, tersi azaltır. Ölçümü yaparken tornavidayı çıkarıp tekrar ölçün; tornavida değeri etkileyebilir.
5. **Bu ölçümü sürücü sıcakken değil, soğukken yapın**; ısındıktan sonra tekrar kontrol edin.

---

## 3. Mikro Adım (Microstepping) Jumper Ayarları

Her sürücü soketinin altında M0, M1, M2 pinleri bulunur. Jumper takılı = HIGH (5 V), takılı değil = LOW.

### A4988

| M0 | M1 | M2 | Mod | 200 adımlı motorda 1 tur |
|---|---|---|---|---|
| L | L | L | Tam adım | 200 |
| H | L | L | 1/2 | 400 |
| L | H | L | 1/4 | 800 |
| H | H | L | 1/8 | 1.600 |
| H | H | H | **1/16 (önerilen)** | 3.200 |

### DRV8825 (A4988'den FARKLIDIR)

| M0 | M1 | M2 | Mod | 200 adımlı motorda 1 tur |
|---|---|---|---|---|
| L | L | L | Tam adım | 200 |
| H | L | L | 1/2 | 400 |
| L | H | L | 1/4 | 800 |
| H | H | L | 1/8 | 1.600 |
| **L** | **L** | **H** | **1/16** | 3.200 |
| H, L, H | L, H, H | H, H, H | 1/32 | 6.400 |

> Aynı jumper kombinasyonu iki sürücüde farklı adım verir. Sürücüyü değiştirirseniz `$100–$102` değerlerini yeniden hesaplayın. DRV8825'te 3 jumper takılıysa 1/32 adım olur; 1/16 için yalnızca M2 takılı olmalıdır.

### A4988, DRV8825 ve TMC2100 karşılaştırması

| Özellik | A4988 | DRV8825 | TMC2100 |
|---|---|---|---|
| Akım / voltaj | ~2 A (soğutmayla), 8–35 V | ~2,2 A (soğutmayla), 8,2–45 V | ~1,2 A RMS (kart sürümüne bağlı) |
| Vref formülü | `Imax × 8 × Rsense` | `Imax / 2` (Rsense 0,1 Ω için) | `Irms = Vref × 0,71` (0,11 Ω Rsense için; aşağıya bakın) |
| Pot yönü | Genelde güç klemensine bakar | Genelde A4988'in tersi | Klona göre değişir |
| Mikro adım | Maks. 1/16 | Maks. 1/32 | CFG1/CFG2 ile seçilir (tablo aşağıda) |
| Not | Yaygın, ucuz | Daha güçlü, ısınır | Çok sessiz; StealthChop'ta tork düşüktür |

**DRV8825 Vref örneği:** 1,5 A motor için tam değer 0,75 V, %75 güvenli ≈ **0,56 V**.

### TMC2100 mikro adım ayarı (CFG1 / CFG2)

TMC2100 StepStick kartlarında mikro adım ve çalışma modu **CFG1** ve **CFG2** pinleriyle seçilir. Her pin üç durumdan birinde olabilir: **GND**, **VCC (5 V / VIO)** veya **OPEN (boş)**. Aşağıdaki tablo Watterott (SilentStepStick) ve RepRap dokümanlarıyla uyumludur.

| CFG1 | CFG2 | Mikro adım | 256'ya interpolasyon | Mod |
|---|---|---|---|---|
| GND | GND | Tam adım | yok | SpreadCycle |
| VCC | GND | 1/2 | yok | SpreadCycle |
| OPEN | GND | 1/2 | var | SpreadCycle |
| GND | VCC | 1/4 | yok | SpreadCycle |
| OPEN | VCC | 1/4 | var | SpreadCycle |
| VCC | OPEN | 1/4 | var | StealthChop |
| VCC | VCC | 1/16 | yok | SpreadCycle |
| GND | OPEN | 1/16 | var | SpreadCycle |
| **OPEN** | **OPEN** | **1/16** | **var** | **StealthChop** |

**CNC Shield ile kullanırken dikkat:**

- A4988'de M0–M2 pinleri sürücü üzerinde aşağı çekilidir (jumper yoksa LOW). TMC2100'de böyle değildir: Shield'da **jumper takılı = VCC**, **jumper yok = OPEN (boş)** olur. Yani yalnızca VCC/OPEN kombinasyonlarını jumper'la verebilirsiniz.
- GND gerektiren satırlar (tam adım, "GND/OPEN" 1/16 SpreadCycle vb.) için kart üzerindeki lehim köprüsüyle veya bir kabloyla pini GND'ye bağlamak gerekir.
- Shield soketindeki M0, M1, M2 pinlerinin TMC2100'ün hangi CFG pinine denk geldiği kartın şemasına/yazısına göre değişir; kullanmadan önce kartınızın dokümanından doğrulayın.
- Çoğu kart fabrikada "OPEN/OPEN" ile gelir: 1/16 adım + 256'ya interpolasyon + StealthChop. Mod ayarını bilmiyorsanız önce bunu deneyin.
- **GRBL'de steps/mm hesabı** interpolasyon açık olsa bile girdi mikro adımına göre yapılır: 1/16 için 16 kullanın, 256 değil.

**TMC2100 akım ayarı (Vref):** TMC2100 maksimum akımı değil **RMS akımı** esas alır; A4988 formülünü kullanmayın. 0,11 Ω Rsense'li StepStick kartlarında:
```
Irms = Vref × 0,71      Imax (tepe) = 1,41 × Irms      Vref = Irms × 1,41
```
Örnek: Vref = 1,0 V → 0,71 A Irms (yaklaşık 1 A tepe).

Hedef akımı seçerken motorun anma akımının ~%75'ini **RMS** olarak hedefleyin. Örneğin 1,5 A motor için Irms ≈ 1,1 A → Vref = 1,1 × 1,41 ≈ **1,55 V**. Bu değer kartın yaklaşık 1,2 A RMS sürekli sınırının altında kalır, ama aktif soğutma gerektirir (aşağıya bakın).

Dikkat: TMC2100 StepStick'in sürekli akımı yaklaşık 1,2 A RMS ile sınırlıdır; kaynaklara göre Vref yaklaşık 0,55 V üzerinde aktif soğutma gerekir. Bazı klon kartlarda 20 kΩ yerine 6,8 kΩ pot kullanılır ve ulaşılabilen maksimum akım düşer. Rsense ve pot değeri kartlara göre değiştiği için kendi kartınızın dokümanıyla doğrulayın.

---

## 4. CNC Shield v3.0 Pinout ve LOW / HIGH Lojik Yapısı

Arduino Uno ve Shield 5 V TTL lojiği kullanır. Giriş pinleri (limitler, prob, kontrol) içeride `INPUT_PULLUP` ile HIGH tutulur; anahtar kapanınca GND'ye çekilir ve tetiklenir.

| Arduino Pini | Görev | Lojik davranış |
|---|---|---|
| D2, D3, D4 | X, Y, Z STEP | LOW→HIGH her yükselen kenar = 1 mikro adım |
| D5, D6, D7 | X, Y, Z DIR | HIGH bir yön, LOW ters yön (`$3` ile terslenir) |
| D8 | EN (Enable) | **Active-LOW**: LOW motorları kilitler, HIGH serbest bırakır |
| D9, D10 | X, Y limit | Normalde HIGH, tetiklenince LOW |
| D11 | Spindle/Lazer PWM | 0–5 V PWM çıkışı; spindle "açık" bilgisi de PWM ile birlikte gelir (S>0 = açık). Shield üzerinde **Z+ başlığına** denk gelir (`$30/$31` ile ölçeklenir) |
| D12 | **Z limit** | GRBL v1.1'de Z limit switch Shield'daki **SpnEn** pinine bağlanır |
| D13 | Spindle yön (M4) | v1.1h varsayılanında yön çıkışıdır. `config.h`'de `USE_SPINDLE_DIR_AS_ENABLE_PIN` tanımlıysa **enable** pini olur (Bölüm 20) |
| A0 | Reset/Abort | Normalde HIGH, LOW'a çekilince iptal |
| A1 | Feed Hold | Normalde HIGH, LOW'a çekilince duraklatma |
| A2 | Cycle Start/Resume | Normalde HIGH, LOW'a çekilince devam |
| A3 | Coolant | Aktifken HIGH; röle/MOSFET sürmek için |
| A4/A5 | A5 = Z-Probe | Normalde HIGH, prob teması LOW'a düşürür |

> Dikkat: Shield üzerindeki **Z+ başlığı D11 (PWM)** ve **SpnEn pini D12 (Z limit)** olduğundan etiketler yanıltıcıdır. Z limit switch'inizi Z+ başlığına **bağlamayın**; lazer/spindle PWM'i ise Z+ başlığına bağlanır.

---

## 5. GRBL v1.1h Yükleme ve Ayarlar (`$` Parametreleri)

### 5.1 Yükleme
1. gnea/grbl deposunu ZIP olarak indirip içindeki **`grbl`** klasörünü bulun.
2. Arduino IDE → Sketch → Include Library → **Add .ZIP Library** ile bu klasörü ekleyin.
3. File → Examples → grbl → **grblUpload** açın, kartı **Arduino Uno** seçip yükleyin.
4. Seri monitörü **115200 baud**'da açın, `Grbl 1.1h ['$' for help]` mesajını görün.
5. Shield **takılı değilken** yükleyin (D0/D1 çakışmasını önler).

### 5.2 Steps/mm hesabı
```
Vidalı mil:   steps/mm = 200 × mikroadım ÷ vida adımı (mm)
GT2 kayış:    steps/mm = 200 × mikroadım ÷ (2 mm × kasnak diş sayısı)
```
Örnekler (1/16 mikro adım): T8 vida (8 mm adım) → 400 step/mm; 20 dişli GT2 → 80 step/mm.
DRV8825 ile 1/32 kullanırsanız bu değerler iki katı olur.

### 5.3 Örnek ayar tablosu (kendi makinenize göre DEĞİŞTİRİN)

| Parametre | Anlam | Örnek / Not |
|---|---|---|
| `$0` | Step darbe süresi (µs) | 10. GRBL en az 3 µs kabul eder; daha küçüğü `error:6` verir |
| `$1` | Motor boşta bekleme gecikmesi (ms) | 255 = motorlar hep kilitli; küçük değer boşta bırakır |
| `$2` | Step darbe yönü ters maskesi | 0 |
| `$3` | Eksen yön ters maskesi | X=1, Y=2, Z=4 toplanır (örn. X ve Z ters → 5) |
| `$4` | Enable pini terslensin mi | 0 (Shield'da genelde 0) |
| `$5` | Limit pinleri terslensin mi | NC switch kullanıyorsanız 1 |
| `$6` | Prob pini terslensin mi | Probunuza göre 0 veya 1 |
| `$10` | Durum raporu maskesi | 1 |
| `$11` | Köşe sapması (mm) | 0,010 |
| `$12` | Yay toleransı (mm) | 0,002 |
| `$13` | Rapor birimi | 0 (mm) |
| `$20` | Soft limit | 0 (homing kurulup strok girilene kadar kapalı); sonra 1 |
| `$21` | Hard limit | Switch'ler hazırsa 1 |
| `$22` | Homing çevrimi | Switch yoksa 0; soft limit için 1 şart |
| `$23` | Homing yönü maskesi | Switch konumuna göre |
| `$24` | Homing hassas hızı (mm/dk) | 25 |
| `$25` | Homing arama hızı (mm/dk) | 500 |
| `$26` | Homing debounce (ms) | 250 |
| `$27` | Homing pull-off (mm) | 1–2 |
| `$30` | Maks. spindle/lazer hızı | Spindle: ~1000–24000; lazer: 1000 |
| `$31` | Min. spindle/lazer hızı | 0 |
| `$32` | Lazer modu | Lazerde 1, spindle'da 0 |
| `$100–$102` | X/Y/Z steps/mm | Yukarıdaki formül |
| `$110–$112` | Maks. hız (mm/dk) | Başta düşük başlayın (örn. 500–1000) |
| `$120–$122` | İvme (mm/sn²) | Başta düşük başlayın (örn. 20–50) |
| `$130–$132` | Maks. strok (mm) | Makinenizin gerçek çalışma alanı |

Hız ve ivmeyi adım kaçırana kadar değil, **yarısına kadar** çıkarın. Her değişiklikten sonra `$$` ile kontrol edin.

### 5.4 Yedek alma
`$$` (ayarlar) ve `$#` (koordinat ofsetleri) çıktılarını bir metin dosyasına kaydedin. Firmware'i yeniden yüklerseniz ayarlar sıfırlanabilir.

### 5.5 Steps/mm kalibrasyonu
1. Önce işaretleyin: uca çizim yapın veya kumpas/cetvel koyun.
2. `G91 G0 X100` komutunu verin (**G91 relatif moddur**), gerçek hareketi ölçün. Mümkünse 200 mm veya daha uzun test yapın.
3. `Yeni Değer = Mevcut Değer × (Hedef mesafe ÷ Ölçülen mesafe)`.
4. Sonra **`G90`** ile mutlak moda dönmeyi unutmayın.

### 5.6 Faydalı `$` komutları ve gerçek zamanlı komutlar

| Komut | Ne yapar |
|---|---|
| `$$` | Tüm ayarları listeler |
| `$#` | Koordinat ofsetlerini (G54–G59, G28, G30, G92, TLO, PRB) listeler |
| `$G` | Aktif modal durumu (G90/G91, birim, hız, spindle vb.) gösterir |
| `$I` | Sürüm ve derleme bilgisi (örn. `[VER:1.1h...]`) |
| `$N` | Başlangıç satırlarını (startup blocks) gösterir |
| `$C` | G-Code kontrol modu: hareket etmeden kodu doğrular (dosyayı denemek için iyi) |
| `$X` | Alarm kilidini açar (konum güvenilir değilse önce homing yapın) |
| `$H` | Homing çevrimi |
| `$J=G91 X10 F500` | Jog (`$J=` ile başlar; strok dışı ise `error:15`) |
| `$RST=$` | Ayarları fabrika varsayılanına döndürür |
| `$RST=#` | Koordinat ofsetlerini sıfırlar |
| `$RST=*` | Ayarlar + ofsetler + diğer EEPROM verisini sıfırlar |

| Gerçek zamanlı komut | Ne yapar |
|---|---|
| `?` | Durum satırı: `<Idle|MPos:...|FS:...|Pn:XYZP>` — `Pn:` alanında tetiklenmiş pinler görünür (X/Y/Z limit, P probe, D kapı, H hold, R reset, S start) |
| `!` | Feed hold (duraklat) |
| `~` | Cycle start / devam |
| `Ctrl+X` (0x18) | Yumuşak reset (hareket sırasında yapılırsa konum kaybolabilir) |

**İpucu:** Bir limit switch'in veya probe'un gerçekten tetiklenip tetiklenmediğini anlamak için tetiği elle basılı tutup `?` gönderin; `Pn:` alanında ilgili harfi görmelisiniz. Switch hiç görünmüyorsa kablolama; sürekli görünüyorsa NC/NO ve `$5` uyumsuzluğu aranır.

---

## 6. Motorsuz Güvenlik ve Test Prosedürü

1. **Kısa devre kontrolü:** Multimetre buzzer modunda mavi klemensin +/- uçları arasında süreklilik olmamalı. 5V–GND arasında kondansatör şarjı kaynaklı kısa bip normaldir, sürekli ötmemeli.
2. **Arduino tekil testi:** Shield takılı değilken USB ile bağlayın, CH340/16U2 portunu görün, GRBL yükleyin, 115200 baud'da `Grbl 1.1h` mesajını doğrulayın.
3. **Jumper ve sürücü montajı (güç kesikken):** M0–M2 jumper'larını ayarlayın, sürücüleri **pin isimlerine göre** takın.
4. **Yüksüz Vref ayarı:** Motorlar takılı değilken klemense 12–24 V verin, Vref'i ayarlayın.
5. **Motorları takın (güç kesikken)**, sonra enerji verip düşük hızda jog deneyin.
6. **Havada kuru çalıştırma:** İlk G-Code'u Z yukarıdayken, uç takılı değilken çalıştırın.

---

## 7. Z-Probe (A5) Bağlantısı ve Candle Height Map

PCB kazımada bakır yüzey hiç tam düz değildir; 0,1 mm eğrilik bile ucun bir yerde bakırı hiç almamasına, başka yerde fazla derine girip kırılmasına yol açar.

- **Bağlantı:** A5 pininden gelen kabloyu krokodille freze ucuna, GND'den gelen kabloyu kazınacak bakır plakaya bağlayın. Uç ile plaka arasındaki devre temasta kapanır.
- **Çalışma mantığı:** A5 normalde HIGH'tır; temas anında LOW olur. GRBL **yalnızca temas konumunu kaydeder** (`G38.2` komutuyla). Z=0'ı siz atarsınız:

```
G38.2 Z-20 F25
G10 L20 P1 Z0
```

  (Prob plakası kullanıyorsanız `Z0` yerine plaka kalınlığını yazın.) Candle'daki "Z sıfırla" tuşu da aynı işi yapar.
- **Height Map:** Candle'da *Height Map → Create* ile örneğin 5×5 ızgara oluşturun; makine her noktaya `G38.2` ile dokunup haritayı çıkarır. Kazımada Z bu haritaya göre telafi edilir.
- **Güvenlik:** Kazımaya başlamadan önce prob krokodilini **mutlaka çıkarın**. Prob kablosu bağlıyken spindle gövdesiyle veya besleme GND'siyle istenmeyen elektriksel temas olmadığından emin olun. Probe alarmları için bkz. Bölüm 16 (ALARM:4, ALARM:5).

---

## 8. Firmware Ekosistemi: Neden GRBL v1.1h?

Arduino Uno (ATmega328P) 8-bit, 16 MHz, 32 KB Flash / 2 KB RAM'dir. Her CNC firmware'i bu kartta çalışmaz.

| Firmware | Durum | Neden |
|---|---|---|
| GRBL v1.1h | **Kullanılır** | ATmega328P için optimize; limit, probe, lazer/spindle PWM destekli |
| Marlin | Kullanılmaz | 3D yazıcı odaklı; Uno belleğine ve Shield pin yapısına uymaz |
| Mach3/Mach4 | Kullanılmaz | Paralel port / özel hareket kartı gerektirir |
| LinuxCNC | Kullanılmaz | Gerçek zamanlı Linux + paralel port/Mesa kartı gerektirir |
| FluidNC / grblHAL | Kullanılmaz | ESP32/STM32 gibi 32-bit işlemciler içindir |

---

## 9. G-Code Gönderici (Sender) Yazılımlar

| Yazılım | Kullanım | Not |
|---|---|---|
| Candle (GRBLControl) | Freze & PCB | Hafif, Height Map yerleşik; PCB için ilk tercih |
| UGS (Universal Gcode Sender) | Genel CNC | Java tabanlı, çok büyük dosyaları rahat işler |
| LaserGRBL | Sadece lazer | Resimleri doğrudan G-Code'a çevirir; freze için uygun değil |
| bCNC | Gelişmiş | Otomatik seviyeleme ve CAM araçları; kurulumu zahmetli |

---

## 10. Tasarım (CAD) ve Takım Yolu (CAM) Yazılımları

- **FlatCAM:** KiCad/Eagle/Altium'dan Gerber ve Excellon dosyalarını izolasyon kazıma G-Code'una çevirir (PCB).
- **Easel / Carbide Create:** 2D/2.5D ahşap, pleksi, alüminyum işleri.
- **Fusion 360:** İleri seviye 3D; post-processor olarak **GRBL** seçin.
- **Inkscape:** Vektör çizim; eklentiyle 2D yazı ve lazer yolları.

---

## 11. İlk Çalıştırma, Kalibrasyon ve Sık Hatalar

1. **Eksen yönü:** Candle'dan 1 mm adımlarla X+, Y+, Z+ deneyin. Ters eksen varsa `$3` güncelleyin (X=1, Y=2, Z=4; örn. X ve Z tersse `$3=5`).
2. **Steps/mm kalibrasyonu:** Bölüm 5.5.
3. **USB kopması:** Spindle EMI'si CH340 bağlantısını kesebilir; kısa, ferritli, ekranlı USB kablosu kullanın, motor kablolarını USB'den uzak tutun.
4. **İlk kesim öncesi:** Z yukarıdayken kuru çalıştırma yapın.

---

## 12. USB-Seri Çipleri ve 115200 Baud Sorunları

| Çip | Saat yapısı | Not |
|---|---|---|
| CH340G | Harici 12 MHz kristal | Ucuz klonlarda kristal/kapasitör kalitesi sorun çıkarabilir; EMI ile birleşince karakter düşürebilir |
| CH340C | Dahili osilatör | Kristal arızası yok; uzun akışta tampon sorunları nadir görülür |
| CH340B | Dahili osilatör | CH340C ile benzer davranış |
| CH340T | Harici 12 MHz kristal | CH340G'nin kompakt, modem pinli sürümü |
| CH340E/CH340N | Dahili osilatör, az pinli | Bazı kartlarda DTR olmayabilir; auto-reset davranışı etkilenebilir |
| ATmega16U2 | Harici 16 MHz kristal | Orijinal Uno; 115200'de en kararlı |
| FT232RL | Dahili saat üreteci | Sahte FTDI çiplerinde güncel Windows sürücüleri çipi kilitleyebilir; orijinal Uno'da kullanılmaz |

### Kopma/kesilme için çözümler
- Maks. 50–80 cm, ekranlı, ferrit nüveli USB kablosu.
- Windows'ta USB Root Hub'larda "Güç kazanmak için bilgisayar bu aygıtı kapatsın" seçeneğini kapatın.
- CH340 sürücüsü sorun çıkarırsa WCH'nin resmi sitesinden güncel veya bir önceki sürümü deneyin.
- Spindle güç kablolarını USB kablosundan ayırın; mümkünse spindle kaynağını ayrı prizden besleyin.

---

## 13. EMI (Elektromanyetik Parazit) ve Yanlış Tetikleme

Fırçalı DC spindle ve step kabloları EMI üretir; bu da limit hatlarına sızıp `ALARM:1` verdirebilir.

- **RC filtre:** Her limit pini (D9, D10, D12) ile GND arasına 100 nF (104) seramik kondansatör; ayrıca 5 V ile sinyal arasına 10 kΩ pull-up eklenebilir.
- **Ekranlı kablo:** Limit kablolarında folyo/örgü ekranlı kablo; ekranı yalnızca kontrol kutusu tarafında tek noktadan GND'ye bağlayın.
- **NC bağlantı:** Switch'leri normalde kapalı (NC) ve seri bağlayın, `$5=1` yapın.
- **Kaynakta bastırma:** Fırçalı spindle uçlarına paralel 100 nF seramik kondansatör (mümkünse motor gövdesine 2 × 100 nF) ekleyin.

---

## 14. Spindle ve Röle Sürme Devresi (MOSFET & Diyot)

Arduino pinleri en fazla 20–40 mA verir; spindle veya röle bobinini doğrudan bağlamak işlemciyi yakar.

- **MOSFET:** Logic-level, örn. IRLZ44N veya IRL540N (standart IRF serisi 5 V'ta tam açılmaz).
- **Bağlantı:** D11 → 220 Ω → Gate; Gate ile GND arasına 10 kΩ pull-down; motor (-) → Drain; Source → güç kaynağı (-).
- **Ortak GND:** Arduino GND ile spindle güç kaynağı GND'si **ortak** olmalıdır (aksi halde PWM çalışmaz).
- **Flyback diyot:** Motora paralel, ters yönlü (katot + tarafa) diyot. Büyük akımlı motorlarda 1N4007 yerine daha yüksek akımlı Schottky (örn. SB560/MBR1060 sınıfı) ve MOSFET'e soğutucu kullanın.
- **Lazer/PWM hattı:** Reset/yükleme sırasında pin boşta kalabileceğinden 10 kΩ pull-down şarttır.
- **Not:** v1.1h varsayılanında spindle "aç/kapa" bilgisi ayrı bir pinde değil, D11 PWM'inin kendisindedir (S>0 = açık). Röle için ayrı enable pini gerekiyorsa `config.h`'de `USE_SPINDLE_DIR_AS_ENABLE_PIN` ile D13'ü enable yapın (Bölüm 20).

---

## 15. İndüktif / Kapasitif Sensör Bağlantısı (6–36 V)

LJ12A3-4-Z/BX gibi sensörler genelde 6–36 V ile çalışır; sinyali doğrudan Arduino'ya bağlamak pini yakabilir.

- **NPN NO** çıkışlı sensör seçin. Kahverengi → 12–24 V (+), mavi → GND.
- **GND ortak olmalı:** Sensörün GND'si ile Arduino GND'si birleşmeli.
- **Diyotla izolasyon:** Siyah sinyal kablosu ile limit pini arasına, **katot (çizgili) ucu sensöre bakacak** şekilde 1N4148 koyun. Sensör tetiklenince pin LOW olur; tetiklenmediğinde diyot yüksek voltajı Arduino'dan uzak tutar. Pin zaten dahili pull-up ile HIGH tutulur.
- **Algılama mesafesi** metale göre değişir: alüminyumda çeliğe göre belirgin kısalır (genelde ~%40–60 düşer).

---

## 16. GRBL v1.1h Alarm, Hata ve Durum Kodları (Tam Sözlük)

Aşağıdaki tablolar GRBL v1.1 arayüz dokümantasyonuna ve onu yansıtan kaynaklara göre derlenmiştir (bkz. Kaynaklar). Çözüm sütunu pratik deneyim ve forum raporlarına dayanır; makinenize göre değişebilir.

### 16.1 Alarm kodları

Alarm durumunda GRBL hareket komutlarını reddeder (`error:9`). Önce nedeni bulun; sonra `$X` (kilit aç) veya `$H` (homing) kullanın.

| Kod | Anlam | Neden ve çözüm |
|---|---|---|
| ALARM:1 | Hard limit tetiklendi | Eksen switch'e çarptı veya EMI yanlış tetikledi. Konum kaybolmuş olabilir → elle uzaklaştırın, `$X`, sonra yeniden homing. Sık tekrarlıyorsa Bölüm 13 (EMI) ve Bölüm 17'ye bakın |
| ALARM:2 | Soft limit | G-Code hedefi `$130–$132` dışında. Konum korunur, hareket engellenir. Sıfır noktasını/iş boyutunu kontrol edin; soft limit için homing şarttır |
| ALARM:3 | Çevrim sırasında reset/abort | Hareket sırasında Ctrl+X, bağlantı kopması veya başka bir alarm. Konum güvenilmez → yeniden homing |
| ALARM:4 | Probe başarısız: başlangıç durumu | `G38.x` başlarken probe zaten tetikliydi (kablo kısa devre, uç plakaya değiyor) veya yanlış tipte. `?` ile `Pn:P` kontrol edin |
| ALARM:5 | Probe başarısız: temas yok | Programlanan mesafede probe temas etmedi. Mesafeyi artırın, bağlantıyı/GND dönüşünü kontrol edin |
| ALARM:6 | Homing başarısız: reset | Homing sırasında reset/abort yapıldı. `$H` ile tekrar |
| ALARM:7 | Homing başarısız: kapı | Homing sırasında safety door açıldı (A1 pini LOW). Kapı girişi etkinse A1'in durumunu kontrol edin |
| ALARM:8 | Homing başarısız: pull-off | Homing sonrası switch bırakılamadı: switch sıkışık/kısa devre, parazit, `$27` küçük. **Motor gücünün açık olduğundan emin olun** (USB tek başına motoru sürmez) |
| ALARM:9 | Homing başarısız: switch bulunamadı | Switch arama mesafesinde (yaklaşık `1,5 × max travel`) tetiklenmedi. Homing yönü (`$23`), `$5`, switch kablosu/bağlantısı, `$130–$132` yetersizliği, motor gücü, mekanik (kayış/kaplin) veya iki Y motorunun senkron olmaması |

> ALARM:10 yalnızca iki limitli çift eksen (dual-axis) türevlerinde görülür; standart v1.1h'de yoktur.

### 16.2 Hata kodları (`error:N`)

| Kod | Anlam | Olası neden ve çözüm |
|---|---|---|
| 1 | Komut harfi bekleniyordu | Satır bozuk/eksik; çoğu zaman USB veri kaybı (kablo, baud, EMI) veya CAM çıktısında hatalı satır |
| 2 | Hatalı sayı biçimi | Sayı eksik ya da biçimsiz (örn. `X` değersiz). **Ondalık için virgül kullanan bölgesel ayar** da sebep olabilir: G-Code'da nokta (`.`) olmalı |
| 3 | Geçersiz `$` komutu | Tanınmayan `$` ifadesi. Yazımı ve GRBL sürümünü (`$I`) kontrol edin |
| 4 | Negatif değer | Pozitif olması gereken yere negatif değer yazıldı |
| 5 | Ayar kapalı (homing yok) | `$H` gönderildi ama homing kapalı → `$22=1`. Switch yoksa otomatik homing özelliğini kapatın |
| 6 | Değer < 3 µs | `$0` (step darbesi) 3'ün altında. Değeri en az 3, tipik 10 yapın |
| 7 | EEPROM okuma hatası | Ayarlar varsayılana döndü. `$RST=$` ve ayarları yeniden girin; tekrarlıyorsa kart/EEPROM sorunu |
| 8 | Boşta değil | Makine çalışırken `$` komutu gönderildi. Hareket bitene kadar bekleyin; senkron aktarım modunu deneyin |
| 9 | G-Code kilidi | Alarm veya jog durumunda hareket komutu → `$X` veya `$H` |
| 10 | Soft limit için homing gerekli | `$20=1` iken `$22=0`. Önce `$22=1` ve homing yapın |
| 11 | Satır taşması | Satır izin verilen uzunluğu aştı. CAM çıktısında uzun yorum/gereksiz bilgileri kısaltın |
| 12 | Step hızı > 30 kHz | Ayarlar 30 kHz sınırını aşıyor: `(max hız mm/dk ÷ 60) × steps/mm ≤ 30000`. Örn. 400 step/mm için en çok 4500 mm/dk |
| 13 | Kapıyı kontrol et | Safety door girişi (A1) etkin ve LOW. Kullanmıyorsanız `config.h`'de kapalı olduğundan emin olun (feed hold ile pini paylaşır) |
| 14 | Satır uzunluğu aşıldı | Başlangıç satırı (`$N`) veya sürüm bilgisi satırı saklanamayacak kadar uzun |
| 15 | Strok aşıldı | Jog hedefi makine stroğu dışında; `$130–$132` ve konumu kontrol edin |
| 16 | Geçersiz jog komutu | `$J=` sözdizimi hatalı veya yasak G-Code içeriyor |
| 17 | Lazer modu PWM gerektirir | `$32=1` ama firmware değişken spindle (PWM) olmadan derlenmiş (Bölüm 20) |
| 20 | Desteklenmeyen komut | CAM'in ürettiği tanınmayan komut (örn. **M6**, bazı özel G/M kodları). Post-processor'ı GRBL seçin; sorunlu satırı çıkarın |
| 21 | Modal grup ihlali | Aynı satırda aynı gruptan iki G-Code (örn. G90 ile G91) |
| 22 | Feed hızı tanımsız | Hareket komutundan önce `F` değeri verilmemiş |
| 23 | Tam sayı gerekli | G/M komutunun değeri tam sayı olmalıydı |
| 24 | Birden çok eksen komutu | Eksen sözcüğü isteyen iki komut aynı satırda (veri bozulması da sebep olabilir) |
| 25 | Tekrarlanan sözcük | Aynı sözcük satırda iki kez geçiyor |
| 26 | Eksen sözcüğü eksik | Komut için gerekli X/Y/Z yok |
| 27 | Geçersiz satır numarası | `N` değeri hatalı |
| 28 | Değer sözcüğü eksik | Gerekli parametre (örn. F, S, P, L) verilmemiş |
| 29 | G59.x desteklenmiyor | G59.1, G59.2 ve G59.3 kullanılamaz; G54–G59 yeterlidir |
| 30 | G53 yalnızca G0/G1 ile | Makine koordinatı yalnız hızlı veya doğrusal harekette kullanılabilir |
| 31 | Kullanılmayan eksen sözcükleri | Komutun kullanmadığı eksen değerleri verilmiş |
| 32 | Yay için eksen sözcüğü gerekli | G2/G3'te düzlemdeki en az bir eksen eksik |
| 33 | Geçersiz hedef | Hareket hedefi geçersiz (örn. yaylarda imkânsız geometri) |
| 34 | Yay yarıçapı hatalı | G2/G3 `R` değeri geçersiz |
| 35 | Yay için ofset gerekli | G2/G3'te düzlemdeki I/J/K ofseti eksik |
| 36 | Kullanılmayan değer sözcükleri | Satırda hiçbir komutun kullanmadığı değerler var |
| 37 | G43.1 eksen uyumsuz | G43.1 yapılandırılmış takım boyu ekseninde değil |
| 38 | Takım numarası çok büyük | `T` değeri desteklenen sınırı aşıyor |

> `error:18` ve `error:19` GRBL v1.1'de tanımlı değildir.

### 16.3 Durum satırındaki durumlar

| Durum | Anlamı |
|---|---|
| Idle | Boşta, komut bekliyor |
| Run | G-Code çalışıyor |
| Hold:0 / Hold:1 | Duraklatıldı (0 = tamamlandı, 1 = duruyor) |
| Jog | Jog hareketi |
| Home | Homing çevrimi |
| Alarm | Alarm kilidi; `$X` veya `$H` gerekir |
| Check | `$C` kontrol modu (hareket yok) |
| Door:0–3 | Safety door durumları |
| Sleep | Uyku modu |

Yaygın mesajlar: `ok` (satır kabul edildi), `[MSG:Reset to continue]` (alarm sonrası reset gerekir), `['$H'|'$X' to unlock]` (kilit açma uyarısı), `[MSG:Caution: Unlocked]` (alarm kilidi kaldırıldı, konum güvenilir olmayabilir).

---

## 17. Belirtiye Göre Sorun Giderme (Forumlarda En Sık Şikayetler)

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

### 17.10 Lazer yanlış zamanda yanıyor
- **`$32=1` değilse** (spindle modunda) lazer G0 hızlı hareketlerinde bile `M3` ile açık kalır. Lazer için mutlaka `$32=1`, `$30=1000`, `$31=0`.
- PWM hattında 10 kΩ pull-down yoksa reset/yükleme sırasında pin boşta kalıp lazer yanabilir.
- Homing/hareket sırasında yanma: önce `$32=1` olduğunu, sonra PWM hattı ile MOSFET bağlantısını ve ortak GND'yi kontrol edin.
- Her zaman koruyucu gözlük takın ve test sırasında ışının yönüne dikkat edin.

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

---

## 18. Kazıma Parametreleri (Başlangıç Değerleri)

> Bunlar evrensel değil, **başlangıç noktasıdır.** Her kombinasyon (uç, bakır kalınlığı, tabla düzlüğü, spindle) için kendi deneme kesiminizi yapın.

### 18.1 PCB izolasyon örnekleri (kaynaklı)

| Parametre | Örnek 1 (Pcbmilling rehberi) | Örnek 2 (SainSmart/Cubiko) |
|---|---|---|
| V-bit | 60°, efektif çap ≈ 0,244 mm | 20°, uç 0,2 mm |
| Kesim derinliği (Cut Z) | −0,10 mm | −0,07 mm |
| Güvenli yükseklik (Travel Z) | 2,0 mm | belirtilmemiş |
| İlerleme hızı | 100 mm/dk | belirtilmemiş |
| Spindle devri | belirtilmemiş | 10.000 RPM |
| İzolasyon pas sayısı / örtüşme | 3 / 0,15 | 3 / %35 |
| Delik delme | 0,79 mm uç, 90 mm/dk, derinlik −1,70 mm | 1,7 mm derinlik (1,6 mm kart) |
| Kart kesimi | 1,59 mm (1/16") parmak freze, kenar boşluğu 3 mm, 2 tutucu | — |

**V-bit efektif kesim genişliği:**
```
genişlik = uç çapı + 2 × derinlik × tan(açı / 2)
```
Örnek: 60° uç, 0,127 mm uç, 0,10 mm derinlik → 0,127 + 2 × 0,10 × tan(30°) ≈ 0,243 mm.
FlatCAM'de aynı değeri "tool diameter" olarak girin.

### 18.2 Diğer malzemeler için formül

```
İlerleme (mm/dk) = devir (RPM) × diş sayısı × diş başına yük (mm)
```
Diş başına yük (chipload) değerini freze üreticisinin tablosundan alın. Hobi tipi, rijitliği düşük makinelerde:
- **Önce düşük hızla başlayın**, adım kaçırma yoksa artırın.
- **Pas derinliğini küçük tutun** (uç çapının ~%10–25'i).
- **Plastik/pleksi:** kırık talaş yapıştırmaması için yüksek devir, düşük/orta ilerleme ve soğutma/üfleme.
- **Alüminyum:** Rijit olmayan Arduino/GRBL makinelerde çok zordur; tek kesim çok sığ, yağlama ve tek ağızlı freze önerilir; sonuç beklentisini düşük tutun.
- **Ahşap:** diş başına yük en yüksek malzemedir ama yanma izi için devir/ilerleme dengesine bakın.

### 18.3 GRBL tarafında dikkat
- İlerleme hızını makul tutmak `$110–$112` (maks. hız) ve `$120–$122` (ivme) ile sınırlıdır; hızlı hareketler (G0) maks. hızla yapılır.
- Spindle hızı yalnızca PWM ile ayarlanıyorsa (`S` komutu) GRBL tarafından kontrol edilir; manuel hız ayarlıysa CAM'deki `S` değerini göz ardı edin.
- CAM'de **GRBL post-processor** seçin; `M6` (takım değişimi) GRBL'de desteklenmez (`error:20`). Her takım için ayrı dosya üretin ve takım değişince Z'yi yeniden sıfırlayın.

---

## 19. PCB Kazıma İş Akışı (KiCad → FlatCAM → Candle)

1. **KiCad:** Ön bakır katman için Gerber, kart kenarı (Edge.Cuts) ve Excellon (delik) dosyalarını üretin. Birim (mm) ve orijin (Drill/Place file origin) tüm dosyalarda aynı olmalı.
2. **FlatCAM:** Gerber'i açın; en dar iz aralığını kontrol edin. V-bit efektif genişliğini hesaplayın (Bölüm 18.1).
3. **İzolasyon:** 3 pas, %15–35 örtüşme, geçişler birleştirilmiş (combine). Gerekirse bakır temizleme (paint) ekleyin.
4. **Delikler:** Excellon'u açın; her matkap çapı için ayrı G-Code dosyası üretin ve adlandırın.
5. **Kart kesimi:** 1,6 mm parmak freze ile tutucu (gap) bırakarak kesim dosyası üretin.
6. **G-Code dışa aktarım:** Post-processor **GRBL**; birim, derinlik, güvenli Z, ilerleme hızı ve spindle komutlarını kontrol edin.
7. **Tespit:** Kartı çift taraflı bantla sabitleyin; bantın/kartın yüksekliği eşit olsun.
8. **Candle:** XY orijinini kartın köşesine ayarlayın, Z probe ile sıfırlayın, **Height Map** oluşturun (Bölüm 7) ve havada kuru çalıştırma yapın.
9. **Kazıma sırası:** İzolasyon → ucu değiştir ve Z'yi yeniden sıfırla → delikler → kart kesimi.
10. **Sonra:** Kartın kenarındaki çapakları ve bakır tozunu temizleyin (toz maskesi/emici, Bölüm 25).

---

## 20. Firmware Derleme Ayarları (`config.h` ve `cpu_map`)

GRBL'in bazı davranışları `config.h` ve `cpu_map_atmega328p.h` dosyalarından derleme zamanında belirlenir. Değiştirmek için Arduino kütüphane klasöründeki (genelde `Documents/Arduino/libraries/grbl`) dosyayı düzenleyin ve `grblUpload` ile yeniden yükleyin.

### 20.1 Uno pin atamaları (kaynak koda göre)

| Sinyal | Standart derleme (`VARIABLE_SPINDLE` açık, varsayılan) | `VARIABLE_SPINDLE` kapalı |
|---|---|---|
| X / Y limit | D9 / D10 | D9 / D10 |
| Z limit | **D12** | D11 |
| Spindle PWM | **D11** | yok |
| Spindle enable | PWM ile birlikte (S>0 = açık) | **D12** |
| Spindle yön (M4) | **D13** | D13 |
| Coolant | A3 (flood), A4 (mist) | A3, A4 |
| Probe | A5 | A5 |
| Reset / Hold / Start | A0 / A1 / A2 | A0 / A1 / A2 |

> Bu tabloyu kendi `cpu_map_atmega328p.h` dosyanızdaki yorumlarla doğrulayın; türevlerde (fork) farklı olabilir.

**Anlamı:**
- Varsayılan v1.1h'de **D12 = Z limit**, **D11 = PWM**, **D13 = spindle yön** pinidir.
- `USE_SPINDLE_DIR_AS_ENABLE_PIN` tanımlanırsa D13 **enable** pini olur ve yön çıkışı kalkar; lazer/röle için ayrı bir enable gerektiğinde işe yarar.
- `VARIABLE_SPINDLE` kapatılırsa PWM kalkar (`$30–$32` anlamsız), Z limit D11'e, spindle enable D12'ye taşınır; röle ile yalnızca aç/kapa kontrol için uygundur.

### 20.2 Sık kullanılan derleme ayarları
| Tanım | Ne işe yarar |
|---|---|
| `VARIABLE_SPINDLE` | PWM spindle/lazer kontrolü (varsayılan açık) |
| `USE_SPINDLE_DIR_AS_ENABLE_PIN` | D13'ü enable pini yapar (yön çıkışı kalkar) |
| `SPINDLE_ENABLE_OFF_WITH_ZERO_SPEED` | `S0` iken enable pinini kapatır |
| `HOMING_CYCLE_0/1/2` | Homing sırası ve eksen grupları (varsayılan: önce Z, sonra X+Y) |
| `HOMING_FORCE_SET_ORIGIN` | Homing sonrası makine orijinini switch konumuna zorlar |
| `ENABLE_SOFTWARE_DEBOUNCE` | Limit pinleri için yazılım debounce (EMI'ye karşı) |
| `LIMITS_TWO_SWITCHES_ON_AXES` | Aynı eksende iki limit switch bağlıysa |
| `ENABLE_SAFETY_DOOR_INPUT_PIN` | Safety door girişini etkinleştirir (A1'i feed hold ile paylaşır; varsayılan kapalı) |
| `DEFAULTS_GENERIC` / `DEFAULTS_*` | Fabrika varsayılan ayar setleri (`defaults.h`) |

**Not:** Derleme ayarlarını değiştirdikten sonra `$RST=$` ile ayarları sıfırlamanız ve tekrar girmeniz gerekebilir. Değişiklikten önce çalışan `config.h`'nin yedeğini alın.

---

## 21. Mekanik Gönye, Spindle Dikliği ve Backlash

- **Tramming:** Spindle tablaya 90° dik olmazsa geniş yüzey taramasında basamak izleri kalır ve ince PCB uçları (0,1 mm V-bit) bir tarafta derine girip kırılır. Gönyeyle X ve Y yönünde kontrol edin.
- **Backlash:** Pirinç somunlu vidalı millerde boşluk daireleri oval yapar; yaylı anti-backlash somun kullanın. GT2 kayışlar parmakla bastırınca hafif esneyecek ama diş atlamayacak kadar gergin olsun.
- **Kaplin:** Helisel kaplin eksen kaçıklığını emer ama Z'de yaylanma yapabilir; rijit veya poliüretan örümcekli (jaw) kaplin hassasiyet için daha iyidir.

---

## 22. Fiziksel Acil Durdurma (E-Stop)

A0 (Abort) yazılımsal bir durdurmadır; Arduino kilitlenir veya MOSFET kısa devre yaparsa spindle dönmeye devam edebilir.

- **Mantar tipi, kilitli E-Stop** düğmesini ana güç kaynağının (+) hattına **seri** bağlayın.
- Düğme **NC (normalde kapalı)** kontaklı olmalı ve akım değeri besleme akımınızın üstünde olmalıdır.
- Spindle **ayrı bir kaynaktan** besleniyorsa onu da kesmeli (iki kontaklı düğme veya ikinci bir kontaktör).
- Motor sürücü beslemesini keserseniz Arduino USB'den açık kalır; konum bilgisi kaybolur. Bu acil durumda kabul edilebilir, ancak sonrasında yeniden homing yapmanız gerekir.
- İsterseniz E-Stop ile birlikte A0'ı (Abort) da bağlayarak yazılımı da durdurun.

---

## 23. 3-Pin Lazer Modülü Bağlantısı ve Güvenlik

- Lazerin 12 V ve GND uçlarını harici güç kaynağına bağlayın. PWM/TTL ucunu Shield'daki **Z+ başlığına (D11, PWM)** bağlayın. Z+ başlığı v1.1'de PWM çıkışıdır; Z limit switch'i bu başlığa takmayın.
- Güç kaynağı GND'si ile Arduino GND'si **ortak** olmalı.
- PWM hattına **10 kΩ pull-down** ekleyin.
- GRBL ayarları: `$32=1` (lazer modu), `$30=1000`, `$31=0`.
- Lazer dalga boyuna uygun koruyucu gözlük kullanın (445 nm mavi için uygun filtreli gözlük). Işının yansıyabileceği yüzeylere ve çevreye dikkat edin.

---

## 24. Offline Kontrolcü ve Bluetooth (HC-05/HC-06)

- Arduino'nun D0 (RX) / D1 (TX) pinlerini CH340/16U2 ile paylaşır; offline kontrolcü veya Bluetooth takılıyken **USB'yi bilgisayara bağlamayın**.
- HC-05/HC-06 varsayılan baud hızı genelde **9600**'dür; GRBL ile 115200'e ayarlanmalıdır (AT komutlarıyla).
- Arduino TX (5 V) → HC-05 RX (3,3 V) için direnç bölücü kullanın (örn. 1 kΩ + 2 kΩ).

---

## 25. Ek Güvenlik ve Atölye Notları

- Fiberglas (FR4) tozu sağlığa zararlıdır: toz emme ve uygun maske (en az FFP2) kullanın.
- Gözlük, uzun saç/kıyafet güvenliği; dönen takıma yakın serbest eşyalardan kaçının.
- Kazıma sırasında makineyi **asla başıboş bırakmayın**.
- Her oturumdan sonra sürücü/motor ısısını kontrol edin; çok ısınıyorsa Vref'i düşürün veya fan ekleyin.
- Önce kuru çalıştırma, sonra ucu takmadan Z-sıfır doğrulaması, sonra gerçek kesim.

---

## 26. Kaynaklar

- GRBL v1.1 hata kodları ve açıklamaları (arayüz dokümantasyonu aynası): https://gitea.psi.ch/motion/ecmc_plugin_grbl/raw/commit/bbfecde0b5e7ef6f21aedb6aad004e628e28ca05/doc/csv/error_codes_en_US.csv
- GRBL v1.1 yapılandırma (`$` ayarları): https://github.com/gnea/grbl/wiki/Grbl-v1.1-Configuration/f7a8ef43bd2bc0dab6e7cbdd31a05668d22d3394
- `cpu_map.h` pin atamaları (kaynak kod aynası): https://gitea.psi.ch/motion/ecmc_plugin_grbl/src/commit/450f553699d880d168a352b363a2f57c9e2b1c85/grbl/cpu_map.h
- Lightburn GRBL hataları: https://docs.lightburnsoftware.com/2.0/Troubleshooting/GRBLErrors/
- GRBL/grblHAL sorun giderme (EMI, alarmlar): https://petervanderwalt.github.io/grblhal_docs/troubleshooting
- Arduino forumu, titreyen motor (CNC Shield v3): https://forum.arduino.cc/t/arduino-cnc-shield-v3-problem-motors-shivers-but-doesnt-move/395733
- Arduino forumu, Z-probe sorunu: https://forum.arduino.cc/t/arduino-uno-with-cnc-v3-z-probe-not-working/937691
- Arduino destek, avrdude yükleme hataları: https://support.arduino.cc/hc/en-us/articles/4401874331410--Error-avrdude-when-uploading
- Pololu forumu, A4988 ve CNC Shield sürücü arızası: https://forum.pololu.com/t/a4988-and-arduino-cnc-shield-fatal-error/9628
- TMC2100 CFG pin tablosu (Watterott SilentStepStick): https://learn.watterott.com/silentstepstick/pinconfig/tmc2100
- TMC2100 CFG tablosu ve Vref formülü (RepRap): https://reprap.org/wiki/TMC2100
- Carbide3D forumu, ALARM:9: https://community.carbide3d.com/t/grbl-alarm-9-homing-fail/85465
- Inventables forumu, adım kaybı vakası: https://discuss.inventables.com/t/solved-x-and-y-axis-losing-steps/9058
- PCB freze ayarları (FlatCAM): https://rahji.github.io/pcbmilling/docs/flatcam/configuring
- SainSmart, FlatCAM ile PCB frezeleme: https://www.sainsmart.com/blogs/news/how-to-mill-pcb-flatcam-cubiko-cnc

Forum bilgileri tekil kullanıcı deneyimleridir; kendi donanımınızda doğrulayın.
