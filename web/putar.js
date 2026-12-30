'use strict';
// Kamera 3D bisa diputar dari arah mana saja. Dimuat paling akhir.

let putarY = 0, miringX = 32, modePutar = false, seret = null, abaikanKlik = false, ularTerakhir = null;
const BENDA_3D = ':is(.papan, .menara, .congklak, .titik-kotak, canvas)';

document.head.append(el('style', {}, `
body.mode3d #layar :is(.papan, .menara, .congklak, .titik-kotak), body.mode3d #layar canvas:not(.arena) {
  transform: perspective(900px) rotateX(var(--miring, 32deg)) rotateZ(var(--putar, 0deg)) scale(var(--skala, 1)); }
body.mode3d.putar-kamera #layar ${BENDA_3D} { cursor: grab; touch-action: none; }
body.mode3d { padding-bottom: 4rem; }
.kamera { position: fixed; left: .5rem; bottom: .5rem; z-index: 30; display: flex; gap: .25rem; }
.kamera[hidden] { display: none; }
.kamera button { margin: 0; font-size: .9rem; }
.kamera button.aktif { background: #fde047; }
`));

const tombolPutar = el('button', { onclick: () => {
  modePutar = !modePutar;
  tombolPutar.classList.toggle('aktif', modePutar);
  document.body.classList.toggle('putar-kamera', modePutar);
} }, '🔄 Putar');
const panel = el('div', { className: 'kamera', hidden: true }, tombolPutar,
  el('button', { onclick: () => { putarY = 0; miringX = 32; terapkan(); } }, '↺ Reset'));
document.body.append(panel);

// Pasang sudut kamera ke semua papan, dan kecilkan supaya tetap muat saat diputar.
function terapkan() {
  const benda = layar.querySelectorAll(BENDA_3D);
  panel.hidden = !mode3D || !benda.length;
  document.body.style.setProperty('--putar', putarY + 'deg');
  document.body.style.setProperty('--miring', miringX + 'deg');
  const c = Math.abs(Math.cos(putarY * Math.PI / 180)), s = Math.abs(Math.sin(putarY * Math.PI / 180));
  benda.forEach(b => {
    const l = b.offsetWidth, t = b.offsetHeight;
    if (l && t) b.style.setProperty('--skala', Math.min(1, l / (l * c + t * s), t / (l * s + t * c)));
  });
  if (ularTerakhir?.[0].isConnected) window.gambar3D(...ularTerakhir);
}
new MutationObserver(terapkan).observe(layar, { childList: true, subtree: true });

// Mouse: tahan klik kanan lalu geser, atau geser di area kosong. HP: tekan 🔄 Putar dulu.
window.addEventListener('pointerdown', e => {
  abaikanKlik = false;
  if (!mode3D || panel.hidden || e.target.closest('.kamera') || !layar.contains(e.target)) return;
  const kananMouse = e.button === 2;
  const diBenda = e.target.closest(BENDA_3D);
  const areaKosong = e.pointerType === 'mouse' && e.button === 0 && !diBenda && !e.target.closest('button, input, select, summary, label, a');
  if (!kananMouse && !areaKosong && !(modePutar && diBenda)) return;
  e.stopPropagation(); // jangan sampai game ikut bereaksi
  e.preventDefault();
  abaikanKlik = true;
  seret = { x: e.clientX, y: e.clientY };
}, true);
window.addEventListener('pointermove', e => {
  if (!seret) return;
  e.stopPropagation();
  putarY = (putarY + (e.clientX - seret.x) * 0.6) % 360;
  miringX = Math.max(0, Math.min(70, miringX - (e.clientY - seret.y) * 0.4));
  seret = { x: e.clientX, y: e.clientY };
  terapkan();
}, true);
for (const jenis of ['pointerup', 'pointercancel']) window.addEventListener(jenis, () => { seret = null; }, true);
window.addEventListener('click', e => {
  if (abaikanKlik && layar.contains(e.target)) { e.stopPropagation(); e.preventDefault(); }
  abaikanKlik = false;
}, true);
window.addEventListener('contextmenu', e => { if (mode3D && !panel.hidden && layar.contains(e.target)) e.preventDefault(); }, true);

// Ular Lapar versi kamera putar (menggantikan gambar3D di tiga.js).
window.gambar3D = (kanvas, N, ular, apel) => {
  ularTerakhir = [kanvas, N, ular, apel];
  if (!mode3D) return;
  const g = kanvas.getContext('2d'), W = kanvas.width;
  // miringX 0 = dilihat dari atas, 70 = hampir dari samping.
  const tinggiKamera = (90 - miringX * 0.95) * Math.PI / 180, sin = Math.sin(tinggiKamera), cos = Math.cos(tinggiKamera);
  const a = putarY * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const jarak = N * 2.4, fokus = jarak * (W / N) * 0.82 / (Math.abs(ca) + Math.abs(sa)); // mengecil saat diagonal
  const geser = (x, z) => [(x - N / 2) * ca - (z - N / 2) * sa, (x - N / 2) * sa + (z - N / 2) * ca];

  function titik([x, t, z]) {
    const [X, Z] = geser(x, z);
    const skala = fokus / (jarak - Z * cos - t * sin);
    return [W / 2 + X * skala, W / 2 + (Z * sin - t * cos) * skala];
  }
  function bidang(warna, sudut) {
    g.fillStyle = warna;
    g.beginPath();
    sudut.forEach((s, i) => g[i ? 'lineTo' : 'moveTo'](...titik(s)));
    g.closePath();
    g.fill();
  }
  // Sisi tegak hanya digambar kalau menghadap kamera.
  function sisi(x1, z1, x2, z2, bawah, atas, nx, nz, warna) {
    const [, Z] = geser((x1 + x2) / 2, (z1 + z2) / 2);
    const n = nx * sa + nz * ca, nX = nx * ca - nz * sa;
    const [X] = geser((x1 + x2) / 2, (z1 + z2) / 2);
    if (-X * nX + (jarak * cos - Z) * n > 0) bidang(warna, [[x1, bawah, z1], [x2, bawah, z2], [x2, atas, z2], [x1, atas, z1]]);
  }
  function kotak(x1, z1, x2, z2, bawah, atas, warnaAtas, warnaDepan, warnaSamping) {
    sisi(x1, z1, x2, z1, bawah, atas, 0, -1, warnaDepan);
    sisi(x1, z2, x2, z2, bawah, atas, 0, 1, warnaDepan);
    sisi(x1, z1, x1, z2, bawah, atas, -1, 0, warnaSamping);
    sisi(x2, z1, x2, z2, bawah, atas, 1, 0, warnaSamping);
    if (warnaAtas) bidang(warnaAtas, [[x1, atas, z1], [x2, atas, z1], [x2, atas, z2], [x1, atas, z2]]);
  }

  g.clearRect(0, 0, W, W);
  kotak(0, 0, N, N, -0.8, 0, null, '#14532d', '#0f3d21');
  for (let z = 0; z < N; z++) {
    for (let x = 0; x < N; x++) bidang((x + z) % 2 ? '#166534' : '#15803d', [[x, 0, z], [x + 1, 0, z], [x + 1, 0, z + 1], [x, 0, z + 1]]);
  }
  const benda = ular.map(([x, z], i) => ({ x, z, tinggi: i === 0 ? 1.1 : 0.8, warna: i === 0 ? ['#fde047', '#ca8a04', '#a16207'] : ['#4ade80', '#22c55e', '#16a34a'] }));
  benda.push({ x: apel[0], z: apel[1], tinggi: 0.9, warna: ['#f87171', '#dc2626', '#991b1b'] });
  // Gambar dari yang paling jauh dari kamera.
  const jauh = o => { const [X, Z] = geser(o.x + 0.5, o.z + 0.5); return X * X + (jarak * cos - Z) ** 2; };
  benda.sort((p, q) => jauh(q) - jauh(p));
  benda.forEach(o => kotak(o.x + 0.08, o.z + 0.08, o.x + 0.92, o.z + 0.92, 0, o.tinggi, ...o.warna));
};

terapkan();