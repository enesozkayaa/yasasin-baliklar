// Yaşasın Balıklar - motor testi: sadece botlarla bölümleri oynatır.
// Çalıştır: node araclar/test-motor.js [bolum|hepsi|tam|insaat] [botSayisi] [tekrar]
const Motor = require('../motor.js');
const Dunya = require('../dunya.js');
const arg = process.argv[2] || 'hepsi';
const n = +(process.argv[3] || 2);
const tekrar = +(process.argv[4] || 1);
const bolumler = arg === 'hepsi' ? [1, 2, 3, 4, 5] : arg === 'tam' ? ['tam'] : arg === 'insaat' ? [6] : [+arg];
let hata = 0;
for (const b of bolumler) for (let k = 0; k < tekrar; k++) {
  const olay = {};
  let son = null, kirik = 0, sv = null;
  Motor.baslat(Array.from({ length: n }, (_, i) => ({ id: 'b' + i, ad: 'Bot' + i, bot: true, renk: i })), b === 'tam' ? { bolum: 1, tam: true } : { bolum: b }, {
    elle: true,
    herkese: m => {
      if (m.tip === 'o') {
        olay[m.o] = (olay[m.o] || 0) + 1;
        if (m.o === 'catlak') olay['c:' + m.neden] = (olay['c:' + m.neden] || 0) + 1;
        if (m.o === 'devrildi') { olay['d:' + m.neden] = (olay['d:' + m.neden] || 0) + m.adet; const M = Motor.durum; if (process.env.AYRINTI) console.log('   devrildi', m.neden, 'f', M.f.x.toFixed(2), M.f.z.toFixed(2), 'yc', M.tank.yc.toFixed(2), 'egim', M.tank.egim.toFixed(2), 'slot', M.slot.map(q => q.y.toFixed(2) + '/' + q.lift.toFixed(2)).join(' ')); }
        if (m.o === 'kontrol') console.log(`  kayıt: ${m.ad} t=${Motor.durum.t.toFixed(1)} bardak=${Motor.durum.baliklar.filter(x => !x.d).length} su=${Motor.durum.su.toFixed(2)}`);
        if (m.o === 'kirildi') { kirik++; console.log('  kırıldı:', m.neden, 'x', m.x, 'z', m.z, 'y', m.y, 't', Motor.durum.t.toFixed(1)); }
        if (m.o === 'hepsiGitti') console.log('  hepsi gitti, t', Motor.durum.t.toFixed(1));
        if (m.o === 'bitti') { console.log(`  bölüm ${m.no} bitti: ${m.canli}/${m.toplam}, ${m.yildiz}★, ${m.sure}s, su ${m.su}`); if (m.sonBolum) son = m; }
      }
      if (m.tip === 'seviye') sv = m.no;
    },
  });
  let sonS = 0, sonDegis = 0;
  for (let i = 0; i < 60 * 60 * 25 && !son; i++) {
    Motor.tik(1 / 60);
    const M = Motor.durum;
    if (i % 60 === 0 && M.faz === 'oyun' && M.t > 0) {
      const oy = M.slot.reduce((a, s) => a + s.y, 0) / M.slot.length;
      const s = Dunya.yolBul(M.sv, M.f.x, M.f.z, M.sv.mod === 'insaat' ? oy : undefined).s;
      if (s > sonS + 0.3) { sonS = s; sonDegis = M.t; }
      if (M.t < sonDegis) sonDegis = M.t;
      if (M.t - sonDegis > 25) { console.log(`  TAKILDI bölüm ${M.no} s=${s.toFixed(1)}/${M.sv.yolBoy.toFixed(1)} x=${M.f.x.toFixed(2)} z=${M.f.z.toFixed(2)} y=${oy.toFixed(2)} yaw=${M.f.yaw.toFixed(2)} su=${M.su.toFixed(2)} sag=${M.sag}`);
        const p = Dunya.yolNokta(M.sv, s + 2.2), dx = p.x - M.f.x, dz = p.z - M.f.z, L = Math.hypot(dx, dz);
        console.log('   hedef', p.x.toFixed(2), p.z.toFixed(2), 'rz', JSON.stringify(M.rz), 'slot', JSON.stringify(M.slot.map(q => [q.px.toFixed(2), q.pz.toFixed(2), q.y.toFixed(2), q.lift.toFixed(2)])), 'girdi', JSON.stringify(M.oyuncular.map(o => o.girdi)));
        for (const st of [0.05, 0.02]) console.log('   ileri', st, Motor._hata(M.f.x + dx / L * st, M.f.z + dz / L * st, M.f.yaw), 'don+', Motor._hata(M.f.x, M.f.z, M.f.yaw + 0.03), 'don-', Motor._hata(M.f.x, M.f.z, M.f.yaw - 0.03));
        break; }
      if (M.no !== sv) { sonS = 0; }
    }
  }
  console.log(`Bölüm ${b} (${n} bot): ${son ? 'BİTTİ' : 'BİTMEDİ'} · kırılma ${kirik} · olaylar ${JSON.stringify(olay)}`);
  if (!son) hata = 1;
}
process.exit(hata);
