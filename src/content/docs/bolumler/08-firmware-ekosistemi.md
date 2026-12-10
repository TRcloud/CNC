---
title: "Firmware Ekosistemi: Neden GRBL v1.1h?"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 8. bölümü.
draft: false
---

Arduino Uno (ATmega328P) 8-bit, 16 MHz, 32 KB Flash / 2 KB RAM'dir. Her CNC firmware'i bu kartta çalışmaz.

| Firmware | Durum | Neden |
|---|---|---|
| GRBL v1.1h | **Kullanılır** | ATmega328P için optimize; limit, probe, spindle PWM destekli |
| Marlin | Kullanılmaz | 3D yazıcı odaklı; Uno belleğine ve Shield pin yapısına uymaz |
| Mach3/Mach4 | Kullanılmaz | Paralel port / özel hareket kartı gerektirir |
| LinuxCNC | Kullanılmaz | Gerçek zamanlı Linux + paralel port/Mesa kartı gerektirir |
| FluidNC / grblHAL | Kullanılmaz | ESP32/STM32 gibi 32-bit işlemciler içindir |
