#!/usr/bin/env python3
"""Cek sesi tryout di data/tryout/: jumlah soal, kisi-kisi 2026, campuran tingkat, kunci, dan kemiripan dengan bank latihan.

Jalankan dari folder repo:  python3 scripts/cek_tryout.py
Keluar dengan kode 1 kalau ada yang salah.
"""
import json
import sys
from collections import Counter
from pathlib import Path

from cek_bukti_tiu import periksa
from cek_kriteria import URUTAN, beruntun, kembar, kriteria, persis

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "data" / "tryout"
# Materi KepmenPANRB 674/2026 dan jumlah soal per topik di app ini
KISI = {
    "TWK": {"nasionalisme": 6, "integritas": 5, "bela-negara": 6, "pilar-negara": 8, "bahasa": 5},
    "TIU": {"silogisme": 4, "induktif": 5, "analitis": 4, "berhitung": 3, "deret": 3,
            "perbandingan-kuantitatif": 3, "soal-cerita": 4,
            "figural-serial": 3, "figural-analogi": 2, "figural-matriks": 4},
    "TKP": {"pelayanan-publik": 8, "jejaring-kerja": 8, "sosial-budaya": 7,
            "adaptasi-tik": 7, "profesionalisme": 8, "anti-radikalisme": 7},
}
GAMBAR = {"serial": 4, "analogi": 3, "matriks": 8}
salah, sama, semua = [], {}, []
terpanjang, total = Counter(), Counter()


def baca(f):
    return json.loads(f.read_text(encoding="utf-8"))


indeks = baca(D / "indeks.json")
bukti = baca(ROOT / "scripts" / "bukti_tryout.json")
for info in indeks["sesi"]:
    d = baca(D / info["berkas"])
    nama, soal, urut = d["id"], d["soal"], int(d["id"].split("-")[1])
    if d["edisi"] != indeks["edisi"]:
        salah.append(f"{nama}: edisi berbeda dengan indeks")
    if [s["no"] for s in soal] != list(range(1, 111)):
        salah.append(f"{nama}: nomor harus 1-110 berurutan")
    for sub, topik in KISI.items():
        bag = [s for s in soal if s["subtes"] == sub]
        if Counter(s["topik"] for s in bag) != Counter(topik):
            salah.append(f"{nama}: jumlah soal per topik {sub} tidak sesuai kisi-kisi")
        jumlah = [sum(s["tingkat"] == t for s in bag) for t in (1, 2, 3, 4)]
        if jumlah != info["tingkat"][sub]:
            salah.append(f"{nama}: jumlah tingkat {sub} tidak cocok dengan indeks")
        if max(jumlah) - min(jumlah) > 2:
            salah.append(f"{nama}: tingkat {sub} tidak rata {jumlah}")
        if beruntun([s["tingkat"] for s in bag]) > 3:
            salah.append(f"{nama}: tingkat {sub} yang sama lebih dari tiga kali beruntun")
    ada = {s["id"] for s in soal}
    for s in d.get("lama", []):
        # Soal yang sudah diganti: hanya untuk membuka hasil lama, jadi id-nya tidak boleh dipakai lagi
        if s["id"] in ada or not s["id"].startswith(f"to{urut:02d}-"):
            salah.append(f"{s['id']}: id soal lama bentrok atau salah awalan")
        ada.add(s["id"])
    for s in soal:
        sid, op = s["id"], s["opsi"]
        gambar = isinstance(op[0], dict)
        if not sid.startswith(f"to{urut:02d}-"):
            salah.append(f"{sid}: awalan id harus to{urut:02d}-")
        if len(op) != 5 or len({json.dumps(o) for o in op}) != 5:
            salah.append(f"{sid}: opsi harus 5 dan semuanya berbeda")
        if s["subtes"] == "TKP":
            if sorted(s["skor"]) != [1, 2, 3, 4, 5]:
                salah.append(f"{sid}: skor TKP harus 1-5")
            baik = s["skor"].index(5)
        else:
            baik = s["kunci"]
            if baik not in range(5):
                salah.append(f"{sid}: kunci di luar rentang")
        salah += [f"{sid}: {p}" for p in kriteria(s, s["subtes"], s["tingkat"])]
        if "fig" in s and len(s["fig"]["gambar"]) != GAMBAR[s["fig"]["pola"]]:
            salah.append(f"{sid}: jumlah gambar salah")
        if "tabel" in s and any(len(b) != len(s["tabel"]["kepala"]) for b in s["tabel"]["baris"]):
            salah.append(f"{sid}: tabel tidak rapi")
        if sid in bukti:
            salah += [f"{sid}: {p}" for p in periksa(s, bukti.pop(sid))]
        elif s["subtes"] == "TIU" and s["topik"] not in ("induktif",) and "fig" not in s and "kode" not in s:
            salah.append(f"{sid}: belum punya bukti hitungan di scripts/bukti_tryout.json")
        tanda = json.dumps([s["q"], s.get("fig"), sorted(map(str, op))], ensure_ascii=False)
        if tanda in sama:
            salah.append(f"{sid}: sama dengan {sama[tanda]}")
        sama[tanda] = sid
        semua.append({**s, "subtes_": s["subtes"]})
        if not gambar:
            pj = [len(o) for o in op]
            total[s["subtes"]] += 1
            terpanjang[s["subtes"]] += pj[baik] == max(pj) and pj.count(max(pj)) == 1

salah += [f"{sid}: ada bukti, tetapi soalnya tidak ada" for sid in bukti]
lama = [{**s, "subtes_": f.upper()} for f in ("twk", "tiu", "tkp") for s in baca(ROOT / "data" / f"soal-{f}.json")["soal"]]
arsip = baca(D / "arsip-1.json")["soal"]
salah += [f"{s['id']}: pembahasan menyebut urutan opsi, padahal opsinya diacak" for s in arsip if URUTAN.search(s["bahas"])]
lama += [{**s, "subtes_": s["subtes"]} for s in arsip]
salah += [f"{a}: hampir sama dengan {b}" for a, b in kembar(semua, lama)]
salah += [f"{a}: sama persis dengan {b}" for a, b in persis(lama + semua)]
for sub in total:
    p = 100 * terpanjang[sub] // total[sub]
    print(f"{sub}: jawaban terbaik = opsi terpanjang pada {p}% soal")
    if p > 40:
        salah.append(f"{sub}: jawaban terbaik terlalu sering menjadi opsi terpanjang ({p}%)")
if salah:
    print("\n".join(salah))
    sys.exit(1)
print(f"OK: {len(indeks['sesi'])} sesi, {len(sama)} soal, semuanya sesuai kisi-kisi 2026.")
