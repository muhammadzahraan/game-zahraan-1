// Kunci kata sandi untuk seluruh situs.
// Kata sandi dibaca dari environment variable GAME_PASSWORD.
package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"io"
	"net/http"
	"os"
	"strings"
	"time"
)

const namaCookie = "kunci_game"

const halamanKunci = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>game-zahraan-1</title>
<style>
body { font-family: Quicksand, system-ui, sans-serif; min-height: 100vh; margin: 0; display: flex; align-items: center; justify-content: center; text-align: center; color: #fff; background: linear-gradient(160deg, #1e1b4b, #581c87 50%, #831843); }
form { width: min(90%, 340px); padding: 1.5rem; border-radius: 1.5rem; background: #ffffff1a; border: 2px solid #ffffff44; }
input, button { box-sizing: border-box; width: 100%; font: inherit; padding: .7rem; margin-top: .6rem; border: 0; border-radius: .7rem; }
button { font-weight: 700; cursor: pointer; }
</style></head><body>
<form method="post" action="/masuk">
<h2>🔒 game-zahraan-1</h2>
<p>PESAN</p>
<input type="password" name="sandi" placeholder="Kata sandi" aria-label="Kata sandi" required autofocus>
<button>Masuk</button>
</form></body></html>`

// token dibuat dari kata sandi, jadi ganti sandi = semua orang harus masuk lagi.
func token(sandi string) string {
	m := hmac.New(sha256.New, []byte(sandi))
	m.Write([]byte("game-zahraan-1"))
	return hex.EncodeToString(m.Sum(nil))
}

func tampilKunci(w http.ResponseWriter, kode int, pesan string) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(kode)
	io.WriteString(w, strings.Replace(halamanKunci, "PESAN", pesan, 1))
}

// kunci meneruskan permintaan hanya kalau pengunjung sudah memasukkan sandi.
func kunci(lanjut http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		sandi := os.Getenv("GAME_PASSWORD")
		if sandi == "" {
			tampilKunci(w, http.StatusServiceUnavailable, "GAME_PASSWORD belum diatur di server.")
			return
		}
		benar := token(sandi)

		if r.Method == http.MethodPost && r.URL.Path == "/masuk" {
			r.Body = http.MaxBytesReader(w, r.Body, 4<<10)
			if !hmac.Equal([]byte(token(r.PostFormValue("sandi"))), []byte(benar)) {
				time.Sleep(time.Second) // memperlambat tebak-tebakan
				tampilKunci(w, http.StatusUnauthorized, "❌ Kata sandi salah.")
				return
			}
			http.SetCookie(w, &http.Cookie{
				Name: namaCookie, Value: benar, Path: "/", MaxAge: 30 * 24 * 3600,
				HttpOnly: true, SameSite: http.SameSiteLaxMode,
				Secure: r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https",
			})
			http.Redirect(w, r, "/", http.StatusSeeOther)
			return
		}

		c, err := r.Cookie(namaCookie)
		if err != nil || !hmac.Equal([]byte(c.Value), []byte(benar)) {
			tampilKunci(w, http.StatusUnauthorized, "Masukkan kata sandi untuk bermain.")
			return
		}
		lanjut.ServeHTTP(w, r)
	})
}