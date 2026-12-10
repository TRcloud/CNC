---
title: "Offline Kontrolcü ve Bluetooth (HC-05/HC-06)"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 24. bölümü.
draft: false
---

- Arduino'nun D0 (RX) / D1 (TX) pinlerini CH340/16U2 ile paylaşır; offline kontrolcü veya Bluetooth takılıyken **USB'yi bilgisayara bağlamayın**.
- HC-05/HC-06 varsayılan baud hızı genelde **9600**'dür; GRBL ile 115200'e ayarlanmalıdır (AT komutlarıyla).
- Arduino TX (5 V) → HC-05 RX (3,3 V) için direnç bölücü kullanın (örn. 1 kΩ + 2 kΩ).
