// Yaşasın Balıklar - motor testi: sadece botlarla bölümleri oynatır.
// Çalıştır: node araclar/test-motor.js [bolum|tam] [botSayisi] [tekrar]
const Motor = require('../motor.js');
const arg = process.argv[2] || 'hepsi';
const n = +(process.argv[3] || 2);
const tekrar = +(process.argv[4] || 1);
const bolumler = arg === 'hepsi' ? [1, 2, 3, 4, 5] : arg === 'tam' ? ['tam'] : [+arg];
let hata = 0;
for (const b of bolumler) for (let k = 0; k < tekrar; k++) {
  const olay = {};
  let son = null, kirik = 0, sv = null;
  Motor.baslat(Array.from({ length: n }, (_, i) => ({ id: 'b' + i, ad: 'Bot' + i, bot: true, renk: i })), b === 'tam' ? { bolum: 1, tam: true } : { bolum: b }, {
    elle: true,
    herkese: m => {
      if (m.tip === 'o') { olay[m.o] = (olay[m.o] || 0) + 1; if (m.o === 'catlak') olay['c:' + m.neden] = (olay['c:' + m.neden] || 0) + 1; if (m.o === 'kirildi') { kirik++; console.log('  kırıldı:', m.neden, 'x', m.x, 'z', m.z, 't', Motor.durum.t.toFixed(1)); } if (m.o === 'bitti') { console.log(`  bölüm ${m.no} bitti: ${m.canli} balık, ${m.yildiz}★, ${m.sure}s, su ${m.su}`); if (m.sonBolum) son = m; } }
      if (m.tip === 'seviye') sv = m.no;
    },
  });
  let enUzak = 0, takildi = 0, sonS = 0, sonDegis = 0;
  for (let i = 0; i < 60 * 60 * 15 && !son; i++) {
    Motor.tik(1 / 60);
    const M = Motor.durum;
    if (i % 60 === 0 && M.faz === 'oyun' && M.t > 0) {
      const s = require('../dunya.js').yolBul(M.sv, M.f.x, M.f.z).s;
      if (s > sonS + 0.3) { sonS = s; sonDegis = M.t; }
      if (M.t - sonDegis > 25) { console.log(`  TAKILDI bölüm ${M.no} s=${s.toFixed(1)}/${M.sv.yolBoy.toFixed(1)} x=${M.f.x.toFixed(2)} z=${M.f.z.toFixed(2)} yaw=${M.f.yaw.toFixed(2)} su=${M.su.toFixed(2)} sag=${M.sag}`); takildi = 1; break; }
      if (M.no !== sv) { sonS = 0; }
    }
  }
  const M = Motor.durum;
  console.log(`Bölüm ${b} (${n} bot): ${son ? 'BİTTİ' : 'BİTMEDİ'} · kırılma ${kirik} · olaylar ${JSON.stringify(olay)}`);
  if (!son) hata = 1;
  void enUzak; void takildi; void M;
}
process.exit(hata);
