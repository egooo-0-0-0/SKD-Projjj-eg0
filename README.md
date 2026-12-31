# Teman SKD

Web latihan SKD CPNS 2026 untuk semua peserta, apa pun formasi yang dilamar. Situs statis tanpa build step, bisa dipasang di HP
dan dipakai offline setelah sekali dibuka. Bukan situs resmi pemerintah. Pegang selalu pengumuman di [sscasn.bkn.go.id](https://sscasn.bkn.go.id).

## Isi

| Menu | Isi |
| --- | --- |
| Hari ini | Latihan 5 atau 10 menit, hitung mundur ujian, rencana belajar 6 minggu dengan dua sesi pendek per hari, timer fokus. Rencana mulai dari hari pertama orang membuka web dan memendek sendiri kalau ujiannya kurang dari 6 minggu lagi. |
| Materi | 26 bab (121 slide) yang mengikuti 21 materi di kisi-kisi KepmenPANRB 674/2026. Tiap bab diakhiri uji diri 5 soal. Ada buku PDF. |
| Kartu | 102 kartu hafalan dengan jadwal ulang SM-2. |
| Soal, mode santai | 2.536 soal (TWK 772, TIU 931, TKP 833) dengan pembahasan langsung, ditambah soal figural (55 pola: serial 19, analogi 17, matriks 19), deret, dan perbandingan yang dibuat otomatis. Tiap sesi mencampur tingkat Medium, Hard, dan Extra. |
| Soal, mode CAT | 5 sesi tryout tetap (550 soal terpisah), tryout penuh acak 110 soal / 100 menit, dan mini 37 soal / 34 menit. |
| Log kesalahan | Terisi sendiri dari jawaban salah, ragu, dan tebakan. |
| Progres | Grafik skor, akurasi per topik, tanggal ujian, tema, ukuran teks, ekspor/impor. |

Progres disimpan di `localStorage` browser (kunci `temanskd`) dan tidak dikirim ke mana pun.

Ambang batas (di `assets/skd.js`): umum TWK 65, TIU 80, TKP 166; cum laude dan diaspora total 311 dan TIU 85;
disabilitas dan putra/putri Papua total 286 dan TIU 60. Angkanya dari Lampiran II KepmenPANRB 674/2026;
tetap cek pengumuman resmi kalau ada perubahan.

## Tampilan

Neo soft brutalism: garis tepi tebal, bayangan keras, sudut membulat. Tiga tokoh dari bentuk soal figural menandai jenis tes:
segi lima TWK, kotak TIU, lingkaran TKP. Font Gabarito dan Plus Jakarta Sans (SIL OFL, `assets/fonts/OFL.txt`).
Warna diatur lewat variabel di awal `assets/app.css`; kontrasnya diuji otomatis. Tata letak diuji dari HP 320px sampai desktop, termasuk HP miring dan teks terbesar.

## Terbit

- GitHub Pages: terbit sendiri setiap push ke branch utama.
- Cloudflare Workers: `npx wrangler deploy`, dengan setelan di `wrangler.jsonc`. Hanya app yang diunggah, daftarnya di `.assetsignore`.
  Lewat dashboard: sambungkan repo ini, kosongkan build command, isi deploy command `npx wrangler deploy`.

## Aplikasi Android

`scripts/build_apk.sh keluaran.apk` menyusun APK dari `android/` dan isi web. Syaratnya ditulis di awal skrip.
Aplikasi membuka alamat Cloudflare supaya isinya ikut terbaru. Kalau gagal dibuka, dipakai isi yang dibawa APK.
Jadi perubahan soal atau materi cukup di-push; APK baru hanya perlu kalau isi `android/` berubah.
APK yang dibagikan ada di `unduh/teman-skd.apk`; kalau diganti, sesuaikan ukurannya di `htmlUnduhApk` (`assets/app.js`).
Berkas kunci tanda tangan tidak ada di repo. Tanpa kunci yang sama, APK baru tidak bisa memperbarui yang sudah terpasang.

## Isi repo

- `index.html`, `assets/app.css`, `assets/app.js`: app satu halaman.
- `assets/skd.js`: skor, ambang batas, SM-2, pemendekan rencana. `assets/gen.js`: soal otomatis. `assets/figural.js`: pola figural. `assets/tokoh.js`: tokoh.
- `android/`: pembungkus Android.
- `data/`: bank soal, sesi tryout, materi, kartu, rencana. `buku/`: buku PDF.

## Mengubah isi

1. Soal: ubah `data/soal-*.json` atau `data/tryout/`, lalu `python3 scripts/cek_soal.py` dan `python3 scripts/cek_tryout.py`.
   TWK/TIU memakai `kunci` (indeks 0-4), TKP memakai `skor` (permutasi 1-5). Opsi diacak saat tampil.
   `level`: 1 Medium (boleh tidak ditulis), 2 Hard, 3 Extra. Tiap topik minimal 35 soal per level. Tingkat ini penilaian penyusun, bukan aturan resmi.
   Kunci soal TIU baru dibuktikan lewat rumus di `scripts/bukti_tiu.json`; cara menulisnya ada di awal `scripts/cek_bukti_tiu.py`.
   Pola figural: tambah di `assets/figural.js` beserta pemeriksanya di `tests/unit/figural.test.js`. Nama pola yang sudah terbit jangan diganti, karena log kesalahan menyimpannya.
2. Materi atau kartu: ubah JSON-nya, lalu `python3 scripts/build_buku.py` (butuh `playwright` dan `pypdf`).
3. Rencana: ubah `scripts/buat_rencana.py`, lalu jalankan.
4. Naikkan `VERSI` di `sw.js` setiap menerbitkan perubahan.

## Memeriksa

```
npm ci
npm run lint
npm run build
npm test
npm run e2e   # butuh Playwright
```
