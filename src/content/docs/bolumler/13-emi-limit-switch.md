---
title: "EMI (Elektromanyetik Parazit) ve Yanlış Tetikleme"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 13. bölümü.
draft: false
---

<div class="diagram-shell"><svg class="diagram" viewBox="0 0 850 300" role="img" aria-labelledby="n-title n-desc" xmlns="http://www.w3.org/2000/svg"><title id="n-title">NC limit switch seri bağlantısı</title><desc id="n-desc">D9, D10 veya D12 girişinden GND tarafına giden normalde kapalı seri switchler; $5=1.</desc><text x="28" y="42">GRBL giriş · NC seri zincir</text><rect class="node" x="28" y="105" width="145" height="58" rx="6"/><text x="43" y="139">D9 / D10 / D12</text><path class="wire signal" d="M173 134 H225 M690 134 H810"/><rect class="component" x="225" y="105" width="140" height="58" rx="6"/><rect class="component" x="390" y="105" width="140" height="58" rx="6"/><rect class="component" x="555" y="105" width="135" height="58" rx="6"/><path class="wire" d="M225 134 H365 M365 134 H390 M530 134 H555 M690 134 H710"/><text x="260" y="140">Limit 1 · NC</text><text x="425" y="140">Limit 2 · NC</text><text x="575" y="140">Limit ... · NC</text><text x="740" y="119">GND</text><text x="425" y="220" text-anchor="middle">$5=1 · Switchleri normalde kapalı ve seri bağlayın.</text></svg></div>

Fırçalı DC spindle ve step kabloları EMI üretir; bu da limit hatlarına sızıp `ALARM:1` verdirebilir.

- **RC filtre:** Her limit pini (D9, D10, D12) ile GND arasına 100 nF (104) seramik kondansatör; ayrıca 5 V ile sinyal arasına 10 kΩ pull-up eklenebilir.
- **Ekranlı kablo:** Limit kablolarında folyo/örgü ekranlı kablo; ekranı yalnızca kontrol kutusu tarafında tek noktadan GND'ye bağlayın.
- **NC bağlantı:** Switch'leri normalde kapalı (NC) ve seri bağlayın, `$5=1` yapın.
- **Kaynakta bastırma:** Fırçalı spindle uçlarına paralel 100 nF seramik kondansatör (mümkünse motor gövdesine 2 × 100 nF) ekleyin.
