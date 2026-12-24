package main

import (
	"fmt"
	"math/rand/v2"
)

// Kaki tangga -> puncak, dan kepala ular -> ekor.
var loncat = map[int]int{
	4: 14, 9: 31, 21: 42, 28: 84, 40: 59, 51: 67, 71: 91,
	17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 98: 79,
}

type ularState struct {
	Posisi  []int  `json:"posisi"`
	Giliran int    `json:"giliran"`
	Dadu    int    `json:"dadu"`
	Pesan   string `json:"pesan"`
	Menang  int    `json:"menang"` // -1 = belum ada
}

type ularReq struct {
	Baru  int        `json:"baru"` // jumlah pemain untuk game baru
	State *ularState `json:"state"`
}

func gerakUlar(s ularState, dadu int) ularState {
	i := s.Giliran
	ke := s.Posisi[i] + dadu
	if ke > 100 {
		ke = 200 - ke // memantul
	}
	s.Dadu = dadu
	s.Pesan = fmt.Sprintf("Pemain %d melempar %d, ke kotak %d.", i+1, dadu, ke)
	if t, ok := loncat[ke]; ok {
		if t > ke {
			s.Pesan += fmt.Sprintf(" Naik tangga ke %d!", t)
		} else {
			s.Pesan += fmt.Sprintf(" Digigit ular, turun ke %d.", t)
		}
		ke = t
	}
	s.Posisi = append([]int{}, s.Posisi...)
	s.Posisi[i] = ke
	switch {
	case ke == 100:
		s.Menang = i
	case dadu == 6:
		s.Pesan += " Dapat 6, lempar lagi."
	default:
		s.Giliran = (i + 1) % len(s.Posisi)
	}
	return s
}

func ular(q ularReq) (any, error) {
	res := func(s ularState) any { return map[string]any{"state": s, "loncat": loncat} }
	if q.State == nil {
		if q.Baru < 2 || q.Baru > 4 {
			return nil, errTidakSah
		}
		p := make([]int, q.Baru)
		for i := range p {
			p[i] = 1
		}
		return res(ularState{Posisi: p, Menang: -1, Pesan: "Mulai! Pemain 1 lempar dadu."}), nil
	}
	s := *q.State
	if len(s.Posisi) < 2 || len(s.Posisi) > 4 || s.Giliran < 0 || s.Giliran >= len(s.Posisi) || s.Menang != -1 {
		return nil, errTidakSah
	}
	for _, p := range s.Posisi {
		if p < 1 || p > 99 {
			return nil, errTidakSah
		}
	}
	return res(gerakUlar(s, rand.IntN(6)+1)), nil
}