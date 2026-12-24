package main

import (
	"fmt"
	"math/rand/v2"
)

const (
	modal      = 1500
	gajiLewat  = 200
	batasRonde = 30
)

type Petak struct {
	Nama  string `json:"nama"`
	Jenis string `json:"jenis"` // mulai, kota, kartu, pajak, bebas, penjara, ditangkap
	Harga int    `json:"harga"`
	Grup  int    `json:"grup"`
}

func kota(nama string, harga, grup int) Petak { return Petak{nama, "kota", harga, grup} }
func khusus(nama, jenis string) Petak        { return Petak{Nama: nama, Jenis: jenis} }

var petak = []Petak{
	khusus("Mulai", "mulai"), kota("Ambon", 60, 1), khusus("Kejutan", "kartu"), kota("Kupang", 80, 1), kota("Jayapura", 100, 2), kota("Sorong", 120, 2),
	khusus("Penjara", "penjara"), kota("Palu", 140, 3), kota("Manado", 160, 3), khusus("Pajak", "pajak"), kota("Pontianak", 180, 4), kota("Samarinda", 200, 4),
	khusus("Taman Kota", "bebas"), kota("Padang", 220, 5), khusus("Kejutan", "kartu"), kota("Medan", 240, 5), kota("Makassar", 260, 6), kota("Denpasar", 280, 6),
	khusus("Ditangkap", "ditangkap"), kota("Semarang", 300, 7), kota("Yogyakarta", 320, 7), khusus("Kejutan", "kartu"), kota("Surabaya", 350, 8), kota("Jakarta", 400, 8),
}

var kartu = []struct {
	Teks  string
	Nilai int
}{
	{"Menang lomba desa", 100}, {"Dapat THR", 150}, {"Panen melimpah", 80},
	{"Servis motor", -60}, {"Bayar listrik", -90}, {"Traktir teman", -50},
}

type Pemain struct {
	Uang     int  `json:"uang"`
	Posisi   int  `json:"posisi"`
	Tahan    bool `json:"tahan"`
	Bangkrut bool `json:"bangkrut"`
}

type jState struct {
	Pemain  []Pemain `json:"pemain"`
	Pemilik []int    `json:"pemilik"` // -1 = belum dimiliki
	Giliran int      `json:"giliran"`
	Fase    string   `json:"fase"` // lempar, beli, selesai
	Ronde   int      `json:"ronde"`
	Dadu    [2]int   `json:"dadu"`
	Pesan   string   `json:"pesan"`
}

type jReq struct {
	Baru  int     `json:"baru"`
	State *jState `json:"state"`
	Aksi  string  `json:"aksi"` // lempar, beli, lewati
}

func sewa(s *jState, i int) int {
	r := petak[i].Harga / 4
	for j, p := range petak {
		if j != i && p.Grup == petak[i].Grup && s.Pemilik[j] != s.Pemilik[i] {
			return r
		}
	}
	return r * 2 // pemilik punya satu grup warna lengkap
}

func kaya(s *jState, i int) int {
	total := s.Pemain[i].Uang
	for j, o := range s.Pemilik {
		if o == i {
			total += petak[j].Harga
		}
	}
	return total
}

// akhiri memindahkan giliran dan memeriksa akhir permainan.
func akhiri(s *jState) {
	aktif := 0
	for _, p := range s.Pemain {
		if !p.Bangkrut {
			aktif++
		}
	}
	lama := s.Giliran
	for range s.Pemain {
		s.Giliran = (s.Giliran + 1) % len(s.Pemain)
		if !s.Pemain[s.Giliran].Bangkrut {
			break
		}
	}
	if s.Giliran <= lama {
		s.Ronde++
	}
	s.Fase = "lempar"
	if aktif > 1 && s.Ronde <= batasRonde {
		return
	}
	juara := -1
	for i, p := range s.Pemain {
		if !p.Bangkrut && (juara < 0 || kaya(s, i) > kaya(s, juara)) {
			juara = i
		}
	}
	s.Fase = "selesai"
	s.Pesan += fmt.Sprintf(" Permainan selesai, Pemain %d juaranya!", juara+1)
}

func bayar(s *jState, i, jumlah, penerima int) {
	p := &s.Pemain[i]
	dibayar := min(jumlah, p.Uang)
	p.Uang -= jumlah
	if penerima >= 0 {
		s.Pemain[penerima].Uang += dibayar
	}
	if p.Uang < 0 {
		p.Uang, p.Bangkrut = 0, true
		for j, o := range s.Pemilik {
			if o == i {
				s.Pemilik[j] = -1
			}
		}
		s.Pesan += " Bangkrut!"
	}
}

func lemparJuragan(s *jState, d1, d2, acak int) {
	i := s.Giliran
	p := &s.Pemain[i]
	if p.Tahan {
		p.Tahan = false
		s.Pesan = fmt.Sprintf("Pemain %d ditahan, lewat satu giliran.", i+1)
		akhiri(s)
		return
	}
	s.Dadu = [2]int{d1, d2}
	baru := p.Posisi + d1 + d2
	s.Pesan = fmt.Sprintf("Pemain %d melempar %d+%d", i+1, d1, d2)
	if baru >= len(petak) {
		p.Uang += gajiLewat
		s.Pesan += fmt.Sprintf(" (lewat Mulai, +%d)", gajiLewat)
	}
	p.Posisi = baru % len(petak)
	t := petak[p.Posisi]
	s.Pesan += ", tiba di " + t.Nama + "."

	switch t.Jenis {
	case "kota":
		o := s.Pemilik[p.Posisi]
		if o < 0 && p.Uang >= t.Harga {
			s.Fase = "beli"
			return
		}
		if o >= 0 && o != i {
			r := sewa(s, p.Posisi)
			s.Pesan += fmt.Sprintf(" Bayar sewa %d ke Pemain %d.", r, o+1)
			bayar(s, i, r, o)
		}
	case "pajak":
		s.Pesan += " Bayar pajak 100."
		bayar(s, i, 100, -1)
	case "kartu":
		k := kartu[acak%len(kartu)]
		s.Pesan += fmt.Sprintf(" %s: %+d.", k.Teks, k.Nilai)
		if k.Nilai > 0 {
			p.Uang += k.Nilai
		} else {
			bayar(s, i, -k.Nilai, -1)
		}
	case "ditangkap":
		p.Posisi, p.Tahan = 6, true
		s.Pesan += " Masuk penjara!"
	}
	akhiri(s)
}

func juragan(q jReq) (any, error) {
	res := func(s *jState) any { return map[string]any{"state": s, "petak": petak} }
	if q.State == nil {
		if q.Baru < 2 || q.Baru > 4 {
			return nil, errTidakSah
		}
		s := &jState{Fase: "lempar", Ronde: 1, Pesan: "Mulai! Pemain 1 lempar dadu."}
		for range q.Baru {
			s.Pemain = append(s.Pemain, Pemain{Uang: modal})
		}
		for range petak {
			s.Pemilik = append(s.Pemilik, -1)
		}
		return res(s), nil
	}
	s := q.State
	n := len(s.Pemain)
	if n < 2 || n > 4 || len(s.Pemilik) != len(petak) || s.Giliran < 0 || s.Giliran >= n {
		return nil, errTidakSah
	}
	for _, p := range s.Pemain {
		if p.Posisi < 0 || p.Posisi >= len(petak) {
			return nil, errTidakSah
		}
	}
	for _, o := range s.Pemilik {
		if o < -1 || o >= n {
			return nil, errTidakSah
		}
	}
	switch {
	case s.Fase == "lempar" && q.Aksi == "lempar":
		lemparJuragan(s, rand.IntN(6)+1, rand.IntN(6)+1, rand.IntN(len(kartu)))
	case s.Fase == "beli" && (q.Aksi == "beli" || q.Aksi == "lewati"):
		p := &s.Pemain[s.Giliran]
		t := petak[p.Posisi]
		if q.Aksi == "beli" {
			if t.Jenis != "kota" || s.Pemilik[p.Posisi] != -1 || p.Uang < t.Harga {
				return nil, errTidakSah
			}
			p.Uang -= t.Harga
			s.Pemilik[p.Posisi] = s.Giliran
			s.Pesan = fmt.Sprintf("Pemain %d membeli %s.", s.Giliran+1, t.Nama)
		} else {
			s.Pesan = fmt.Sprintf("Pemain %d tidak membeli %s.", s.Giliran+1, t.Nama)
		}
		akhiri(s)
	default:
		return nil, errTidakSah
	}
	return res(s), nil
}