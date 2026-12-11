// =============================================================
// Yaşasın Balıklar - oyun motoru (sadece oda sahibinde / tek kişilik oyunda çalışır)
// Akvaryum, taşıyıcılar, su, balıklar, kediler, martılar, kalabalık ve botlar burada hesaplanır.
// Taşıyıcılar akvaryumu tutan sabit bir "kalıp" oluşturur: herkesin yürüme isteğinin ortalaması
// akvaryumu kaydırır, zıt yönlere çeken ikili onu döndürür. Ellerin yüksekliği akvaryumu eğer.
// =============================================================

const Motor = (() => {
  const D = typeof Dunya !== 'undefined' ? Dunya : require('./dunya.js');
  const TANK = { L: 1.9, W: 0.95, H: 0.85 };
  const KOL = 1.1, TUTAMAK = 0.15;          // el yüksekliği (yerden) ve elin akvaryum merkezinden yüksekliği
  const VMAX = 2.0, IVME = 1.6, DONMAX = 1.0, DONIVME = 2.2;
  const KALDIR = 0.5;                       // en fazla bu kadar kaldır / indir (metre)
  const DUSME_ACI = 0.52;                   // ~30 derece: akvaryum kayar düşer
  const SU_DERIN = 0.55;                    // dolu akvaryumda su derinliği
  const G = 9.81;
  const BALIKLAR = [
    { ad: 'Paşa', tur: 'japon' }, { ad: 'Limon', tur: 'sari' }, { ad: 'Bulut', tur: 'melek' },
    { ad: 'Tarçın', tur: 'palyaco' }, { ad: 'Minnoş', tur: 'beta' },
  ];
  const SLOTLAR = {
    1: [[0, 1.25]],
    2: [[0, 1.25], [0, -1.25]],
    3: [[0, 1.25], [-0.45, -1.25], [0.45, -1.25]],
    4: [[-0.45, 1.25], [0.45, 1.25], [-0.45, -1.25], [0.45, -1.25]],
  };
  const GERI_SAYIM = 3;
  let M = null, cikisFn = null, sayac = null, isci = null;
  const yay = m => cikisFn && cikisFn.herkese(m);
  const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const sinir = (v, a, b) => Math.max(a, Math.min(b, v));
  const aciFark = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  // ---------- Başlat / durdur ----------
  // oyuncular: [{id, ad, bot, renk}] (en fazla 4) · ayar: {bolum: 1..5, tam: bool}
  function baslat(oyuncular, ayar, cikis) {
    durdur();
    cikisFn = cikis;
    M = {
      ayar: { bolum: 1, tam: false, ...ayar },
      oyuncular: oyuncular.slice(0, 4).map((o, no) => ({ ...o, no, cikti: false })),
      sonuclar: [], baslangicT: 0, toplamSure: 0,
      baliklar: BALIKLAR.map(b => ({ ...b, can: 1, d: 0 })), su: 1,
    };
    M.oyuncular.forEach(o => { o.girdi = { vx: 0, vz: 0, l: 0 }; o.pistT = 0; });
    seviyeBaslat(M.ayar.bolum, false);
    if (!cikis.elle) {
      let son = Date.now();
      const adimla = () => { const s = Date.now(), dt = Math.min(0.25, (s - son) / 1000); son = s; if (dt <= 0) return; for (let k = Math.ceil(dt / (1 / 60)), i = 0; i < k; i++) tik(dt / k); };
      try {
        const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 16);'], { type: 'text/javascript' }));
        isci = new Worker(url); URL.revokeObjectURL(url);
        isci.onmessage = adimla;
      } catch (e) { isci = null; sayac = setInterval(adimla, 16); }
    }
  }
  function durdur() { clearInterval(sayac); sayac = null; if (isci) { isci.terminate(); isci = null; } M = null; }

  function seviyeBaslat(no, tekrar) {
    const sv = D.kur(no);
    // tam teslimatta balıklar ve su bölümden bölüme taşınır; tekrar edilince bölüm başındaki hal geri gelir
    if (tekrar && M.basKayit) { M.baliklar = M.basKayit.baliklar.map(b => ({ ...b })); M.su = M.basKayit.su; }
    else if (!M.ayar.tam || no === M.ayar.bolum && !M.sonuclar.length) { M.baliklar = BALIKLAR.map(b => ({ ...b, can: 1, d: 0 })); M.su = 1; }
    M.basKayit = { baliklar: M.baliklar.map(b => ({ ...b })), su: M.su };
    const n = M.oyuncular.length;
    Object.assign(M, {
      no, sv, t: -GERI_SAYIM, faz: 'oyun', fazT: 0, sag: 100,
      f: { x: sv.bas.x, z: sv.bas.z, yaw: sv.bas.yaw, vx: 0, vz: 0, w: 0, pvx: 0, pvz: 0, hiz: 0 },
      slot: SLOTLAR[n].map(([lx, lz]) => ({ lx, lz })),
      tank: { yc: 0, pitch: 0, roll: 0, egim: 0, dusT: 0 },
      sl: { x: 0, z: 0, vx: 0, vz: 0 },
      dokulT: 0, dolT: 0, carpT: 0, surtT: 0, sonCarpma: -9,
      hare: sv.hareketli.map((h, i) => ({ i, x: h.yol[0][0], z: h.yol[0][1], yaw: 0, hedef: 1, bekle: 0, dur: 0, vurT: {} })),
      kedi: sv.kediler.map(k => ({ ...k, hx: k.x, hz: k.z, yaw: Math.random() * 6, dur: 'uyu', T: 0, bekle: 0 })),
      marti: sv.martilar.map((m, i) => ({ cx: m.x, cz: m.z, x: m.x, y: 6, z: m.z, aci: i * 2, yaw: 0, dur: 'tur', T: rnd(6, 11) })),
      karpuz: [], kpT: sv.karpuz.map(k => rnd(0.5, k.aralik)), kpId: 1,
      yolS: 0, botDur: 0, botBekle: 0, botCesme: null, botOn: 1, botSikis: 0, botGeri: 0,
    });
    M.oyuncular.forEach((o, i) => {
      const s = M.slot[i];
      const [wx, wz] = dunyaNok(M.f, s.lx, s.lz);
      s.y = D.zemin(sv, wx, wz, 0) ?? 0; s.lift = 0; s.stun = 0; s.botLift = 0; s.adim = 0;
      o.girdi = { vx: 0, vz: 0, l: 0 };
    });
    yukseklikler(0);
    yay({ tip: 'seviye', no, tekrar: !!tekrar, oyuncular: M.oyuncular.map(o => ({ no: o.no, id: o.id, ad: o.ad, bot: !!o.bot, renk: o.renk })), ayar: M.ayar, baliklar: M.baliklar.map(b => ({ ad: b.ad, tur: b.tur })), slot: M.slot.map(s => [s.lx, s.lz]) });
  }

  // ---------- Geometri yardımcıları ----------
  function dunyaNok(f, lx, lz, yaw = f.yaw, x = f.x, z = f.z) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return [x + lx * c + lz * s, z - lx * s + lz * c];
  }
  function tankNoktalari(x, z, yaw) {
    const L = TANK.L / 2 - 0.02, W = TANK.W / 2 - 0.02, l = [];
    for (const [a, b] of [[-W, -L], [W, -L], [-W, L], [W, L], [0, -L], [0, L], [-W, 0], [W, 0]]) l.push([...dunyaNok(null, a, b, yaw, x, z), a, b]);
    return l;
  }
  // tankın tabanının (lx, lz) noktasındaki yüksekliği
  const tabanY = (lx, lz) => M.tank.yc - TANK.H / 2 + Math.tan(M.tank.roll) * lx + Math.tan(M.tank.pitch) * lz;

  // Bu konumda kalıp geçerli mi? → null | 'oyuncu' | 'tank'
  function konumHatasi(x, z, yaw) {
    const sv = M.sv;
    for (let i = 0; i < M.slot.length; i++) {
      const s = M.slot[i];
      const [px, pz] = dunyaNok(null, s.lx, s.lz, yaw, x, z);
      for (const [ox, oz] of [[0, 0], [0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]]) if (!D.icinde(sv, px + ox, pz + oz)) return 'oyuncu';
      const g = D.zemin(sv, px, pz, M.t);
      if (g === null || g - s.y > 0.42) return 'oyuncu';
      for (const E of sv.engeller) {
        if (px > E.x0 - 0.26 && px < E.x1 + 0.26 && pz > E.z0 - 0.26 && pz < E.z1 + 0.26 && D.engelUst(sv, E, M.t) > g + 0.3) return 'oyuncu';
      }
    }
    for (const [tx, tz, lx, lz] of tankNoktalari(x, z, yaw)) {
      if (!D.icinde(sv, tx, tz)) return 'tank';
      const alt = tabanY(lx, lz);
      for (const E of sv.engeller) if (tx > E.x0 && tx < E.x1 && tz > E.z0 && tz < E.z1 && D.engelUst(sv, E, M.t) > alt + 0.02) return 'tank';
    }
    // küçük engeller tankın örnek noktalarının arasından kaçmasın: engelin köşeleri tankın içinde mi?
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const E of sv.engeller) {
      if (Math.abs((E.x0 + E.x1) / 2 - x) > 3 || Math.abs((E.z0 + E.z1) / 2 - z) > 3) continue;
      for (const [ex, ez] of [[E.x0, E.z0], [E.x1, E.z0], [E.x0, E.z1], [E.x1, E.z1], [(E.x0 + E.x1) / 2, (E.z0 + E.z1) / 2]]) {
        const dx = ex - x, dz = ez - z, lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) < TANK.W / 2 && Math.abs(lz) < TANK.L / 2 && D.engelUst(sv, E, M.t) > tabanY(lx, lz) + 0.02) return 'tank';
      }
    }
    return null;
  }

  // ---------- Girdi ----------
  // m: {tip:'g', v:[vx,vz] (dünya, en fazla 1), l: -1|0|1} · {tip:'pist'}
  function girdi(id, m) {
    if (!M) return;
    const o = M.oyuncular.find(x => x.id === id && !x.bot);
    if (!o || !m) return;
    if (m.tip === 'g' && Array.isArray(m.v)) {
      let vx = +m.v[0] || 0, vz = +m.v[1] || 0; const L = Math.hypot(vx, vz); if (L > 1) { vx /= L; vz /= L; }
      o.girdi = { vx, vz, l: sinir(Math.round(+m.l || 0), -1, 1) };
    } else if (m.tip === 'pist') pist(o.no);
  }
  function cikis(id) {
    if (!M) return;
    const o = M.oyuncular.find(x => x.id === id);
    if (o && !o.bot) { o.bot = true; o.cikti = true; yay({ tip: 'o', o: 'cikti', no: o.no }); }
  }

  // Pişt! Kedileri ve martıları kovalar
  function pist(no) {
    if (M.faz !== 'oyun' || M.t < 0) return;
    const o = M.oyuncular[no];
    if (o.pistT > M.t) return;
    o.pistT = M.t + 1.2;
    const [px, pz] = dunyaNok(M.f, M.slot[no].lx, M.slot[no].lz);
    let kovdu = false;
    M.kedi.forEach(k => { if ((k.dur === 'gel' || k.dur === 'pati') && Math.hypot(k.x - px, k.z - pz) < 5.5) { k.dur = 'kac'; k.T = 6; kovdu = true; } });
    M.marti.forEach(m => { if (m.dur === 'dal' && Math.hypot(m.x - px, m.z - pz) < 7) { m.dur = 'kac'; m.T = 4; kovdu = true; } });
    yay({ tip: 'o', o: 'pist', no, kovdu });
  }

  // ---------- Botlar ----------
  function botlar(dt) {
    const insanlar = M.oyuncular.filter(o => !o.bot);
    const n = M.slot.length;
    let istekX = 0, istekZ = 0, istekW = 0, botVar = false;
    const aktif = insanlar.filter(o => M.slot[o.no].stun <= 0 && Math.hypot(o.girdi.vx, o.girdi.vz) > 0.1);
    let hedefV = null, hizliHiz = 0;
    if (insanlar.length) {
      // insanlara uy: onların ortalama isteğini kopyala, akvaryumu gidilen yöne çevir
      if (aktif.length) {
        aktif.forEach(o => { istekX += o.girdi.vx; istekZ += o.girdi.vz; });
        hedefV = [istekX / aktif.length, istekZ / aktif.length];
      }
    } else {
      // hepsi bot: yolu takip et
      const yb = D.yolBul(M.sv, M.f.x, M.f.z);
      M.yolS = yb.s;
      const ileri = D.yolNokta(M.sv, yb.s + 2.2);
      let dx = ileri.x - M.f.x, dz = ileri.z - M.f.z; const L = Math.hypot(dx, dz) || 1;
      let hiz = 0.7;
      const rel = Math.max(Math.abs(M.sl.z - M.tank.pitch), Math.abs(M.sl.x - M.tank.roll));
      if (rel > 0.14) hiz *= 0.5;
      if (M.botDur > 0) { M.botDur -= dt; hiz = 0; }
      // önde hareketli engel varsa bekle
      // (şimdiki ve 1.3 sn sonraki konumu, akvaryumun önündeki 3.5 m'lik şeride giriyor mu?)
      const ux = dx / L, uz = dz / L;
      const seritte = (x, z, r) => { const px = x - M.f.x, pz = z - M.f.z, a = px * ux + pz * uz, y = Math.abs(-px * uz + pz * ux); return a > -0.5 && a < 3.8 && y < r + 0.8; };
      if (M.hare.some((h, i) => { const r = M.sv.hareketli[i].r; return seritte(h.x, h.z, r) || seritte(h.x + (h.vx || 0) * 1.3, h.z + (h.vz || 0) * 1.3, r); }) && M.botBekle < 7) { hiz = 0; M.botBekle += dt; }
      else if (hiz > 0) M.botBekle = Math.max(0, M.botBekle - dt * 0.5);
      // çeşme yakınsa doldur
      const ces = M.sv.cesmeler.find(c => Math.hypot(c.x - M.f.x, c.z - M.f.z) < 3.0);
      if (ces && M.su < 0.97 && M.botCesme !== ces) { hiz = 0; if (M.su > 0.95) M.botCesme = ces; }
      hedefV = [dx / L * hiz, dz / L * hiz];
      // sıkıştıysa biraz geri çekil, sonra tekrar dene
      if (hiz > 0 && M.f.hiz < 0.05) M.botSikis += dt; else M.botSikis = 0;
      if (M.botSikis > 1.5) { M.botGeri = 0.9; M.botSikis = 0; }
      if (M.botGeri > 0) { M.botGeri -= dt; hedefV = [-dx / L * 0.5, -dz / L * 0.5]; }
      const yonP = D.yolNokta(M.sv, yb.s + 1.4);
      M.botYaw = Math.atan2(yonP.tx, yonP.tz);
    }
    M.oyuncular.forEach(o => {
      const s = M.slot[o.no];
      if (!o.bot) return;
      botVar = true;
      if (!hedefV) { o.girdi = { vx: 0, vz: 0, w: 0 }; return; }
      // akvaryumun uzun kenarını gidiş yönüne çevir (ön ya da arka fark etmez)
      let hedefYaw = M.botYaw;
      if (insanlar.length) hedefYaw = Math.hypot(hedefV[0], hedefV[1]) > 0.25 ? Math.atan2(hedefV[0], hedefV[1]) : M.f.yaw;
      // hangi uç önde gidiyor? (ani ters dönmeyi önlemek için ancak çok ters kalırsa değiştir)
      if (Math.abs(aciFark(hedefYaw - M.f.yaw + (M.botOn < 0 ? Math.PI : 0))) > 2.2) M.botOn = -(M.botOn || 1);
      const fark = aciFark(hedefYaw - M.f.yaw + (M.botOn < 0 ? Math.PI : 0));
      const hata = insanlar.length ? 1 : 1;
      o.girdi = { vx: hedefV[0] * hata, vz: hedefV[1] * hata, w: sinir(fark * 1.8, -0.9, 0.9) };
      // pişt: kedi / martı yaklaşırsa (biraz gecikmeyle)
      const [px, pz] = dunyaNok(M.f, s.lx, s.lz);
      const tehlike = M.kedi.some(k => (k.dur === 'gel' || k.dur === 'pati') && Math.hypot(k.x - px, k.z - pz) < 3.6) ||
        M.marti.some(m => m.dur === 'dal' && Math.hypot(m.x - px, m.z - pz) < 5 && m.y < 4.2);
      if (tehlike && Math.random() < dt * 0.9) pist(o.no);
    });
    void botVar; void n; void hizliHiz;
  }
  // botlar akvaryumu düz tutmaya çalışır
  function botKaldir(dt) {
    const ort = M.slot.reduce((a, s) => a + s.y + (s.stun > 0 ? -0.45 : 0), 0) / M.slot.length;
    const insanVar = M.oyuncular.some(o => !o.bot);
    // insanların ortalama kaldırma payını da hesaba kat
    let insanEk = 0, ni = 0;
    M.oyuncular.forEach(o => { if (!o.bot) { insanEk += M.slot[o.no].lift; ni++; } });
    insanEk = ni ? insanEk / ni : 0;
    M.oyuncular.forEach(o => {
      if (!o.bot) return;
      const s = M.slot[o.no];
      const hedef = sinir(ort - s.y + (insanVar ? insanEk * 0.5 : 0), -KALDIR, KALDIR);
      s.lift += sinir(hedef - s.lift, -0.9 * dt, 0.9 * dt);
    });
  }

  // ---------- Kalıbı yürüt ----------
  function yuru(dt) {
    const f = M.f, n = M.slot.length;
    let Vx = 0, Vz = 0, W = 0, R2 = 0, botW = 0;
    // zemin hız çarpanı (merdiven / rampa yavaşlatır)
    let hk = 1;
    M.slot.forEach(s => {
      const [px, pz] = dunyaNok(f, s.lx, s.lz);
      const p = D.zeminTuru(M.sv, px, pz);
      if (p?.tip === 'merd') hk = Math.min(hk, 0.55); else if (p?.tip === 'rampa') hk = Math.min(hk, 0.8);
    });
    M.oyuncular.forEach(o => {
      const s = M.slot[o.no];
      let vx = o.girdi.vx || 0, vz = o.girdi.vz || 0;
      if (s.stun > 0) vx = vz = 0;
      vx *= VMAX * hk; vz *= VMAX * hk;
      Vx += vx; Vz += vz;
      const c = Math.cos(f.yaw), sn = Math.sin(f.yaw);
      const rx = s.lx * c + s.lz * sn, rz = -s.lx * sn + s.lz * c;
      W += rz * vx - rx * vz; R2 += rx * rx + rz * rz;
      if (o.bot) botW += (o.girdi.w || 0);
    });
    Vx /= n; Vz /= n;
    W = (R2 > 0.01 ? W / R2 : 0) + botW / n;
    // gemide güverte eğimi taşıyıcıları yana kaydırır
    if (M.sv.gemi && D.zeminTuru(M.sv, f.x, f.z)?.gemi) {
      const g = D.gemiEgim(M.t);
      Vx -= g.sx * 4; Vz -= g.sz * 4;
    }
    W = sinir(W, -DONMAX, DONMAX);
    f.pvx = f.vx; f.pvz = f.vz;
    const dvx = Vx - f.vx, dvz = Vz - f.vz, dv = Math.hypot(dvx, dvz), maxDv = IVME * dt;
    if (dv > maxDv) { f.vx += dvx / dv * maxDv; f.vz += dvz / dv * maxDv; } else { f.vx = Vx; f.vz = Vz; }
    f.w += sinir(W - f.w, -DONIVME * dt, DONIVME * dt);
    const hizOnce = Math.hypot(f.vx, f.vz);
    const dx = f.vx * dt, dz = f.vz * dt, dy = f.w * dt;
    if (konumHatasi(f.x, f.z, f.yaw)) { f.x += dx; f.z += dz; f.yaw += dy; return; }   // zaten sıkışmışsa serbest bırak
    // engelin kenarından kayabilmek için gidiş yönüne dik küçük kaymaları da dene (istek yönüne göre)
    const iL = Math.hypot(Vx, Vz), kay = Math.min(0.02, iL * dt * 0.6);
    const px = iL > 0.05 ? -Vz / iL * kay : 0, pz = iL > 0.05 ? Vx / iL * kay : 0, ix = iL > 0.05 ? Vx / iL * kay : 0, iz = iL > 0.05 ? Vz / iL * kay : 0;
    const denemeler = [[dx, dz, dy], [dx, dz, 0], [0, 0, dy], [dx, 0, dy * 0.5], [0, dz, dy * 0.5], [dx, 0, 0], [0, dz, 0],
      [ix * 0.5 + px, iz * 0.5 + pz, 0], [ix * 0.5 - px, iz * 0.5 - pz, 0], [px, pz, dy * 0.5], [-px, -pz, dy * 0.5], [px, pz, 0], [-px, -pz, 0]];
    let ilkHata = null;
    for (let i = 0; i < denemeler.length; i++) {
      const [a, b, c] = denemeler[i];
      if (!a && !b && !c) continue;
      const h = konumHatasi(f.x + a, f.z + b, f.yaw + c);
      if (i === 0) ilkHata = h;
      if (!h) {
        f.x += a; f.z += b; f.yaw += c;
        if (i < 7) { if (!a) f.vx *= 0.3; if (!b) f.vz *= 0.3; if (!c) f.w *= 0.3; } else { f.vx *= 0.5; f.vz *= 0.5; }
        if (i > 0 && ilkHata === 'tank') carpma(hizOnce, i > 2);
        return;
      }
    }
    // hiç kımıldayamadı
    if (ilkHata === 'tank') carpma(hizOnce, true);
    f.vx *= 0.2; f.vz *= 0.2; f.w *= 0.2;
  }
  function carpma(hiz, sert) {
    if (M.t - M.sonCarpma < 0.6) return;
    if (hiz < 0.9) { if (sert && hiz > 0.35) { M.sonCarpma = M.t; yay({ tip: 'o', o: 'tik' }); } return; }
    M.sonCarpma = M.t;
    const hasar = Math.round((hiz - 0.7) * 26);
    hasarVer(hasar, 'carpti');
    M.sl.vz += rnd(-1, 1) * hiz * 0.8; M.sl.vx += rnd(-1, 1) * hiz * 0.8;
  }
  function hasarVer(h, neden) {
    if (M.faz !== 'oyun') return;
    M.sag = Math.max(0, M.sag - h);
    yay({ tip: 'o', o: 'catlak', sag: M.sag, neden });
    if (M.sag <= 0) kirildi('Cam çok darbe aldı ve kırıldı!');
  }

  // ---------- Yükseklik ve eğim ----------
  function yukseklikler(dt) {
    const f = M.f;
    M.slot.forEach((s, i) => {
      const [px, pz] = dunyaNok(f, s.lx, s.lz);
      const g = D.zemin(M.sv, px, pz, M.t);
      if (g !== null) s.y = dt ? s.y + (g - s.y) * Math.min(1, dt * 12) : g;
      const o = M.oyuncular[i];
      if (dt && !o.bot) {
        const l = o.girdi.l || 0;
        if (l) s.lift = sinir(s.lift + l * 1.1 * dt, -KALDIR, KALDIR);
        else s.lift -= sinir(s.lift, -0.55 * dt, 0.55 * dt);
      }
      s.el = s.y + KOL + s.lift + (s.stun > 0 ? -0.45 : 0);
      s.px = px; s.pz = pz;
    });
    // en küçük kareler düzlemi: el = a + b*lx + c*lz
    const n = M.slot.length;
    let sx = 0, sz = 0, sh = 0;
    M.slot.forEach(s => { sx += s.lx; sz += s.lz; sh += s.el; });
    const mx = sx / n, mz = sz / n, mh = sh / n;
    let xx = 0, zz = 0, xz = 0, xh = 0, zh = 0;
    M.slot.forEach(s => { const a = s.lx - mx, b = s.lz - mz, h = s.el - mh; xx += a * a; zz += b * b; xz += a * b; xh += a * h; zh += b * h; });
    let b = 0, c = 0;
    const det = xx * zz - xz * xz;
    if (xx > 0.01 && Math.abs(det) > 1e-6) { b = (xh * zz - zh * xz) / det; c = (zh * xx - xh * xz) / det; }
    else if (zz > 0.01) c = zh / zz;
    const a = mh - b * mx - c * mz;
    M.tank.yc = a - TUTAMAK;
    M.tank.roll = Math.atan(b);
    M.tank.pitch = Math.atan(c);
    M.tank.egim = Math.atan(Math.hypot(b, c));
  }

  // ---------- Su ve balıklar ----------
  function su(dt) {
    const f = M.f, sl = M.sl;
    const ax = (f.vx - f.pvx) / dt, az = (f.vz - f.pvz) / dt;
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
    const alx = ax * c - az * s, alz = ax * s + az * c;
    // su yüzeyinin dünyaya göre eğimi: ivmeye göre arkaya yığılır, yay gibi salınır
    const w = 2 * Math.PI * 0.85, zeta = 0.22;
    const tx = -alx / G, tz = -alz / G;
    sl.vx += (w * w * (tx - sl.x) - 2 * zeta * w * sl.vx) * dt;
    sl.vz += (w * w * (tz - sl.z) - 2 * zeta * w * sl.vz) * dt;
    // parke taşında yürürken çalkantı
    const hiz = Math.hypot(f.vx, f.vz);
    const zt = D.zeminTuru(M.sv, f.x, f.z);
    if (hiz > 0.4 && zt && (zt.zem === 'parke' || zt.tip === 'merd')) { sl.vx += rnd(-1, 1) * hiz * 0.9 * dt * 6; sl.vz += rnd(-1, 1) * hiz * 0.9 * dt * 6; }
    sl.x = sinir(sl.x + sl.vx * dt, -0.7, 0.7); sl.z = sinir(sl.z + sl.vz * dt, -0.7, 0.7);
    // taşma: su kenardan yukarı çıkarsa dökülür
    const relZ = sl.z - M.tank.pitch, relX = sl.x - M.tank.roll;
    const yuk = Math.abs(Math.tan(relZ)) * TANK.L / 2 + Math.abs(Math.tan(relX)) * TANK.W / 2;
    const derin = SU_DERIN * M.su;
    const asim = derin + yuk - (TANK.H - 0.04);
    M.dokuluyor = false;
    if (asim > 0 && M.su > 0) {
      const kayip = Math.min(M.su, asim * 1.0 * dt);
      M.su -= kayip;
      M.dokuluyor = true;
      M.dokulT -= dt;
      if (M.dokulT <= 0) { M.dokulT = 0.35; yay({ tip: 'o', o: 'dokuldu', su: r2(M.su), yon: [Math.sign(relX) * (Math.abs(Math.tan(relX)) * TANK.W > Math.abs(Math.tan(relZ)) * TANK.L ? 1 : 0), Math.sign(relZ)] }); }
    }
    // çeşmeden doldurma
    M.doluyor = false;
    if (M.su < 1 && hiz < 0.5) {
      const ces = M.sv.cesmeler.find(c2 => Math.hypot(c2.x - f.x, c2.z - f.z) < 3.0);
      if (ces) { M.su = Math.min(1, M.su + 0.22 * dt); M.doluyor = ces; M.dolT -= dt; if (M.dolT <= 0) { M.dolT = 2; yay({ tip: 'o', o: 'doluyor' }); } }
    }
    // balıklar: su azalınca çırpınır, uzun süre azsa ölür
    M.baliklar.forEach(b => {
      if (b.d) return;
      if (M.su < 0.4) b.can -= (0.4 - M.su) / 0.4 * 0.11 * dt + (M.su < 0.08 ? 0.04 * dt : 0);
      else if (M.su > 0.5) b.can = Math.min(1, b.can + 0.03 * dt);
      if (b.can <= 0) { b.can = 0; b.d = 1; yay({ tip: 'o', o: 'olduBalik', ad: b.ad }); }
    });
  }

  // ---------- Hareketli kalabalık ----------
  function kalabalik(dt) {
    M.hare.forEach((h, i) => {
      const T = M.sv.hareketli[i];
      if (h.dur > 0 || h.bekle > 0) { h.vx = h.vz = 0; }
      if (h.dur > 0) { h.dur -= dt; }
      else if (h.bekle > 0) h.bekle -= dt;
      else {
        const [hx, hz] = T.yol[h.hedef];
        const dx = hx - h.x, dz = hz - h.z, L = Math.hypot(dx, dz);
        if (L < 0.05) {
          h.hedef = (h.hedef + 1) % T.yol.length;
          if (T.yol.length === 2) { /* gidip gelir */ }
          h.bekle = T.bekle || rnd(0.3, 1.2);
        } else {
          const st = Math.min(L, T.hiz * dt);
          const nx = h.x + dx / L * st, nz = h.z + dz / L * st;
          // akvaryuma doğru yürümez: önünde durur, uzun beklerse geri döner
          const oyuncuUzak = (x, z) => Math.min(...M.slot.map(s => Math.hypot(s.px - x, s.pz - z)));
          const tikali = (x, z) => (tankUzak(x, z) < T.r + 0.15 && tankUzak(x, z) < tankUzak(h.x, h.z)) || (oyuncuUzak(x, z) < T.r + 0.4 && oyuncuUzak(x, z) < oyuncuUzak(h.x, h.z));
          const ox = h.x, oz = h.z;
          if (tikali(nx, nz)) {
            h.engel = (h.engel || 0) + dt;
            // yana çekilmeye çalış (akvaryumdan uzaklaşan tarafa)
            let px = -dz / L, pz = dx / L;
            if ((h.x - M.f.x) * px + (h.z - M.f.z) * pz < 0) { px = -px; pz = -pz; }
            const sx = h.x + px * T.hiz * dt, sz = h.z + pz * T.hiz * dt;
            if (T.tur !== 'elarabasi' && D.icinde(M.sv, sx + px * T.r, sz + pz * T.r) && !tikali(sx, sz)) { h.x = sx; h.z = sz; }
            if (h.engel > 3) { h.engel = 0; h.hedef = (h.hedef + T.yol.length - 1) % T.yol.length; }
          } else { h.x = nx; h.z = nz; h.engel = 0; }
          h.vx = (h.x - ox) / dt; h.vz = (h.z - oz) / dt;
          h.yaw = Math.atan2(dx, dz);
        }
      }
      // çarpışma: oyuncu (sendeler) ve akvaryum
      M.slot.forEach((s, no) => {
        if (Math.hypot(s.px - h.x, s.pz - h.z) < T.r + 0.3 && (h.vurT[no] || -9) < M.t && M.f.hiz > 0.45) {
          h.vurT[no] = M.t + 2.5;
          if (s.stun <= 0) { s.stun = 1.3; yay({ tip: 'o', o: 'sendeledi', no, kim: T.tur }); }
          h.dur = 1.2;
          M.sl.vx += rnd(-1, 1) * 0.6; M.sl.vz += rnd(-1, 1) * 0.6;
        }
      });
      if ((h.vurT.t || -9) < M.t && T.h > M.tank.yc - TANK.H / 2 - (D.zemin(M.sv, h.x, h.z, M.t) ?? 0)) {
        const [lx] = yerelNok(h.x, h.z);
        // taşıyıcılar akvaryumu birine hızla çarparsa cam çatlar
        if (tankUzak(h.x, h.z) < T.r && M.f.hiz > 0.45) {
          h.vurT.t = M.t + 1.6; h.dur = 1.0;
          M.sl.vx += Math.sign(lx || 1) * -1.2; M.sl.vz += rnd(-0.6, 0.6);
          hasarVer(Math.round(8 + M.f.hiz * 10), T.tur);
        }
      }
    });
  }
  function tankUzak(x, z) {
    const [lx, lz] = yerelNok(x, z);
    return Math.hypot(Math.max(0, Math.abs(lx) - TANK.W / 2), Math.max(0, Math.abs(lz) - TANK.L / 2));
  }
  function yerelNok(x, z) {
    const dx = x - M.f.x, dz = z - M.f.z, c = Math.cos(M.f.yaw), s = Math.sin(M.f.yaw);
    return [dx * c - dz * s, dx * s + dz * c];
  }

  // ---------- Kediler ----------
  function kediler(dt) {
    const f = M.f;
    M.kedi.forEach(k => {
      const dT = Math.hypot(f.x - k.x, f.z - k.z);
      const git = (tx, tz, hiz) => { const dx = tx - k.x, dz = tz - k.z, L = Math.hypot(dx, dz); if (L > 0.02) { const st = Math.min(L, hiz * dt); k.x += dx / L * st; k.z += dz / L * st; k.yaw = Math.atan2(dx, dz); } return L; };
      if (k.dur === 'uyu') {
        k.bekle -= dt;
        if (k.bekle <= 0 && Math.hypot(f.x - k.hx, f.z - k.hz) < 5.2 && M.t > 1) { k.dur = 'gel'; yay({ tip: 'o', o: 'miyav', ad: k.ad }); }
      } else if (k.dur === 'gel') {
        // akvaryumun en yakın kenarına koş
        const [lx, lz] = yerelNok(k.x, k.z);
        const cx = sinir(lx, -TANK.W / 2, TANK.W / 2), cz = sinir(lz, -TANK.L / 2, TANK.L / 2);
        const [hx, hz] = dunyaNok(f, cx, cz);
        const L = git(hx, hz, 2.3);
        if (L < 0.55) { k.dur = 'pati'; k.T = 0.9; }
        if (dT > 9) k.dur = 'don';
      } else if (k.dur === 'pati') {
        const [lx, lz] = yerelNok(k.x, k.z);
        const [hx, hz] = dunyaNok(f, sinir(lx, -TANK.W / 2, TANK.W / 2), sinir(lz, -TANK.L / 2, TANK.L / 2));
        git(hx, hz, 2.3);
        k.T -= dt;
        if (k.T <= 0) {
          M.sl.vx += rnd(-1.4, 1.4); M.sl.vz += rnd(-1.4, 1.4);
          const canli = M.baliklar.filter(b => !b.d);
          let kapti = null;
          if (canli.length && M.su > 0.15 && Math.random() < 0.4) { kapti = canli[Math.floor(Math.random() * canli.length)]; kapti.d = 2; kapti.can = 0; }
          yay({ tip: 'o', o: 'pati', ad: k.ad, kapti: kapti?.ad || null });
          k.dur = 'kac'; k.T = 5;
        }
      } else if (k.dur === 'kac') {
        k.T -= dt;
        const dx = k.x - f.x, dz = k.z - f.z, L = Math.hypot(dx, dz) || 1;
        let tx = k.x + dx / L, tz = k.z + dz / L;
        if (!D.icinde(M.sv, tx, tz)) { tx = k.hx; tz = k.hz; }
        git(tx, tz, 3.2);
        if (k.T <= 0) k.dur = 'don';
      } else if (k.dur === 'don') {
        if (git(k.hx, k.hz, 1.6) < 0.1) { k.dur = 'uyu'; k.bekle = 9; }
      }
    });
  }

  // ---------- Martılar ----------
  function martilar(dt) {
    const f = M.f;
    M.marti.forEach(m => {
      if (m.dur === 'tur') {
        m.aci += dt * 0.6;
        const tx = m.cx + Math.cos(m.aci) * 4.5, tz = m.cz + Math.sin(m.aci) * 4.5;
        m.yaw = Math.atan2(tx - m.x, tz - m.z);
        m.x += (tx - m.x) * Math.min(1, dt * 2); m.z += (tz - m.z) * Math.min(1, dt * 2); m.y += (6 - m.y) * Math.min(1, dt);
        m.T -= dt;
        if (m.T <= 0 && Math.hypot(f.x - m.cx, f.z - m.cz) < 13 && M.t > 2) { m.dur = 'dal'; yay({ tip: 'o', o: 'marti' }); }
        else if (m.T <= 0) m.T = 2;
      } else if (m.dur === 'dal') {
        const hx = f.x, hy = M.tank.yc + 0.6, hz = f.z;
        const dx = hx - m.x, dy = hy - m.y, dz = hz - m.z, L = Math.hypot(dx, dy, dz);
        const st = Math.min(L, 3.6 * dt);
        m.x += dx / L * st; m.y += dy / L * st; m.z += dz / L * st; m.yaw = Math.atan2(dx, dz);
        if (L < 0.7) {
          const canli = M.baliklar.filter(b => !b.d);
          let kapti = null;
          if (canli.length && Math.random() < 0.5) { kapti = canli[Math.floor(Math.random() * canli.length)]; kapti.d = 2; kapti.can = 0; }
          M.sl.vx += rnd(-0.8, 0.8); M.sl.vz += rnd(-0.8, 0.8);
          yay({ tip: 'o', o: 'martiKapti', kapti: kapti?.ad || null });
          m.dur = 'kac'; m.T = 4;
        }
      } else if (m.dur === 'kac') {
        m.T -= dt; m.y += dt * 2.5;
        const dx = m.x - f.x, dz = m.z - f.z, L = Math.hypot(dx, dz) || 1;
        m.x += dx / L * dt * 3; m.z += dz / L * dt * 3; m.yaw = Math.atan2(dx, dz);
        if (m.T <= 0) { m.dur = 'tur'; m.T = rnd(7, 12); }
      }
    });
  }

  // ---------- Yuvarlanan karpuzlar ----------
  function karpuzlar(dt) {
    M.sv.karpuz.forEach((K, i) => {
      M.kpT[i] -= dt;
      if (M.kpT[i] <= 0) {
        M.kpT[i] = K.aralik * rnd(0.8, 1.3);
        const yan = rnd(K.y1, K.y2), R = D.YON[(K.yon + 3) % 4];
        M.karpuz.push({ id: M.kpId++, x: K.bas[0] + R[0] * yan, z: K.bas[1] + R[1] * yan, hx: K.son[0] + R[0] * yan, hz: K.son[1] + R[1] * yan, don: 0 });
        yay({ tip: 'o', o: 'karpuz' });
      }
    });
    M.karpuz = M.karpuz.filter(k => {
      if (k.vurdu) return false;
      const dx = k.hx - k.x, dz = k.hz - k.z, L = Math.hypot(dx, dz);
      if (L < 0.1) return false;
      const st = Math.min(L, 2.6 * dt);
      k.x += dx / L * st; k.z += dz / L * st; k.don += st / 0.3;
      M.slot.forEach((s, no) => {
        if (s.stun <= 0 && Math.hypot(s.px - k.x, s.pz - k.z) < 0.55) { if (k.vurdu) return; k.vurdu = 1; s.stun = 1.2; yay({ tip: 'o', o: 'sendeledi', no, kim: 'karpuz', kid: k.id }); M.sl.vz += rnd(-0.5, 0.5); }
      });
      return true;
    });
  }

  // ---------- Kırılma / bitiş ----------
  function kirildi(neden) {
    if (M.faz !== 'oyun') return;
    M.faz = 'kirik'; M.fazT = 0;
    M.baliklar.forEach(b => { if (!b.d) { b.d = 1; b.can = 0; } });
    yay({ tip: 'o', o: 'kirildi', neden, x: r2(M.f.x), z: r2(M.f.z), y: r2(M.tank.yc), yaw: r2(M.f.yaw) });
  }
  function bitti() {
    M.faz = 'bitti'; M.fazT = 0;
    const canli = M.baliklar.filter(b => !b.d).length, bas = M.basKayit.baliklar.filter(b => !b.d).length;
    const yildiz = canli === 0 ? 0 : canli >= bas && canli === BALIKLAR.length ? 3 : canli >= Math.ceil(BALIKLAR.length / 2) ? 2 : 1;
    const sonuc = { no: M.no, canli, yildiz, sure: Math.round(M.t), su: r2(M.su) };
    M.sonuclar.push(sonuc);
    const sonBolum = !M.ayar.tam || M.no >= D.SAYI;
    yay({ tip: 'o', o: 'bitti', ...sonuc, tam: M.ayar.tam, sonBolum, sonuclar: M.sonuclar, baliklar: M.baliklar.map(b => b.d) });
  }

  function tik(dt) {
    if (!M) return;
    M.t += dt;
    const f = M.f;
    if (M.faz === 'kirik') {
      M.fazT += dt;
      if (M.fazT > 5) seviyeBaslat(M.no, true);
      return;
    }
    if (M.faz === 'bitti') {
      M.fazT += dt;
      if (M.ayar.tam && M.no < D.SAYI && M.fazT > 6) seviyeBaslat(M.no + 1, false);
      return;
    }
    if (M.faz !== 'oyun') return;
    if (M.t < 0) { yukseklikler(dt); return; }
    M.slot.forEach(s => { if (s.stun > 0) s.stun -= dt; });
    kalabalik(dt);
    kediler(dt);
    martilar(dt);
    karpuzlar(dt);
    botlar(dt);
    yuru(dt);
    botKaldir(dt);
    yukseklikler(dt);
    su(dt);
    f.hiz = Math.hypot(f.vx, f.vz);
    // tabanı yere sürtüyor mu?
    let surt = false;
    for (const [tx, tz, lx, lz] of tankNoktalari(f.x, f.z, f.yaw)) {
      const g = D.zemin(M.sv, tx, tz, M.t);
      if (g !== null && g > tabanY(lx, lz) + 0.04) { surt = true; break; }
    }
    if (surt) { M.surtT += dt; if (M.surtT > 0.5) { M.surtT = 0; hasarVer(5, 'surttu'); } } else M.surtT = Math.max(0, M.surtT - dt);
    // çok eğilirse kayar ve düşer
    if (M.tank.egim > DUSME_ACI) { M.tank.dusT += dt; if (M.tank.dusT > 0.3) return kirildi('Akvaryum çok eğildi ve kayıp düştü!'); }
    else M.tank.dusT = 0;
    // taşıyıcıların yarısından çoğu sendelerse akvaryum düşer
    const sendeleyen = M.slot.filter(s => s.stun > 0).length;
    if (M.slot.length > 1 && sendeleyen >= Math.max(2, Math.ceil(M.slot.length * 0.75))) return kirildi('Herkes aynı anda sendeledi, akvaryum düştü!');
    // bütün balıklar öldüyse bölüm baştan
    if (M.baliklar.every(b => b.d) && M.faz === 'oyun') {
      M.faz = 'kirik'; M.fazT = 1;
      yay({ tip: 'o', o: 'hepsiGitti' });
      return;
    }
    // bitiş
    const B = M.sv.bitis;
    if (B && Math.hypot(f.x - B.x, f.z - B.z) < B.r) bitti();
  }

  // ---------- Görüntü özeti (ağdan gönderilir) ----------
  function ozet() {
    if (!M) return null;
    return {
      tip: 'd', no: M.no, t: r2(M.t), faz: M.faz,
      f: [r3(M.f.x), r3(M.f.z), r3(M.f.yaw), r2(M.f.hiz)],
      k: [r3(M.tank.yc), r3(M.tank.pitch), r3(M.tank.roll)],
      su: r3(M.su), sl: [r3(M.sl.x), r3(M.sl.z)], sag: Math.round(M.sag),
      o: M.slot.map(s => [r3(s.y), r2(s.lift), s.stun > 0 ? 1 : 0]),
      b: M.baliklar.map(b => [Math.round(b.can * 100), b.d]),
      m: M.hare.map(h => [r2(h.x), r2(h.z), r2(h.yaw), h.dur > 0 || h.bekle > 0 ? 0 : 1]),
      ke: M.kedi.map(k => [r2(k.x), r2(k.z), r2(k.yaw), k.dur]),
      ma: M.marti.map(m => [r2(m.x), r2(m.y), r2(m.z), r2(m.yaw)]),
      ka: M.karpuz.map(k => [k.id, r2(k.x), r2(k.z), r2(k.don)]),
      dol: M.doluyor ? 1 : 0, dk: M.dokuluyor ? 1 : 0,
    };
  }

  return {
    TANK, KOL, TUTAMAK, KALDIR, SU_DERIN, BALIKLAR, SLOTLAR, DUSME_ACI,
    baslat, durdur, tik, girdi, cikis, ozet, _hata: (x, z, y) => konumHatasi(x, z, y),
    sonrakiBolum() { if (M && M.faz === 'bitti' && M.no < D.SAYI) { M.ayar.bolum = M.no + 1; M.sonuclar = []; seviyeBaslat(M.no + 1, false); } },
    get durum() { return M; },
  };
})();
if (typeof module !== 'undefined') module.exports = Motor;
