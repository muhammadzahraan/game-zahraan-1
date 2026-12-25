'use strict';
// 9 game tambahan. File ini dimuat setelah seru5.js.

document.head.append(el('style', {}, `
.g15 { grid-template-columns: repeat(11, 1fr); max-width: 420px; gap: 2px; }
.g15 > button { background: #d6a56b; border-radius: 3px; opacity: 1; font-size: 1.1rem; }
.sudoku { grid-template-columns: repeat(9, 1fr); max-width: 420px; gap: 1px; }
.sudoku > button { border-radius: 2px; font-size: 1.2rem; opacity: 1; background: #f8fafc; color: #1d4ed8; }
.sudoku > button.tetap { color: #111827; background: #cbd5e1; }
.sudoku > button.pilih { background: #fde047; }
.sudoku > button.salah { color: #dc2626; }
.sudoku > button:nth-child(3n):not(:nth-child(9n)) { border-right: 3px solid #111827; }
.sudoku > button:nth-child(n+19):nth-child(-n+27), .sudoku > button:nth-child(n+46):nth-child(-n+54) { border-bottom: 3px solid #111827; }
.menara { display: flex; gap: .5rem; justify-content: center; }
.menara button { flex: 1; min-height: 11rem; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; margin: 0; padding: .4rem; }
.cakram { display: block; height: 1.3rem; border-radius: .6rem; margin-top: 3px; }
.congklak { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; max-width: 460px; margin: 0 auto; }
.congklak button { margin: 0; padding: .7rem 0; border-radius: 50%; background: #fcd34d; font-size: 1.2rem; }
.lumbung { font-size: 1.4rem; margin: .5rem; }
`));

const teksBesar = () => el('div', { className: 'kata' });

function mainLima(area) {
  const N = 11, TANDA = ['', '⚫', '⚪'];
  let papan, giliran, selesai, tunggu, ronde = 0;
  const pesan = kotakPesan(), grid = papanBaru('g15');
  const lawan = pilih('Lawan', [['bot', 'Lawan komputer'], ['teman', 'Lawan teman']], baru);
  // Panjang deretan milik p jika kotak i diisi.
  function deret(i, p) {
    return Math.max(...[[1, 0], [0, 1], [1, 1], [1, -1]].map(([dk, db]) => {
      let n = 1;
      for (const s of [1, -1]) {
        let k = i % N + dk * s, b = Math.floor(i / N) + db * s;
        while (k >= 0 && k < N && b >= 0 && b < N && papan[b * N + k] === p) { n++; k += dk * s; b += db * s; }
      }
      return n;
    }));
  }
  function gambar() {
    grid.replaceChildren(...papan.map((v, i) => el('button', {
      ariaLabel: `Baris ${Math.floor(i / N) + 1} kolom ${i % N + 1} ${TANDA[v]}`,
      onclick: () => { if (!v && !tunggu && !selesai) taruh(i); } }, TANDA[v])));
    pesan.textContent = selesai || `Giliran ${TANDA[giliran]}`;
  }
  function taruh(i) {
    const panjang = deret(i, giliran);
    papan[i] = giliran;
    if (panjang >= 5) selesai = `🏆 ${TANDA[giliran]} menang!`;
    else if (papan.every(Boolean)) selesai = 'Seri!';
    else giliran = 3 - giliran;
    gambar();
    if (!selesai && lawan.value === 'bot' && giliran === 2) {
      tunggu = true;
      const r = ronde;
      setTimeout(() => {
        if (r !== ronde) return;
        tunggu = false;
        // Nilai tiap kotak kosong: menyerang sedikit lebih diutamakan daripada bertahan.
        const nilai = j => 10 ** deret(j, 2) * 1.1 + 10 ** deret(j, 1) - Math.abs(j % N - 5) - Math.abs(Math.floor(j / N) - 5);
        const kosong = papan.flatMap((x, j) => x ? [] : [j]);
        taruh(kosong.sort((a, b) => nilai(b) - nilai(a))[0]);
      }, 400);
    }
  }
  function baru() { ronde++; papan = Array(N * N).fill(0); giliran = 1; selesai = ''; tunggu = false; gambar(); }
  area.append(lawan, el('button', { onclick: baru }, 'Ulang'), pesan, grid);
  baru();
}

function mainKode(area) {
  const WARNAKU = ['🔴', '🟠', '🟡', '🟢', '🔵', '🟣'];
  let rahasia, tebakan, coba, selesai;
  const pesan = kotakPesan(), kini = teksBesar(), riwayat = el('div');
  const tombol = el('div', {}, ...WARNAKU.map((w, i) => el('button', { onclick: () => isi(i) }, w)));
  function isi(i) {
    if (selesai) return;
    tebakan.push(i);
    if (tebakan.length === 4) periksa();
    kini.textContent = [0, 1, 2, 3].map(k => WARNAKU[tebakan[k]] ?? '⚪').join(' ');
  }
  function periksa() {
    const tepat = tebakan.filter((v, i) => v === rahasia[i]).length;
    const sama = WARNAKU.reduce((n, _, w) => n + Math.min(tebakan.filter(v => v === w).length, rahasia.filter(v => v === w).length), 0);
    coba++;
    riwayat.prepend(el('p', {}, `${tebakan.map(v => WARNAKU[v]).join('')}  ✅ ${tepat}  🔁 ${sama - tepat}`));
    selesai = tepat === 4 || coba === 10;
    pesan.textContent = tepat === 4 ? `🎉 Terpecahkan dalam ${coba} tebakan!`
      : selesai ? `😢 Kodenya ${rahasia.map(v => WARNAKU[v]).join('')}` : `Sisa tebakan: ${10 - coba}`;
    tebakan = [];
  }
  function baru() {
    rahasia = [0, 1, 2, 3].map(() => acak(6)); tebakan = []; coba = 0; selesai = false;
    riwayat.replaceChildren(); kini.textContent = '⚪ ⚪ ⚪ ⚪'; pesan.textContent = 'Tebak 4 warna rahasia.';
  }
  area.append(pesan, kini, tombol, el('button', { onclick: () => { tebakan.pop(); kini.textContent = [0, 1, 2, 3].map(k => WARNAKU[tebakan[k]] ?? '⚪').join(' '); } }, '⌫ Hapus'),
    el('button', { onclick: baru }, 'Ulang'), riwayat);
  baru();
}

function mainMenara(area) {
  let tiang, dipilih, langkah, jumlah = 4;
  const pesan = kotakPesan(), papan = el('div', { className: 'menara' });
  const tingkat = pilih('Jumlah cakram', [[3, '3 cakram'], [4, '4 cakram'], [5, '5 cakram']], () => { jumlah = +tingkat.value; baru(); });
  tingkat.value = 4;
  function klik(i) {
    if (dipilih === null) { if (tiang[i].length) dipilih = i; }
    else {
      const a = tiang[dipilih], b = tiang[i];
      if (i !== dipilih && (!b.length || b.at(-1) > a.at(-1))) { b.push(a.pop()); langkah++; }
      dipilih = null;
    }
    gambar();
  }
  function gambar() {
    papan.replaceChildren(...tiang.map((t, i) => el('button', { onclick: () => klik(i), ariaLabel: 'Tiang ' + (i + 1), style: dipilih === i ? 'background:#fde047' : '' },
      ...[...t].reverse().map(n => el('span', { className: 'cakram', style: `width:${20 + n * 16}%;background:${WARNA[n % 4]}` })))));
    pesan.textContent = tiang[2].length === jumlah ? `🎉 Selesai dalam ${langkah} langkah! (paling sedikit ${2 ** jumlah - 1})` : `Langkah: ${langkah}`;
  }
  function baru() { tiang = [[...Array(jumlah).keys()].map(i => jumlah - i), [], []]; dipilih = null; langkah = 0; gambar(); }
  area.append(tingkat, el('button', { onclick: baru }, 'Ulang'), pesan, papan);
  baru();
}

function mainSusun(area) {
  const KATA = ['RUMAH', 'SEPATU', 'JENDELA', 'PENSIL', 'HARIMAU', 'SEMANGKA', 'BINTANG', 'GUNUNG', 'KELAPA', 'PAYUNG', 'SEPEDA', 'BUNGA'];
  let kata, huruf, dipakai, skor = 0;
  const pesan = kotakPesan(), hasil = teksBesar(), pilihan = el('div');
  function gambar() {
    const jawab = dipakai.map(i => huruf[i]).join('');
    hasil.textContent = jawab.padEnd(kata.length, '_');
    pilihan.replaceChildren(...huruf.map((h, i) => el('button', { disabled: dipakai.includes(i), onclick: () => {
      dipakai.push(i); gambar();
      const s = dipakai.map(k => huruf[k]).join('');
      if (s === kata) { skor++; pesan.textContent = `🎉 Benar! Skor ${skor}`; }
      else if (s.length === kata.length) pesan.textContent = '❌ Belum tepat, tekan Hapus.';
    } }, h)));
  }
  function baru() {
    kata = KATA[acak(KATA.length)]; dipakai = [];
    do { huruf = kocok([...kata]); } while (huruf.join('') === kata);
    pesan.textContent = `Susun hurufnya menjadi kata · Skor ${skor}`;
    gambar();
  }
  area.append(pesan, hasil, pilihan, el('button', { onclick: () => { dipakai.pop(); gambar(); } }, '⌫ Hapus'), el('button', { onclick: baru }, 'Kata baru'));
  baru();
}

// Permainan waktu 30 detik: soalBaru mengisi layar dan memanggil jawab(benarAtauTidak).
function adu(area, soalBaru) {
  let skor, sisa, stop = () => {}, main = false;
  const pesan = kotakPesan(), soal = teksBesar(), opsi = el('div');
  function jawab(benar) {
    if (!main) return;
    skor = Math.max(0, skor + (benar ? 1 : -1));
    pesan.textContent = `${benar ? '✅' : '❌'} Waktu ${sisa} · Skor ${skor}`;
    soalBaru(soal, opsi, jawab);
  }
  function mulai() {
    stop(); skor = 0; sisa = 30; main = true;
    pesan.textContent = 'Waktu 30 · Skor 0';
    stop = ulangi(soal, () => {
      pesan.textContent = `Waktu ${--sisa} · Skor ${skor}`;
      if (sisa <= 0) { stop(); main = false; soal.textContent = ''; opsi.replaceChildren(); pesan.textContent = `⏰ Selesai! Skor ${skor}`; }
    }, 1000);
    soalBaru(soal, opsi, jawab);
  }
  pesan.textContent = 'Tekan Mulai.';
  area.append(el('button', { onclick: mulai }, '▶ Mulai'), pesan, soal, opsi);
}

const mainBenar = area => adu(area, (soal, opsi, jawab) => {
  const a = acak(20) + 1, b = acak(20) + 1, benar = !acak(2);
  soal.textContent = `${a} + ${b} = ${benar ? a + b : a + b + (acak(2) ? 1 : -1) * (acak(3) + 1)}`;
  opsi.replaceChildren(el('button', { onclick: () => jawab(benar) }, '✅ Benar'), el('button', { onclick: () => jawab(!benar) }, '❌ Salah'));
});

const mainStroop = area => adu(area, (soal, opsi, jawab) => {
  const DAFTAR = [['MERAH', '#f87171'], ['BIRU', '#60a5fa'], ['HIJAU', '#4ade80'], ['KUNING', '#fde047']];
  const teks = acak(4), warna = acak(4);
  soal.textContent = DAFTAR[teks][0];
  soal.style.color = DAFTAR[warna][1];
  opsi.replaceChildren(...DAFTAR.map(([nama], i) => el('button', { onclick: () => jawab(i === warna) }, nama)));
});

function mainBalon(area) {
  const kanvas = el('canvas', { width: 320, height: 420, className: 'layar-game' }), g = kanvas.getContext('2d');
  const pesan = kotakPesan();
  let balon = [], skor = 0, sisa = 0, hitung = 0, stop = () => {};
  function gambar() {
    g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, 320, 420);
    g.font = '38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    balon.forEach(b => g.fillText(b.ikon, b.x, b.y));
  }
  function langkah() {
    if (hitung++ % 22 === 0) balon.push({ x: 25 + acak(270), y: 445, v: 1.5 + Math.random() * 2, ikon: acak(6) ? '🎈' : '💣' });
    balon.forEach(b => { b.y -= b.v; });
    balon = balon.filter(b => b.y > -30);
    if (--sisa <= 0) { stop(); balon = []; pesan.textContent = `⏰ Selesai! Skor ${skor}`; }
    else pesan.textContent = `Waktu ${Math.ceil(sisa / 50)} · Skor ${skor}`;
    gambar();
  }
  kanvas.onpointerdown = e => {
    const r = kanvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 320, y = (e.clientY - r.top) / r.height * 420;
    const i = balon.findIndex(b => Math.hypot(b.x - x, b.y - y) < 28);
    if (i < 0) return;
    skor += balon[i].ikon === '💣' ? -5 : 1;
    balon.splice(i, 1);
  };
  area.append(el('button', { onclick: () => { stop(); balon = []; skor = 0; sisa = 1500; stop = ulangi(kanvas, langkah, 20); } }, '▶ Mulai'), pesan, kanvas);
  pesan.textContent = 'Pecahkan balon, jangan sentuh bom!';
  gambar();
}

function mainCongklak(area) {
  let biji, giliran, selesai;
  const pesan = kotakPesan(), papan = el('div');
  const lumbung = p => (p ? 15 : 7);
  const milik = (i, p) => (p ? i >= 8 && i <= 14 : i >= 0 && i <= 6);
  const lubang = p => [...Array(7).keys()].map(i => i + p * 8);
  function jalan(i) {
    let tangan = biji[i], catatan = '', lanjut = false;
    biji[i] = 0;
    for (let aman = 0; tangan && aman < 1000; aman++) {
      i = (i + 1) % 16;
      if (i === lumbung(1 - giliran)) continue; // lewati lumbung lawan
      biji[i]++; tangan--;
      if (tangan) continue;
      if (i === lumbung(giliran)) lanjut = true;
      else if (biji[i] > 1) { tangan = biji[i]; biji[i] = 0; } // lanjut menyebar
      else if (milik(i, giliran) && biji[14 - i]) { // tembak
        biji[lumbung(giliran)] += biji[14 - i] + 1;
        catatan = `Tembak ${biji[14 - i]} biji! `;
        biji[14 - i] = 0; biji[i] = 0;
      }
    }
    if (lanjut) catatan = 'Berakhir di lumbung, jalan lagi. ';
    else giliran = 1 - giliran;
    if ([0, 1].some(p => lubang(p).every(k => !biji[k]))) {
      for (const p of [0, 1]) for (const k of lubang(p)) { biji[lumbung(p)] += biji[k]; biji[k] = 0; }
      selesai = true;
    }
    gambar(catatan);
  }
  function gambar(catatan = '') {
    const tombol = k => el('button', { disabled: selesai || !milik(k, giliran) || !biji[k], ariaLabel: `Lubang ${k}, ${biji[k]} biji`, onclick: () => jalan(k) }, String(biji[k]));
    papan.replaceChildren(
      el('div', { className: 'lumbung' }, `🔵 Lumbung Pemain 2: ${biji[15]}`),
      el('div', { className: 'congklak' }, ...lubang(1).reverse().map(tombol), ...lubang(0).map(tombol)),
      el('div', { className: 'lumbung' }, `🔴 Lumbung Pemain 1: ${biji[7]}`));
    pesan.textContent = selesai ? (biji[7] === biji[15] ? 'Seri!' : `🏆 Pemain ${biji[7] > biji[15] ? 1 : 2} menang!`)
      : `${catatan}Giliran Pemain ${giliran + 1} ${giliran ? '(baris atas)' : '(baris bawah)'}`;
  }
  function baru() { biji = Array(16).fill(7); biji[7] = biji[15] = 0; giliran = 0; selesai = false; gambar(); }
  area.append(el('button', { onclick: baru }, 'Ulang'), pesan, papan);
  baru();
}

function mainSudoku(area) {
  let isi, tetap, pilihan;
  const pesan = kotakPesan(), grid = papanBaru('sudoku'), angka = el('div', { className: 'huruf' });
  const bentrok = i => isi[i] && isi.some((v, j) => j !== i && v === isi[i] && (j % 9 === i % 9 || Math.floor(j / 9) === Math.floor(i / 9) ||
    (Math.floor(j / 27) === Math.floor(i / 27) && Math.floor(j % 9 / 3) === Math.floor(i % 9 / 3))));
  function gambar() {
    grid.replaceChildren(...isi.map((v, i) => el('button', {
      className: [tetap[i] ? 'tetap' : '', i === pilihan ? 'pilih' : '', bentrok(i) ? 'salah' : ''].join(' '),
      onclick: () => { if (!tetap[i]) { pilihan = i; gambar(); } } }, v ? String(v) : '')));
    pesan.textContent = isi.every((v, i) => v && !bentrok(i)) ? '🎉 Sudoku selesai!' : 'Ketuk kotak kosong, lalu pilih angka.';
  }
  function baru() {
    // Mulai dari pola yang sah, lalu acak angka, baris, dan kolomnya.
    const urut = () => kocok([0, 1, 2]).flatMap(g => kocok([0, 1, 2]).map(i => g * 3 + i));
    const baris = urut(), kolom = urut(), ganti = kocok([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    isi = baris.flatMap(r => kolom.map(c => ganti[(r * 3 + Math.floor(r / 3) + c) % 9]));
    kocok([...Array(81).keys()]).slice(0, 40).forEach(i => { isi[i] = 0; });
    tetap = isi.map(Boolean); pilihan = -1; gambar();
  }
  angka.append(...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => el('button', { onclick: () => { if (pilihan >= 0) { isi[pilihan] = n; gambar(); } } }, n ? String(n) : '⌫')));
  area.append(el('button', { onclick: baru }, 'Soal baru'), pesan, grid, angka);
  baru();
}

Object.assign(GAME, {
  lima: g('⚪ Lima Sebaris', mainLima, 'Bergantian menaruh batu.', 'Pertama yang punya 5 batu sebaris menang.'),
  kode: g('🕵️ Tebak Kode', mainKode, 'Tebak 4 warna rahasia dalam 10 kesempatan. Warna boleh berulang.', '✅ = warna dan posisi tepat. 🔁 = warna benar, posisi salah.'),
  menara: g('🗼 Menara Hanoi', mainMenara, 'Pindahkan semua cakram ke tiang paling kanan.', 'Ketuk tiang asal, lalu tiang tujuan. Cakram besar tidak boleh di atas cakram kecil.'),
  susun: g('🔠 Susun Huruf', mainSusun, 'Ketuk huruf secara berurutan untuk membentuk kata.'),
  benar: g('✔️ Benar atau Salah', mainBenar, 'Tentukan apakah hitungannya benar. Waktu 30 detik.'),
  stroop: g('🌈 Warna Tipuan', mainStroop, 'Pilih WARNA hurufnya, bukan kata yang tertulis. Waktu 30 detik.'),
  balon: g('🎈 Pecah Balon', mainBalon, 'Ketuk balon untuk memecahkannya. Bom mengurangi 5 poin.'),
  congklak: g('🐚 Congklak', mainCongklak, 'Dua pemain. Pilih salah satu lubangmu; bijinya disebar satu per satu berlawanan arah jarum jam.',
    'Biji terakhir di lumbungmu: jalan lagi. Di lubang berisi: ambil dan sebar lagi.',
    'Di lubang kosong milikmu: ambil biji lawan di seberangnya (tembak).', 'Selesai saat satu sisi kosong. Biji terbanyak di lumbung menang.'),
  sudoku: g('9️⃣ Sudoku', mainSudoku, 'Isi angka 1 sampai 9 tanpa berulang di tiap baris, kolom, dan kotak 3×3.', 'Angka merah berarti bentrok.'),
});
menu();