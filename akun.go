// Akun pemain (nama + password) dan leaderboard total poin.
// Di Vercel datanya disimpan di Upstash Redis. Di komputer sendiri, tanpa
// database, datanya hanya di memori (hilang saat server dimatikan).
package main

import (
	"bytes"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	poinPerMenang = 10
	lamaSesi      = "2592000" // 30 hari
)

var (
	namaSah     = regexp.MustCompile(`^[\p{L}\p{N} _.-]{2,20}$`)
	errDatabase = errors.New("database bermasalah, coba lagi nanti")
	errSesi     = errors.New("sesi habis, silakan masuk lagi")
)

// db menjalankan satu perintah Redis.
func db(perintah ...string) (any, error) {
	url, token := os.Getenv("KV_REST_API_URL"), os.Getenv("KV_REST_API_TOKEN")
	if url == "" {
		url, token = os.Getenv("UPSTASH_REDIS_REST_URL"), os.Getenv("UPSTASH_REDIS_REST_TOKEN")
	}
	if url == "" {
		if os.Getenv("VERCEL") != "" {
			return nil, errors.New("database belum dipasang di Vercel")
		}
		return dbMemori(perintah), nil
	}
	isi, _ := json.Marshal(perintah)
	req, err := http.NewRequest("POST", url, bytes.NewReader(isi))
	if err != nil {
		log.Println("database:", err)
		return nil, errDatabase
	}
	req.Header.Set("Authorization", "Bearer "+token)
	res, err := (&http.Client{Timeout: 8 * time.Second}).Do(req)
	if err != nil {
		log.Println("database:", err)
		return nil, errDatabase
	}
	defer res.Body.Close()
	var hasil struct {
		Result any    `json:"result"`
		Error  string `json:"error"`
	}
	if err := json.NewDecoder(res.Body).Decode(&hasil); err != nil || hasil.Error != "" || res.StatusCode != 200 {
		log.Println("database:", res.Status, hasil.Error, err)
		return nil, errDatabase
	}
	return hasil.Result, nil
}

var (
	mu      sync.Mutex
	memTeks = map[string]string{}
	memAkun = map[string]string{}
	memPoin = map[string]int{}
	memMati = map[string]time.Time{}
)

// dbMemori meniru perintah Redis yang dipakai di file ini.
func dbMemori(p []string) any {
	mu.Lock()
	defer mu.Unlock()
	if t, ada := memMati[p[1]]; ada && time.Now().After(t) {
		delete(memTeks, p[1])
		delete(memMati, p[1])
	}
	kedaluwarsa := func(detik string) {
		n, _ := strconv.Atoi(detik)
		memMati[p[1]] = time.Now().Add(time.Duration(n) * time.Second)
	}
	switch p[0] {
	case "GET":
		if v, ada := memTeks[p[1]]; ada {
			return v
		}
	case "SET": // SET kunci nilai EX detik [NX]
		if _, ada := memTeks[p[1]]; ada && p[len(p)-1] == "NX" {
			return nil
		}
		memTeks[p[1]] = p[2]
		kedaluwarsa(p[4])
		return "OK"
	case "DEL":
		delete(memTeks, p[1])
	case "INCR":
		n, _ := strconv.Atoi(memTeks[p[1]])
		memTeks[p[1]] = strconv.Itoa(n + 1)
		return float64(n + 1)
	case "EXPIRE":
		kedaluwarsa(p[2])
	case "HSETNX":
		if _, ada := memAkun[p[2]]; ada {
			return float64(0)
		}
		memAkun[p[2]] = p[3]
		return float64(1)
	case "HGET":
		if v, ada := memAkun[p[2]]; ada {
			return v
		}
	case "ZINCRBY":
		n, _ := strconv.Atoi(p[2])
		memPoin[p[3]] += n
		return strconv.Itoa(memPoin[p[3]])
	case "ZSCORE":
		if n, ada := memPoin[p[2]]; ada {
			return strconv.Itoa(n)
		}
	case "ZRANGE": // 10 teratas
		var nama []string
		for k := range memPoin {
			nama = append(nama, k)
		}
		sort.Slice(nama, func(i, j int) bool { return memPoin[nama[i]] > memPoin[nama[j]] })
		hasil := []any{}
		for i := 0; i < len(nama) && i < 10; i++ {
			hasil = append(hasil, nama[i], strconv.Itoa(memPoin[nama[i]]))
		}
		return hasil
	}
	return nil
}

func acakHex(n int) string {
	b := make([]byte, n)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// hashSandi adalah PBKDF2-SHA256. Password asli tidak pernah disimpan.
func hashSandi(sandi, garam string) string {
	h := hmac.New(sha256.New, []byte(sandi))
	h.Write([]byte(garam))
	h.Write([]byte{0, 0, 0, 1})
	u := h.Sum(nil)
	hasil := append([]byte{}, u...)
	for i := 1; i < 100_000; i++ {
		h.Reset()
		h.Write(u)
		u = h.Sum(u[:0])
		for j := range hasil {
			hasil[j] ^= u[j]
		}
	}
	return hex.EncodeToString(hasil)
}

type mintaMasuk struct {
	Nama  string `json:"nama"`
	Sandi string `json:"sandi"`
	Baru  bool   `json:"baru"` // true = daftar akun baru
}

func masuk(m mintaMasuk) (any, error) {
	nama := strings.Join(strings.Fields(m.Nama), " ")
	if !namaSah.MatchString(nama) {
		return nil, errors.New("nama 2-20 huruf atau angka")
	}
	if len(m.Sandi) < 6 || len(m.Sandi) > 72 {
		return nil, errors.New("password 6-72 karakter")
	}
	id := strings.ToLower(nama)

	// Batasi tebak-tebakan password: 10 kali per 5 menit untuk tiap nama.
	n, err := db("INCR", "coba:"+id)
	if err != nil {
		return nil, err
	}
	if n == float64(1) {
		if _, err := db("EXPIRE", "coba:"+id, "300"); err != nil {
			return nil, err
		}
	}
	if k, _ := n.(float64); k > 10 {
		return nil, errors.New("terlalu banyak percobaan, tunggu 5 menit")
	}

	if m.Baru {
		garam := acakHex(16)
		ok, err := db("HSETNX", "akun", id, nama+"|"+garam+"|"+hashSandi(m.Sandi, garam))
		if err != nil {
			return nil, err
		}
		if ok != float64(1) {
			return nil, errors.New("nama sudah dipakai, pilih nama lain")
		}
		if _, err := db("ZINCRBY", "papan", "0", id); err != nil {
			return nil, err
		}
	} else {
		v, err := db("HGET", "akun", id)
		if err != nil {
			return nil, err
		}
		teks, _ := v.(string)
		bagian := strings.Split(teks, "|")
		if len(bagian) != 3 || !hmac.Equal([]byte(hashSandi(m.Sandi, bagian[1])), []byte(bagian[2])) {
			return nil, errors.New("nama atau password salah")
		}
		nama = bagian[0]
	}

	token := acakHex(32)
	if _, err := db("SET", "sesi:"+token, id, "EX", lamaSesi); err != nil {
		return nil, err
	}
	return map[string]string{"token": token, "nama": nama}, nil
}

type mintaSesi struct {
	Token string `json:"token"`
}

func pemilikSesi(token string) (string, error) {
	v, err := db("GET", "sesi:"+token)
	if err != nil {
		return "", err
	}
	id, _ := v.(string)
	if id == "" {
		return "", errSesi
	}
	return id, nil
}

func keluar(m mintaSesi) (any, error) {
	_, err := db("DEL", "sesi:"+m.Token)
	return map[string]bool{"ok": true}, err
}

// tambahPoin memberi poin satu kemenangan, paling cepat tiap 3 detik.
func tambahPoin(m mintaSesi) (any, error) {
	id, err := pemilikSesi(m.Token)
	if err != nil {
		return nil, err
	}
	boleh, err := db("SET", "jeda:"+id, "1", "EX", "3", "NX")
	if err != nil {
		return nil, err
	}
	tambah := 0
	if boleh != nil {
		tambah = poinPerMenang
		if _, err := db("ZINCRBY", "papan", strconv.Itoa(tambah), id); err != nil {
			return nil, err
		}
	}
	return map[string]int{"tambah": tambah}, nil
}

type baris struct {
	Nama string `json:"nama"`
	Poin int    `json:"poin"`
}

func angka(v any) int {
	f, _ := strconv.ParseFloat(fmt.Sprint(v), 64)
	return int(f)
}

func papan(m mintaSesi) (any, error) {
	id, err := pemilikSesi(m.Token)
	if err != nil {
		return nil, err
	}
	v, err := db("ZRANGE", "papan", "0", "9", "REV", "WITHSCORES")
	if err != nil {
		return nil, err
	}
	daftar, _ := v.([]any)
	atas := []baris{}
	for i := 0; i+1 < len(daftar); i += 2 {
		nama := fmt.Sprint(daftar[i])
		akun, err := db("HGET", "akun", nama)
		if err != nil {
			return nil, err
		}
		if teks, _ := akun.(string); teks != "" {
			nama, _, _ = strings.Cut(teks, "|")
		}
		atas = append(atas, baris{nama, angka(daftar[i+1])})
	}
	saya, err := db("ZSCORE", "papan", id)
	if err != nil {
		return nil, err
	}
	return map[string]any{"teratas": atas, "poinku": angka(saya)}, nil
}