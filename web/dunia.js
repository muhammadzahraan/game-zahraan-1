'use strict';
// Dunia Balok: game lompat rintangan 3D (gaya Roblox). Dimuat paling akhir.

const URL_THREE = window.URL_THREE || 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const LEVEL_MAKS = 10;

document.head.append(el('style', {}, `
.dunia { position: fixed; inset: 0; z-index: 100; background: #7dd3fc; touch-action: none; user-select: none; -webkit-user-select: none; }
.dunia canvas { display: block; width: 100%; height: 100%; }
.dunia button { position: absolute; margin: 0; touch-action: none; }
.dunia-info { position: absolute; top: .5rem; left: .5rem; right: 7rem; background: #0009; color: #fff; border-radius: .8rem; padding: .4rem .7rem; font-weight: 700; }
.dunia-tutup { top: .5rem; right: .5rem; }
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

function mainDunia(area) {
  let level = 1;
  try { level = Math.min(LEVEL_MAKS, Math.max(1, Number(localStorage.getItem('level-dunia')) || 1)); } catch {}
  const pesan = kotakPesan();
  const nomor = pilih('Level', [...Array(LEVEL_MAKS).keys()].map(i => [i + 1, 'Level ' + (i + 1)]), () => { level = +nomor.value; });
  nomor.value = level;
  const tombol = el('button', { className: 'tombol-dunia', onclick: mulai }, '▶️ Masuk ke Dunia');
  area.append(pesan, nomor, tombol);
  pesan.textContent = 'Pilih level, lalu masuk.';

  async function mulai() {
    tombol.disabled = true;
    pesan.textContent = 'Memuat dunia 3D...';
    let T;
    try { T = await import(URL_THREE); }
    catch { pesan.textContent = '❌ Gagal memuat. Cek koneksi internet, lalu muat ulang halaman.'; tombol.disabled = false; return; }
    tombol.disabled = false;
    if (!area.isConnected) return;
    try { bukaDunia(T); }
    catch (e) { console.error(e); pesan.textContent = '❌ Perangkat ini tidak bisa menampilkan 3D.'; }
  }

  function bukaDunia(T) {
    const mesin = new T.WebGLRenderer({ antialias: true }); // gagal di sini kalau WebGL tidak ada
    mesin.setPixelRatio(Math.min(devicePixelRatio, 2));
    mesin.domElement.className = 'arena'; // jangan ikut dimiringkan CSS mode 3D
    const info = el('div', { className: 'dunia-info' });
    const layarDunia = el('div', { className: 'dunia' }, mesin.domElement, info);
    document.body.append(layarDunia);
    pesan.textContent = `Bermain level ${level}...`;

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

    // Karakter balok.
    const badan = new T.Group();
    dunia.add(badan);
    const bagian = (l, t, p, warna, x, y, z = 0) => { const m = kubus(l, t, p, warna, badan); m.position.set(x, y, z); return m; };
    bagian(0.7, 0.7, 0.4, '#14b8a6', 0, 0.95);
    bagian(0.55, 0.5, 0.5, '#fcd9a8', 0, 1.55);
    bagian(0.6, 0.15, 0.55, '#7c3aed', 0, 1.85); // topi
    bagian(0.08, 0.08, 0.02, '#111827', -0.12, 1.6, -0.26);
    bagian(0.08, 0.08, 0.02, '#111827', 0.12, 1.6, -0.26);
    const kaki = [-0.18, 0.18].map(x => bagian(0.3, 0.6, 0.35, '#1e3a8a', x, 0.3));
    const tangan = [-0.47, 0.47].map(x => bagian(0.2, 0.65, 0.3, '#fcd9a8', x, 0.95));

    let alas, koin, pemain, titikAman, jumlahKoin, jatuh, waktu, selesai;
    const benda = [];
    function muat() {
      for (const m of benda.splice(0)) { dunia.remove(m); m.geometry.dispose(); m.material.dispose(); }
      alas = buatLevel(level);
      koin = [];
      for (const b of alas) {
        b.m = kubus(b.l, 1, b.p, b.warna);
        b.m.position.set(b.x, b.y - 0.5, b.z);
        benda.push(b.m);
        if (b.koin) {
          const k = kubus(0.5, 0.5, 0.15, '#fde047');
          k.position.set(b.x, b.y + 1, b.z);
          benda.push(k);
          koin.push({ m: k, alas: b });
        }
      }
      jumlahKoin = 0; jatuh = 0; waktu = 0; selesai = false;
      titikAman = alas[0];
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
        && pemain.y < b.y - 0.01 && pemain.y + 1.8 > b.y - 1);
      // Gerak per sumbu supaya tidak menembus sisi balok.
      for (const [sumbu, arah] of [['x', ax], ['z', az]]) {
        pemain[sumbu] += arah * 7 * dt;
        if (kena()) pemain[sumbu] -= arah * 7 * dt;
      }
      pemain.y += pemain.vy * dt;
      const b = kena();
      pemain.injak = null;
      if (b) {
        if (pemain.vy <= 0) {
          pemain.y = b.y; pemain.injak = b;
          if (b.cek) titikAman = b;
          if (b.akhir) tamat();
        } else pemain.y = b.y - 2.8; // kepala terbentur
        pemain.vy = 0;
      }
      for (const k of koin) {
        k.m.position.x = k.alas.x;
        if (k.m.visible && Math.hypot(pemain.x - k.alas.x, pemain.y + 1 - k.m.position.y, pemain.z - k.alas.z) < 1) { k.m.visible = false; jumlahKoin++; }
      }
      if (pemain.y < -7) { jatuh++; hidup(); }
    }

    const lanjut = el('button', { style: 'left:50%;top:45%;transform:translate(-50%,-50%);font-size:1.3rem', hidden: true, onclick: () => {
      level = level % LEVEL_MAKS + 1;
      nomor.value = level;
      simpanLevel();
      lanjut.hidden = true;
      pesan.textContent = `Bermain level ${level}...`;
      muat();
    } });
    function simpanLevel() { try { localStorage.setItem('level-dunia', level); } catch {} }
    function tamat() {
      selesai = true;
      lanjut.textContent = level < LEVEL_MAKS ? `🎉 Level ${level} selesai! Lanjut ▶️` : '🏆 Tamat! Main lagi dari level 1';
      lanjut.hidden = false;
      pesan.textContent = `🎉 Berhasil! Level ${level} selesai`;
    }

    // Kendali: keyboard, tombol layar, dan mouse/jari untuk memutar kamera.
    const tekan = new Set();
    let sudut = 0, miring = 0.45, jauh = 8, seret = null;
    const KUNCI = { KeyW: 'maju', ArrowUp: 'maju', KeyS: 'mundur', ArrowDown: 'mundur', KeyA: 'kiri', ArrowLeft: 'kiri', KeyD: 'kanan', ArrowRight: 'kanan', Space: 'lompat' };
    const turun = e => { if (e.code === 'Escape') return tutup(); if (KUNCI[e.code]) { e.preventDefault(); tekan.add(KUNCI[e.code]); } };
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
      el('button', { className: 'dunia-tutup', onclick: () => tutup() }, '✖ Keluar'),
      tahan('maju', '⬆️', 'arahan', 'left:4.6rem;bottom:8.4rem'), tahan('kiri', '⬅️', 'arahan', 'left:.8rem;bottom:4.6rem'),
      tahan('kanan', '➡️', 'arahan', 'left:8.4rem;bottom:4.6rem'), tahan('mundur', '⬇️', 'arahan', 'left:4.6rem;bottom:.8rem'),
      tahan('lompat', 'Lompat', 'lompat'), lanjut);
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
      for (; sisa > 0; sisa -= 1 / 120) langkah(Math.min(sisa, 1 / 120), ax, az, tekan.has('lompat'));

      badan.position.set(pemain.x, pemain.y, pemain.z);
      badan.rotation.y = pemain.hadap;
      const ayun = (ax || az) && pemain.injak ? Math.sin(waktu * 14) * 0.7 : 0;
      kaki.forEach((k, i) => { k.rotation.x = i ? ayun : -ayun; });
      tangan.forEach((k, i) => { k.rotation.x = pemain.injak ? (i ? -ayun : ayun) : -2.6; });
      for (const k of koin) k.m.rotation.y += 0.05;

      const l = layarDunia.clientWidth, t = layarDunia.clientHeight;
      if (kanvas.width !== Math.floor(l * mesin.getPixelRatio()) || kanvas.height !== Math.floor(t * mesin.getPixelRatio())) {
        mesin.setSize(l, t, false);
        kamera.aspect = l / t;
        kamera.updateProjectionMatrix();
      }
      kamera.position.set(pemain.x + Math.sin(sudut) * Math.cos(miring) * jauh, pemain.y + 1.2 + Math.sin(miring) * jauh, pemain.z + Math.cos(sudut) * Math.cos(miring) * jauh);
      kamera.lookAt(pemain.x, pemain.y + 1.2, pemain.z);
      info.textContent = `Level ${level} · 🪙 ${jumlahKoin}/${koin.length} · Jatuh ${jatuh}`;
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
      if (!selesai && area.isConnected) pesan.textContent = 'Pilih level, lalu masuk.';
    }

    muat();
    window.ujiDunia = { langkah, keadaan: () => ({ pemain, alas, selesai, jatuh }) }; // untuk pengujian
    requestAnimationFrame(putar);
  }
}

tambahGame('dunia', '🧱 Dunia Balok', ['Lompati balok sampai balok emas di ujung.', 'Komputer: WASD atau tombol panah untuk jalan, Spasi untuk lompat.',
  'Geser mouse untuk memutar kamera, roda mouse untuk zoom.', 'Balok hijau adalah titik simpan kalau kamu jatuh.'], mainDunia, aturan(/Berhasil/, 'hitung', 'level selesai'));

// Dunia Balok hanya muncul di mode 3D, sebagai tombol besar di atas daftar.
const menuSebelumDunia = menu;
menu = () => {
  menuSebelumDunia();
  for (const b of layar.querySelectorAll('.menu button')) if (b.textContent === GAME.dunia.judul) b.remove();
  if (mode3D) layar.prepend(el('button', { className: 'tombol-dunia', onclick: () => buka('dunia') }, '🧱 Main ala Roblox: Dunia Balok'));
};
kembali.onclick = menu;
menu();