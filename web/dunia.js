'use strict';
// Dunia Balok: kota balok 3D yang bebas dijelajahi + lompat rintangan. Dimuat paling akhir.

const URL_THREE = window.URL_THREE || 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const LEVEL_MAKS = 10;

document.head.append(el('style', {}, `
.dunia { position: fixed; inset: 0; z-index: 100; background: #7dd3fc; touch-action: none; user-select: none; -webkit-user-select: none; }
.dunia canvas { display: block; width: 100%; height: 100%; }
.dunia button { position: absolute; margin: 0; touch-action: none; }
.dunia-info { position: absolute; top: .5rem; left: 4.2rem; right: .5rem; background: #0009; color: #fff; border-radius: .8rem; padding: .4rem .7rem; font-weight: 700; }
.dunia .dunia-menu { top: .5rem; left: .5rem; width: 3rem; height: 3rem; padding: 0; font-size: 1.6rem; background: #111827; color: #fff; border: 2px solid #fff; border-radius: .6rem; }
.dunia-panel { position: absolute; inset: 0; background: #000a; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .6rem; color: #fff; }
.dunia-panel[hidden] { display: none; }
.dunia .dunia-panel button { position: static; width: min(80%, 320px); background: #374151; color: #fff; }
.dunia .dunia-panel .keluar { background: #dc2626; }
.dunia-ucapan { position: absolute; left: 50%; top: 4.5rem; transform: translateX(-50%); width: max-content; max-width: 85%; background: #fff; color: #111; border-radius: 1rem; padding: .5rem .9rem; font-weight: 700; }
.dunia-ucapan:empty { display: none; }
.dunia .arahan { width: 3.6rem; height: 3.6rem; font-size: 1.4rem; opacity: .85; padding: 0; }
.dunia .lompat { right: 1rem; bottom: 2rem; width: 5rem; height: 5rem; border-radius: 50%; font-size: 1rem; opacity: .9; }
.tombol-dunia { display: block; margin: .5rem auto; font-size: 1.3rem; background: #fde047; }
`));

// Susunan balok tiap level. Level sama selalu menghasilkan susunan sama.
function buatLevel(level) {
  let benih = level * 9973;
  const r = (a, b) => a + ((benih = (benih * 16807) % 2147483647) / 2147483647) * (b - a);
  const balok = [{ x: 0, y: 0, z: 0, l: 6, p: 6, warna: '#22c55e' }];
  const jumlah = 8 + level * 2;
  const warna = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#a855f7', '#ec4899'];
  let lama = balok[0];
  for (let i = 1; i <= jumlah; i++) {
    const cek = i % 5 === 0, akhir = i === jumlah;
    const ukuran = akhir ? 6 : cek ? 4 : Math.max(2, r(2.6, 3.8) - level * 0.08);
    const jarak = r(1.2, Math.min(2.8, 1.7 + level * 0.12)); // celah antar balok
    const y = Math.max(0, lama.y + r(-0.8, 1.1));
    const b = { x: Math.max(-7, Math.min(7, lama.x + r(-2.5, 2.5))), y, z: lama.z - lama.p / 2 - jarak - ukuran / 2,
      l: ukuran, p: ukuran, warna: akhir ? '#facc15' : cek ? '#22c55e' : warna[i % warna.length], cek, akhir };
    if (level > 1 && !cek && !akhir && i % 4 === 2) b.gerak = { pusat: b.x, jauh: 2, laju: 0.8 + level * 0.06 };
    if (!cek && !akhir && i % 2) b.koin = true;
    balok.push(b);
    lama = b;
  }
  return balok;
}

// Susunan kota. y = tinggi permukaan atas, t = tebal balok.
function buatKota() {
  const balok = [{ x: 0, y: 0, z: 0, l: 60, p: 60, t: 2, warna: '#4ade80' }];
  const tambah = (x, y, z, l, p, t, warna, lain) => balok.push({ x, y, z, l, p, t, warna, ...lain });
  for (const [x, z, warna] of [[-14, -6, '#60a5fa'], [14, -6, '#f472b6'], [-18, 8, '#fbbf24']]) {
    tambah(x, 3, z, 6, 6, 3, warna);             // rumah
    tambah(x, 3.3, z, 6.6, 6.6, 0.3, '#b91c1c'); // atap
    tambah(x, 1.5, z + 5, 1.8, 1.8, 1.5, '#a16207'); // peti untuk naik ke atap
  }
  [1.5, 3, 4.5, 6, 7.5].forEach((y, i) => tambah(8 + i * 3, y, 14, 2.6, 2.6, y, ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#a855f7'][i]));
  tambah(-6, 0.3, 16, 3, 3, 0.3, '#ec4899', { lontar: true }); // trampolin
  tambah(-11, 5.5, 16, 4, 4, 0.5, '#22d3ee');
  for (const [x, z] of [[-24, -20], [-8, -12], [9, -13], [23, -18], [24, 4], [-25, 22], [4, 24], [-9, 2]]) {
    tambah(x, 2.5, z, 0.8, 0.8, 2.5, '#92400e', { pohon: true });
  }
  return balok;
}
const KOIN_KOTA = [[0, 1, 0], [-14, 4.3, -6], [14, 4.3, -6], [-18, 4.3, 8], [20, 8.5, 14], [14, 5.5, 14], [-11, 6.5, 16],
  [-6, 5, 16], [-24, 1, 0], [24, 1, -8], [0, 1, 22], [-4, 1, -24], [18, 1, 24], [-22, 1, -26]];
const WARGA = [
  { nama: 'Budi', baju: '#ef4444', x: -5, z: -2, ucap: 'Masuk gerbang ungu kalau mau main rintangan!' },
  { nama: 'Sari', baju: '#ec4899', x: 6, z: 3, ucap: 'Coba injak kotak merah muda, kamu akan terlempar!' },
  { nama: 'Joko', baju: '#3b82f6', x: 2, z: 17, ucap: 'Ada koin di atas atap. Naik lewat peti!' },
];

function mainDunia(area) {
  const pesan = kotakPesan();
  const tombol = el('button', { className: 'tombol-dunia', onclick: mulai }, '▶️ Masuk ke Dunia');
  area.append(pesan, tombol);
  mulai(); // langsung masuk

  async function mulai() {
    tombol.disabled = true;
    pesan.textContent = 'Memuat dunia 3D...';
    let T;
    try { T = await import(URL_THREE); }
    catch { pesan.textContent = '❌ Gagal memuat. Cek koneksi internet, lalu muat ulang halaman.'; tombol.disabled = false; return; }
    tombol.disabled = false;
    if (!area.isConnected || document.querySelector('.dunia')) return;
    try { bukaDunia(T); }
    catch (e) { console.error(e); pesan.textContent = '❌ Perangkat ini tidak bisa menampilkan 3D.'; }
  }

  function bukaDunia(T) {
    const mesin = new T.WebGLRenderer({ antialias: true }); // gagal di sini kalau WebGL tidak ada
    mesin.setPixelRatio(Math.min(devicePixelRatio, 2));
    mesin.domElement.className = 'arena'; // jangan ikut dimiringkan CSS mode 3D
    const info = el('div', { className: 'dunia-info' });
    const ucapan = el('div', { className: 'dunia-ucapan' });
    const layarDunia = el('div', { className: 'dunia' }, mesin.domElement, info, ucapan);
    document.body.append(layarDunia);
    let level = 1, tempat = 'kota', warnaBaju = 0, nama = 'Kamu';
    try {
      level = Math.min(LEVEL_MAKS, Math.max(1, Number(localStorage.getItem('level-dunia')) || 1));
      warnaBaju = Number(localStorage.getItem('baju-dunia')) || 0;
      nama = localStorage.getItem('pemain') || nama;
    } catch {}
    const BAJU = ['#14b8a6', '#ef4444', '#3b82f6', '#a855f7', '#f97316', '#111827'];

    const dunia = new T.Scene();
    dunia.background = new T.Color('#7dd3fc');
    dunia.fog = new T.Fog('#7dd3fc', 35, 90);
    dunia.add(new T.HemisphereLight('#ffffff', '#64748b', 2));
    const matahari = new T.DirectionalLight('#ffffff', 1.5);
    matahari.position.set(8, 20, 10);
    dunia.add(matahari);
    const kamera = new T.PerspectiveCamera(65, 1, 0.1, 200);

    const kubus = (l, t, p, warna, induk = dunia) => {
      const m = new T.Mesh(new T.BoxGeometry(l, t, p), new T.MeshLambertMaterial({ color: warna }));
      induk.add(m);
      return m;
    };
    const lantai = kubus(200, 1, 400, '#f97316'); // lava
    lantai.position.set(0, -8, -150);

    // Tulisan yang melayang (nama pemain, papan petunjuk).
    function tulisan(teks, induk, x, y, z, besar = 1) {
      const c = el('canvas', { width: 512, height: 96 }), g = c.getContext('2d');
      g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = '#000'; g.strokeText(teks, 256, 48, 500);
      g.fillStyle = '#fff'; g.fillText(teks, 256, 48, 500);
      const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c) }));
      s.scale.set(3.2 * besar, 0.6 * besar, 1);
      s.position.set(x, y, z);
      induk.add(s);
    }

    // Orang balok: dipakai untuk pemain dan warga.
    function buatOrang(baju, namanya) {
      const badan = new T.Group();
      dunia.add(badan);
      const bagian = (l, t, p, warna, x, y, z = 0) => { const m = kubus(l, t, p, warna, badan); m.position.set(x, y, z); return m; };
      const dada = bagian(0.7, 0.7, 0.4, baju, 0, 0.95);
      bagian(0.55, 0.5, 0.5, '#fcd9a8', 0, 1.55);
      bagian(0.6, 0.15, 0.55, '#7c3aed', 0, 1.85); // topi
      bagian(0.08, 0.08, 0.02, '#111827', -0.12, 1.6, -0.26);
      bagian(0.08, 0.08, 0.02, '#111827', 0.12, 1.6, -0.26);
      const kaki = [-0.18, 0.18].map(x => bagian(0.3, 0.6, 0.35, '#1e3a8a', x, 0.3));
      const tangan = [-0.47, 0.47].map(x => bagian(0.2, 0.65, 0.3, '#fcd9a8', x, 0.95));
      tulisan(namanya, badan, 0, 2.35, 0, 0.8);
      return { badan, dada, kaki, tangan };
    }
    function ayunkan(o, ayun, lompat) {
      o.kaki.forEach((k, i) => { k.rotation.x = i ? ayun : -ayun; });
      o.tangan.forEach((k, i) => { k.rotation.x = lompat ? -2.6 : (i ? -ayun : ayun); });
    }
    const saya = buatOrang(BAJU[warnaBaju % BAJU.length], nama);
    const warga = WARGA.map(w => ({ ...w, o: buatOrang(w.baju, w.nama) }));

    let alas, koin, pemain, titikAman, jumlahKoin, jatuh, waktu, selesai;
    let peta = new T.Group();
    function buang(grup) {
      dunia.remove(grup);
      grup.traverse(m => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); });
    }
    // tujuan = 'kota' atau 'rintangan'
    function muat(tujuan = tempat) {
      tempat = tujuan;
      const diKota = tempat === 'kota';
      buang(peta);
      peta = new T.Group();
      dunia.add(peta);
      alas = diKota ? buatKota() : buatLevel(level);
      koin = [];
      const koinBaru = (x, y, z, b) => {
        const m = kubus(0.5, 0.5, 0.15, '#fde047', peta);
        m.position.set(x, y, z);
        koin.push({ m, alas: b });
      };
      for (const b of alas) {
        b.t ??= 1;
        b.m = kubus(b.l, b.t, b.p, b.warna, peta);
        b.m.position.set(b.x, b.y - b.t / 2, b.z);
        if (b.pohon) kubus(2.8, 2.2, 2.8, '#15803d', peta).position.set(b.x, b.y + 1, b.z);
        if (b.koin) koinBaru(b.x, b.y + 1, b.z, b);
      }
      if (diKota) {
        for (const c of KOIN_KOTA) koinBaru(...c);
        const jalan = (l, p, x, z) => kubus(l, 0.02, p, '#9ca3af', peta).position.set(x, 0.01, z);
        jalan(4, 42, 0, 2); jalan(36, 3, 0, -2);
        for (const x of [-2, 2]) kubus(0.8, 4, 0.8, '#7c3aed', peta).position.set(x, 2, -18);
        kubus(4.8, 0.8, 0.8, '#7c3aed', peta).position.set(0, 4.4, -18);
        const kabut = kubus(3.2, 4, 0.2, '#c084fc', peta);
        kabut.position.set(0, 2, -18);
        kabut.material.transparent = true; kabut.material.opacity = 0.55;
        tulisan('🏁 GERBANG RINTANGAN', peta, 0, 5.6, -18, 2);
      }
      for (const w of warga) w.o.badan.visible = diKota;
      jumlahKoin = 0; jatuh = 0; waktu = 0; selesai = false;
      titikAman = diKota ? { x: 0, y: 0, z: 8 } : alas[0];
      lanjut.hidden = true;
      ucapan.textContent = '';
      pesan.textContent = diKota ? 'Menjelajahi kota balok...' : `Bermain level ${level}...`;
      sudut = 0;
      hidup();
    }
    function hidup() {
      pemain = { x: titikAman.x, y: titikAman.y, z: titikAman.z, vy: 0, injak: titikAman, hadap: 0 };
    }

    // Satu langkah fisika. (ax, az) = arah gerak di dunia, lompat = benar/salah.
    function langkah(dt, ax, az, lompat) {
      waktu += dt;
      for (const b of alas) {
        if (!b.gerak) continue;
        const x = b.gerak.pusat + Math.sin(waktu * b.gerak.laju) * b.gerak.jauh;
        if (pemain.injak === b) pemain.x += x - b.x; // ikut terbawa
        b.x = b.m.position.x = x;
      }
      if (selesai) return;
      const panjang = Math.hypot(ax, az);
      if (panjang) {
        ax /= panjang; az /= panjang;
        pemain.hadap = Math.atan2(-ax, -az);
      }
      if (lompat && pemain.injak) { pemain.vy = 11; pemain.injak = null; }
      pemain.vy -= 30 * dt;
      const kena = () => alas.find(b => Math.abs(pemain.x - b.x) < b.l / 2 + 0.3 && Math.abs(pemain.z - b.z) < b.p / 2 + 0.3
        && pemain.y < b.y - 0.01 && pemain.y + 1.8 > b.y - b.t);
      // Gerak per sumbu supaya tidak menembus sisi balok.
      for (const [sumbu, arah] of [['x', ax], ['z', az]]) {
        pemain[sumbu] += arah * 7 * dt;
        const halang = kena();
        if (!halang) continue;
        const tinggiLama = pemain.y;
        if (pemain.injak && halang.y - pemain.y <= 0.5) pemain.y = halang.y; // naik undakan kecil
        if (kena()) { pemain.y = tinggiLama; pemain[sumbu] -= arah * 7 * dt; }
      }
      pemain.y += pemain.vy * dt;
      const b = kena();
      pemain.injak = null;
      if (b) {
        if (pemain.vy <= 0) {
          pemain.y = b.y; pemain.injak = b;
          if (b.lontar) { pemain.vy = 20; pemain.injak = null; return; }
          if (b.cek) titikAman = b;
          if (b.akhir) tamat();
        } else pemain.y = b.y - b.t - 1.8; // kepala terbentur
        pemain.vy = 0;
      }
      for (const k of koin) {
        if (k.alas) k.m.position.x = k.alas.x;
        const p = k.m.position;
        if (k.m.visible && Math.hypot(pemain.x - p.x, pemain.y + 1 - p.y, pemain.z - p.z) < 1.1) { k.m.visible = false; jumlahKoin++; }
      }
      if (pemain.y < -7) { jatuh++; hidup(); }
      if (tempat === 'kota' && Math.abs(pemain.x) < 1.6 && Math.abs(pemain.z + 18) < 0.5 && pemain.y < 3) muat('rintangan');
    }

    const lanjut = el('button', { style: 'left:50%;top:45%;transform:translate(-50%,-50%);font-size:1.3rem', hidden: true, onclick: () => {
      level = level % LEVEL_MAKS + 1;
      simpan('level-dunia', level);
      muat();
    } });
    function simpan(kunci, nilai) { try { localStorage.setItem(kunci, nilai); } catch {} }
    function tamat() {
      selesai = true;
      lanjut.textContent = level < LEVEL_MAKS ? `🎉 Level ${level} selesai! Lanjut ▶️` : '🏆 Tamat! Main lagi dari level 1';
      lanjut.hidden = false;
      pesan.textContent = `🎉 Berhasil! Level ${level} selesai`;
    }

    // Menu ☰ khusus di dalam dunia.
    const panel = el('div', { className: 'dunia-panel', hidden: true });
    function bukaPanel(tampil) {
      tekan.clear();
      panel.hidden = !tampil;
      if (!tampil) return;
      const pilihanMenu = (teks, aksi, kelas = '') => el('button', { className: kelas, onclick: () => { bukaPanel(false); aksi(); } }, teks);
      panel.replaceChildren(el('h2', {}, '🧱 Menu Dunia Balok'),
        pilihanMenu('▶️ Lanjutkan', () => {}),
        pilihanMenu('🔁 Ulang dari titik simpan', hidup),
        pilihanMenu('👕 Ganti warna baju', () => {
          warnaBaju = (warnaBaju + 1) % BAJU.length;
          saya.dada.material.color.set(BAJU[warnaBaju]);
          simpan('baju-dunia', warnaBaju);
          bukaPanel(true);
        }),
        tempat === 'kota' ? pilihanMenu(`🏁 Main Rintangan (level ${level})`, () => muat('rintangan')) : pilihanMenu('🏙️ Kembali ke Kota', () => muat('kota')),
        pilihanMenu('⏮️ Rintangan dari level 1', () => { level = 1; simpan('level-dunia', level); muat('rintangan'); }),
        pilihanMenu('🚪 Keluar dari Dunia Balok', () => { tutup(); menu(); }, 'keluar'));
    }

    // Kendali: keyboard, tombol layar, dan mouse/jari untuk memutar kamera.
    const tekan = new Set();
    let sudut = 0, miring = 0.45, jauh = 8, seret = null;
    const KUNCI = { KeyW: 'maju', ArrowUp: 'maju', KeyS: 'mundur', ArrowDown: 'mundur', KeyA: 'kiri', ArrowLeft: 'kiri', KeyD: 'kanan', ArrowRight: 'kanan', Space: 'lompat' };
    const turun = e => { if (e.code === 'Escape') return bukaPanel(panel.hidden); if (KUNCI[e.code]) { e.preventDefault(); tekan.add(KUNCI[e.code]); } };
    const naik = e => tekan.delete(KUNCI[e.code]);
    const lepas = () => { tekan.clear(); seret = null; };
    addEventListener('keydown', turun);
    addEventListener('keyup', naik);
    addEventListener('blur', lepas);
    const tahan = (nama, teks, kelas, gaya) => {
      const t = el('button', { className: kelas, ariaLabel: nama, style: gaya || '' }, teks);
      t.onpointerdown = e => { e.preventDefault(); t.setPointerCapture(e.pointerId); tekan.add(nama); };
      t.onpointerup = t.onpointercancel = () => tekan.delete(nama);
      t.oncontextmenu = e => e.preventDefault();
      return t;
    };
    layarDunia.append(
      el('button', { className: 'dunia-menu', ariaLabel: 'Menu Dunia Balok', onclick: () => bukaPanel(panel.hidden) }, '☰'),
      tahan('maju', '⬆️', 'arahan', 'left:4.6rem;bottom:8.4rem'), tahan('kiri', '⬅️', 'arahan', 'left:.8rem;bottom:4.6rem'),
      tahan('kanan', '➡️', 'arahan', 'left:8.4rem;bottom:4.6rem'), tahan('mundur', '⬇️', 'arahan', 'left:4.6rem;bottom:.8rem'),
      tahan('lompat', 'Lompat', 'lompat'), lanjut, panel);
    // Tombol ☰ harus tetap bisa ditekan saat panel terbuka.
    layarDunia.append(layarDunia.querySelector('.dunia-menu'));
    const kanvas = mesin.domElement;
    kanvas.oncontextmenu = e => e.preventDefault();
    kanvas.onpointerdown = e => { seret = { id: e.pointerId, x: e.clientX, y: e.clientY }; kanvas.setPointerCapture(e.pointerId); };
    kanvas.onpointermove = e => {
      if (seret?.id !== e.pointerId) return;
      sudut -= (e.clientX - seret.x) * 0.008;
      miring = Math.max(-0.1, Math.min(1.4, miring + (e.clientY - seret.y) * 0.006));
      seret.x = e.clientX; seret.y = e.clientY;
    };
    kanvas.onpointerup = kanvas.onpointercancel = () => { seret = null; };
    kanvas.onwheel = e => { e.preventDefault(); jauh = Math.max(4, Math.min(20, jauh + e.deltaY * 0.01)); };

    let terakhir = performance.now(), hidupTerus = true;
    function putar(kini) {
      if (!hidupTerus) return;
      if (!area.isConnected) return tutup();
      let sisa = Math.min(0.1, (kini - terakhir) / 1000);
      terakhir = kini;
      // Arah maju mengikuti arah kamera.
      const depan = (tekan.has('maju') ? 1 : 0) - (tekan.has('mundur') ? 1 : 0);
      const samping = (tekan.has('kanan') ? 1 : 0) - (tekan.has('kiri') ? 1 : 0);
      const ax = -Math.sin(sudut) * depan + Math.cos(sudut) * samping;
      const az = -Math.cos(sudut) * depan - Math.sin(sudut) * samping;
      if (!panel.hidden) sisa = 0; // jeda selama menu terbuka
      for (; sisa > 0; sisa -= 1 / 120) langkah(Math.min(sisa, 1 / 120), ax, az, tekan.has('lompat'));

      saya.badan.position.set(pemain.x, pemain.y, pemain.z);
      saya.badan.rotation.y = pemain.hadap;
      ayunkan(saya, (ax || az) && pemain.injak ? Math.sin(waktu * 14) * 0.7 : 0, !pemain.injak);
      for (const k of koin) k.m.rotation.y += 0.05;
      if (tempat === 'kota') {
        let bicara = '';
        warga.forEach((w, i) => {
          const dekat = Math.hypot(pemain.x - w.o.badan.position.x, pemain.z - w.o.badan.position.z) < 3;
          if (dekat) bicara = `${w.nama}: ${w.ucap}`;
          const a = waktu * 0.5 + i * 2;
          if (!dekat) { // warga berhenti kalau diajak bicara
            w.o.badan.position.set(w.x + Math.cos(a) * 2, 0, w.z + Math.sin(a) * 2);
            w.o.badan.rotation.y = Math.PI - a;
          }
          ayunkan(w.o, dekat ? 0 : Math.sin(waktu * 7) * 0.5);
        });
        if (ucapan.textContent !== bicara) ucapan.textContent = bicara;
      }

      const l = layarDunia.clientWidth, t = layarDunia.clientHeight;
      if (kanvas.width !== Math.floor(l * mesin.getPixelRatio()) || kanvas.height !== Math.floor(t * mesin.getPixelRatio())) {
        mesin.setSize(l, t, false);
        kamera.aspect = l / t;
        kamera.updateProjectionMatrix();
      }
      kamera.position.set(pemain.x + Math.sin(sudut) * Math.cos(miring) * jauh, pemain.y + 1.2 + Math.sin(miring) * jauh, pemain.z + Math.cos(sudut) * Math.cos(miring) * jauh);
      kamera.lookAt(pemain.x, pemain.y + 1.2, pemain.z);
      info.textContent = `${tempat === 'kota' ? '🏙️ Kota' : 'Level ' + level} · 🪙 ${jumlahKoin}/${koin.length} · Jatuh ${jatuh}`;
      mesin.render(dunia, kamera);
      requestAnimationFrame(putar);
    }
    function tutup() {
      if (!hidupTerus) return;
      hidupTerus = false;
      removeEventListener('keydown', turun);
      removeEventListener('keyup', naik);
      removeEventListener('blur', lepas);
      mesin.dispose();
      mesin.forceContextLoss();
      layarDunia.remove();
      if (!selesai && area.isConnected) pesan.textContent = 'Kamu sudah keluar dari Dunia Balok.';
    }

    muat('kota');
    window.ujiDunia = { langkah, muat, keadaan: () => ({ pemain, alas, selesai, jatuh, tempat, jumlahKoin }), atur: n => { level = n; muat('rintangan'); } }; // untuk pengujian
    requestAnimationFrame(putar);
  }
}

tambahGame('dunia', '🧱 Dunia Balok', ['Jelajahi kota balok: naik atap, kumpulkan koin, ajak warga bicara.', 'Masuk gerbang ungu untuk main lompat rintangan.',
  'Komputer: WASD atau tombol panah untuk jalan, Spasi untuk lompat, geser mouse untuk memutar kamera.', 'Keluar lewat tombol ☰ di dalam Dunia Balok.'], mainDunia, aturan(/Berhasil/, 'hitung', 'level selesai'));

const masukDunia = () => { bukaLaci(false); buka('dunia'); };

// Tombol besar di daftar game mode 3D.
const menuSebelumDunia = menu;
menu = () => {
  menuSebelumDunia();
  for (const b of layar.querySelectorAll('.menu button')) if (b.textContent === GAME.dunia.judul) b.remove();
  if (mode3D) layar.prepend(el('button', { className: 'tombol-dunia', onclick: masukDunia }, '🧱 Main di Mode Dunia Balok'));
};
kembali.onclick = menu;

// Tombol di laci ☰ menu utama.
const pilihanSebelumDunia = layarPilihan;
layarPilihan = () => {
  pilihanSebelumDunia();
  laci.append(el('button', { className: 'pilihan', onclick: masukDunia }, '🧱 Main di Mode Dunia Balok'));
};
menu();