// =============================================================
// Yaşasın Balıklar - 3D çizim (three.js r159)
// Bölüm haritası, akvaryum (cam, su, balıklar), taşıyıcılar, kalabalık, kediler, martılar ve efektler.
// Motor bilmez; oyun.js her karede "görüntü özetini" (Motor.ozet biçiminde) verir.
// =============================================================

const Sahne = (() => {
  const T3 = THREE, D = Dunya, TK = Motor.TANK;
  const RENKLER = [0xe8553a, 0x2f8fe0, 0x3cb64a, 0xf2b41c];
  const BALIK_RENK = { japon: 0xff7a1a, sari: 0xffd23a, melek: 0xdfe6ee, palyaco: 0xff5a10, beta: 0x6a3cff };
  let renderer, scene, camera, gunes, hemi;
  let duvarM = [];
  let dunya = null, gemi = null, deniz = null, denizTex = null, sv = null;
  let tank = null, tepsi = null;
  const kap = () => (sv && sv.kap === 'tepsi' ? tepsi : tank);
  let tasiyicilar = [], hareM = [], kediM = [], martiM = [], karpuzM = new Map(), efektler = [];
  const kam = { yaw: 0, ekYaw: 0, uzak: 8, x: 0, y: 6, z: -6, hx: 0, hy: 1, hz: 0, ilk: true, aci: 0.8 };
  const v3 = new T3.Vector3();

  // ---------- Kurulum ----------
  function kur(canvas) {
    renderer = new T3.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T3.PCFSoftShadowMap;
    renderer.outputColorSpace = T3.SRGBColorSpace;
    scene = new T3.Scene();
    scene.background = new T3.Color(0x8fc4e8);
    camera = new T3.PerspectiveCamera(55, 1, 0.1, 400);
    hemi = new T3.HemisphereLight(0xffffff, 0x7a6a58, 1.1);
    scene.add(hemi);
    gunes = new T3.DirectionalLight(0xfff2dd, 1.6);
    gunes.castShadow = true;
    gunes.shadow.mapSize.set(1024, 1024);
    const sc = gunes.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 60;
    gunes.shadow.bias = -0.0008;
    scene.add(gunes, gunes.target);
    boyutla();
    addEventListener('resize', boyutla);
    tank = tankYap();
    scene.add(tank.grup);
    tepsi = tepsiYap();
    scene.add(tepsi.grup);
  }
  function boyutla() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 72 : 55;
    camera.updateProjectionMatrix();
  }

  // ---------- Dokular (kodla çizilir) ----------
  const dokuBellek = {};
  function doku(ad) {
    if (dokuBellek[ad]) return dokuBellek[ad];
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const r = (a, b) => a + Math.random() * (b - a);
    if (ad === 'karo') {
      g.fillStyle = '#e9eef0'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if ((i * 3 + j) % 5 === 0) { g.fillStyle = '#7fc3d8'; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }
      g.strokeStyle = '#b8c4c8'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
    } else if (ad === 'parke') {
      g.fillStyle = '#4a4744'; g.fillRect(0, 0, 256, 256);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) {
        const x = i * 44 + (j % 2) * 22 + r(-3, 3), y = j * 32 + r(-2, 2), v = r(110, 160) | 0;
        g.fillStyle = `rgb(${v},${v - 6},${v - 12})`; g.beginPath(); g.roundRect(x + 2, y + 2, 38, 27, 8); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.roundRect(x + 6, y + 4, 24, 8, 4); g.fill();
      }
    } else if (ad === 'tas') {
      g.fillStyle = '#9a8f80'; g.fillRect(0, 0, 256, 256);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const v = r(150, 185) | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 20})`; g.fillRect(i * 86 + (j % 2) * 40 + 3, j * 64 + 3, 80, 58); }
    } else if (ad === 'tahta' || ad === 'guverte') {
      const ac = ad === 'tahta';
      g.fillStyle = ac ? '#7a5434' : '#c9a574'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i++) {
        const v = r(-18, 18); g.fillStyle = ac ? `rgb(${130 + v},${88 + v},${54 + v})` : `rgb(${212 + v},${176 + v},${122 + v})`;
        g.fillRect(i * 32 + 1, 0, 30, 256);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(i * 32, 0, 2, 256);
        for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(60,30,10,0.12)'; g.fillRect(i * 32 + r(4, 26), r(0, 256), 1, r(20, 60)); }
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(i * 32, r(0, 256), 32, 2);
      }
    } else if (ad === 'mermer' || ad === 'esik') {
      g.fillStyle = ad === 'esik' ? '#cfcac2' : '#e6d8be'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(120,100,80,0.25)'; g.lineWidth = 1.5;
      for (let i = 0; i < 9; i++) { g.beginPath(); let x = r(0, 256), y = 0; g.moveTo(x, y); while (y < 256) { x += r(-20, 20); y += r(10, 30); g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(90,70,50,0.35)'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 254); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
    } else if (ad === 'karo2') {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#2a2a2e' : '#e8e2d6'; g.fillRect(i * 32, j * 32, 32, 32); }
    } else if (ad === 'mozaik') {
      g.fillStyle = '#c8b8a0'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) { const v = r(60, 230) | 0; g.fillStyle = `rgb(${v},${v - 20},${v - 40})`; g.fillRect(r(0, 256), r(0, 256), r(2, 6), r(2, 5)); }
    } else if (ad === 'cakil') {
      g.fillStyle = '#d8c8a0'; g.fillRect(0, 0, 256, 256);
      const renk = ['#f2e6c8', '#c8a878', '#8a7a6a', '#e05a4a', '#4a8ad8', '#f0f0f0'];
      for (let i = 0; i < 400; i++) { g.fillStyle = renk[i % renk.length]; g.beginPath(); g.ellipse(r(0, 256), r(0, 256), r(4, 9), r(3, 7), r(0, 3), 0, 7); g.fill(); }
    } else if (ad === 'deniz') {
      g.fillStyle = '#2f7fae'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,255,255,${r(0.06, 0.22)})`; g.lineWidth = r(1, 3); g.beginPath(); const x = r(0, 256), y = r(0, 256); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + r(15, 35), y); g.stroke(); }
    } else if (ad === 'karpuz') {
      g.fillStyle = '#3e9a3a'; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#1f5a20'; for (let i = 0; i < 8; i++) { g.beginPath(); for (let y = 0; y <= 256; y += 8) g.lineTo(i * 32 + 8 + Math.sin(y * 0.1 + i) * 5, y); for (let y = 256; y >= 0; y -= 8) g.lineTo(i * 32 + 18 + Math.sin(y * 0.1 + i) * 5, y); g.fill(); }
    } else if (ad === 'toprak') {
      g.fillStyle = '#8a6a48'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1400; i++) { const v = r(-30, 30) | 0; g.fillStyle = `rgba(${120 + v},${92 + v},${62 + v},0.6)`; g.fillRect(r(0, 256), r(0, 256), r(2, 7), r(2, 6)); }
      for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(60,40,25,0.35)'; g.lineWidth = r(3, 6); g.beginPath(); const y = r(0, 256); g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 6); g.stroke(); }
    } else if (ad === 'beton') {
      g.fillStyle = '#a8a6a0'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) { const v = r(120, 200) | 0; g.fillStyle = `rgba(${v},${v},${v - 6},0.5)`; g.fillRect(r(0, 256), r(0, 256), 2, 2); }
      g.strokeStyle = 'rgba(70,70,70,0.25)'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 254);
    } else if (ad.startsWith('catlak')) {
      g.clearRect(0, 0, 256, 256);
      const n = +ad.slice(6);
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.6;
      const rs = (() => { let s = 7 + n; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; })();
      for (let k = 0; k < n * 2; k++) {
        const ox = 40 + rs() * 176, oy = 40 + rs() * 176;
        for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(ox, oy); let x = ox, y = oy; const a = rs() * 6.3; for (let s = 0; s < 5; s++) { x += Math.cos(a + (rs() - 0.5)) * 16; y += Math.sin(a + (rs() - 0.5)) * 16; g.lineTo(x, y); } g.stroke(); }
      }
    }
    const t = new T3.CanvasTexture(c);
    t.wrapS = t.wrapT = T3.RepeatWrapping;
    t.colorSpace = T3.SRGBColorSpace;
    t.anisotropy = 4;
    dokuBellek[ad] = t;
    return t;
  }

  // ---------- Birleştirici: çok sayıda kutuyu tek çizime toplar ----------
  class Birlesik {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.v = 0; }
    ekle(geo, mat4, renk, dunyaUV = 0) {
      const g = geo.index ? geo : geo;
      const gg = g.clone(); gg.applyMatrix4(mat4);
      const P = gg.attributes.position, N = gg.attributes.normal, U = gg.attributes.uv;
      const col = new T3.Color(renk);
      for (let k = 0; k < P.count; k++) {
        const x = P.getX(k), y = P.getY(k), z = P.getZ(k), nx = N.getX(k), ny = N.getY(k), nz = N.getZ(k);
        this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b);
        if (dunyaUV) {
          const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
          if (ay >= ax && ay >= az) this.u.push(x / dunyaUV, z / dunyaUV); else if (ax >= az) this.u.push(z / dunyaUV, y / dunyaUV); else this.u.push(x / dunyaUV, y / dunyaUV);
        } else if (U) this.u.push(U.getX(k), U.getY(k)); else this.u.push(0, 0);
      }
      if (gg.index) for (let k = 0; k < gg.index.count; k++) this.i.push(gg.index.getX(k) + this.v);
      else for (let k = 0; k < P.count; k++) this.i.push(k + this.v);
      this.v += P.count;
      gg.dispose();
    }
    mesh(mat, golge = true) {
      if (!this.v) return null;
      const g = new T3.BufferGeometry();
      g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3));
      g.setAttribute('uv', new T3.Float32BufferAttribute(this.u, 2));
      g.setIndex(this.i);
      g.computeBoundingSphere();
      const m = new T3.Mesh(g, mat);
      m.castShadow = golge; m.receiveShadow = true;
      return m;
    }
  }
  const GEO = { kutu: new T3.BoxGeometry(1, 1, 1), sil: new T3.CylinderGeometry(1, 1, 1, 14), kure: new T3.SphereGeometry(1, 14, 10), koni: new T3.ConeGeometry(1, 1, 12), yarim: new T3.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), halka: new T3.TorusGeometry(1, 0.35, 8, 16) };
  const M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E3 = new T3.Euler(), S3 = new T3.Vector3(), P3 = new T3.Vector3();
  function matris(x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { E3.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E3); return M4.compose(P3.set(x, y, z), Q, S3.set(sx, sy, sz)); }
  // kısa yollar: b = Birlesik
  const kutu = (b, x, y, z, sx, sy, sz, renk, ry = 0, uv = 0) => b.ekle(GEO.kutu, matris(x, y, z, sx, sy, sz, ry), renk, uv);
  const sil = (b, x, y, z, r, h, renk, rx = 0, rz = 0, ry = 0) => b.ekle(GEO.sil, matris(x, y, z, r, h, r, ry, rx, rz), renk);
  const kure = (b, x, y, z, rx, ry, rz, renk) => b.ekle(GEO.kure, matris(x, y, z, rx, ry, rz), renk);
  const koni = (b, x, y, z, r, h, renk, rx = 0) => b.ekle(GEO.koni, matris(x, y, z, r, h, r, 0, rx), renk);
  const yarim = (b, x, y, z, r, renk) => b.ekle(GEO.yarim, matris(x, y, z, r, r, r), renk);
  const halka = (b, x, y, z, r, renk, ry = 0, rx = Math.PI / 2) => b.ekle(GEO.halka, matris(x, y, z, r, r, r, ry, rx), renk);

  // ---------- Bölümü kur ----------
  const TEMA = {
    dukkan: { gok: 0x26323e, duvar: 0x7fb8b0, alt: 0x4f7f78, isik: 0.9, sis: [14, 40] },
    yokus: { gok: 0x8fc4e8, duvar: 0xe8c89a, alt: 0x8a7a6a, isik: 1.6, sis: [30, 110] },
    vapur: { gok: 0x9fd0f0, duvar: 0xf4f4f0, alt: 0x2a5a8a, isik: 1.7, sis: [40, 160] },
    carsi: { gok: 0x2e2018, duvar: 0xc8a06a, alt: 0x7a5a3a, isik: 1.0, sis: [16, 45] },
    apartman: { gok: 0x2a2428, duvar: 0xe8dcc0, alt: 0x9a8a70, isik: 0.95, sis: [14, 38] },
    insaat: { gok: 0x9cc8e8, duvar: 0, alt: 0x8a6a48, isik: 1.55, sis: [50, 170] },
  };
  // katlı haritada üstteki katları kesen düzlem (kamera alttaki katı görebilsin)
  const kesit = new T3.Plane(new T3.Vector3(0, -1, 0), 999);
  let kesitli = false, animler = [];
  function temizle(o) { o.traverse(c => { if (c.geometry && !Object.values(GEO).includes(c.geometry)) c.geometry.dispose(); if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => { if (!m.userData.paylas) m.dispose(); }); }); }
  function seviyeKur(no) {
    if (dunya) { scene.remove(dunya); temizle(dunya); }
    [...hareM, ...kediM, ...martiM].forEach(m => { scene.remove(m.g); temizle(m.g); });
    karpuzM.forEach(m => { scene.remove(m); temizle(m); }); karpuzM.clear();
    efektTemizle();
    hareM = []; kediM = []; martiM = [];
    sv = D.kur(no);
    duvarM = [];
    const tm = TEMA[sv.tema];
    scene.background = new T3.Color(tm.gok);
    scene.fog = new T3.Fog(tm.gok, tm.sis[0], tm.sis[1]);
    hemi.intensity = tm.isik * 0.75; gunes.intensity = tm.isik;
    dunya = new T3.Group(); scene.add(dunya);
    gemi = null;
    if (sv.gemi) { gemi = new T3.Group(); gemi.position.set(sv.gemi.cx, sv.gemi.h, sv.gemi.cz); dunya.add(gemi); }
    const B = { yer: {}, renk: new Birlesik(), parlak: new Birlesik(), gYer: {}, gRenk: new Birlesik(), makine: new Birlesik() };
    const yerB = (p) => { const k = p.gemi ? 'gYer' : 'yer'; return (B[k][p.zem] ||= new Birlesik()); };
    animler = [];
    kesitli = sv.tema === 'insaat';
    renderer.localClippingEnabled = kesitli;
    if (kesitli) insaatKur(B);
    // zemin parçaları
    if (!kesitli) sv.parcalar.forEach(p => {
      const b = yerB(p), ox = p.gemi ? -sv.gemi.cx : 0, oy = p.gemi ? -sv.gemi.h : 0, oz = p.gemi ? -sv.gemi.cz : 0;
      const sx = p.x1 - p.x0, sz = p.z1 - p.z0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
      const alt = Math.min(p.h0, p.h1) - (sv.tema === 'vapur' ? 0.25 : 1.2);
      if (p.tip === 'duz') kutu(b, cx + ox, (p.h0 + alt) / 2 + oy, cz + oz, sx, p.h0 - alt, sz, 0xffffff, 0, 1.6);
      else if (p.tip === 'rampa') {
        const n = 16;
        for (let i = 0; i < n; i++) {
          const u0 = i / n, u1 = (i + 1) / n, h = p.h0 + (p.h1 - p.h0) * (u0 + u1) / 2;
          const [ax0, ax1] = p.ax === 'z' ? [p.z0, p.z1] : [p.x0, p.x1];
          let a0 = ax0 + (ax1 - ax0) * u0, a1 = ax0 + (ax1 - ax0) * u1; if (p.sgn < 0) { a0 = ax1 - (ax1 - ax0) * u0; a1 = ax1 - (ax1 - ax0) * u1; }
          const ca = (a0 + a1) / 2, la = Math.abs(a1 - a0) + 0.02;
          if (p.ax === 'z') kutu(b, cx, (h + alt) / 2, ca, sx, h - alt, la, 0xffffff, 0, 1.6); else kutu(b, ca, (h + alt) / 2, cz, la, h - alt, sz, 0xffffff, 0, 1.6);
        }
      } else {
        const n = p.n + 1;
        for (let k = 0; k <= p.n; k++) {
          const h = p.h0 + (p.h1 - p.h0) * k / n;
          const [ax0, ax1] = p.ax === 'z' ? [p.z0, p.z1] : [p.x0, p.x1];
          const L = ax1 - ax0;
          let a0 = ax0 + L * k / n, a1 = ax0 + L * (k + 1) / n; if (p.sgn < 0) { a0 = ax1 - L * k / n; a1 = ax1 - L * (k + 1) / n; }
          const ca = (a0 + a1) / 2, la = Math.abs(a1 - a0);
          if (p.ax === 'z') kutu(b, cx, (h + alt) / 2, ca, sx, h - alt, la, 0xffffff, 0, 1.6); else kutu(b, ca, (h + alt) / 2, cz, la, h - alt, sz, 0xffffff, 0, 1.6);
          // basamak burnu
          const bur = p.ax === 'z' ? [cx, h + 0.01, p.sgn > 0 ? Math.min(a0, a1) + 0.03 : Math.max(a0, a1) - 0.03, sx, 0.03, 0.06] : [p.sgn > 0 ? Math.min(a0, a1) + 0.03 : Math.max(a0, a1) - 0.03, h + 0.01, cz, 0.06, 0.03, sz];
          if (k > 0) kutu(B.renk, ...bur, 0x6a5a4a);
        }
      }
      if (p.kopru) { // iskele köprüsü korkulukları
        const yanlar = p.ax === 'z' ? [[p.x0, cz], [p.x1, cz]] : [[cx, p.z0], [cx, p.z1]];
        yanlar.forEach(([x, z]) => { kutu(B.renk, x, p.h0 + 0.9, z, p.ax === 'z' ? 0.08 : sx, 0.08, p.ax === 'z' ? sz : 0.08, 0xd8d8d8); });
      }
    });
    if (!kesitli) duvarlar(B);
    sv.engeller.forEach(E => engelCiz(E, E.gemi ? { b: B.gRenk, ox: -sv.gemi.cx, oy: -sv.gemi.h, oz: -sv.gemi.cz } : { b: B.renk, ox: 0, oy: 0, oz: 0 }, B));
    sv.cesmeler.forEach(C => cesmeCiz(C, C && sv.gemi && D.zeminTuru(sv, C.x, C.z)?.gemi ? { b: B.gRenk, ox: -sv.gemi.cx, oy: -sv.gemi.h, oz: -sv.gemi.cz } : { b: B.renk, ox: 0, oy: 0, oz: 0 }, B));
    temaSus(B);
    yolOklari(B);
    // birleşikleri sahneye ekle
    const kes = kesitli ? { clippingPlanes: [kesit], clipShadows: true } : {};
    const zemMat = z => new T3.MeshLambertMaterial({ map: doku(z), vertexColors: true, ...kes });
    Object.entries(B.yer).forEach(([z, b]) => { const m = b.mesh(zemMat(z), kesitli); if (m) dunya.add(m); });
    Object.entries(B.gYer).forEach(([z, b]) => { const m = b.mesh(zemMat(z), false); if (m) gemi.add(m); });
    const renkMat = new T3.MeshLambertMaterial({ vertexColors: true, ...kes });
    const m1 = B.renk.mesh(renkMat); if (m1) dunya.add(m1);
    const m2 = B.gRenk.mesh(renkMat); if (m2) gemi.add(m2);
    const m3 = B.parlak.mesh(new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, ...kes }), false); if (m3) dunya.add(m3);
    const m4 = B.makine.mesh(new T3.MeshLambertMaterial({ vertexColors: true })); if (m4) dunya.add(m4);
    // deniz
    deniz = null;
    if (sv.tema === 'vapur') {
      denizTex = doku('deniz'); denizTex.repeat.set(60, 60);
      deniz = new T3.Mesh(new T3.PlaneGeometry(400, 400), new T3.MeshLambertMaterial({ color: 0x5aa6d0, map: denizTex }));
      deniz.rotation.x = -Math.PI / 2; deniz.position.set(sv.gemi.cx, -0.9, sv.gemi.cz); deniz.receiveShadow = true;
      dunya.add(deniz);
    }
    // bitiş işareti
    if (sv.bitis) {
      const B2 = sv.bitis, gy = B2.y ?? D.zeminSabit(sv, B2.x, B2.z) ?? 0;
      const halkaM = new T3.Mesh(new T3.RingGeometry(B2.r - 0.18, B2.r, 40), new T3.MeshBasicMaterial({ color: 0x5aff8a, transparent: true, opacity: 0.6, side: T3.DoubleSide }));
      halkaM.rotation.x = -Math.PI / 2; halkaM.position.set(B2.x, gy + 0.03, B2.z); dunya.add(halkaM);
      const yazi = etiketYap(sv.mod === 'insaat' ? '👷 Ustalar çay bekliyor' : no === 5 ? '🚪 Müşteri' : no === 3 ? '⚓ Karşı kıyı' : '🏁 Buraya', '#3aaa5a', 1.4);
      yazi.position.set(B2.x, gy + 2.6, B2.z); dunya.add(yazi);
      sv.bitisM = halkaM;
    }
    // hareketli kalabalık, kediler, martılar
    sv.hareketli.forEach((H, i) => { const g = insanYap(H.tur, i); scene.add(g); hareM.push({ g, tur: H.tur, adim: Math.random() * 6, y: H.y ?? 0 }); });
    sv.kediler.forEach((K, i) => { const g = kediYap(K.ad, i); scene.add(g); kediM.push({ g, adim: 0, y: K.y ?? 0 }); });
    sv.martilar.forEach(Mr => { const g = martiYap(Mr.guvercin); scene.add(g); martiM.push({ g, kanat: Math.random() * 6 }); });
    // kat sahanlığı tabelaları
    (sv.kontrol || []).forEach(K => {
      const e = etiketYap('🚩 ' + K.ad + ' · kayıt', '#d87a1a', 1.0);
      e.position.set(K.x, K.y + 2.3, K.z); e.userData.kesY = K.y; dunya.add(e);
    });
    // kap: akvaryum ya da çay tepsisi
    tank.grup.visible = sv.kap !== 'tepsi'; tank.gorunur = sv.kap !== 'tepsi';
    tepsi.grup.visible = sv.kap === 'tepsi'; tepsi.gorunur = sv.kap === 'tepsi';
    kam.ilk = true;
    return sv;
  }

  // iki nokta arasında boru / kiriş
  const YUKARI = new T3.Vector3(0, 1, 0), DV = new T3.Vector3();
  function cubuk(b, ax, ay, az, bx, by, bz, r, renk) {
    DV.set(bx - ax, by - ay, bz - az); const L = DV.length(); if (L < 0.001) return;
    Q.setFromUnitVectors(YUKARI, DV.normalize());
    M4.compose(P3.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), Q, S3.set(r, L, r));
    b.ekle(GEO.sil, M4, renk);
  }

  // ---------- İnşaat alanı: iskele, kaba inşaat binası, iş makineleri ----------
  function insaatKur(B) {
    const b = B.renk, mk = B.makine;
    const TAHTA = [0xb08850, 0xa07840, 0xc09a60, 0x987040, 0xb89050];
    const BORU = 0x8a929a, SARI = 0xf2b21c;
    const bina = sv.bina;
    const binada = (x, z, pay = 0.3) => bina && x > bina.x0 - pay && x < bina.x1 + pay && z > bina.z0 - pay && z < bina.z1 + pay;
    // geniş toprak zemin
    const zem = new T3.Mesh(new T3.PlaneGeometry(220, 220), new T3.MeshLambertMaterial({ map: (() => { const t = doku('toprak').clone(); t.needsUpdate = true; t.repeat.set(60, 60); return t; })() }));
    zem.rotation.x = -Math.PI / 2; zem.position.set(-4, -0.02, 14); zem.receiveShadow = true; dunya.add(zem);
    sv.parcalar.forEach(p => {
      const sx = p.x1 - p.x0, sz = p.z1 - p.z0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
      if (p.dis) { kutu(B.yer.toprak ||= new Birlesik(), cx, -0.1, cz, sx, 0.2, sz, 0xffffff, 0, 1.6); return; }
      const ust = Math.max(p.h0, p.h1);
      // güverte: tahtalar (eksik tahta = delik), kat sahanlığı beton
      if (p.tip === 'merd') {
        const n = p.n + 1;
        const [ax0, ax1] = p.ax === 'z' ? [p.z0, p.z1] : [p.x0, p.x1], L = ax1 - ax0;
        for (let k = 0; k <= p.n; k++) {
          const h = p.h0 + (p.h1 - p.h0) * k / n;
          let a0 = ax0 + L * k / n, a1 = ax0 + L * (k + 1) / n; if (p.sgn < 0) { a0 = ax1 - L * k / n; a1 = ax1 - L * (k + 1) / n; }
          const ca = (a0 + a1) / 2, la = Math.abs(a1 - a0);
          if (p.ax === 'z') kutu(b, cx, h - 0.03, ca, sx - 0.1, 0.06, la - 0.02, TAHTA[k % 5]); else kutu(b, ca, h - 0.03, cz, la - 0.02, 0.06, sz - 0.1, TAHTA[k % 5]);
          if (k > 0) { if (p.ax === 'z') kutu(b, cx, h - 0.03 - (p.h1 - p.h0) / n / 2, p.sgn > 0 ? Math.min(a0, a1) : Math.max(a0, a1), sx - 0.1, (p.h1 - p.h0) / n, 0.03, 0x6a5030); else kutu(b, p.sgn > 0 ? Math.min(a0, a1) : Math.max(a0, a1), h - 0.03 - (p.h1 - p.h0) / n / 2, cz, 0.03, (p.h1 - p.h0) / n, sz - 0.1, 0x6a5030); }
        }
        // yan kirişler
        const bas = p.sgn > 0 ? ax0 : ax1, son = p.sgn > 0 ? ax1 : ax0;
        [-1, 1].forEach(yn => {
          if (p.ax === 'z') cubuk(b, cx + yn * (sx / 2 - 0.05), p.h0 - 0.1, bas, cx + yn * (sx / 2 - 0.05), p.h1 - 0.1, son, 0.06, BORU);
          else cubuk(b, bas, p.h0 - 0.1, cz + yn * (sz / 2 - 0.05), son, p.h1 - 0.1, cz + yn * (sz / 2 - 0.05), 0.06, BORU);
        });
      } else if (p.zem === 'beton') {
        kutu(B.yer.beton ||= new Birlesik(), cx, ust - 0.13, cz, sx, 0.26, sz, 0xffffff, 0, 2.4);
      } else {
        const boyX = p.kose ? true : p.ax === 'z';   // tahtalar gidişe dik
        const uz = boyX ? sz : sx, n = Math.max(1, Math.round(uz / 0.27));
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n;
          const x = boyX ? cx : p.x0 + sx * u, z = boyX ? p.z0 + sz * u : cz;
          const h = D.parcaYuk(p, x, z);
          const del = D.dusmeBolge(sv, x, z, h);
          if (boyX) {
            // deliğin olduğu yerde tahtayı ikiye böl
            if (del && del.tur === 'delik') { if (del.x0 - p.x0 > 0.1) kutu(b, (p.x0 + del.x0) / 2, h - 0.03, z, del.x0 - p.x0, 0.05, uz / n - 0.025, TAHTA[i % 5]); if (p.x1 - del.x1 > 0.1) kutu(b, (del.x1 + p.x1) / 2, h - 0.03, z, p.x1 - del.x1, 0.05, uz / n - 0.025, TAHTA[i % 5]); continue; }
            kutu(b, x, h - 0.03, z, sx, 0.05, uz / n - 0.025, TAHTA[(i * 3) % 5]);
          } else {
            if (del && del.tur === 'delik') { if (del.z0 - p.z0 > 0.1) kutu(b, x, h - 0.03, (p.z0 + del.z0) / 2, uz / n - 0.025, 0.05, del.z0 - p.z0, TAHTA[i % 5]); if (p.z1 - del.z1 > 0.1) kutu(b, x, h - 0.03, (del.z1 + p.z1) / 2, uz / n - 0.025, 0.05, p.z1 - del.z1, TAHTA[i % 5]); continue; }
            kutu(b, x, h - 0.03, z, uz / n - 0.025, 0.05, sz, TAHTA[(i * 3) % 5]);
          }
        }
        // altında taşıyıcı borular
        if (p.ax === 'z' || p.kose) [p.x0 + 0.08, p.x1 - 0.08].forEach(x => cubuk(b, x, D.parcaYuk(p, x, p.z0 + 0.01) - 0.1, p.z0, x, D.parcaYuk(p, x, p.z1 - 0.01) - 0.1, p.z1, 0.045, BORU));
        else [p.z0 + 0.08, p.z1 - 0.08].forEach(z => cubuk(b, p.x0, D.parcaYuk(p, p.x0 + 0.01, z) - 0.1, z, p.x1, D.parcaYuk(p, p.x1 - 0.01, z) - 0.1, z, 0.045, BORU));
      }
      // kenarlar: korkuluk, korkuluksuz (tehlike şeridi), dikmeler
      const kenarlar = [
        { x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z0, nx: 0, nz: -1 }, { x0: p.x0, z0: p.z1, x1: p.x1, z1: p.z1, nx: 0, nz: 1 },
        { x0: p.x0, z0: p.z0, x1: p.x0, z1: p.z1, nx: -1, nz: 0 }, { x0: p.x1, z0: p.z0, x1: p.x1, z1: p.z1, nx: 1, nz: 0 },
      ];
      kenarlar.forEach(k => {
        const L = Math.hypot(k.x1 - k.x0, k.z1 - k.z0), n = Math.max(1, Math.round(L / 0.5)), parca = L / n;
        let dikme = 0;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n, x = k.x0 + (k.x1 - k.x0) * u, z = k.z0 + (k.z1 - k.z0) * u;
          const h = D.parcaYuk(p, x - k.nx * 0.05, z - k.nz * 0.05);
          const ox = x + k.nx * 0.15, oz = z + k.nz * 0.15;
          const kom = D.parcaBul(sv, ox, oz, h);
          if (kom && Math.abs(kom.y - h) < 0.7) continue;          // yandaki parça
          const ic = binada(ox, oz);
          const sxk = k.nx ? 0.05 : parca + 0.02, szk = k.nz ? 0.05 : parca + 0.02;
          // dikme (iskele direği): bir alt kata kadar iner
          if (dikme++ % 4 === 0) cubuk(b, x - k.nx * 0.05, Math.max(0, h - 3.05), z - k.nz * 0.05, x - k.nx * 0.05, h + (ic ? 0.15 : 1.15), z - k.nz * 0.05, 0.045, BORU);
          if (ic) continue;
          if (D.dusmeBolge(sv, ox, oz, h)) {
            // korkuluk sökülmüş: sarı-siyah tehlike şeridi
            kutu(b, x, h + 0.04, z, sxk, 0.08, szk, i % 2 ? 0x1a1a1a : SARI);
            continue;
          }
          kutu(b, x - k.nx * 0.03, h + 0.55, z - k.nz * 0.03, sxk, 0.05, szk, BORU);
          kutu(b, x - k.nx * 0.03, h + 1.08, z - k.nz * 0.03, sxk, 0.06, szk, 0xd8d8d8);
          kutu(b, x - k.nx * 0.03, h + 0.1, z - k.nz * 0.03, k.nx ? 0.03 : parca, 0.18, k.nz ? 0.03 : parca, 0xd86a2a);   // etek tahtası
          // dış yüzde çapraz bağlantı (her parçanın altında)
          if (i % 6 === 3 && h > 1) cubuk(b, x - k.nx * 0.05 - (k.x1 - k.x0) / L * 1.2, h - 2.9, z - k.nz * 0.05 - (k.z1 - k.z0) / L * 1.2, x - k.nx * 0.05 + (k.x1 - k.x0) / L * 1.2, h - 0.15, z - k.nz * 0.05 + (k.z1 - k.z0) / L * 1.2, 0.03, BORU);
        }
      });
    });
    // kaba inşaat binası: kolonlar, döşemeler, yarım duvarlar, filiz demirleri
    if (bina) {
      const xs = [bina.x0 + 0.25, (bina.x0 + bina.x1) / 2, bina.x1 - 0.25], zs = [bina.z0 + 0.25, (bina.z0 + bina.z1) / 2, bina.z1 - 0.25];
      const bt = B.yer.beton ||= new Birlesik();
      const tepe = bina.cati;
      xs.forEach(x => zs.forEach(z => kutu(bt, x, tepe / 2, z, 0.4, tepe, 0.4, 0xd8d8d8, 0, 2.4)));
      bina.katlar.forEach((h, i) => {
        kutu(bt, (bina.x0 + bina.x1) / 2, h - 0.13, (bina.z0 + bina.z1) / 2, bina.x1 - bina.x0, 0.26, bina.z1 - bina.z0, 0xffffff, 0, 2.4);
        // tuğla duvarlar (alt katlarda daha çok)
        for (let k = 0; k < 4; k++) {
          if ((i + k) % 3 === 2 || i >= 3) continue;
          const yon = k % 2, sx2 = yon ? 0.2 : (bina.x1 - bina.x0) / 2 - 0.4, sz2 = yon ? (bina.z1 - bina.z0) / 2 - 0.4 : 0.2;
          const x = yon ? (k < 2 ? bina.x0 + 0.25 : bina.x1 - 0.25) : (k < 2 ? (xs[0] + xs[1]) / 2 : (xs[1] + xs[2]) / 2);
          const z = yon ? (k < 2 ? (zs[0] + zs[1]) / 2 : (zs[1] + zs[2]) / 2) : (k < 2 ? bina.z0 + 0.25 : bina.z1 - 0.25);
          const yuk = 1.2 + ((i * 3 + k) % 3) * 0.6;
          kutu(b, x, h + yuk / 2, z, sx2, yuk, sz2, 0xb8583a);
          for (let s = 0; s < yuk / 0.25; s++) kutu(b, x, h + s * 0.25 + 0.12, z, sx2 + 0.01, 0.02, sz2 + 0.01, 0xd8c8b0);
        }
        // kalıp tahtaları ve dikmeler (üst kat)
        if (i === bina.katlar.length - 1) for (let k = 0; k < 9; k++) cubuk(b, bina.x0 + 1 + (k % 3) * 2.4, h, bina.z0 + 1 + Math.floor(k / 3) * 2.4, bina.x0 + 1 + (k % 3) * 2.4, h + 0.75, bina.z0 + 1 + Math.floor(k / 3) * 2.4, 0.05, 0xa88a5a);
      });
      kutu(B.yer.beton, (bina.x0 + bina.x1) / 2, tepe - 0.1, (bina.z0 + bina.z1) / 2, bina.x1 - bina.x0, 0.2, bina.z1 - bina.z0, 0xd0d0d0, 0, 2.4);
      xs.forEach(x => zs.forEach(z => { for (let k = 0; k < 4; k++) cubuk(b, x + (k % 2 - 0.5) * 0.2, tepe, z + (Math.floor(k / 2) - 0.5) * 0.2, x + (k % 2 - 0.5) * 0.26, tepe + 0.9, z + (Math.floor(k / 2) - 0.5) * 0.26, 0.015, 0x8a4a2a); }));
    }
    // şantiye çiti
    const C0 = [-24, -5], C1 = [16, 34];
    for (let x = C0[0]; x <= C1[0]; x += 2.5) { kutu(mk, x, 1, C0[1], 2.4, 2, 0.05, (x / 2.5) % 2 ? 0x2a6a4a : 0x3a7a5a); kutu(mk, x, 1, C1[1], 2.4, 2, 0.05, 0x2a6a4a); }
    for (let z = C0[1]; z <= C1[1]; z += 2.5) { kutu(mk, C0[0], 1, z, 0.05, 2, 2.4, 0x2a6a4a); kutu(mk, C1[0], 1, z, 0.05, 2, 2.4, 0x3a7a5a); }
    // malzeme yığınları ve konteyner
    kutu(mk, -17, 1.3, -1, 6, 2.6, 2.5, 0xe8e0d0); kutu(mk, -17, 2.65, -1, 6.2, 0.1, 2.7, 0x5a6a7a);
    for (let i = 0; i < 4; i++) kutu(mk, -18.5 + i * 1.3, 1.2, 0.24, 0.8, 0.8, 0.02, 0x4a7aa8);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) kutu(mk, -2 + i * 1.1, 0.35 + j * 0.62, 26, 1.0, 0.6, 1.0, j % 2 ? 0xb8583a : 0xc8683a);
    for (let i = 0; i < 14; i++) cubuk(mk, 8, 0.1 + (i % 4) * 0.08, 28 + Math.floor(i / 4) * 0.08, 14, 0.1 + (i % 4) * 0.08, 28 + Math.floor(i / 4) * 0.08, 0.02, 0x8a4a2a);
    kure(mk, -4, 0, 30, 4, 2.2, 3, 0xc8a878);   // kum tepesi
    // uzak şehir siluetleri
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, R = 75 + (i % 3) * 12, h = 12 + (i * 7) % 20; kutu(mk, -4 + Math.sin(a) * R, h / 2 - 1, 14 + Math.cos(a) * R, 10, h, 10, [0xb8b0a8, 0xa8b0b8, 0xc8c0b0][i % 3]); }
    // --- hareketli iş makineleri (kesilmez) ---
    const makineGrup = (x, z) => { const g = new T3.Group(); g.position.set(x, 0, z); dunya.add(g); return g; };
    const parcaMesh = (bb, g) => { const m = bb.mesh(new T3.MeshLambertMaterial({ vertexColors: true })); if (m) g.add(m); return m; };
    // kule vinç
    {
      const g = makineGrup(-15, 15.5), sabit = new Birlesik();
      for (let k = 0; k < 4; k++) cubuk(sabit, (k % 2 - 0.5) * 1.4, 0, (Math.floor(k / 2) - 0.5) * 1.4, (k % 2 - 0.5) * 1.4, 24, (Math.floor(k / 2) - 0.5) * 1.4, 0.08, SARI);
      for (let y = 0; y < 24; y += 2) { kutu(sabit, 0, y, -0.7, 1.4, 0.06, 0.06, SARI); kutu(sabit, 0, y, 0.7, 1.4, 0.06, 0.06, SARI); kutu(sabit, -0.7, y, 0, 0.06, 0.06, 1.4, SARI); kutu(sabit, 0.7, y, 0, 0.06, 0.06, 1.4, SARI); cubuk(sabit, -0.7, y, -0.7, 0.7, y + 2, -0.7, 0.03, SARI); cubuk(sabit, -0.7, y, 0.7, 0.7, y + 2, 0.7, 0.03, SARI); }
      kutu(sabit, 0, 0.4, 0, 3, 0.8, 3, 0x6a6a6a);
      parcaMesh(sabit, g);
      const don = new T3.Group(); don.position.y = 24; g.add(don);
      const kol = new Birlesik();
      kutu(kol, 0, 0.6, 0, 1.6, 1.2, 1.6, SARI); kutu(kol, 0.5, 0.7, 0.81, 0.8, 0.6, 0.02, 0x4a8ab8);
      for (let s = -8; s < 26; s += 1.5) { kutu(kol, 0, 1.3, s, 0.06, 0.06, 1.5, SARI); kutu(kol, -0.45, 1.3, s, 0.06, 0.06, 1.5, SARI); kutu(kol, 0.45, 1.3, s, 0.06, 0.06, 1.5, SARI); cubuk(kol, -0.45, 1.3, s, 0, 2.1, s + 0.75, 0.025, SARI); cubuk(kol, 0.45, 1.3, s, 0, 2.1, s + 0.75, 0.025, SARI); }
      kutu(kol, 0, 2.1, 9, 0.06, 0.06, 34, SARI); kutu(kol, 0, 0.9, -7, 2, 1.2, 2.5, 0x8a8a8a);
      cubuk(kol, 0, 2.1, 0, 0, 5, 0, 0.08, SARI); cubuk(kol, 0, 5, 0, 0, 2.1, 20, 0.02, 0x3a3a3a); cubuk(kol, 0, 5, 0, 0, 2.1, -7, 0.02, 0x3a3a3a);
      parcaMesh(kol, don);
      const araba = new T3.Group(); don.add(araba);
      const ab = new Birlesik(); kutu(ab, 0, 1.05, 0, 0.9, 0.3, 0.8, 0x5a5a5a); parcaMesh(ab, araba);
      const halat = new T3.Mesh(new T3.CylinderGeometry(0.02, 0.02, 1, 5), new T3.MeshLambertMaterial({ color: 0x2a2a2a })); araba.add(halat);
      const yuk = new T3.Group(); araba.add(yuk);
      const yb = new Birlesik(); kutu(yb, 0, 0, 0, 1.2, 0.12, 1.2, 0x8a6a3a); for (let i = 0; i < 6; i++) kutu(yb, ((i % 3) - 1) * 0.36, 0.25 + Math.floor(i / 3) * 0.24, 0, 0.34, 0.22, 1.1, 0xb8583a); kure(yb, 0, 1.0, 0, 0.12, 0.12, 0.12, 0xe8a81a); parcaMesh(yb, yuk);
      animler.push({ tur: 'vinc', don, araba, halat, yuk });
    }
    // kepçe (ekskavatör)
    {
      const g = makineGrup(13, 8), sabit = new Birlesik();
      kutu(sabit, -0.9, 0.35, 0, 0.7, 0.7, 3.6, 0x2a2a2a); kutu(sabit, 0.9, 0.35, 0, 0.7, 0.7, 3.6, 0x2a2a2a); kutu(sabit, 0, 0.75, 0, 1.4, 0.2, 1.4, 0x4a4a4a);
      parcaMesh(sabit, g); g.rotation.y = -0.6;
      const govde = new T3.Group(); govde.position.y = 0.85; g.add(govde);
      const gb = new Birlesik(); kutu(gb, 0, 0.55, -0.3, 2.4, 1.1, 2.6, SARI); kutu(gb, -0.55, 1.5, 0.5, 1.1, 1.0, 1.1, SARI); kutu(gb, -0.55, 1.55, 1.06, 0.95, 0.7, 0.02, 0x4a8ab8); kutu(gb, 0, 0.5, -1.7, 2.3, 0.9, 0.5, 0x3a3a3a);
      parcaMesh(gb, govde);
      const bom = new T3.Group(); bom.position.set(0.45, 1.0, 0.9); govde.add(bom);
      const bb = new Birlesik(); kutu(bb, 0, 0, 1.6, 0.4, 0.45, 3.4, SARI); parcaMesh(bb, bom);
      const kol2 = new T3.Group(); kol2.position.set(0, 0, 3.2); bom.add(kol2);
      const kb = new Birlesik(); kutu(kb, 0, -1.1, 0, 0.3, 2.3, 0.35, SARI); parcaMesh(kb, kol2);
      const kova = new T3.Group(); kova.position.set(0, -2.2, 0); kol2.add(kova);
      const kv = new Birlesik(); kutu(kv, 0, -0.2, 0.25, 0.9, 0.5, 0.7, 0x5a5a5a); for (let i = 0; i < 4; i++) koni(kv, (i - 1.5) * 0.2, -0.5, 0.55, 0.05, 0.15, 0x3a3a3a, Math.PI); parcaMesh(kv, kova);
      kure(B.makine, 13 + 2.6, 0, 8 + 3.4, 1.8, 0.9, 1.5, 0x9a7a52);   // kazılan toprak yığını
      animler.push({ tur: 'kepce', govde, bom, kol2, kova });
    }
    // beton mikseri kamyonu
    {
      const g = makineGrup(-14, 5), sabit = new Birlesik();
      kutu(sabit, 0, 0.9, 0, 2.3, 0.4, 6.5, 0x3a3a3a); kutu(sabit, 0, 1.75, 2.6, 2.3, 1.5, 1.6, 0xe8e8e8); kutu(sabit, 0, 2.0, 3.41, 2.0, 0.6, 0.02, 0x4a8ab8);
      [-2.3, -0.9, 2.5].forEach(z => [-1, 1].forEach(s => sil(sabit, s * 1.1, 0.5, z, 0.5, 0.3, 0x1a1a1a, 0, Math.PI / 2)));
      parcaMesh(sabit, g); g.rotation.y = 0.9;
      const tambur = new T3.Group(); tambur.position.set(0, 2.25, -1.0); tambur.rotation.x = -0.25; g.add(tambur);
      const tb = new Birlesik(); sil(tb, 0, 0, 0, 1.1, 3.6, 0xe86a2a, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; kutu(tb, Math.sin(a) * 1.1, Math.cos(a) * 1.1, 0, 0.12, 0.12, 3.4, 0xf8f8f8); } koni(tb, 0, 0, -2.1, 0.8, 0.8, 0xe86a2a, -Math.PI / 2); parcaMesh(tb, tambur);
      animler.push({ tur: 'mikser', tambur });
    }
    // damper kamyon (ileri geri manevra)
    {
      const g = makineGrup(10, 24), sabit = new Birlesik();
      kutu(sabit, 0, 0.9, 0, 2.4, 0.4, 7, 0x3a3a3a); kutu(sabit, 0, 1.8, 2.8, 2.4, 1.6, 1.6, 0xd84a3a); kutu(sabit, 0, 2.05, 3.61, 2.1, 0.6, 0.02, 0x4a8ab8);
      kutu(sabit, 0, 1.9, -1.0, 2.5, 1.6, 4.4, 0x8a8a8a); kutu(sabit, 0, 2.6, -1.0, 2.2, 0.3, 4.0, 0x8a6a48);
      [-2.6, -1.2, 2.6].forEach(z => [-1, 1].forEach(s => sil(sabit, s * 1.15, 0.5, z, 0.5, 0.3, 0x1a1a1a, 0, Math.PI / 2)));
      parcaMesh(sabit, g);
      animler.push({ tur: 'damper', g, z0: 24 });
    }
    // jeneratör
    kutu(mk, 7, 0.6, -3.5, 1.6, 1.2, 1.0, 0xe8b81a); sil(mk, 7.5, 1.4, -3.5, 0.08, 0.5, 0x3a3a3a);
  }

  // açıkta kalan kenarlara duvar
  function duvarlar(B) {
    const tm = TEMA[sv.tema];
    const ADIM = 0.5;
    let evNo = 0;
    sv.parcalar.forEach(p => {
      const kenarlar = [
        { x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z0, nx: 0, nz: -1 }, { x0: p.x0, z0: p.z1, x1: p.x1, z1: p.z1, nx: 0, nz: 1 },
        { x0: p.x0, z0: p.z0, x1: p.x0, z1: p.z1, nx: -1, nz: 0 }, { x0: p.x1, z0: p.z0, x1: p.x1, z1: p.z1, nx: 1, nz: 0 },
      ];
      kenarlar.forEach(k => {
        const kb = p.gemi ? null : new Birlesik();
        const L = Math.hypot(k.x1 - k.x0, k.z1 - k.z0), n = Math.max(1, Math.round(L / ADIM));
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n;
          const x = k.x0 + (k.x1 - k.x0) * u, z = k.z0 + (k.z1 - k.z0) * u;
          if (D.icinde(sv, x + k.nx * 0.06, z + k.nz * 0.06)) continue;
          const ic = D.zeminSabit(sv, x - k.nx * 0.05, z - k.nz * 0.05) ?? 0;
          const parca = L / n + 0.3;
          const sx = k.nx ? 0.3 : parca, sz = k.nz ? 0.3 : parca;
          const wx = x + k.nx * 0.15, wz = z + k.nz * 0.15;
          const og = p.gemi ? { b: B.gRenk, ox: -sv.gemi.cx, oy: -sv.gemi.h, oz: -sv.gemi.cz } : { b: kb, ox: 0, oy: 0, oz: 0 };
          if (sv.tema === 'vapur') {
            if (p.gemi) {
              // gemi korkuluğu + gövde
              kutu(og.b, wx + og.ox, ic + 1.0 + og.oy, wz + og.oz, k.nx ? 0.08 : parca, 0.08, k.nz ? 0.08 : parca, 0xf8f8f8);
              if (i % 2 === 0) kutu(og.b, wx + og.ox, ic + 0.5 + og.oy, wz + og.oz, 0.06, 1.0, 0.06, 0xe8e8e8);
              kutu(og.b, wx + k.nx * 0.2 + og.ox, ic - 0.9 + og.oy, wz + k.nz * 0.2 + og.oz, k.nx ? 0.5 : parca, 1.8, k.nz ? 0.5 : parca, 0xf4f4f0);
              kutu(og.b, wx + k.nx * 0.21 + og.ox, ic - 1.55 + og.oy, wz + k.nz * 0.21 + og.oz, k.nx ? 0.5 : parca, 0.5, k.nz ? 0.5 : parca, 0x1d3f6a);
              if (i % 10 === 4) halka(og.b, wx + k.nx * 0.05 + og.ox, ic + 0.65 + og.oy, wz + k.nz * 0.05 + og.oz, 0.25, 0xff5a3a, k.nx ? Math.PI / 2 : 0, 0);
            } else if (!p.kopru) {
              kutu(og.b, wx, ic - 1, wz, sx, 2.0, sz, 0x6a4a2a);
              if (i % 4 === 0) sil(og.b, wx, ic + 0.25, wz, 0.12, 0.5, 0x3a3a3a);
            }
            continue;
          }
          let h = tm.duvar ? sv.duvar : 3;
          let renk = tm.duvar;
          if (sv.tema === 'yokus' || p.dis) {
            // İstanbul ahşap evleri: her 3 m'de bir başka renk ve yükseklik
            const ev = Math.floor((k.nx ? z : x) / 3 + 100);
            const RENK = [0xe8b27a, 0xd8786a, 0x9ac4a8, 0xf0d890, 0xb8a8d8, 0xe8e0d0, 0x8ab8d8];
            const s = (ev * 7 + (k.nx + 2) * 13 + (k.nz + 2) * 31) % RENK.length;
            renk = RENK[s]; h = 4.2 + ((ev * 5) % 3) * 1.1;
            // pencereler
            if (i % 3 === 1) {
              for (let kat = 1; kat < h / 1.7; kat++) {
                const py = ic + kat * 1.6;
                kutu(og.b, wx - k.nx * 0.17, py, wz - k.nz * 0.17, k.nx ? 0.06 : 0.7, 0.9, k.nz ? 0.06 : 0.7, 0x3a4a5a);
                kutu(og.b, wx - k.nx * 0.18, py, wz - k.nz * 0.18, k.nx ? 0.04 : 0.8, 0.08, k.nz ? 0.04 : 0.8, 0xf8f4e8);
              }
              if ((ev % 3) === 0) kutu(og.b, wx - k.nx * 0.5, ic + 3.4, wz - k.nz * 0.5, k.nx ? 0.7 : 1.6, 1.4, k.nz ? 0.7 : 1.6, renk);   // cumba
            }
            evNo++;
          } else if (sv.tema === 'carsi') {
            if (i % 4 === 1) kutu(og.b, wx - k.nx * 0.16, ic + 1.2, wz - k.nz * 0.16, k.nx ? 0.04 : 1.3, 2.2, k.nz ? 0.04 : 1.3, 0x3a2414);   // dükkân kemeri
            if (i % 4 === 1) yarim(og.b, wx - k.nx * 0.16, ic + 2.3, wz - k.nz * 0.16, 0.65, 0x3a2414);
            if (i % 3 === 0) { kure(B.parlak, wx - k.nx * 0.8, ic + 2.9, wz - k.nz * 0.8, 0.16, 0.2, 0.16, [0xff4a3a, 0x3aaaff, 0xffcc3a, 0x5aff8a][i % 4]); sil(og.b, wx - k.nx * 0.5, ic + 3.25, wz - k.nz * 0.5, 0.01, 0.6, 0x222222, 0, k.nx ? 0.9 : 0, 0); }
          } else if (sv.tema === 'dukkan') {
            if (i % 3 === 1 && h > 2) { kutu(B.parlak, wx - k.nx * 0.2, ic + 1.6, wz - k.nz * 0.2, k.nx ? 0.12 : 0.9, 0.55, k.nz ? 0.12 : 0.9, 0x3ab8e8); kutu(og.b, wx - k.nx * 0.2, ic + 1.25, wz - k.nz * 0.2, k.nx ? 0.2 : 1.0, 0.1, k.nz ? 0.2 : 1.0, 0x2a2a2a); }
          } else if (sv.tema === 'apartman') {
            if (i % 7 === 3) { kutu(og.b, wx - k.nx * 0.16, ic + 1.05, wz - k.nz * 0.16, k.nx ? 0.05 : 0.95, 2.1, k.nz ? 0.05 : 0.95, 0x6a3a1e); kure(og.b, wx - k.nx * 0.2, ic + 1.0, wz - k.nz * 0.2, 0.04, 0.04, 0.04, 0xd8b040); }
            kutu(og.b, wx - k.nx * 0.16, ic + 0.5, wz - k.nz * 0.16, k.nx ? 0.04 : parca, 1.0, k.nz ? 0.04 : parca, 0xb89a70);   // lambri
          }
          kutu(og.b, wx, ic - 0.6 + h / 2 + 0.3, wz, sx, h + 1.2, sz, renk);
        }
        if (kb) { const m = kb.mesh(new T3.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 1 })); if (m) { m.geometry.computeBoundingBox(); m.userData.kutu = m.geometry.boundingBox; dunya.add(m); duvarM.push(m); } }
      });
    });
    void evNo;
  }

  function engelCiz(E, og, B) {
    const b = og.b, cx = (E.x0 + E.x1) / 2 + og.ox, cz = (E.z0 + E.z1) / 2 + og.oz, y = E.y0 + og.oy;
    const sx = E.x1 - E.x0, sz = E.z1 - E.z0, yatay = sx > sz;
    const ry = (E.yon % 2) ? Math.PI / 2 : 0;
    const R = (a, c) => (yatay ? a : c);
    switch (E.tur) {
      case 'raf': {
        // ayaklar + raf tahtaları; her rafta ışıklı küçük akvaryumlar (üstten de görünür)
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c2]) => kutu(b, cx + a * (sx / 2 - 0.04), y + E.h / 2, cz + c2 * (sz / 2 - 0.04), 0.07, E.h, 0.07, 0x5a4030));
        const BR = [0xff7a1a, 0xffd23a, 0xff4a6a, 0x8a5aff];
        for (let k = 0; k < 3; k++) {
          const ky = y + 0.3 + k * 0.62;
          kutu(b, cx, ky - 0.04, cz, sx, 0.06, sz, 0x8a6a4a);
          const n = Math.floor(Math.max(sx, sz) / 0.7);
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n - 0.5, ax = cx + R(t * sx, 0), az = cz + R(0, t * sz);
            kutu(B.parlak, ax, ky + 0.19, az, R(0.55, sx * 0.8), 0.38, R(sz * 0.8, 0.55), [0x3ab8e8, 0x4ad8c8, 0x5aa0ff][(i + k) % 3]);
            kure(b, ax + R(0.08, 0), ky + 0.2, az + R(0, 0.08), 0.06, 0.05, 0.06, BR[(i * 3 + k) % 4]);
          }
        }
        break;
      }
      case 'kova': sil(b, cx, y + E.h / 2, cz, 0.2, E.h, 0x3a8ae8); break;
      case 'cuval':
        kure(b, cx - 0.15, y + 0.3, cz, 0.3, 0.32, 0.3, 0xd8c08a); kure(b, cx + 0.18, y + 0.28, cz + 0.1, 0.28, 0.3, 0.28, 0xc8b07a); kure(b, cx, y + 0.68, cz, 0.27, 0.26, 0.27, 0xe0c890); break;
      case 'tezgah':
        kutu(b, cx, y + 0.48, cz, sx, 0.96, sz, 0x8a5a3a); kutu(b, cx, y + 1.0, cz, sx + 0.06, 0.06, sz + 0.06, 0xd8c8a8);
        kutu(b, cx + R(0.5, 0), y + 1.15, cz + R(0, 0.5), 0.35, 0.25, 0.3, 0x2a2a2a);   // yazar kasa
        kutu(B.parlak, cx - R(0.4, 0), y + 1.2, cz - R(0, 0.4), R(0.6, 0.4), 0.35, R(0.4, 0.6), 0x4ad8e8);
        break;
      case 'akvaryum':
        kutu(b, cx, y + 0.4, cz, sx, 0.8, sz, 0x2a2a2a);
        kutu(B.parlak, cx, y + 1.15, cz, sx * 0.95, 0.68, sz * 0.95, 0x2ab0f0);
        kutu(b, cx, y + 1.52, cz, sx, 0.06, sz, 0x2a2a2a);
        break;
      case 'saksi':
        sil(b, cx, y + 0.18, cz, Math.min(sx, sz) * 0.42, 0.36, 0xc0603a);
        kure(b, cx, y + 0.55, cz, Math.min(sx, sz) * 0.5, 0.35, Math.min(sx, sz) * 0.5, 0x3a9a4a);
        if (E.h > 1) kure(b, cx, y + 0.95, cz, 0.3, 0.45, 0.3, 0x2f8a3e);
        break;
      case 'araba': {
        const renk = [0xd84a3a, 0x3a7ad8, 0xe8e8e8, 0xf0c030][Math.floor(cx * 7 + cz) & 3];
        kutu(b, cx, y + 0.55, cz, sx, 0.6, sz, renk);
        kutu(b, cx, y + 1.08, cz, R(sx * 0.55, sx * 0.9), 0.5, R(sz * 0.9, sz * 0.55), renk);
        kutu(b, cx, y + 1.08, cz, R(sx * 0.5, sx * 0.92), 0.36, R(sz * 0.92, sz * 0.5), 0x2a3a4a);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => sil(b, cx + a * sx * 0.36, y + 0.28, cz + c * sz * 0.36, 0.28, 0.2, 0x1a1a1a, 0, yatay ? 0 : Math.PI / 2, yatay ? Math.PI / 2 : 0));
        break;
      }
      case 'manav':
        kutu(b, cx, y + 0.45, cz, sx, 0.9, sz, 0x8a6a3a);
        for (let i = 0; i < 5; i++) kure(b, cx + (Math.random() - 0.5) * sx * 0.7, y + 1.05, cz + (Math.random() - 0.5) * sz * 0.7, 0.2, 0.18, 0.2, 0x3e9a3a);
        for (let i = 0; i < 8; i++) kure(b, cx + (Math.random() - 0.5) * sx * 0.8, y + 0.98, cz + (Math.random() - 0.5) * sz * 0.8, 0.07, 0.07, 0.07, 0xff9a1a);
        sil(b, cx, y + 1.6, cz, 0.03, 1.2, 0x5a4030);
        koni(b, cx, y + 2.25, cz, 1.0, 0.4, 0xe84a3a);
        break;
      case 'cop': sil(b, cx, y + 0.5, cz, 0.28, 1.0, 0x5a6a5a); sil(b, cx, y + 1.02, cz, 0.3, 0.06, 0x3a4a3a); break;
      case 'bank':
        for (let k = 0; k < 3; k++) kutu(b, cx, y + 0.42, cz + R(0, (k - 1) * 0.16) * 0 + 0, R(sx, sx), 0.04, R(sz, sz), 0x9a6a3a);
        kutu(b, cx, y + 0.21, cz, sx * 0.9, 0.42, sz * 0.3, 0x5a5a5a);
        kutu(b, cx + R(0, sx * 0.45), y + 0.7, cz + R(sz * 0.45, 0), R(sx, 0.05), 0.5, R(0.05, sz), 0x9a6a3a);
        break;
      case 'cayocagi':
        kutu(b, cx, y + 0.55, cz, sx, 1.1, sz, 0x7a4a2a); kutu(b, cx, y + 1.12, cz, sx, 0.04, sz, 0xd8d0c0);
        sil(b, cx, y + 1.35, cz, 0.16, 0.45, 0xc8c8d0); sil(b, cx, y + 1.62, cz, 0.11, 0.12, 0xb8b8c0);
        for (let i = 0; i < 4; i++) sil(B.parlak, cx + R((i - 1.5) * 0.25, 0.25), y + 1.2, cz + R(0.25, (i - 1.5) * 0.25), 0.04, 0.1, 0xc84a2a);
        break;
      case 'direk':
        sil(b, cx, y + E.h / 2, cz, 0.08, E.h, 0xe8e8e8);
        halka(b, cx, y + 1.3, cz, 0.28, 0xff5a3a, 0, 0);
        break;
      case 'tezgah2': {
        const renk = [0xe84a3a, 0x3a9ae8, 0xe8c03a, 0x5ac85a][Math.floor(Math.abs(cx + cz)) % 4];
        kutu(b, cx, y + 0.5, cz, sx, 1.0, sz, 0x7a5030);
        const BAH = [0xd84a1a, 0xe8b81a, 0x8a3a1a, 0x4a8a2a, 0xc82a5a];
        for (let i = 0; i < 4; i++) koni(b, cx + R((i - 1.5) * sx * 0.22, 0), y + 1.15, cz + R(0, (i - 1.5) * sz * 0.22), 0.17, 0.3, BAH[(i + Math.floor(cz)) % 5 < 0 ? 0 : (i + Math.abs(Math.floor(cz))) % 5]);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => sil(b, cx + a * sx * 0.45, y + 1.5, cz + c * sz * 0.45, 0.03, 1.0, 0x5a4030));
        kutu(b, cx, y + 2.05, cz, sx + 0.2, 0.08, sz + 0.2, renk);
        kutu(b, cx, y + 2.1, cz, sx * 0.5, 0.08, sz * 0.5, 0xffffff);
        break;
      }
      case 'seyyar':
        kutu(b, cx, y + 0.75, cz, sx, 0.5, sz, 0xb04a2a);
        kutu(B.parlak, cx, y + 1.15, cz, sx * 0.9, 0.3, sz * 0.9, 0xf8e8b8);
        for (let i = 0; i < 4; i++) halka(b, cx + (i - 1.5) * 0.2, y + 1.06, cz, 0.08, 0xc8822a);
        [[-1, 0], [1, 0]].forEach(([a]) => sil(b, cx + a * sx * 0.4, y + 0.25, cz, 0.25, 0.08, 0x2a2a2a, 0, Math.PI / 2));
        break;
      case 'asansor':
        kutu(b, cx, y + E.h / 2, cz, sx, E.h, sz, 0x8a8a92);
        kutu(b, cx + R(0, 0.36 * Math.sign(-cx || 1)), y + 1.0, cz, R(sx * 0.8, 0.04), 1.9, R(0.04, sz * 0.8), 0xb8b8c0);
        break;
      case 'posta': kutu(b, cx, y + 1.1, cz, sx, 0.8, sz, 0xb89a50); for (let i = 0; i < 3; i++) kutu(b, cx, y + 0.85 + i * 0.25, cz, sx + 0.02, 0.02, sz + 0.02, 0x5a4a2a); sil(b, cx, y + 0.35, cz, 0.04, 0.7, 0x5a4a2a); break;
      case 'ayakkabilik':
        kutu(b, cx, y + E.h / 2, cz, sx, E.h, sz, 0x8a5a3a);
        [0x2a2a2a, 0xe84a3a, 0x3a6ae8].forEach((r, i) => kutu(b, cx + (i - 1) * 0.15, y + E.h + 0.05, cz, 0.1, 0.1, 0.25, r));
        break;
      case 'musteriKapi':
        kutu(b, cx, y + 1.05, cz, sx, 2.1, sz, 0x6a2a1a);
        kutu(b, cx, y + 1.6, cz - 0.11, 0.3, 0.14, 0.02, 0xe8d090);
        kure(b, cx + 0.35, y + 1.0, cz - 0.12, 0.05, 0.05, 0.05, 0xd8b040);
        kutu(b, cx, y + 0.01, cz - 0.6, 0.9, 0.02, 0.5, 0x8a2a2a);
        break;
      case 'kum':
        kure(b, cx, y, cz, sx * 0.55, E.h, sz * 0.55, 0xd8b878); kure(b, cx + sx * 0.2, y, cz - sz * 0.1, sx * 0.35, E.h * 0.8, sz * 0.4, 0xc8a868);
        cubuk(b, cx - sx * 0.2, y + 0.2, cz, cx + sx * 0.1, y + 1.1, cz + 0.1, 0.03, 0x8a6a3a); kutu(b, cx - sx * 0.25, y + 0.18, cz - 0.02, 0.22, 0.04, 0.28, 0x5a5a5a);   // kürek
        break;
      case 'tugla':
        kutu(b, cx, y + 0.06, cz, sx, 0.12, sz, 0x8a6a3a);
        for (let k = 0; k < 4; k++) kutu(b, cx, y + 0.22 + k * 0.15, cz, sx * 0.94, 0.14, sz * 0.94, k % 2 ? 0xb8583a : 0xc8683a);
        kutu(b, cx, y + 0.45, cz, sx * 0.97, 0.03, sz * 0.97, 0x2a5aa8); kutu(b, cx, y + 0.7, cz, sx * 0.97, 0.03, sz * 0.97, 0x2a5aa8); // çember
        break;
      case 'cimento':
        for (let k = 0; k < 5; k++) kutu(b, cx + ((k % 2) - 0.5) * R(sx * 0.45, 0), y + 0.11 + Math.floor(k / 2) * 0.2, cz + ((k % 2) - 0.5) * R(0, sz * 0.45), R(sx * 0.48, sx * 0.9), 0.18, R(sz * 0.9, sz * 0.48), 0xd8d0c0);
        kutu(b, cx, y + 0.12, cz, R(sx * 0.2, sx * 0.92), 0.02, R(sz * 0.92, sz * 0.2), 0x3a6ab8);
        break;
      case 'demir':
        for (let k = 0; k < 12; k++) { const o = (k % 6 - 2.5) * 0.06, yk = y + 0.06 + Math.floor(k / 6) * 0.07; if (yatay) cubuk(b, cx - sx / 2, yk, cz + o, cx + sx / 2, yk, cz + o, 0.02, 0x8a4a2a); else cubuk(b, cx + o, yk, cz - sz / 2, cx + o, yk, cz + sz / 2, 0.02, 0x8a4a2a); }
        kutu(b, cx, y + 0.02, cz, sx * 0.3, 0.04, sz * 0.9, 0x6a5030);
        break;
      case 'ustalar': {
        kutu(b, cx, y + 0.22, cz, sx, 0.08, sz, 0x8a6a3a); kutu(b, cx, y + 0.1, cz, sx * 0.9, 0.2, sz * 0.3, 0x5a5a5a);
        const n = 3;
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n - 0.5, ux = cx + R(0, t * sx), uz = cz + R(t * sz, 0);
          kutu(b, ux, y + 0.62, uz, 0.38, 0.55, 0.3, [0x3a6ab8, 0xd86a2a, 0x5a8a3a][k]);
          kure(b, ux, y + 1.03, uz, 0.15, 0.15, 0.15, 0xe8b890); yarim(b, ux, y + 1.1, uz, 0.18, [0xf2d21c, 0xf8f8f8, 0xf2b21c][k]);
          kutu(b, ux, y + 0.32, uz + R(0.25, 0), 0.3, 0.12, 0.3, 0x2a3a5a);
        }
        break;
      }
      default: kutu(b, cx, y + E.h / 2, cz, sx, E.h, sz, 0x888888);
    }
    void ry;
  }
  function cesmeCiz(C, og, B) {
    const b = og.b, x = C.x + og.ox, z = C.z + og.oz, y = (C.y ?? D.zeminSabit(sv, C.x, C.z) ?? 0) + og.oy;
    const yat = C.yon % 2 === 1;   // yol x yönünde: çeşme z'ye bakar
    const sx = yat ? 1.1 : 0.7, sz = yat ? 0.7 : 1.1;
    if (C.tur === 'semaver') {
      // çaycı ocağı: masa, iki katlı semaver, ince belli bardaklar
      kutu(b, x, y + 0.45, z, sx * 0.9, 0.9, sz * 0.9, 0x8a5a3a); kutu(b, x, y + 0.92, z, sx * 0.95, 0.04, sz * 0.95, 0xe8e0d0);
      sil(b, x, y + 1.2, z, 0.17, 0.5, 0xd8b048); sil(b, x, y + 1.47, z, 0.2, 0.04, 0xb89038); sil(b, x, y + 1.58, z, 0.11, 0.2, 0xe8e8f0); kure(b, x, y + 1.7, z, 0.06, 0.06, 0.06, 0x2a2a2a);
      for (let i = 0; i < 4; i++) sil(B.parlak, x + (yat ? (i - 1.5) * 0.16 : 0.25), y + 1.0, z + (yat ? 0.25 : (i - 1.5) * 0.16), 0.035, 0.1, 0xb5361a);
      const isaret = etiketYap('🍵 Çaycı', '#c84a2a', 0.9);
      isaret.position.set(C.x, y - og.oy + 2.2, C.z); dunya.add(isaret); isaret.userData.kesY = y;
      return;
    }
    if (C.tur === 'cesme') {
      kutu(b, x, y + 0.9, z, sx, 1.8, sz, 0xe8e0d0);
      yarim(b, x, y + 1.8, z, 0.45, 0xd8d0c0);
      kutu(b, x, y + 0.25, z, sx + 0.2, 0.5, sz + 0.2, 0xd0c8b8);
      kutu(B.parlak, x, y + 0.48, z, sx - 0.1, 0.05, sz - 0.1, 0x4ab8e8);
      kutu(b, x, y + 1.0, z, yat ? 0.5 : 0.04, 0.7, yat ? 0.04 : 0.5, 0xa89880);
    } else if (C.tur === 'musluk') {
      kutu(b, x, y + 0.5, z, sx, 1.0, sz, 0xb8c0c8);
      kutu(B.parlak, x, y + 1.0, z, sx - 0.1, 0.04, sz - 0.1, 0x7ac8e8);
      sil(b, x, y + 1.15, z, 0.03, 0.3, 0xd8d8d8);
    } else {
      sil(b, x, y + 0.3, z, 0.6, 0.6, 0xe0d8c8); sil(B.parlak, x, y + 0.58, z, 0.55, 0.04, 0x4ab8e8);
      sil(b, x, y + 0.9, z, 0.1, 0.8, 0xd0c8b8); yarim(b, x, y + 1.3, z, 0.25, 0x5a8a6a);
    }
    // su işareti
    const isaret = etiketYap('💧 Çeşme', '#2a8ae8', 0.9);
    isaret.position.set(C.x, y - og.oy + 2.3, C.z); dunya.add(isaret);
  }
  // temaya göre süsler
  function temaSus(B) {
    const b = B.renk;
    // uzakta İstanbul silueti (camiler, kule)
    const uzak = (sv.tema === 'yokus' || sv.tema === 'vapur' || sv.no === 1);
    if (uzak) {
      const cx = sv.yol[sv.yol.length - 1][0], cz = sv.yol[sv.yol.length - 1][1];
      for (let i = 0; i < 6; i++) {
        const a = -1.2 + i * 0.5 + (sv.no * 0.3), R = 70 + (i % 3) * 12;
        const x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R, y = -2;
        const s = 1 + (i % 2) * 0.4;
        kutu(b, x, y + 4 * s, z, 12 * s, 8 * s, 12 * s, 0xb8b0a8);
        yarim(b, x, y + 8 * s, z, 5.5 * s, 0x9aa0a8);
        [[-1, -1], [1, 1], [1, -1], [-1, 1]].slice(0, 2 + (i % 3)).forEach(([u, v]) => { sil(b, x + u * 7 * s, y + 9 * s, z + v * 7 * s, 0.45 * s, 18 * s, 0xc8c0b8); koni(b, x + u * 7 * s, y + 19 * s, z + v * 7 * s, 0.6 * s, 2.5 * s, 0x8a929a); });
      }
      if (sv.tema === 'vapur') { const x = cx + 40, z = cz + 50; sil(b, x, 10, z, 3, 20, 0xb8a890); koni(b, x, 22, z, 3.6, 5, 0x5a6a7a); }
    }
    if (sv.tema === 'vapur' && sv.gemi) {
      // iskele direkleri ve bayrak
      sv.parcalar.filter(p => !p.gemi).forEach(p => { for (const [x, z] of [[p.x0, p.z0], [p.x1, p.z0], [p.x0, p.z1], [p.x1, p.z1]]) sil(b, x, -1.2, z, 0.15, 2.4, 0x4a3a2a); });
      const g = sv.gemi, og = { ox: -g.cx, oy: -g.h, oz: -g.cz };
      sil(B.gRenk, g.x1 - 0.4 + og.ox, g.h + 2.0 + og.oy, g.z1 - 1.5 + og.oz, 0.05, 4, 0xe8e8e8);
      kutu(B.gRenk, g.x1 - 0.4 + og.ox, g.h + 3.6 + og.oy, g.z1 - 1.0 + og.oz, 0.03, 0.6, 0.9, 0xe02a2a);
    }
  }
  // yerdeki tebeşir okları (yol boyunca)
  function yolOklari(B) {
    for (let s = 3; s < sv.yolBoy - 2; s += 4.5) {
      const p = D.yolNokta(sv, s), y = kesitli ? D.zeminSabit(sv, p.x, p.z, p.y) : D.zeminSabit(sv, p.x, p.z);
      if (y === null) continue;
      const tp = kesitli ? D.zeminTuru(sv, p.x, p.z, p.y) : D.zeminTuru(sv, p.x, p.z); if (tp?.gemi || tp?.tip === 'merd') continue;
      if (kesitli && (tp?.dis || D.dusmeBolge(sv, p.x, p.z, y))) continue;
      const yaw = Math.atan2(p.tx, p.tz);
      B.parlak.ekle(GEO.koni, matris(p.x, y + 0.02, p.z, 0.25, 0.4, 0.02, yaw, Math.PI / 2), 0xffffff);
      void yaw;
    }
  }

  // ---------- Yazı etiketi ----------
  function etiketYap(yazi, renk = '#333', olcek = 1) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    g.font = 'bold 44px Nunito, sans-serif';
    const w = Math.ceil(g.measureText(yazi).width) + 36;
    c.width = w; c.height = 64;
    g.font = 'bold 44px Nunito, sans-serif';
    g.fillStyle = 'rgba(20,24,32,0.72)'; g.beginPath(); g.roundRect(0, 4, w, 56, 20); g.fill();
    g.strokeStyle = renk; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(yazi, 18, 34);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace;
    const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    s.scale.set(w / 64 * 0.45 * olcek, 0.45 * olcek, 1);
    s.renderOrder = 10;
    return s;
  }

  // ---------- Akvaryum ----------
  function tankYap() {
    const grup = new T3.Group();
    const L = TK.L, W = TK.W, H = TK.H;
    const camMat = new T3.MeshPhongMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.22, shininess: 120, specular: 0xffffff, side: T3.DoubleSide, depthWrite: false });
    const gizli = new T3.MeshBasicMaterial({ visible: false });
    const cam = new T3.Mesh(new T3.BoxGeometry(W, H, L), [camMat, camMat, gizli, camMat, camMat, camMat]);
    cam.renderOrder = 3;
    grup.add(cam);
    // çerçeve
    const cerceve = new Birlesik(), C = 0x1f4a3a, t = 0.05;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => kutu(cerceve, a * W / 2, 0, b * L / 2, t, H + t, t, C));
    [-1, 1].forEach(yy => { kutu(cerceve, 0, yy * H / 2, -L / 2, W + t, t, t, C); kutu(cerceve, 0, yy * H / 2, L / 2, W + t, t, t, C); kutu(cerceve, -W / 2, yy * H / 2, 0, t, t, L + t, C); kutu(cerceve, W / 2, yy * H / 2, 0, t, t, L + t, C); });
    // tutamaklar (iki uçta)
    [-1, 1].forEach(b => kutu(cerceve, 0, TUT(), b * (L / 2 + 0.05), W * 0.8, 0.05, 0.06, 0x2a2a2a));
    const cm = cerceve.mesh(new T3.MeshLambertMaterial({ vertexColors: true }));
    grup.add(cm);
    // çakıl
    const cakil = new T3.Mesh(new T3.BoxGeometry(W - 0.04, 0.07, L - 0.04), new T3.MeshLambertMaterial({ map: doku('cakil') }));
    cakil.position.y = -H / 2 + 0.04; grup.add(cakil);
    // bitkiler + küçük kale
    const bitki = new Birlesik();
    [[-0.25, -0.6], [0.28, 0.65], [0.2, -0.75]].forEach(([x, z], i) => { for (let k = 0; k < 3; k++) koni(bitki, x + (k - 1) * 0.05, -H / 2 + 0.2 + k * 0.03, z, 0.04, 0.35 + k * 0.08, [0x3aa84a, 0x5ac85a, 0x2a8a3a][(i + k) % 3]); });
    kutu(bitki, -0.2, -H / 2 + 0.17, 0.45, 0.18, 0.22, 0.18, 0xb89a7a); kutu(bitki, -0.2, -H / 2 + 0.3, 0.45, 0.1, 0.1, 0.1, 0xa88a6a);
    const bm = bitki.mesh(new T3.MeshLambertMaterial({ vertexColors: true }), false); grup.add(bm);
    // su
    const suGrup = new T3.Group(); suGrup.position.y = -H / 2 + 0.07; grup.add(suGrup);
    const suGeo = new T3.BoxGeometry(W - 0.05, 1, L - 0.05); suGeo.translate(0, 0.5, 0);
    const suMat = new T3.MeshPhongMaterial({ color: 0x2a9ae8, transparent: true, opacity: 0.55, shininess: 80, depthWrite: false });
    const su = new T3.Mesh(suGeo, suMat); su.renderOrder = 2; suGrup.add(su);
    // balıklar
    const baliklar = [];
    // kabarcıklar
    const kabarcik = [];
    const kbMat = new T3.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.6 });
    for (let i = 0; i < 7; i++) { const k = new T3.Mesh(new T3.SphereGeometry(0.018, 6, 4), kbMat); k.userData = { x: (Math.random() - 0.5) * 0.6, z: (Math.random() - 0.5) * 1.4, h: Math.random() }; suGrup.add(k); kabarcik.push(k); }
    // çatlaklar
    const catlakMesh = [1, 2, 3].map(n => {
      const m = new T3.Mesh(new T3.BoxGeometry(W + 0.012, H + 0.01, L + 0.012), [1, 1, 0, 0, 1, 1].map(v => (v ? new T3.MeshBasicMaterial({ map: doku('catlak' + n), transparent: true, depthWrite: false }) : gizli)));
      m.visible = false; m.renderOrder = 4; grup.add(m); return m;
    });
    grup.traverse(o => { if (o.isMesh && o !== cam && o.material !== suMat) o.castShadow = true; });
    const golge = new T3.Mesh(new T3.BoxGeometry(W, H, L), new T3.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); golge.castShadow = true; grup.add(golge);
    grup.rotation.order = 'YXZ';
    return { grup, su, suGrup, suMat, cam, baliklar, kabarcik, catlakMesh, gorunur: true };
  }
  function TUT() { return sv && sv.kap === 'tepsi' ? Motor.KAPLAR.tepsi.TUT : Motor.TUTAMAK; }
  function kapH() { return sv && sv.kap === 'tepsi' ? Motor.KAPLAR.tepsi.H : TK.H; }
  // ---------- Dev çay tepsisi: 10 ince belli bardak ----------
  const BOY = 2.5;   // bardaklar uzaktan görünsün diye biraz büyük
  function tepsiYap() {
    const grup = new T3.Group();
    const L = TK.L, W = TK.W, H = Motor.KAPLAR.tepsi.H;
    const alt = -H / 2;
    const tb = new Birlesik(), GUMUS = 0xc8ccd4;
    kutu(tb, 0, alt + 0.012, 0, W, 0.025, L, GUMUS);
    [-1, 1].forEach(s => { kutu(tb, s * W / 2, alt + 0.035, 0, 0.025, 0.05, L, 0xb8bcc4); kutu(tb, 0, alt + 0.035, s * L / 2, W, 0.05, 0.025, 0xb8bcc4); });
    [-1, 1].forEach(s => { kutu(tb, -0.3, alt + 0.05, s * (L / 2 + 0.06), 0.05, 0.025, 0.12, GUMUS); kutu(tb, 0.3, alt + 0.05, s * (L / 2 + 0.06), 0.05, 0.025, 0.12, GUMUS); kutu(tb, 0, alt + 0.05, s * (L / 2 + 0.12), 0.65, 0.03, 0.04, GUMUS); });
    // süs: kabartma çizgiler
    for (let i = 0; i < 6; i++) kutu(tb, 0, alt + 0.026, -L / 2 + 0.16 + i * 0.32, W * 0.8, 0.004, 0.02, 0xa8acb4);
    const tm = tb.mesh(new T3.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x888888 }));
    grup.add(tm);
    // bardaklar
    const profil = [[0, 0], [0.03, 0], [0.032, 0.008], [0.024, 0.045], [0.022, 0.058], [0.029, 0.09], [0.034, 0.11]].map(([r, y]) => new T3.Vector2(r * BOY, y * BOY));
    const bardakGeo = new T3.LatheGeometry(profil, 14);
    const camMat = new T3.MeshPhongMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.35, shininess: 120, specular: 0xffffff, side: T3.DoubleSide, depthWrite: false });
    const cayGeo = new T3.CylinderGeometry(0.029 * BOY, 0.021 * BOY, 1, 12); cayGeo.translate(0, 0.5, 0);
    const cayMat = new T3.MeshLambertMaterial({ color: 0xa8321a, transparent: true, opacity: 0.88 });
    const tabakGeo = new T3.CylinderGeometry(0.06 * BOY, 0.045 * BOY, 0.012, 16);
    const tabakMat = new T3.MeshLambertMaterial({ color: 0xc83a2a });
    const bardaklar = [];
    for (let i = 0; i < 10; i++) {
      const g = new T3.Group();
      g.position.set(i % 2 ? 0.22 : -0.22, alt + 0.03, -0.72 + Math.floor(i / 2) * 0.36);
      const tabak = new T3.Mesh(tabakGeo, tabakMat); tabak.position.y = 0.006; tabak.castShadow = true; g.add(tabak);
      const bardak = new T3.Mesh(bardakGeo, camMat); bardak.position.y = 0.012; bardak.renderOrder = 3; g.add(bardak);
      const cay = new T3.Mesh(cayGeo, cayMat); cay.position.y = 0.014; cay.renderOrder = 2; g.add(cay);
      const kasik = new T3.Mesh(GEO.kutu, new T3.MeshLambertMaterial({ color: 0xd8d8e0 })); kasik.scale.set(0.006, 0.004, 0.09); kasik.position.set(0.07, 0.016, 0.02); g.add(kasik);
      g.userData = { cay };
      grup.add(g); bardaklar.push(g);
    }
    const golge = new T3.Mesh(new T3.BoxGeometry(W, 0.05, L), new T3.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); golge.position.y = alt; golge.castShadow = true; grup.add(golge);
    grup.rotation.order = 'YXZ';
    grup.visible = false;
    return { grup, bardaklar, gorunur: false, onceki: [] };
  }
  function balikYap(tur) {
    const g = new T3.Group();
    const renk = BALIK_RENK[tur] || 0xff8a2a;
    const mat = new T3.MeshLambertMaterial({ color: renk });
    const govde = new T3.Mesh(GEO.kure, mat); govde.scale.set(0.035, tur === 'melek' ? 0.075 : 0.048, 0.085); g.add(govde);
    const kuyruk = new T3.Mesh(GEO.koni, new T3.MeshLambertMaterial({ color: tur === 'beta' ? 0xc82aff : renk })); kuyruk.scale.set(0.012, tur === 'beta' ? 0.09 : 0.055, 0.06); kuyruk.rotation.x = -Math.PI / 2; kuyruk.position.z = -0.1; g.add(kuyruk);
    if (tur === 'palyaco' || tur === 'melek') { const s = new T3.Mesh(GEO.kure, new T3.MeshLambertMaterial({ color: tur === 'melek' ? 0x2a2a2a : 0xffffff })); s.scale.set(0.037, tur === 'melek' ? 0.07 : 0.05, 0.015); g.add(s); }
    const goz = new T3.Mesh(GEO.kure, new T3.MeshBasicMaterial({ color: 0x111111 })); goz.scale.setScalar(0.009); goz.position.set(0.026, 0.012, 0.055); g.add(goz);
    const goz2 = goz.clone(); goz2.position.x = -0.026; g.add(goz2);
    g.scale.setScalar(1.5);
    g.userData = { kuyruk, faz: Math.random() * 6, hiz: 0.5 + Math.random() * 0.5, r: 0.18 + Math.random() * 0.1, rz: 0.45 + Math.random() * 0.18, yk: Math.random() };
    return g;
  }
  function baliklariKur(liste) {
    if (sv && sv.kap === 'tepsi') {
      // bardaklar: yerine koy, hepsi görünür
      tepsi.bardaklar.forEach(g => { if (g.parent !== tepsi.grup) { g.parent?.remove(g); tepsi.grup.add(g); } g.visible = true; });
      tepsi.onceki = [];
      tepsi.grup.visible = true; tepsi.gorunur = true;
      tank.grup.visible = false; tank.gorunur = false;
      return;
    }
    tank.baliklar.forEach(b => { b.parent?.remove(b); });
    tank.baliklar = liste.map(b => { const g = balikYap(b.tur); tank.suGrup.add(g); return g; });
    tank.grup.visible = true; tank.gorunur = true;
    tepsi.grup.visible = false; tepsi.gorunur = false;
  }

  // ---------- Taşıyıcılar ----------
  function karakterYap(renk, ad, bot) {
    const g = new T3.Group();
    const ten = 0xf0c8a0;
    const r = new T3.Color(RENKLER[renk % RENKLER.length]);
    const govdeMat = new T3.MeshLambertMaterial({ color: 0xe8e8e8 });
    const onlukMat = new T3.MeshLambertMaterial({ color: r });
    const bacakMat = new T3.MeshLambertMaterial({ color: 0x2a3a5a });
    const bacaklar = [-1, 1].map(s => { const p = new T3.Group(); p.position.set(s * 0.11, 0.82, 0); const m = new T3.Mesh(GEO.kutu, bacakMat); m.scale.set(0.15, 0.8, 0.17); m.position.y = -0.4; p.add(m); const ay = new T3.Mesh(GEO.kutu, new T3.MeshLambertMaterial({ color: 0x2a2a2a })); ay.scale.set(0.16, 0.08, 0.26); ay.position.set(0, -0.78, 0.04); p.add(ay); g.add(p); return p; });
    const govde = new T3.Mesh(new T3.CapsuleGeometry(0.2, 0.4, 4, 10), govdeMat); govde.position.y = 1.15; g.add(govde);
    const onluk = new T3.Mesh(GEO.kutu, onlukMat); onluk.scale.set(0.34, 0.5, 0.05); onluk.position.set(0, 1.05, 0.19); g.add(onluk);
    const kafa = new T3.Mesh(GEO.kure, new T3.MeshLambertMaterial({ color: ten })); kafa.scale.setScalar(0.16); kafa.position.y = 1.6; g.add(kafa);
    const sapka = new T3.Mesh(GEO.yarim, onlukMat); sapka.scale.set(0.17, 0.12, 0.17); sapka.position.y = 1.64; g.add(sapka);
    const siper = new T3.Mesh(GEO.kutu, onlukMat); siper.scale.set(0.2, 0.025, 0.14); siper.position.set(0, 1.66, 0.17); g.add(siper);
    [-1, 1].forEach(s => { const goz = new T3.Mesh(GEO.kure, new T3.MeshBasicMaterial({ color: 0x1a1a1a })); goz.scale.setScalar(0.022); goz.position.set(s * 0.055, 1.61, 0.145); g.add(goz); });
    const bıyık = new T3.Mesh(GEO.kutu, new T3.MeshBasicMaterial({ color: 0x3a2a1a })); bıyık.scale.set(0.1, 0.022, 0.02); bıyık.position.set(0, 1.55, 0.155); if (renk % 2 === 0) g.add(bıyık);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
    // kollar (dünyada; her kare omuzdan ele çizilir)
    const kolGeo = new T3.CylinderGeometry(0.055, 0.05, 1, 8); kolGeo.rotateX(Math.PI / 2); kolGeo.translate(0, 0, 0.5);
    const kollar = [-1, 1].map(() => { const k = new T3.Mesh(kolGeo, govdeMat); k.castShadow = true; scene.add(k); const el = new T3.Mesh(GEO.kure, new T3.MeshLambertMaterial({ color: ten })); el.scale.setScalar(0.065); scene.add(el); return { k, el }; });
    const et = etiketYap((bot ? '🤖 ' : '') + ad, '#' + r.getHexString(), 0.9);
    scene.add(et);
    const yildiz = etiketYap('💫', '#ffd23a', 0.9); yildiz.visible = false; scene.add(yildiz);
    return { g, bacaklar, govde, kafa, kollar, et, yildiz, adim: 0 };
  }
  function tasiyicilariKur(oyuncular) {
    tasiyicilar.forEach(t => { [t.g, t.et, t.yildiz, ...t.kollar.flatMap(k => [k.k, k.el])].forEach(o => { scene.remove(o); }); temizle(t.g); });
    tasiyicilar = oyuncular.map(p => karakterYap(p.renk, p.ad, p.bot));
  }

  // ---------- Kalabalık, kedi, martı ----------
  function insanYap(tur, i) {
    const g = new T3.Group();
    if (tur === 'vincyuk') {
      // vinçten sarkan tuğla paleti
      const b = new Birlesik();
      kutu(b, 0, 1.0, 0, 1.1, 0.12, 1.1, 0x8a6a3a);
      for (let k = 0; k < 6; k++) kutu(b, ((k % 3) - 1) * 0.34, 1.2 + Math.floor(k / 3) * 0.22, 0, 0.32, 0.2, 1.0, k % 2 ? 0xb8583a : 0xc8683a);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => cubuk(b, a * 0.5, 1.05, c * 0.5, 0, 2.3, 0, 0.012, 0x3a3a3a));
      kure(b, 0, 2.35, 0, 0.1, 0.1, 0.1, 0xe8a81a);
      cubuk(b, 0, 2.4, 0, 0, 16, 0, 0.02, 0x2a2a2a);
      const m = b.mesh(new T3.MeshLambertMaterial({ vertexColors: true })); g.add(m);
      g.userData.bacak = []; g.userData.sallan = true;
      return g;
    }
    if (tur === 'forklift') {
      const b = new Birlesik();
      kutu(b, 0, 0.6, -0.2, 1.1, 0.7, 1.6, 0xf2b21c); kutu(b, 0, 1.4, -0.4, 1.0, 0.08, 1.0, 0x2a2a2a);
      [[-0.45, -0.85], [0.45, -0.85], [-0.45, 0.05], [0.45, 0.05]].forEach(([a, c]) => cubuk(b, a, 0.95, c, a, 1.4, c, 0.03, 0x2a2a2a));
      [-1, 1].forEach(s => { sil(b, s * 0.55, 0.28, 0.3, 0.28, 0.2, 0x1a1a1a, 0, Math.PI / 2); sil(b, s * 0.55, 0.25, -0.75, 0.25, 0.2, 0x1a1a1a, 0, Math.PI / 2); });
      kutu(b, 0, 1.0, 0.68, 0.9, 1.9, 0.1, 0x3a3a3a); [-0.28, 0.28].forEach(s => kutu(b, s, 0.15, 1.1, 0.1, 0.05, 0.9, 0x5a5a5a));
      kutu(b, 0, 0.26, 1.1, 1.0, 0.1, 1.0, 0x8a6a3a); for (let k = 0; k < 3; k++) kutu(b, 0, 0.42 + k * 0.15, 1.1, 0.9, 0.14, 0.9, 0xb8583a);
      kure(b, 0, 1.2, -0.4, 0.15, 0.15, 0.15, 0xe8b890); yarim(b, 0, 1.26, -0.4, 0.17, 0xf2d21c);
      const m = b.mesh(new T3.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; g.add(m);
      g.userData.bacak = [];
      return g;
    }
    const giysi = [0xc84a3a, 0x3a6ab8, 0x5a8a3a, 0x8a5ab8, 0xd8a03a, 0x4a4a4a][i % 6];
    const parca = (geo, renk, sx, sy, sz, x, y, z) => { const m = new T3.Mesh(geo, new T3.MeshLambertMaterial({ color: renk })); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    const bacak = [-1, 1].map(s => { const p = new T3.Group(); p.position.set(s * 0.1, 0.8, 0); const m = new T3.Mesh(GEO.kutu, new T3.MeshLambertMaterial({ color: 0x3a3a4a })); m.scale.set(0.14, 0.8, 0.15); m.position.y = -0.4; m.castShadow = true; p.add(m); g.add(p); return p; });
    if (tur === 'elarabasi') {
      parca(GEO.kutu, 0x8a6a3a, 0.9, 0.35, 1.2, 0, 0.75, 0.75);
      parca(GEO.kutu, 0xd8a050, 0.4, 0.3, 0.4, -0.15, 1.08, 0.6); parca(GEO.kutu, 0xc89040, 0.35, 0.28, 0.35, 0.18, 1.06, 0.95); parca(GEO.kutu, 0xe0b060, 0.38, 0.3, 0.38, 0.05, 1.36, 0.75);
      [-1, 1].forEach(s => { const w = parca(GEO.sil, 0x1a1a1a, 0.22, 0.08, 0.22, s * 0.48, 0.25, 0.75); w.rotation.z = Math.PI / 2; });
    }
    parca(new T3.CapsuleGeometry(0.19, 0.4, 4, 8), tur === 'komsu' ? 0x8a4a6a : giysi, 1, 1, 1, 0, 1.12, 0);
    parca(GEO.kure, 0xe8b890, 0.15, 0.15, 0.15, 0, 1.55, 0);
    if (tur === 'komsu') parca(GEO.kure, 0xd8d0e8, 0.17, 0.16, 0.17, 0, 1.6, -0.02);   // başörtüsü
    else parca(GEO.yarim, [0x2a1a10, 0x8a6a3a, 0x1a1a1a][i % 3], 0.16, 0.12, 0.16, 0, 1.58, 0);
    if (tur === 'isci') {
      parca(GEO.yarim, 0xf2d21c, 0.19, 0.15, 0.19, 0, 1.63, 0);                                   // baret
      parca(GEO.kutu, 0xf8a01a, 0.4, 0.25, 0.26, 0, 1.25, 0);                                     // yelek
      parca(GEO.kutu, 0x8a6a3a, 0.5, 0.08, 0.35, 0.18, 1.48, 0); for (let k = 0; k < 3; k++) parca(GEO.kutu, 0xb8583a, 0.45, 0.12, 0.1, 0.18, 1.58, (k - 1) * 0.11);   // omzunda tuğla
    }
    if (tur === 'simitci') { parca(GEO.sil, 0x8a6a3a, 0.4, 0.04, 0.4, 0, 1.78, 0); for (let k = 0; k < 6; k++) { const h = parca(GEO.halka, 0xc8822a, 0.09, 0.09, 0.09, Math.cos(k) * 0.25, 1.83, Math.sin(k) * 0.25); h.rotation.x = Math.PI / 2; } }
    return g.userData.bacak = bacak, g;
  }
  const KEDI_RENK = { Pamuk: 0xf4f4f0, Tekir: 0x8a8278, Sarman: 0xe89a3a, Duman: 0x6a6a72, Boncuk: 0x2a2a2a };
  function kediYap(ad) {
    const g = new T3.Group(), renk = KEDI_RENK[ad] || 0xe89a3a, mat = new T3.MeshLambertMaterial({ color: renk });
    const govde = new T3.Mesh(new T3.CapsuleGeometry(0.11, 0.3, 4, 8), mat); govde.rotation.x = Math.PI / 2; govde.position.y = 0.25; govde.castShadow = true; g.add(govde);
    const kafa = new T3.Group(); kafa.position.set(0, 0.36, 0.25); g.add(kafa);
    const k = new T3.Mesh(GEO.kure, mat); k.scale.setScalar(0.12); kafa.add(k);
    [-1, 1].forEach(s => { const kul = new T3.Mesh(GEO.koni, mat); kul.scale.set(0.045, 0.08, 0.045); kul.position.set(s * 0.065, 0.11, 0); kafa.add(kul); const goz = new T3.Mesh(GEO.kure, new T3.MeshBasicMaterial({ color: 0x9ae84a })); goz.scale.setScalar(0.025); goz.position.set(s * 0.045, 0.02, 0.1); kafa.add(goz); });
    const kuyruk = new T3.Mesh(new T3.CylinderGeometry(0.025, 0.02, 0.35, 6), mat); kuyruk.position.set(0, 0.38, -0.3); kuyruk.rotation.x = -0.6; g.add(kuyruk);
    const bacak = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c]) => { const b = new T3.Mesh(GEO.kutu, mat); b.scale.set(0.05, 0.2, 0.05); b.position.set(a * 0.07, 0.1, c * 0.14); g.add(b); return b; });
    const et = etiketYap('🐱 ' + ad, '#e89a3a', 0.7); et.position.y = 0.85; g.add(et);
    g.userData = { kafa, kuyruk, bacak, govde };
    return g;
  }
  function martiYap(guvercin) {
    const g = new T3.Group(), beyaz = new T3.MeshLambertMaterial({ color: guvercin ? 0x8a8e9a : 0xf8f8f8 });
    const govde = new T3.Mesh(GEO.kure, beyaz); govde.scale.set(0.12, 0.11, 0.3); g.add(govde);
    const kafa = new T3.Mesh(GEO.kure, guvercin ? new T3.MeshLambertMaterial({ color: 0x4a6a6a }) : beyaz); kafa.scale.setScalar(0.09); kafa.position.set(0, 0.07, 0.28); g.add(kafa);
    const gaga = new T3.Mesh(GEO.koni, new T3.MeshLambertMaterial({ color: guvercin ? 0x3a3a3a : 0xf0c030 })); gaga.scale.set(0.025, 0.1, 0.025); gaga.rotation.x = Math.PI / 2; gaga.position.set(0, 0.05, 0.4); g.add(gaga);
    const kanatGeo = new T3.BoxGeometry(0.6, 0.02, 0.22); kanatGeo.translate(0.3, 0, 0);
    const kanatlar = [-1, 1].map(s => { const k = new T3.Mesh(kanatGeo, new T3.MeshLambertMaterial({ color: 0xd8dce0 })); k.scale.x = s; g.add(k); return k; });
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.userData = { kanatlar };
    return g;
  }
  function karpuzYap() { const m = new T3.Mesh(new T3.SphereGeometry(0.28, 14, 10), new T3.MeshLambertMaterial({ map: doku('karpuz') })); m.castShadow = true; return m; }

  // ---------- Efektler ----------
  function efektTemizle() { efektler.forEach(e => { scene.remove(e.m); if (!e.paylasimli && e.tur !== 'damla') temizle(e.m); }); efektler = []; }
  const damlaMat = new T3.MeshBasicMaterial({ color: 0x8ad0ff, transparent: true, opacity: 0.75 }); damlaMat.userData.paylas = true;
  const damlaGeo = new T3.SphereGeometry(0.035, 6, 4);
  const cayDamlaMat = new T3.MeshBasicMaterial({ color: 0xb8461a, transparent: true, opacity: 0.8 }); cayDamlaMat.userData.paylas = true;
  const yerY = (x, z, y) => (D.zemin(sv, x, z, 0, kesitli && y !== undefined ? y : undefined) ?? 0);
  function damla(x, y, z, vx, vy, vz, omur = 1.2) {
    const m = new T3.Mesh(damlaGeo, sv && sv.kap === 'tepsi' ? cayDamlaMat : damlaMat); m.position.set(x, y, z); scene.add(m);
    efektler.push({ m, vx, vy, vz, omur, tur: 'damla', yer: yerY(x, z, y) + 0.03 });
  }
  function birikinti(x, z, rMax, omur = 8, y) {
    const yy = yerY(x, z, y) + 0.025;
    const m = new T3.Mesh(new T3.CircleGeometry(1, 24), new T3.MeshBasicMaterial({ color: sv && sv.kap === 'tepsi' ? 0x8a3a1a : 0x5ab8f0, transparent: true, opacity: 0.55, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, yy, z); m.scale.setScalar(0.1); scene.add(m);
    efektler.push({ m, tur: 'birikinti', rMax, t: 0, omur });
  }
  // su dökülmesi: yöne göre akvaryumun alçak kenarından damlalar
  function dokul(yon) {
    const K = kap(); if (!K.gorunur) return;
    for (let i = 0; i < 6; i++) {
      const lx = yon[0] ? yon[0] * TK.W / 2 : (Math.random() - 0.5) * TK.W, lz = yon[1] ? yon[1] * TK.L / 2 : (Math.random() - 0.5) * TK.L;
      v3.set(lx * 1.02, kapH() / 2, lz * 1.02); K.grup.localToWorld(v3);
      damla(v3.x, v3.y, v3.z, (Math.random() - 0.5) * 1.2, Math.random() * 1.2, (Math.random() - 0.5) * 1.2);
    }
  }
  // tepsiden bir bardak devrilip düşer: cam kırıkları + çay
  const kirikMat = new T3.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.6, side: T3.DoubleSide }); kirikMat.userData.paylas = true;
  function bardakDus(g) {
    const wp = new T3.Vector3(); g.getWorldPosition(wp);
    const dx = (Math.random() - 0.5) * 2, dz = (Math.random() - 0.5) * 2;
    for (let i = 0; i < 8; i++) {
      const m = new T3.Mesh(new T3.PlaneGeometry(0.04 + Math.random() * 0.06, 0.03 + Math.random() * 0.05), kirikMat);
      m.position.copy(wp); scene.add(m);
      efektler.push({ m, tur: 'parca', vx: dx + (Math.random() - 0.5) * 1.5, vy: 1 + Math.random() * 1.5, vz: dz + (Math.random() - 0.5) * 1.5, dx: Math.random() * 8, dz: Math.random() * 8, omur: 3, yer: yerY(wp.x, wp.z, wp.y) + 0.02 });
    }
    for (let i = 0; i < 6; i++) damla(wp.x, wp.y + 0.1, wp.z, dx + (Math.random() - 0.5), Math.random() * 1.5, dz + (Math.random() - 0.5));
  }
  // kırılma: cam parçaları, su birikintisi, yerde çırpınan balıklar (tepside: bütün bardaklar)
  function kir(gor) {
    if (sv && sv.kap === 'tepsi') {
      if (!tepsi.gorunur) return;
      tepsi.bardaklar.forEach(g => { if (g.visible) { bardakDus(g); g.visible = false; } });
      const p = tepsi.grup.position;
      // tepsi yere düşer
      const tm = tepsi.grup.children[0].clone(); tm.position.copy(p); tm.rotation.copy(tepsi.grup.rotation); scene.add(tm);
      efektler.push({ m: tm, tur: 'parca', vx: (Math.random() - 0.5) * 1.5, vy: 1.5, vz: (Math.random() - 0.5) * 1.5, dx: 2, dz: 3, omur: 6, yer: yerY(p.x, p.z, p.y) + 0.02, paylasimli: true });
      tepsi.gorunur = false; tepsi.grup.visible = false;
      birikinti(p.x, p.z, 1.6, 20, p.y);
      return;
    }
    if (!tank.gorunur) return;
    tank.gorunur = false; tank.grup.visible = false;
    const p = tank.grup.position;
    const camMat = new T3.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.6, side: T3.DoubleSide });
    for (let i = 0; i < 46; i++) {
      const m = new T3.Mesh(new T3.PlaneGeometry(0.08 + Math.random() * 0.18, 0.06 + Math.random() * 0.15), camMat);
      m.position.set(p.x + (Math.random() - 0.5) * TK.W, p.y + (Math.random() - 0.3) * TK.H, p.z + (Math.random() - 0.5) * TK.L);
      scene.add(m);
      efektler.push({ m, tur: 'parca', vx: (Math.random() - 0.5) * 4, vy: Math.random() * 3, vz: (Math.random() - 0.5) * 4, dx: Math.random() * 8, dz: Math.random() * 8, omur: 6, yer: yerY(p.x, p.z, p.y) + 0.02 });
    }
    for (let i = 0; i < 40; i++) damla(p.x + (Math.random() - 0.5), p.y, p.z + (Math.random() - 0.5), (Math.random() - 0.5) * 3, Math.random() * 2.5, (Math.random() - 0.5) * 3);
    birikinti(p.x, p.z, 2.6, 30, p.y);
    // balıklar yere
    tank.baliklar.forEach((b, i) => {
      if (!b.visible) return;
      const wp = new T3.Vector3(); b.getWorldPosition(wp);
      tank.suGrup.remove(b); scene.add(b);
      b.position.copy(wp); b.scale.setScalar(2.2);
      const yer = yerY(wp.x, wp.z, wp.y) + 0.05;
      efektler.push({ m: b, tur: 'balik', vx: (Math.random() - 0.5) * 2.5, vy: 1 + Math.random(), vz: (Math.random() - 0.5) * 2.5, yer, t: 0, faz: i, omur: 999, kalici: true });
    });
    void gor;
  }
  function efektKare(dt) {
    efektler = efektler.filter(e => {
      e.omur -= dt;
      if (e.tur === 'damla' || e.tur === 'parca') {
        e.vy -= 9.8 * dt; e.m.position.x += e.vx * dt; e.m.position.y += e.vy * dt; e.m.position.z += e.vz * dt;
        if (e.tur === 'parca') { e.m.rotation.x += e.dx * dt; e.m.rotation.z += e.dz * dt; }
        if (e.m.position.y < e.yer) {
          e.m.position.y = e.yer;
          if (e.tur === 'damla') { e.omur = 0; }
          else { e.vy = -e.vy * 0.3; e.vx *= 0.6; e.vz *= 0.6; e.dx *= 0.5; e.dz *= 0.5; if (Math.abs(e.vy) < 0.3) { e.vy = 0; e.dx = e.dz = 0; e.m.rotation.x = -Math.PI / 2; } }
        }
      } else if (e.tur === 'birikinti') {
        e.t += dt; e.m.scale.setScalar(Math.min(e.rMax, 0.1 + e.t * 2.2));
        if (e.omur < 2) e.m.material.opacity = Math.max(0, e.omur / 2 * 0.55);
      } else if (e.tur === 'balik') {
        e.t += dt;
        e.vy -= 9.8 * dt; e.m.position.x += e.vx * dt; e.m.position.y += e.vy * dt; e.m.position.z += e.vz * dt;
        e.m.rotation.z = Math.PI / 2;
        if (e.m.position.y < e.yer) {
          e.m.position.y = e.yer; e.vx *= 0.3; e.vz *= 0.3;
          // çırpınma: zamanla zayıflar
          const guc = Math.max(0, 1 - e.t / 5);
          e.vy = guc > 0.05 && Math.random() < 0.5 ? 0.8 + Math.random() * 1.6 * guc : 0;
          if (guc > 0.05) { e.vx = (Math.random() - 0.5) * 0.8 * guc; e.vz = (Math.random() - 0.5) * 0.8 * guc; }
        }
        e.m.rotation.y += Math.sin(e.t * 25 + e.faz) * 0.3 * Math.max(0, 1 - e.t / 5);
      } else if (e.tur === 'akis') {
        e.m.material.opacity = Math.max(0, Math.min(0.6, e.omur * 2));
      }
      if (e.omur <= 0 && !e.kalici) { scene.remove(e.m); if (e.tur !== 'damla' && !e.paylasimli) temizle(e.m); return false; }
      return true;
    });
  }
  // çeşmeden akan su
  let akis = null;
  function dolAkisi(acik, gor) {
    if (!acik) { if (akis) akis.visible = false; return; }
    const C = sv.cesmeler.reduce((a, c) => (!a || Math.hypot(c.x - gor.f[0], c.z - gor.f[1]) < Math.hypot(a.x - gor.f[0], a.z - gor.f[1]) ? c : a), null);
    if (!C) return;
    if (!akis) { akis = new T3.Mesh(new T3.CylinderGeometry(0.04, 0.06, 1, 8), new T3.MeshBasicMaterial({ color: 0x8ad0ff, transparent: true, opacity: 0.6 })); scene.add(akis); }
    akis.visible = true;
    const y0 = (D.zemin(sv, C.x, C.z, gor.t) ?? 0) + 1.3, a = new T3.Vector3(C.x, y0, C.z), b = new T3.Vector3(gor.f[0], gor.k[0] + 0.3, gor.f[1]);
    const L = a.distanceTo(b);
    akis.position.copy(a).add(b).multiplyScalar(0.5);
    akis.scale.set(1, L, 1);
    akis.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    if (Math.random() < 0.3) damla(b.x, b.y, b.z, (Math.random() - 0.5) * 0.5, 0.5, (Math.random() - 0.5) * 0.5, 0.4);
  }

  // ---------- Her kare ----------
  const aciL = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };
  function guncelle(gor, dt, sim) {
    if (!sv || !gor) return;
    const t = gor.t;
    // gemi sallanması
    if (gemi) { const g = D.gemiEgim(Math.max(0, t)); gemi.rotation.order = 'XZY'; gemi.rotation.z = Math.atan(g.sx); gemi.rotation.x = -Math.atan(g.sz); }
    if (deniz) { denizTex.offset.x = (sim * 0.01) % 1; denizTex.offset.y = (sim * 0.006) % 1; }
    if (sv.bitisM) sv.bitisM.material.opacity = 0.4 + Math.sin(sim * 4) * 0.25;
    // akvaryum
    const [fx, fz, fyaw] = gor.f;
    if (tank.gorunur) {
      tank.grup.position.set(fx, gor.k[0], fz);
      tank.grup.rotation.set(-gor.k[1], fyaw, gor.k[2]);
      const derin = Math.max(0.001, Motor.SU_DERIN * gor.su);
      tank.su.scale.y = derin;
      tank.su.visible = gor.su > 0.01;
      const relZ = Math.max(-0.4, Math.min(0.4, gor.sl[1] - gor.k[1])), relX = Math.max(-0.4, Math.min(0.4, gor.sl[0] - gor.k[2]));
      tank.su.rotation.set(-relZ * 0.85, 0, relX * 0.85);
      // çatlaklar
      tank.catlakMesh.forEach((m, i) => { m.visible = gor.sag < [80, 55, 30][i]; });
      // balıklar
      tank.baliklar.forEach((b, i) => {
        const [can, d] = gor.b[i] || [100, 0];
        const u = b.userData;
        if (d === 2) { b.visible = false; return; }
        b.visible = true;
        if (d === 1) { b.position.set(Math.sin(i * 2) * 0.25, Math.max(0.05, derin - 0.03), Math.cos(i * 2) * 0.5); b.rotation.set(0, i, Math.PI); return; }
        const zor = can < 60 || gor.su < 0.4;
        u.faz += dt * u.hiz * (zor ? 2.5 : 1);
        const yk = Math.min(derin - 0.06, 0.06 + u.yk * Math.max(0.02, derin - 0.14));
        if (zor && derin < 0.2) {
          // az suda çırpınıyor
          b.position.set(Math.sin(u.faz * 0.7 + i) * 0.25, 0.05 + Math.abs(Math.sin(sim * 9 + i)) * 0.08, Math.cos(u.faz * 0.5 + i) * 0.6);
          b.rotation.set(0, u.faz, Math.PI / 2 + Math.sin(sim * 20 + i) * 0.5);
        } else {
          const x = Math.sin(u.faz) * u.r, z = Math.cos(u.faz * 0.8) * u.rz;
          const nx = Math.sin(u.faz + 0.05) * u.r, nz = Math.cos((u.faz + 0.05) * 0.8) * u.rz;
          b.position.set(x, Math.max(0.05, yk + Math.sin(u.faz * 1.7) * 0.03), z);
          b.rotation.set(0, Math.atan2(nx - x, nz - z), 0);
        }
        u.kuyruk.rotation.y = Math.sin(sim * (zor ? 25 : 10) + i) * 0.5;
      });
      tank.kabarcik.forEach(k => { const u = k.userData; u.h = (u.h + dt * 0.4) % 1; k.position.set(u.x + Math.sin(u.h * 9) * 0.02, u.h * derin, u.z); k.visible = derin > 0.08; });
    }
    tank.grup.updateMatrixWorld(true);
    // çay tepsisi
    if (tepsi.gorunur) {
      tepsi.grup.position.set(fx, gor.k[0], fz);
      tepsi.grup.rotation.set(-gor.k[1], fyaw, gor.k[2]);
      const relZ = Math.max(-0.4, Math.min(0.4, gor.sl[1] - gor.k[1])), relX = Math.max(-0.4, Math.min(0.4, gor.sl[0] - gor.k[2]));
      const ilk = !tepsi.onceki.length;
      tepsi.bardaklar.forEach((g, i) => {
        const d = (gor.b[i] || [100, 0])[1];
        if (d && g.visible) { if (!ilk) bardakDus(g); g.visible = false; }
        if (!d && !g.visible) g.visible = true;
        // sallantıda bardaklar hafifçe titrer, çay seviyesi = su
        g.rotation.set(-relZ * 0.25 + Math.sin(sim * 13 + i) * Math.abs(relZ) * 0.15, 0, relX * 0.25);
        const cay = g.userData.cay;
        cay.scale.y = Math.max(0.001, 0.085 * BOY * Math.min(1, gor.su));
        cay.visible = gor.su > 0.02;
        cay.rotation.set(-relZ * 0.6, 0, relX * 0.6);
      });
      tepsi.onceki = gor.b.map(b => b[1]);
      tepsi.grup.updateMatrixWorld(true);
    }
    const KAP = kap();
    // taşıyıcılar
    const c = Math.cos(fyaw), s = Math.sin(fyaw);
    tasiyicilar.forEach((T, i) => {
      const o = gor.o[i]; if (!o) return;
      const sl = gor.slot ? gor.slot[i] : [0, 0];
      const px = fx + sl[0] * c + sl[1] * s, pz = fz - sl[0] * s + sl[1] * c;
      const gy = o[0];
      T.g.position.set(px, gy, pz);
      T.g.rotation.y = Math.atan2(fx - px, fz - pz);
      T.adim += dt * gor.f[3] * 4.2;
      const salla = gor.f[3] > 0.1 ? Math.sin(T.adim) * 0.5 : 0;
      T.bacaklar[0].rotation.x = salla; T.bacaklar[1].rotation.x = -salla;
      T.g.rotation.z = o[2] ? Math.sin(sim * 14) * 0.15 : 0;
      T.govde.position.y = 1.15 + (o[1] < 0 ? o[1] * 0.35 : 0);
      // kollar: omuzdan akvaryumun tutamağına
      const uz = sl[1] > 0 ? TK.L / 2 + 0.05 : -TK.L / 2 - 0.05;
      T.kollar.forEach((K, j) => {
        const yan = j ? 1 : -1;
        v3.set(sl[0] + yan * 0.2, TUT(), uz); KAP.grup.localToWorld(v3);
        if (!KAP.gorunur) v3.set(px + (fx - px) * 0.2 + yan * 0.2 * c, gy + 0.9, pz + (fz - pz) * 0.2 - yan * 0.2 * s);
        const rx = -Math.cos(T.g.rotation.y), rz = Math.sin(T.g.rotation.y);
        const taraf = Math.sign((v3.x - px) * rx + (v3.z - pz) * rz) || yan;
        const omX = px + rx * taraf * 0.24, omZ = pz + rz * taraf * 0.24;
        const omY = gy + 1.38 + (T.govde.position.y - 1.15);
        K.k.position.set(omX, omY, omZ);
        K.k.lookAt(v3);
        K.k.scale.z = Math.max(0.1, K.k.position.distanceTo(v3));
        K.el.position.copy(v3);
      });
      T.et.position.set(px, gy + 2.15, pz);
      T.yildiz.visible = !!o[2]; T.yildiz.position.set(px, gy + 1.95 + Math.sin(sim * 6) * 0.05, pz);
    });
    // kalabalık
    const kesY = kam.hy + 1.7;   // bunun üstündeki katlar gizlenir
    if (kesitli) kesit.constant = kesY;
    hareM.forEach((H, i) => {
      const m = gor.m[i]; if (!m) return;
      const y = H.tur === 'vincyuk' ? H.y : kesitli ? (D.zemin(sv, m[0], m[1], t, H.y) ?? H.y) : (D.zemin(sv, m[0], m[1], t) ?? 0);
      H.g.position.set(m[0], y, m[1]); H.g.rotation.y = m[2];
      if (H.tur === 'vincyuk') { H.g.rotation.y = 0; H.g.rotation.z = Math.sin(sim * 1.3 + i) * 0.04; }
      if (kesitli) H.g.visible = y < kesY - 0.3;
      if (m[3]) H.adim += dt * 6;
      const sl = m[3] ? Math.sin(H.adim) * 0.5 : 0;
      H.g.userData.bacak.forEach((b, k) => { b.rotation.x = k ? sl : -sl; });
    });
    // kediler
    kediM.forEach((K, i) => {
      const k = gor.ke[i]; if (!k) return;
      const y = kesitli ? (D.zemin(sv, k[0], k[1], t, K.y) ?? K.y) : (D.zemin(sv, k[0], k[1], t) ?? 0);
      K.g.position.set(k[0], y, k[1]); K.g.rotation.y = k[2];
      if (kesitli) K.g.visible = y < kesY - 0.3;
      const u = K.g.userData, dur = k[3];
      const yuru = dur === 'gel' || dur === 'kac' || dur === 'don';
      if (yuru) K.adim += dt * (dur === 'kac' ? 16 : 11);
      u.bacak.forEach((b, j) => { b.rotation.x = yuru ? Math.sin(K.adim + j * Math.PI / 2) * 0.6 : 0; });
      u.kuyruk.rotation.x = -0.6 + Math.sin(sim * 3) * 0.3;
      if (dur === 'uyu') { u.govde.position.y = 0.13; u.kafa.position.set(0, 0.16, 0.25); u.bacak.forEach(b => { b.visible = false; }); K.g.rotation.x = 0; }
      else { u.govde.position.y = 0.25; u.kafa.position.set(0, 0.36, 0.25); u.bacak.forEach(b => { b.visible = true; }); }
      K.g.rotation.x = dur === 'pati' ? -0.7 : 0;
    });
    // martılar
    martiM.forEach((Mr, i) => {
      const m = gor.ma[i]; if (!m) return;
      Mr.g.position.set(m[0], m[1], m[2]); Mr.g.rotation.y = m[3];
      Mr.kanat += dt * 9;
      Mr.g.userData.kanatlar.forEach((k, j) => { k.rotation.z = (j ? 1 : -1) * Math.sin(Mr.kanat) * 0.6; });
    });
    // karpuzlar
    const varolan = new Set();
    (gor.ka || []).forEach(([id, x, z, don]) => {
      varolan.add(id);
      let m = karpuzM.get(id); if (!m) { m = karpuzYap(); scene.add(m); karpuzM.set(id, m); }
      m.position.set(x, (D.zemin(sv, x, z, t) ?? 0) + 0.28, z); m.rotation.x = -don;
    });
    karpuzM.forEach((m, id) => { if (!varolan.has(id)) { scene.remove(m); temizle(m); karpuzM.delete(id); } });
    dolAkisi(!!gor.dol && KAP.gorunur, gor);
    efektKare(dt);
    kamera(gor, dt);
    if (kesitli) {
      kesit.constant = kam.hy + 1.7;
      dunya.children.forEach(c => { if (c.userData.kesY !== undefined) c.visible = c.userData.kesY < kesit.constant - 0.3 && c.userData.kesY > kesit.constant - 4.5; });
      makineAnim(sim);
    }
  }
  // arka plandaki iş makineleri
  function makineAnim(sim) {
    animler.forEach(A => {
      if (A.tur === 'vinc') {
        A.don.rotation.y = 0.6 + Math.sin(sim * 0.11) * 1.3;
        A.araba.position.z = 9 + Math.sin(sim * 0.19) * 8;
        const yy = -(11 + Math.sin(sim * 0.27) * 7);
        A.yuk.position.y = yy; A.yuk.rotation.y = sim * 0.2;
        A.halat.position.y = (1.0 + yy + 1.0) / 2; A.halat.scale.y = Math.max(0.1, 1.0 - (yy + 1.0));
      } else if (A.tur === 'kepce') {
        const f = sim * 0.7;
        A.govde.rotation.y = Math.sin(f * 0.5) * 1.0;
        A.bom.rotation.x = 0.15 + Math.sin(f) * 0.28;
        A.kol2.rotation.x = 0.5 + Math.sin(f + 1.2) * 0.45;
        A.kova.rotation.x = -0.2 + Math.sin(f + 2.2) * 0.7;
      } else if (A.tur === 'mikser') {
        A.tambur.rotation.z = sim * 1.6;
      } else if (A.tur === 'damper') {
        A.g.position.z = A.z0 + Math.sin(sim * 0.18) * 4;
      }
    });
  }

  // ---------- Kamera ----------
  function kamera(gor, dt) {
    const hx = gor.f[0], hz = gor.f[1], hy = gor.k[0];
    const yb = kesitli ? D.yolBul(sv, hx, hz, hy - 1.1) : D.yolBul(sv, hx, hz), ileri = D.yolNokta(sv, yb.s + 1.8);
    const hedefYaw = Math.atan2(ileri.tx, ileri.tz) + kam.ekYaw;
    kam.yaw = kam.ilk ? hedefYaw : aciL(kam.yaw, hedefYaw, Math.min(1, dt * 1.6));
    // duvar arkada kalmasın: önce alçak açı, engel varsa daha tepeden bak
    let aci = 0.78;
    const tm = TEMA[sv.tema];
    if (kesitli) aci = 0.88;
    else for (const a of [0.8, 0.95, 1.1]) {
      aci = a;
      let tikali = false;
      for (let k = 2; k <= 8; k++) {
        const u = k / 8, d = kam.uzak * u;
        const x = hx - Math.sin(kam.yaw) * Math.cos(a) * d, z = hz - Math.cos(kam.yaw) * Math.cos(a) * d, y = hy + Math.sin(a) * d;
        if (!D.icinde(sv, x, z) && y < hy - 0.9 + (sv.tema === 'vapur' ? 1.2 : sv.duvar + (sv.tema === 'yokus' ? 2.5 : 0.2))) { tikali = true; break; }
      }
      if (!tikali) break;
    }
    void tm;
    kam.aci = kam.ilk ? aci : kam.aci + (aci - kam.aci) * Math.min(1, dt * 2.5);
    const d = kam.uzak;
    const cx = hx - Math.sin(kam.yaw) * Math.cos(kam.aci) * d, cz = hz - Math.cos(kam.yaw) * Math.cos(kam.aci) * d, cy = hy + Math.sin(kam.aci) * d;
    const k = kam.ilk ? 1 : Math.min(1, dt * 4);
    kam.x += (cx - kam.x) * k; kam.y += (cy - kam.y) * k; kam.z += (cz - kam.z) * k;
    kam.hx += (hx - kam.hx) * k; kam.hy += (hy - kam.hy) * k; kam.hz += (hz - kam.hz) * k;
    kam.ilk = false;
    camera.position.set(kam.x, kam.y, kam.z);
    camera.lookAt(kam.hx, kam.hy - 0.3, kam.hz);
    // kamerayla akvaryum arasına giren duvarları saydamlaştır
    const isin = new T3.Ray(camera.position.clone(), new T3.Vector3(kam.hx - kam.x, kam.hy - kam.y, kam.hz - kam.z).normalize());
    const uz = Math.hypot(kam.hx - kam.x, kam.hy - kam.y, kam.hz - kam.z);
    const kutuB = new T3.Box3();
    duvarM.forEach(m => {
      kutuB.copy(m.userData.kutu).expandByScalar(0.6);
      const hit = isin.intersectBox(kutuB, v3);
      const onde = (hit && camera.position.distanceTo(v3) < uz - 0.5) || kutuB.containsPoint(camera.position);
      const hedef = onde ? 0.18 : 1;
      const mt = m.material; mt.opacity += (hedef - mt.opacity) * Math.min(1, dt * 8);
      mt.depthWrite = mt.opacity > 0.95; mt.transparent = mt.opacity < 0.99;
    });
    // gölge ışığı akvaryumu izler
    gunes.position.set(kam.hx + 6, kam.hy + 14, kam.hz - 4);
    gunes.target.position.set(kam.hx, kam.hy, kam.hz);
  }
  // kameranın baktığı yön (dokunmatik / klavye yönleri buna göre)
  function ileriYon() { const dx = kam.hx - kam.x, dz = kam.hz - kam.z, L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L]; }

  function ciz() { renderer.render(scene, camera); }

  return {
    RENKLER, kur, seviyeKur, tasiyicilariKur, baliklariKur, guncelle, ciz, ileriYon, kir, dokul, birikinti, damla, etiketYap,
    kamDondur(d) { kam.ekYaw += d; }, kamYakin(d) { kam.uzak = Math.max(5, Math.min(12, kam.uzak + d)); }, kamSifirla() { kam.ekYaw = 0; },
    tankKonum() { return kap().grup.position.clone(); },
    get camera() { return camera; }, get scene() { return scene; }, get sv() { return sv; },
    tankGoster() { const K = kap(); K.grup.visible = true; K.gorunur = true; },
  };
})();
