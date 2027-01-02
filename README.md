# Teman SKD

Web latihan SKD CPNS 2026 untuk semua peserta, apa pun formasi yang dilamar. Situs statis tanpa build step, bisa dipasang di HP
dan dipakai offline setelah sekali dibuka. Bukan situs resmi pemerintah. Pegang selalu pengumuman di [sscasn.bkn.go.id](https://sscasn.bkn.go.id).

## Isi

| Menu | Isi |
| --- | --- |
| Hari ini | Latihan 5 atau 10 menit, hitung mundur ujian, rencana belajar 6 minggu dengan dua sesi pendek per hari, timer fokus. Rencana mulai dari hari pertama orang membuka web dan memendek sendiri kalau ujiannya kurang dari 6 minggu lagi. |
| Materi | 26 bab (134 slide) yang mengikuti 21 materi di kisi-kisi KepmenPANRB 674/2026. Tiap bab diakhiri uji diri 5 soal. Ada buku PDF. |
| Kartu | 102 kartu hafalan dengan jadwal ulang SM-2. |
| Soal, mode santai | 2.604 soal (TWK 820, TIU 951, TKP 833) dengan pembahasan langsung, ditambah soal figural (59 pola: serial 21, analogi 19, matriks 19), deret, dan perbandingan yang dibuat otomatis. Tiap sesi mencampur empat tingkat, paling banyak tiga soal setingkat berurutan. Jawaban TWK dan TIU disertai cara berpikirnya. |
| Soal, mode CAT | 15 sesi tryout tetap (1.650 soal yang tidak ada di mode santai), tryout penuh acak 110 soal / 100 menit, dan mini 37 soal / 34 menit. |
| Log kesalahan | Terisi sendiri dari jawaban salah, ragu, dan tebakan. |
| Progres | Grafik skor, akurasi per topik, tanggal ujian, tema, ukuran teks, ekspor/impor. |

Tingkat soal hanya tampil di pembahasan, berupa 1 sampai 4 bintang.

Progres disimpan di `localStorage` browser (kunci `temanskd`) dan tidak dikirim ke mana pun. Yang dikirim hanya isian form kenalan dan form masukan di bawah.

## Form kenalan dan form masukan

Saat web pertama kali dibuka, muncul form berisi nama panggilan dan pertanyaan "Tahu web ini dari mana?". Form baru tertutup setelah diisi dan tidak muncul lagi
di browser itu (kunci `temanskd-kenalan`). Isiannya dikirim ke `server/identitas.mjs`, Worker yang menambahkannya sebagai satu baris ke `pengunjung.csv`
di repo privat pada `REPO_DATA` (`wrangler.jsonc`). GitHub menampilkan berkas itu sebagai tabel. Kalau pengiriman gagal, isian dicoba lagi setiap web dibuka.

Form masukan (`assets/masukan.js`) memakai jalur yang sama dan masuk ke `masukan.csv`. Isiannya satu, anonim, boleh ditutup, dan boleh dikirim berkali-kali.
Form ini hanya dibuka lewat tombol "Ada masukan?" (Hari ini dan Progres), tidak pernah muncul sendiri.
Tombol "Laporkan soal ini" di pembahasan membuka form yang sama. Dua kolom terisi otomatis:

- `Nomor soal`: id soal. `to04-tiu-27` ada di `data/tryout/sesi-4.json`, `twk-pn113` ada di `data/soal-twk.json`. Yang berawalan `gen-` dibuat otomatis; soalnya bisa dibuka lagi dengan `Gen.dariId(id)` di konsol browser.
- `Urutan pilihan`: pilihan diacak setiap tampil. `DBACE` berarti pilihan A di layar pelapor adalah opsi keempat di berkas soal. Kosong untuk soal otomatis dan laporan dari log kesalahan.

Supaya isian bisa tersimpan:

1. Buat repo privat dengan nama yang sama seperti `REPO_DATA`.
2. Buat fine-grained personal access token di GitHub: akses hanya ke repo itu, izin Contents "Read and write".
3. Di dashboard Cloudflare buka Worker `teman-skd`, Settings, Variables and Secrets, lalu tambahkan Secret `GITHUB_TOKEN` berisi token tadi.

`/api/identitas` di alamat Cloudflare menjawab `{"siap":true}` kalau token sudah terpasang. Token kedaluwarsa harus diganti di tempat yang sama.
Jangan menaruh token atau isian form di repo ini, karena repo ini publik.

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
- `assets/skd.js`: skor, ambang batas, SM-2, pemendekan rencana. `assets/gen.js`: soal otomatis. `assets/figural.js`: pola figural. `assets/tokoh.js`: tokoh. `assets/kenalan.js`: form kenalan. `assets/masukan.js`: form masukan dan laporan soal.
- `server/`: Worker Cloudflare yang menyimpan isian form kenalan dan form masukan.
- `android/`: pembungkus Android.
- `data/`: bank soal, sesi tryout, cara berpikir (`cara.json`), materi, kartu, rencana. `buku/`: buku PDF.

## Mengubah isi

1. Soal: ubah `data/soal-*.json` atau `data/tryout/`, lalu `python3 scripts/cek_soal.py` dan `python3 scripts/cek_tryout.py`.
   TWK/TIU memakai `kunci` (indeks 0-4), TKP memakai `skor` (permutasi 1-5). Opsi diacak saat tampil.
   `level` (bank) dan `tingkat` (sesi): 1 mudah, 2 sedang, 3 sulit, 4 sangat sulit. Tiap topik minimal 20 soal per level. BKN tidak menerbitkan
   indeks kesukaran, jadi tingkat ini penilaian penyusun.
   `kode`: alasan tiap pengecoh, satu huruf per opsi dan `-` untuk jawaban benar. Di bank wajib untuk TWK, silogisme, dan induktif. Arti hurufnya, cara berpikir, dan perkiraan waktu ada di `data/cara.json`.
   Panjang kelima opsi harus mirip supaya jawabannya tidak bisa ditebak. Aturan mutu ini dan yang lain ada di `scripts/cek_kriteria.py`.
   Kunci soal TIU baru dibuktikan lewat rumus di `scripts/bukti_tiu.json` (bank) dan `scripts/bukti_tryout.json` (sesi); cara menulisnya ada di awal `scripts/cek_bukti_tiu.py`.
   Pola figural: tambah di `assets/figural.js` beserta pemeriksanya di `tests/unit/figural.test.js`, lalu daftarkan pembaca gambarnya di `tests/unit/tafsir.js`. Tesnya mencoba semua aturan lain yang wajar dan menolak pola yang punya dua jawaban atau kuncinya mudah ditebak dari pilihan. Nama pola yang sudah terbit jangan diganti, karena log kesalahan menyimpannya.
   Soal sesi tryout yang diganti satu-satu: beri id baru dengan awalan yang sama, lalu pindahkan soal lamanya ke daftar `lama` di berkas sesinya supaya hasil lama tetap bisa dibuka.
2. Mengganti isi sesi tryout: pindahkan soal lamanya ke `data/tryout/arsip-N.json` dan naikkan `edisi` di `indeks.json`, supaya hasil lama pengguna tetap bisa dibuka.
3. Materi atau kartu: ubah JSON-nya, lalu `python3 scripts/build_buku.py` (butuh `playwright` dan `pypdf`).
4. Rencana: ubah `scripts/buat_rencana.py`, lalu jalankan.
5. Naikkan `VERSI` di `sw.js` setiap menerbitkan perubahan.

## Memeriksa

```
npm ci
npm run lint
npm run build
npm test
npm run e2e   # butuh Playwright
```
