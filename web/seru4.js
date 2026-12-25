'use strict';
// 15 game tambahan, pencarian, dan tombol game acak. Dimuat setelah seru3.js.

document.head.append(el('style', {}, `
.g5 { grid-template-columns: repeat(5, 1fr); max-width: 380px; gap: 6px; }
.g6 { grid-template-columns: repeat(6, 1fr); max-width: 380px; gap: 4px; }
.g5 > button, .g6 > button { font-size: 1.5rem; border-radius: .6rem; opacity: 1; }
.lampu { background: #334155; } .g5 > button.lampu.nyala { background: #fde047; }
.besar { display: block; width: 100%; min-height: 11rem; font-size: 1.5rem; }
.isian { font: inherit; padding: .6rem; width: min(100%, 20rem); border-radius: .6rem; border: 0; margin: .25rem; }
.titik-kotak { display: grid; grid-template-columns: repeat(4, 16px 1fr) 16px; grid-auto-rows: auto; max-width: 320px; margin: 0 auto; align-items: stretch; }
.titik-kotak > * { margin: 0; padding: 0; min-height: 16px; border-radius: 4px; display: flex; align-items: center; justify-content: center; }
.titik-kotak .simpul { background: #fde047; border-radius: 50%; }
.titik-kotak .petak { min-height: 62px; font-size: 1.8rem; }
.titik-kotak button { background: #ffffff33; opacity: 1; box-shadow: none; }
`));

// Penghitung waktu yang berhenti sendiri saat pemain keluar dari game.
function ulangi(elemen, fn, ms) {
  const t = setInterval(() => (elemen.isConnected ? fn() : clearInterval(t)), ms);
  return () => clearInterval(t);
}

// Satu mesin untuk semua kuis. Jawaban benar selalu ditulis pertama di data.
function kuis(SOAL) {
  return area => {
    let urut, nomor, skor;
    const pesan = kotakPesan(), tanya = el('h3'), opsi = el('div');
    function tampil() {
      if (nomor === urut.length) {
        tanya.textContent = '';
        opsi.replaceChildren(el('button', { onclick: baru }, 'Main lagi'));
        pesan.textContent = `🏁 Selesai! Benar ${skor} dari ${urut.length}.`;
        return;
      }
      const [soal, ...jawab] = urut[nomor];
      tanya.textContent = soal;
      pesan.textContent = `Soal ${nomor + 1}/${urut.length} · Skor ${skor}`;
      let dijawab = false;
      opsi.replaceChildren(...kocok([...jawab]).map(j => el('button', { onclick: () => {
        if (dijawab) return;
        dijawab = true;
        if (j === jawab[0]) skor++;
        pesan.textContent = j === jawab[0] ? '✅ Benar!' : `❌ Jawabannya: ${jawab[0]}`;
        const u = urut;
        setTimeout(() => { if (u === urut) { nomor++; tampil(); } }, 900);
      } }, j)));
    }
    function baru() { urut = kocok([...SOAL]); nomor = 0; skor = 0; tampil(); }
    area.append(pesan, tanya, opsi);
    baru();
  };
}

const UMUM = [
  ['Ibu kota Jepang?', 'Tokyo', 'Osaka', 'Kyoto'], ['Planet terdekat dari Matahari?', 'Merkurius', 'Venus', 'Mars'],
  ['Hewan darat tercepat?', 'Cheetah', 'Singa', 'Kuda'], ['Jumlah sisi segi enam?', '6', '5', '8'],
  ['Samudra terluas?', 'Pasifik', 'Atlantik', 'Hindia'], ['Tahun kemerdekaan Indonesia?', '1945', '1928', '1950'],
  ['Gas yang diserap tumbuhan saat fotosintesis?', 'Karbon dioksida', 'Nitrogen', 'Helium'], ['Candi Borobudur ada di provinsi?', 'Jawa Tengah', 'Jawa Timur', 'Bali'],
  ['Mamalia yang bisa terbang?', 'Kelelawar', 'Tupai', 'Burung unta'], ['Satu abad sama dengan?', '100 tahun', '10 tahun', '1000 tahun']];
const BENDERA = [
  ['🇮🇩', 'Indonesia', 'Monako', 'Polandia'], ['🇯🇵', 'Jepang', 'Bangladesh', 'Korea Selatan'], ['🇹🇭', 'Thailand', 'Kosta Rika', 'Laos'],
  ['🇲🇾', 'Malaysia', 'Amerika Serikat', 'Liberia'], ['🇧🇷', 'Brasil', 'Argentina', 'Portugal'], ['🇨🇦', 'Kanada', 'Peru', 'Austria'],
  ['🇰🇷', 'Korea Selatan', 'Jepang', 'Tiongkok'], ['🇫🇷', 'Prancis', 'Belanda', 'Rusia'], ['🇮🇹', 'Italia', 'Meksiko', 'Irlandia'],
  ['🇪🇬', 'Mesir', 'Irak', 'Yaman']];
const EMOJI = [
  ['🌧️ + 🌈', 'Pelangi setelah hujan', 'Banjir', 'Musim salju'], ['🍚 + 🍳', 'Nasi goreng', 'Bubur ayam', 'Lontong'],
  ['🌞 + 🕶️', 'Cuaca panas', 'Malam hari', 'Hujan deras'], ['📚 + 🏫', 'Sekolah', 'Pasar', 'Bioskop'],
  ['🎂 + 🎈', 'Ulang tahun', 'Lomba lari', 'Kerja bakti'], ['🐝 + 🍯', 'Madu', 'Gula aren', 'Sirup'],
  ['✈️ + 🧳', 'Liburan', 'Belajar', 'Memasak'], ['🌙 + 😴', 'Tidur malam', 'Sarapan', 'Olahraga']];
const TEKA = [
  ['Punya jarum tapi tidak bisa menjahit?', 'Jam', 'Landak', 'Kompas'], ['Makin diisi makin ringan?', 'Balon gas', 'Ember', 'Tas'],
  ['Punya gigi tapi tidak bisa makan?', 'Sisir', 'Hiu', 'Buaya'],
  ['Punya leher tapi tidak punya kepala?', 'Botol', 'Jerapah', 'Angsa'], ['Selalu datang tapi tidak pernah sampai?', 'Besok', 'Kereta', 'Surat'],
  ['Basah saat mengeringkan?', 'Handuk', 'Matahari', 'Angin']];

function mainReaksi(area) {
  let keadaan = 'diam', awal, tunda, terbaik = 0;
  const pesan = kotakPesan(), papan = el('button', { className: 'besar' }, 'Ketuk untuk mulai');
  const atur = (k, teks, warna) => { keadaan = k; papan.textContent = teks; papan.style.background = warna; };
  papan.onpointerdown = () => {
    if (keadaan === 'diam') {
      atur('tunggu', 'Tunggu hijau...', '#f87171');
      tunda = setTimeout(() => { awal = performance.now(); atur('siap', 'KETUK!', '#4ade80'); }, 1200 + Math.random() * 2500);
    } else if (keadaan === 'tunggu') {
      clearTimeout(tunda);
      atur('diam', 'Terlalu cepat! Coba lagi', '');
    } else {
      const ms = Math.round(performance.now() - awal);
      terbaik = terbaik ? Math.min(terbaik, ms) : ms;
      pesan.textContent = `Reaksimu ${ms} ms · Terbaik ${terbaik} ms`;
      atur('diam', 'Ketuk untuk coba lagi', '');
    }
  };
  area.append(pesan, papan);
}

function mainKlik(area) {
  let skor = 0, sisa = 0, stop;
  const pesan = kotakPesan(), tombol = el('button', { className: 'besar' }, '👆 Ketuk secepatnya!');
  tombol.onclick = () => {
    if (sisa < 0) return;
    if (sisa === 0) {
      skor = 0; sisa = 100;
      stop = ulangi(tombol, () => {
        sisa--;
        pesan.textContent = `Waktu ${(sisa / 10).toFixed(1)} · Ketukan ${skor}`;
        if (sisa === 0) {
          stop(); sisa = -1;
          pesan.textContent = `🏁 ${skor} ketukan dalam 10 detik!`;
          setTimeout(() => { sisa = 0; }, 1500);
        }
      }, 100);
    }
    skor++;
  };
  pesan.textContent = 'Berapa ketukan dalam 10 detik?';
  area.append(pesan, tombol);
}

function mainBeda(area) {
  const PASANG = [['😀', '😃'], ['🐶', '🐺'], ['🍎', '🍅'], ['🌕', '🌝'], ['🐱', '🐯'], ['🌲', '🌳']];
  let level;
  const pesan = kotakPesan(), grid = papanBaru('g6');
  function putaran() {
    const [a, b] = PASANG[acak(PASANG.length)], beda = acak(36);
    pesan.textContent = `Level ${level}: cari yang berbeda!`;
    grid.replaceChildren(...Array.from({ length: 36 }, (_, i) => el('button', { onclick: () => {
      if (i !== beda) return void (pesan.textContent = 'Bukan itu, cari lagi!');
      level++; putaran();
    } }, i === beda ? b : a)));
  }
  function baru() { level = 1; putaran(); }
  area.append(el('button', { onclick: baru }, 'Ulang'), pesan, grid);
  baru();
}

function mainUrut(area) {
  let berikut, awal, stop = () => {};
  const pesan = kotakPesan(), grid = papanBaru('g5');
  function baru() {
    stop(); berikut = 1; awal = 0;
    pesan.textContent = 'Ketuk angka 1 sampai 25 berurutan.';
    grid.replaceChildren(...kocok([...Array(25).keys()]).map(i => {
      const n = i + 1;
      return el('button', { onclick: e => {
        if (n !== berikut) return;
        if (n === 1) {
          awal = Date.now();
          stop = ulangi(grid, () => { pesan.textContent = `Waktu ${((Date.now() - awal) / 1000).toFixed(1)} detik`; }, 100);
        }
        e.target.disabled = true; e.target.style.opacity = .2; berikut++;
        if (n === 25) { stop(); pesan.textContent = `🎉 Selesai dalam ${((Date.now() - awal) / 1000).toFixed(1)} detik!`; }
      } }, String(n));
    }));
  }
  area.append(el('button', { onclick: baru }, 'Acak ulang'), pesan, grid);
  baru();
}

function mainKetik(area) {
  const KALIMAT = ['saya suka bermain game bersama teman', 'kucing itu tidur di atas meja belajar', 'hari ini cuaca sangat cerah sekali',
    'belajar sedikit setiap hari lama lama jadi pandai', 'adik membeli es krim rasa cokelat di warung'];
  let target, awal;
  const pesan = kotakPesan(), tampil = el('h3');
  const input = el('input', { className: 'isian', autocomplete: 'off', ariaLabel: 'Ketik di sini', placeholder: 'Ketik di sini' });
  function baru() { target = KALIMAT[acak(KALIMAT.length)]; awal = 0; input.value = ''; input.disabled = false; tampil.textContent = target; pesan.textContent = 'Waktu mulai saat kamu mengetik.'; }
  input.oninput = () => {
    awal ||= Date.now();
    const v = input.value.toLowerCase();
    pesan.textContent = target.startsWith(v) ? '✅ Lanjut...' : '❌ Ada yang salah ketik';
    if (v.trim() === target) {
      const detik = (Date.now() - awal) / 1000;
      input.disabled = true;
      pesan.textContent = `🎉 ${detik.toFixed(1)} detik · ${Math.round(target.split(' ').length / Math.max(detik, 1) * 60)} kata per menit`;
    }
  };
  area.append(pesan, tampil, input, el('button', { onclick: baru }, 'Kalimat baru'));
  baru();
}

function mainLampu(area) {
  let lampu, langkah;
  const pesan = kotakPesan(), grid = papanBaru('g5');
  const tekan = i => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dk, db]) => {
    const k = i % 5 + dk, b = Math.floor(i / 5) + db;
    if (k >= 0 && k < 5 && b >= 0 && b < 5) lampu[b * 5 + k] ^= 1;
  });
  function gambar() {
    const menang = !lampu.some(Boolean);
    grid.replaceChildren(...lampu.map((n, i) => el('button', { className: 'lampu' + (n ? ' nyala' : ''), disabled: menang,
      ariaLabel: n ? 'Lampu menyala' : 'Lampu mati', onclick: () => { tekan(i); langkah++; gambar(); } })));
    pesan.textContent = menang ? `🎉 Semua padam dalam ${langkah} langkah!` : `Padamkan semua lampu · Langkah ${langkah}`;
  }
  function baru() {
    lampu = Array(25).fill(0);
    do { for (let i = 0; i < 8; i++) tekan(acak(25)); } while (!lampu.some(Boolean)); // pasti bisa diselesaikan
    langkah = 0; gambar();
  }
  area.append(el('button', { onclick: baru }, 'Acak ulang'), pesan, grid);
  baru();
}

function mainPong(area) {
  const kanvas = el('canvas', { width: 300, height: 420, className: 'layar-game' }), g = kanvas.getContext('2d');
  const pesan = kotakPesan();
  let p, x, y, dx, dy, stop = () => {};
  const lawan = pilih('Lawan', [['bot', 'Lawan komputer'], ['teman', 'Lawan teman (2 jari)']], () => {});
  function bola(arah) { x = 150; y = 210; dx = Math.random() < .5 ? -2 : 2; dy = 3 * arah; }
  function gambar() {
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, 300, 420);
    g.fillStyle = '#ffffff55'; g.fillRect(0, 209, 300, 2);
    g.fillStyle = '#f87171'; g.fillRect(p[0].x - 35, 14, 70, 10);
    g.fillStyle = '#4ade80'; g.fillRect(p[1].x - 35, 396, 70, 10);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
    pesan.textContent = `🔴 ${p[0].skor} : ${p[1].skor} 🟢`;
  }
  function langkah() {
    x += dx; y += dy;
    if (x < 7 || x > 293) { dx *= -1; x = Math.max(7, Math.min(293, x)); }
    if (lawan.value === 'bot') p[0].x += Math.max(-2.4, Math.min(2.4, x - p[0].x));
    const i = dy < 0 ? 0 : 1, garis = i ? 390 : 30;
    if ((i ? y >= garis && y < garis + 12 : y <= garis && y > garis - 12) && Math.abs(x - p[i].x) < 42) {
      dy = -dy * 1.04; dy = Math.max(-8, Math.min(8, dy)); dx = (x - p[i].x) / 8;
    }
    if (y < -10) { p[1].skor++; bola(1); }
    if (y > 430) { p[0].skor++; bola(-1); }
    gambar();
    const juara = p.findIndex(o => o.skor >= 5);
    if (juara >= 0) { stop(); pesan.textContent = `🏆 ${juara ? '🟢 Hijau' : '🔴 Merah'} menang!`; }
  }
  function siapkan() { p = [{ x: 150, skor: 0 }, { x: 150, skor: 0 }]; bola(1); gambar(); }
  kanvas.onpointerdown = kanvas.onpointermove = e => {
    const r = kanvas.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * 300;
    const i = lawan.value === 'teman' && e.clientY - r.top < r.height / 2 ? 0 : 1;
    p[i].x = Math.max(35, Math.min(265, px));
  };
  area.append(lawan, el('button', { onclick: () => { stop(); siapkan(); stop = ulangi(kanvas, langkah, 16); } }, '▶ Mulai'), pesan, kanvas);
  siapkan();
}

function mainBuah(area) {
  const kanvas = el('canvas', { width: 320, height: 400, className: 'layar-game' }), g = kanvas.getContext('2d');
  const pesan = kotakPesan();
  let keranjang = 160, jatuh, skor, nyawa, hitung, stop = () => {};
  function gambar() {
    g.fillStyle = '#bae6fd'; g.fillRect(0, 0, 320, 400);
    g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000';
    jatuh.forEach(b => g.fillText(b.ikon, b.x, b.y));
    g.fillText('🧺', keranjang, 385);
  }
  function langkah() {
    if (hitung++ % 40 === 0) jatuh.push({ x: 20 + acak(280), y: 0, ikon: acak(5) ? ['🍎', '🍌', '🍇', '🍊'][acak(4)] : '💣' });
    jatuh.forEach(b => { b.y += 2.5 + skor / 15; });
    jatuh = jatuh.filter(b => {
      const tangkap = b.y > 360 && b.y < 400 && Math.abs(b.x - keranjang) < 30;
      if (tangkap) b.ikon === '💣' ? nyawa-- : skor++;
      else if (b.y >= 400 && b.ikon !== '💣') nyawa--;
      return !tangkap && b.y < 400;
    });
    gambar();
    pesan.textContent = `Skor ${skor} · ${'❤️'.repeat(Math.max(nyawa, 0))}`;
    if (nyawa <= 0) { stop(); pesan.textContent = `💥 Selesai! Skor ${skor}`; }
  }
  function siapkan() { jatuh = []; skor = 0; nyawa = 3; hitung = 0; gambar(); }
  kanvas.onpointerdown = kanvas.onpointermove = e => {
    const r = kanvas.getBoundingClientRect();
    keranjang = (e.clientX - r.left) / r.width * 320;
  };
  area.append(el('button', { onclick: () => { stop(); siapkan(); stop = ulangi(kanvas, langkah, 20); } }, '▶ Mulai'), pesan, kanvas);
  pesan.textContent = 'Tangkap buah, hindari bom.';
  siapkan();
}

function mainDadu(area) {
  let total, giliran, kumpul, selesai;
  const pesan = kotakPesan(), dadu = el('div', { className: 'kata' }, '🎲'), skor = el('h3');
  const lempar = el('button', { onclick: () => {
    const n = acak(6) + 1;
    dadu.textContent = '⚀⚁⚂⚃⚄⚅'[n - 1] + ' ' + n;
    if (n === 1) { ganti('Dapat 1! Poin giliran hangus.'); return; }
    kumpul += n;
    gambar(`Terkumpul ${kumpul}`);
  } }, '🎲 Lempar');
  const simpan = el('button', { onclick: () => {
    total[giliran] += kumpul;
    if (total[giliran] >= 50) { selesai = true; gambar(`🏆 Pemain ${giliran + 1} menang!`); } else ganti('Poin disimpan.');
  } }, '💾 Simpan');
  function gambar(teks) {
    pesan.textContent = `${teks} · Giliran Pemain ${giliran + 1}`;
    skor.textContent = `Pemain 1: ${total[0]} · Pemain 2: ${total[1]}`;
    lempar.disabled = simpan.disabled = selesai;
  }
  function ganti(teks) { kumpul = 0; giliran = 1 - giliran; gambar(teks); }
  function baru() { total = [0, 0]; giliran = 0; kumpul = 0; selesai = false; dadu.textContent = '🎲'; gambar('Capai 50 poin'); }
  area.append(pesan, skor, dadu, lempar, simpan, el('button', { onclick: baru }, 'Ulang'));
  baru();
}

function mainTambang(area) {
  let posisi = 0;
  const pesan = kotakPesan(), tali = el('div', { className: 'kata' });
  const tarik = (n, teks, warna) => el('button', { className: 'besar', style: 'min-height:7rem;background:' + warna, onpointerdown: () => {
    if (Math.abs(posisi) >= 10) return;
    posisi += n; gambar();
  } }, teks);
  function gambar() {
    tali.textContent = '—'.repeat((10 + posisi) / 2) + '🪢' + '—'.repeat((10 - posisi) / 2);
    pesan.textContent = posisi <= -10 ? '🏆 Merah menang!' : posisi >= 10 ? '🏆 Biru menang!' : 'Ketuk tombolmu secepat mungkin!';
  }
  area.append(pesan, tarik(-1, '🔴 TARIK', '#fca5a5'), tali, tarik(1, '🔵 TARIK', '#93c5fd'),
    el('button', { onclick: () => { posisi = 0; gambar(); } }, 'Ulang'));
  gambar();
}

function mainKotak(area) {
  const TANDA = ['🔴', '🔵'];
  let garis, petak, giliran;
  const pesan = kotakPesan(), grid = el('div', { className: 'titik-kotak' });
  const sisi = (r, c) => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
  function tarik(r, c) {
    garis.set(r + ',' + c, giliran);
    let dapat = false;
    for (let y = 1; y < 9; y += 2) for (let x = 1; x < 9; x += 2) {
      if (!petak.has(y + ',' + x) && sisi(y, x).every(([a, b]) => garis.has(a + ',' + b))) { petak.set(y + ',' + x, giliran); dapat = true; }
    }
    if (!dapat) giliran = 1 - giliran; // berhasil menutup kotak: jalan lagi
    gambar();
  }
  function gambar() {
    const sel = [];
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      const k = r + ',' + c;
      if (r % 2 === 0 && c % 2 === 0) sel.push(el('div', { className: 'simpul' }));
      else if (r % 2 && c % 2) sel.push(el('div', { className: 'petak' }, petak.has(k) ? TANDA[petak.get(k)] : ''));
      else sel.push(el('button', { disabled: garis.has(k), ariaLabel: 'Garis ' + k, style: garis.has(k) ? 'background:' + WARNA[garis.get(k)] : '', onclick: () => tarik(r, c) }));
    }
    grid.replaceChildren(...sel);
    const n = [0, 1].map(p => [...petak.values()].filter(v => v === p).length);
    pesan.textContent = petak.size === 16
      ? (n[0] === n[1] ? 'Seri!' : `🏆 ${TANDA[n[0] > n[1] ? 0 : 1]} menang!`) + ` ${n[0]} : ${n[1]}`
      : `Giliran ${TANDA[giliran]} · 🔴 ${n[0]} : ${n[1]} 🔵`;
  }
  function baru() { garis = new Map(); petak = new Map(); giliran = 0; gambar(); }
  area.append(el('button', { onclick: baru }, 'Ulang'), pesan, grid);
  baru();
}

const g = (judul, main, ...cara) => ({ judul, main, cara });
Object.assign(GAME, {
  umum: g('🌍 Kuis Umum', kuis(UMUM), 'Pilih jawaban yang benar. Bisa dimainkan bergantian dengan teman.'),
  bendera: g('🚩 Tebak Bendera', kuis(BENDERA), 'Tebak negara dari benderanya.'),
  emoji: g('😄 Tebak Emoji', kuis(EMOJI), 'Tebak maksud gabungan emoji.'),
  teka: g('🤔 Teka-Teki', kuis(TEKA), 'Jawab teka-teki lucu.'),
  reaksi: g('⚡ Tes Reaksi', mainReaksi, 'Ketuk kotak, tunggu sampai hijau, lalu ketuk secepatnya.'),
  klik: g('👆 Klik Cepat', mainKlik, 'Ketuk tombol sebanyak mungkin dalam 10 detik.'),
  beda: g('🔍 Cari yang Beda', mainBeda, 'Temukan satu gambar yang berbeda dari yang lain.'),
  urut: g('🔟 Urut Angka', mainUrut, 'Ketuk angka 1 sampai 25 secepatnya.'),
  ketik: g('⌨️ Ketik Cepat', mainKetik, 'Ketik kalimat yang tampil dengan benar.'),
  lampu: g('💡 Lampu Padam', mainLampu, 'Mengetuk lampu membalik lampu itu dan tetangganya.', 'Padamkan semuanya.'),
  pong: g('🏓 Ping Pong', mainPong, 'Geser papanmu untuk memantulkan bola. Pertama mencapai 5 menang.', 'Lawan teman: satu jari di atas, satu di bawah.'),
  buah: g('🧺 Tangkap Buah', mainBuah, 'Geser keranjang. Tangkap buah dan hindari bom.'),
  dadu: g('🎲 Dadu Nekat', mainDadu, 'Dua pemain. Lempar terus untuk mengumpulkan poin, atau simpan.', 'Angka 1 menghanguskan poin giliran. Pertama mencapai 50 menang.'),
  tambang: g('🪢 Tarik Tambang', mainTambang, 'Dua pemain di satu layar. Ketuk tombolmu secepat mungkin.'),
  kotak: g('🔲 Titik Kotak', mainKotak, 'Dua pemain bergantian menarik garis.', 'Yang menutup kotak mendapat kotaknya dan jalan lagi.'),
});

// Menu baru: ada pencarian dan tombol acak.
menu = function () {
  sesi++; sibuk = false;
  kembali.hidden = true;
  const daftar = el('div', { className: 'menu' }, ...Object.entries(GAME).map(([id, gm]) => el('button', { onclick: () => buka(id) }, gm.judul)));
  const cari = el('input', { className: 'isian', placeholder: '🔍 Cari game...', ariaLabel: 'Cari game', oninput: () => {
    for (const b of daftar.children) b.hidden = !b.textContent.toLowerCase().includes(cari.value.toLowerCase());
  } });
  const ids = Object.keys(GAME);
  layar.replaceChildren(el('p', {}, `Pilih dari ${ids.length} permainan:`), cari,
    el('button', { onclick: () => buka(ids[acak(ids.length)]) }, '🎁 Game acak'), daftar);
};
kembali.onclick = menu;
menu();