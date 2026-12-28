'use strict';
// Login nama + password, poin, dan leaderboard. Harus dimuat setelah rekor.js.

document.head.append(el('style', {}, `
.layar-login { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; padding: 1rem; background: linear-gradient(160deg, #1e1b4b, #581c87 50%, #831843); }
.layar-login[hidden], .tombol-pemain[hidden], .notif[hidden] { display: none; }
.kartu-login { width: min(100%, 340px); background: #ffffff1a; border: 2px solid #ffffff44; border-radius: 1.5rem; padding: 1.5rem; }
.kartu-login input { width: 100%; box-sizing: border-box; margin: .3rem 0; }
.tombol-pemain { position: fixed; top: .5rem; right: .5rem; z-index: 20; margin: 0; max-width: 45%; font-size: .9rem; }
.notif { position: fixed; bottom: 1rem; left: 50%; transform: translateX(-50%); z-index: 50; background: #fde047; color: #111827; border-radius: 1rem; padding: .5rem 1.2rem; font-weight: 700; }
`));

const baca = kunci => { try { return localStorage.getItem(kunci); } catch { return null; } };
const tulis = (kunci, nilai) => { try { nilai === null ? localStorage.removeItem(kunci) : localStorage.setItem(kunci, nilai); } catch {} };
let pemain = null, token = null;

async function server(alamat, data) {
  const res = await fetch('/api/' + alamat, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error((await res.text()).trim());
  return res.json();
}

const inputNama = el('input', { className: 'isian', placeholder: 'Nama pemain', ariaLabel: 'Nama pemain', maxLength: 20, autocomplete: 'username' });
const inputSandi = el('input', { className: 'isian', type: 'password', placeholder: 'Password (min. 6)', ariaLabel: 'Password', maxLength: 72, autocomplete: 'current-password' });
const galat = el('p', {});
const tombolMasuk = el('button', { type: 'submit' }, '🚀 Masuk');
const tombolDaftar = el('button', { type: 'button', onclick: () => kirimLogin(true) }, '📝 Daftar baru');
const formulir = el('form', { className: 'kartu-login', onsubmit: e => { e.preventDefault(); kirimLogin(false); } },
  el('h2', {}, '👋 Selamat datang!'), el('p', {}, 'Pemain baru tekan Daftar. Sudah punya akun tekan Masuk.'),
  inputNama, inputSandi, tombolMasuk, tombolDaftar, galat);
const layarLogin = el('div', { className: 'layar-login' }, formulir);
const tombolPemain = el('button', { className: 'tombol-pemain', hidden: true, onclick: () => { if (confirm(`Keluar dari ${pemain}?`)) logout(); } });
const notif = el('div', { className: 'notif', hidden: true, role: 'status' });
document.body.append(tombolPemain, layarLogin, notif);

async function kirimLogin(baru) {
  tombolMasuk.disabled = tombolDaftar.disabled = true;
  galat.textContent = 'Tunggu sebentar...';
  try {
    const h = await server('masuk', { nama: inputNama.value, sandi: inputSandi.value, baru });
    inputSandi.value = galat.textContent = '';
    login(h.nama, h.token);
  } catch (e) {
    galat.textContent = '❌ ' + e.message;
  }
  tombolMasuk.disabled = tombolDaftar.disabled = false;
}

function tampilkan(nama, t) {
  pemain = nama;
  token = t;
  tombolPemain.textContent = `👤 ${nama} · Keluar`;
  tombolPemain.hidden = false;
  layarLogin.hidden = true;
}

// Rekor pribadi tiap nama tetap disimpan di browser ini.
const kunciRekor = nama => 'rekor-pemain:' + nama.toLowerCase();

function login(nama, t) {
  // Rekor dari login lama (tanpa password) dengan nama yang sama ikut terbawa.
  const lama = baca('pemain')?.toLowerCase() === nama.toLowerCase() ? baca('rekor-game') : null;
  try { rekorSemua = JSON.parse(baca(kunciRekor(nama)) || lama || '{}'); } catch { rekorSemua = {}; }
  simpanRekor();
  tulis('pemain', nama);
  tulis('token', t);
  tampilkan(nama, t);
  menu();
}

function logout(pesan = '') {
  tulis(kunciRekor(pemain), JSON.stringify(rekorSemua));
  server('keluar', { token }).catch(() => {});
  rekorSemua = {};
  simpanRekor();
  tulis('pemain', null);
  tulis('token', null);
  pemain = token = null;
  menu(); // hentikan game yang sedang berjalan
  bukaLaci(false);
  tombolPemain.hidden = true;
  layarLogin.hidden = false;
  inputNama.value = inputSandi.value = '';
  galat.textContent = pesan;
}

let waktuNotif;
function beriTahu(teks) {
  notif.textContent = teks;
  notif.hidden = false;
  clearTimeout(waktuNotif);
  waktuNotif = setTimeout(() => { notif.hidden = true; }, 2000);
}

async function dapatPoin() {
  if (!token) return;
  try {
    const h = await server('poin', { token });
    if (h.tambah) beriTahu(`⭐ +${h.tambah} poin`);
  } catch (e) {
    if (e.message.startsWith('sesi habis')) logout(e.message);
    else beriTahu('Poin gagal disimpan');
  }
}

// Kapan dapat poin: menang, menyelesaikan teka-teki, atau memecahkan rekor sendiri.
let skorAwal, jumlahAwal, suitAkhir = 0, sudahPoin = false, sudahTampil = false;
const bukaSebelumPoin = buka;
buka = id => {
  skorAwal = jumlahAwal = rekorSemua[id];
  suitAkhir = 0;
  sudahPoin = sudahTampil = false;
  bukaSebelumPoin(id);
};

function periksaPoin() {
  if (!token || kembali.hidden) return;
  if (!gameAktif) { // Game Online
    const menang = [...layar.querySelectorAll('.pesan')].some(p => p.textContent.includes('🎉 Kamu menang!'));
    if (menang && !sudahTampil) dapatPoin();
    sudahTampil = menang;
    return;
  }
  const a = ATURAN_REKOR[gameAktif];
  if (!a || latihan) return;
  const nilai = rekorSemua[gameAktif];
  if (gameAktif === 'suit') {
    const n = Number(layar.querySelector('p')?.textContent.match(a.pola)?.[1] || 0);
    if (n > suitAkhir) dapatPoin();
    suitAkhir = n;
  } else if (a.jenis === 'hitung') {
    if ((nilai || 0) > (jumlahAwal || 0)) dapatPoin();
    jumlahAwal = nilai;
  } else if (a.jenis === 'kecil') {
    const selesai = a.pola.test(layar.querySelector('.pesan')?.textContent || '');
    if (selesai && !sudahTampil) dapatPoin();
    sudahTampil = selesai;
  } else if (!sudahPoin && nilai > (skorAwal || 0)) {
    sudahPoin = true; // game skor: sekali tiap game dibuka
    dapatPoin();
  }
}
new MutationObserver(periksaPoin).observe(layar, { childList: true, subtree: true, characterData: true });

async function layarPapan() {
  const isi = el('section', {}, el('p', {}, 'Memuat...'));
  laci.replaceChildren(el('button', { onclick: layarPilihan }, '← Kembali'), el('h2', {}, '🥇 Leaderboard'), isi);
  try {
    const h = await server('papan', { token });
    isi.replaceChildren(
      el('p', {}, `Total poinmu: ${h.poinku}`),
      ...h.teratas.map((b, i) => el('div', {}, el('span', {}, `${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${b.nama}`), el('b', {}, `${b.poin} poin`))),
      el('button', { onclick: layarPapan }, '🔄 Segarkan'));
  } catch (e) {
    if (e.message.startsWith('sesi habis')) logout(e.message);
    else isi.replaceChildren(el('p', {}, '❌ ' + e.message));
  }
}

// Tambahkan tombol Leaderboard ke laci ☰.
const layarPilihanSebelumPapan = layarPilihan;
layarPilihan = () => {
  layarPilihanSebelumPapan();
  laci.append(el('button', { className: 'pilihan', onclick: layarPapan }, '🥇 Leaderboard'));
};

if (baca('pemain') && baca('token')) {
  tampilkan(baca('pemain'), baca('token'));
  server('papan', { token }).catch(e => { if (e.message.startsWith('sesi habis')) logout(e.message); });
}