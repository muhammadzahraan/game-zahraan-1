'use strict';
// 14 game tambahan, semuanya bisa 2D dan 3D. Dimuat setelah tiga.js.

// Papan kotak dengan jumlah kolom tertentu.
const kisi = (kolom, lebar = 420) => el('div', { className: 'papan', style: `grid-template-columns:repeat(${kolom},1fr);max-width:${lebar}px;gap:3px` });
const petak = (isi, warna, klik, label) => el('button', { onclick: klik, ariaLabel: label, style: `background:${warna};opacity:1;font-size:min(6vw,1.6rem);border-radius:6px` }, isi);
const deret = n => [...Array(n).keys()];

function tambahGame(id, judul, cara, main, rekor) {
  GAME[id] = { judul, cara, main };
  ATURAN_REKOR[id] = rekor;
  GAME_3D.push(id);
}
const puzzle = aturan(/Berhasil/, 'hitung', 'kali selesai');
const duel = menangKomputer(/Kamu menang/);

// Kerangka umum: tombol Ulang, pesan, lalu papan.
function bingkai(area, wadah, mulai) {
  const pesan = kotakPesan();
  area.append(el('button', { onclick: () => mulai() }, 'Ulang'), pesan, wadah);
  return pesan;
}

tambahGame('banjir', '🌊 Banjir Warna', ['Tekan warna untuk mengubah daerah dari pojok kiri atas.', 'Buat seluruh papan satu warna dalam 22 langkah.'], area => {
  const N = 10, W = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316'];
  const papan = kisi(N), pilihan = el('div');
  let s, sisa;
  const pesan = bingkai(area, papan, baru);
  area.append(pilihan);
  function banjiri(w) {
    const lama = s[0];
    if (w === lama || !sisa || s.every(v => v === s[0])) return;
    const antre = [0];
    s[0] = w;
    while (antre.length) {
      const i = antre.pop();
      for (const j of [i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1]) if (s[j] === lama) { s[j] = w; antre.push(j); }
    }
    sisa--;
    gambar();
  }
  function gambar() {
    papan.replaceChildren(...s.map(v => el('div', { style: 'background:' + W[v] })));
    pesan.textContent = s.every(v => v === s[0]) ? '🎉 Berhasil!' : sisa ? `Sisa ${sisa} langkah` : '😅 Langkah habis';
  }
  pilihan.append(...W.map((c, i) => el('button', { onclick: () => banjiri(i), ariaLabel: 'Warna ' + (i + 1), style: `background:${c};width:3rem;height:3rem` })));
  function baru() { s = deret(N * N).map(() => acak(W.length)); sisa = 22; gambar(); }
  baru();
}, puzzle);

tambahGame('blok', '💥 Pecah Blok', ['Tekan kelompok berisi 2 blok atau lebih yang warnanya sama.', 'Makin besar kelompoknya, makin banyak skornya.'], area => {
  const N = 8, W = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
  const papan = kisi(N);
  let kolom, skor; // kolom[x][y], y = 0 paling bawah
  const pesan = bingkai(area, papan, baru);
  function kelompok(x, y) {
    const w = kolom[x]?.[y], hasil = new Set();
    if (w === undefined) return hasil;
    (function cari(a, b) {
      if (kolom[a]?.[b] !== w || hasil.has(a + ',' + b)) return;
      hasil.add(a + ',' + b);
      cari(a + 1, b); cari(a - 1, b); cari(a, b + 1); cari(a, b - 1);
    })(x, y);
    return hasil;
  }
  function tekan(x, y) {
    const k = kelompok(x, y);
    if (k.size < 2) return;
    skor += (k.size - 1) ** 2;
    kolom = kolom.map((c, a) => c.filter((_, b) => !k.has(a + ',' + b))).filter(c => c.length);
    gambar();
  }
  function gambar() {
    papan.replaceChildren(...deret(N).flatMap(baris => deret(N).map(x => {
      const y = N - 1 - baris, w = kolom[x]?.[y];
      return w === undefined ? el('div') : petak('', W[w], () => tekan(x, y), 'Blok');
    })));
    const ada = kolom.some((c, x) => c.some((_, y) => kelompok(x, y).size > 1));
    pesan.textContent = `Skor ${skor}` + (ada ? '' : ' · Selesai!');
  }
  function baru() { kolom = deret(N).map(() => deret(N).map(() => acak(W.length))); skor = 0; gambar(); }
  baru();
}, skorTinggi);

tambahGame('kuda', '🐴 Kuda Keliling', ['Kuda melangkah seperti di catur (bentuk L).', 'Kunjungi semua 25 kotak, masing-masing sekali.'], area => {
  const papan = kisi(5, 340);
  let jejak;
  const pesan = bingkai(area, papan, baru);
  const bisa = (a, b) => Math.abs(a % 5 - b % 5) * Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) === 2;
  function gambar() {
    const posisi = jejak.at(-1);
    papan.replaceChildren(...deret(25).map(i => {
      const n = jejak.indexOf(i), boleh = n < 0 && bisa(posisi, i);
      return petak(i === posisi ? '🐴' : n >= 0 ? String(n + 1) : '', boleh ? '#86efac' : n >= 0 ? '#c4b5fd' : '#f1f5f9',
        () => { if (boleh) { jejak.push(i); gambar(); } }, 'Kotak ' + (i + 1));
    }));
    pesan.textContent = jejak.length === 25 ? '🎉 Berhasil!'
      : deret(25).some(i => !jejak.includes(i) && bisa(posisi, i)) ? `Sudah ${jejak.length} dari 25` : '😅 Buntu, tekan Ulang';
  }
  function baru() { jejak = [0]; gambar(); }
  baru();
}, puzzle);

tambahGame('harta', '💎 Cari Harta', ['Ada harta tersembunyi di salah satu kotak.', 'Angka menunjukkan jarak langkah ke harta. Kamu punya 8 kali gali.'], area => {
  const papan = kisi(7, 380);
  let harta, buka_, sisa, ketemu;
  const pesan = bingkai(area, papan, baru);
  const jarak = i => Math.abs(i % 7 - harta % 7) + Math.abs(Math.floor(i / 7) - Math.floor(harta / 7));
  function gali(i) {
    if (ketemu || !sisa || buka_.has(i)) return;
    buka_.add(i); sisa--; ketemu = i === harta;
    gambar();
  }
  function gambar() {
    const habis = !ketemu && !sisa;
    papan.replaceChildren(...deret(49).map(i => petak((ketemu || habis) && i === harta ? '💎' : buka_.has(i) ? String(jarak(i)) : '',
      buka_.has(i) ? '#fde68a' : '#a16207', () => gali(i), 'Kotak ' + (i + 1))));
    pesan.textContent = ketemu ? '🎉 Berhasil! Harta ditemukan' : habis ? '😅 Kesempatan habis' : `Sisa ${sisa} kali gali`;
  }
  function baru() { harta = acak(49); buka_ = new Set(); sisa = 8; ketemu = false; gambar(); }
  baru();
}, puzzle);

tambahGame('halma', '🔵 Halma Solo', ['Pilih bola, lalu lompati bola di sebelahnya ke lubang kosong.', 'Bola yang dilompati hilang. Sisakan 1 bola.'], area => {
  const papan = kisi(7, 380);
  const lubang = i => [2, 3, 4].includes(i % 7) || [2, 3, 4].includes(Math.floor(i / 7));
  let bola, dipilih;
  const pesan = bingkai(area, papan, baru);
  const antara = (a, b) => {
    const dx = b % 7 - a % 7, dy = Math.floor(b / 7) - Math.floor(a / 7);
    return Math.abs(dx) + Math.abs(dy) === 2 && dx * dy === 0 ? (a + b) / 2 : -1;
  };
  const sah = (a, b) => bola.has(a) && lubang(b) && !bola.has(b) && bola.has(antara(a, b));
  function tekan(i) {
    if (bola.has(i)) dipilih = i;
    else if (sah(dipilih, i)) { bola.delete(antara(dipilih, i)); bola.delete(dipilih); bola.add(i); dipilih = -1; }
    gambar();
  }
  function gambar() {
    papan.replaceChildren(...deret(49).map(i => lubang(i)
      ? petak(bola.has(i) ? '🔵' : '', i === dipilih ? '#fde047' : '#e5e7eb', () => tekan(i), 'Lubang ' + (i + 1)) : el('div')));
    const bisa = [...bola].some(a => deret(49).some(b => sah(a, b)));
    pesan.textContent = bola.size === 1 ? '🎉 Berhasil!' : `Sisa ${bola.size} bola` + (bisa ? '' : ' · Buntu');
  }
  function baru() { bola = new Set(deret(49).filter(i => lubang(i) && i !== 24)); dipilih = -1; gambar(); }
  baru();
}, puzzle);

tambahGame('lompat', '🦎 Tukar Tempat', ['Tukar posisi semua katak dan kura-kura.', 'Katak hanya maju ke kanan, kura-kura ke kiri.', 'Boleh maju 1 kotak atau melompati 1 hewan.'], area => {
  const papan = kisi(7, 440);
  let s, langkah;
  const pesan = bingkai(area, papan, baru);
  const tujuan = i => {
    const a = s[i] === '🐸' ? 1 : -1;
    return !s[i] ? -1 : s[i + a] === '' ? i + a : s[i + 2 * a] === '' ? i + 2 * a : -1;
  };
  function gerak(i) {
    const j = tujuan(i);
    if (j < 0) return;
    [s[i], s[j]] = [s[j], s[i]]; langkah++;
    gambar();
  }
  function gambar() {
    papan.replaceChildren(...s.map((h, i) => petak(h, '#bbf7d0', () => gerak(i), 'Kotak ' + (i + 1))));
    pesan.textContent = s.join() === '🐢,🐢,🐢,,🐸,🐸,🐸' ? '🎉 Berhasil!'
      : s.some((_, i) => tujuan(i) >= 0) ? `Langkah: ${langkah}` : '😅 Buntu, tekan Ulang';
  }
  function baru() { s = ['🐸', '🐸', '🐸', '', '🐢', '🐢', '🐢']; langkah = 0; gambar(); }
  baru();
}, puzzle);

tambahGame('ratu', '👑 Enam Ratu', ['Taruh 6 ratu di papan.', 'Tidak boleh ada dua ratu sebaris, sekolom, atau sediagonal.'], area => {
  const papan = kisi(6, 360);
  let ratu;
  const pesan = bingkai(area, papan, baru);
  const serang = (a, b) => {
    const dx = Math.abs(a % 6 - b % 6), dy = Math.abs(Math.floor(a / 6) - Math.floor(b / 6));
    return a !== b && (!dx || !dy || dx === dy);
  };
  function gambar() {
    let bentrok = false;
    papan.replaceChildren(...deret(36).map(i => {
      const salah = ratu.has(i) && [...ratu].some(j => serang(i, j));
      bentrok ||= salah;
      return petak(ratu.has(i) ? '👑' : '', salah ? '#fca5a5' : (i + Math.floor(i / 6)) % 2 ? '#b58863' : '#f0d9b5',
        () => { ratu.has(i) ? ratu.delete(i) : ratu.size < 6 && ratu.add(i); gambar(); }, 'Kotak ' + (i + 1));
    }));
    pesan.textContent = ratu.size === 6 && !bentrok ? '🎉 Berhasil!' : `Ratu: ${ratu.size}/6` + (bentrok ? ' · Ada yang bentrok' : '');
  }
  function baru() { ratu = new Set(); gambar(); }
  baru();
}, puzzle);

tambahGame('ingatpetak', '🧠 Ingat Petak', ['Perhatikan petak yang menyala.', 'Setelah padam, tekan petak yang tadi menyala.'], area => {
  const papan = kisi(5, 340);
  let kunci, kena, skor, tahap, putaran = 0;
  const pesan = bingkai(area, papan, baru);
  function gambar() {
    papan.replaceChildren(...deret(25).map(i => petak('', (tahap === 'lihat' && kunci.has(i)) || kena.has(i) ? '#fde047' : tahap === 'kalah' && kunci.has(i) ? '#f87171' : '#6366f1',
      () => tekan(i), 'Petak ' + (i + 1))));
  }
  function ronde() {
    const ini = ++putaran;
    kunci = new Set(kocok(deret(25)).slice(0, Math.min(3 + skor, 15)));
    kena = new Set(); tahap = 'lihat'; gambar();
    pesan.textContent = `Skor ${skor} · Perhatikan...`;
    setTimeout(() => { if (ini === putaran && papan.isConnected) { tahap = 'jawab'; gambar(); pesan.textContent = `Skor ${skor} · Giliranmu`; } }, 1500);
  }
  function tekan(i) {
    if (tahap !== 'jawab' || kena.has(i)) return;
    if (!kunci.has(i)) { tahap = 'kalah'; gambar(); pesan.textContent = `Skor ${skor} · Salah! Tekan Ulang`; return; }
    kena.add(i); gambar();
    if (kena.size === kunci.size) { skor++; tahap = 'jeda'; const ini = putaran; setTimeout(() => { if (ini === putaran && papan.isConnected) ronde(); }, 600); }
  }
  function baru() { skor = 0; ronde(); }
  baru();
}, skorTinggi);

tambahGame('labirin', '🌀 Labirin', ['Bawa tikus ke keju.', 'Pakai tombol arah, keyboard, atau tekan kotak di sebelah tikus.'], area => {
  const N = 11, papan = kisi(N);
  papan.style.gap = '0';
  let jalan, posisi;
  const pesan = bingkai(area, papan, baru);
  function gerak(dx, dy) {
    const x = posisi % N + dx, y = Math.floor(posisi / N) + dy, i = y * N + x;
    if (x < 0 || x >= N || !jalan.has(i) || posisi === N * N - 1) return;
    posisi = i; gambar();
  }
  function gambar() {
    papan.replaceChildren(...deret(N * N).map(i => el('div', { style: `background:${jalan.has(i) ? '#fef9c3' : '#166534'};color:#000;font-size:min(5vw,1.3rem)`,
      onclick: () => { const dx = i % N - posisi % N, dy = Math.floor(i / N) - Math.floor(posisi / N); if (Math.abs(dx) + Math.abs(dy) === 1) gerak(dx, dy); } },
    i === posisi ? '🐭' : i === N * N - 1 ? '🧀' : '')));
    pesan.textContent = posisi === N * N - 1 ? '🎉 Berhasil!' : 'Cari jalan ke keju';
  }
  function baru() {
    jalan = new Set([0]);
    (function gali(x, y) {
      for (const [dx, dy] of kocok([[2, 0], [-2, 0], [0, 2], [0, -2]])) {
        const a = x + dx, b = y + dy;
        if (a < 0 || b < 0 || a >= N || b >= N || jalan.has(b * N + a)) continue;
        jalan.add((y + dy / 2) * N + x + dx / 2); jalan.add(b * N + a);
        gali(a, b);
      }
    })(0, 0);
    posisi = 0; gambar();
  }
  const ARAH = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  function tombol(e) {
    if (!papan.isConnected) return document.removeEventListener('keydown', tombol);
    if (ARAH[e.key]) { e.preventDefault(); gerak(...ARAH[e.key]); }
  }
  document.addEventListener('keydown', tombol);
  area.append(el('div', {}, ...[['⬅️', -1, 0], ['⬆️', 0, -1], ['⬇️', 0, 1], ['➡️', 1, 0]].map(([t, x, y]) => el('button', { onclick: () => gerak(x, y) }, t))));
  baru();
}, puzzle);

tambahGame('cokelat', '🍫 Cokelat Beracun', ['Bergantian memakan cokelat melawan komputer.', 'Semua potongan di kanan dan bawahnya ikut termakan.', 'Yang memakan ☠️ kalah.'], area => {
  const L = 6, T = 5, papan = kisi(L, 400);
  let tinggi, hasil, giliran, putaran = 0; // tinggi[x] = sisa potongan di kolom x
  const pesan = bingkai(area, papan, baru);
  function makan(x, y, siapa) {
    for (let a = x; a < L; a++) tinggi[a] = Math.min(tinggi[a], y);
    if (!x && !y) hasil = siapa ? '🎉 Kamu menang!' : '😅 Komputer menang';
    giliran = 1 - siapa;
    gambar();
  }
  function komputer(ini) {
    if (ini !== putaran || hasil || !papan.isConnected) return;
    const pilihan = deret(L).flatMap(x => deret(tinggi[x]).map(y => [x, y])).filter(([x, y]) => x || y);
    makan(...(pilihan.length ? pilihan[acak(pilihan.length)] : [0, 0]), 1);
  }
  function tekan(x, y) {
    if (giliran || hasil) return;
    makan(x, y, 0);
    const ini = putaran;
    setTimeout(() => komputer(ini), 600);
  }
  function gambar() {
    papan.replaceChildren(...deret(T).flatMap(y => deret(L).map(x => y < tinggi[x]
      ? petak(!x && !y ? '☠️' : '', '#92400e', () => tekan(x, y), `Cokelat ${x + 1},${y + 1}`) : el('div'))));
    pesan.textContent = hasil || (giliran ? 'Komputer berpikir...' : 'Giliranmu');
  }
  function baru() { putaran++; tinggi = Array(L).fill(T); hasil = ''; giliran = 0; gambar(); }
  baru();
}, duel);

tambahGame('koin', '🪙 Ambil Koin', ['Bergantian mengambil 1, 2, atau 3 koin.', 'Yang mengambil koin terakhir kalah.'], area => {
  const papan = kisi(7, 380), aksi_ = el('div');
  let koin, hasil, giliran, putaran = 0;
  const pesan = bingkai(area, papan, baru);
  area.append(aksi_);
  function ambil(n, siapa) {
    koin -= n;
    if (!koin) hasil = siapa ? '🎉 Kamu menang!' : '😅 Komputer menang';
    giliran = 1 - siapa;
    gambar();
  }
  function tekan(n) {
    if (giliran || hasil || n > koin) return;
    ambil(n, 0);
    const ini = putaran;
    setTimeout(() => {
      if (ini !== putaran || hasil || !papan.isConnected) return;
      const pintar = (koin - 1) % 4; // menyisakan 1, 5, 9, ...
      ambil(pintar && acak(3) ? pintar : 1 + acak(Math.min(3, koin)), 1);
    }, 600);
  }
  function gambar() {
    papan.replaceChildren(...deret(21).map(i => el('div', { style: 'font-size:min(7vw,2rem)' }, i < koin ? '🪙' : '')));
    pesan.textContent = hasil || `Sisa ${koin} koin · ${giliran ? 'komputer...' : 'giliranmu'}`;
  }
  aksi_.append(...[1, 2, 3].map(n => el('button', { onclick: () => tekan(n) }, `Ambil ${n}`)));
  function baru() { putaran++; koin = 21; hasil = ''; giliran = 0; gambar(); }
  baru();
}, duel);

tambahGame('dam', '🔴 Dam', ['Bidak melangkah serong maju. Lompati lawan untuk memakannya.', 'Sampai ujung, bidak jadi raja (👑) dan bisa mundur.', 'Menang jika lawan tidak bisa jalan.'], area => {
  const papan = kisi(8, 440);
  papan.style.gap = '1px';
  let s, giliran, dipilih, rantai, hasil, putaran = 0;
  const lawan = pilih('Lawan', [['komputer', 'Lawan komputer'], ['teman', '2 pemain']], baru);
  const pesan = kotakPesan();
  area.append(lawan, el('button', { onclick: baru }, 'Ulang'), pesan, papan);
  // Semua langkah sah bidak di kotak i: [tujuan, yang dimakan atau -1].
  function langkah(i) {
    const b = s[i];
    if (!b) return [];
    const x = i % 8, y = Math.floor(i / 8), arah = b.raja ? [-1, 1] : [b.p ? 1 : -1];
    return arah.flatMap(dy => [-1, 1].flatMap(dx => {
      const di = (n) => { const a = x + dx * n, c = y + dy * n; return a < 0 || a > 7 || c < 0 || c > 7 ? -1 : c * 8 + a; };
      const satu = di(1), dua = di(2);
      if (satu >= 0 && !s[satu]) return [[satu, -1]];
      return dua >= 0 && s[satu]?.p === 1 - b.p && !s[dua] ? [[dua, satu]] : [];
    }));
  }
  const semua = p => deret(64).filter(i => s[i]?.p === p).flatMap(i => langkah(i).map(l => [i, ...l]));
  const vsKomputer = () => lawan.value === 'komputer';
  function jalan(dari, ke, makan) {
    const b = s[dari];
    s[ke] = b; s[dari] = null;
    if (makan >= 0) s[makan] = null;
    const naik = !b.raja && Math.floor(ke / 8) === (b.p ? 7 : 0);
    if (naik) b.raja = true;
    if (makan >= 0 && !naik && langkah(ke).some(l => l[1] >= 0)) { rantai = dipilih = ke; } // makan beruntun
    else { rantai = dipilih = -1; giliran = 1 - giliran; }
    if (!semua(giliran).length) {
      const menang = 1 - giliran;
      hasil = vsKomputer() ? (menang ? '😅 Komputer menang' : '🎉 Kamu menang!') : `🏆 ${menang ? 'Hitam' : 'Merah'} menang!`;
    }
    gambar();
    if (!hasil && giliran === 1 && vsKomputer()) { const ini = putaran; setTimeout(() => komputer(ini), 500); }
  }
  function komputer(ini) {
    if (ini !== putaran || !papan.isConnected) return;
    let l = semua(1).filter(x => rantai < 0 || (x[0] === rantai && x[2] >= 0));
    if (l.some(x => x[2] >= 0)) l = l.filter(x => x[2] >= 0);
    jalan(...l[acak(l.length)]);
  }
  function tekan(i) {
    if (hasil || (vsKomputer() && giliran === 1)) return;
    const l = dipilih >= 0 && langkah(dipilih).find(x => x[0] === i && (rantai < 0 || x[1] >= 0));
    if (l) return jalan(dipilih, ...l);
    if (rantai < 0 && s[i]?.p === giliran) { dipilih = i; gambar(); }
  }
  function gambar() {
    const tujuan = new Set(dipilih >= 0 ? langkah(dipilih).filter(x => rantai < 0 || x[1] >= 0).map(x => x[0]) : []);
    papan.replaceChildren(...s.map((b, i) => petak(b ? (b.raja ? '👑' : b.p ? '⚫' : '🔴') : '',
      i === dipilih ? '#fde047' : tujuan.has(i) ? '#86efac' : (i + Math.floor(i / 8)) % 2 ? '#b58863' : '#f0d9b5', () => tekan(i), 'Kotak ' + (i + 1))));
    // Raja diberi warna pinggir sesuai pemiliknya.
    s.forEach((b, i) => { if (b?.raja) papan.children[i].style.border = `3px solid ${b.p ? '#111' : '#dc2626'}`; });
    pesan.textContent = hasil || `Giliran ${giliran ? 'hitam ⚫' : 'merah 🔴'}` + (rantai >= 0 ? ' · makan lagi!' : '');
  }
  function baru() {
    putaran++;
    s = deret(64).map(i => (i + Math.floor(i / 8)) % 2 && (i < 24 || i >= 40) ? { p: i < 24 ? 1 : 0, raja: false } : null);
    giliran = 0; dipilih = rantai = -1; hasil = ''; gambar();
  }
  baru();
}, duel);

// Kerangka game layar: tekan Mulai, lalu maju() dipanggil berulang.
function layarMain(area, mulai, maju, gambar, sentuh) {
  const kanvas = el('canvas', { width: 320, height: 440, className: 'layar-game' });
  const g = kanvas.getContext('2d'), pesan = kotakPesan();
  let jalan = false, skor = 0, bingkaiKe = 0;
  const posisiX = e => { const r = kanvas.getBoundingClientRect(); return (e.clientX - r.left) * kanvas.width / r.width; };
  const main = { g, get skor() { return skor; }, tambah: n => { skor += n; pesan.textContent = `Skor ${skor}`; },
    kalah: () => { jalan = false; pesan.textContent = `💥 Selesai! Skor ${skor}`; } };
  function putar(ini) {
    if (ini !== bingkaiKe || !kanvas.isConnected) return;
    if (jalan) maju(main);
    gambar(main);
    if (jalan) requestAnimationFrame(() => putar(ini));
  }
  function ulang() {
    skor = 0; jalan = true; pesan.textContent = 'Skor 0';
    mulai();
    putar(++bingkaiKe);
  }
  kanvas.onpointerdown = e => { if (jalan) sentuh(posisiX(e), main); gambar(main); };
  kanvas.onpointermove = e => { if (jalan) sentuh(posisiX(e), main, true); };
  area.append(pesan, kanvas, el('div', {}, el('button', { onclick: ulang }, '▶️ Mulai')));
  mulai();
  pesan.textContent = 'Tekan Mulai';
  requestAnimationFrame(() => gambar(main));
}

tambahGame('meteor', '☄️ Hindari Meteor', ['Tekan Mulai, lalu geser jari atau mouse.', 'Hindari meteor yang jatuh.'], area => {
  let x, batu, waktu;
  layarMain(area,
    () => { x = 160; batu = []; waktu = 0; },
    m => {
      waktu++;
      if (waktu % Math.max(14, 40 - Math.floor(m.skor / 3)) === 0) batu.push({ x: 20 + acak(280), y: -20 });
      for (const b of batu) b.y += 3 + m.skor / 15;
      if (batu.some(b => Math.hypot(b.x - x, b.y - 400) < 28)) return m.kalah();
      const lewat = batu.filter(b => b.y > 460).length;
      if (lewat) { batu = batu.filter(b => b.y <= 460); m.tambah(lewat); }
    },
    ({ g }) => {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, 320, 440);
      g.font = '32px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      g.fillText('🚀', x, 400);
      for (const b of batu) g.fillText('☄️', b.x, b.y);
    },
    nx => { x = Math.max(20, Math.min(300, nx)); });
}, skorTinggi);

tambahGame('tumpuk', '🏗️ Tumpuk Balok', ['Tekan layar untuk menjatuhkan balok.', 'Bagian yang tidak menumpu akan terpotong. Tumpuk setinggi mungkin!'], area => {
  let menara, balok, arah;
  layarMain(area,
    () => { menara = [{ x: 80, w: 160 }]; balok = { x: 0, w: 160 }; arah = 1; },
    m => {
      balok.x += arah * (2.5 + m.skor / 8);
      if (balok.x < 0 || balok.x + balok.w > 320) { arah = -arah; balok.x = Math.max(0, Math.min(320 - balok.w, balok.x)); }
    },
    ({ g }) => {
      g.fillStyle = '#1e1b4b'; g.fillRect(0, 0, 320, 440);
      const tampil = [...menara, balok], geser = Math.max(0, tampil.length - 14);
      tampil.slice(geser).forEach((b, i) => {
        g.fillStyle = `hsl(${(i + geser) * 25},80%,60%)`;
        g.fillRect(b.x, 414 - i * 26, b.w, 24);
      });
    },
    (_, m, geserSaja) => {
      if (geserSaja) return;
      const bawah = menara.at(-1), kiri = Math.max(balok.x, bawah.x), lebar = Math.min(balok.x + balok.w, bawah.x + bawah.w) - kiri;
      if (lebar <= 0) return m.kalah();
      menara.push({ x: kiri, w: lebar });
      balok = { x: 0, w: lebar }; arah = 1;
      m.tambah(1);
    });
}, skorTinggi);

menu(); // tampilkan daftar game yang sudah lengkap