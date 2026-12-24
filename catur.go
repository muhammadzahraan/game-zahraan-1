package main

import (
	"math/rand/v2"
	"strings"
)

// Papan: 64 karakter, indeks 0 = a8, 63 = h1.
// Huruf besar = putih, huruf kecil = hitam, '.' = kosong.
type Posisi struct {
	Papan   string   `json:"papan"`
	Giliran string   `json:"giliran"` // "w" atau "b"
	Rokade  string   `json:"rokade"`  // sisa hak rokade, mis. "KQkq"
	EP      int      `json:"ep"`      // kotak en passant, -1 jika tidak ada
	Netral  int      `json:"netral"`  // hitungan aturan 50 langkah
	Riwayat []string `json:"riwayat"` // untuk posisi berulang 3 kali
}

type Langkah struct {
	Dari  int    `json:"dari"`
	Ke    int    `json:"ke"`
	Promo string `json:"promo,omitempty"` // q, r, b, n
}

type caturReq struct {
	Posisi  *Posisi  `json:"posisi"` // kosong = permainan baru
	Langkah *Langkah `json:"langkah"`
	Bot     bool     `json:"bot"` // komputer memainkan hitam
}

type caturRes struct {
	Posisi   Posisi    `json:"posisi"`
	Langkah  []Langkah `json:"langkahSah"`
	Status   string    `json:"status"`
	Skak     bool      `json:"skak"`
	Terakhir *Langkah  `json:"terakhir"`
}

var (
	arahKuda   = [][2]int{{1, 2}, {2, 1}, {2, -1}, {1, -2}, {-1, -2}, {-2, -1}, {-2, 1}, {-1, 2}}
	arahLurus  = [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	arahMiring = [][2]int{{1, 1}, {1, -1}, {-1, 1}, {-1, -1}}
	arahSemua  = append(append([][2]int{}, arahLurus...), arahMiring...)
)

func posisiAwal() Posisi {
	return Posisi{
		Papan:   "rnbqkbnrpppppppp" + strings.Repeat(".", 32) + "PPPPPPPPRNBQKBNR",
		Giliran: "w", Rokade: "KQkq", EP: -1, Riwayat: []string{},
	}
}

func warna(b byte) string {
	switch {
	case b >= 'A' && b <= 'Z':
		return "w"
	case b >= 'a' && b <= 'z':
		return "b"
	}
	return ""
}

func lawan(w string) string {
	if w == "w" {
		return "b"
	}
	return "w"
}

func geser(i, dk, db int) (int, bool) {
	k, b := i%8+dk, i/8+db
	return b*8 + k, k >= 0 && k < 8 && b >= 0 && b < 8
}

// diserang: apakah kotak s diserang oleh warna w.
func diserang(p string, s int, w string) bool {
	cek := func(i int, jenis string) bool {
		return warna(p[i]) == w && strings.IndexByte(jenis, p[i]|32) >= 0
	}
	maju := -1
	if w == "b" {
		maju = 1
	}
	for _, dk := range []int{-1, 1} {
		if i, ok := geser(s, dk, -maju); ok && cek(i, "p") {
			return true
		}
	}
	for _, d := range arahKuda {
		if i, ok := geser(s, d[0], d[1]); ok && cek(i, "n") {
			return true
		}
	}
	for _, d := range arahSemua {
		jenis := "rq"
		if d[0] != 0 && d[1] != 0 {
			jenis = "bq"
		}
		i, ok := geser(s, d[0], d[1])
		if ok && cek(i, "k") {
			return true
		}
		for ok && p[i] == '.' {
			i, ok = geser(i, d[0], d[1])
		}
		if ok && cek(i, jenis) {
			return true
		}
	}
	return false
}

func skak(p string, w string) bool {
	raja := byte('K')
	if w == "b" {
		raja = 'k'
	}
	i := strings.IndexByte(p, raja)
	return i >= 0 && diserang(p, i, lawan(w))
}

func (p Posisi) calon() []Langkah {
	var hasil []Langkah
	w, papan := p.Giliran, p.Papan
	for s := range 64 {
		if warna(papan[s]) != w {
			continue
		}
		tambah := func(ke int) { hasil = append(hasil, Langkah{Dari: s, Ke: ke}) }
		jalan := func(arah [][2]int, sekali bool) {
			for _, d := range arah {
				for i, ok := geser(s, d[0], d[1]); ok; i, ok = geser(i, d[0], d[1]) {
					if warna(papan[i]) == w {
						break
					}
					tambah(i)
					if sekali || papan[i] != '.' {
						break
					}
				}
			}
		}
		switch papan[s] | 32 {
		case 'n':
			jalan(arahKuda, true)
		case 'b':
			jalan(arahMiring, false)
		case 'r':
			jalan(arahLurus, false)
		case 'q':
			jalan(arahSemua, false)
		case 'k':
			jalan(arahSemua, true)
			p.rokade(s, tambah)
		case 'p':
			maju, awal, akhir := -1, 6, 0
			if w == "b" {
				maju, awal, akhir = 1, 1, 7
			}
			pion := func(ke int) {
				if ke/8 == akhir {
					for _, pr := range []string{"q", "r", "b", "n"} {
						hasil = append(hasil, Langkah{s, ke, pr})
					}
				} else {
					tambah(ke)
				}
			}
			if i, ok := geser(s, 0, maju); ok && papan[i] == '.' {
				pion(i)
				if j, ok := geser(i, 0, maju); ok && s/8 == awal && papan[j] == '.' {
					tambah(j)
				}
			}
			for _, dk := range []int{-1, 1} {
				if i, ok := geser(s, dk, maju); ok && (warna(papan[i]) == lawan(w) || i == p.EP) {
					pion(i)
				}
			}
		}
	}
	return hasil
}

func (p Posisi) rokade(s int, tambah func(int)) {
	asal, hakK, hakQ, benteng := 60, "K", "Q", byte('R')
	if p.Giliran == "b" {
		asal, hakK, hakQ, benteng = 4, "k", "q", 'r'
	}
	musuh := lawan(p.Giliran)
	if s != asal || diserang(p.Papan, s, musuh) {
		return
	}
	if strings.Contains(p.Rokade, hakK) && p.Papan[s+3] == benteng &&
		p.Papan[s+1:s+3] == ".." && !diserang(p.Papan, s+1, musuh) {
		tambah(s + 2)
	}
	if strings.Contains(p.Rokade, hakQ) && p.Papan[s-4] == benteng &&
		p.Papan[s-3:s] == "..." && !diserang(p.Papan, s-1, musuh) {
		tambah(s - 2)
	}
}

// terapkan menjalankan langkah tanpa memeriksa keabsahan.
func (p Posisi) terapkan(l Langkah) Posisi {
	b := []byte(p.Papan)
	bidak := b[l.Dari]
	makan := b[l.Ke] != '.'
	jenis := bidak | 32
	if jenis == 'p' && l.Ke == p.EP {
		b[l.Dari/8*8+l.Ke%8] = '.'
		makan = true
	}
	b[l.Ke], b[l.Dari] = bidak, '.'
	if l.Promo != "" {
		b[l.Ke] = l.Promo[0]
		if p.Giliran == "w" {
			b[l.Ke] -= 32
		}
	}
	if jenis == 'k' && l.Ke-l.Dari == 2 {
		b[l.Dari+1], b[l.Dari+3] = b[l.Dari+3], '.'
	}
	if jenis == 'k' && l.Dari-l.Ke == 2 {
		b[l.Dari-1], b[l.Dari-4] = b[l.Dari-4], '.'
	}

	n := p
	n.Papan, n.Giliran, n.EP = string(b), lawan(p.Giliran), -1
	if jenis == 'p' && (l.Ke-l.Dari == 16 || l.Dari-l.Ke == 16) {
		n.EP = (l.Dari + l.Ke) / 2
	}
	for sudut, hak := range map[int]string{60: "KQ", 63: "K", 56: "Q", 4: "kq", 7: "k", 0: "q"} {
		if l.Dari == sudut || l.Ke == sudut {
			for _, h := range hak {
				n.Rokade = strings.ReplaceAll(n.Rokade, string(h), "")
			}
		}
	}
	n.Netral++
	if jenis == 'p' || makan {
		n.Netral = 0
	}
	return n
}

func (p Posisi) sah() []Langkah {
	hasil := []Langkah{}
	for _, l := range p.calon() {
		if !skak(p.terapkan(l).Papan, p.Giliran) {
			hasil = append(hasil, l)
		}
	}
	return hasil
}

func (p Posisi) kunci() string { return p.Papan + p.Giliran + p.Rokade + string(rune('A'+p.EP+1)) }

func (p Posisi) status(sah []Langkah) string {
	if len(sah) == 0 {
		if !skak(p.Papan, p.Giliran) {
			return "pat"
		}
		if p.Giliran == "w" {
			return "hitam menang"
		}
		return "putih menang"
	}
	ulang := 1
	for _, r := range p.Riwayat {
		if r == p.kunci() {
			ulang++
		}
	}
	sisa := strings.NewReplacer(".", "", "k", "", "K", "").Replace(p.Papan)
	switch {
	case p.Netral >= 100:
		return "seri (50 langkah)"
	case ulang >= 3:
		return "seri (posisi berulang)"
	case sisa == "" || (len(sisa) == 1 && strings.ContainsAny(sisa, "nNbB")):
		return "seri (bidak tidak cukup)"
	}
	return "jalan"
}

func (p Posisi) maju(l Langkah) Posisi {
	n := p.terapkan(l)
	if n.Netral == 0 {
		n.Riwayat = []string{}
	} else {
		n.Riwayat = append(append([]string{}, p.Riwayat...), p.kunci())
	}
	return n
}

var harga = map[byte]int{'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9}

func materi(papan, w string) int {
	total := 0
	for i := range 64 {
		if c := warna(papan[i]); c == w {
			total += harga[papan[i]|32]
		} else if c != "" {
			total -= harga[papan[i]|32]
		}
	}
	return total
}

// pilihBot: melihat 2 langkah ke depan (langkahnya sendiri dan balasan lawan).
func pilihBot(p Posisi, sah []Langkah) Langkah {
	best := -10000
	var pilihan []Langkah
	for _, l := range sah {
		n := p.terapkan(l)
		balasan := n.sah()
		skor := materi(n.Papan, p.Giliran)
		if len(balasan) == 0 {
			if skak(n.Papan, n.Giliran) {
				skor = 1000
			} else {
				skor = 0
			}
		} else {
			for _, b := range balasan {
				m := n.terapkan(b)
				s := materi(m.Papan, p.Giliran)
				if skak(m.Papan, m.Giliran) && len(m.sah()) == 0 {
					s = -1000
				}
				skor = min(skor, s)
			}
		}
		if skor > best {
			best, pilihan = skor, nil
		}
		if skor == best {
			pilihan = append(pilihan, l)
		}
	}
	return pilihan[rand.IntN(len(pilihan))]
}

func catur(q caturReq) (any, error) {
	p := posisiAwal()
	var terakhir *Langkah
	if q.Posisi != nil {
		p = *q.Posisi
		if len(p.Papan) != 64 || strings.Trim(p.Papan, ".pnbrqkPNBRQK") != "" ||
			(p.Giliran != "w" && p.Giliran != "b") || p.EP < -1 || p.EP > 63 || len(p.Riwayat) > 200 {
			return nil, errTidakSah
		}
	}
	if q.Langkah != nil {
		sah := p.sah()
		ketemu := false
		for _, l := range sah {
			ketemu = ketemu || l == *q.Langkah
		}
		if !ketemu || p.status(sah) != "jalan" {
			return nil, errTidakSah
		}
		p, terakhir = p.maju(*q.Langkah), q.Langkah
	}
	sah := p.sah()
	if q.Bot && p.Giliran == "b" && p.status(sah) == "jalan" {
		l := pilihBot(p, sah)
		p, terakhir = p.maju(l), &l
		sah = p.sah()
	}
	return caturRes{p, sah, p.status(sah), skak(p.Papan, p.Giliran), terakhir}, nil
}