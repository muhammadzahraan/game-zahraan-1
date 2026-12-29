'use strict';
// Pilihan tampilan 2D / 3D di menu ☰. Harus dimuat paling akhir.
// 3D digambar sendiri di canvas, tidak perlu library tambahan.

let mode3D = false;
try { mode3D = localStorage.getItem('tampilan') === '3d'; } catch {}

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
    el('p', {}, 'Untuk sekarang, 3D baru ada di 🍎 Ular Lapar.'));
}

// Tambahkan tombol 2D & 3D ke laci ☰.
const layarPilihanSebelumTampilan = layarPilihan;
layarPilihan = () => {
  layarPilihanSebelumTampilan();
  laci.append(el('button', { className: 'pilihan', onclick: layarTampilan }, '🧊 2D & 3D'));
};