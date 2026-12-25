'use strict';
// Game Reversi. File ini dimuat setelah seru4.js.

document.head.append(el('style', {}, `
.reversi { grid-template-columns: repeat(8, 1fr); max-width: 420px; gap: 2px; }
.reversi > button { font-size: 1.5rem; background: #15803d; border-radius: 4px; opacity: 1; }
.reversi > button.bisa { background: #4ade80; }
`));

function mainReversi(area) {
  const KEPING = ['', '⚫', '⚪'];
  let papan, giliran, tunggu, ronde = 0;
  const pesan = kotakPesan(), grid = papanBaru('reversi');
  const lawan = pilih('Lawan', [['bot', 'Lawan komputer'], ['teman', 'Lawan teman']], baru);

  // Daftar keping lawan yang terbalik jika pemain p menaruh di kotak i.
  function terbalik(i, p) {
    if (papan[i]) return [];
    const hasil = [];
    for (const [dk, db] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const deret = [];
      let k = i % 8 + dk, b = Math.floor(i / 8) + db;
      while (k >= 0 && k < 8 && b >= 0 && b < 8 && papan[b * 8 + k] === 3 - p) { deret.push(b * 8 + k); k += dk; b += db; }
      if (deret.length && k >= 0 && k < 8 && b >= 0 && b < 8 && papan[b * 8 + k] === p) hasil.push(...deret);
    }
    return hasil;
  }
  const langkah = p => [...Array(64).keys()].filter(i => terbalik(i, p).length);
  const giliranBot = () => lawan.value === 'bot' && giliran === 2;

  function gambar(catatan = '') {
    const bisa = langkah(giliran);
    const [hitam, putih] = [1, 2].map(p => papan.filter(v => v === p).length);
    grid.replaceChildren(...papan.map((v, i) => el('button', {
      className: !giliranBot() && bisa.includes(i) ? 'bisa' : '',
      ariaLabel: `Baris ${Math.floor(i / 8) + 1} kolom ${i % 8 + 1} ${KEPING[v]}`,
      onclick: () => { if (!tunggu && !giliranBot() && bisa.includes(i)) taruh(i); } }, KEPING[v])));
    const skor = `⚫ ${hitam} : ${putih} ⚪`;
    pesan.textContent = bisa.length ? `${catatan}Giliran ${KEPING[giliran]} · ${skor}`
      : (hitam === putih ? 'Seri!' : `🏆 ${KEPING[hitam > putih ? 1 : 2]} menang!`) + ` ${skor}`;
  }
  function taruh(i) {
    for (const j of [i, ...terbalik(i, giliran)]) papan[j] = giliran;
    let catatan = '';
    giliran = 3 - giliran;
    if (!langkah(giliran).length && langkah(3 - giliran).length) {
      catatan = `${KEPING[giliran]} tidak bisa jalan. `;
      giliran = 3 - giliran;
    }
    gambar(catatan);
    jalanBot();
  }
  function jalanBot() {
    if (!giliranBot() || !langkah(2).length) return;
    tunggu = true;
    const r = ronde;
    setTimeout(() => {
      if (r !== ronde || !grid.isConnected) return;
      tunggu = false;
      // Komputer menyukai pojok, lalu langkah yang membalik paling banyak.
      const nilai = i => terbalik(i, 2).length + ([0, 7, 56, 63].includes(i) ? 100 : 0);
      taruh(langkah(2).sort((a, b) => nilai(b) - nilai(a))[0]);
    }, 600);
  }
  function baru() {
    ronde++; tunggu = false; giliran = 1;
    papan = Array(64).fill(0);
    papan[27] = papan[36] = 2;
    papan[28] = papan[35] = 1;
    gambar();
  }
  area.append(lawan, el('button', { onclick: baru }, 'Ulang'), pesan, grid);
  baru();
}

GAME.reversi = { judul: '⚫ Reversi', main: mainReversi, cara: [
  'Hitam jalan pertama. Ketuk kotak hijau muda untuk menaruh keping.',
  'Jepit keping lawan di antara kepingmu (lurus atau miring) untuk membaliknya.',
  'Kalau tidak bisa jalan, giliran dilewati. Pemilik keping terbanyak di akhir menang.'] };
menu();