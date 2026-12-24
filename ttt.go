package main

import (
	"math/rand/v2"
	"strings"
)

var garis = [8][3]int{{0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7}, {2, 5, 8}, {0, 4, 8}, {2, 4, 6}}

type tttReq struct {
	Papan string `json:"papan"` // 9 karakter: X, O, atau .
	Kotak int    `json:"kotak"`
	Lawan string `json:"lawan"` // "teman", "mudah", "sulit"
}

type tttRes struct {
	Papan  string `json:"papan"`
	Status string `json:"status"` // "jalan", "X", "O", "seri"
}

func statusTTT(p []byte) string {
	for _, g := range garis {
		if p[g[0]] != '.' && p[g[0]] == p[g[1]] && p[g[1]] == p[g[2]] {
			return string(p[g[0]])
		}
	}
	if !strings.ContainsRune(string(p), '.') {
		return "seri"
	}
	return "jalan"
}

// nilai menghitung skor minimax untuk pemain yang sedang giliran.
func nilai(p []byte, giliran byte) int {
	switch statusTTT(p) {
	case "seri":
		return 0
	case "jalan":
	default:
		return -1 // pemain sebelumnya menang
	}
	best := -2
	for i := range p {
		if p[i] == '.' {
			p[i] = giliran
			best = max(best, -nilai(p, 'X'+'O'-giliran))
			p[i] = '.'
		}
	}
	return best
}

func ttt(q tttReq) (any, error) {
	p := []byte(q.Papan)
	if len(p) != 9 || strings.Trim(q.Papan, "XO.") != "" || q.Kotak < 0 || q.Kotak > 8 ||
		p[q.Kotak] != '.' || statusTTT(p) != "jalan" {
		return nil, errTidakSah
	}
	giliran := byte('X')
	if strings.Count(q.Papan, "X") > strings.Count(q.Papan, "O") {
		giliran = 'O'
	}
	p[q.Kotak] = giliran

	if q.Lawan != "teman" && giliran == 'X' && statusTTT(p) == "jalan" {
		var pilihan []int
		best := -2
		for i := range p {
			if p[i] != '.' {
				continue
			}
			skor := 0
			if q.Lawan == "sulit" {
				p[i] = 'O'
				skor = -nilai(p, 'X')
				p[i] = '.'
			}
			if skor > best {
				best, pilihan = skor, nil
			}
			if skor == best {
				pilihan = append(pilihan, i)
			}
		}
		p[pilihan[rand.IntN(len(pilihan))]] = 'O'
	}
	return tttRes{string(p), statusTTT(p)}, nil
}