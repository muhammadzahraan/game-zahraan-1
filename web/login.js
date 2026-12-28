'use strict';
// Login nama pemain (tanpa kata sandi). Harus dimuat setelah rekor.js.
// Tiap nama punya rekor sendiri, disimpan di browser ini saja.

document.head.append(el('style', {}, `
.layar-login { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; padding: 1rem; background: linear-gradient(160deg, #1e1b4b, #581c87 50%, #831843); }
.layar-login[hidden], .tombol-pemain[hidden] { display: none; }
.kartu-login { width: min(100%, 340px); background: #ffffff1a; border: 2px solid #ffffff44; border-radius: 1.5rem; padding: 1.5rem; }
.tombol-pemain { position: fixed; top: .5rem; right: .5rem; z-index: 20; margin: 0; max-width: 45%; font-size: .9rem; }
`));

const baca = kunci => { try { return localStorage.getItem(kunci); } catch { return null; } };
const tulis = (kunci, nilai) => { try { nilai === null ? localStorage.removeItem(kunci) : localStorage.setItem(kunci, nilai); } catch {} };
const cadangan = {}; // dipakai kalau browser menolak menyimpan
let pemain = null;

const input = el('input', { className: 'isian', placeholder: 'Nama pemain', ariaLabel: 'Nama pemain', maxLength: 20, autocomplete: 'nickname' });
const galat = el('p', {});
const formulir = el('form', { className: 'kartu-login', onsubmit: e => {
  e.preventDefault();
  const nama = input.value.trim().replace(/\s+/g, ' ');
  if (nama.length < 2) return void (galat.textContent = 'Nama minimal 2 huruf.');
  masuk(nama);
} }, el('h2', {}, '👋 Selamat datang!'), el('p', {}, 'Tulis namamu untuk mulai bermain.'), input, el('button', { type: 'submit' }, '🚀 Masuk'), galat);
const layarLogin = el('div', { className: 'layar-login' }, formulir);
const tombolPemain = el('button', { className: 'tombol-pemain', hidden: true, onclick: keluar });
document.body.append(tombolPemain, layarLogin);

function tampilkan(nama) {
  pemain = nama;
  tombolPemain.textContent = `👤 ${nama} · Keluar`;
  tombolPemain.hidden = false;
  layarLogin.hidden = true;
}

function masuk(nama) {
  const kunci = 'rekor-pemain:' + nama.toLowerCase();
  // Pemain pertama mewarisi rekor yang sudah ada sebelum ada login.
  const pertama = !baca('sudah-login') && !Object.keys(cadangan).length;
  if (!pertama) {
    try { rekorSemua = JSON.parse(baca(kunci) || cadangan[kunci] || '{}'); } catch { rekorSemua = {}; }
    simpanRekor();
  }
  tulis('sudah-login', '1');
  tulis('pemain', nama);
  tampilkan(nama);
  menu();
}

function keluar() {
  if (!confirm(`Keluar dari ${pemain}?`)) return;
  const kunci = 'rekor-pemain:' + pemain.toLowerCase();
  cadangan[kunci] = JSON.stringify(rekorSemua);
  tulis(kunci, cadangan[kunci]);
  rekorSemua = {};
  simpanRekor();
  tulis('pemain', null);
  pemain = null;
  menu(); // hentikan game yang sedang berjalan
  tombolPemain.hidden = true;
  layarLogin.hidden = false;
  input.value = galat.textContent = '';
  input.focus();
}

const tersimpan = baca('pemain');
if (tersimpan) tampilkan(tersimpan);