'use strict';
// 8 game tambahan. File ini dimuat setelah seru.js.

document.head.append(el('style', {}, `
.menu button:nth-child(n+8) { background: linear-gradient(135deg, #f43f5e, #9333ea); }
.menu button:nth-child(2n+8) { background: linear-gradient(135deg, #0ea5e9, #059669); }
.g3 { grid-template-columns: repeat(3, 1fr); max-width: 340px; gap: 8px; }
.g4 { grid-template-columns: repeat(4, 1fr); max-width: 360px; gap: 6px; }
.g7 { grid-template-columns: repeat(7, 1fr); max-width: 420px; gap: 4px; }
.g9 { grid-template-columns: repeat(9, 1fr); max-width: 420px; gap: 2px; }
.g3 > button, .g4 > button { font-size: 2rem; border-radius: .8rem; opacity: 1; }
.g9 > button { font-size: 1rem; border-radius: 4px; background: #94a3b8; }
.g9 > button.terbuka { background: #f1f5f9; opacity: 1; }
.g7 > button { font-size: 1.8rem; background: #1d4ed8; border-radius: 50%; opacity: 1; }
.kata { font-size: 2rem; letter-spacing: .4rem; margin: .5rem; }
.huruf button { min-width: 2.6rem; padding: .5rem; }
.warna > button.nyala { filter: brightness(1.9); transform: scale(1.06); }
.warna > button { filter: brightness(.7); }
`));

const acak = n => Math.floor(Math.random() * n);
const kocok = a => { for (let i = a.length - 1; i > 0; i--) { const j = acak(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const kotakPesan = () => el('div', { className: 'pesan' });
const papanBaru = kelas => el('div', { className: 'papan ' + kelas });

function mainAngka(area) {
  let rahasia, coba;
  const pesan = kotakPesan();
  const input = el('input', { type: 'number', min: 1, max: 100, ariaLabel: 'Tebakanmu', style: 'font:inherit;padding:.6rem;width:8rem;border-radius:.6rem;border:0' });
  function tebak() {
    const n = Number(input.value);
    if (!Number.isInteger(n) || n < 1 || n > 100) return void (pesan.textContent = 'Isi angka 1 sampai 100.');
    coba++;
    pesan.textContent = n === rahasia ? `🎉 Benar! Angkanya ${n}, dalam ${coba} tebakan.`
      : `${n} terlalu ${n < rahasia ? 'kecil ⬆️' : 'besar ⬇️'} (tebakan ke-${coba})`;
    input.value = '';
    input.focus();
  }
  function baru() { rahasia = acak(100) + 1; coba = 0; input.value = ''; pesan.textContent = 'Saya memikirkan angka 1 sampai 100.'; }
  input.onkeydown = e => { if (e.key === 'Enter') tebak(); };
  area.append(pesan, input, el('button', { onclick: tebak }, 'Tebak'), el('button', { onclick: baru }, 'Ulang'));
  baru();
}

function mainKata(area) {
  const SOAL = [['GAJAH', 'Hewan berbelalai'], ['PISANG', 'Buah kuning'], ['SEKOLAH', 'Tempat belajar'], ['PELANGI', 'Muncul setelah hujan'],
    ['SEPEDA', 'Kendaraan dikayuh'], ['KOMPUTER', 'Alat untuk mengetik'], ['MATAHARI', 'Terbit di timur'], ['KUPUKUPU', 'Dulunya ulat'],
    ['RENDANG', 'Masakan dari Padang'], ['PERPUSTAKAAN', 'Tempat meminjam buku']];
  let kata, petunjuk, dipilih, sisa;
  const pesan = kotakPesan(), tampil = el('div', { className: 'kata' }), huruf = el('div', { className: 'huruf' });
  function gambar() {
    const menang = [...kata].every(h => dipilih.has(h)), kalah = sisa === 0;
    tampil.textContent = [...kata].map(h => dipilih.has(h) || kalah ? h : '_').join('');
    pesan.textContent = menang ? '🎉 Kamu menebaknya!' : kalah ? '😢 Kesempatan habis.' : `Petunjuk: ${petunjuk} · ${'❤️'.repeat(sisa)}`;
    huruf.replaceChildren(...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(h => el('button', {
      disabled: dipilih.has(h) || menang || kalah,
      onclick: () => { dipilih.add(h); if (!kata.includes(h)) sisa--; gambar(); } }, h)));
  }
  function baru() { [kata, petunjuk] = SOAL[acak(SOAL.length)]; dipilih = new Set(); sisa = 6; gambar(); }
  area.append(pesan, tampil, huruf, el('button', { onclick: baru }, 'Kata baru'));
  baru();
}

function mainEmpat(area) {
  const L = 7, T = 6;
  let papan, giliran, selesai, tunggu, ronde = 0;
  const pesan = kotakPesan(), grid = papanBaru('g7');
  const lawan = pilih('Lawan', [['bot', 'Lawan komputer'], ['teman', 'Lawan teman']], baru);
  const jatuh = k => { for (let b = T - 1; b >= 0; b--) if (!papan[b * L + k]) return b * L + k; return -1; };
  function menang(i, p) {
    return [[1, 0], [0, 1], [1, 1], [1, -1]].some(([dk, db]) => {
      let n = 1;
      for (const s of [1, -1]) {
        let k = i % L + dk * s, b = Math.floor(i / L) + db * s;
        while (k >= 0 && k < L && b >= 0 && b < T && papan[b * L + k] === p) { n++; k += dk * s; b += db * s; }
      }
      return n >= 4;
    });
  }
  function gambar() {
    grid.replaceChildren(...papan.map((p, i) => el('button', {
      disabled: !!selesai || tunggu, ariaLabel: 'Kolom ' + (i % L + 1), onclick: () => main(i % L) }, p === 1 ? '🔴' : p === 2 ? '🟡' : '')));
    pesan.textContent = selesai || `Giliran ${giliran === 1 ? '🔴' : '🟡'}`;
  }
  function taruh(k) {
    const i = jatuh(k);
    if (i < 0) return false;
    papan[i] = giliran;
    if (menang(i, giliran)) selesai = `${giliran === 1 ? '🔴' : '🟡'} menang!`;
    else if (papan.every(Boolean)) selesai = 'Seri!';
    else giliran = 3 - giliran;
    return true;
  }
  function kolomBot() {
    const bisa = [...Array(L).keys()].filter(k => jatuh(k) >= 0);
    for (const p of [2, 1]) { // menang dulu, kalau tidak bisa: halangi lawan
      for (const k of bisa) {
        const i = jatuh(k);
        papan[i] = p;
        const ya = menang(i, p);
        papan[i] = 0;
        if (ya) return k;
      }
    }
    return bisa.includes(3) && acak(2) ? 3 : bisa[acak(bisa.length)];
  }
  function main(k) {
    if (tunggu || selesai || !taruh(k)) return;
    if (lawan.value === 'bot' && !selesai) {
      tunggu = true;
      const r = ronde;
      setTimeout(() => { if (r !== ronde) return; taruh(kolomBot()); tunggu = false; gambar(); }, 400);
    }
    gambar();
  }
  function baru() { ronde++; papan = Array(L * T).fill(0); giliran = 1; selesai = ''; tunggu = false; gambar(); }
  area.append(lawan, el('button', { onclick: baru }, 'Ulang'), pesan, grid);
  baru();
}

function mainRanjau(area) {
  const N = 9, RANJAU = 10;
  let ranjau, terbuka, bendera, selesai, modeBendera = false;
  const pesan = kotakPesan(), grid = papanBaru('g9');
  const mode = el('button', { onclick: () => { modeBendera = !modeBendera; mode.textContent = modeBendera ? 'Mode: 🚩 Bendera' : 'Mode: ⛏️ Buka'; } }, 'Mode: ⛏️ Buka');
  const tetangga = i => {
    const hasil = [];
    for (let db = -1; db <= 1; db++) for (let dk = -1; dk <= 1; dk++) {
      const b = Math.floor(i / N) + db, k = i % N + dk;
      if ((db || dk) && b >= 0 && b < N && k >= 0 && k < N) hasil.push(b * N + k);
    }
    return hasil;
  };
  const angka = i => tetangga(i).filter(j => ranjau.has(j)).length;
  function buka(i) {
    if (terbuka.has(i) || bendera.has(i)) return;
    terbuka.add(i);
    if (!ranjau.has(i) && angka(i) === 0) tetangga(i).forEach(buka);
  }
  function klik(i) {
    if (selesai) return;
    if (modeBendera) { if (!bendera.delete(i)) bendera.add(i); return gambar(); }
    if (bendera.has(i)) return;
    if (!ranjau.size) { // klik pertama selalu aman
      const aman = new Set([i, ...tetangga(i)]);
      while (ranjau.size < RANJAU) { const j = acak(N * N); if (!aman.has(j)) ranjau.add(j); }
    }
    buka(i);
    if (ranjau.has(i)) selesai = '💥 Kena ranjau!';
    else if (terbuka.size === N * N - RANJAU) selesai = '🎉 Semua aman, kamu menang!';
    gambar();
  }
  function gambar() {
    grid.replaceChildren(...Array.from({ length: N * N }, (_, i) => {
      const lihat = terbuka.has(i) || (selesai && ranjau.has(i));
      const isi = lihat ? (ranjau.has(i) ? '💣' : String(angka(i) || '')) : bendera.has(i) ? '🚩' : '';
      return el('button', { className: lihat ? 'terbuka' : '', onclick: () => klik(i) }, isi);
    }));
    pesan.textContent = selesai || `Ranjau: ${RANJAU} · Bendera: ${bendera.size}`;
  }
  function baru() { ranjau = new Set(); terbuka = new Set(); bendera = new Set(); selesai = ''; gambar(); }
  area.append(mode, el('button', { onclick: baru }, 'Ulang'), pesan, grid);
  baru();
}

function mainTikus(area) {
  let skor, waktu, posisi = -1, detik, gerak;
  const pesan = kotakPesan(), grid = papanBaru('g3');
  const mulai = el('button', { onclick: baru }, '▶ Mulai');
  const lubang = Array.from({ length: 9 }, (_, i) => el('button', { onclick: () => {
    if (i !== posisi) return;
    skor++; posisi = -1; gambar();
  } }, '🕳️'));
  function gambar() {
    lubang.forEach((l, i) => { l.textContent = i === posisi ? '🐭' : '🕳️'; });
    pesan.textContent = waktu > 0 ? `Waktu ${waktu} · Skor ${skor}` : `⏰ Selesai! Skor ${skor}`;
  }
  function stop() { clearInterval(detik); clearInterval(gerak); }
  function baru() {
    stop(); skor = 0; waktu = 30; mulai.textContent = 'Ulang';
    detik = setInterval(() => {
      if (!grid.isConnected) return stop();
      if (--waktu <= 0) { stop(); posisi = -1; }
      gambar();
    }, 1000);
    gerak = setInterval(() => { posisi = (posisi + 1 + acak(8)) % 9; gambar(); }, 750);
    gambar();
  }
  grid.append(...lubang);
  pesan.textContent = 'Tekan Mulai, lalu pukul tikusnya!';
  area.append(mulai, pesan, grid);
}

function mainWarna(area) {
  let urutan = [], posisi = 0, terima = false, ronde = 0;
  const pesan = kotakPesan(), grid = papanBaru('g4 warna');
  const tombol = ['#ef4444', '#22c55e', '#3b82f6', '#eab308'].map((w, i) =>
    el('button', { style: 'background:' + w, ariaLabel: 'Warna ' + (i + 1), onclick: () => tekan(i) }));
  const jeda = ms => new Promise(r => setTimeout(r, ms));
  function nyala(i) { tombol[i].classList.add('nyala'); setTimeout(() => tombol[i].classList.remove('nyala'), 300); }
  async function putar(r) {
    terima = false;
    urutan.push(acak(4));
    pesan.textContent = `Level ${urutan.length}: perhatikan...`;
    for (const i of urutan) {
      await jeda(550);
      if (r !== ronde || !grid.isConnected) return;
      nyala(i);
    }
    posisi = 0; terima = true;
    pesan.textContent = `Level ${urutan.length}: giliranmu!`;
  }
  function tekan(i) {
    if (!terima) return;
    nyala(i);
    if (i !== urutan[posisi]) { terima = false; pesan.textContent = `❌ Salah! Kamu sampai level ${urutan.length}.`; return; }
    if (++posisi === urutan.length) { terima = false; const r = ronde; setTimeout(() => { if (r === ronde) putar(r); }, 500); }
  }
  grid.append(...tombol);
  pesan.textContent = 'Ingat urutan warnanya.';
  area.append(el('button', { onclick: () => { urutan = []; putar(++ronde); } }, '▶ Mulai'), pesan, grid);
}

function mainHitung(area) {
  let skor, waktu, benar, timer;
  const pesan = kotakPesan(), soal = el('div', { className: 'kata' }), opsi = el('div');
  function soalBaru() {
    const a = acak(12) + 1, b = acak(12) + 1, op = ['+', '−', '×'][acak(3)];
    benar = op === '+' ? a + b : op === '−' ? a - b : a * b;
    soal.textContent = `${a} ${op} ${b}`;
    const pilihan = new Set([benar]);
    while (pilihan.size < 4) pilihan.add(benar + acak(11) - 5);
    opsi.replaceChildren(...kocok([...pilihan]).map(n => el('button', { onclick: () => {
      if (n === benar) skor++; else skor = Math.max(0, skor - 1);
      pesan.textContent = `Waktu ${waktu} · Skor ${skor}`;
      soalBaru();
    } }, String(n))));
  }
  function mulai() {
    clearInterval(timer);
    skor = 0; waktu = 30; pesan.textContent = 'Waktu 30 · Skor 0';
    timer = setInterval(() => {
      if (!soal.isConnected) return clearInterval(timer);
      pesan.textContent = `Waktu ${--waktu} · Skor ${skor}`;
      if (waktu <= 0) { clearInterval(timer); opsi.replaceChildren(); soal.textContent = ''; pesan.textContent = `⏰ Selesai! Skor ${skor}`; }
    }, 1000);
    soalBaru();
  }
  pesan.textContent = 'Jawab sebanyak mungkin dalam 30 detik.';
  area.append(el('button', { onclick: mulai }, '▶ Mulai'), pesan, soal, opsi);
}

function mainGeser(area) {
  let ubin, langkah;
  const pesan = kotakPesan(), grid = papanBaru('g4');
  const bersebelahan = (a, b) => Math.abs(a % 4 - b % 4) + Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) === 1;
  const beres = () => ubin.every((n, i) => n === (i + 1) % 16);
  function tukar(i) {
    const k = ubin.indexOf(0);
    if (!bersebelahan(i, k)) return false;
    [ubin[i], ubin[k]] = [ubin[k], ubin[i]];
    return true;
  }
  function gambar() {
    grid.replaceChildren(...ubin.map((n, i) => el('button', {
      style: n ? '' : 'visibility:hidden', disabled: beres(),
      onclick: () => { if (tukar(i)) { langkah++; gambar(); } } }, n ? String(n) : '')));
    pesan.textContent = beres() ? `🎉 Tersusun dalam ${langkah} langkah!` : `Langkah: ${langkah}`;
  }
  function baru() {
    ubin = [...Array(16).keys()].map(i => (i + 1) % 16);
    // Diacak dengan langkah sah, jadi selalu bisa diselesaikan.
    do { for (let i = 0; i < 300; i++) tukar(acak(16)); } while (beres());
    langkah = 0; gambar();
  }
  area.append(el('button', { onclick: baru }, 'Acak ulang'), pesan, grid);
  baru();
}

Object.assign(GAME, {
  angka: { judul: '🔢 Tebak Angka', main: mainAngka, cara: ['Tebak angka rahasia antara 1 dan 100.', 'Setiap tebakan diberi petunjuk terlalu kecil atau terlalu besar.'] },
  kata: { judul: '🔤 Tebak Kata', main: mainKata, cara: ['Tebak kata huruf demi huruf dengan bantuan petunjuk.', 'Kamu boleh salah 6 kali.'] },
  empat: { judul: '🔴 Empat Sebaris', main: mainEmpat, cara: ['Ketuk kolom untuk menjatuhkan keping.', 'Pemain pertama yang punya 4 keping sebaris (mendatar, tegak, atau miring) menang.'] },
  ranjau: { judul: '💣 Cari Ranjau', main: mainRanjau, cara: ['Buka semua kotak yang tidak berisi ranjau.', 'Angka menunjukkan jumlah ranjau di 8 kotak sekitarnya.', 'Ganti mode untuk memasang atau mencabut bendera.'] },
  tikus: { judul: '🐭 Pukul Tikus', main: mainTikus, cara: ['Tekan Mulai, lalu ketuk tikus sebelum pindah lubang.', 'Waktunya 30 detik.'] },
  warna: { judul: '🎨 Ingat Warna', main: mainWarna, cara: ['Perhatikan urutan warna yang menyala.', 'Ulangi urutannya. Setiap level bertambah satu warna.'] },
  hitung: { judul: '🧮 Hitung Cepat', main: mainHitung, cara: ['Pilih jawaban yang benar secepatnya.', 'Benar +1, salah −1. Waktunya 30 detik.'] },
  geser: { judul: '🧩 Puzzle Geser', main: mainGeser, cara: ['Ketuk angka di sebelah kotak kosong untuk menggesernya.', 'Susun 1 sampai 15 berurutan, kotak kosong di kanan bawah.'] },
});
menu();