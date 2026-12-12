// =============================================================
// Yaşasın Balıklar - oyuncu tarafı: menüler, bekleme odası, kontroller, ekran göstergeleri, sesler.
// Oda sahibi (ya da tek kişilik oyunda bu bilgisayar) motoru çalıştırır; diğerleri girdilerini
// gönderir ve oda sahibinden gelen "görüntü özetlerini" yumuşatarak çizer.
// =============================================================

const Oyun = (() => {
  const SURUM = 2;   // sw.js ONBELLEK numarasıyla aynı tut
  const $ = id => document.getElementById(id);
  const dokun = matchMedia('(pointer: coarse)').matches;
  if (dokun) document.body.classList.add('dokun');
  $('surumYazi').textContent = 'Sürüm ' + SURUM;
  const kacis = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const BOT_ADLARI = ['Çırak Cemil', 'Kalfa Selma', 'Usta Rıza', 'Komi Kerem'];
  const AZAMI = 4;
  const BOLUM_EM = ['🏪', '⛰️', '⛴️', '🧺', '🏢', '🏗️'];
  const insaatMi = () => !!G && G.no === Dunya.INSAAT;
  const BALIK_EM = { japon: '🐠', sari: '🐡', melek: '🐟', palyaco: '🐠', beta: '🐟' };

  Sahne.kur($('sahne'));
  let mod = null;   // 'yerel' | 'ev' | 'misafir'
  let lobi = { ayar: { bolum: 1, tam: false }, botlar: [], ilerleme: null };
  let G = null;
  let adim = '';

  // ---------- İlerleme (açılan bölümler, yıldızlar) ----------
  function ilerlemeAl() { try { return { acik: 1, yildiz: {}, tamAcik: false, ...JSON.parse(localStorage.getItem('yb.ilerleme') || '{}') }; } catch (e) { return { acik: 1, yildiz: {}, tamAcik: false }; } }
  function ilerlemeKaydet(no, yildiz) {
    const i = ilerlemeAl();
    if (no === Dunya.INSAAT) { if (yildiz > 0) i.yildiz[no] = Math.max(i.yildiz[no] || 0, yildiz); }
    else if (yildiz > 0) { i.acik = Math.max(i.acik, Math.min(Dunya.SAYI, no + 1)); i.yildiz[no] = Math.max(i.yildiz[no] || 0, yildiz); if (no === Dunya.SAYI) i.tamAcik = true; }
    try { localStorage.setItem('yb.ilerleme', JSON.stringify(i)); } catch (e) { }
  }

  // ---------- Giriş ----------
  try { $('adim').value = localStorage.getItem('yb.ad') || ''; } catch (e) { }
  function adAl() {
    const ad = $('adim').value.trim().slice(0, 14);
    if (!ad) { $('girisDurum').textContent = 'Önce adını yaz.'; $('adim').focus(); return null; }
    try { localStorage.setItem('yb.ad', ad); } catch (e) { }
    Ses.baslat(); adim = ad;
    return ad;
  }
  $('botlaBtn').onclick = () => {
    if (!adAl()) return;
    Ag.kapat(); mod = 'yerel';
    if (!lobi.botlar.length) botEkle(true);
    ayarYukle();
    ekranGoster('lobi'); lobiCiz(); mikCiz();
  };
  $('odaKurBtn').onclick = () => { const ad = adAl(); if (!ad) return; mod = 'ev'; lobi.botlar = []; ayarYukle(); $('girisDurum').textContent = 'Oda açılıyor…'; Ag.odaAc(ad); };
  $('katilBtn').onclick = () => {
    const ad = adAl(); if (!ad) return;
    const kod = $('odaKoduGir').value.trim().toUpperCase();
    if (kod.length < 5) { $('girisDurum').textContent = 'Oda kodunu yaz (5 harf).'; return; }
    mod = 'misafir'; $('girisDurum').textContent = 'Bağlanılıyor…'; Ag.katil(kod, ad);
  };
  $('odaKoduGir').addEventListener('keydown', e => { if (e.key === 'Enter') $('katilBtn').click(); });
  function ekranGoster(ad) {
    ['giris', 'lobi', 'sonuc'].forEach(e => $(e).classList.toggle('gizli', e !== ad));
    $('hud').classList.toggle('gizli', !['hud', 'sonuc'].includes(ad));
  }
  function ayarYukle() {
    lobi.ilerleme = ilerlemeAl();
    try { const k = JSON.parse(localStorage.getItem('yb.ayar') || 'null'); if (k) lobi.ayar = { ...lobi.ayar, ...k }; } catch (e) { }
    if (lobi.ayar.bolum > lobi.ilerleme.acik) lobi.ayar.bolum = lobi.ilerleme.acik;
    if (lobi.ayar.tam && !lobi.ilerleme.tamAcik) lobi.ayar.tam = false;
  }

  // ---------- Ağ ----------
  const benimId = () => (mod === 'yerel' ? 'ben' : Ag.benimId);
  const insanlar = () => (mod === 'yerel' ? [{ id: 'ben', ad: adim }] : Ag.oyuncular);
  const tumOyuncular = () => [...insanlar().map(o => ({ id: o.id, ad: o.ad, ses: o.ses })), ...lobi.botlar.map(b => ({ ...b, bot: true }))];
  const yonetici = () => mod === 'ev' || mod === 'yerel';
  function yay(m) { if (mod === 'yerel') mesaj(m); else Ag.yayinla(m); }
  function eve(m) { if (mod === 'yerel' || mod === 'ev') Motor.girdi(benimId(), m); else Ag.eveGonder(m); }
  const motorCikis = { herkese: m => yay(m) };
  Ag.kabulKurali(n => {
    if (G) return 'Teslimat başladı; bitince tekrar dene.';
    if (n + lobi.botlar.length >= AZAMI) { if (lobi.botlar.length) { lobi.botlar.pop(); return true; } return `Oda dolu (en fazla ${AZAMI} kişi).`; }
    return true;
  });
  Ag.on('oda', ({ kod }) => { $('lobiKod').textContent = kod; ekranGoster('lobi'); lobiYay(); lobiCiz(); mikCiz(); });
  Ag.on('hata', m => { $('girisDurum').textContent = m; $('lobiDurum').textContent = m; });
  Ag.on('oyuncular', () => { if (mod === 'ev') { while (Ag.oyuncular.length + lobi.botlar.length > AZAMI && lobi.botlar.length) lobi.botlar.pop(); lobiYay(); } lobiCiz(); });
  Ag.on('mesaj', m => mesaj(m));
  Ag.on('evMesaj', (m, id) => { if (G) Motor.girdi(id, m); });
  Ag.on('koptu', o => { if (mod === 'ev' && G) Motor.cikis(o.id); });
  Ag.on('evKoptu', () => menuyeDon('Oda sahibiyle bağlantı koptu.'));

  // ---------- Bekleme odası ----------
  function botEkle(sessiz) {
    if (tumOyuncular().length >= AZAMI) { if (!sessiz) $('lobiDurum').textContent = `En fazla ${AZAMI} taşıyıcı.`; return; }
    const kullanilan = new Set(lobi.botlar.map(b => b.ad));
    const ad = BOT_ADLARI.find(a => !kullanilan.has(a)) || 'Bot';
    lobi.botlar.push({ id: 'bot-' + Math.random().toString(36).slice(2, 7), ad });
    if (!sessiz) lobiDegisti();
  }
  $('botEkleBtn').onclick = () => { if (yonetici()) botEkle(); };
  function lobiYay() { if (mod === 'ev') Ag.yayinla({ tip: 'lobi', lobi, surum: SURUM }); }
  function lobiDegisti() { try { localStorage.setItem('yb.ayar', JSON.stringify(lobi.ayar)); } catch (e) { } if (mod === 'ev') lobiYay(); lobiCiz(); }
  function lobiCiz() {
    if (yonetici()) lobi.ilerleme = ilerlemeAl();
    const L = tumOyuncular(), a = lobi.ayar, il = lobi.ilerleme || ilerlemeAl();
    $('lobiBaslik').textContent = mod === 'yerel' ? '🤖 Botlarla teslimat' : 'Bekleme odası';
    $('odaBilgi').classList.toggle('gizli', mod === 'yerel');
    $('lobiMikBtn').classList.toggle('gizli', mod === 'yerel');
    $('lobiListe').innerHTML = L.map((p, i) => `<li style="--r:${hex(Sahne.RENKLER[i % 4])}"><span>${p.id === benimId() ? '⭐ ' : ''}${p.bot ? '🤖 ' : ''}${kacis(p.ad)}${p.ses ? ' 🎤' : ''}</span><span>${p.bot && yonetici() ? `<button data-sil="${p.id}">✖</button>` : ''}</span></li>`).join('');
    $('lobiListe').querySelectorAll('[data-sil]').forEach(b => { b.onclick = () => { lobi.botlar = lobi.botlar.filter(x => x.id !== b.dataset.sil); lobiDegisti(); }; });
    // mod sekmeleri
    $('modSekme').querySelectorAll('[data-mod]').forEach(b => {
      b.classList.toggle('secili', (b.dataset.mod === 'insaat') === !!a.insaat);
      b.disabled = !yonetici();
      b.onclick = () => { if (!yonetici()) return; a.insaat = b.dataset.mod === 'insaat'; Ses.tus(); lobiDegisti(); };
    });
    $('yolBaslik').textContent = a.insaat ? '🏗️ Şantiye' : '🗺️ Teslimat yolu';
    $('baslaBtn').textContent = a.insaat ? '🍵 Tepsiyi kaldır, tırmanışa başla!' : '📦 Akvaryumu kaldır, yola çık!';
    $('bolumler').classList.toggle('tek', !!a.insaat);
    if (a.insaat) {
      const T = Dunya.TARIFLER[Dunya.INSAAT - 1], y = il.yildiz[Dunya.INSAAT] || 0;
      $('bolumler').innerHTML = `<button class="secili"><span class="buyukEm">🏗️🍵</span><small>${kacis(T.ad)} · zeminden çatıya 4 kat</small><span class="yildizSira">${'⭐'.repeat(y)}${'☆'.repeat(3 - y)}</span></button>`;
      $('bolumAciklama').textContent = `${T.alt}. İskelelerde korkuluksuz kenarlar ve boşluklar var, düşen tepsiyi de düşürür! Her kat sahanlığı bir kayıt noktasıdır.`;
      $('ayarOzet').textContent = `${L.length} taşıyıcı · 🏗️ ${T.ad}`;
      $('botEkleBtn').classList.toggle('gizli', !yonetici() || L.length >= AZAMI);
      $('baslaBtn').classList.toggle('gizli', !yonetici());
      if (yonetici()) $('lobiDurum').textContent = L.length < 2 ? (mod === 'yerel' ? 'En az 1 bot ekle.' : 'En az 2 taşıyıcı gerekli. Oda kodunu gönder ya da bot ekle.') : 'Ustalar çay bekliyor!';
      else if (!/Sürümün/.test($('lobiDurum').textContent)) $('lobiDurum').textContent = 'Oda sahibi tırmanışı başlatacak…';
      return;
    }
    // bölüm kartları
    const kartlar = Dunya.TARIFLER.slice(0, Dunya.SAYI).map((T, i) => {
      const no = i + 1, kilit = no > il.acik, y = il.yildiz[no] || 0;
      const sec = !a.tam && a.bolum === no;
      return `<button data-bolum="${no}" class="${sec ? 'secili' : ''} ${kilit ? 'kilitli' : ''}"><span class="buyukEm">${kilit ? '🔒' : BOLUM_EM[i]}</span><small>${no}. ${kacis(T.ad)}</small><span class="yildizSira">${'⭐'.repeat(y)}${'☆'.repeat(3 - y)}</span></button>`;
    });
    kartlar.push(`<button data-bolum="tam" class="${a.tam ? 'secili' : ''} ${il.tamAcik ? '' : 'kilitli'}"><span class="buyukEm">${il.tamAcik ? '🚚' : '🔒'}</span><small>Tam Teslimat</small><span class="yildizSira">5 bölüm art arda</span></button>`);
    $('bolumler').innerHTML = kartlar.join('');
    $('bolumler').querySelectorAll('[data-bolum]').forEach(b => {
      b.disabled = !yonetici();
      b.onclick = () => {
        if (!yonetici()) return;
        if (b.classList.contains('kilitli')) { $('lobiDurum').textContent = b.dataset.bolum === 'tam' ? 'Tam Teslimat, 5. bölümü bitirince açılır.' : 'Bu bölüm, öncekini bitirince açılır.'; return; }
        if (b.dataset.bolum === 'tam') { a.tam = true; a.bolum = 1; } else { a.tam = false; a.bolum = +b.dataset.bolum; }
        Ses.tus(); lobiDegisti();
      };
    });
    const T = Dunya.TARIFLER[(a.tam ? 1 : a.bolum) - 1];
    $('bolumAciklama').textContent = a.tam ? 'Dükkândan müşterinin kapısına kadar 5 bölüm art arda, aynı akvaryumla! Kırılırsa sadece o bölüm baştan başlar.' : `${T.alt}.`;
    $('botEkleBtn').classList.toggle('gizli', !yonetici() || L.length >= AZAMI);
    $('ayarOzet').textContent = `${L.length} taşıyıcı · ${a.tam ? '🚚 Tam Teslimat' : `${a.bolum}. bölüm: ${T.ad}`}`;
    $('baslaBtn').classList.toggle('gizli', !yonetici());
    if (yonetici()) $('lobiDurum').textContent = L.length < 2 ? (mod === 'yerel' ? 'En az 1 bot ekle.' : 'En az 2 taşıyıcı gerekli. Oda kodunu gönder ya da bot ekle.') : 'Hazır olunca yola çıkın!';
    else if (!/Sürümün/.test($('lobiDurum').textContent)) $('lobiDurum').textContent = 'Oda sahibi teslimatı başlatacak…';
  }
  $('kodKopyalaBtn').onclick = () => { navigator.clipboard?.writeText(Ag.kod).then(() => { $('lobiDurum').textContent = 'Kod kopyalandı.'; }).catch(() => {}); };
  $('lobiCikBtn').onclick = () => menuyeDon('');
  $('lobiMikBtn').onclick = mikDegistir;
  $('baslaBtn').onclick = () => baslat();
  function baslat(bolum) {
    if (!yonetici()) return;
    const L = tumOyuncular();
    if (L.length < 2) { if (G) { oyunTemizle(); ekranGoster('lobi'); lobiCiz(); } $('lobiDurum').textContent = 'En az 2 taşıyıcı gerekli (bot ekleyebilirsin).'; return; }
    Ses.baslat();
    const ayar = { ...lobi.ayar }; if (bolum) { ayar.bolum = bolum; }
    if (!bolum && ayar.insaat) ayar.bolum = Dunya.INSAAT;
    if (ayar.bolum === Dunya.INSAAT) ayar.tam = false;
    Motor.baslat(L.map((p, i) => ({ id: p.id, ad: p.ad, bot: !!p.bot, renk: i })), ayar, motorCikis);
  }
  function menuyeDon(neden) {
    Motor.durdur();
    Ag.kapat();
    oyunTemizle();
    mod = null;
    ekranGoster('giris');
    $('girisDurum').textContent = neden || '';
    mikCiz();
    vitrin();
  }
  $('lobiyeBtn').onclick = () => {
    if (mod === 'ev') { Motor.durdur(); Ag.yayinla({ tip: 'lobiyeDon' }); }
    else { if (mod === 'yerel') Motor.durdur(); oyunTemizle(); ekranGoster('lobi'); lobiCiz(); vitrin(); }
  };
  $('tekrarBtn').onclick = () => { if (yonetici() && G) baslat(G.ayar?.tam ? 1 : G.no); };
  $('sonrakiBtn').onclick = () => { if (yonetici()) { lobi.ayar.bolum = Math.min(Dunya.SAYI, (G?.no || 1) + 1); lobi.ayar.tam = false; lobiDegisti(); Motor.sonrakiBolum(); } };
  $('cikBtn').onclick = () => { if (confirm('Teslimattan çıkılsın mı?')) menuyeDon(''); };
  $('sesBtn').onclick = () => { const a = Ses.degistir(); $('sesBtn').textContent = a ? '🔊' : '🔇'; };
  $('sesBtn').textContent = Ses.acik ? '🔊' : '🔇';
  $('mikBtn').onclick = mikDegistir;
  $('tamEkranBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  async function mikDegistir() {
    if (mod === 'yerel' || !mod) return;
    if (Ag.sesAcik) Ag.sesKapat(); else if (!(await Ag.sesAc())) { akis('🎤 Mikrofona izin verilmedi.', 'kotu'); $('lobiDurum').textContent = 'Mikrofona izin verilmedi.'; }
    mikCiz();
  }
  function mikCiz() {
    const a = Ag.sesAcik;
    $('lobiMikBtn').textContent = a ? '🎤 Mikrofon açık' : '🎤 Mikrofon kapalı';
    $('mikBtn').classList.toggle('acik', a); $('mikBtn').classList.toggle('kapali', !a);
    $('mikBtn').classList.toggle('gizli', mod === 'yerel' || !mod);
  }

  // ---------- Küçük yardımcılar ----------
  function akis(yazi, tur) {
    const d = document.createElement('div'); d.textContent = yazi; if (tur) d.className = tur;
    $('akis').prepend(d);
    while ($('akis').children.length > 5) $('akis').lastChild.remove();
    setTimeout(() => d.remove(), 6000);
  }
  let buyukZaman = null;
  function buyuk(yazi, alt, sure = 1800) {
    $('buyukYazi').innerHTML = kacis(yazi) + (alt ? `<small>${kacis(alt)}</small>` : '');
    $('buyukYazi').classList.add('goster');
    clearTimeout(buyukZaman); buyukZaman = setTimeout(() => $('buyukYazi').classList.remove('goster'), sure);
  }
  const ad = no => G?.oyuncular[no]?.ad || '?';

  // ---------- Bölüm kurulumu ----------
  function oyunTemizle() {
    G = null;
    $('akis').innerHTML = ''; $('ipucu').textContent = '';
    $('uyariYazi').classList.add('gizli');
    kontrolGoster(false);
    Ses.calkala(0); Ses.dolum(0);
  }
  function seviyeKur(m) {
    const yeniOyun = !G;
    if (yeniOyun) G = { simT: 0, snaps: [], sonGonder: 0, sonGirdi: '' };
    Object.assign(G, {
      no: m.no, ayar: m.ayar, oyuncular: m.oyuncular, slot: m.slot, baliklar: m.baliklar,
      benNo: m.oyuncular.findIndex(p => p.id === benimId() && !p.bot), gor: null, snaps: [], sonGeri: null, bitti: false, kirik: false,
      sonSu: 1, sonSag: 100, calkalaOnce: [0, 0], adimT: 0, dokulT: 0, uyariT: 0,
    });
    const sv = Sahne.seviyeKur(m.no);
    Sahne.kamSifirla();
    Sahne.tasiyicilariKur(m.oyuncular);
    Sahne.baliklariKur(m.baliklar);
    const tepsi = sv.kap === 'tepsi';
    G.kn = -1;
    $('balikSira').classList.toggle('bardaklar', tepsi);
    $('balikSira').innerHTML = m.baliklar.map((b, i) => tepsi
      ? `<div class="balikKart bardak" id="bk${i}"><span class="em">🍵</span><span class="ad">${kacis(b.ad)}</span><div class="can"><i style="width:100%"></i></div></div>`
      : `<div class="balikKart" id="bk${i}"><span class="em">${BALIK_EM[b.tur] || '🐟'}</span><span class="ad">${kacis(b.ad)}</span><div class="can"><i style="width:100%"></i></div></div>`).join('');
    $('suEtiket').textContent = tepsi ? '🍵 Çay' : '💧 Su';
    $('camGosterge').classList.toggle('gizli', tepsi);
    $('bolumYazi').textContent = tepsi ? `🏗️ ${sv.ad}` : `${m.ayar.tam ? '🚚 ' : ''}${m.no}/${Dunya.SAYI} · ${sv.ad}`;
    ekranGoster('hud');
    kontrolGoster(G.benNo >= 0);
    ipucuCiz();
    Ses.ortam(sv.tema);
    if (m.no === 3) Ses.duduk();
    if (tepsi) buyuk(m.tekrar ? `🔁 ${m.kontrol ? m.kontrol + ' sahanlığı' : 'Zemin kat'}` : `🏗️ ${sv.ad}`, m.tekrar ? 'Kayıttan devam! Bu sefer dikkat!' : sv.ipucu, 3600);
    else buyuk(m.tekrar ? `🔁 ${sv.ad}` : `${BOLUM_EM[m.no - 1]} ${sv.ad}`, m.tekrar ? 'Yeni akvaryum! Bu sefer dikkat!' : sv.ipucu, 3600);
    if (!m.tekrar) akis(`📦 ${sv.alt}`);
  }

  // ---------- Mesajlar ----------
  function mesaj(m) {
    if (!m || typeof m !== 'object') return;
    switch (m.tip) {
      case 'lobi':
        if (mod !== 'misafir') return;
        lobi = m.lobi;
        if (m.surum !== SURUM) $('lobiDurum').textContent = `⚠️ Sürümün farklı (sen ${SURUM}, oda ${m.surum}). Sayfayı yenile.`;
        if (!G) lobiCiz();
        return;
      case 'seviye': seviyeKur(m); return;
      case 'd':
        if (!G || mod !== 'misafir') return;
        G.snaps.push({ z: performance.now(), s: m });
        if (G.snaps.length > 30) G.snaps.shift();
        return;
      case 'o': if (G) olay(m); return;
      case 'lobiyeDon': if (mod === 'misafir' || mod === 'ev') { oyunTemizle(); ekranGoster('lobi'); lobiCiz(); vitrin(); } return;
    }
  }
  function olay(m) {
    const benim = m.no === G.benNo;
    switch (m.o) {
      case 'pist': Ses.pist(); akis(`📢 ${ad(m.no)}: "Pişt!"${m.kovdu ? ' — kaçtı!' : ''}`, m.kovdu ? 'iyi' : ''); break;
      case 'devrildi': {
        Ses.bardak(); G.dokulT = 0.4;
        const nd = { surttu: 'tepsi yere sürttü', carpti: 'tepsi çarptı', insan: 'birine çarptınız', isci: 'işçiye çarptınız', vincyuk: 'vinç yükü çarptı', forklift: 'forklifte çarptınız', egim: 'tepsi çok eğildi' }[m.neden] || m.neden || '';
        akis(`🍵 ${m.adet} bardak devrildi${nd ? ' (' + nd + ')' : ''}! ${m.kalan} kaldı.`, 'kotu');
        break;
      }
      case 'kontrol': Ses.kayit(); buyuk(`🚩 ${m.ad}!`, 'Kayıt alındı: düşerseniz buradan devam', 2400); break;
      case 'ruzgar': Ses.ruzgar(); akis('🌬️ Rüzgâr geliyor! Durun, tepsiyi sıkı tutun!', 'kotu'); break;
      case 'catlak':
        Ses.catlak();
        akis(m.neden === 'surttu' ? '🪟 Akvaryum yere sürtüyor! Kaldırın!' : m.neden === 'carpti' ? `💥 Cam çarptı! (sağlamlık %${m.sag})` : `💥 ${m.neden === 'insan' ? 'Birine' : m.neden === 'elarabasi' ? 'El arabasına' : m.neden === 'komsu' ? 'Komşu teyzeye' : 'Bir şeye'} çarptınız! (%${m.sag})`, 'kotu');
        break;
      case 'tik': Ses.tik(); break;
      case 'dokuldu': G.dokulT = 0.4; Ses.dokul(); Sahne.dokul(m.yon || [0, 1]); break;
      case 'doluyor': akis(insaatMi() ? '🍵 Çaycı bardakları tazeliyor…' : '💧 Çeşmeden akvaryum doluyor…', 'iyi'); break;
      case 'olduBalik': Ses.olduBalik(); akis(`💀 ${m.ad} öldü… Su çok azdı.`, 'kotu'); break;
      case 'miyav': Ses.miyav(); akis(`🐱 ${m.ad} ${insaatMi() ? 'tepsiyi' : 'akvaryumu'} gördü! "Pişt!" de (${dokun ? '📢' : 'E'})`, 'kotu'); break;
      case 'pati': Ses.pati(); akis(m.kapti ? `😿 ${m.ad} kedisi ${m.kapti}'yı kaptı!` : `🐾 ${m.ad} pati attı, su çalkalandı!`, 'kotu'); if (m.kapti) buyuk('😿 Kedi kaptı!', `${m.kapti} gitti…`, 1600); break;
      case 'marti': Ses.marti(); akis(`🐦 ${insaatMi() ? 'Güvercin' : 'Martı'} dalışa geçti! "Pişt!" (${dokun ? '📢' : 'E'})`, 'kotu'); break;
      case 'martiKapti':
        Ses.marti();
        if (insaatMi()) { akis(m.kapti ? `🕊️ Güvercin ${m.kapti}. bardağı devirdi!` : '🕊️ Güvercin ıskaladı!', m.kapti ? 'kotu' : 'iyi'); if (m.kapti) Ses.bardak(); break; }
        akis(m.kapti ? `🐦 Martı ${m.kapti}'yı kaptı!` : '🐦 Martı ıskaladı!', m.kapti ? 'kotu' : 'iyi'); if (m.kapti) buyuk('🐦 Martı kaptı!', `${m.kapti} uçtu gitti…`, 1600); break;
      case 'karpuz': break;
      case 'sendeledi': Ses.sendeledi(); akis(`💫 ${benim ? 'Sendeledin' : ad(m.no) + ' sendeledi'}${m.kim === 'karpuz' ? ' (karpuz!)' : m.kim === 'insan' ? ' (biriyle çarpıştı)' : ''}`, 'kotu'); break;
      case 'kirildi':
        G.kirik = true;
        Ses.kirildi(); setTimeout(() => Ses.cirpin(), 600);
        Sahne.kir();
        if (insaatMi()) {
          if (m.dusen >= 0) Ses.dusme();
          buyuk('💥 TEPSİ DÜŞTÜ!', `${m.neden} ${m.kontrol ? m.kontrol + ' sahanlığından' : 'Zeminden'} devam…`, 4500);
        } else buyuk('💥 AKVARYUM KIRILDI!', `${m.neden} Bölüm baştan başlıyor…`, 4500);
        break;
      case 'hepsiGitti': Ses.kaybetti(); if (insaatMi()) buyuk('🍵 Bütün bardaklar devrildi…', `${m.kontrol ? m.kontrol + ' sahanlığından' : 'Zeminden'} devam`, 3500); else buyuk('😿 Bütün balıklar gitti…', 'Bölüm baştan başlıyor', 3500); break;
      case 'bitti': bitti(m); break;
      case 'cikti': akis(`🚪 ${ad(m.no)} çıktı, onun yerine bot taşıyor.`); break;
    }
  }
  function bitti(m) {
    G.bitti = true;
    ilerlemeKaydet(m.no, m.yildiz);
    if (m.no === Dunya.SAYI) Ses.zil(); else Ses.bitti();
    setTimeout(() => { if (m.yildiz) Ses.bitti(); }, m.no === Dunya.SAYI ? 900 : 0);
    const son = m.sonBolum;
    const ins = m.no === Dunya.INSAAT;
    $('sonucBaslik').textContent = ins ? (m.yildiz === 0 ? 'ÇAYSIZ USTALAR…' : 'ÇAYLAR ÇATIDA! 🎉') : m.yildiz === 0 ? 'BALIKSIZ TESLİMAT…' : son ? (m.no === Dunya.SAYI ? 'TESLİM EDİLDİ! 🎉' : 'BÖLÜM TAMAM!') : 'BÖLÜM TAMAM!';
    $('yildizlar').innerHTML = [0, 1, 2].map(i => `<span class="${i < m.yildiz ? '' : 'bos'}" style="animation-delay:${0.2 + i * 0.25}s">⭐</span>`).join('');
    const sure = `${Math.floor(m.sure / 60)}:${String(m.sure % 60).padStart(2, '0')}`;
    $('sonucAlt').textContent = ins
      ? `${m.canli} / ${m.toplam || 10} bardak çay ustalara ulaştı · ${sure}${m.canli === (m.toplam || 10) ? ' · Ustalar çok mutlu!' : ''}`
      : `${m.canli} / 5 balık sağ salim · ${sure}${m.no === Dunya.SAYI ? ' · Müşteri çok mutlu!' : ''}`;
    $('sonucBaliklar').innerHTML = (G.baliklar || []).map((b, i) => ins
      ? `<div class="balikKart bardak ${m.baliklar[i] ? 'olu' : ''}"><span class="em">${m.baliklar[i] ? '💥' : '🍵'}</span></div>`
      : `<div class="balikKart ${m.baliklar[i] ? 'olu' : ''}"><span class="em">${m.baliklar[i] === 2 ? '😿' : m.baliklar[i] ? '💀' : BALIK_EM[b.tur]}</span><span class="ad">${kacis(b.ad)}</span></div>`).join('');
    const tam = m.tam;
    $('sonucTablo').innerHTML = tam ? m.sonuclar.map(r => `<tr><td>${BOLUM_EM[r.no - 1]} ${kacis(Dunya.TARIFLER[r.no - 1].ad)}</td><td>${'⭐'.repeat(r.yildiz)} · ${r.canli} balık</td></tr>`).join('') : '';
    const yon = yonetici();
    $('sonrakiBtn').classList.toggle('gizli', !yon || tam || ins || m.no >= Dunya.SAYI || m.yildiz === 0);
    $('tekrarBtn').classList.toggle('gizli', !yon || (tam && !son));
    $('lobiyeBtn').classList.toggle('gizli', !yon && mod !== 'yerel');
    $('sonucBekle').textContent = tam && !son ? '🚚 Sonraki bölüm birazdan başlıyor…' : yon ? '' : 'Oda sahibi devam edecek…';
    setTimeout(() => { if (G && G.bitti) ekranGoster('sonuc'); }, 1200);
  }

  // ---------- Kontroller ----------
  const tus = new Set();
  const joy = { x: 0, y: 0, id: null };
  let liftDokun = 0;
  addEventListener('keydown', e => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && G) e.preventDefault();
    if (!e.repeat) {
      if (k === 'e' && G) pist();
      if (k === 'm') mikDegistir();
    }
    tus.add(k);
  });
  addEventListener('keyup', e => { tus.delete(e.key.toLowerCase()); });
  addEventListener('blur', () => { tus.clear(); joy.x = joy.y = 0; liftDokun = 0; });
  function pist() { if (!G || G.benNo < 0) return; Ses.baslat(); eve({ tip: 'pist' }); }
  // kamera: boş yere sürükle
  const kanvas = $('sahne');
  let surukle = null;
  kanvas.addEventListener('pointerdown', e => { Ses.baslat(); surukle = { id: e.pointerId, x: e.clientX }; try { kanvas.setPointerCapture(e.pointerId); } catch (x) { } });
  kanvas.addEventListener('pointermove', e => { if (!surukle || surukle.id !== e.pointerId) return; Sahne.kamDondur((e.clientX - surukle.x) * -0.006); surukle.x = e.clientX; });
  const birak = e => { if (surukle && surukle.id === e.pointerId) surukle = null; };
  kanvas.addEventListener('pointerup', birak); kanvas.addEventListener('pointercancel', birak);
  kanvas.addEventListener('wheel', e => { e.preventDefault(); Sahne.kamYakin(e.deltaY > 0 ? 0.6 : -0.6); }, { passive: false });
  kanvas.addEventListener('dblclick', () => Sahne.kamSifirla());
  addEventListener('contextmenu', e => { if (G) e.preventDefault(); });
  // joystick
  const J = $('joystick'), JT = $('joyTop');
  J.addEventListener('pointerdown', e => { e.preventDefault(); Ses.baslat(); joy.id = e.pointerId; try { J.setPointerCapture(e.pointerId); } catch (x) { } joyAyarla(e); });
  J.addEventListener('pointermove', e => { if (joy.id === e.pointerId) joyAyarla(e); });
  const joyBirak = e => { if (joy.id !== e.pointerId) return; joy.id = null; joy.x = joy.y = 0; JT.style.transform = ''; };
  J.addEventListener('pointerup', joyBirak); J.addEventListener('pointercancel', joyBirak); J.addEventListener('lostpointercapture', joyBirak);
  function joyAyarla(e) {
    const r = J.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    joy.x = dx; joy.y = dy; JT.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  }
  const basiliTut = (el, bas, birak2) => {
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Ses.baslat(); el.classList.add('basili'); try { el.setPointerCapture(e.pointerId); } catch (x) { } bas(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, () => { el.classList.remove('basili'); birak2?.(); }));
  };
  basiliTut($('kaldirBtn'), () => { liftDokun = 1; }, () => { if (liftDokun > 0) liftDokun = 0; });
  basiliTut($('indirBtn'), () => { liftDokun = -1; }, () => { if (liftDokun < 0) liftDokun = 0; });
  basiliTut($('pistBtn'), () => pist());
  function kontrolGoster(v) { document.querySelectorAll('.kontrol').forEach(e => e.classList.toggle('gizli2', !v)); $('kaldirKutu').classList.toggle('gizli', !v); }
  kontrolGoster(false);
  function girdiAl() {
    const v = k => tus.has(k);
    let ileri = (v('w') || v('arrowup') ? 1 : 0) - (v('s') || v('arrowdown') ? 1 : 0);
    let yan = (v('d') || v('arrowright') ? 1 : 0) - (v('a') || v('arrowleft') ? 1 : 0);
    if (joy.id !== null) { ileri = -joy.y; yan = joy.x; }
    const [fx, fz] = Sahne.ileriYon();
    // sağ = (-fz, fx)
    let vx = fx * ileri + -fz * yan, vz = fz * ileri + fx * yan;
    const L = Math.hypot(vx, vz); if (L > 1) { vx /= L; vz /= L; }
    const l = liftDokun || ((v(' ') ? 1 : 0) - (v('shift') || v('c') ? 1 : 0));
    if (v('z')) Sahne.kamDondur(0.03); if (v('x')) Sahne.kamDondur(-0.03);
    return { tip: 'g', v: [Math.round(vx * 100) / 100, Math.round(vz * 100) / 100], l };
  }
  function ipucuCiz() {
    if (!G || dokun) { $('ipucu').textContent = ''; return; }
    $('ipucu').textContent = 'WASD: yürü · Boşluk: kaldır · Shift / C: indir · E: Pişt! · Z / X ya da fareyle sürükle: kamera · M: mikrofon';
  }

  // ---------- Misafir: iki özet arasında yumuşat ----------
  const lerp = (a, b, t) => a + (b - a) * t;
  const aciL = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };
  function araDeger(simdi) {
    const S = G.snaps; if (!S.length) return null;
    const hedef = simdi - 120;
    let i = S.length - 1;
    while (i > 0 && S[i - 1].z > hedef) i--;
    if (i === 0 || S[i].z <= hedef) return S[S.length - 1].s;
    const A = S[i - 1], B = S[i], t = Math.max(0, Math.min(1, (hedef - A.z) / (B.z - A.z || 1)));
    const a = A.s, b = B.s;
    if (a.no !== b.no) return b;
    const dizi = (x, y, aciI = -1) => x.map((v, k) => (k === aciI ? aciL(v, y[k], t) : typeof v === 'number' && typeof y[k] === 'number' ? lerp(v, y[k], t) : y[k]));
    return {
      ...b, t: lerp(a.t, b.t, t), f: dizi(a.f, b.f, 2), k: dizi(a.k, b.k), su: lerp(a.su, b.su, t), sl: dizi(a.sl, b.sl),
      o: b.o.map((o, k) => (a.o[k] ? dizi(a.o[k], o) : o)),
      m: b.m.map((o, k) => (a.m[k] ? dizi(a.m[k], o, 2) : o)),
      ke: b.ke.map((o, k) => (a.ke[k] ? dizi(a.ke[k], o, 2) : o)),
      ma: b.ma.map((o, k) => (a.ma[k] ? dizi(a.ma[k], o, 3) : o)),
      ka: b.ka.map(o => { const e = a.ka.find(x => x[0] === o[0]); return e ? dizi(e, o) : o; }),
    };
  }

  // ---------- Sesli sohbet: yakındakini daha çok duy ----------
  function sesSeviyeleri(gor) {
    if (!G || mod === 'yerel' || !Ag.sesAcik || !gor) return;
    const ben = G.slot[G.benNo] || [0, 0];
    G.oyuncular.forEach((p, i) => {
      if (p.bot || i === G.benNo) return;
      const s = G.slot[i] || [0, 0];
      const d = Math.hypot(s[0] - ben[0], s[1] - ben[1]);   // hep yakındasınız: akvaryumun iki ucu
      Ag.seviyeAyarla(p.id, Math.max(0.35, Math.min(1, 1.25 - d / 12)));
    });
  }

  // ---------- Ekran göstergeleri ----------
  function hudCiz(gor) {
    $('sureYazi').textContent = gor.t < 0 ? 'Hazırlanın…' : `⏱️ ${Math.floor(gor.t / 60)}:${String(Math.floor(gor.t % 60)).padStart(2, '0')}`;
    gor.b.forEach(([can, d], i) => {
      const e = $('bk' + i); if (!e) return;
      e.classList.toggle('olu', !!d);
      e.classList.toggle('zor', !d && (can < 60 || gor.su < 0.4));
      e.querySelector('i').style.width = (d ? 0 : can) + '%';
      e.querySelector('i').style.background = can > 60 ? '#5aff8a' : can > 30 ? '#ffd23a' : '#ff5a3a';
      if (d) e.querySelector('.em').textContent = insaatMi() ? '💥' : d === 2 ? '😿' : '💀';
      else if (insaatMi() && e.querySelector('.em').textContent !== '🍵') e.querySelector('.em').textContent = '🍵';
    });
    // inşaat: hangi kattayız
    if (insaatMi() && gor.kn !== undefined && gor.kn !== G.kn) {
      G.kn = gor.kn;
      const K = Sahne.sv.kontrol || [];
      $('bolumYazi').textContent = `🏗️ ${gor.kn >= 0 && K[gor.kn] ? K[gor.kn].ad : 'Zemin'} → Çatı`;
    }
    $('suCubuk').style.height = Math.round(gor.su * 100) + '%';
    $('suCubuk').style.background = gor.su < 0.4 ? 'linear-gradient(#ff9a6a,#e8503a)' : '';
    $('camCubuk').style.height = gor.sag + '%';
    $('camCubuk').style.background = gor.sag < 35 ? 'linear-gradient(#ffb0a0,#e8503a)' : '';
    // su terazisi: su yüzeyinin akvaryuma göre eğimi
    const relX = gor.sl[0] - gor.k[2], relZ = gor.sl[1] - gor.k[1];
    const R = $('terazi').clientWidth / 2 - 8, OLC = 0.4;
    const bx = Math.max(-1, Math.min(1, relX / OLC)) * R, by = Math.max(-1, Math.min(1, -relZ / OLC)) * R;
    $('teraziKabarcik').style.transform = `translate(calc(-50% + ${bx}px), calc(-50% + ${by}px))`;
    const derin = Motor.SU_DERIN * gor.su, sinirAci = Math.atan(Math.max(0, Motor.TANK.H - 0.04 - derin) / (Motor.TANK.L / 2));
    const rs = Math.min(1, sinirAci / OLC) * R * 2;
    $('teraziSinir').style.width = $('teraziSinir').style.height = rs + 'px';
    $('teraziKabarcik').classList.toggle('dokul', !!gor.dk);
    // kendi elim
    const o = gor.o[G.benNo];
    if (o) $('kaldirIsaret').style.top = `${50 - o[1] / Motor.KALDIR * 45}%`;
    // uyarı
    const egim = Math.atan(Math.hypot(Math.tan(gor.k[1]), Math.tan(gor.k[2])));
    let u = '';
    if (gor.faz === 'oyun' && gor.t > 0 && insaatMi()) {
      if (gor.rz === 2) u = '🌬️ Rüzgâr esiyor! Tepsiyi sıkı tutun!';
      else if (gor.rz === 1) u = '🌬️ Rüzgâr geliyor! Durun!';
      else if (o && o[3]) u = '⚠️ Kenar! Burada korkuluk yok!';
      else if (egim > 0.3) u = '⚠️ Tepsi çok eğik! Bardaklar devrilecek!';
      else if (gor.su < 0.35) u = '🍵 Çay azaldı! Çaycıya uğrayın';
      else if (o && o[2]) u = '💫 Sendeledin!';
    } else if (gor.faz === 'oyun' && gor.t > 0) {
      if (egim > 0.36) u = '⚠️ Çok eğik! Akvaryum kayacak!';
      else if (gor.su < 0.35) u = '💧 Su azaldı! Çeşmeye gidin!';
      else if (gor.sag < 35) u = '🪟 Cam çok çatlak, dikkat!';
      else if (o && o[2]) u = '💫 Sendeledin!';
    }
    $('uyariYazi').classList.toggle('gizli', !u); if (u) $('uyariYazi').textContent = u;
  }
  function sesKare(gor, dt) {
    // su çalkalanması
    const rel = [gor.sl[0] - gor.k[2], gor.sl[1] - gor.k[1]];
    const hiz = Math.hypot(rel[0] - G.calkalaOnce[0], rel[1] - G.calkalaOnce[1]) / Math.max(dt, 0.001);
    G.calkalaOnce = rel;
    Ses.calkala(G.kirik ? 0 : Math.min(1, hiz * 0.6) * gor.su);
    Ses.dolum(!!gor.dol);
    if (gor.f[3] > 0.3 && gor.faz === 'oyun') { G.adimT -= dt * gor.f[3]; if (G.adimT <= 0) { G.adimT = 0.45; Ses.adim(0.8); } }
    // misafirde dökülme damlaları için (olay da gelir) — ek olarak sürekli damla
    G.dokulT -= dt;
    if (gor.dk && G.dokulT <= 0 && mod === 'misafir') { G.dokulT = 0.25; }
    // geri sayım
    if (gor.faz === 'oyun' && gor.t < 0.5) {
      const n = Math.ceil(-gor.t);
      if (n !== G.sonGeri) { G.sonGeri = n; if (n > 0 && n <= 3) { buyuk(String(n), '', 800); Ses.geriSayim(); } else if (n <= 0) { buyuk('🐟 YAŞASIN BALIKLAR!', 'Yola çıkın!', 1000); Ses.basla(); } }
    }
    if (gor.faz === 'oyun' && G.kirik && gor.t >= -3 && gor.t < -2.5) { G.kirik = false; }
  }

  // ---------- Ana döngü ----------
  let son = performance.now(), elleSur = 0;
  let vitrinGor = null;
  function vitrin() {
    Sahne.seviyeKur(1);
    Sahne.tasiyicilariKur([]);
    Sahne.baliklariKur(Motor.BALIKLAR);
    const sv = Sahne.sv;
    vitrinGor = { t: 0, faz: 'vitrin', f: [sv.bas.x, sv.bas.z + 0.5, 0, 0], k: [1.1, 0, 0], su: 1, sl: [0, 0], sag: 100, o: [], b: Motor.BALIKLAR.map(() => [100, 0]), m: [], ke: sv.kediler.map(k => [k.x, k.z, 0, 'uyu']), ma: [], ka: [], slot: [] };
    Ses.ortam(null);
  }
  vitrin();
  function kare(dt) {
    const simdi = performance.now();
    if (G) {
      G.simT += dt;
      let gor = null;
      if (mod === 'misafir') gor = araDeger(simdi);
      else {
        gor = Motor.ozet();
        if (gor && mod === 'ev' && simdi - G.sonGonder > 66) { G.sonGonder = simdi; Ag.herkese(gor); }
      }
      if (gor && gor.no === G.no) {
        gor.slot = G.slot;
        G.gor = gor;
        // girdi
        if (G.benNo >= 0 && gor.faz === 'oyun') {
          const g = girdiAl();
          if (mod === 'misafir') {
            const k = JSON.stringify(g);
            if (k !== G.sonGirdi || simdi - G.sonGirdiZ > 250) { if (simdi - (G.sonGirdiZ || 0) > 50) { G.sonGirdi = k; G.sonGirdiZ = simdi; eve(g); } }
          } else eve(g);
        }
        Sahne.guncelle(gor, dt, G.simT);
        hudCiz(gor);
        sesKare(gor, dt);
        sesSeviyeleri(gor);
      }
    } else if (vitrinGor) {
      vitrinGor.t += dt;
      Sahne.kamDondur(dt * 0.12);
      Sahne.guncelle(vitrinGor, dt, vitrinGor.t);
    }
    Sahne.ciz();
  }
  function dongu(simdi) {
    const dt = Math.min(0.05, Math.max(0, (simdi - son) / 1000)); son = simdi;
    if (!elleSur || simdi - elleSur > 500) { elleSur = 0; kare(dt); }
    requestAnimationFrame(dongu);
  }
  requestAnimationFrame(dongu);

  // Test kapısı: önizleme gizliyken kareyi elle ilerletmek ve durumu okumak için
  return {
    kare(ms = 16, n = 1) { elleSur = performance.now(); for (let i = 0; i < n; i++) { if (mod !== 'misafir') Motor.tik(ms / 1000); kare(ms / 1000); } return Oyun.durum(); },
    serbest() { elleSur = 0; },
    durum() { const M = Motor.durum; return G ? { mod, no: G.no, benNo: G.benNo, faz: G.gor?.faz, t: G.gor?.t, f: G.gor?.f, su: G.gor?.su, sag: G.gor?.sag, b: G.gor?.b, egim: M && +M.tank.egim.toFixed(3) } : { mod }; },
    tusBas(k, v = true) { if (v) tus.add(k); else tus.delete(k); },
  };
})();
