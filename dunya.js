// =============================================================
// Yaşasın Balıklar - dünya: 5 bölümün haritası (zemin parçaları, engeller, çeşmeler, kediler...)
// Hem oyun motoru (motor.js) hem çizim (sahne.js) bu dosyayı kullanır. Node'da da çalışır.
// Harita bir "kaplumbağa" ile çizilir: düz yürü, rampa çık, merdiven çık, sağa/sola dön.
// Koordinat: y yukarı. Yön 0 = +z, 1 = +x, 2 = -z, 3 = -x. Sağ taraf = (yön + 3) % 4.
// =============================================================

const Dunya = (() => {
  const YON = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const sagi = d => (d + 3) % 4, solu = d => (d + 1) % 4;

  // ---------- Bölüm tarifleri ----------
  // e: sabit engel {a: yol boyunca, y: sağa kayma, u: boy, w: en, h: yükseklik, tur}
  // c: çeşme {a, y, tur}  k: kedi {a, y, ad}  m: martı {a, y}  hr: hareketli {tur, yol: [[a,y],[a,y]], hiz, r, h}
  // kp: karpuz yuvarlayıcı {a1, a2, y1, y2, aralik}
  const TARIFLER = [
    {
      no: 1, ad: 'Dükkândan Çıkış', alt: 'Dar raflar, öbür akvaryumlar, kapı eşiği', tema: 'dukkan', duvar: 3.2, gok: 0x2a3440,
      ipucu: 'Raflara ve tezgâha çarpma! Kapı eşiğinde akvaryumu dengede tut.',
      p: [
        { t: 'duz', u: 7.5, w: 3.6, zem: 'karo', e: [
          { a: 3.5, y: -1.42, u: 5.4, w: 0.75, h: 1.9, tur: 'raf' }, { a: 3.5, y: 1.42, u: 5.4, w: 0.75, h: 1.9, tur: 'raf' }] },
        { t: 'sag', w: 3.6, zem: 'karo', e: [{ a: 3.0, y: -1.2, u: 0.9, w: 0.9, h: 0.8, tur: 'cuval' }] },
        { t: 'duz', u: 7.5, w: 3.6, zem: 'karo', e: [
          { a: 3.0, y: -1.05, u: 2.2, w: 1.2, h: 1.0, tur: 'tezgah' },
          { a: 6.0, y: 1.15, u: 1.6, w: 1.0, h: 1.5, tur: 'akvaryum' }], k: [{ a: 6.6, y: -1.2, ad: 'Pamuk' }],
          ara: [[2.0, 0.45], [4.3, 0.45], [5.0, -0.35], [7.0, -0.35]] },
        { t: 'sol', w: 3.6, zem: 'karo', e: [{ a: 2.9, y: 1.2, u: 0.8, w: 0.8, h: 1.4, tur: 'saksi' }] },
        { t: 'duz', u: 2.0, w: 3.6, zem: 'karo' },
        { t: 'duz', u: 0.5, w: 1.9, zem: 'esik', hBas: 0.12 },
        { t: 'duz', u: 7, w: 6, zem: 'parke', hBas: 0, dis: true, bitis: true },
      ],
    },
    {
      no: 2, ad: 'Yokuşlu Sokaklar', alt: 'Dik yokuş, parke taşı, merdivenli sokak', tema: 'yokus', duvar: 5.5, gok: 0x8fc4e8,
      ipucu: 'Yokuşta ve merdivende öndeki akvaryumu indirsin, arkadaki kaldırsın! Yuvarlanan karpuzlara dikkat.',
      p: [
        { t: 'duz', u: 4, w: 4.6, zem: 'parke' },
        { t: 'rampa', u: 12, w: 4.6, r: 1.5, zem: 'parke', e: [{ a: 6.5, y: 1.55, u: 3.8, w: 1.6, h: 1.4, tur: 'araba' }],
          kp: [{ a1: 12.5, a2: -1, y1: -1.6, y2: 0.6, aralik: 3.2 }] },
        { t: 'duz', u: 5, w: 5.4, zem: 'parke', e: [{ a: 1.2, y: 2.15, u: 1.6, w: 1.0, h: 1.0, tur: 'manav' }],
          c: [{ a: 2.6, y: -2.4, tur: 'cesme' }] },
        { t: 'sol', w: 5.4, zem: 'parke' },
        { t: 'merd', u: 6.5, w: 3.4, r: 1.2, n: 12, zem: 'tas', e: [
          { a: 1.6, y: -1.45, u: 0.45, w: 0.45, h: 0.55, tur: 'saksi' }, { a: 3.6, y: 1.45, u: 0.45, w: 0.45, h: 0.55, tur: 'saksi' }, { a: 5.4, y: -1.45, u: 0.45, w: 0.45, h: 0.55, tur: 'saksi' }] },
        { t: 'duz', u: 3, w: 4.2, zem: 'parke' },
        { t: 'sag', w: 4.2, zem: 'parke' },
        { t: 'rampa', u: 9, w: 4.2, r: 0.9, zem: 'parke', e: [{ a: 6.2, y: -1.6, u: 0.6, w: 0.6, h: 1.0, tur: 'cop' }], k: [{ a: 4, y: 1.5, ad: 'Tekir' }] },
        { t: 'duz', u: 5, w: 5, zem: 'parke', bitis: true },
      ],
    },
    {
      no: 3, ad: 'Sallanan Vapur', alt: 'Güverte sallanıyor, martılar fırsat kolluyor', tema: 'vapur', duvar: 1.1, gok: 0x9fd0f0,
      ipucu: 'Vapur sallanınca akvaryum da eğilir: alçalan tarafı kaldırın! Martı dalınca "Pişt!" diye bağır.',
      p: [
        { t: 'duz', u: 6, w: 4, zem: 'tahta' },
        { t: 'duz', u: 2.2, w: 2.5, zem: 'tahta', kopru: true },
        { t: 'duz', u: 26, w: 6.6, zem: 'guverte', gemi: true, e: [
          { a: 4.5, y: -2.25, u: 0.55, w: 2.0, h: 0.45, tur: 'bank' }, { a: 4.5, y: 2.25, u: 0.55, w: 2.0, h: 0.45, tur: 'bank' },
          { a: 9.5, y: 0, u: 0.55, w: 2.2, h: 0.45, tur: 'bank' },
          { a: 12.5, y: 2.75, u: 2.2, w: 0.9, h: 1.1, tur: 'cayocagi' },
          { a: 16, y: -2.25, u: 0.55, w: 2.0, h: 0.45, tur: 'bank' }, { a: 16, y: 2.25, u: 0.55, w: 2.0, h: 0.45, tur: 'bank' },
          { a: 21, y: 0, u: 0.55, w: 2.2, h: 0.45, tur: 'bank' },
          { a: 7, y: -3.0, u: 0.4, w: 0.4, h: 2.4, tur: 'direk' }, { a: 19, y: 3.0, u: 0.4, w: 0.4, h: 2.4, tur: 'direk' }],
          ara: [[7, 0], [8.4, -2.1], [10.6, -2.1], [12, 0], [19.4, 0], [20.4, 2.1], [21.8, 2.1], [23, 0]],
          c: [{ a: 12.5, y: -2.95, tur: 'musluk' }],
          m: [{ a: 9, y: 0 }, { a: 19, y: 0 }],
          hr: [{ tur: 'insan', yol: [[2, -2.6], [24, -2.6]], hiz: 0.8, r: 0.32, h: 1.7 }, { tur: 'simitci', yol: [[23, 1.0], [2, 1.0]], hiz: 0.6, r: 0.38, h: 1.7 }] },
        { t: 'duz', u: 2.2, w: 2.5, zem: 'tahta', kopru: true },
        { t: 'duz', u: 6, w: 4.4, zem: 'tahta', bitis: true },
      ],
    },
    {
      no: 4, ad: 'Kalabalık Çarşı', alt: 'Seyyar satıcılar, el arabaları, kediler', tema: 'carsi', duvar: 3.8, gok: 0x3a2a20,
      ipucu: 'İnsanlar ve el arabaları sana çarparsa sendelersin. Kedileri "Pişt!" ile kovala.',
      p: [
        { t: 'duz', u: 12, w: 5, zem: 'mermer', e: [
          { a: 2, y: -1.85, u: 1.6, w: 1.3, h: 1.0, tur: 'tezgah2' }, { a: 5, y: 1.85, u: 1.6, w: 1.3, h: 1.0, tur: 'tezgah2' },
          { a: 8, y: -1.85, u: 1.6, w: 1.3, h: 1.0, tur: 'tezgah2' }, { a: 11, y: 1.85, u: 1.4, w: 1.3, h: 1.0, tur: 'tezgah2' }],
          hr: [{ tur: 'insan', yol: [[11.5, 0.7], [0.5, 0.7]], hiz: 0.9, r: 0.32, h: 1.7 }, { tur: 'insan', yol: [[0.5, -0.5], [11.5, -0.5]], hiz: 0.7, r: 0.32, h: 1.7 }],
          k: [{ a: 6.5, y: -2.0, ad: 'Sarman' }] },
        { t: 'sag', w: 5, zem: 'mermer', c: [{ a: 4.3, y: -2.05, tur: 'sadirvan' }] },
        { t: 'duz', u: 12, w: 4.6, zem: 'mermer', e: [{ a: 6, y: 1.75, u: 1.0, w: 1.0, h: 1.3, tur: 'seyyar' }],
          hr: [{ tur: 'elarabasi', yol: [[3, -1.6], [3, 1.6]], hiz: 0.9, r: 0.62, h: 1.1, bekle: 3 }, { tur: 'elarabasi', yol: [[9, 1.6], [9, -1.6]], hiz: 1.1, r: 0.62, h: 1.1, bekle: 3.5 }],
          k: [{ a: 10.5, y: 1.8, ad: 'Duman' }] },
        { t: 'sol', w: 4.6, zem: 'mermer' },
        { t: 'duz', u: 10, w: 4.6, zem: 'mermer',
          hr: [{ tur: 'insan', yol: [[2.5, -2.0], [2.5, 2.0]], hiz: 0.8, r: 0.32, h: 1.7 }, { tur: 'insan', yol: [[5.5, 2.0], [5.5, -2.0]], hiz: 0.7, r: 0.32, h: 1.7 }, { tur: 'insan', yol: [[8, -2.0], [8, 2.0]], hiz: 0.9, r: 0.32, h: 1.7 }] },
        { t: 'duz', u: 4.5, w: 5, zem: 'mermer', bitis: true },
      ],
    },
    {
      no: 5, ad: 'Asansör Bozuk!', alt: 'Apartman merdivenleri, müşterinin kapısına kadar', tema: 'apartman', duvar: 3.0, gok: 0x30282a,
      ipucu: 'Merdivende öndeki indirsin, arkadaki kaldırsın. Sahanlıkta dönerken duvara vurma!',
      p: [
        { t: 'duz', u: 4, w: 3.2, zem: 'karo2', e: [{ a: 2.4, y: -1.25, u: 1.3, w: 0.7, h: 2.2, tur: 'asansor' }, { a: 0.8, y: 1.35, u: 1.0, w: 0.5, h: 1.5, tur: 'posta' }] },
        { t: 'merd', u: 5, w: 2.7, r: 1.5, n: 10, zem: 'mozaik' },
        { t: 'sag', w: 3.2, zem: 'karo2', e: [{ a: 2.8, y: -1.3, u: 0.6, w: 0.6, h: 0.9, tur: 'ayakkabilik' }] },
        { t: 'merd', u: 5, w: 2.7, r: 1.5, n: 10, zem: 'mozaik' },
        { t: 'sol', w: 3.2, zem: 'karo2', k: [{ a: 2.6, y: 1.2, ad: 'Boncuk' }] },
        { t: 'merd', u: 5, w: 2.7, r: 1.5, n: 10, zem: 'mozaik' },
        { t: 'sag', w: 3.2, zem: 'karo2', hr: [{ tur: 'komsu', yol: [[1.6, -1.3], [1.6, -0.75]], hiz: 0.45, r: 0.34, h: 1.7, bekle: 3 }] },
        { t: 'merd', u: 5, w: 2.7, r: 1.5, n: 10, zem: 'mozaik' },
        { t: 'duz', u: 3.4, w: 3.2, zem: 'karo2', bitis: true, e: [{ a: 3.3, y: 0, u: 0.2, w: 1.0, h: 2.1, tur: 'musteriKapi' }] },
      ],
    },
  ];

  // ---------- Haritayı kur ----------
  function kur(no) {
    const T = TARIFLER[no - 1];
    const sv = { no, ad: T.ad, alt: T.alt, tema: T.tema, duvar: T.duvar, gok: T.gok, ipucu: T.ipucu, parcalar: [], engeller: [], cesmeler: [], kediler: [], martilar: [], hareketli: [], karpuz: [], yol: [], bitis: null, bas: null, gemi: null };
    let x = 0, z = 0, d = 0, h = 0;
    const dunya = (a, y, yon = d, px = x, pz = z) => { const H = YON[yon], R = YON[sagi(yon)]; return [px + H[0] * a + R[0] * y, pz + H[1] * a + R[1] * y]; };
    const kutu = (cx, cz, sx, sz) => ({ x0: cx - sx / 2, x1: cx + sx / 2, z0: cz - sz / 2, z1: cz + sz / 2 });
    sv.yol.push([x, z]);
    T.p.forEach((P, pi) => {
      const sx = x, sz = z, sd = d;
      if (P.hBas !== undefined) h = P.hBas;
      let u = P.u, w = P.w, h0 = h, h1 = h;
      if (P.t === 'sag' || P.t === 'sol') u = w;
      if (P.t === 'rampa' || P.t === 'merd') h1 = h + P.r;
      // parçanın kutusu
      const [mx, mz] = dunya(u / 2, 0);
      const boyA = u, boyY = w;
      const yatay = YON[d][0] !== 0;   // yol x yönünde mi
      const k = kutu(mx, mz, yatay ? boyA : boyY, yatay ? boyY : boyA);
      const parca = { ...k, tip: P.t === 'rampa' ? 'rampa' : P.t === 'merd' ? 'merd' : 'duz', h0, h1, ax: yatay ? 'x' : 'z', sgn: (YON[d][0] + YON[d][1]) > 0 ? 1 : -1, n: P.n || 0, zem: P.zem, gemi: !!P.gemi, kopru: !!P.kopru, dis: !!P.dis, no: pi };
      sv.parcalar.push(parca);
      // engeller vb. (parçanın başına göre)
      const yerle = (a, y) => dunya(a, y, sd, sx, sz);
      (P.e || []).forEach(E => {
        const [ex, ez] = yerle(E.a, E.y);
        const bk = kutu(ex, ez, yatay ? E.u : E.w, yatay ? E.w : E.u);
        sv.engeller.push({ ...bk, h: E.h, tur: E.tur, yon: sd, gemi: !!P.gemi });
      });
      (P.c || []).forEach(C => {
        const [cx, cz] = yerle(C.a, C.y);
        sv.cesmeler.push({ x: cx, z: cz, tur: C.tur, yon: sd, sag: C.y > 0 });
        const bk = kutu(cx, cz, yatay ? 1.1 : 0.7, yatay ? 0.7 : 1.1);
        if (C.tur === 'sadirvan') Object.assign(bk, kutu(cx, cz, 1.2, 1.2));
        sv.engeller.push({ ...bk, h: C.tur === 'musluk' ? 1.2 : 1.6, tur: 'cesmeGovde', gizli: true, gemi: !!P.gemi });
      });
      (P.k || []).forEach(K => { const [kx, kz] = yerle(K.a, K.y); sv.kediler.push({ x: kx, z: kz, ad: K.ad }); });
      (P.m || []).forEach(Mr => { const [mx2, mz2] = yerle(Mr.a, Mr.y); sv.martilar.push({ x: mx2, z: mz2 }); });
      (P.hr || []).forEach(Hr => sv.hareketli.push({ tur: Hr.tur, yol: Hr.yol.map(([a, y]) => yerle(a, y)), hiz: Hr.hiz, r: Hr.r, h: Hr.h, bekle: Hr.bekle || 0, gemi: !!P.gemi }));
      (P.kp || []).forEach(Kp => sv.karpuz.push({ bas: yerle(Kp.a1, 0), son: yerle(Kp.a2, 0), y1: Kp.y1, y2: Kp.y2, yon: sd, aralik: Kp.aralik }));
      // ilerle
      if (P.t === 'sag' || P.t === 'sol') {
        const [cx, cz] = dunya(w / 2, 0);
        sv.yol.push([cx, cz]);
        const yeni = P.t === 'sag' ? sagi(d) : solu(d);
        x = cx + YON[yeni][0] * w / 2; z = cz + YON[yeni][1] * w / 2; d = yeni;
      } else {
        (P.ara || []).forEach(([a, y]) => sv.yol.push(yerle(a, y)));
        x += YON[d][0] * u; z += YON[d][1] * u; h = h1;
      }
      sv.yol.push([x, z]);
      if (P.bitis) {
        const [bx, bz] = dunya(-1.6, 0);
        sv.bitis = { x: bx, z: bz, r: 1.5, yon: d };
      }
    });
    // başlangıç: ilk parçanın içinde
    sv.bas = { x: YON[0][0] * 2.3, z: YON[0][1] * 2.3, yaw: 0 };
    // gemi: sallanma merkezi
    const gp = sv.parcalar.filter(p => p.gemi);
    if (gp.length) {
      const g = gp[0];
      sv.gemi = { cx: (g.x0 + g.x1) / 2, cz: (g.z0 + g.z1) / 2, x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1, h: g.h0 };
    }
    // engel taban yükseklikleri
    sv.engeller.forEach(E => { E.y0 = zeminSabit(sv, (E.x0 + E.x1) / 2, (E.z0 + E.z1) / 2) ?? 0; });
    // yol uzunlukları
    let s = 0; sv.yolS = [0];
    for (let i = 1; i < sv.yol.length; i++) { s += Math.hypot(sv.yol[i][0] - sv.yol[i - 1][0], sv.yol[i][1] - sv.yol[i - 1][1]); sv.yolS.push(s); }
    sv.yolBoy = s;
    // tekrar eden noktaları ayıkla
    return sv;
  }

  // ---------- Sorgular ----------
  const icindeP = (p, x, z, pay = 0) => x >= p.x0 - pay && x <= p.x1 + pay && z >= p.z0 - pay && z <= p.z1 + pay;
  function parcaYuk(p, x, z) {
    if (p.tip === 'duz') return p.h0;
    let u = p.ax === 'z' ? (z - p.z0) / (p.z1 - p.z0) : (x - p.x0) / (p.x1 - p.x0);
    if (p.sgn < 0) u = 1 - u;
    u = Math.max(0, Math.min(1, u));
    if (p.tip === 'rampa') return p.h0 + (p.h1 - p.h0) * u;
    const k = Math.min(p.n, Math.floor(u * (p.n + 1) + 1e-6));   // basamak: n basamak + son adım
    return p.h0 + (p.h1 - p.h0) * k / (p.n + 1);
  }
  function zeminSabit(sv, x, z) {
    let en = null;
    for (const p of sv.parcalar) if (icindeP(p, x, z, 0.001)) { const y = parcaYuk(p, x, z); if (en === null || y > en) en = y; }
    return en;
  }
  // gemi sallanması: düzlemsel bir eğim (sx: x yönünde eğim, sz: z yönünde)
  function gemiEgim(t) { return { sx: Math.sin(t * 0.75) * 0.07 + Math.sin(t * 1.9) * 0.015, sz: Math.sin(t * 0.52 + 1) * 0.05 }; }
  function gemiOfset(sv, x, z, t) { const g = gemiEgim(t); return (x - sv.gemi.cx) * g.sx + (z - sv.gemi.cz) * g.sz; }
  function zemin(sv, x, z, t = 0) {
    let en = null;
    for (const p of sv.parcalar) if (icindeP(p, x, z, 0.001)) {
      let y = parcaYuk(p, x, z);
      if (p.gemi && sv.gemi) y += gemiOfset(sv, x, z, t);
      if (en === null || y > en) en = y;
    }
    return en;
  }
  function icinde(sv, x, z) { for (const p of sv.parcalar) if (icindeP(p, x, z)) return true; return false; }
  function zeminTuru(sv, x, z) { for (const p of sv.parcalar) if (icindeP(p, x, z, 0.001)) return p; return null; }
  function engelUst(sv, E, t) { return E.y0 + E.h + (E.gemi && sv.gemi ? gemiOfset(sv, (E.x0 + E.x1) / 2, (E.z0 + E.z1) / 2, t) : 0); }

  // yol üzerinde en yakın nokta → {s, x, z, tx, tz}
  function yolBul(sv, x, z) {
    let en = { d: 1e9 };
    for (let i = 1; i < sv.yol.length; i++) {
      const [ax, az] = sv.yol[i - 1], [bx, bz] = sv.yol[i];
      const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-9;
      const u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2));
      const px = ax + vx * u, pz = az + vz * u, dd = Math.hypot(x - px, z - pz);
      if (dd < en.d) { const L = Math.sqrt(L2); en = { d: dd, s: sv.yolS[i - 1] + u * L, x: px, z: pz, tx: vx / L, tz: vz / L }; }
    }
    return en;
  }
  function yolNokta(sv, s) {
    s = Math.max(0, Math.min(sv.yolBoy, s));
    for (let i = 1; i < sv.yol.length; i++) {
      if (s <= sv.yolS[i] || i === sv.yol.length - 1) {
        const L = sv.yolS[i] - sv.yolS[i - 1] || 1e-9, u = Math.max(0, Math.min(1, (s - sv.yolS[i - 1]) / L));
        const [ax, az] = sv.yol[i - 1], [bx, bz] = sv.yol[i];
        return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, tx: (bx - ax) / L, tz: (bz - az) / L };
      }
    }
    return { x: 0, z: 0, tx: 0, tz: 1 };
  }

  return { TARIFLER, SAYI: TARIFLER.length, YON, kur, zemin, zeminSabit, icinde, zeminTuru, engelUst, yolBul, yolNokta, gemiEgim, gemiOfset, parcaYuk };
})();
if (typeof module !== 'undefined') module.exports = Dunya;
