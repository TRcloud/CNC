---
title: "Fiziksel Acil Durdurma (E-Stop)"
description: Arduino Uno + CNC Shield v3.0 + GRBL teknik rehberinin 22. bölümü.
draft: false
---

<div class="diagram-shell"><svg class="diagram" viewBox="0 0 760 280" role="img" aria-labelledby="e-title e-desc" xmlns="http://www.w3.org/2000/svg"><title id="e-title">Fiziksel E-Stop ana güç hattı</title><desc id="e-desc">NC, kilitli E-Stop ana güç kaynağının pozitif hattına seri bağlanır. Ayrı spindle beslemesi de uygun ikinci kontakla kesilir.</desc><rect class="component" x="28" y="75" width="164" height="90" rx="8"/><text x="55" y="111">Ana güç</text><text x="55" y="140">Kaynağı (+)</text><path class="wire power" d="M192 120 H280"/><rect class="component" x="280" y="68" width="200" height="104" rx="8"/><text x="302" y="105">E-Stop</text><text x="302" y="133">kilitli · NC kontak</text><text x="302" y="157">seri bağlantı</text><path class="wire power" d="M480 120 H565"/><rect class="node" x="565" y="75" width="165" height="90" rx="8"/><text x="587" y="111">CNC güç</text><text x="587" y="140">hattı (+)</text><text x="380" y="224" text-anchor="middle">Ayrı spindle kaynağı varsa ikinci kontak / kontaktörle o beslemeyi de kesin.</text><text x="380" y="255" text-anchor="middle">A0 yazılımsal abort, fiziksel güç kesmenin yerine geçmez.</text></svg></div>

A0 (Abort) yazılımsal bir durdurmadır; Arduino kilitlenir veya MOSFET kısa devre yaparsa spindle dönmeye devam edebilir.

- **Mantar tipi, kilitli E-Stop** düğmesini ana güç kaynağının (+) hattına **seri** bağlayın.
- Düğme **NC (normalde kapalı)** kontaklı olmalı ve akım değeri besleme akımınızın üstünde olmalıdır.
- Spindle **ayrı bir kaynaktan** besleniyorsa onu da kesmeli (iki kontaklı düğme veya ikinci bir kontaktör).
- Motor sürücü beslemesini keserseniz Arduino USB'den açık kalır; konum bilgisi kaybolur. Bu acil durumda kabul edilebilir, ancak sonrasında yeniden homing yapmanız gerekir.
- İsterseniz E-Stop ile birlikte A0'ı (Abort) da bağlayarak yazılımı da durdurun.
