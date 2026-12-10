---
title: "Mikro Adım (Microstepping) Jumper Ayarları"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 3. bölümü.
draft: false
---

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
