'use strict';
// Menu Dunia Balok + 3 game: Curi Telur, Lantai Hilang, Hujan Meteor. Dimuat setelah dunia.js.

document.head.append(el('style', {}, `
.hub { position: fixed; inset: 0; z-index: 90; overflow-y: auto; background: #111827; color: #fff; text-align: left; }
.hub-atas { position: sticky; top: 0; display: flex; align-items: center; gap: .7rem; padding: .6rem; background: #1f2937; }
.hub-atas button { margin: 0; }
.hub-atas b { flex: 1; font-size: 1.2rem; }
.hub h3 { margin: .8rem; }
.hub-kisi { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: .8rem; padding: 0 .8rem 2rem; max-width: 900px; margin: 0 auto; }
.hub .kartu { margin: 0; padding: 0; overflow: hidden; border-radius: .9rem; background: #374151; color: #fff; text-align: left; }
.kartu .gambar { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; font-size: 4rem; }
.kartu strong, .kartu small { display: block; padding: .2rem .6rem; }
.kartu small { opacity: .75; padding-bottom: .6rem; }
.hub-samping { position: fixed; inset: 0; background: #000a; }
.hub-samping[hidden] { display: none; }
.hub-samping div { width: min(80%, 300px); height: 100%; background: #1f2937; padding: 1rem; display: flex; flex-direction: column; gap: .6rem; }
.dunia .kunci { right: 1rem; bottom: 8rem; }
`));

const DAFTAR_GAME = [
  ['telur', '🥚', 'Curi Telur', 'Beli, simpan, dan curi telur', '#f59e0b,#b45309'],
  ['lantai', '🧊', 'Lantai Hilang', 'Jangan sampai jatuh', '#38bdf8,#1d4ed8'],
  ['meteor', '☄️', 'Hujan Meteor', 'Bertahan 60 detik', '#f87171,#7f1d1d'],
  ['kota', '🏙️', 'Kota Balok', 'Bareng teman + chat', '#4ade80,#15803d'],
  ['rintangan', '🏁', 'Rintangan Lava', '10 level lompatan', '#c084fc,#6b21a8'],
];

let dariHub = false, layarHub = null;

const profilDunia = () => {
  const p = { nama: '', kelamin: 'L', baju: 0, kode: 'utama' };
  try { Object.assign(p, JSON.parse(localStorage.getItem('profil-dunia'))); } catch {}
  p.nama ||= pemain || 'Kamu';
  return p;
};

function tutupHub() {
  layarHub?.remove();
  layarHub = null;
}

function bukaHub() {
  bukaLaci(false);
  tutupHub();
  dariHub = false;
  const sapa = el('b', {}, '🧱 Dunia Balok');
  const nama = el('span', {}, '👤 ' + profilDunia().nama);
  const samping = el('div', { className: 'hub-samping', hidden: true, onclick: e => { if (e.target === samping) samping.hidden = true; } },
    el('div', {}, el('h2', {}, 'Menu'),
      el('button', { onclick: () => {
        const p = profilDunia();
        const baru = prompt('Nama baru (maks. 16 huruf):', p.nama)?.trim().slice(0, 16);
        if (!baru) return;
        p.nama = baru;
        try { localStorage.setItem('profil-dunia', JSON.stringify(p)); } catch {}
        nama.textContent = '👤 ' + baru;
        samping.hidden = true;
      } }, '✏️ Ganti nama'),
      el('button', { onclick: () => { tutupHub(); menu(); } }, '🚪 Keluar dari Dunia Balok')));
  layarHub = el('div', { className: 'hub' },
    el('div', { className: 'hub-atas' }, el('button', { ariaLabel: 'Menu', onclick: () => { samping.hidden = false; } }, '☰'), sapa, nama),
    el('h3', {}, '🔥 Pilih game'),
    el('div', { className: 'hub-kisi' }, ...DAFTAR_GAME.map(([id, ikon, judul, isi, warna]) =>
      el('button', { className: 'kartu', onclick: () => pilihGame(id) },
        el('span', { className: 'gambar', style: `background:linear-gradient(150deg,${warna})` }, ikon), el('strong', {}, judul), el('small', {}, isi)))),
    samping);
  document.body.append(layarHub);
}

async function pilihGame(id) {
  if (id === 'kota' || id === 'rintangan') {
    // Kota dan rintangan memakai dunia.js.
    tutupHub();
    buka('dunia');
    dariHub = true;
    if (id === 'rintangan') {
      window.ujiDunia = null;
      layar.querySelector('.tombol-dunia').click();
      let coba = 0;
      const tunggu = setInterval(() => {
        if (window.ujiDunia) window.ujiDunia.muat('rintangan');
        if (window.ujiDunia || ++coba > 100) clearInterval(tunggu);
      }, 200);
    }
    return;
  }
  try { main3D(await import(URL_THREE), id); }
  catch (e) { console.error(e); alert('Gagal memuat 3D. Cek koneksi internet.'); }
}

// Mesin bersama untuk 3 game baru.
function main3D(T, id) {
  if (document.querySelector('.dunia')) return;
  const mesin = new T.WebGLRenderer({ antialias: true });
  mesin.setPixelRatio(Math.min(devicePixelRatio, 2));
  const kanvas = mesin.domElement;
  kanvas.className = 'arena';
  const info = el('div', { className: 'dunia-info' }), ucapan = el('div', { className: 'dunia-ucapan' });
  const akar = el('div', { className: 'dunia' }, kanvas, info, ucapan);
  document.body.append(akar);

  const dunia = new T.Scene();
  dunia.background = new T.Color('#7dd3fc');
  dunia.add(new T.HemisphereLight('#ffffff', '#64748b', 2.2));
  const kamera = new T.PerspectiveCamera(65, 1, 0.1, 200);
  const benda = (bentuk, warna, x, y, z, induk = dunia) => {
    const m = new T.Mesh(bentuk, new T.MeshLambertMaterial({ color: warna }));
    m.position.set(x, y, z);
    induk.add(m);
    return m;
  };
  const kubus = (l, t, p, warna, x, y, z, induk) => benda(new T.BoxGeometry(l, t, p), warna, x, y, z, induk);
  const profil = profilDunia();

  function orang(baju, kelamin, x, z) {
    const g = new T.Group();
    dunia.add(g);
    kubus(0.7, 0.7, 0.4, baju, 0, 0.95, 0, g);
    kubus(0.55, 0.5, 0.5, '#fcd9a8', 0, 1.55, 0, g);
    if (kelamin === 'P') kubus(0.66, 0.8, 0.2, '#78350f', 0, 1.5, 0.28, g);
    else kubus(0.6, 0.15, 0.6, '#1f2937', 0, 1.85, 0, g);
    for (const s of [-0.12, 0.12]) kubus(0.08, 0.08, 0.02, '#111827', s, 1.6, -0.26, g);
    for (const s of [-0.18, 0.18]) kubus(0.3, 0.6, 0.35, '#1e3a8a', s, 0.3, 0, g);
    for (const s of [-0.47, 0.47]) kubus(0.2, 0.65, 0.3, '#fcd9a8', s, 0.95, 0, g);
    return { g, x, y: 0, z, vy: 0 };
  }
  // Gerakkan orang ke arah (ax, az). lantaiDi(x, z) = true kalau ada pijakan.
  function gerak(o, ax, az, laju, dt, lantaiDi, lompat) {
    const p = Math.hypot(ax, az);
    if (p > 0.05) {
      o.x += ax / p * laju * dt;
      o.z += az / p * laju * dt;
      o.g.rotation.y = Math.atan2(-ax, -az);
    }
    const diTanah = o.y === 0 && lantaiDi(o.x, o.z);
    if (lompat && diTanah) o.vy = 10;
    o.vy -= 30 * dt;
    const lama = o.y;
    o.y += o.vy * dt;
    if (o.y <= 0 && lama >= 0 && lantaiDi(o.x, o.z)) { o.y = 0; o.vy = 0; }
    o.g.position.set(o.x, o.y, o.z);
  }
  const jarak = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  const saya = orang(BAJU[profil.baju % BAJU.length], profil.kelamin, 0, 8);
  let selesai = '', tombolKhusus = null, pesanSampai = 0, waktu = 0;
  const kabar = teks => { ucapan.textContent = teks; pesanSampai = waktu + 2.5; };

  // ===== Aturan tiap game: mengembalikan fungsi update(dt, ax, az, lompat) =====
  const GAME3 = { telur: curiTelur, lantai: lantaiHilang, meteor: hujanMeteor };

  function curiTelur() {
    const rata = (x, z) => Math.abs(x) < 20 && Math.abs(z) < 20;
    kubus(40, 1, 40, '#4ade80', 0, -0.5, 0);
    // [nama, warna, harga beli, koin per detik, detik menetas, nama hewan, peluang muncul (%)]
    const JENIS = [
      ['Biasa', '#f8fafc', 10, 1, 10, 'Ayam', 46],
      ['Emas', '#facc15', 60, 5, 20, 'Bebek Emas', 22],
      ['Pelangi', '#e879f9', 250, 20, 30, 'Naga', 14],
      ['Epik', '#22c55e', 700, 45, 40, 'Merak', 8],
      ['Legendaris', '#f97316', 2000, 130, 50, 'Phoenix', 5],
      ['Mitos', '#ef4444', 5000, 300, 60, 'Griffin', 3],
      ['Rahasia', '#1f2937', 12000, 700, 75, 'Naga Bayangan', 1.5],
      ['Dewa', '#22d3ee', 30000, 1800, 90, 'Naga Dewa', 0.5],
    ];
    const UNTUNG_JUAL = 10; // harga jual = harga beli + angka ini
    const hargaJual = t => JENIS[t.jenis][2] + UNTUNG_JUAL;
    const basis = [[0, 13, '#3b82f6'], [-13, 0, '#ef4444'], [13, 0, '#a855f7'], [0, -13, '#f97316']].map(([x, z, warna]) => {
      kubus(8, 0.05, 6, warna, x, 0.03, z);
      const kubah = kubus(8.4, 2.5, 6.4, '#38bdf8', x, 1.25, z);
      kubah.material.transparent = true; kubah.material.opacity = 0.35; kubah.visible = false;
      return { x, z, warna, kubah, kunci: 0, jeda: 0 };
    });
    kubus(9, 0.05, 3, '#64748b', 0, 0.04, 0); // meja toko telur
    const telur = [], isiUlang = [];
    // Angka dan tulisan yang melayang di atas telur.
    function papan(teks, lebar = 128) {
      const c = el('canvas', { width: lebar, height: 64 }), x = c.getContext('2d');
      x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 8; x.strokeStyle = '#000'; x.strokeText(teks, lebar / 2, 32, lebar - 8);
      x.fillStyle = '#fff'; x.fillText(teks, lebar / 2, 32, lebar - 8);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c) }));
      sp.scale.set(lebar / 80, 0.8, 1);
      return sp;
    }

    // ===== Chat, pengumuman, dan leaderboard =====
    const kode = 'telur-' + profil.kode;
    const riwayat = simpananChat(kode);
    const pengumuman = [];
    let pemainLain = [], belumDibaca = 0, galatSambung = '', koin = 20;
    akar.append(el('style', {}, `
      .dunia-info { white-space: pre-line; }
      .papan-skor { position: absolute; left: .5rem; top: 6.6rem; width: 9.5rem; background: #0009; color: #fff; border-radius: .7rem; padding: .4rem .6rem; font-size: .75rem; cursor: pointer; text-align: left; }
      .papan-skor.kecil div, .papan-skor.kecil small { display: none; }
      .dunia-chat { top: 7rem; }
      .papan-skor div { display: flex; justify-content: space-between; gap: .5rem; }
      .papan-skor span:first-child { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    `));
    ucapan.style.top = '14rem';
    const skor = el('div', { className: 'papan-skor', title: 'Ketuk untuk sembunyikan', onclick: () => skor.classList.toggle('kecil') });
    const isiChat = el('div', { className: 'isi', ariaLive: 'polite' });
    const ketik = el('input', { className: 'isian', maxLength: 150, ariaLabel: 'Tulis pesan', placeholder: 'Tulis pesan...', autocomplete: 'off' });
    ketik.onkeydown = ketik.onkeyup = e => e.stopPropagation(); // supaya WASD & spasi bisa diketik
    const kotakChat = el('div', { className: 'dunia-chat', hidden: true }, isiChat,
      el('form', { onsubmit: e => {
        e.preventDefault();
        const teks = ketik.value.trim();
        if (!teks) return;
        ketik.value = '';
        jaringan.chat(profilDunia().nama, teks);
      } }, ketik, el('button', { type: 'submit' }, 'Kirim')));
    const tombolChat = el('button', { className: 'dunia-tombol-chat', ariaLabel: 'Chat', onclick: () => {
      kotakChat.hidden = !kotakChat.hidden;
      if (!kotakChat.hidden) { belumDibaca = 0; tombolChat.textContent = '💬'; tampilChat(); }
    } }, '💬');
    akar.append(skor, kotakChat, tombolChat);
    function tampilChat() {
      const semua = [...riwayat.semua(), ...pengumuman].sort((a, b) => a.waktu - b.waktu).slice(-60);
      isiChat.replaceChildren(...semua.map(c => el('p', {}, el('b', {}, c.nama + ': '), c.teks)));
      isiChat.scrollTop = isiChat.scrollHeight;
    }
    function pesanBaru() {
      tampilChat();
      if (kotakChat.hidden) tombolChat.textContent = '💬' + Math.min(++belumDibaca, 99);
    }
    function umumkan(teks) {
      pengumuman.push({ nama: '📢', teks, waktu: Date.now() });
      if (pengumuman.length > 30) pengumuman.shift();
      pesanBaru();
    }
    let skorTerakhir = '';
    function tampilSkor() {
      const daftar = [{ nama: profilDunia().nama + ' (kamu)', koin: Math.floor(koin) },
        ...pemainLain.map(p => ({ nama: p.nama, koin: p.level }))].sort((a, b) => b.koin - a.koin).slice(0, 6);
      const status = galatSambung || jaringan.status();
      const ciri = JSON.stringify([daftar, status]);
      if (ciri === skorTerakhir) return;
      skorTerakhir = ciri;
      skor.replaceChildren(el('b', {}, '🏆 Leaderboard'),
        ...daftar.map((p, i) => el('div', {}, el('span', {}, `${i + 1}. ${p.nama}`), el('span', {}, `${p.koin}🪙`))),
        ...(status ? [el('small', {}, status)] : []));
    }
    // ===== Pilihan Online / Offline =====
    let jaringan = { status: () => '📴 Offline', chat() {}, tutup() {} };
    let mulai = false, pelan = false;
    function pilihMode(online) {
      pilihan.remove();
      mulai = true;
      if (online) {
        // Kolom "level" dipakai untuk mengirim jumlah koin ke pemain lain.
        jaringan = sambungKota(kode, riwayat,
          () => ({ nama: profilDunia().nama, level: Math.floor(koin) }),
          daftar => { pemainLain = daftar; },
          galat => { if (galat) galatSambung = '❌ Teman tidak tersambung'; else pesanBaru(); });
      } else {
        riwayat.semua = () => []; // offline: chat hanya berisi pengumuman
        kotakChat.querySelector('form').style.display = 'none';
      }
      tampilSkor();
    }
    const pilihan = el('div', { className: 'dunia-panel', style: 'z-index:5' },
      el('h2', {}, '🥚 Curi Telur'),
      el('button', { onclick: () => pilihMode(true) }, '🌐 Online (bareng teman)'),
      el('button', { onclick: () => pilihMode(false) }, '📴 Offline (main sendiri)'));
    const tombolPelan = el('button', { style: 'right:.5rem;top:4rem;padding:.3rem .6rem', onclick: () => {
      pelan = !pelan;
      tombolPelan.textContent = pelan ? '🐢 Pelan' : '🚀 Ngebut';
      tombolPelan.blur();
    } }, '🚀 Ngebut');
    const laju = () => Math.round((pelan ? 8 : 7 + bonus) * (saya.bawa ? 0.7 : 1));
    akar.append(tombolPelan, pilihan);
    const jamSkor = setInterval(() => {
      // Keluar dari game: putuskan sambungan supaya nama hilang dari leaderboard teman.
      if (!akar.isConnected) { clearInterval(jamSkor); jaringan.tutup(); return; }
      tampilSkor();
    }, 300);
    tampilSkor();

    // ===== Telur =====
    function acakJenis() {
      let angka = Math.random() * 100;
      return Math.max(0, JENIS.findIndex(j => (angka -= j[6]) < 0));
    }
    const telurBaru = tempat => {
      const jenis = tempat === 0 ? 0 : acakJenis(); // tempat pertama selalu telur murah
      const [nama, warna, harga] = JENIS[jenis];
      const m = benda(new T.SphereGeometry(0.45, 12, 10), warna, 0, 0, 0);
      const besar = 1 + Math.max(0, jenis - 2) * 0.08;
      m.scale.set(besar, 1.35 * besar, besar);
      const t = { m, jenis, rumah: -1, tempat, pembawa: null, x: (tempat - 1.5) * 2.4, z: 0, sisa: JENIS[jenis][4], hewan: false,
        umur: 0 }; // umur = sudah berapa detik menunggu di meja
      t.label = papan(`${nama} ${harga}`, 192);
      t.label.position.set(t.x, 2 + (tempat % 2) * 0.6, t.z);
      dunia.add(t.label);
      telur.push(t);
      if (jenis >= 3) {
        const ikon = ['💎', '👑', '🦄', '🤫', '✨'][jenis - 3];
        umumkan(`${ikon} Telur ${nama.toUpperCase()} muncul di tengah! Harga ${harga} koin`);
      }
    };

    function buangPapan(t) {
      if (!t.label) return;
      dunia.remove(t.label);
      t.label.material.map.dispose(); t.label.material.dispose();
      t.label = null;
    }
    function buangBentuk(t) {
      dunia.remove(t.m);
      t.m.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); });
    }
    // Telur berubah jadi hewan balok.
    function menetas(t) {
      buangBentuk(t);
      buangPapan(t);
      const h = new T.Group();
      dunia.add(h);
      const k = (l, tg, p, warna, x, y, z) => kubus(l, tg, p, warna, x, y, z, h);
      const badan = JENIS[t.jenis][1];
      k(0.8, 0.6, 0.9, badan, 0, 0.55, 0);
      k(0.5, 0.5, 0.45, badan, 0, 1.05, -0.45);
      k(0.25, 0.14, 0.25, '#f97316', 0, 1.0, -0.77); // paruh
      for (const d of [-0.2, 0.2]) { k(0.12, 0.3, 0.12, '#f97316', d, 0.15, 0); k(0.08, 0.08, 0.04, '#111827', d * 0.7, 1.13, -0.69); }
      if (t.jenis === 0) k(0.12, 0.2, 0.3, '#ef4444', 0, 1.4, -0.45); // jengger
      if (t.jenis >= 2) { // sayap dan tanduk
        const sayap = JENIS[(t.jenis + 2) % JENIS.length][1];
        for (const d of [-0.75, 0.75]) k(0.7, 0.08, 0.6, sayap, d, 0.85, 0.1);
        for (const d of [-0.16, 0.16]) k(0.1, 0.3, 0.1, '#fde047', d, 1.45, -0.4);
      }
      t.m = h;
      t.hewan = true;
    }
    const namaBenda = t => (t.hewan ? JENIS[t.jenis][5] : 'Telur ' + JENIS[t.jenis][0]);
    for (let i = 0; i < 4; i++) telurBaru(i);
    const bot = basis.slice(1).map((b, i) => ({ ...orang(b.warna, i % 2 ? 'P' : 'L', b.x, b.z), rumah: i + 1, tuju: null, tunggu: 2 + i * 3 }));
    saya.rumah = 0; saya.z = 10;
    const milik = i => telur.filter(t => t.rumah === i && !t.pembawa);

    // Upgrade: ubah angka di sini kalau mau lebih mudah atau lebih susah.
    const LEVEL_UPGRADE = 50, TARGET = 10000000; // 10 juta
    const HARGA_TREADMILL = Array.from({ length: LEVEL_UPGRADE - 1 }, (_, n) => 50 + n * 30); // 50, 80, 110, ...
    const HARGA_BASIS = Array.from({ length: LEVEL_UPGRADE - 1 }, (_, n) => 80 + n * 50);     // 80, 130, 180, ...
    let levelTreadmill = 1, levelBasis = 1, bonus = 0; // bonus = tambahan kecepatan
    // basismu: 4 sampai 53, basis bot: 6 sampai 54
    const kapasitas = i => (i === 0 ? 3 + levelBasis : Math.min(54, 5 + bot[i - 1].levelBasis));
    let latih = 0; // penghitung waktu di treadmill

    // Treadmill di samping basismu.
    const TM = { x: 7, z: 13 };
    kubus(2.6, 0.08, 4.4, '#1f2937', TM.x, 0.05, TM.z);
    const garis = [0, 1, 2, 3].map(n => kubus(2.2, 0.02, 0.25, '#9ca3af', TM.x, 0.11, TM.z - 1.8 + n));
    const tiang = [-1.4, 1.4].map(d => kubus(0.2, 1.4, 0.2, '#ef4444', TM.x + d, 0.7, TM.z - 2));
    kubus(3, 0.25, 0.25, '#ef4444', TM.x, 1.4, TM.z - 2);
    // Taruh telur di basis i pada tempat yang masih kosong.
    function taruh(t, i) {
      const dipakai = new Set(milik(i).filter(u => u !== t).map(u => u.tempat));
      t.rumah = i; t.pembawa = null; t.sudahKeluar = false;
      t.tempat = [...Array(54).keys()].find(n => !dipakai.has(n)) ?? 0;
      t.x = basis[i].x + (t.tempat % 9 - 4) * 0.85; // 9 kolom x 6 baris
      t.z = basis[i].z + (Math.floor(t.tempat / 9) - 2.5) * 0.9;
    }
    function ambil(o, t) {
      if (t.rumah < 0) { // beli dari toko
        if (o === saya) {
          const harga = JENIS[t.jenis][2];
          if (koin < harga) return kabar(`Telur ${JENIS[t.jenis][0]} harganya ${harga} koin`);
          koin -= harga;
        }
        const slot = t.tempat;
        isiUlang.push({ slot, kapan: waktu + 3 });
      }
      t.asal = t.rumah;
      t.pembawa = o; o.bawa = t;
      buangPapan(t);
    }
    function kembalikan(o) {
      const t = o.bawa;
      o.bawa = null;
      taruh(t, t.asal);
    }
    // Toko jual di kiri basismu.
    const JUAL = { x: -7, z: 13 };
    kubus(3, 0.08, 3, '#22c55e', JUAL.x, 0.05, JUAL.z);
    kubus(2.4, 0.9, 0.8, '#a16207', JUAL.x, 0.45, JUAL.z - 1.4);
    for (const d of [-1.2, 1.2]) kubus(0.2, 2.4, 0.2, '#f8fafc', JUAL.x + d, 1.2, JUAL.z - 1.6);
    kubus(3, 0.3, 1.2, '#ef4444', JUAL.x, 2.5, JUAL.z - 1.4);
    const tulisanJual = papan('JUAL');
    tulisanJual.position.set(JUAL.x, 3.3, JUAL.z - 1.4);
    tulisanJual.scale.set(3.2, 1.6, 1);
    dunia.add(tulisanJual);
    function jual(t) {
      koin += hargaJual(t);
      saya.bawa = null;
      buangBentuk(t);
      telur.splice(telur.indexOf(t), 1);
      kabar(`💰 ${namaBenda(t)} terjual ${hargaJual(t)} koin`);
    }

    function beli(harga, aksi) {
      if (koin < harga) return kabar(`Koin kurang, butuh ${harga}`);
      koin -= harga;
      aksi();
      tulisTombol();
    }
    const tombol = (aksi) => el('button', { style: 'position:static', onclick: aksi });
    const tombolKunci = tombol(() => {
      const b = basis[0];
      if (b.jeda > 0) return kabar(`Tunggu ${Math.ceil(b.jeda)} detik lagi`);
      b.kunci = 9 + levelBasis; b.jeda = b.kunci + 20; // selalu ada jeda, tidak bisa terkunci terus
      kabar(`🔒 Basismu terkunci ${b.kunci} detik`);
    });
    const tombolTreadmill = tombol(() => beli(HARGA_TREADMILL[levelTreadmill - 1], () => {
      levelTreadmill++;
      for (const m of tiang) m.material.color.set(['#f97316', '#eab308', '#22c55e', '#a855f7'][levelTreadmill % 4]);
      kabar(`🏃 Treadmill level ${levelTreadmill}: sekarang +${levelTreadmill} kecepatan tiap detik`);
    }));
    const tombolBasis = tombol(() => beli(HARGA_BASIS[levelBasis - 1], () => {
      levelBasis++;
      // Tiap level, menara di salah satu sudut basis bertambah tinggi.
      const sudutKe = (levelBasis - 2) % 4, tinggi = 0.8 + levelBasis * 0.06;
      const [dx, dz] = [[-4.2, -3], [4.2, -3], [-4.2, 3], [4.2, 3]][sudutKe];
      if (menara[sudutKe]) dunia.remove(menara[sudutKe]);
      menara[sudutKe] = kubus(0.5, tinggi, 0.5, '#fde047', basis[0].x + dx, tinggi / 2, basis[0].z + dz);
      kabar(`🏠 Basis level ${levelBasis}: muat ${kapasitas(0)}, kunci lebih lama`);
    }));
    const menara = [];
    const tombolAngkat = tombol(() => {
      if (saya.bawa) {
        if (saya.bawa.asal === 0) return kembalikan(saya);
        return kabar('Kamu sedang membawa sesuatu');
      }
      const dekat = milik(0).filter(t => jarak(saya, t) < 2).sort((a, c) => jarak(saya, a) - jarak(saya, c))[0];
      if (!dekat) return kabar('Dekati telur atau hewan di basismu dulu');
      ambil(saya, dekat);
      kabar(`${namaBenda(dekat)} diangkat. Bawa ke toko JUAL (${hargaJual(dekat)} koin)`);
    });
    function tulisTombol() {
      const tulis = (t, nama, level, harga) => {
        t.textContent = level >= LEVEL_UPGRADE ? `${nama} MAKS` : `⬆️ ${nama} Lv${level} · ${harga[level - 1]}🪙`;
        t.disabled = level >= LEVEL_UPGRADE;
      };
      tombolKunci.textContent = '🔒 Kunci';
      tombolAngkat.textContent = '✋ Angkat';
      tulis(tombolTreadmill, '🏃', levelTreadmill, HARGA_TREADMILL);
      tulis(tombolBasis, '🏠', levelBasis, HARGA_BASIS);
    }
    tulisTombol();
    tombolKhusus = el('div', { style: 'position:absolute;right:.8rem;bottom:8rem;display:flex;flex-direction:column;align-items:flex-end' },
      tombolTreadmill, tombolBasis, tombolAngkat, tombolKunci);
    kabar(`Telur di basis biru akan menetas. Jual di toko sebelah kiri. Target ${TARGET.toLocaleString('id-ID')} koin!`);

    // ===== Upgrade milik bot =====
    const angka = n => Math.floor(n).toLocaleString('id-ID');
    function papanBot(o) {
      if (o.label) { dunia.remove(o.label); o.label.material.map.dispose(); o.label.material.dispose(); }
      o.label = papan(`🏃${o.levelTreadmill} 🏠${o.levelBasis}`, 192);
      dunia.add(o.label);
    }
    for (const o of bot) {
      Object.assign(o, { koin: 0, levelTreadmill: 1, levelBasis: 1 });
      o.menara = kubus(0.5, 1, 0.5, '#fde047', basis[o.rumah].x - 4.2, 0.5, basis[o.rumah].z - 3);
      papanBot(o);
    }
    function urusBot(o, dt) {
      // Bot dapat koin dari hewannya, lalu upgrade yang levelnya paling rendah.
      o.koin += dt * (2 + milik(o.rumah).reduce((s, t) => s + (t.hewan ? JENIS[t.jenis][3] : 0), 0));
      const lari = o.levelTreadmill <= o.levelBasis;
      const level = lari ? o.levelTreadmill : o.levelBasis;
      const harga = (lari ? HARGA_TREADMILL : HARGA_BASIS)[level - 1];
      if (level < LEVEL_UPGRADE && o.koin >= harga) {
        o.koin -= harga;
        if (lari) o.levelTreadmill++;
        else {
          o.levelBasis++;
          const tinggi = 1 + o.levelBasis * 0.06;
          o.menara.scale.y = tinggi;
          o.menara.position.y = tinggi / 2;
        }
        papanBot(o);
      }
      o.label.position.set(o.x, o.y + 2.6, o.z);
    }

    return (dt, ax, az, lompat) => {
      if (!mulai) return '🥚 Pilih Online atau Offline';
      for (const b of basis) { b.kunci -= dt; b.jeda -= dt; b.kubah.visible = b.kunci > 0; }
      while (isiUlang[0]?.kapan <= waktu) telurBaru(isiUlang.shift().slot);
      // Telur di meja tidak pernah berganti sendiri, hanya dihitung lama menunggunya.
      for (const t of telur) if (t.rumah < 0 && !t.pembawa) t.umur += dt;
      koin += dt * (1 + milik(0).reduce((s, t) => s + (t.hewan ? JENIS[t.jenis][3] : 0), 0));
      // Telur yang sudah ada di basis mengeram, lalu menetas.
      for (const t of telur) {
        if (t.hewan || t.rumah < 0 || t.pembawa) continue;
        t.sisa -= dt;
        if (t.sisa <= 0) {
          menetas(t);
          if (t.rumah === 0) kabar(`🐣 ${namaBenda(t)} menetas!`);
          continue;
        }
        const detik = Math.ceil(t.sisa);
        if (t.rumah === 0 && (!t.label || t.detik !== detik)) {
          buangPapan(t);
          t.label = papan(detik + 's'); t.detik = detik;
          t.label.position.set(t.x, 1.7, t.z);
          dunia.add(t.label);
        }
      }
      const diTreadmill = saya.y === 0 && Math.abs(saya.x - TM.x) < 1.3 && Math.abs(saya.z - TM.z) < 2.2;
      if (diTreadmill) {
        latih += dt;
        // Tiap 1 detik kecepatan naik sebanyak level treadmill (angka bulat, tanpa batas).
        while (latih >= 1) { latih -= 1; bonus += levelTreadmill; }
        garis.forEach(m => { m.position.z += dt * 4; if (m.position.z > TM.z + 2) m.position.z -= 4; });
      }
      gerak(saya, ax, az, laju(), dt, () => true, lompat);
      // Pagar: secepat apa pun, tidak bisa jatuh keluar peta.
      saya.x = Math.max(-19.5, Math.min(19.5, saya.x));
      saya.z = Math.max(-19.5, Math.min(19.5, saya.z));
      saya.g.position.set(saya.x, saya.y, saya.z);
      if (saya.bawa && jarak(saya, JUAL) < 1.8) jual(saya.bawa);
      for (const o of [saya, ...bot]) {
        if (o.bawa) {
          // Barang dari basismu sendiri baru bisa ditaruh lagi setelah dibawa keluar basis.
          if (o === saya && o.bawa.asal === 0 && !o.bawa.sudahKeluar) {
            if (jarak(o, basis[0]) > 4.5) o.bawa.sudahKeluar = true;
            continue;
          }
          if (jarak(o, basis[o.rumah]) < 3) {
            const t = o.bawa;
            if (o === saya && milik(0).length >= kapasitas(0)) { kabar('Basis penuh. Jual dulu di toko JUAL'); continue; }
            o.bawa = null;
            if (milik(o.rumah).length >= kapasitas(o.rumah)) { taruh(t, t.asal >= 0 ? t.asal : o.rumah); continue; }
            const baru = t.asal === -1;
            taruh(t, o.rumah);
            if (o === saya) kabar(`✅ ${namaBenda(t)} masuk basismu`);
            if (o === saya && baru && t.jenis >= 3) jaringan.chat(profilDunia().nama, `🎉 Aku dapat Telur ${JENIS[t.jenis][0]}!`);
          }
          continue;
        }
        if (o !== saya) continue;
        const t = telur.find(t => !t.pembawa && t.rumah !== 0 && jarak(saya, t) < 1 && !(t.rumah > 0 && basis[t.rumah].kunci > 0));
        if (t) ambil(saya, t);
      }
      for (const o of bot) {
        o.tunggu -= dt;
        urusBot(o, dt);
        if (o.tuju && !telur.includes(o.tuju)) o.tuju = null;
        if (!o.bawa && o.tunggu <= 0 && (!o.tuju || o.tuju.pembawa)) {
          // Pilih sasaran: kadang mencuri, biasanya dari toko.
          const curian = telur.filter(t => !t.pembawa && t.rumah >= 0 && t.rumah !== o.rumah && !(basis[t.rumah].kunci > 0) && (t.rumah !== 0 || waktu > 30));
          // Telur langka baru boleh diambil bot setelah 2 menit, jadi kamu punya kesempatan dulu.
          const toko = telur.filter(t => !t.pembawa && t.rumah < 0 && (t.jenis < 3 || t.umur > 120));
          const daftar = curian.length && Math.random() < 0.25 ? curian : toko;
          o.tuju = milik(o.rumah).length < kapasitas(o.rumah) ? daftar[Math.floor(Math.random() * daftar.length)] : null;
        }
        const ke = o.bawa ? basis[o.rumah] : o.tuju || basis[o.rumah];
        const jauhKe = jarak(o, ke);
        gerak(o, jauhKe > 0.3 ? ke.x - o.x : 0, jauhKe > 0.3 ? ke.z - o.z : 0, (o.bawa ? 3 : 4) + o.levelTreadmill * 0.1, dt, rata);
        if (!o.bawa && o.tuju && !o.tuju.pembawa && jarak(o, o.tuju) < 1) {
          if (!(o.tuju.rumah >= 0 && basis[o.tuju.rumah].kunci > 0)) {
            if (o.tuju.rumah === 0) kabar('🚨 Telurmu dicuri! Kejar dan sentuh pencurinya');
            ambil(o, o.tuju);
          }
          o.tuju = null;
          o.tunggu = 6 + Math.random() * 6;
        }
        // Sentuhan mengembalikan telur curian.
        if (jarak(o, saya) < 1.1) {
          if (o.bawa?.asal === 0) { kembalikan(o); o.tunggu = 6; kabar('👊 Telurmu kembali!'); }
          else if (saya.bawa?.asal === o.rumah) { kembalikan(saya); kabar('😵 Ketahuan! Telurnya kembali'); }
        }
      }
      for (const t of telur) {
        if (t.pembawa) { t.x = t.pembawa.x; t.z = t.pembawa.z; }
        t.m.position.set(t.x, t.pembawa ? t.pembawa.y + (t.hewan ? 2 : 2.5) : t.hewan ? 0 : 0.65, t.z);
      }
      if (koin >= TARGET) selesai = `🏆 Kamu menang! ${angka(TARGET)} koin terkumpul`;
      const latihan = diTreadmill ? ` 🏃 +${levelTreadmill}/detik` : '';
      const kecepatan = laju();
      const penghasilan = 1 + milik(0).reduce((s, t) => s + (t.hewan ? JENIS[t.jenis][3] : 0), 0);
      return `🥚 🪙 ${angka(koin)}/${angka(TARGET)} · Isi ${milik(0).length}/${kapasitas(0)}\n⚡ Kecepatan ${kecepatan}${latihan}\n💰 Penghasilan +${penghasilan} koin/detik`;
    };
  }

  function lantaiHilang() {
    const petak = [];
    for (let i = 0; i < 81; i++) {
      const x = (i % 9 - 4) * 2, z = (Math.floor(i / 9) - 4) * 2;
      petak.push({ x, z, sisa: 0, m: kubus(1.9, 0.5, 1.9, (i % 2 ? '#38bdf8' : '#f0f9ff'), x, -0.25, z) });
    }
    const petakDi = (x, z) => petak.find(p => p.m.visible && Math.abs(x - p.x) <= 1 && Math.abs(z - p.z) <= 1);
    const ada = (x, z) => !!petakDi(x, z);
    const bot = ['#ef4444', '#a855f7', '#f97316', '#111827'].map((w, i) => ({ ...orang(w, i % 2 ? 'P' : 'L', i < 2 ? -6 : 6, i % 2 ? -6 : 6), tuju: null }));
    saya.z = 0;
    let acakLagi = 3;
    kabar('Petak yang diinjak akan hilang. Jadilah yang terakhir!');
    return (dt, ax, az, lompat) => {
      const siap = waktu > 3;
      gerak(saya, siap ? ax : 0, siap ? az : 0, 6, dt, ada, siap && lompat);
      for (const o of bot) {
        if (o.y < -10) continue;
        if (!o.tuju || !o.tuju.m.visible || o.tuju.sisa || jarak(o, o.tuju) < 0.5) {
          const dekat = petak.filter(p => p.m.visible && !p.sisa && jarak(o, p) < 4.5);
          o.tuju = dekat[Math.floor(Math.random() * dekat.length)] || null;
        }
        const t = o.tuju;
        gerak(o, siap && t ? t.x - o.x : 0, siap && t ? t.z - o.z : 0, 4.5, dt, ada, siap && !!t && !ada(o.x + Math.sign(t.x - o.x), o.z + Math.sign(t.z - o.z)));
      }
      if (siap) {
        for (const o of [saya, ...bot]) {
          const p = o.y === 0 && petakDi(o.x, o.z);
          if (p && !p.sisa) p.sisa = 0.6;
        }
        acakLagi -= dt;
        if (acakLagi <= 0) {
          const utuh = petak.filter(p => p.m.visible && !p.sisa);
          if (utuh.length) utuh[Math.floor(Math.random() * utuh.length)].sisa = 0.8;
          acakLagi = 0.4;
        }
      }
      for (const p of petak) {
        if (!p.sisa || !p.m.visible) continue;
        p.m.material.color.set('#ef4444');
        p.sisa -= dt;
        if (p.sisa <= 0) p.m.visible = false;
      }
      const hidup = bot.filter(o => o.y > -5).length;
      if (saya.y < -10) selesai = '💥 Kamu jatuh!';
      else if (!hidup) selesai = '🏆 Kamu menang!';
      return siap ? `🧊 Lantai Hilang · Lawan tersisa ${hidup}` : `Siap-siap... ${Math.ceil(3 - waktu)}`;
    };
  }

  function hujanMeteor() {
    const rata = (x, z) => Math.abs(x) < 11 && Math.abs(z) < 11;
    kubus(22, 1, 22, '#a8a29e', 0, -0.5, 0);
    saya.z = 0;
    const jatuhan = [];
    let nyawa = 3, kebal = 0, lagi = 1;
    kabar('Hindari lingkaran merah selama 60 detik!');
    return (dt, ax, az, lompat) => {
      gerak(saya, ax, az, 7, dt, rata, lompat);
      lagi -= dt; kebal -= dt;
      if (lagi <= 0) {
        // Sebagian meteor mengincar tempatmu berdiri.
        const incar = Math.random() < 0.3;
        const x = incar ? saya.x : Math.random() * 20 - 10, z = incar ? saya.z : Math.random() * 20 - 10;
        const tanda = benda(new T.CylinderGeometry(1.6, 1.6, 0.05, 24), '#ef4444', x, 0.04, z);
        jatuhan.push({ x, z, tanda, batu: benda(new T.DodecahedronGeometry(1), '#7c2d12', x, 22, z) });
        lagi = Math.max(0.25, 0.9 - waktu * 0.011);
      }
      for (let i = jatuhan.length - 1; i >= 0; i--) {
        const j = jatuhan[i];
        j.batu.position.y -= 17 * dt;
        j.batu.rotation.x += dt * 4;
        if (j.batu.position.y > 0.8) continue;
        if (jarak(saya, j) < 1.8 && saya.y < 1.5 && kebal <= 0) { nyawa--; kebal = 1.2; kabar('💥 Kena!'); }
        for (const m of [j.batu, j.tanda]) { dunia.remove(m); m.geometry.dispose(); m.material.dispose(); }
        jatuhan.splice(i, 1);
      }
      if (saya.y < -10) nyawa = 0;
      if (nyawa <= 0) selesai = `💥 Kalah! Bertahan ${Math.floor(waktu)} detik`;
      else if (waktu >= 60) selesai = '🏆 Kamu menang! Bertahan 60 detik';
      return `☄️ Hujan Meteor · ${'❤️'.repeat(Math.max(0, nyawa))} · ⏱️ ${Math.max(0, Math.ceil(60 - waktu))}`;
    };
  }

  const update = GAME3[id]();

  // ===== Menu di dalam game dan kendali =====
  const panel = el('div', { className: 'dunia-panel', hidden: true });
  const tekan = new Set();
  function keluar(ulang) {
    if (!hidupTerus) return;
    hidupTerus = false;
    removeEventListener('keydown', turun);
    removeEventListener('keyup', naik);
    removeEventListener('blur', lepas);
    dunia.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); });
    mesin.dispose();
    mesin.forceContextLoss();
    akar.remove();
    if (ulang) main3D(T, id);
  }
  function bukaPanel(judul) {
    tekan.clear();
    panel.hidden = !judul;
    if (!judul) return;
    panel.replaceChildren(el('h2', {}, judul),
      ...(selesai ? [] : [el('button', { onclick: () => bukaPanel('') }, '▶️ Lanjutkan')]),
      el('button', { onclick: () => keluar(true) }, '🔁 Main lagi'),
      el('button', { className: 'keluar', onclick: () => keluar() }, '🚪 Kembali ke menu Dunia Balok'));
  }
  const KUNCI = { KeyW: 'maju', ArrowUp: 'maju', KeyS: 'mundur', ArrowDown: 'mundur', KeyA: 'kiri', ArrowLeft: 'kiri', KeyD: 'kanan', ArrowRight: 'kanan', Space: 'lompat' };
  const turun = e => {
    if (e.code === 'Escape' && !selesai) return bukaPanel(panel.hidden ? '⏸️ Jeda' : '');
    if (KUNCI[e.code]) { e.preventDefault(); tekan.add(KUNCI[e.code]); }
  };
  const naik = e => tekan.delete(KUNCI[e.code]);
  const lepas = () => tekan.clear();
  addEventListener('keydown', turun);
  addEventListener('keyup', naik);
  addEventListener('blur', lepas);
  const tahan = (nama, teks, kelas, gaya = '') => {
    const t = el('button', { className: kelas, ariaLabel: nama, style: gaya }, teks);
    t.onpointerdown = e => { e.preventDefault(); t.setPointerCapture(e.pointerId); tekan.add(nama); };
    t.onpointerup = t.onpointercancel = () => tekan.delete(nama);
    t.oncontextmenu = e => e.preventDefault();
    return t;
  };
  akar.append(tahan('maju', '⬆️', 'arahan', 'left:4.6rem;bottom:8.4rem'), tahan('kiri', '⬅️', 'arahan', 'left:.8rem;bottom:4.6rem'),
    tahan('kanan', '➡️', 'arahan', 'left:8.4rem;bottom:4.6rem'), tahan('mundur', '⬇️', 'arahan', 'left:4.6rem;bottom:.8rem'),
    tahan('lompat', 'Lompat', 'lompat'), ...(tombolKhusus ? [tombolKhusus] : []), panel,
    el('button', { className: 'dunia-menu', ariaLabel: 'Menu game', onclick: () => { if (!selesai) bukaPanel(panel.hidden ? '⏸️ Jeda' : ''); } }, '☰'));

  let sudut = 0, seret = null;
  kanvas.onpointerdown = e => { seret = { id: e.pointerId, x: e.clientX }; kanvas.setPointerCapture(e.pointerId); };
  kanvas.onpointermove = e => { if (seret?.id === e.pointerId) { sudut -= (e.clientX - seret.x) * 0.008; seret.x = e.clientX; } };
  kanvas.onpointerup = kanvas.onpointercancel = () => { seret = null; };

  let terakhir = performance.now(), hidupTerus = true, teksInfo = '';
  // Satu langkah permainan.
  function langkah(dt, ax, az, lompat) {
    if (selesai) return;
    waktu += dt;
    teksInfo = update(dt, ax, az, lompat);
    if (waktu > pesanSampai) ucapan.textContent = '';
    if (selesai) bukaPanel(selesai);
  }
  function putar(kini) {
    if (!hidupTerus) return;
    let sisa = Math.min(0.1, (kini - terakhir) / 1000);
    terakhir = kini;
    const depan = tekan.has('maju') - tekan.has('mundur'), samping = tekan.has('kanan') - tekan.has('kiri');
    const ax = -Math.sin(sudut) * depan + Math.cos(sudut) * samping;
    const az = -Math.cos(sudut) * depan - Math.sin(sudut) * samping;
    if (!panel.hidden) sisa = 0;
    for (; sisa > 0; sisa -= 1 / 60) langkah(Math.min(sisa, 1 / 60), ax, az, tekan.has('lompat'));
    const l = akar.clientWidth, t = akar.clientHeight;
    mesin.setSize(l, t, false);
    kamera.aspect = l / t;
    kamera.updateProjectionMatrix();
    const tinggi = Math.max(saya.y, -2);
    kamera.position.set(saya.x + Math.sin(sudut) * 10, tinggi + 9, saya.z + Math.cos(sudut) * 10);
    kamera.lookAt(saya.x, tinggi + 0.5, saya.z);
    info.textContent = teksInfo;
    mesin.render(dunia, kamera);
    requestAnimationFrame(putar);
  }
  window.ujiHub = { langkah, saya, hasil: () => selesai, info: () => teksInfo }; // untuk pengujian
  requestAnimationFrame(putar);
}

// Arahkan tombol "Dunia Balok" yang sudah ada ke menu baru ini.
const menuSebelumHub = menu;
menu = () => {
  menuSebelumHub();
  const besar = layar.querySelector('button.tombol-dunia');
  if (besar) besar.onclick = bukaHub;
  // Kalau baru keluar dari Kota/Rintangan, kembali ke menu Dunia Balok.
  if (dariHub && token) bukaHub();
  dariHub = false;
  if (!token) tutupHub();
};
kembali.onclick = menu;
const pilihanSebelumHub = layarPilihan;
layarPilihan = () => {
  pilihanSebelumHub();
  for (const b of laci.querySelectorAll('button')) if (b.textContent.includes('Dunia Balok')) b.onclick = bukaHub;
};
menu();