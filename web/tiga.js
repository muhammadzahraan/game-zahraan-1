'use strict';
// Pilihan tampilan 2D / 3D di menu ☰. Harus dimuat paling akhir.
// Tidak perlu library tambahan: Ular Lapar digambar sendiri dalam 3D,
// game lain dibuat miring dan timbul dengan CSS.

let mode3D = false;
try { mode3D = localStorage.getItem('tampilan') === '3d'; } catch {}

// Daftar game yang punya tampilan 3D.
const GAME_3D = ['lapar', 'ttt', 'catur', 'juragan', 'ular', 'ingatan', 'empat', 'ranjau', 'tikus', 'warna', 'geser',
  'gabung', 'beda', 'urut', 'lampu', 'reversi', 'lima', 'sudoku', 'menara', 'congklak', 'kotak',
  'lebah', 'lari', 'bata', 'balok', 'pong', 'buah', 'balon', 'katak'];

const PAPAN = ':is(.papan, .menara, .congklak, .titik-kotak)';
document.head.append(el('style', {}, `
body.mode3d ${PAPAN} { box-sizing: border-box; transform: perspective(900px) rotateX(32deg); background: #6d28d9; padding: 8px; border-radius: .8rem; box-shadow: 0 10px 0 #4c1d95, 0 18px 0 #2e1065, 0 30px 24px #000a; margin-bottom: 1.5rem; }
body.mode3d .papan { gap: 4px; filter: none; width: min(90%, 560px); }
body.mode3d ${PAPAN} > * { filter: drop-shadow(0 5px 0 #0009); }
body.mode3d ${PAPAN} > button:active { filter: none; translate: 0 5px; }
body.mode3d canvas:not(.arena) { transform: perspective(900px) rotateX(24deg); box-shadow: 0 8px 0 #a16207, 0 15px 0 #713f12, 0 26px 20px #000a; margin-bottom: 1.5rem; }
`));
document.body.classList.toggle('mode3d', mode3D);

// Canvas yang miring: hitung ulang posisi sentuhan supaya tetap tepat.
for (const jenis of ['pointerdown', 'pointermove', 'pointerup', 'click']) {
  document.addEventListener(jenis, e => {
    const k = e.target;
    if (!mode3D || k.tagName !== 'CANVAS') return;
    const kotak = k.getBoundingClientRect();
    const x = kotak.left + (e.offsetX + k.clientLeft) * kotak.width / k.offsetWidth;
    const y = kotak.top + (e.offsetY + k.clientTop) * kotak.height / k.offsetHeight;
    Object.defineProperties(e, { clientX: { value: x }, clientY: { value: y } });
  }, true);
}

// Dipanggil Ular Lapar setiap selesai menggambar versi 2D.
window.gambar3D = (kanvas, N, ular, apel) => {
  if (!mode3D) return;
  const g = kanvas.getContext('2d'), W = kanvas.width;
  const miring = 55 * Math.PI / 180, sin = Math.sin(miring), cos = Math.cos(miring);
  const jarak = N * 2.2, fokus = jarak * (W / N) * 0.85;

  // Ubah titik 3D (x, tinggi, z) menjadi titik di layar.
  function titik(x, t, z) {
    const X = x - N / 2, Z = z - N / 2;
    const skala = fokus / (jarak - Z * cos - t * sin);
    return [W / 2 + X * skala, W / 2 + (Z * sin - t * cos) * skala];
  }
  function bidang(warna, ...sudut) {
    g.fillStyle = warna;
    g.beginPath();
    sudut.forEach((s, i) => g[i ? 'lineTo' : 'moveTo'](...titik(...s)));
    g.closePath();
    g.fill();
  }
  function balok(x, z, tinggi, atas, depan, samping) {
    const a = x + 0.08, b = x + 0.92, c = z + 0.08, d = z + 0.92;
    bidang('#0006', [a + 0.2, 0, c + 0.2], [b + 0.2, 0, c + 0.2], [b + 0.2, 0, d + 0.2], [a + 0.2, 0, d + 0.2]); // bayangan
    if (b < N / 2) bidang(samping, [b, 0, c], [b, tinggi, c], [b, tinggi, d], [b, 0, d]);
    if (a > N / 2) bidang(samping, [a, 0, c], [a, tinggi, c], [a, tinggi, d], [a, 0, d]);
    bidang(depan, [a, 0, d], [b, 0, d], [b, tinggi, d], [a, tinggi, d]);
    bidang(atas, [a, tinggi, c], [b, tinggi, c], [b, tinggi, d], [a, tinggi, d]);
  }

  g.clearRect(0, 0, W, W);
  bidang('#14532d', [0, -0.8, N], [N, -0.8, N], [N, 0, N], [0, 0, N]); // tebal papan
  for (let z = 0; z < N; z++) {
    for (let x = 0; x < N; x++) {
      bidang((x + z) % 2 ? '#166534' : '#15803d', [x, 0, z], [x + 1, 0, z], [x + 1, 0, z + 1], [x, 0, z + 1]);
    }
  }
  const benda = ular.map(([x, z], i) => ({ x, z, warna: i === 0 ? ['#fde047', '#ca8a04', '#a16207'] : ['#4ade80', '#22c55e', '#16a34a'], tinggi: i === 0 ? 1.1 : 0.8 }));
  benda.push({ x: apel[0], z: apel[1], warna: ['#f87171', '#dc2626', '#991b1b'], tinggi: 0.9 });
  // Gambar dari yang paling jauh, supaya yang dekat menutupi.
  benda.sort((p, q) => p.z - q.z || Math.abs(q.x + 0.5 - N / 2) - Math.abs(p.x + 0.5 - N / 2));
  benda.forEach(o => balok(o.x, o.z, o.tinggi, ...o.warna));
};

function pilihTampilan(tiga) {
  mode3D = tiga;
  try { localStorage.setItem('tampilan', tiga ? '3d' : '2d'); } catch {}
  document.body.classList.toggle('mode3d', tiga);
  bukaLaci(false);
  menu(); // kembali ke daftar game agar tampilan baru dipakai
}

function layarTampilan() {
  const pilihan = (teks, aktif, fn) => el('button', { className: 'pilihan' + (aktif ? ' aktif' : ''), onclick: fn }, teks);
  laci.replaceChildren(
    el('button', { onclick: layarPilihan }, '← Kembali'),
    el('h2', {}, '🕹️ Tampilan'),
    pilihan('🟦 Main 2D', !mode3D, () => pilihTampilan(false)),
    pilihan('🧊 Main 3D', mode3D, () => pilihTampilan(true)),
    el('p', {}, `Mode 3D menampilkan ${GAME_3D.length} game.`));
}

// Di mode 3D, daftar game hanya berisi game yang punya tampilan 3D.
const menuSemua = menu;
menu = () => {
  menuSemua();
  if (!mode3D) return;
  const ids = GAME_3D.filter(id => GAME[id]);
  const daftar = el('div', { className: 'menu' }, ...ids.map(id => el('button', { onclick: () => buka(id) }, GAME[id].judul)));
  const cari = el('input', { className: 'isian', placeholder: '🔍 Cari game 3D...', ariaLabel: 'Cari game', oninput: () => {
    for (const b of daftar.children) b.hidden = !b.textContent.toLowerCase().includes(cari.value.toLowerCase());
  } });
  layar.replaceChildren(el('p', {}, `🧊 Mode 3D: pilih dari ${ids.length} permainan`), cari,
    el('button', { onclick: () => buka(ids[acak(ids.length)]) }, '🎁 Game acak'), daftar);
};
kembali.onclick = menu;
if (mode3D) menu();

// Tambahkan tombol 2D & 3D ke laci ☰.
const layarPilihanSebelumTampilan = layarPilihan;
layarPilihan = () => {
  layarPilihanSebelumTampilan();
  laci.append(el('button', { className: 'pilihan', onclick: layarTampilan }, '🧊 2D & 3D'));
};