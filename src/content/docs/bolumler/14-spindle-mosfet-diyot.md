---
title: "Spindle ve Röle Sürme Devresi (MOSFET & Diyot)"
description: Harici motor sürücüsü, PWM ve flyback diyot.
draft: false
---

## Spindle için MOSFET ve flyback diyot

<div class="diagram-shell"><svg class="diagram" viewBox="0 0 960 410" role="img" aria-labelledby="m-title m-desc" xmlns="http://www.w3.org/2000/svg"><title id="m-title">Spindle için MOSFET ve flyback diyot bağlantısı</title><desc id="m-desc">D11 PWM üzerinden 220 Ω ile Gate pinine; Gate ile GND arasına 10 kΩ pull-down. Motor eksi Drain pinine, Source güç kaynağı eksiye. Ortak GND. Diyot motorun iki ucu arasında; katot güç kaynağı artı tarafında.</desc><rect class="component" x="25" y="50" width="160" height="100" rx="8"/><text x="48" y="88">Arduino / Shield</text><text x="48" y="119">D11 PWM · GND</text><rect class="node" x="230" y="78" width="90" height="48" rx="5"/><text x="247" y="108">220 Ω</text><rect class="component" x="390" y="55" width="200" height="210" rx="8"/><text x="452" y="89">MOSFET</text><text x="407" y="108">Gate</text><text x="407" y="190">Drain</text><text x="407" y="245">Source</text><path class="wire signal" d="M185 98 H230 M320 102 H390 M320 102 V155 H350"/><rect class="node" x="250" y="155" width="100" height="42" rx="5"/><text x="270" y="182">10 kΩ</text><path class="wire" d="M320 197 V330 H500 M500 265 V330 M105 150 V330 H320"/><text x="365" y="356">GND ortak: Arduino GND ve güç kaynağı (-)</text><rect class="component" x="650" y="110" width="150" height="100" rx="8"/><text x="690" y="167">Spindle motor</text><path class="wire power" d="M620 130 H650 M620 130 V75 H650"/><text x="565" y="54">Güç kaynağı (+)</text><path class="wire danger-wire" d="M590 190 H650"/><text x="595" y="182">Drain</text><path class="wire power" d="M800 130 H850"/><rect class="node" x="850" y="108" width="75" height="44" rx="4"/><text x="861" y="127">Diyot</text><text x="860" y="145">K (+)</text><path class="wire power" d="M925 130 V190 H800"/><text x="927" y="185">A</text><path class="wire" d="M500 265 V330"/><text x="385" y="390" text-anchor="middle">Motor (-) → Drain · Source → güç kaynağı (-) · Diyot motora paralel, katot (+) tarafında.</text></svg></div>

Arduino pinleri en fazla 20–40 mA verir; spindle veya röle bobinini doğrudan bağlamak işlemciyi yakar.

- **MOSFET:** Logic-level, örn. IRLZ44N veya IRL540N (standart IRF serisi 5 V'ta tam açılmaz).
- **Bağlantı:** D11 → 220 Ω → Gate; Gate ile GND arasına 10 kΩ pull-down; motor (-) → Drain; Source → güç kaynağı (-).
- **Ortak GND:** Arduino GND ile spindle güç kaynağı GND'si **ortak** olmalıdır (aksi halde PWM çalışmaz).
- **Flyback diyot:** Motora paralel, ters yönlü (katot + tarafa) diyot. Büyük akımlı motorlarda 1N4007 yerine daha yüksek akımlı Schottky (örn. SB560/MBR1060 sınıfı) ve MOSFET'e soğutucu kullanın.
- **Giriş güvenliği:** Reset/yükleme sırasında PWM veya MOSFET Gate hattı boşta kalmamalıdır. Motor sürücünüzün devresine uygun pull-down kullanın ve enerjiyi vermeden çıkışın kapalı kaldığını doğrulayın.
- **Not:** v1.1h varsayılanında spindle "aç/kapa" bilgisi ayrı bir pinde değil, D11 PWM'inin kendisindedir (S>0 = açık). Röle için ayrı enable pini gerekiyorsa `config.h`'de `USE_SPINDLE_DIR_AS_ENABLE_PIN` ile D13'ü enable yapın (Bölüm 20).
