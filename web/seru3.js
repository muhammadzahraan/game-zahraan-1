'use strict';
// Game arcade tambahan. File ini dimuat setelah seru2.js.

document.head.append(el('style', {}, `
.layar-game { display: block; margin: 0 auto; max-width: 100%; max-height: 65vh; border-radius: 1rem; border: 3px solid #fde047; touch-action: none; cursor: pointer; }
.gabung > div { background: #ffffff22; border-radius: .6rem; font-size: 1.5rem; font-weight: 700; color: #111827; }
.kendali button { font-size: 1.4rem; min-width: 3.6rem; }
`));

// Membuat kanvas, tampilan skor, dan loop permainan yang berhenti saat keluar.
function arena(area, lebar, tinggi) {
  const kanvas = el('canvas', { width: lebar, height: tinggi, className: 'layar-game' });
  const pesan = el('div', { className: 'pesan' });
  let timer = null;
  const a = {
    kanvas, pesan, g: kanvas.getContext('2d'),
    get jalan() { return timer !== null; },
    skor(n) { pesan.textContent = `Skor ${n}`; },
    mulai(langkah, ms) {
      a.stop();
      timer = setInterval(() => (kanvas.isConnected ? langkah() : a.stop()), ms);
    },
    stop() { clearInterval(timer); timer = null; },
    selesai(n) {
      a.stop();
      pesan.textContent = `💥 Selesai! Skor ${n}`;
    },
    keyboard(peta) {
      function tekan(e) {
        if (!kanvas.isConnected) return document.removeEventListener('keydown', tekan);
        if (peta[e.key]) { e.preventDefault(); peta[e.key](); }
      }
      document.addEventListener('keydown', tekan);
    },
    kotak(x, y, l, t, warna) { a.g.fillStyle = warna; a.g.fillRect(x, y, l, t); },
    emoji(teks, x, y, ukuran) {
      a.g.font = ukuran + 'px sans-serif';
      a.g.textAlign = 'center';
      a.g.textBaseline = 'middle';
      a.g.fillStyle = '#fff';
      a.g.fillText(teks, x, y);
    },
  };
  area.append(pesan, kanvas);
  return a;
}
const tombolMulai = fn => el('button', { onclick: e => { e.target.blur(); fn(); } }, '▶ Mulai');

function mainLebah(area) {
  const a = arena(area, 320, 440);
  let y, v, batang, skor, hitung;
  function siapkan() { y = 220; v = 0; batang = []; skor = 0; hitung = 0; gambar(); }
  function gambar() {
    a.kotak(0, 0, 320, 440, '#7dd3fc');
    for (const b of batang) {
      a.kotak(b.x, 0, 46, b.celah, '#92400e');
      a.kotak(b.x, b.celah + 140, 46, 440, '#92400e');
      a.emoji('🌿', b.x + 23, b.celah - 8, 34);
      a.emoji('🌻', b.x + 23, b.celah + 148, 34);
    }
    a.emoji('🐝', 80, y, 30);
  }
  function langkah() {
    v += 0.45; y += v;
    if (hitung++ % 85 === 0) batang.push({ x: 320, celah: 40 + Math.random() * 220, lewat: false });
    for (const b of batang) {
      b.x -= 2.6;
      if (!b.lewat && b.x + 46 < 80) { b.lewat = true; skor++; a.skor(skor); }
    }
    batang = batang.filter(b => b.x > -50);
    gambar();
    const kena = batang.some(b => 92 > b.x && 68 < b.x + 46 && (y - 10 < b.celah || y + 10 > b.celah + 140));
    if (kena || y > 430 || y < 0) a.selesai(skor);
  }
  function kepak() {
    if (!a.jalan) { siapkan(); a.skor(0); a.mulai(langkah, 20); }
    v = -6.5;
  }
  a.kanvas.onpointerdown = kepak;
  a.keyboard({ ' ': kepak, ArrowUp: kepak });
  area.append(tombolMulai(kepak));
  a.pesan.textContent = 'Ketuk layar atau tekan spasi untuk terbang.';
  siapkan();
}

function mainLari(area) {
  const a = arena(area, 360, 220);
  let y, v, rintangan, jarak, jeda, laju;
  const TANAH = 180;
  function siapkan() { y = TANAH; v = 0; rintangan = []; jarak = 0; jeda = 60; laju = 4; gambar(); }
  function gambar() {
    a.kotak(0, 0, 360, 220, '#1e1b4b');
    a.kotak(0, TANAH + 14, 360, 26, '#65a30d');
    for (const r of rintangan) a.emoji(r.ikon, r.x, TANAH, 28);
    a.emoji('🐇', 60, y, 34);
  }
  function langkah() {
    v += 0.6; y = Math.min(TANAH, y + v);
    laju += 0.002; jarak++;
    if (--jeda <= 0) {
      rintangan.push({ x: 380, ikon: ['🌵', '🪨', '🍄'][Math.floor(Math.random() * 3)] });
      jeda = 55 + Math.random() * 55;
    }
    for (const r of rintangan) r.x -= laju;
    rintangan = rintangan.filter(r => r.x > -20);
    gambar();
    const skor = Math.floor(jarak / 10);
    a.skor(skor);
    if (rintangan.some(r => Math.abs(r.x - 60) < 22 && y > TANAH - 24)) a.selesai(skor);
  }
  function lompat() {
    if (!a.jalan) { siapkan(); a.mulai(langkah, 20); }
    if (y >= TANAH) v = -11;
  }
  a.kanvas.onpointerdown = lompat;
  a.keyboard({ ' ': lompat, ArrowUp: lompat });
  area.append(tombolMulai(lompat));
  a.pesan.textContent = 'Ketuk layar atau tekan spasi untuk melompat.';
  siapkan();
}

function mainBata(area) {
  const a = arena(area, 320, 420);
  const WARNA_BATA = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];
  let papan, bola, bata, skor, nyawa, level;
  function susun() {
    bata = [];
    for (let b = 0; b < 5; b++) for (let k = 0; k < 7; k++) bata.push({ x: 6 + k * 44, y: 40 + b * 20, b });
  }
  function lempar() { bola = { x: 160, y: 370, dx: 2.5 * (Math.random() < 0.5 ? -1 : 1), dy: -3 - level * 0.4 }; }
  function siapkan() { papan = 160; skor = 0; nyawa = 3; level = 1; susun(); lempar(); gambar(); }
  function gambar() {
    a.kotak(0, 0, 320, 420, '#0f172a');
    for (const t of bata) a.kotak(t.x, t.y, 40, 16, WARNA_BATA[t.b]);
    a.kotak(papan - 35, 390, 70, 10, '#f9fafb');
    a.emoji('⚪', bola.x, bola.y, 14);
    a.emoji('❤️'.repeat(nyawa), 280, 18, 14);
  }
  function langkah() {
    bola.x += bola.dx; bola.y += bola.dy;
    if (bola.x < 7 || bola.x > 313) { bola.dx *= -1; bola.x = Math.max(7, Math.min(313, bola.x)); }
    if (bola.y < 7) bola.dy = Math.abs(bola.dy);
    if (bola.dy > 0 && bola.y >= 383 && bola.y <= 398 && Math.abs(bola.x - papan) < 42) {
      bola.dy = -Math.abs(bola.dy);
      bola.dx = (bola.x - papan) / 9; // arah pantul tergantung titik sentuh
    }
    const i = bata.findIndex(t => bola.x > t.x - 6 && bola.x < t.x + 46 && bola.y > t.y - 6 && bola.y < t.y + 22);
    if (i >= 0) { bata.splice(i, 1); bola.dy *= -1; skor += 10; a.skor(skor); }
    if (!bata.length) { level++; susun(); lempar(); }
    if (bola.y > 425) {
      if (--nyawa === 0) { gambar(); return a.selesai(skor); }
      lempar();
    }
    gambar();
  }
  function mulai() { siapkan(); a.skor(0); a.mulai(langkah, 16); }
  const geser = x => { papan = Math.max(35, Math.min(285, x)); if (!a.jalan) gambar(); };
  a.kanvas.onpointermove = a.kanvas.onpointerdown = e => {
    const r = a.kanvas.getBoundingClientRect();
    geser((e.clientX - r.left) / r.width * 320);
  };
  a.keyboard({ ArrowLeft: () => geser(papan - 30), ArrowRight: () => geser(papan + 30) });
  area.append(tombolMulai(mulai));
  a.pesan.textContent = 'Geser jari atau mouse untuk menggerakkan papan.';
  siapkan();
}

function mainBalok(area) {
  const L = 9, T = 16, S = 24;
  // Susunan balok buatan sendiri: ukuran 2 sampai 4 kotak.
  const BENTUK = [[[1, 1]], [[1, 1, 1]], [[1, 0], [1, 1]], [[1, 1], [1, 1]], [[1, 1, 1], [0, 1, 0]], [[1, 0, 1], [1, 1, 1]], [[1, 1, 0], [0, 1, 1]]];
  const CAT = ['#f472b6', '#38bdf8', '#a3e635', '#fbbf24', '#c084fc', '#fb7185', '#2dd4bf'];
  const a = arena(area, L * S, T * S);
  let isi, balok, bx, by, warna, skor;
  const muat = (b, x, y) => b.every((baris, j) => baris.every((v, i) =>
    !v || (x + i >= 0 && x + i < L && y + j < T && !isi[y + j][x + i])));
  function baruBalok() {
    const n = Math.floor(Math.random() * BENTUK.length);
    balok = BENTUK[n]; warna = CAT[n]; bx = 3; by = 0;
    if (!muat(balok, bx, by)) a.selesai(skor);
  }
  function gambar() {
    a.kotak(0, 0, L * S, T * S, '#111827');
    const sel = (x, y, w) => a.kotak(x * S + 1, y * S + 1, S - 2, S - 2, w);
    isi.forEach((baris, y) => baris.forEach((w, x) => w && sel(x, y, w)));
    balok.forEach((baris, j) => baris.forEach((v, i) => v && sel(bx + i, by + j, warna)));
  }
  function turun() {
    if (muat(balok, bx, by + 1)) by++;
    else {
      balok.forEach((baris, j) => baris.forEach((v, i) => { if (v) isi[by + j][bx + i] = warna; }));
      const sisa = isi.filter(baris => baris.some(w => !w));
      const hilang = T - sisa.length;
      isi = [...Array.from({ length: hilang }, () => Array(L).fill(null)), ...sisa];
      skor += hilang * hilang * 100 + 10;
      a.skor(skor);
      baruBalok();
    }
    gambar();
  }
  function gerak(dx) { if (a.jalan && muat(balok, bx + dx, by)) { bx += dx; gambar(); } }
  function putar() {
    const p = balok[0].map((_, i) => balok.map(baris => baris[i]).reverse());
    if (a.jalan && muat(p, bx, by)) { balok = p; gambar(); }
  }
  const cepat = () => { if (a.jalan) turun(); };
  function siapkan() { isi = Array.from({ length: T }, () => Array(L).fill(null)); skor = 0; balok = []; gambar(); }
  function mulai() { siapkan(); a.skor(0); a.mulai(turun, 500); baruBalok(); gambar(); }
  a.keyboard({ ArrowLeft: () => gerak(-1), ArrowRight: () => gerak(1), ArrowUp: putar, ArrowDown: cepat });
  area.append(el('div', { className: 'kendali' },
    el('button', { onclick: () => gerak(-1), ariaLabel: 'Kiri' }, '⬅️'), el('button', { onclick: putar, ariaLabel: 'Putar' }, '🔄'),
    el('button', { onclick: cepat, ariaLabel: 'Turun' }, '⬇️'), el('button', { onclick: () => gerak(1), ariaLabel: 'Kanan' }, '➡️')), tombolMulai(mulai));
  a.pesan.textContent = 'Tekan Mulai.';
  siapkan();
}

function mainGabung(area) {
  const WARNA_ANGKA = ['#e5e7eb', '#fde68a', '#fdba74', '#fb923c', '#f87171', '#f472b6', '#c084fc', '#818cf8', '#38bdf8', '#2dd4bf', '#4ade80', '#facc15'];
  let sel, skor;
  const pesan = el('div', { className: 'pesan' }), grid = el('div', { className: 'papan g4 gabung' });
  // Indeks petak untuk baris ke-r, dibaca dari sisi tujuan geser.
  const jalur = (arah, r) => [0, 1, 2, 3].map(i =>
    arah === 'kiri' ? r * 4 + i : arah === 'kanan' ? r * 4 + 3 - i : arah === 'atas' ? i * 4 + r : (3 - i) * 4 + r);
  function hitung(arah) {
    const hasil = [...sel];
    let poin = 0;
    for (let r = 0; r < 4; r++) {
      const idx = jalur(arah, r), angka = idx.map(i => sel[i]).filter(Boolean), baru = [];
      for (let i = 0; i < angka.length; i++) {
        if (angka[i] === angka[i + 1]) { baru.push(angka[i] * 2); poin += angka[i] * 2; i++; }
        else baru.push(angka[i]);
      }
      idx.forEach((i, k) => { hasil[i] = baru[k] || 0; });
    }
    return { hasil, poin, berubah: hasil.some((n, i) => n !== sel[i]) };
  }
  function tambah() {
    const kosong = sel.flatMap((n, i) => n ? [] : [i]);
    sel[kosong[Math.floor(Math.random() * kosong.length)]] = Math.random() < 0.9 ? 2 : 4;
  }
  function gambar() {
    grid.replaceChildren(...sel.map(n => el('div', { style: n ? 'background:' + WARNA_ANGKA[Math.min(Math.log2(n), 11)] : '' }, n ? String(n) : '')));
    const buntu = ['kiri', 'kanan', 'atas', 'bawah'].every(d => !hitung(d).berubah);
    pesan.textContent = `Skor ${skor}${sel.includes(2048) ? ' · 🎉 Kamu mencapai 2048!' : ''}${buntu ? ' · Tidak bisa bergerak lagi' : ''}`;
  }
  function geser(arah) {
    const h = hitung(arah);
    if (!h.berubah) return;
    sel = h.hasil; skor += h.poin; tambah(); gambar();
  }
  function baru() { sel = Array(16).fill(0); skor = 0; tambah(); tambah(); gambar(); }
  const PETA = { ArrowLeft: 'kiri', ArrowRight: 'kanan', ArrowUp: 'atas', ArrowDown: 'bawah' };
  function keyboard(e) {
    if (!grid.isConnected) return document.removeEventListener('keydown', keyboard);
    if (PETA[e.key]) { e.preventDefault(); geser(PETA[e.key]); }
  }
  document.addEventListener('keydown', keyboard);
  let awal;
  grid.style.touchAction = 'none';
  grid.onpointerdown = e => { awal = [e.clientX, e.clientY]; };
  grid.onpointerup = e => {
    if (!awal) return;
    const dx = e.clientX - awal[0], dy = e.clientY - awal[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) geser(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'kanan' : 'kiri') : (dy > 0 ? 'bawah' : 'atas'));
  };
  area.append(el('button', { onclick: baru }, 'Ulang'), pesan, grid,
    el('div', { className: 'kendali' }, ...[['⬅️', 'kiri'], ['⬆️', 'atas'], ['⬇️', 'bawah'], ['➡️', 'kanan']].map(([ikon, d]) =>
      el('button', { onclick: () => geser(d), ariaLabel: d }, ikon))));
  baru();
}

Object.assign(GAME, {
  lebah: { judul: '🐝 Lebah Terbang', main: mainLebah, cara: ['Ketuk layar atau tekan spasi agar lebah mengepak naik.', 'Lewati celah di antara batang pohon tanpa menabrak.'] },
  lari: { judul: '🐇 Kelinci Lari', main: mainLari, cara: ['Kelinci berlari terus. Ketuk layar atau tekan spasi untuk melompat.', 'Hindari rintangan. Makin lama makin cepat.'] },
  bata: { judul: '🧱 Pecah Bata', main: mainBata, cara: ['Gerakkan papan untuk memantulkan bola.', 'Hancurkan semua bata. Kamu punya 3 nyawa.'] },
  balok: { judul: '🟪 Balok Jatuh', main: mainBalok, cara: ['Geser dan putar balok yang jatuh.', 'Baris yang penuh akan hilang. Permainan berakhir kalau balok menumpuk sampai atas.'] },
  gabung: { judul: '🔢 Gabung 2048', main: mainGabung, cara: ['Geser papan dengan jari, tombol, atau keyboard.', 'Dua angka sama yang bertabrakan akan bergabung. Capai 2048.'] },
});
menu();