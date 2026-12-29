'use strict';
// Game tambahan: Ular Lapar dan Kartu Ingatan.
// File ini dimuat setelah app.js.

document.head.append(el('style', {}, `
.menu button:nth-child(6) { background: linear-gradient(135deg, #84cc16, #15803d); animation-delay: .4s; }
.menu button:nth-child(7) { background: linear-gradient(135deg, #a855f7, #6d28d9); animation-delay: .48s; }
.arena { display: block; margin: 0 auto; width: min(100%, 420px); background: #052e16; border: 3px solid #4ade80; border-radius: 1rem; touch-action: none; }
.arah { display: grid; grid-template-columns: repeat(3, 4.5rem); justify-content: center; }
.arah button { font-size: 1.4rem; }
.kartu { grid-template-columns: repeat(4, 1fr); gap: 6px; max-width: 420px; }
.kartu > button { font-size: 2.4rem; border-radius: .8rem; background: #7c3aed; opacity: 1; }
.kartu > button.buka { background: #fef9c3; }
`));

function mainLapar(area) {
  const N = 17, P = 20; // jumlah kotak per sisi dan ukuran kotak
  const kanvas = el('canvas', { width: N * P, height: N * P, className: 'arena' });
  const g = kanvas.getContext('2d');
  const pesan = el('div', { className: 'pesan' });
  let ular, arah, berikut, apel, skor, timer = null;

  function taruhApel() {
    do { apel = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; }
    while (ular.some(([x, y]) => x === apel[0] && y === apel[1]));
  }
  function gambar() {
    g.clearRect(0, 0, kanvas.width, kanvas.height);
    g.font = P + 'px sans-serif';
    g.textBaseline = 'top';
    g.fillStyle = '#fff';
    g.fillText('🍎', apel[0] * P, apel[1] * P);
    ular.forEach(([x, y], i) => {
      g.fillStyle = i === 0 ? '#fde047' : '#4ade80';
      g.fillRect(x * P + 1, y * P + 1, P - 2, P - 2);
    });
    window.gambar3D?.(kanvas, N, ular, apel); // tampilan 3D kalau dipilih
  }
  function selesai() {
    clearInterval(timer);
    timer = null;
    pesan.textContent = `💥 Tabrakan! Skor ${skor}`;
  }
  function langkah() {
    if (!kanvas.isConnected) return clearInterval(timer); // sudah keluar dari game
    arah = berikut;
    const kepala = [ular[0][0] + arah[0], ular[0][1] + arah[1]];
    const makan = kepala[0] === apel[0] && kepala[1] === apel[1];
    const badan = makan ? ular : ular.slice(0, -1);
    if (kepala.some(v => v < 0 || v >= N) || badan.some(([x, y]) => x === kepala[0] && y === kepala[1])) return selesai();
    ular = [kepala, ...badan];
    if (makan) {
      skor++;
      pesan.textContent = `Skor ${skor}`;
      taruhApel();
      jalankan(); // makin cepat
    }
    gambar();
  }
  function jalankan() {
    clearInterval(timer);
    timer = setInterval(langkah, Math.max(70, 180 - skor * 5));
  }
  function siapkan() {
    clearInterval(timer);
    timer = null;
    ular = [[8, 8], [7, 8], [6, 8]];
    arah = berikut = [1, 0];
    skor = 0;
    taruhApel();
    gambar();
    pesan.textContent = 'Tekan Mulai atau tombol arah';
  }
  function mulai() {
    if (timer) return;
    if (!pesan.textContent.startsWith('Tekan')) siapkan();
    pesan.textContent = 'Skor 0';
    jalankan();
  }
  function belok(x, y) {
    if (!timer) mulai();
    if (x !== -arah[0] || y !== -arah[1]) berikut = [x, y]; // tidak boleh balik arah
  }

  const TOMBOL = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  function keyboard(e) {
    if (!kanvas.isConnected) return document.removeEventListener('keydown', keyboard);
    if (TOMBOL[e.key]) { e.preventDefault(); belok(...TOMBOL[e.key]); }
  }
  document.addEventListener('keydown', keyboard);

  const tombol = (ikon, x, y, kol, baris) =>
    el('button', { onclick: () => belok(x, y), style: `grid-area:${baris}/${kol}` }, ikon);
  area.append(pesan, kanvas,
    el('button', { onclick: e => { e.target.blur(); if (timer) siapkan(); mulai(); } }, '▶ Mulai'),
    el('div', { className: 'arah' }, tombol('⬆️', 0, -1, 2, 1), tombol('⬅️', -1, 0, 1, 2), tombol('⬇️', 0, 1, 2, 2), tombol('➡️', 1, 0, 3, 2)));
  siapkan();
}

function mainIngatan(area) {
  const IKON = ['🐶', '🐱', '🐼', '🦊', '🐸', '🐵', '🦁', '🐰'];
  const pesan = el('div', { className: 'pesan' }), grid = el('div', { className: 'papan kartu' });
  let kartu, buka, cocok, coba, tunggu, ronde = 0;

  function gambar() {
    grid.replaceChildren(...kartu.map((ikon, i) => {
      const terlihat = buka.includes(i) || cocok.has(i);
      return el('button', { className: terlihat ? 'buka' : '', disabled: terlihat, onclick: () => pilihKartu(i) }, terlihat ? ikon : '❓');
    }));
    pesan.textContent = cocok.size === kartu.length ? `🎉 Hebat! Selesai dalam ${coba} percobaan.` : `Percobaan: ${coba}`;
  }
  function pilihKartu(i) {
    if (tunggu) return;
    buka.push(i);
    if (buka.length === 2) {
      coba++;
      const [a, b] = buka;
      if (kartu[a] === kartu[b]) {
        cocok.add(a).add(b);
        buka = [];
      } else {
        tunggu = true;
        const r = ronde;
        setTimeout(() => { if (r === ronde) { buka = []; tunggu = false; gambar(); } }, 800);
      }
    }
    gambar();
  }
  function baru() {
    ronde++;
    kartu = [...IKON, ...IKON];
    for (let i = kartu.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [kartu[i], kartu[j]] = [kartu[j], kartu[i]];
    }
    buka = []; cocok = new Set(); coba = 0; tunggu = false;
    gambar();
  }
  area.append(el('button', { onclick: baru }, 'Acak ulang'), pesan, grid);
  baru();
}

GAME.lapar = { judul: '🍎 Ular Lapar', main: mainLapar, cara: [
  'Tekan Mulai, lalu arahkan ular dengan tombol panah di layar atau keyboard.',
  'Makan apel untuk menambah skor. Ular makin panjang dan makin cepat.',
  'Jangan menabrak dinding atau badan sendiri.'] };
GAME.ingatan = { judul: '🃏 Kartu Ingatan', main: mainIngatan, cara: [
  'Buka dua kartu. Kalau gambarnya sama, kartu tetap terbuka.',
  'Kalau berbeda, kartu tertutup lagi, jadi ingat posisinya.',
  'Temukan 8 pasang dengan percobaan sesedikit mungkin.'] };
menu();