---
title: "Motorsuz Güvenlik ve Test Prosedürü"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 6. bölümü.
draft: false
---

1. **Kısa devre kontrolü:** Multimetre buzzer modunda mavi klemensin +/- uçları arasında süreklilik olmamalı. 5V–GND arasında kondansatör şarjı kaynaklı kısa bip normaldir, sürekli ötmemeli.
2. **Arduino tekil testi:** Shield takılı değilken USB ile bağlayın, CH340/16U2 portunu görün, GRBL yükleyin, 115200 baud'da `Grbl 1.1h` mesajını doğrulayın.
3. **Jumper ve sürücü montajı (güç kesikken):** M0–M2 jumper'larını ayarlayın, sürücüleri **pin isimlerine göre** takın.
4. **Yüksüz Vref ayarı:** Motorlar takılı değilken klemense 12–24 V verin, Vref'i ayarlayın.
5. **Motorları takın (güç kesikken)**, sonra enerji verip düşük hızda jog deneyin.
6. **Havada kuru çalıştırma:** İlk G-Code'u Z yukarıdayken, uç takılı değilken çalıştırın.
