"""Kriteria mutu yang berlaku untuk semua soal: bank latihan dan sesi tryout. Dipanggil oleh cek_soal.py dan cek_tryout.py.

Tingkat: 1 mudah, 2 sedang, 3 sulit, 4 sangat sulit. BKN tidak menerbitkan indeks kesukaran, jadi tingkatnya perkiraan app ini.
"""
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CARA = json.loads((ROOT / "data" / "cara.json").read_text(encoding="utf-8"))
RASIO_MAKS = 2.5    # opsi terpanjang dibanding terpendek
KUNCI_MAKS = 1.35   # jawaban terbaik dibanding rata-rata kelima opsi
# Sudah tidak ada di kisi-kisi 2026
USANG = re.compile(r"\b(sinonim|antonim|analogi kata|ketidaksamaan|padanan kata|lawan kata)\b", re.I)
# Hafalan murni hanya boleh di tingkat 1
HAFALAN = re.compile(r"(tanggal berapa|tahun berapa|pasal berapa|ayat berapa|disahkan pada tanggal|siapakah nama|pada tahun…|pada tanggal…|dalam Pasal…)", re.I)

# Opsi diacak saat tampil, jadi pembahasan harus menyebut isinya, bukan urutannya
URUTAN = re.compile(r"\b(opsi|pilihan|jawaban) (pertama|kedua|ketiga|keempat|kelima|terakhir|[A-E])\b", re.I)


def sejajar(opsi, baik):
    """Panjang kelima opsi harus mirip, supaya jawaban tidak bisa ditebak dari panjangnya. Opsi pendek (kata, angka, nama, simpulan ringkas) dilewati."""
    pj = [len(o) for o in opsi]
    if max(pj) <= 45:
        return []
    salah = []
    if max(pj) / min(pj) > RASIO_MAKS:
        salah.append(f"panjang opsi timpang ({min(pj)}-{max(pj)} huruf)")
    if pj[baik] > KUNCI_MAKS * sum(pj) / 5:
        salah.append(f"jawaban terbaik terlalu panjang ({pj[baik]} huruf, rata-rata {sum(pj) // 5})")
    return salah


def kriteria(s, subtes, tingkat):
    salah, op = [], s["opsi"]
    if tingkat not in (1, 2, 3, 4):
        salah.append("tingkat harus 1-4")
    if USANG.search(s["q"]):
        salah.append("memakai materi yang sudah tidak diuji")
    if s["topik"] not in CARA["cara"]:
        salah.append("topiknya belum punya cara berpikir di data/cara.json")
    if len(s["bahas"]) < 25:
        salah.append("pembahasan terlalu pendek")
    if URUTAN.search(s["bahas"]):
        salah.append("pembahasan menyebut urutan opsi, padahal opsinya diacak")
    if isinstance(op[0], dict):
        return salah
    baik = s["skor"].index(5) if subtes == "TKP" else s["kunci"]
    if subtes != "TIU" or s["topik"] in ("induktif", "silogisme"):
        salah += sejajar(op, baik)
    if subtes == "TWK" and tingkat > 1 and HAFALAN.search(s["q"]):
        salah.append("hafalan hanya boleh di tingkat 1")
    k = s.get("kode")
    if k is not None:
        if len(k) != 5 or k[baik] != "-" or k.count("-") != 1 or any(x not in CARA["pengecoh"] for x in k.replace("-", "")):
            salah.append(f"kode pengecoh '{k}' tidak cocok dengan opsinya")
    if s["topik"] == "perbandingan-kuantitatif" and tingkat == 3 and "Kecukupan data" not in s["q"]:
        data = len(s["tabel"]["baris"]) if "tabel" in s else len(re.findall(r"^[PQR] = ", s["q"], re.M))
        if data < 3:
            salah.append("perbandingan tingkat 3 harus memuat tiga data atau kecukupan data")
    return salah


def beruntun(daftar):
    """Deretan terpanjang nilai yang sama secara berturut-turut."""
    maks = n = 1
    for a, b in zip(daftar, daftar[1:]):
        n = n + 1 if a == b else 1
        maks = max(maks, n)
    return maks


def _kata(t):
    return set(re.findall(r"\w{4,}", t.lower()))


def kembar(baru, lama, batas=0.62):
    """Pasangan (id baru, id lama) yang teks soalnya hampir sama. Soal hitungan dengan angka berbeda tidak dihitung."""
    rak, indeks, hasil = [], defaultdict(list), []

    def isi(s):
        t = s["q"] + (" " + " ".join(map(str, sum(s["tabel"]["baris"], []))) if "tabel" in s else "")
        if s["subtes_"] != "TIU":  # pertanyaannya sering sama ("Kalimat yang santun adalah…"), jadi jawabannya ikut dibandingkan
            t += " " + s["opsi"][s["skor"].index(5) if "skor" in s else s["kunci"]]
        return s["id"], _kata(t), re.sub(r"\D", "", t), t

    def tambah(x):
        for w in x[1]:
            indeks[w].append(len(rak))
        rak.append(x)

    for s in lama:
        tambah(isi(s))
    for s in baru:
        x, hit = isi(s), defaultdict(int)
        if "fig" not in s:
            for w in x[1]:
                for i in indeks[w]:
                    hit[i] += 1
            for i, n in hit.items():
                y = rak[i]
                if x[2] == y[2] and len(x[1]) > 5 and n / (len(x[1]) + len(y[1]) - n) > batas and (len(x[2]) > 2 or s["subtes_"] != "TIU" or x[3] == y[3]):
                    hasil.append((x[0], y[0]))
            tambah(x)
    return hasil


def persis(daftar):
    """Pasangan soal yang isinya sama persis, termasuk deret yang hanya berisi angka atau huruf."""
    rak, hasil = {}, []
    for s in daftar:
        if "fig" in s:
            continue
        isi = s["q"] + json.dumps(s.get("tabel", ""), ensure_ascii=False)
        if s["subtes_"] != "TIU":  # pertanyaan pendek boleh sama asalkan jawabannya berbeda
            isi += s["opsi"][s["skor"].index(5) if "skor" in s else s["kunci"]]
        isi = re.sub(r"\W+", " ", isi.lower())
        if isi in rak:
            hasil.append((s["id"], rak[isi]))
        rak[isi] = s["id"]
    return hasil
