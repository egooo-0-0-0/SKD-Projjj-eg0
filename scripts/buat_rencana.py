#!/usr/bin/env python3
"""Membuat data/rencana.json: rencana 42 hari tanpa tanggal. App menghitung tanggalnya dari hari pengguna mulai belajar,
dan memendekkannya kalau ujian kurang dari 6 minggu lagi (lihat jadwal() di assets/skd.js). Setelah hari ke-42, app memberi tugas pemeliharaan sampai tanggal SKD peserta (H-1 istirahat).

Kode tugas (dipakai assets/app.js):
  sl:<bab>          baca slide satu bab materi
  lt:<topik>:<n>    latihan n soal (topik bisa campur, campur-twk, campur-tiu, campur-tkp, terlemah)
  kt:<n>            ulang n kartu hafalan
  to:penuh|mini     tryout model SKD, soal acak
  to:sesi-<n>       sesi tryout tetap dari data/tryout; tercentang sendiri kalau sudah dikerjakan lebih awal.
                    App menomori ulang sesinya kalau ada hari yang dilepas, jadi urutannya selalu 1, 2, 3, …
  rv                ulangi soal yang salah
  ek:<teks>         tugas tambahan (opsional)
Sesi 1 = pagi/subuh, sesi 2 = malam.
"""
import json
from pathlib import Path

H = [
    # Semua bab harus ada di 17 hari pertama, karena hari itu tidak pernah dilepas saat rencana dipendekkan (lihat LEPAS di assets/skd.js)
    # Minggu 1: fondasi
    (["sl:peta-skd"], ["to:mini"]),
    (["sl:pancasila", "lt:pilar-negara:10"], ["sl:silogisme", "lt:silogisme:10"]),
    (["kt:20", "sl:uud", "lt:pilar-negara:10"], ["sl:berhitung", "lt:berhitung:10"]),
    (["sl:tkp-dasar", "sl:pelayanan-publik", "lt:pelayanan-publik:10"], ["sl:deret", "lt:deret:10"]),
    (["sl:nkri", "lt:pilar-negara:10"], ["sl:soal-cerita", "lt:soal-cerita:10"]),
    (["kt:30", "sl:bhinneka"], ["rv", "sl:jejaring-kerja", "lt:jejaring-kerja:10"]),
    (["sl:nasionalisme", "lt:nasionalisme:10"], ["sl:perbandingan", "lt:perbandingan-kuantitatif:10"]),
    # Minggu 2: perluas
    (["sl:integritas", "lt:integritas:10"], ["sl:analitis", "lt:analitis:10"]),
    (["sl:bela-negara", "lt:bela-negara:10"], ["sl:sosial-budaya", "lt:sosial-budaya:10"]),
    (["kt:20", "sl:bahasa", "lt:bahasa:10"], ["sl:induktif", "lt:induktif:10"]),
    (["sl:adaptasi-tik", "lt:adaptasi-tik:10"], ["sl:figural-serial", "lt:figural-serial:10"]),
    (["kt:20", "sl:profesionalisme", "lt:profesionalisme:10"], ["lt:induktif:10", "lt:silogisme:10"]),
    (["to:sesi-1"], ["rv"]),
    (["kt:20", "sl:anti-radikalisme", "lt:anti-radikalisme:10"], ["lt:fokus:10"]),
    # Minggu 3: figural dan campuran
    (["sl:figural-matriks", "lt:figural-matriks:10"], ["lt:fokus:15"]),
    (["kt:20", "lt:bahasa:10"], ["lt:figural-matriks:10"]),
    (["sl:figural-analogi", "lt:figural-analogi:10"], ["lt:campur-twk:15"]),
    (["kt:20", "lt:terlemah:15"], ["lt:analitis:10"]),
    (["to:sesi-2"], ["rv"]),
    (["kt:30"], ["lt:analitis:10", "lt:soal-cerita:10"]),
    (["lt:terlemah:15"], ["lt:fokus:20"]),
    # Minggu 4: perkuat yang lemah
    (["kt:20", "lt:campur-tiu:15"], ["lt:campur-tkp:15"]),
    (["to:mini"], ["rv"]),
    (["lt:terlemah:20"], ["kt:20", "lt:bahasa:10"]),
    (["lt:fokus:20"], ["lt:figural-serial:10"]),
    (["to:sesi-3"], ["rv"]),
    (["kt:30"], ["ek:Coba simulasi resmi di cat.bkn.go.id/simulasi supaya terbiasa dengan tampilan ujian"]),
    (["lt:terlemah:20"], ["lt:fokus:20"]),
    # Minggu 5: tryout rapat
    (["to:sesi-4"], ["rv"]),
    (["kt:20", "lt:terlemah:20"], ["rv"]),
    (["to:sesi-5"], ["rv"]),
    (["kt:20", "lt:campur:20"], ["lt:campur-tiu:10"]),
    (["to:sesi-6"], ["rv"]),
    (["kt:30"], ["ek:Istirahat aktif: jalan santai atau olahraga ringan"]),
    (["lt:terlemah:20"], ["lt:fokus:15"]),
    # Minggu 6: tajamkan dan pulihkan
    (["to:sesi-7", "ek:Kerjakan tryout di jam yang sama dengan jadwal ujianmu"], ["rv"]),
    (["kt:20", "lt:terlemah:15"], ["rv"]),
    (["kt:20", "lt:fokus:15"], ["lt:bahasa:10"]),
    (["to:sesi-8"], ["rv"]),
    (["kt:30", "sl:peta-skd"], ["rv"]),
    (["lt:campur:20"], ["kt:20"]),
    (["kt:20", "lt:terlemah:10"], ["ek:Tidur cukup dan jaga kondisi menjelang ujian"]),
]
assert len(H) == 42, len(H)

hari = []
for i, (s1, s2) in enumerate(H):
    hari.append({"minggu": i // 7 + 1, "s1": s1, "s2": s2})

minggu = [
    {"n": 1, "judul": "Fondasi", "fokus": "Kenali format SKD, konsep besar tiap tes, dan ukur titik awalmu."},
    {"n": 2, "judul": "Perluas", "fokus": "Tuntaskan semua topik sekali jalan, lalu tryout penuh pertama."},
    {"n": 3, "judul": "Figural dan fokus 2026", "fokus": "Kuasai soal gambar, terutama penalaran matriks, lalu mulai latihan fokus kisi-kisi 2026."},
    {"n": 4, "judul": "Perkuat yang lemah", "fokus": "Perkuat topik dengan akurasi terendah dan topik yang paling berubah di kisi-kisi 2026."},
    {"n": 5, "judul": "Tryout rapat", "fokus": "Tryout dua hari sekali untuk melatih tempo 100 menit."},
    {"n": 6, "judul": "Tajamkan dan pulihkan", "fokus": "Kurangi beban, jaga kondisi, datang ke ujian dengan segar."},
]
out = {"minggu": minggu, "hari": hari}
path = Path(__file__).resolve().parent.parent / "data" / "rencana.json"
path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"OK: {path.name}, {len(hari)} hari")
