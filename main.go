// game-zahraan-1: kumpulan game sederhana.
// Untuk permainan, server tidak menyimpan apa pun. Browser mengirim keadaan permainan,
// server (Go) menjalankan aturannya lalu mengirim keadaan baru.
package main

import (
	"embed"
	"encoding/json"
	"errors"
	"io/fs"
	"log"
	"net/http"
	"os"
)

//go:embed web
var webFS embed.FS

var errTidakSah = errors.New("langkah tidak sah")

func api[T any](f func(T) (any, error)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req T
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&req); err != nil {
			http.Error(w, "permintaan tidak valid", http.StatusBadRequest)
			return
		}
		res, err := f(req)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		json.NewEncoder(w).Encode(res)
	}
}

func routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/suit", api(suit))
	mux.HandleFunc("POST /api/ttt", api(ttt))
	mux.HandleFunc("POST /api/catur", api(catur))
	mux.HandleFunc("POST /api/ular", api(ular))
	mux.HandleFunc("POST /api/juragan", api(juragan))
	mux.HandleFunc("POST /api/masuk", api(masuk))
	mux.HandleFunc("POST /api/keluar", api(keluar))
	mux.HandleFunc("POST /api/poin", api(tambahPoin))
	mux.HandleFunc("POST /api/papan", api(papan))
	sub, err := fs.Sub(webFS, "web")
	if err != nil {
		log.Fatal(err)
	}
	mux.Handle("GET /", http.FileServerFS(sub))
	return mux
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "3000"
	}
	log.Println("berjalan di http://localhost:" + port)
	log.Fatal(http.ListenAndServe(":"+port, routes()))
}