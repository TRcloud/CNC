---
title: "GRBL v1.1h Alarm, Hata ve Durum Kodları (Tam Sözlük)"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 16. bölümü.
draft: false
---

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
| 17 | Çalışma kipi PWM gerektirir | Motorlu kurulumda `$32=0` değerini ve firmware yapılandırmasını kontrol et |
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
