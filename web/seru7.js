'use strict';
// Platformer "Petualangan Katak". File ini dimuat setelah seru6.js.

const KATAK = { U: 24, BARIS: 10, L: 18, T: 20 }; // ukuran petak, tinggi peta, lebar & tinggi katak

// tanah: [dari, sampai]; papan: [kolom, baris, panjang]; duri: kolom; siput: [dari, sampai]
const LEVEL_KATAK = [
  { panjang: 48, tanah: [[0, 13], [16, 29], [32, 47]], papan: [[8, 6, 3], [21, 6, 4], [36, 6, 3]], duri: [23], siput: [[34, 41]] },
  { panjang: 56, tanah: [[0, 9], [13, 20], [24, 33], [37, 55]], papan: [[11, 6, 2], [27, 6, 3], [42, 6, 3], [47, 4, 3]], duri: [17, 29, 30], siput: [[42, 50]] },
  { panjang: 64, tanah: [[0, 8], [12, 17], [21, 25], [29, 40], [44, 50], [54, 63]], papan: [[10, 6, 2], [33, 6, 3], [52, 6, 2]], duri: [15, 34, 35, 47], siput: [[21, 25], [56, 59]] },
  { panjang: 60, tanah: [[0, 9], [13, 18], [22, 27], [31, 42], [46, 59]], papan: [[10, 6, 2], [19, 6, 2], [34, 6, 4]], duri: [16, 25, 49, 53], siput: [[39, 42]] },
  { panjang: 64, tanah: [[0, 7], [20, 27], [41, 48], [61, 63]], papan: [[9, 6, 3], [14, 5, 3], [30, 6, 3], [35, 5, 3], [50, 6, 3], [55, 5, 3]], duri: [24, 45], siput: [] },
  { panjang: 66, tanah: [[0, 30], [34, 65]], papan: [[14, 6, 3], [18, 4, 3], [48, 6, 3], [52, 4, 3]], duri: [11, 25, 40, 59], siput: [[13, 23], [43, 56]] },
  { panjang: 68, tanah: [[0, 8], [12, 15], [19, 22], [26, 29], [33, 36], [40, 50], [54, 67]], papan: [[44, 6, 3]], duri: [57, 61], siput: [[48, 50]] },
  { panjang: 70, tanah: [[0, 10], [24, 38], [52, 69]], papan: [[12, 6, 2], [16, 4, 2], [20, 6, 2], [40, 6, 2], [44, 4, 2], [48, 6, 2]], duri: [28, 33, 57, 62], siput: [[35, 38], [64, 66]] },
  { panjang: 76, tanah: [[0, 8], [12, 24], [28, 33], [37, 50], [54, 58], [62, 75]], papan: [[17, 6, 2], [42, 6, 3], [59, 6, 2]], duri: [15, 30, 31, 46, 65, 69], siput: [[20, 24], [38, 41]] },
  { panjang: 84, tanah: [[0, 7], [11, 16], [30, 40], [44, 47], [60, 68], [72, 83]], papan: [[19, 6, 3], [24, 5, 3], [50, 6, 2], [54, 5, 3], [33, 6, 3]], duri: [14, 38, 63, 64, 76], siput: [[65, 68], [78, 80]] },
];

function petaKatak(lv) {
  const peta = Array.from({ length: KATAK.BARIS }, () => Array(lv.panjang).fill('.'));
  for (const [a, b] of lv.tanah) for (let k = a; k <= b; k++) peta[8][k] = peta[9][k] = '#';
  for (const [k, b, n] of lv.papan) for (let i = 0; i < n; i++) { peta[b][k + i] = '#'; peta[b - 1][k + i] = 'o'; }
  for (const k of lv.duri) peta[7][k] = '^';
  for (let k = 5; k < lv.panjang - 4; k += 4) if (peta[7][k] === '.' && peta[8][k] === '#') peta[7][k] = 'o';
  peta[7][lv.panjang - 2] = 'F';
  return peta;
}

// Satu langkah fisika: gerak mendatar lalu tegak, berhenti jika menabrak petak padat.
function gerakKatak(peta, p, kiri, kanan, lompat) {
  const { U, L, T } = KATAK;
  const padat = (x, y) => peta[Math.floor(y / U)]?.[Math.floor(x / U)] === '#';
  const nabrak = (x, y) => padat(x, y) || padat(x + L - 1, y) || padat(x, y + T - 1) || padat(x + L - 1, y + T - 1);
  let { x, y, vy, diTanah } = p;
  if (lompat && diTanah) vy = -8.6;
  vy = Math.min(vy + 0.45, 9);
  const dx = (kanan ? 3 : 0) - (kiri ? 3 : 0);
  for (let i = 0; i < Math.abs(dx); i++) {
    const nx = x + Math.sign(dx);
    if (nx < 0 || nx > peta[0].length * U - L || nabrak(nx, y)) break;
    x = nx;
  }
  diTanah = false;
  const arah = Math.sign(vy);
  let sisa = Math.abs(vy);
  while (sisa > 0) {
    const s = Math.min(1, sisa), ny = y + arah * s;
    if (nabrak(x, ny)) {
      if (arah > 0) { diTanah = true; y = Math.floor((ny + T - 1) / U) * U - T; }
      vy = 0;
      break;
    }
    y = ny; sisa -= s;
  }
  return { x, y, vy, diTanah };
}

function mainKatak(area) {
  const { U, L, T } = KATAK;
  const kanvas = el('canvas', { width: 360, height: 240, className: 'layar-game', style: 'width:100%;max-width:540px' });
  const g2 = kanvas.getContext('2d'), pesan = kotakPesan();
  const tekan = { kiri: false, kanan: false, lompat: false };
  let level = 0, peta, p, siput, koin, nyawa, selesai, stop = () => {};

  const awal = pilih('Mulai dari level', LEVEL_KATAK.map((_, i) => [i, `Mulai dari level ${i + 1}`]), () => {});

  function mulaiDiAwal() { p = { x: 30, y: 8 * U - T, vy: 0, diTanah: true }; }
  function muat() {
    const lv = LEVEL_KATAK[level];
    peta = petaKatak(lv);
    siput = lv.siput.map(([a, b]) => ({ a: a * U, b: b * U, x: b * U, v: -1 }));
    mulaiDiAwal();
  }
  function gambar() {
    const kamera = Math.max(0, Math.min(p.x - 150, peta[0].length * U - 360));
    g2.fillStyle = '#7dd3fc'; g2.fillRect(0, 0, 360, 240);
    g2.textAlign = 'center'; g2.textBaseline = 'middle';
    peta.forEach((baris, r) => baris.forEach((s, k) => {
      const x = k * U - kamera, y = r * U;
      if (x < -U || x > 360) return;
      if (s === '#') {
        g2.fillStyle = '#92400e'; g2.fillRect(x, y, U, U);
        g2.fillStyle = '#4ade80'; if (peta[r - 1]?.[k] !== '#') g2.fillRect(x, y, U, 6);
      } else if (s === '^') {
        g2.fillStyle = '#475569'; g2.beginPath();
        g2.moveTo(x, y + U); g2.lineTo(x + 6, y + 8); g2.lineTo(x + 12, y + U); g2.lineTo(x + 18, y + 8); g2.lineTo(x + U, y + U); g2.fill();
      } else if (s === 'o') {
        g2.fillStyle = '#facc15'; g2.beginPath(); g2.arc(x + 12, y + 12, 7, 0, 7); g2.fill();
      } else if (s === 'F') {
        g2.font = '24px sans-serif'; g2.fillStyle = '#000'; g2.fillText('🚩', x + 12, y + 12);
      }
    }));
    g2.font = '22px sans-serif'; g2.fillStyle = '#000';
    siput.forEach(s => g2.fillText('🐌', s.x - kamera + 12, 8 * U - 11));
    g2.fillText('🐸', p.x - kamera + L / 2, p.y + T / 2);
  }
  function info() { pesan.textContent = `Level ${level + 1}/${LEVEL_KATAK.length} · 🪙 ${koin} · ${'❤️'.repeat(nyawa)}`; }
  function kalah() {
    if (--nyawa <= 0) { selesai = true; stop(); pesan.textContent = `💥 Game over! Koin ${koin}. Tekan Mulai.`; return; }
    mulaiDiAwal(); info();
  }
  function langkah() {
    p = gerakKatak(peta, p, tekan.kiri, tekan.kanan, tekan.lompat);
    for (const s of siput) { s.x += s.v; if (s.x <= s.a || s.x >= s.b) s.v *= -1; }
    // Ambil koin, kena duri, atau sampai bendera.
    const r = Math.floor((p.y + T / 2) / U), k = Math.floor((p.x + L / 2) / U), isi = peta[r]?.[k];
    if (isi === 'o') { peta[r][k] = '.'; koin++; info(); }
    const kenaDuri = isi === '^';
    const i = siput.findIndex(s => Math.abs(s.x + 12 - (p.x + L / 2)) < 17 && p.y + T > 8 * U - 16);
    if (i >= 0 && p.vy > 1) { siput.splice(i, 1); p.vy = -6; koin += 2; info(); } // diinjak
    else if (i >= 0 || kenaDuri || p.y > 250) kalah();
    else if (isi === 'F') {
      if (++level === LEVEL_KATAK.length) { level = 0; selesai = true; stop(); pesan.textContent = `🏆 Semua level tamat! Koin ${koin}.`; return; }
      nyawa = Math.min(nyawa + 1, 5); // bonus nyawa tiap naik level
      muat(); info();
    }
    if (!selesai) gambar();
  }
  function mulai() {
    stop(); level = Number(awal.value); koin = 0; nyawa = 3; selesai = false; muat(); info(); gambar();
    stop = ulangi(kanvas, langkah, 20);
  }

  const tombol = (nama, ikon) => el('button', {
    ariaLabel: nama, style: 'touch-action:none;user-select:none;min-width:5rem;font-size:1.6rem',
    onpointerdown: e => { e.preventDefault(); tekan[nama] = true; },
    onpointerup: () => { tekan[nama] = false; }, onpointerleave: () => { tekan[nama] = false; }, onpointercancel: () => { tekan[nama] = false; },
    oncontextmenu: e => e.preventDefault(),
  }, ikon);
  const PETA_TOMBOL = { ArrowLeft: 'kiri', ArrowRight: 'kanan', ArrowUp: 'lompat', ' ': 'lompat' };
  function keyboard(e) {
    if (!kanvas.isConnected) { document.removeEventListener('keydown', keyboard); document.removeEventListener('keyup', keyboard); return; }
    const nama = PETA_TOMBOL[e.key];
    if (nama) { e.preventDefault(); tekan[nama] = e.type === 'keydown'; }
  }
  document.addEventListener('keydown', keyboard);
  document.addEventListener('keyup', keyboard);

  area.append(pesan, kanvas,
    el('div', {}, tombol('kiri', '⬅️'), tombol('kanan', '➡️'), tombol('lompat', '⤴️')),
    awal, el('button', { onclick: e => { e.target.blur(); mulai(); } }, '▶ Mulai'));
  koin = 0; nyawa = 3; muat(); gambar();
  pesan.textContent = 'Tekan Mulai.';
}

GAME.katak = { judul: '🐸 Petualangan Katak', main: mainKatak, cara: [
  'Gerak dengan tombol panah, lompat dengan ⤴️, panah atas, atau spasi.',
  'Ambil koin dan capai bendera di ujung level.',
  'Hindari duri dan jurang. Siput bisa dikalahkan kalau diinjak dari atas.',
  'Ada 10 level. Mulai dengan 3 nyawa, bonus 1 tiap naik level (paling banyak 5).',
  'Kalah? Pilih level di bawah layar untuk mulai dari sana.'] };
menu();