---
title: "CNC Shield v3.0 Pinout ve LOW / HIGH Lojik Yapısı"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 4. bölümü.
draft: false
---

## CNC Shield v3.0 pinout şeması

<div class="diagram-shell"><svg class="diagram" viewBox="0 0 760 590" role="img" aria-labelledby="p-title p-desc" xmlns="http://www.w3.org/2000/svg"><title id="p-title">CNC Shield v3.0 pinout</title><desc id="p-desc">Bölüm 4 tablosundaki Arduino pinleri ve görevleri.</desc><rect class="component" x="24" y="20" width="712" height="54" rx="8"/><text x="45" y="54">Arduino Uno → CNC Shield v3.0</text><rect class="node" x="34" y="80" width="105" height="24" rx="4"/><text x="48" y="97">D2</text><path class="wire signal" d="M139 92 H178"/><text x="193" y="97">X STEP</text><rect class="node" x="34" y="108" width="105" height="24" rx="4"/><text x="48" y="125">D3</text><path class="wire signal" d="M139 120 H178"/><text x="193" y="125">Y STEP</text><rect class="node" x="34" y="136" width="105" height="24" rx="4"/><text x="48" y="153">D4</text><path class="wire signal" d="M139 148 H178"/><text x="193" y="153">Z STEP</text><rect class="node" x="34" y="164" width="105" height="24" rx="4"/><text x="48" y="181">D5</text><path class="wire signal" d="M139 176 H178"/><text x="193" y="181">X DIR</text><rect class="node" x="34" y="192" width="105" height="24" rx="4"/><text x="48" y="209">D6</text><path class="wire signal" d="M139 204 H178"/><text x="193" y="209">Y DIR</text><rect class="node" x="34" y="220" width="105" height="24" rx="4"/><text x="48" y="237">D7</text><path class="wire signal" d="M139 232 H178"/><text x="193" y="237">Z DIR</text><rect class="node" x="34" y="248" width="105" height="24" rx="4"/><text x="48" y="265">D8</text><path class="wire signal" d="M139 260 H178"/><text x="193" y="265">EN</text><rect class="node" x="34" y="276" width="105" height="24" rx="4"/><text x="48" y="293">D9, D10</text><path class="wire signal" d="M139 288 H178"/><text x="193" y="293">X, Y limit</text><rect class="node" x="34" y="304" width="105" height="24" rx="4"/><text x="48" y="321">D11</text><path class="wire signal" d="M139 316 H178"/><text x="193" y="321">Spindle PWM · Z+</text><rect class="node" x="34" y="332" width="105" height="24" rx="4"/><text x="48" y="349">D12</text><path class="wire signal" d="M139 344 H178"/><text x="193" y="349">Z limit · SpnEn</text><rect class="node" x="34" y="360" width="105" height="24" rx="4"/><text x="48" y="377">D13</text><path class="wire signal" d="M139 372 H178"/><text x="193" y="377">Spindle yön (M4)</text><rect class="node" x="34" y="388" width="105" height="24" rx="4"/><text x="48" y="405">A0</text><path class="wire signal" d="M139 400 H178"/><text x="193" y="405">Reset/Abort</text><rect class="node" x="34" y="416" width="105" height="24" rx="4"/><text x="48" y="433">A1</text><path class="wire signal" d="M139 428 H178"/><text x="193" y="433">Feed Hold</text><rect class="node" x="34" y="444" width="105" height="24" rx="4"/><text x="48" y="461">A2</text><path class="wire signal" d="M139 456 H178"/><text x="193" y="461">Cycle Start/Resume</text><rect class="node" x="34" y="472" width="105" height="24" rx="4"/><text x="48" y="489">A3</text><path class="wire signal" d="M139 484 H178"/><text x="193" y="489">Coolant</text><rect class="node" x="34" y="500" width="105" height="24" rx="4"/><text x="48" y="517">A4/A5</text><path class="wire signal" d="M139 512 H178"/><text x="193" y="517">A5 = Z-Probe</text></svg></div>

## 5 V TTL lojiği ve giriş davranışı

Arduino Uno ve Shield 5 V TTL lojiği kullanır. Giriş pinleri (limitler, prob, kontrol) içeride `INPUT_PULLUP` ile HIGH tutulur; anahtar kapanınca GND'ye çekilir ve tetiklenir.

## Arduino pinleri ve görevleri

| Arduino Pini | Görev | Lojik davranış |
|---|---|---|
| D2, D3, D4 | X, Y, Z STEP | LOW→HIGH her yükselen kenar = 1 mikro adım |
| D5, D6, D7 | X, Y, Z DIR | HIGH bir yön, LOW ters yön (`$3` ile terslenir) |
| D8 | EN (Enable) | **Active-LOW**: LOW motorları kilitler, HIGH serbest bırakır |
| D9, D10 | X, Y limit | Normalde HIGH, tetiklenince LOW |
| D11 | Spindle PWM | 0–5 V PWM çıkışı; spindle "açık" bilgisi de PWM ile birlikte gelir (S>0 = açık). Shield üzerinde **Z+ başlığına** denk gelir (`$30/$31` ile ölçeklenir) |
| D12 | **Z limit** | GRBL v1.1'de Z limit switch Shield'daki **SpnEn** pinine bağlanır |
| D13 | Spindle yön (M4) | v1.1h varsayılanında yön çıkışıdır. `config.h`'de `USE_SPINDLE_DIR_AS_ENABLE_PIN` tanımlıysa **enable** pini olur (Bölüm 20) |
| A0 | Reset/Abort | Normalde HIGH, LOW'a çekilince iptal |
| A1 | Feed Hold | Normalde HIGH, LOW'a çekilince duraklatma |
| A2 | Cycle Start/Resume | Normalde HIGH, LOW'a çekilince devam |
| A3 | Coolant | Aktifken HIGH; röle/MOSFET sürmek için |
| A4/A5 | A5 = Z-Probe | Normalde HIGH, prob teması LOW'a düşürür |

## Z limit ve spindle başlığı uyarısı

:::caution[Dikkat]
Shield üzerindeki **Z+ başlığı D11 (PWM)** ve **SpnEn pini D12 (Z limit)** olduğundan etiketler yanıltıcıdır. Z limit switch'inizi Z+ başlığına **bağlamayın**; iş mili PWM'i ise Z+ başlığına bağlanır.
:::
