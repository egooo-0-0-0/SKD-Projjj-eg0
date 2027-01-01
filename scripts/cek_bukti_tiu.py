"""Membuktikan kunci soal TIU dari baris bukti di bukti_tiu.json. Dipanggil oleh cek_soal.py.

Tiap bukti diawali satu huruf:
  H golongan | premis ; … | rumus tiap opsi   silogisme himpunan, semua susunan golongan diperiksa
  P premis ; … | rumus tiap opsi              silogisme pernyataan, lewat tabel kebenaran
  E asal | rumus tiap opsi                    pernyataan yang setara dengan rumus asal
  Q golongan | asal | rumus tiap opsi         kesetaraan pernyataan "semua", "ada", dan ingkarannya
  D ekspresi                                  deret dihitung ulang, lalu dicocokkan dengan soal dan kunci
  A ekspresi                                  angka hasil hitungan harus sama dengan kunci saja
  V ekspresi                                  tiap opsi berupa hitungan, hanya kunci yang nilainya sama
  T ekspresi                                  taksiran: kunci paling dekat, opsi lain sedikitnya tiga kali lebih jauh
  S ekspresi                                  penyelesaian harus tunggal dan sama dengan kunci
  W pasti|mungkin|mustahil | daftar | rumus   kunci dan pengecoh diuji pada semua susunan yang sah
  K ekspresi                                  daftar (P, Q) atau (P, Q, R), hubungannya dibandingkan
  C daftar | pernyataan 1 | pernyataan 2 | yang ditanya   kecukupan data: tunggalkah jawabannya?
Rumus "-" berarti opsi itu tidak bisa dinyatakan sebagai rumus.
"""
import re
from fractions import Fraction as F
from itertools import combinations, permutations, product
from math import comb, factorial, gcd, isqrt, lcm, perm, prod, sqrt

ALAT = dict(F=F, combinations=combinations, permutations=permutations, product=product, comb=comb, perm=perm,
            factorial=factorial, gcd=gcd, isqrt=isqrt, lcm=lcm, prod=prod, sqrt=sqrt)


def rumus(n, f):
    return [f(i) for i in range(1, n + 1)]


def lanjut(awal, n, f):
    a = list(awal)
    while len(a) < n:
        a.append(f(a, len(a) + 1))
    return a


def selang(*deret):
    return [x for baris in zip(*deret) for x in baris]


def huruf(a):
    return [chr(64 + x) for x in a]


ALAT.update(rumus=rumus, lanjut=lanjut, selang=selang, huruf=huruf)


def hitung(teks, **tambahan):
    return eval(teks, {**ALAT, **tambahan})  # isi berkas bukti milik repo ini sendiri


PANGKAT = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹", "0123456789")


def angka(t):
    """Angka pertama di sebuah opsi: Rp12.500 → 12500, 2 1/4 → 9/4, 7,5% → 7.5."""
    t = t.replace("Rp", "").replace("−", "-").strip()
    m = re.match(r"^(-?)(?:(\d+) )?(\d+)/(\d+)", t)
    if m:
        v = F(int(m[3]), int(m[4])) + int(m[2] or 0)
        return -v if m[1] else v
    m = re.match(r"^-?\d[\d.]*(?:,\d+)?", t)
    if not m:
        return None
    v = F(m[0].replace(".", "").replace(",", "."))
    if t[m.end():].lstrip().startswith("juta"):
        v *= 10 ** 6
    return v


def pecah(t):
    return [x.strip() for x in t.split(" ; ")]


# ---- Silogisme himpunan ----
def baca_kalimat(t):
    """'semua a b', 'tak a b', 'ada a b', 'bukan a b' (ada a yang bukan b), atau 'x:a'. ~a berarti bukan a."""
    m = re.match(r"^(\w+):(~?\w+)$", t)
    if m:
        return ("orang", m[1], m[2], None)
    jenis, a, b = t.split()
    return (jenis, None, a, b)


def himpunan(golongan, premis, opsi, kunci):
    salah = []
    tipe = [dict(zip(golongan, b)) for b in product((0, 1), repeat=len(golongan))]
    punya = lambda o, s: not o[s[1:]] if s[0] == "~" else bool(o[s])
    premis = [baca_kalimat(p) for p in premis]

    def daerah(j, a, b):  # golongan yang dilarang (semua, tak) atau harus ada isinya (ada, bukan)
        return (lambda o: punya(o, a) and punya(o, b)) if j in ("tak", "ada") else (lambda o: punya(o, a) and not punya(o, b))

    sah = [o for o in tipe if not any(j in ("semua", "tak") and daerah(j, a, b)(o) for j, _, a, b in premis)]
    harus = [daerah(j, a, b) for j, _, a, b in premis if j in ("ada", "bukan")]
    orang = {}
    for j, x, a, _ in premis:
        if j == "orang":
            orang.setdefault(x, []).append(a)
    calon = {x: [o for o in sah if all(punya(o, a) for a in s)] for x, s in orang.items()}

    def mungkin(isi, berisi):  # adakah dunia yang memenuhi semua premis hanya dengan jenis di "isi"?
        perlu = harus + ([lambda o, g=g: o[g] for g in golongan] if berisi else [])
        return all(any(f(o) for o in isi) for f in perlu) and all(any(o in isi for o in c) for c in calon.values())

    def bisa_salah(k, berisi):
        j, x, a, b = baca_kalimat(k)
        if j == "orang":
            return any(not punya(o, a) for o in calon[x]) and mungkin(sah, berisi)
        f = daerah(j, a, b)
        if j in ("semua", "tak"):
            return any(f(o) for o in sah) and mungkin(sah, berisi)
        return mungkin([o for o in sah if not f(o)], berisi)

    if not mungkin(sah, False):
        salah.append("premis bertentangan")
    for i, k in enumerate(opsi):
        if k == "-":
            if i == kunci:
                salah.append("kunci tanpa rumus")
            continue
        if i == kunci and bisa_salah(k, False):
            salah.append(f"kunci '{k}' tidak selalu benar")
        if i != kunci and not bisa_salah(k, True):
            salah.append(f"pengecoh '{k}' ikut benar")
    return salah


# ---- Silogisme pernyataan: "p <= q" berarti jika p maka q, "p == q" berarti jika dan hanya jika ----
def baris_kebenaran(semua_rumus):
    nama = sorted({n for r in semua_rumus for n in re.findall(r"[a-z]\w*", r)} - {"not", "and", "or"})
    return [dict(zip(nama, b)) for b in product((False, True), repeat=len(nama))]


def pernyataan(premis, opsi, kunci):
    baris = [b for b in baris_kebenaran(premis + [o for o in opsi if o != "-"]) if all(eval(p, {}, b) for p in premis)]
    salah = [] if baris else ["premis bertentangan"]
    for i, k in enumerate(opsi):
        if k == "-":
            continue
        pasti = all(eval(k, {}, b) for b in baris)
        if pasti != (i == kunci):
            salah.append(f"opsi '{k}' {'ikut benar' if pasti else 'kunci tidak selalu benar'}")
    return salah


def setara(asal, opsi, kunci):
    baris = baris_kebenaran([asal] + [o for o in opsi if o != "-"])
    return [f"opsi '{k}' salah pasang" for i, k in enumerate(opsi) if k != "-"
            and all(bool(eval(k, {}, b)) == bool(eval(asal, {}, b)) for b in baris) != (i == kunci)]


def setara_himpunan(golongan, asal, opsi, kunci):
    tipe = [dict(zip(golongan, b)) for b in product((False, True), repeat=len(golongan))]
    dunia = [[t for t, i in zip(tipe, isi) if i] for isi in product((0, 1), repeat=len(tipe))]
    nilai = lambda r: [bool(eval(r, {"semua": lambda f, d=d: all(f(**o) for o in d), "ada": lambda f, d=d: any(f(**o) for o in d)})) for d in dunia]
    # rumus ditulis sebagai fungsi, misalnya semua(lambda a, b: a <= b)
    return [f"opsi '{k}' salah pasang" for i, k in enumerate(opsi) if k != "-" and (nilai(k) == nilai(asal)) != (i == kunci)]


# ---- Deret ----
def suku(t):
    t = t.strip().translate(PANGKAT)
    return t if re.fullmatch(r"[A-Z]+\d*", t) else angka(t)


def deret(s, a):
    if s.get("tabel"):  # kolom berisi nomor urut, baris berisi nilai sukunya
        kolom = list(zip(s["tabel"]["kepala"][1:], s["tabel"]["baris"][0][1:]))
        salah = [f"suku ke-{n} di tabel {v}, hitungan {a[int(n) - 1]}" for n, v in kolom if v != "…" and suku(v) != a[int(n) - 1]]
        kosong = a[int(next(n for n, v in kolom if v == "…")) - 1]
        return salah + [f"opsi {o}, hitungan {kosong}" for i, o in enumerate(s["opsi"]) if (suku(o) == kosong) != (i == s["kunci"])]
    baris = next(b for b in s["q"].split("\n") if ", " in b and "…" in b)
    tampil = [x.strip() for x in baris.split(", ")]
    if tampil[-1] == "…" and tampil.count("…") == 1 or tampil[-1] == tampil[-2] == "…":
        pass
    salah, kosong = [], []
    for i, t in enumerate(tampil):
        if t == "…":
            if i < len(a):
                kosong.append(a[i])
        elif suku(t) != a[i]:
            salah.append(f"suku ke-{i + 1} di soal {t}, hitungan {a[i]}")
    if "suku ke-" in s["q"].lower():
        n = int(re.search(r"suku ke-(\d+)", s["q"].lower())[1])
        kosong = [a[n - 1]]
    if len(tampil) > 2 and tampil[-1] == "…" and tampil[-2] != "…" and tampil.count("…") > 1:
        kosong = [a[tampil.index("…")]]  # suku yang hilang di tengah, deret masih berlanjut
    baca = lambda o: [suku(x) for x in re.split(r" dan ", o)]
    for i, o in enumerate(s["opsi"]):
        if (baca(o) == kosong) != (i == s["kunci"]):
            salah.append(f"opsi {o} tidak cocok, hitungan {kosong}")
    return salah


def angka_tunggal(s, nilai):
    nilai = nilai if isinstance(nilai, F) else F(str(nilai)) if isinstance(nilai, float) else F(nilai)
    salah = []
    for i, o in enumerate(s["opsi"]):
        if angka(o) is None:
            salah.append(f"opsi '{o}' bukan angka")
        elif (angka(o) == nilai) != (i == s["kunci"]):
            salah.append(f"opsi '{o}', hitungan {nilai}")
    return salah


def nilai_teks(t):
    """'37,5% × 640' → 240"""
    t = re.sub(r"\d[\d.]*(?:,\d+)?", lambda m: f"F('{m[0].replace('.', '').replace(',', '.')}')", t)
    return eval(t.replace("×", "*").replace("÷", "/").replace("%", "/100").replace("−", "-"), {"F": F})


def banding(s, dunia):
    dunia = list(dunia)
    if not dunia:
        return ["tidak ada nilai yang memenuhi"]
    if len(dunia[0]) == 3:
        tata = {" > ".join(n for _, n in sorted(zip(d, "PQR"), reverse=True)) for d in dunia if len(set(d)) == 3}
        benar = tata.pop() if len(tata) == 1 and all(len(set(d)) == 3 for d in dunia) else "?"
    elif all(p > q for p, q in dunia):
        benar = "P = 2Q" if all(p == 2 * q for p, q in dunia) else "P > Q"
    elif all(p == q for p, q in dunia):
        benar = "P = Q"
    elif all(p < q for p, q in dunia):
        benar = "P < Q"
    else:
        benar = "Hubungan P dan Q tidak dapat ditentukan"
    kunci = s["opsi"][s["kunci"]]
    salah = [] if kunci == benar else [f"hitungan '{benar}', kunci '{kunci}'"]
    return salah + [f"opsi '{o}' ikut benar" for o in s["opsi"] if o != kunci and len(dunia[0]) == 2 and berlaku(o, dunia)]


def berlaku(opsi, dunia):
    """Apakah hubungan seperti 'P > Q' atau 'P = 2Q' benar di semua keadaan."""
    m = re.fullmatch(r"(\d*)([PQ]) ([<>=]) (\d*)([PQ])", opsi)
    if not m:
        return False
    ruas = lambda d, n, h: int(n or 1) * d["PQ".index(h)]
    tanda = {"<": lambda a, b: a < b, ">": lambda a, b: a > b, "=": lambda a, b: a == b}[m[3]]
    return all(tanda(ruas(d, m[1], m[2]), ruas(d, m[4], m[5])) for d in dunia)


def kecukupan(s, b):
    nama = b[0].split(" for ", 1)
    nilai = hitung(f"[(({b[3]}), bool({b[1]}), bool({b[2]})) for {nama[1]}]")
    tunggal = lambda f: len({v for v, x, y in nilai if f(x, y)})
    satu, dua, gabung = tunggal(lambda x, y: x), tunggal(lambda x, y: y), tunggal(lambda x, y: x and y)
    if not gabung:
        return ["kedua pernyataan bertentangan"]
    if satu == dua == 1:
        awal = "Masing-masing"
    elif satu == 1:
        awal = "Pernyataan (1)"
    elif dua == 1:
        awal = "Pernyataan (2)"
    else:
        awal = "Kedua pernyataan harus" if gabung == 1 else "Kedua pernyataan bersama-sama tetap"
    kunci = s["opsi"][s["kunci"]]
    return [] if kunci.startswith(awal) else [f"hitungan '{awal}', kunci '{kunci}'"]


def periksa(s, bukti):
    jenis, isi = bukti[0], bukti[2:]
    k, b = s["kunci"], [x.strip() for x in isi.split(" | ")]
    if jenis == "H":
        return himpunan(b[0].split(), pecah(b[1]), pecah(b[2]), k)
    if jenis == "P":
        return pernyataan(pecah(b[0]), pecah(b[1]), k)
    if jenis == "E":
        return setara(b[0], pecah(b[1]), k)
    if jenis == "Q":
        return setara_himpunan(b[0].split(), b[1], pecah(b[2]), k)
    if jenis == "D":
        return deret(s, hitung(isi))
    if jenis == "A":
        return angka_tunggal(s, hitung(isi))
    if jenis == "V":
        n = F(hitung(isi))
        return [f"opsi '{o}' bernilai {nilai_teks(o)}, dicari {n}" for i, o in enumerate(s["opsi"]) if (nilai_teks(o) == n) != (i == k)]
    if jenis == "T":
        n = float(hitung(isi))
        jarak = [abs(float(angka(o)) - n) for o in s["opsi"]]
        return [f"opsi '{o}' terlalu dekat dengan {n:.1f}" for i, o in enumerate(s["opsi"]) if i != k and jarak[i] < 3 * jarak[k]]
    if jenis == "S":
        hasil = hitung(isi)
        hasil = {hasil} if isinstance(hasil, str) else set(hasil)
        return [] if hasil == {s["opsi"][k]} else [f"penyelesaian {sorted(map(str, hasil))[:4]}, kunci '{s['opsi'][k]}'"]
    if jenis == "W":
        cara, daftar, opsi = b[0], b[1], pecah(b[2])
        nilai = hitung("[(" + ", ".join(f"bool({o})" if o != "-" else "None" for o in opsi) + ",) for " + daftar.split(" for ", 1)[1] + "]")
        if not nilai:
            return ["tidak ada susunan yang sah"]
        lolos = {"pasti": all, "mungkin": any, "mustahil": lambda v: not any(v)}[cara]
        return [f"opsi '{s['opsi'][i]}' salah menurut {cara}" for i, v in enumerate(zip(*nilai)) if v[0] is not None and lolos(v) != (i == k)]
    if jenis == "K":
        return banding(s, hitung(isi))
    if jenis == "C":
        return kecukupan(s, b)
    return [f"jenis bukti '{jenis}' tidak dikenal"]


def tukar(bukti, urutan):
    """Menyusun ulang rumus tiap opsi mengikuti urutan opsi yang ditampilkan."""
    if bukti[0] not in "HPEQW":
        return bukti
    kepala, opsi = bukti.rsplit(" | ", 1)
    opsi = pecah(opsi)
    assert len(opsi) == 5, bukti
    return kepala + " | " + " ; ".join(opsi[i] for i in urutan)
