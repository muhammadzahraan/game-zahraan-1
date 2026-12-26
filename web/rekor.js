'use strict';
// Tombol ☰ berisi pilihan Main, Latihan, dan Rekor. Harus dimuat paling akhir.

document.head.append(el('style', {}, `
body { padding-top: 3.6rem; }
.tombol-rekor { position: fixed; top: .5rem; left: .5rem; z-index: 20; margin: 0; font-size: 1.4rem; }
.tirai { position: fixed; inset: 0; z-index: 30; background: #0009; }
.laci { position: fixed; top: 0; bottom: 0; left: 0; z-index: 31; width: min(85%, 340px); overflow-y: auto; background: #1e1b4b; padding: 1rem; text-align: left; box-shadow: 4px 0 20px #000a; }
.laci div { display: flex; justify-content: space-between; gap: .75rem; padding: .45rem 0; border-bottom: 1px solid #ffffff22; }
.laci b { color: #fde047; text-align: right; }
.laci .pilihan { display: block; width: 100%; margin: .5rem 0; text-align: left; font-size: 1.2rem; padding: .9rem 1rem; }
.laci .pilihan.aktif { background: #fde047; }
.label-latihan { position: fixed; top: .9rem; left: 4.2rem; z-index: 20; background: #fde047; color: #111827; border-radius: 1rem; padding: .2rem .8rem; font-weight: 700; }
.tirai[hidden], .laci[hidden], .label-latihan[hidden] { display: none; }
`));

// Aturan rekor tiap game: pola teks yang dibaca, jenis, dan satuannya.
// besar = makin besar makin baik, kecil = makin kecil makin baik, hitung = jumlah kemenangan.
const aturan = (pola, jenis, satuan) => ({ pola, jenis, satuan });
const skorTinggi = aturan(/Skor (\d+)/, 'besar', 'poin');
const benarKuis = aturan(/Benar (\d+) dari/, 'besar', 'benar');
const menangKomputer = pola => ({ ...aturan(pola, 'hitung', 'kali menang'), lawanKomputer: true });
const ATURAN_REKOR = {
  lapar: skorTinggi, lebah: skorTinggi, lari: skorTinggi, bata: skorTinggi, balok: skorTinggi, gabung: skorTinggi,
  hitung: skorTinggi, benar: skorTinggi, stroop: skorTinggi, balon: skorTinggi, buah: skorTinggi, tikus: skorTinggi, susun: skorTinggi,
  umum: benarKuis, bendera: benarKuis, emoji: benarKuis, teka: benarKuis,
  klik: aturan(/(\d+) ketukan dalam/, 'besar', 'ketukan'),
  ketik: aturan(/(\d+) kata per menit/, 'besar', 'kata/menit'),
  beda: aturan(/Level (\d+)/, 'besar', '(level)'),
  warna: aturan(/sampai level (\d+)/, 'besar', '(level)'),
  katak: aturan(/(?:🪙|Koin) (\d+)/u, 'besar', 'koin'),
  reaksi: aturan(/Reaksimu (\d+) ms/, 'kecil', 'ms'),
  urut: aturan(/Selesai dalam ([\d.]+) detik/, 'kecil', 'detik'),
  angka: aturan(/dalam (\d+) tebakan/, 'kecil', 'tebakan'),
  kode: aturan(/dalam (\d+) tebakan/, 'kecil', 'tebakan'),
  ingatan: aturan(/dalam (\d+) percobaan/, 'kecil', 'percobaan'),
  geser: aturan(/dalam (\d+) langkah/, 'kecil', 'langkah'),
  lampu: aturan(/dalam (\d+) langkah/, 'kecil', 'langkah'),
  menara: aturan(/Selesai dalam (\d+) langkah/, 'kecil', 'langkah'),
  suit: aturan(/Menang (\d+)/, 'besar', 'menang'),
  ttt: menangKomputer(/X menang/),
  catur: menangKomputer(/putih menang/),
  empat: menangKomputer(/🔴 menang/u),
  lima: menangKomputer(/⚫ menang/u),
  reversi: menangKomputer(/⚫ menang/u),
  pong: menangKomputer(/Hijau menang/),
  ranjau: aturan(/kamu menang/, 'hitung', 'kali menang'),
  sudoku: aturan(/Sudoku selesai/, 'hitung', 'kali selesai'),
  kata: aturan(/Kamu menebaknya/, 'hitung', 'kata tertebak'),
};

let rekorSemua = {};
try { rekorSemua = JSON.parse(localStorage.getItem('rekor-game')) || {}; } catch {}
const simpanRekor = () => { try { localStorage.setItem('rekor-game', JSON.stringify(rekorSemua)); } catch {} };

let gameAktif = null, sudahCocok = false, latihan = false;
const bukaGame = buka;
buka = id => { gameAktif = id; sudahCocok = false; bukaGame(id); };

// Setiap kali tampilan game berubah, baca skornya.
function periksaRekor() {
  const a = ATURAN_REKOR[gameAktif];
  if (!a || kembali.hidden) return;
  // Suit menaruh jumlah menang di paragraf; game lain di kotak pesan.
  const sumber = layar.querySelector(gameAktif === 'suit' ? 'p' : '.pesan');
  const cocok = sumber?.textContent.match(a.pola);
  const baruCocok = cocok && !sudahCocok;
  sudahCocok = Boolean(cocok);
  if (latihan || !cocok || (a.lawanKomputer && layar.querySelector('select')?.value === 'teman')) return;
  const lama = rekorSemua[gameAktif];
  if (a.jenis === 'hitung') {
    if (!baruCocok) return;
    rekorSemua[gameAktif] = (lama || 0) + 1;
  } else {
    const n = Number(cocok[1]);
    if (!(n > 0) || (lama !== undefined && (a.jenis === 'besar' ? n <= lama : n >= lama))) return;
    rekorSemua[gameAktif] = n;
  }
  simpanRekor();
}
new MutationObserver(periksaRekor).observe(layar, { childList: true, subtree: true, characterData: true });

const tirai = el('div', { className: 'tirai', hidden: true, onclick: () => bukaLaci(false) });
const laci = el('nav', { className: 'laci', hidden: true, ariaLabel: 'Menu samping' });
const label = el('span', { className: 'label-latihan', hidden: true }, '🎯 Mode latihan');

function pilihMode(modeLatihan) {
  latihan = modeLatihan;
  label.hidden = !latihan;
  bukaLaci(false);
  menu(); // kembali ke daftar game agar permainan mulai dari awal
}

// Isi awal laci: tiga pilihan.
function layarPilihan() {
  const pilihan = (teks, aktif, fn) => el('button', { className: 'pilihan' + (aktif ? ' aktif' : ''), onclick: fn }, teks);
  laci.replaceChildren(
    el('button', { onclick: () => bukaLaci(false) }, '✖ Tutup'),
    pilihan('🎮 Main', !latihan, () => pilihMode(false)),
    pilihan('🎯 Latihan', latihan, () => pilihMode(true)),
    pilihan('🏆 Rekor', false, layarRekor));
}

function layarRekor() {
  laci.replaceChildren(
    el('button', { onclick: layarPilihan }, '← Kembali'),
    el('h2', {}, '🏆 Rekor'),
    ...Object.entries(GAME).map(([id, game]) => {
      const a = ATURAN_REKOR[id], n = rekorSemua[id];
      const nilai = !a ? 'main bareng' : n === undefined ? '—' : `${n} ${a.satuan}`;
      return el('div', {}, el('span', {}, game.judul), el('b', {}, nilai));
    }),
    el('button', { onclick: () => { if (confirm('Hapus semua rekor?')) { rekorSemua = {}; simpanRekor(); layarRekor(); } } }, '🗑️ Hapus semua rekor'));
}

function bukaLaci(tampil) {
  if (tampil) layarPilihan();
  tirai.hidden = laci.hidden = !tampil;
}
document.body.append(el('button', { className: 'tombol-rekor', ariaLabel: 'Buka menu samping', onclick: () => bukaLaci(true) }, '☰'), label, tirai, laci);
document.addEventListener('keydown', e => { if (e.key === 'Escape') bukaLaci(false); });