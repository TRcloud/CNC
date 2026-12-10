---
title: "Firmware Derleme Ayarları (`config.h` ve `cpu_map`)"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 20. bölümü.
draft: false
---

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
- `USE_SPINDLE_DIR_AS_ENABLE_PIN` tanımlanırsa D13 **enable** pini olur ve yön çıkışı kalkar; röle için ayrı bir enable gerektiğinde işe yarar.
- `VARIABLE_SPINDLE` kapatılırsa PWM kalkar (`$30–$32` anlamsız), Z limit D11'e, spindle enable D12'ye taşınır; röle ile yalnızca aç/kapa kontrol için uygundur.

### 20.2 Sık kullanılan derleme ayarları
| Tanım | Ne işe yarar |
|---|---|
| `VARIABLE_SPINDLE` | PWM spindle kontrolü (varsayılan açık) |
| `USE_SPINDLE_DIR_AS_ENABLE_PIN` | D13'ü enable pini yapar (yön çıkışı kalkar) |
| `SPINDLE_ENABLE_OFF_WITH_ZERO_SPEED` | `S0` iken enable pinini kapatır |
| `HOMING_CYCLE_0/1/2` | Homing sırası ve eksen grupları (varsayılan: önce Z, sonra X+Y) |
| `HOMING_FORCE_SET_ORIGIN` | Homing sonrası makine orijinini switch konumuna zorlar |
| `ENABLE_SOFTWARE_DEBOUNCE` | Limit pinleri için yazılım debounce (EMI'ye karşı) |
| `LIMITS_TWO_SWITCHES_ON_AXES` | Aynı eksende iki limit switch bağlıysa |
| `ENABLE_SAFETY_DOOR_INPUT_PIN` | Safety door girişini etkinleştirir (A1'i feed hold ile paylaşır; varsayılan kapalı) |
| `DEFAULTS_GENERIC` / `DEFAULTS_*` | Fabrika varsayılan ayar setleri (`defaults.h`) |

**Not:** Derleme ayarlarını değiştirdikten sonra `$RST=$` ile ayarları sıfırlamanız ve tekrar girmeniz gerekebilir. Değişiklikten önce çalışan `config.h`'nin yedeğini alın.
