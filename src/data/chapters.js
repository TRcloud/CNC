// Rehber bölümlerinin tek kaynağı: kenar çubuğu (astro.config.mjs) ve Atölye bölüm bağlantıları bunu kullanır.
export const chapters = [
  { n: '01', slug: 'donanim-kurulumu', label: '1. Donanım Kurulumu' },
  { n: '02', slug: 'a4988-vref-akim-sinirlama', label: '2. A4988 Vref' },
  { n: '03', slug: 'mikro-adim-jumper-ayarlari', label: '3. Mikro Adım' },
  { n: '04', slug: 'cnc-shield-pinout-lojik-yapi', label: '4. CNC Shield pinout' },
  { n: '05', slug: 'grbl-yukleme-ve-ayarlar', label: '5. GRBL Yükleme ve Ayarlar' },
  { n: '06', slug: 'motorsuz-guvenlik-test', label: '6. Motorsuz Güvenlik ve Test' },
  { n: '07', slug: 'z-probe-candle-height-map', label: '7. Z-Probe' },
  { n: '08', slug: 'firmware-ekosistemi', label: '8. Firmware Ekosistemi' },
  { n: '09', slug: 'g-code-gonderici-yazilimlar', label: '9. G-Code Gönderici Yazılımlar' },
  { n: '10', slug: 'cad-cam-yazilimlari', label: '10. Tasarım (CAD) ve CAM' },
  { n: '11', slug: 'ilk-calistirma-kalibrasyon', label: '11. İlk Çalıştırma ve Kalibrasyon' },
  { n: '12', slug: 'usb-seri-ve-baud', label: '12. USB-Seri ve Baud' },
  { n: '13', slug: 'emi-limit-switch', label: '13. EMI ve Limit Switch' },
  { n: '14', slug: 'spindle-mosfet-diyot', label: '14. Spindle ve PWM' },
  { n: '15', slug: 'induktif-kapasitif-sensor', label: '15. Sensör Bağlantısı' },
  { n: '16', slug: 'grbl-alarm-hata-durum-kodlari', label: '16. Alarm ve Hata Kodları' },
  { n: '17', slug: 'belirtiye-gore-sorun-giderme', label: '17. Belirtiye Göre Sorun Giderme' },
  { n: '18', slug: 'kazima-parametreleri', label: '18. Kazıma Parametreleri' },
  { n: '19', slug: 'pcb-kazima-is-akisi', label: '19. PCB Kazıma İş Akışı' },
  { n: '20', slug: 'firmware-derleme-ayarlari', label: '20. Firmware Derleme Ayarları' },
  { n: '21', slug: 'mekanik-gonye-spindle-backlash', label: '21. Mekanik Ayarlar' },
  { n: '22', slug: 'fiziksel-acil-durdurma', label: '22. Fiziksel Acil Durdurma' },
  { n: '24', slug: 'offline-kontrolcu-bluetooth', label: '24. Offline Kontrolcü ve Bluetooth' },
  { n: '25', slug: 'ek-guvenlik-atolye-notlari', label: '25. Ek Güvenlik ve Atölye Notları' },
  { n: '26', slug: 'kaynaklar', label: '26. Kaynaklar' },
];

export const chapterUrl = (n) => {
  const chapter = chapters.find((item) => item.n === String(n).padStart(2, '0'));
  return chapter ? `/bolumler/${chapter.n}-${chapter.slug}/` : null;
};
