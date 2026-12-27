'use strict';
// Game Online lewat kode ruangan. Harus dimuat paling akhir (setelah login.js).
// Kedua HP terhubung langsung (WebRTC) dengan bantuan layanan gratis PeerJS.

document.head.append(el('style', {}, `
.kode-ruang { font-size: 2.4rem; font-weight: 700; letter-spacing: .4rem; color: #fde047; margin: .5rem; }
.chat { margin-top: 1rem; background: #ffffff1a; border: 1px solid #ffffff33; border-radius: 1rem; padding: .6rem; }
.chat[hidden] { display: none; }
.chat-isi { height: 11rem; overflow-y: auto; display: flex; flex-direction: column; gap: .35rem; text-align: left; margin-bottom: .5rem; }
.chat-isi p { margin: 0; padding: .35rem .7rem; border-radius: .8rem; max-width: 85%; overflow-wrap: anywhere; background: #e5e7eb; color: #111827; align-self: flex-start; }
.chat-isi p.saya { background: #fde047; align-self: flex-end; }
.chat form { display: flex; gap: .25rem; }
.chat input { flex: 1; min-width: 0; margin: 0; width: auto; }
`));

const URL_PEERJS = window.URL_PEERJS || 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
const HURUF_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function muatPeerJS() {
  if (window.Peer) return Promise.resolve();
  return new Promise((ok, gagal) => {
    const s = el('script', { src: URL_PEERJS, onload: ok, onerror: () => { s.remove(); gagal(new Error('PeerJS gagal dimuat')); } });
    document.head.append(s);
  });
}

// Tiap game menerima: saya (0 = pembuat ruangan, 1 = tamu) dan kirim(langkah).
// Mengembalikan fungsi terima(langkah) untuk langkah dari lawan.
function suitOnline(area, saya, kirim) {
  const IKON = { batu: '✊', gunting: '✌️', kertas: '✋' };
  const MENANG = { batu: 'gunting', gunting: 'kertas', kertas: 'batu' };
  const pesan = kotakPesan(), skor = el('h3');
  let punyaku = null, punyaDia = null, menang = 0, kalah = 0;
  const tombol = Object.keys(IKON).map(p => el('button', { onclick: () => {
    if (punyaku) return;
    punyaku = p; kirim(p);
    pesan.textContent = `Kamu memilih ${IKON[p]}. Menunggu lawan...`;
    cek();
  } }, IKON[p] + ' ' + p));
  function cek() {
    if (!punyaku || !punyaDia) return;
    let hasil = 'Seri!';
    if (MENANG[punyaku] === punyaDia) { menang++; hasil = '🎉 Kamu menang!'; }
    else if (punyaku !== punyaDia) { kalah++; hasil = '😅 Kamu kalah'; }
    pesan.textContent = `Kamu ${IKON[punyaku]} vs ${IKON[punyaDia]} lawan. ${hasil}`;
    skor.textContent = `Kamu ${menang} : ${kalah} Lawan`;
    punyaku = punyaDia = null;
  }
  pesan.textContent = 'Pilih jagoanmu!';
  area.append(...tombol, pesan, skor);
  return p => { if (IKON[p] && !punyaDia) { punyaDia = p; cek(); } };
}

// Kerangka game papan bergiliran. cari(papan, k) = indeks petak yang diisi, atau -1.
function papanOnline(area, saya, kirim, opsi) {
  const pesan = kotakPesan(), grid = papanBaru(opsi.kelas);
  let papan, giliran, selesai;
  function baru() { papan = Array(opsi.lebar * opsi.tinggi).fill(-1); giliran = 0; selesai = ''; gambar(); }
  function menang(i, p) {
    const L = opsi.lebar;
    return [[1, 0], [0, 1], [1, 1], [1, -1]].some(([dk, db]) => {
      let n = 1;
      for (const s of [1, -1]) {
        let k = i % L + dk * s, b = Math.floor(i / L) + db * s;
        while (k >= 0 && k < L && b >= 0 && b < opsi.tinggi && papan[b * L + k] === p) { n++; k += dk * s; b += db * s; }
      }
      return n >= opsi.sebaris;
    });
  }
  function jalan(k) {
    const i = opsi.cari(papan, k);
    if (selesai || i < 0) return false;
    const p = giliran;
    papan[i] = p;
    if (menang(i, p)) selesai = p === saya ? '🎉 Kamu menang!' : '😅 Kamu kalah';
    else if (papan.every(v => v >= 0)) selesai = 'Seri!';
    giliran = 1 - p;
    gambar();
    return true;
  }
  function gambar() {
    grid.replaceChildren(...papan.map((v, i) => el('button', { ariaLabel: 'Petak ' + (i + 1),
      onclick: () => { if (giliran === saya && jalan(i)) kirim(i); } }, v < 0 ? '' : opsi.tanda[v])));
    pesan.textContent = selesai || `${giliran === saya ? 'Giliranmu' : 'Giliran lawan'} · kamu ${opsi.tanda[saya]}`;
  }
  area.append(pesan, grid);
  baru();
  return k => { if (giliran !== saya && Number.isInteger(k) && k >= 0 && k < papan.length) jalan(k); };
}

const GAME_ONLINE = {
  suit: ['✊ Suit', suitOnline],
  ttt: ['❌ Tic-Tac-Toe', (a, s, k) => papanOnline(a, s, k, { kelas: 'ttt', lebar: 3, tinggi: 3, sebaris: 3, tanda: ['X', 'O'],
    cari: (papan, i) => (papan[i] < 0 ? i : -1) })],
  empat: ['🔴 Empat Sebaris', (a, s, k) => papanOnline(a, s, k, { kelas: 'g7', lebar: 7, tinggi: 6, sebaris: 4, tanda: ['🔴', '🟡'],
    cari: (papan, i) => { for (let b = 5; b >= 0; b--) if (papan[b * 7 + i % 7] < 0) return b * 7 + i % 7; return -1; } })],
};

function bukaOnline() {
  sesi++; sibuk = false;
  gameAktif = null; // game online tidak masuk rekor
  kembali.hidden = false;
  const area = el('div'), status = kotakPesan(), isi = el('div');
  layar.replaceChildren(el('h2', {}, '🌐 Game Online'),
    el('details', {}, el('summary', {}, '📖 Cara bermain'), el('ul', {},
      ...['Satu orang menekan Buat ruangan, lalu mengirim kodenya ke teman.', 'Teman mengetik kode itu dan menekan Gabung.',
        'Pembuat ruangan memilih game. Jangan tutup halaman selama bermain.', 'Bermainlah hanya dengan teman yang kamu kenal.'].map(t => el('li', {}, t)))), area);
  const chat = buatChat(teks => {
    if (!sambungan?.open) return false;
    sambungan.send({ t: 'chat', v: teks, nama: pemain });
    return true;
  });
  area.append(status, isi, chat.kotak);

  let peer = null, sambungan = null, terima = null, saya = 0, idGame = null;
  const jaga = setInterval(() => {
    if (!area.isConnected) { clearInterval(jaga); tutup(); window.removeEventListener('pagehide', awal); }
  }, 500);
  // Putuskan sambungan dan hapus chat.
  function tutup() {
    const lama = peer;
    peer = sambungan = terima = null;
    chat.hapus();
    lama?.destroy();
  }
  const kirim = data => { if (sambungan?.open) sambungan.send(data); };

  function awal() {
    tutup();
    const input = el('input', { className: 'isian', placeholder: 'Kode ruangan', ariaLabel: 'Kode ruangan', maxLength: 5, autocomplete: 'off' });
    isi.replaceChildren(el('button', { onclick: buat }, '➕ Buat ruangan'), el('p', {}, 'atau gabung ke ruangan teman:'), input,
      el('button', { onclick: () => gabung(input.value.trim().toUpperCase()) }, '🚪 Gabung'));
  }

  function mulaiGame(id) {
    if (!GAME_ONLINE[id]) return;
    idGame = id;
    const tempat = el('div');
    terima = GAME_ONLINE[id][1](tempat, saya, v => kirim({ t: 'langkah', v }));
    status.textContent = `🟢 Terhubung · ${GAME_ONLINE[id][0]}`;
    isi.replaceChildren(tempat,
      el('button', { onclick: () => { mulaiGame(idGame); kirim({ t: 'mulai', v: idGame }); } }, '🔁 Ulang'),
      ...(saya === 0 ? [el('button', { onclick: pilihGame }, '🎮 Ganti game')] : []));
  }

  function pilihGame() {
    status.textContent = '🟢 Teman terhubung! Pilih game:';
    isi.replaceChildren(...Object.entries(GAME_ONLINE).map(([id, [judul]]) =>
      el('button', { onclick: () => { mulaiGame(id); kirim({ t: 'mulai', v: id }); } }, judul)));
  }

  function pasang(c) {
    sambungan = c;
    c.on('open', () => {
      chat.buka();
      if (saya === 0) pilihGame();
      else { status.textContent = '🟢 Terhubung! Menunggu teman memilih game...'; isi.replaceChildren(); }
    });
    c.on('data', d => {
      if (!area.isConnected) return;
      if (d?.t === 'mulai' && GAME_ONLINE[d.v]) mulaiGame(d.v);
      else if (d?.t === 'langkah') terima?.(d.v);
      else if (d?.t === 'chat') chat.terima(d.v, d.nama);
    });
    const putus = () => { if (area.isConnected && sambungan === c) { awal(); status.textContent = '🔌 Teman keluar.'; } };
    c.on('close', putus);
    c.on('iceStateChanged', keadaan => { if (keadaan === 'failed' || keadaan === 'closed') putus(); });
  }

  // Menyiapkan PeerJS, lalu menjalankan lanjut() setelah terhubung ke layanan.
  async function siapkan(id, lanjut) {
    status.textContent = 'Menghubungkan...';
    isi.replaceChildren(el('button', { onclick: () => { awal(); status.textContent = 'Dibatalkan.'; } }, 'Batal'));
    try { await muatPeerJS(); }
    catch { awal(); status.textContent = '❌ Gagal memuat. Cek koneksi internet.'; return; }
    if (!area.isConnected) return;
    peer = new Peer(id, window.OPSI_PEER);
    peer.on('open', lanjut);
    peer.on('connection', c => { if (saya === 0 && !sambungan) pasang(c); else c.on('open', () => c.close()); });
    peer.on('error', e => {
      if (!area.isConnected) return;
      awal();
      status.textContent = e.type === 'peer-unavailable' ? '❌ Kode tidak ditemukan.' : '❌ Gagal terhubung. Coba lagi atau ganti jaringan.';
    });
  }

  function buat() {
    saya = 0;
    const kode = Array.from({ length: 5 }, () => HURUF_KODE[acak(HURUF_KODE.length)]).join('');
    siapkan('zahraan1-' + kode, () => {
      status.textContent = 'Kirim kode ini ke temanmu, lalu tunggu:';
      isi.prepend(el('div', { className: 'kode-ruang' }, kode));
    });
  }

  function gabung(kode) {
    if (kode.length !== 5) { status.textContent = 'Kode terdiri dari 5 huruf/angka.'; return; }
    saya = 1;
    siapkan(undefined, () => pasang(peer.connect('zahraan1-' + kode, { reliable: true })));
  }

  window.addEventListener('pagehide', awal); // tab ditutup atau dimuat ulang
  awal();
  status.textContent = 'Main bareng teman dari HP masing-masing.';
}

// Kotak chat. Pesan hanya ada di layar (tidak disimpan di mana pun).
function buatChat(kirimPesan) {
  const daftar = el('div', { className: 'chat-isi', ariaLive: 'polite' });
  const input = el('input', { className: 'isian', placeholder: 'Tulis pesan...', ariaLabel: 'Tulis pesan', maxLength: 200, autocomplete: 'off' });
  function tambah(teks, dariSaya, nama) {
    daftar.append(el('p', { className: dariSaya ? 'saya' : '' }, el('b', {}, (dariSaya ? 'Kamu' : nama) + ': '), teks));
    while (daftar.children.length > 100) daftar.firstChild.remove();
    daftar.scrollTop = daftar.scrollHeight;
  }
  const form = el('form', { onsubmit: e => {
    e.preventDefault();
    const teks = input.value.trim();
    if (!teks || !kirimPesan(teks)) return;
    tambah(teks, true);
    input.value = '';
  } }, input, el('button', { type: 'submit' }, 'Kirim'));
  const kotak = el('div', { className: 'chat', hidden: true }, el('b', {}, '💬 Chat'), daftar, form);
  return {
    kotak,
    terima: (teks, nama) => tambah(String(teks).slice(0, 200), false, String(nama || 'Teman').slice(0, 20)),
    buka: () => { kotak.hidden = false; },
    hapus: () => { daftar.replaceChildren(); input.value = ''; kotak.hidden = true; },
  };
}

// Tambahkan tombol Game Online ke laci ☰.
const layarPilihanAsli = layarPilihan;
layarPilihan = () => {
  layarPilihanAsli();
  laci.append(el('button', { className: 'pilihan', onclick: () => { bukaLaci(false); bukaOnline(); } }, '🌐 Game Online'));
};