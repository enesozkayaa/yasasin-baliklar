// =============================================================
// Yaşasın Balıklar - oyun sesleri (hepsi kodla üretilir, dosya yok)
// =============================================================

const Ses = (() => {
  let ctx = null, ana = null, acik = true;
  try { acik = localStorage.getItem('yb.ses') !== '0'; } catch (e) { }
  const SEVIYE = 0.55;
  let ortam = null, calkala = null, dolum = null;
  function baslat() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ana = ctx.createGain(); ana.gain.value = acik ? SEVIYE : 0; ana.connect(ctx.destination); } catch (e) { return; }
      ortam = dongu(400, 0.7, 'lowpass');
      calkala = dongu(700, 2, 'bandpass');
      dolum = dongu(2500, 0.8, 'bandpass');
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function degistir() { acik = !acik; if (ana) ana.gain.value = acik ? SEVIYE : 0; try { localStorage.setItem('yb.ses', acik ? '1' : '0'); } catch (e) { } return acik; }
  function ton(f, sure, tip = 'sine', ses = 0.3, f2 = null, gecikme = 0) {
    if (!ctx || !acik || ses < 0.003) return;
    const t = ctx.currentTime + gecikme, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + sure);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(ses, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + sure);
    o.connect(g).connect(ana); o.start(t); o.stop(t + sure + 0.02);
  }
  let gB = null;
  function gurultuB() { if (!gB) { gB = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = gB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return gB; }
  function gurultu(sure, ses = 0.3, fGecis = 1200, tip = 'bandpass', gecikme = 0, q = 1, f2 = null, atak = 0) {
    if (!ctx || !acik || ses < 0.003) return;
    const t = ctx.currentTime + gecikme, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = gurultuB(); f.type = tip; f.frequency.setValueAtTime(fGecis, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + sure); f.Q.value = q;
    if (atak) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(ses, t + atak); } else g.gain.setValueAtTime(ses, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + sure);
    s.connect(f).connect(g).connect(ana); s.start(t, Math.random()); s.stop(t + sure + 0.02);
  }
  // sürekli çalan gürültüler (ortam, su çalkalanması, çeşme)
  function dongu(f, q, tip) {
    const s = ctx.createBufferSource(); s.buffer = gurultuB(); s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = tip; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    s.connect(fl).connect(g).connect(ana); s.start();
    return { g, fl };
  }
  const ayarla = (d, v, f) => { if (!d || !ctx) return; d.g.gain.setTargetAtTime(v, ctx.currentTime, 0.12); if (f) d.fl.frequency.setTargetAtTime(f, ctx.currentTime, 0.2); };
  const ORTAM = { dukkan: [0.05, 300], yokus: [0.02, 900], vapur: [0.07, 500], carsi: [0.05, 650], apartman: [0.015, 250], insaat: [0.06, 180] };
  // şantiye: arada çekiç, matkap, geri vites bip
  let santiyeZ = null;
  function santiye(acik2) {
    clearInterval(santiyeZ); santiyeZ = null;
    if (!acik2) return;
    santiyeZ = setInterval(() => {
      const r = Math.random();
      if (r < 0.35) for (let i = 0; i < 3 + (Math.random() * 3 | 0); i++) gurultu(0.06, 0.05, 2200, 'bandpass', i * 0.32, 3);
      else if (r < 0.5) gurultu(1.2, 0.03, 900, 'bandpass', 0, 6, 1300);
      else if (r < 0.6) for (let i = 0; i < 4; i++) ton(1050, 0.25, 'square', 0.015, null, i * 0.5);
    }, 2600);
  }

  return {
    baslat, degistir, get acik() { return acik; },
    ortam(tema) { const o = ORTAM[tema]; if (o) ayarla(ortam, o[0], o[1]); else ayarla(ortam, 0); santiye(tema === 'insaat'); },
    bardak() { [2900, 3700, 2400].forEach((f, i) => ton(f, 0.25, 'sine', 0.08, null, i * 0.06)); gurultu(0.25, 0.2, 5000, 'highpass', 0.12, 0.7); },
    ruzgar() { gurultu(2.2, 0.18, 400, 'bandpass', 0, 1.2, 1100, 0.6); },
    kayit() { [784, 988, 1175, 1568].forEach((f, i) => ton(f, 0.25, 'triangle', 0.12, null, i * 0.09)); },
    dusme() { ton(900, 0.9, 'sine', 0.12, 200); gurultu(0.3, 0.4, 300, 'lowpass', 0.85); },
    calkala(v) { ayarla(calkala, Math.min(0.25, v * 0.5), 500 + v * 900); },
    dolum(v) { ayarla(dolum, v ? 0.12 : 0); },
    adim(k = 1) { gurultu(0.05, 0.05 * k, 600 + Math.random() * 400, 'bandpass', 0, 1.5); },
    dokul() { gurultu(0.35, 0.18, 1400, 'bandpass', 0, 0.8, 500); gurultu(0.2, 0.08, 3500, 'highpass', 0.1); },
    tik() { ton(2400, 0.08, 'sine', 0.1); ton(3600, 0.06, 'sine', 0.05, null, 0.02); },
    catlak() { gurultu(0.08, 0.4, 3500, 'highpass', 0, 1); ton(1800, 0.15, 'square', 0.06, 900); gurultu(0.15, 0.2, 2000, 'bandpass', 0.05, 4); },
    kirildi() {
      gurultu(0.6, 0.6, 4000, 'highpass', 0, 0.7); gurultu(0.4, 0.4, 900, 'lowpass');
      for (let i = 0; i < 14; i++) ton(2500 + Math.random() * 3500, 0.12, 'sine', 0.08, null, 0.05 + Math.random() * 0.6);
      gurultu(1.4, 0.35, 900, 'bandpass', 0.15, 0.6, 300);
    },
    cirpin() { for (let i = 0; i < 8; i++) gurultu(0.05, 0.12, 1500, 'bandpass', i * 0.22 + Math.random() * 0.1, 3); },
    miyav() { ton(700, 0.12, 'sawtooth', 0.06, 1100); ton(1100, 0.35, 'sawtooth', 0.07, 600, 0.12); },
    pati() { gurultu(0.12, 0.25, 1600, 'bandpass', 0, 2); ton(900, 0.2, 'sawtooth', 0.07, 1500); },
    marti() { for (let i = 0; i < 3; i++) ton(1700, 0.22, 'sawtooth', 0.06, 1100, i * 0.25); },
    duduk() { ton(150, 1.6, 'sawtooth', 0.12, 140); ton(225, 1.6, 'sawtooth', 0.08, 210); },
    pist() { gurultu(0.4, 0.25, 4500, 'highpass', 0, 1, null, 0.05); gurultu(0.15, 0.15, 2500, 'bandpass', 0.42, 2); },
    karpuz() { gurultu(0.15, 0.12, 300, 'lowpass'); },
    sendeledi() { ton(300, 0.25, 'triangle', 0.12, 160); gurultu(0.15, 0.15, 500, 'lowpass'); },
    olduBalik() { [660, 520, 390].forEach((f, i) => ton(f, 0.3, 'triangle', 0.1, null, i * 0.15)); },
    doldu() { [880, 1175].forEach((f, i) => ton(f, 0.15, 'sine', 0.1, null, i * 0.1)); },
    geriSayim() { ton(660, 0.15, 'square', 0.1); },
    basla() { ton(880, 0.12, 'square', 0.1); ton(1320, 0.4, 'square', 0.1, null, 0.1); },
    bitti() { [523, 659, 784, 1046, 1318].forEach((f, i) => ton(f, 0.35, 'triangle', 0.15, null, i * 0.11)); },
    zil() { ton(988, 0.5, 'sine', 0.18); ton(784, 0.8, 'sine', 0.18, null, 0.45); },
    kaybetti() { [392, 330, 262, 196].forEach((f, i) => ton(f, 0.4, 'triangle', 0.13, null, i * 0.16)); },
    tus() { ton(1000, 0.04, 'square', 0.05); },
  };
})();
