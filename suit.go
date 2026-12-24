package main

import "math/rand/v2"

var pilihanSuit = []string{"batu", "gunting", "kertas"}

var mengalahkan = map[string]string{"batu": "gunting", "gunting": "kertas", "kertas": "batu"}

type suitReq struct {
	Pilih string `json:"pilih"`
}

func hasilSuit(pemain, komputer string) string {
	switch {
	case pemain == komputer:
		return "seri"
	case mengalahkan[pemain] == komputer:
		return "menang"
	}
	return "kalah"
}

func suit(q suitReq) (any, error) {
	if _, ok := mengalahkan[q.Pilih]; !ok {
		return nil, errTidakSah
	}
	k := pilihanSuit[rand.IntN(3)]
	return map[string]string{"komputer": k, "hasil": hasilSuit(q.Pilih, k)}, nil
}