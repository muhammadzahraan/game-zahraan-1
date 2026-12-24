'use strict';
const layar = document.getElementById('layar');
const kembali = document.getElementById('kembali');
const WARNA = ['#dc2626', '#2563eb', '#16a34a', '#d97706'];
let sesi = 0; // supaya balasan server dari game lama diabaikan

function el(tag, props = {}, ...anak) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...anak);
  return e;
}

async function panggil(game, data) {
  const s = sesi;
  const res = await fetch('/api/' + game, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  const hasil = await res.json();
  if (s !== sesi) throw new Error('usang');
  return hasil;
}

// Mencegah klik ganda selama menunggu server.
let sibuk = false;
async function aksi(pesan, fn) {
  if (sibuk) return;
  sibuk = true;
  try { await fn(); }
  catch (e) { if (e.message !== 'usang') pesan.textContent = 'Gagal: ' + e.message; }
  finally { sibuk = false; }
}

function pilih(label, opsi, ganti) {
  const s = el('select', { onchange: ganti, ariaLabel: label });
  for (const [nilai, teks] of opsi) s.append(el('option', { value: nilai }, teks));
  return s;
}
const jumlahPemain = ganti => pilih('Jumlah pemain', [[2, '2 pemain'], [3, '3 pemain'], [4, '4 pemain']], ganti);
const titik = i => el('span', { className: 'pion', style: 'background:' + WARNA[i], title: 'Pemain ' + (i + 1) });

const GAME = {
  suit: { judul: '✊ Suit', cara: [
    'Pilih batu, gunting, atau kertas.',
    'Batu mengalahkan gunting, gunting mengalahkan kertas, kertas mengalahkan batu.',
    'Pilihan yang sama berarti seri.'], main: mainSuit },
  ttt: { judul: '❌ Tic-Tac-Toe', cara: [
    'X jalan pertama. Bergantian mengisi satu kotak kosong.',
    'Menang jika tiga tandamu sebaris: mendatar, tegak, atau miring.',
    'Jika semua kotak penuh tanpa pemenang, hasilnya seri.',
    'Melawan komputer, kamu memakai X.'], main: mainTTT },
  catur: { judul: '♞ Catur', cara: [
    'Putih jalan pertama. Ketuk bidakmu, lalu ketuk kotak bertanda hijau.',
    'Raja: satu kotak ke segala arah. Menteri: lurus dan miring sejauh apa pun.',
    'Benteng: lurus. Gajah: miring. Kuda: bentuk huruf L dan bisa melompat.',
    'Pion: maju satu kotak (dua dari posisi awal), makan secara miring. Sampai ujung, pion dipromosikan.',
    'Rokade, en passant, dan promosi pion sudah didukung. Untuk rokade, geser raja dua kotak.',
    'Tujuan: skakmat raja lawan. Seri jika pat, posisi berulang 3 kali, 50 langkah tanpa makan atau gerak pion, atau bidak tidak cukup.',
    'Melawan komputer, kamu memakai putih.'], main: mainCatur },
  juragan: { judul: '🏙️ Juragan Tanah', cara: [
    '2 sampai 4 pemain bergantian di satu perangkat. Modal awal 1500.',
    'Lempar dua dadu dan jalan. Lewat petak Mulai mendapat 200.',
    'Berhenti di kota kosong: boleh dibeli. Di kota milik lawan: bayar sewa (seperempat harga).',
    'Punya kedua kota satu warna: sewanya jadi dua kali lipat.',
    'Kejutan memberi atau mengambil uang. Pajak 100. Ditangkap: masuk penjara dan lewat satu giliran.',
    'Uang tidak cukup untuk membayar berarti bangkrut.',
    'Menang jika tinggal sendiri, atau paling kaya (uang + harga kota) setelah 30 ronde.'], main: mainJuragan },
  ular: { judul: '🐍 Ular Tangga', cara: [
    '2 sampai 4 pemain bergantian di satu perangkat, mulai dari kotak 1.',
    'Lempar dadu dan maju sesuai angkanya.',
    'Kotak hijau (kaki tangga) membawamu naik, kotak merah (kepala ular) membawamu turun.',
    'Dapat angka 6 boleh melempar lagi.',
    'Harus tepat di 100 untuk menang. Kelebihan langkah akan memantul mundur.'], main: mainUlar },
};

function menu() {
  sesi++; sibuk = false;
  kembali.hidden = true;
  layar.replaceChildren(el('p', {}, 'Pilih permainan:'), el('div', { className: 'menu' },
    ...Object.entries(GAME).map(([id, g]) => el('button', { onclick: () => buka(id) }, g.judul))));
}
kembali.onclick = menu;

function buka(id) {
  sesi++; sibuk = false;
  const g = GAME[id], area = el('div');
  kembali.hidden = false;
  layar.replaceChildren(el('h2', {}, g.judul),
    el('details', {}, el('summary', {}, '📖 Cara bermain'), el('ul', {}, ...g.cara.map(t => el('li', {}, t)))), area);
  g.main(area);
}

function mainSuit(area) {
  const pesan = el('div', { className: 'pesan' }), skor = { menang: 0, kalah: 0, seri: 0 };
  const papanSkor = el('p', {}, 'Menang 0 · Kalah 0 · Seri 0');
  const tombol = [['batu', '✊'], ['gunting', '✌️'], ['kertas', '✋']].map(([p, ikon]) =>
    el('button', { onclick: () => aksi(pesan, async () => {
      const d = await panggil('suit', { pilih: p });
      skor[d.hasil]++;
      pesan.textContent = `Komputer memilih ${d.komputer}. Kamu ${d.hasil}!`;
      papanSkor.textContent = `Menang ${skor.menang} · Kalah ${skor.kalah} · Seri ${skor.seri}`;
    }) }, ikon + ' ' + p));
  area.append(...tombol, pesan, papanSkor);
}

function mainTTT(area) {
  let papan, status;
  const pesan = el('div', { className: 'pesan' }), grid = el('div', { className: 'papan ttt' });
  const lawan = pilih('Lawan', [['mudah', 'Komputer mudah'], ['sulit', 'Komputer sulit'], ['teman', 'Lawan teman']], baru);
  function gambar() {
    const giliran = [...papan].filter(c => c === 'X').length > [...papan].filter(c => c === 'O').length ? 'O' : 'X';
    pesan.textContent = status === 'jalan' ? 'Giliran ' + giliran : status === 'seri' ? 'Seri!' : status + ' menang!';
    grid.replaceChildren(...[...papan].map((c, i) => el('button', {
      disabled: c !== '.' || status !== 'jalan',
      onclick: () => aksi(pesan, async () => {
        ({ papan, status } = await panggil('ttt', { papan, kotak: i, lawan: lawan.value }));
        gambar();
      }) }, c === '.' ? '' : c)));
  }
  function baru() { sesi++; sibuk = false; papan = '.........'; status = 'jalan'; gambar(); }
  area.append(lawan, el('button', { onclick: baru }, 'Ulang'), pesan, grid);
  baru();
}

function mainCatur(area) {
  const IKON = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  let data, asal = -1;
  const pesan = el('div', { className: 'pesan' }), grid = el('div', { className: 'papan catur' });
  const lawan = pilih('Lawan', [['bot', 'Lawan komputer'], ['teman', 'Lawan teman']], baru);
  const promo = pilih('Promosi pion', [['q', 'Promosi: Menteri'], ['r', 'Promosi: Benteng'], ['b', 'Promosi: Gajah'], ['n', 'Promosi: Kuda']]);
  async function kirim(langkah) {
    data = await panggil('catur', { posisi: data?.posisi, langkah, bot: lawan.value === 'bot' });
    asal = -1;
    gambar();
  }
  function klik(i) {
    const l = data.langkahSah.find(l => l.dari === asal && l.ke === i && (!l.promo || l.promo === promo.value));
    if (l && data.status === 'jalan') return aksi(pesan, () => kirim(l));
    asal = data.langkahSah.some(l => l.dari === i) ? i : -1;
    gambar();
  }
  function gambar() {
    const p = data.posisi, nama = p.giliran === 'w' ? 'putih' : 'hitam';
    pesan.textContent = data.status === 'jalan' ? `Giliran ${nama}${data.skak ? ' (skak!)' : ''}`
      : 'Selesai: ' + (data.skak ? 'skakmat, ' : '') + data.status;
    grid.replaceChildren(...[...p.papan].map((c, i) => {
      let kelas = (Math.floor(i / 8) + i) % 2 ? 'gelap' : 'terang';
      if (c !== '.') kelas += c === c.toUpperCase() ? ' putih' : ' hitam';
      if (data.terakhir && (data.terakhir.dari === i || data.terakhir.ke === i)) kelas += ' akhir';
      if (i === asal) kelas += ' pilih';
      if (data.langkahSah.some(l => l.dari === asal && l.ke === i)) kelas += ' tujuan';
      // U+FE0E: tampilkan sebagai teks, bukan emoji.
      return el('button', { className: kelas, onclick: () => klik(i), ariaLabel: 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8)) + ' ' + c },
        c === '.' ? '' : IKON[c.toLowerCase()] + '\uFE0E');
    }));
  }
  function baru() { sesi++; sibuk = false; data = null; grid.replaceChildren(); aksi(pesan, () => kirim()); }
  area.append(lawan, promo, el('button', { onclick: baru }, 'Ulang'), pesan, grid);
  baru();
}

function mainUlar(area) {
  let data;
  const pesan = el('div', { className: 'pesan' }), grid = el('div', { className: 'papan ular' });
  const info = el('p'), lempar = el('button', { onclick: () => aksi(pesan, () => kirim({ state: data.state })) }, '🎲 Lempar dadu');
  const jumlah = jumlahPemain(baru);
  async function kirim(req) { data = await panggil('ular', req); gambar(); }
  function gambar() {
    const s = data.state;
    pesan.textContent = s.pesan + (s.menang >= 0 ? ` 🏆 Pemain ${s.menang + 1} menang!` : '');
    lempar.disabled = s.menang >= 0;
    info.replaceChildren(titik(s.giliran), ` Giliran Pemain ${s.giliran + 1}`);
    const kotak = [];
    for (let baris = 9; baris >= 0; baris--) {
      for (let kol = 0; kol < 10; kol++) {
        const n = baris * 10 + (baris % 2 ? 10 - kol : kol + 1);
        const tujuan = data.loncat[n];
        kotak.push(el('div', { className: tujuan ? (tujuan > n ? 'naik' : 'turun') : '' },
          el('span', {}, String(n)),
          el('span', {}, tujuan ? (tujuan > n ? '🪜' : '🐍') + tujuan : ''),
          el('span', { className: 'pion-baris' }, ...s.posisi.flatMap((p, i) => p === n ? [titik(i)] : []))));
      }
    }
    grid.replaceChildren(...kotak);
  }
  function baru() { sesi++; sibuk = false; data = null; aksi(pesan, () => kirim({ baru: +jumlah.value })); }
  area.append(jumlah, el('button', { onclick: baru }, 'Ulang'), pesan, info, lempar, grid);
  baru();
}

function mainJuragan(area) {
  const GRUP = ['', '#92400e', '#0ea5e9', '#db2777', '#ea580c', '#dc2626', '#eab308', '#16a34a', '#1d4ed8'];
  let data;
  const pesan = el('div', { className: 'pesan' }), grid = el('div', { className: 'papan juragan' });
  const tombol = el('div'), daftar = el('div');
  const jumlah = jumlahPemain(baru);
  async function kirim(req) { data = await panggil('juragan', req); gambar(); }
  const act = (a, teks) => el('button', { onclick: () => aksi(pesan, () => kirim({ state: data.state, aksi: a })) }, teks);
  // Posisi petak ke-i di pinggir grid 7x7, searah jarum jam dari pojok kiri atas.
  const letak = i => i < 7 ? [1, i + 1] : i < 13 ? [i - 5, 7] : i < 19 ? [7, 19 - i] : [25 - i, 1];
  function gambar() {
    const s = data.state;
    pesan.textContent = s.pesan;
    const t = data.petak[s.pemain[s.giliran].posisi];
    tombol.replaceChildren(...(s.fase === 'lempar' ? [act('lempar', '🎲 Lempar dadu')]
      : s.fase === 'beli' ? [act('beli', `Beli ${t.nama} (${t.harga})`), act('lewati', 'Lewati')] : []));
    daftar.replaceChildren(...s.pemain.map((p, i) => el('div', {}, titik(i),
      ` Pemain ${i + 1}: ${p.bangkrut ? 'bangkrut' : p.uang}${p.tahan ? ' (ditahan)' : ''}${i === s.giliran && s.fase !== 'selesai' ? ' ◀' : ''}`)));
    grid.replaceChildren(...data.petak.map((t, i) => {
      const [baris, kol] = letak(i), o = s.pemilik[i];
      const d = el('div', { style: `grid-area:${baris}/${kol}` });
      if (t.grup) d.append(el('span', { className: 'strip', style: 'background:' + GRUP[t.grup] }));
      d.append(el('span', {}, t.nama));
      if (t.harga) d.append(el('span', {}, String(t.harga)));
      if (o >= 0) d.style.boxShadow = 'inset 0 0 0 3px ' + WARNA[o];
      d.append(el('span', { className: 'pion-baris' }, ...s.pemain.flatMap((p, k) => p.posisi === i && !p.bangkrut ? [titik(k)] : [])));
      return d;
    }), el('div', { className: 'tengah' }, el('strong', {}, `Ronde ${Math.min(s.ronde, 30)}/30`), daftar));
  }
  function baru() { sesi++; sibuk = false; data = null; aksi(pesan, () => kirim({ baru: +jumlah.value })); }
  area.append(jumlah, el('button', { onclick: baru }, 'Ulang'), pesan, tombol, grid);
  baru();
}

menu();