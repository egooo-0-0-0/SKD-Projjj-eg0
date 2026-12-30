"""Pembuktian kunci soal TIU tambahan (Desember 2026). Dipanggil oleh cek_soal.py.

Silogisme: semua kemungkinan diperiksa. Kunci harus benar di semua keadaan yang memenuhi premis,
dan setiap pengecoh yang bisa ditulis sebagai rumus harus salah di sedikitnya satu keadaan.
Analitis, berhitung, deret, perbandingan, dan soal cerita: jawabannya dihitung ulang dari angka di soal.
"""
from fractions import Fraction as F
from itertools import combinations, permutations, product
from math import isqrt, lcm


def cek(tiu, err):
    def soal(sid):
        return tiu["tiu-" + sid]

    def benar(sid):
        s = soal(sid)
        return s["opsi"][s["kunci"]]

    def harus(sid, nilai):
        if benar(sid) != nilai:
            err(f"tiu-{sid}: kunci '{benar(sid)}' tidak cocok dengan hitungan '{nilai}'")

    def pilih(sid, awal):
        cocok = [o for o in soal(sid)["opsi"] if o.startswith(awal)]
        if len(cocok) != 1:
            err(f"tiu-{sid}: opsi berawalan '{awal}' ada {len(cocok)}")
        return cocok[0] if cocok else ""

    # ---- Silogisme himpunan: tiap "jenis orang" adalah kombinasi sifat yang ada atau tidak ada ----
    def himpunan(sid, sifat, premis, kunci, pengecoh):
        jenis = [dict(zip(sifat, b)) for b in product((0, 1), repeat=len(sifat))]
        gugur, ada = {p: False for p in pengecoh}, False
        for isi in product((0, 1), repeat=len(jenis)):
            dunia = [j for j, i in zip(jenis, isi) if i]
            if not all(p(dunia) for p in premis):
                continue
            ada = True
            if not kunci[1](dunia):
                return err(f"tiu-{sid}: kunci tidak selalu benar")
            if all(any(o[s] for o in dunia) for s in sifat):  # pengecoh diuji saat tiap golongan ada anggotanya
                for p, f in pengecoh.items():
                    gugur[p] = gugur[p] or not f(dunia)
        if not ada or benar(sid) != pilih(sid, kunci[0]):
            err(f"tiu-{sid}: kunci salah atau premis bertentangan")
        for p, g in gugur.items():
            if pilih(sid, p) and not g:
                err(f"tiu-{sid}: pengecoh '{p}' ternyata ikut benar")

    def semua(a, b):
        return lambda d: all(o[b] for o in d if o[a])

    def tidak_ada(a, b):
        return lambda d: not any(o[a] and o[b] for o in d)

    def sebagian(a, b):
        return lambda d: any(o[a] and o[b] for o in d)

    def sebagian_bukan(a, b):
        return lambda d: any(o[a] and not o[b] for o in d)

    himpunan("sl001", "STKA", [semua("S", "T"), tidak_ada("K", "T"), sebagian("A", "S")],
             ("Sebagian anggota tim audit", sebagian_bukan("A", "K")),
             {"Semua anggota": semua("A", "T"), "Sebagian pegawai kontrak": sebagian("K", "S"),
              "Semua penerima": semua("T", "S"), "Tidak ada": tidak_ada("A", "K")})
    himpunan("sl009", "GPLS", [sebagian("G", "P"), sebagian("P", "L"), semua("L", "S")],
             ("Sebagian penulis", sebagian("P", "S")),
             {"Sebagian guru memiliki": sebagian("G", "S"), "Sebagian guru adalah": sebagian("G", "L"),
              "Semua penulis": semua("P", "S"), "Semua pemilik": semua("S", "L")})
    himpunan("sl010", "DBWI", [semua("D", "B"), sebagian_bukan("W", "B"), semua("W", "I")],
             ("Sebagian desa yang terhubung", sebagian_bukan("I", "D")),
             {"Tidak ada": tidak_ada("W", "D"), "Semua desa yang memiliki": semua("B", "D"),
              "Sebagian desa di": sebagian("W", "D"), "Semua desa yang terhubung": semua("I", "B")})
    himpunan("sl012", "MPX", [semua("M", "P"), lambda d: sum(o["X"] for o in d) == 1, tidak_ada("X", "P")],
             ("Apotek Melati tidak", tidak_ada("X", "M")),
             {"Apotek Melati buka": sebagian("X", "M"), "Semua apotek": semua("P", "M"),
              "Sebagian apotek": sebagian_bukan("M", "P")})
    himpunan("sl013", "DGA", [tidak_ada("D", "G"), semua("A", "G")],
             ("Tidak ada", tidak_ada("A", "D")),
             {"Semua berkas di": semua("G", "A"), "Sebagian arsip": sebagian("A", "D"),
              "Semua berkas yang": lambda d: all(o["G"] for o in d if not o["D"]), "Sebagian berkas": sebagian("D", "A")})

    # ---- Silogisme pernyataan: tabel kebenaran ----
    def pernyataan(sid, n, premis, rumus, setara=False):
        dunia = [w for w in product((False, True), repeat=n) if premis(*w)]
        if not dunia:
            err(f"tiu-{sid}: premis bertentangan")
        for awal, f in rumus.items():
            teks = pilih(sid, awal)
            hasil = all(f(*w) for w in dunia)
            if setara:  # rumus harus sama persis dengan pernyataan yang ditanya
                hasil = all(f(*w) == setara(*w) for w in dunia)
            if hasil != (teks == benar(sid)):
                err(f"tiu-{sid}: opsi '{awal}' {'ikut benar' if hasil else 'yang jadi kunci ternyata salah'}")

    def jika(a, b):
        return not a or b

    pernyataan("sl002", 3, lambda d, l, k: jika(d, l) and jika(l, k) and not k,
               {"Dana tahap dua tidak cair": lambda d, l, k: not d, "Laporan tahap satu tetap": lambda d, l, k: l})
    pernyataan("sl003", 3, lambda a, h, u: a == h and jika(a, u) and not u,
               {"Hujan tidak turun dan": lambda a, h, u: not h and not a, "Hujan turun,": lambda a, h, u: h and not a,
                "Hujan tidak turun,": lambda a, h, u: not h and a, "Kegiatan dipindahkan": lambda a, h, u: a and not u})
    pernyataan("sl004", 5, lambda p, s, r, n, g: (p or s) and jika(p, r) and jika(s, n) and jika(n, g) and not g,
               {"Rapat dimulai pagi dan": lambda p, s, r, n, g: p and r, "Rapat dimulai sore": lambda p, s, r, n, g: s and not n,
                "Rapat dimulai pagi, tetapi": lambda p, s, r, n, g: p and not r, "Rudi hadir dan": lambda p, s, r, n, g: r and n})
    pernyataan("sl006", 3, lambda *w: True,
               {"Anggaran disetujui, tetapi gedung tidak direnovasi atau": lambda a, g, p: a and (not g or not p),
                "Jika anggaran tidak": lambda a, g, p: jika(not a, not g and not p),
                "Anggaran disetujui, tetapi gedung tidak direnovasi dan": lambda a, g, p: a and not g and not p,
                "Anggaran tidak": lambda a, g, p: not a and g and p,
                "Jika gedung": lambda a, g, p: jika(not g or not p, not a)},
               setara=lambda a, g, p: not jika(a, g and p))
    pernyataan("sl007", 2, lambda *w: True,
               {"Jika seorang pemohon boleh": lambda m, u: jika(m, u), "Jika seorang pemohon membawa": lambda m, u: jika(u, m),
                "Jika seorang pemohon tidak": lambda m, u: jika(not m, not u), "Semua pemohon": lambda m, u: m and u,
                "Sebagian pemohon": lambda m, u: m and not u},
               setara=lambda m, u: jika(not u, not m))
    pernyataan("sl008", 3, lambda s, k, p: (s or k) and jika(k, p) and not p,
               {"Laporan Unit K dinyatakan": lambda s, k, p: s, "Laporan Unit K dikembalikan": lambda s, k, p: k and not p,
                "Laporan Unit K baru": lambda s, k, p: s and p})
    pernyataan("sl011", 2, lambda *w: True,  # premis: listrik → basement; ditanya: tambahan yang memastikan bukan listrik
               {"Mobil Bu Tari tidak": lambda e, b: jika(jika(e, b) and not b, not e),
                "Mobil Bu Tari diparkir": lambda e, b: jika(jika(e, b) and b, not e)})

    # Kuantor: bandingkan dengan ingkaran pernyataan asli di semua dunia kecil (3 kecamatan, 2 puskesmas)
    kec = list(product((None, False, True), repeat=2))
    r5 = {"Ada kecamatan": lambda w: any(not any(k) for k in w),
          "Setiap kecamatan": lambda w: all(any(p is False for p in k) for k in w),
          "Tidak ada": lambda w: not any(any(k) for k in w),
          "Ada puskesmas": lambda w: any(p is False for k in w for p in k),
          "Semua puskesmas": lambda w: all(p is not True for k in w for p in k)}
    orang = list(product(product((False, True), repeat=2), repeat=3))  # (lembur, uang makan) untuk 3 anggota
    r14 = {"Ada anggota tim yang lembur": lambda w: any(l and not m for l, m in w),
           "Semua anggota tim yang lembur": lambda w: all(not m for l, m in w if l),
           "Ada anggota tim yang tidak": lambda w: any(not l and m for l, m in w),
           "Semua anggota tim yang tidak": lambda w: all(m for l, m in w if not l),
           "Setiap anggota": lambda w: all(not l for l, m in w if not m)}
    for sid, rumus, dunia, asli in (
            ("sl005", r5, list(product(kec, repeat=3)), lambda w: not all(any(k) for k in w)),
            ("sl014", r14, orang, lambda w: not all(m for l, m in w if l))):
        for awal, f in rumus.items():
            if all(bool(f(w)) == asli(w) for w in dunia) != (pilih(sid, awal) == benar(sid)):
                err(f"tiu-{sid}: opsi '{awal}' tidak sesuai")
    irisan = [k for k in range(19) if 20 + 18 - k <= 30]
    harus("sl015", f"Sedikitnya {min(irisan)} orang membawa laptop sekaligus tablet")
    if max(irisan) == min(irisan) or 20 + 18 - max(irisan) == 30:
        err("tiu-sl015: pengecoh ikut benar")

    # ---- Analitis ----
    def urutan(nama, syarat):
        hasil = []
        for p in permutations(range(1, len(nama) + 1)):
            x = dict(zip(nama, p))
            if syarat(x):
                hasil.append("".join(sorted(nama, key=x.get)))
        return hasil

    def tunggal(sid, hasil):
        if len(set(hasil)) != 1:
            err(f"tiu-{sid}: jawaban tidak tunggal {set(hasil)}")
        return next(iter(hasil), "")

    harus("an001", tunggal("an001", [u[1] for u in urutan("ABCDEF", lambda x: x["B"] == x["A"] + 2 and x["C"] == x["B"] + 1
                                                          and x["D"] == x["E"] + 1 and x["E"] != 1)]))
    sah = set(urutan("PQRST", lambda x: x["P"] < x["Q"] and abs(x["R"] - x["S"]) == 1 and x["T"] in (1, 5)
                     and abs(x["P"] - x["T"]) != 1 and x["Q"] != x["T"] - 1))
    harus("an002", tunggal("an002", [o for o in soal("an002")["opsi"] if o.replace("-", "") in sah]))

    def tim(o):
        t = set(o.split(", "))
        return (len(t) == 4 and ("A" not in t or "B" in t) and not {"C", "D"} <= t and ("E" not in t or "F" in t)
                and len(t & set("ABC")) == 2 and not {"G", "B"} <= t)
    harus("an003", tunggal("an003", [o for o in soal("an003")["opsi"] if tim(o)]))
    empat = ["Rama", "Sari", "Tito", "Umi"]
    harus("an004", tunggal("an004", [p for p in empat if (p != "Rama") + (p == "Umi") + (p != "Umi") + (p in empat[:2]) == 3]))
    hasil = []
    for b in permutations(["Arsip", "Hukum", "Data", "Humas"]):
        for lt in permutations((1, 2, 3, 4)):
            (wb, yb, zb, rb), (wl, yl, zl, rl) = b, lt
            letak = dict(zip(b, lt))
            if (letak["Arsip"] == 1 and letak["Hukum"] == wl + 1 and yb == "Data" and yl > zl
                    and zb not in ("Arsip", "Hukum") and rl != 4 and rb != "Arsip"):
                hasil.append(f"{rb}, di lantai {rl}")
    harus("an005", tunggal("an005", hasil))
    hasil = []
    for p in permutations(range(1, 6)):
        d = dict(zip("BCDEF", p), A=0)

        def dekat(a, b, d=d):
            return (d[a] - d[b]) % 6 in (1, 5)
        if d["D"] == 3 and dekat("B", "C") and not dekat("B", "A") and not dekat("E", "A"):
            hasil.append(next(k for k in d if d[k] == (d["B"] + 3) % 6))
    harus("an006", tunggal("an006", hasil))
    selesai = {}
    for t, lama, syarat in soal("an007")["tabel"]["baris"]:
        selesai[t] = int(lama.split()[0]) + max([selesai[c] for c in "ABCDE" if c in syarat.split()] or [0])
    harus("an007", f"{max(selesai.values())} hari")
    waktu = [[int(x) for x in r[1:]] for r in soal("an008")["tabel"]["baris"]]
    biaya = sorted((sum(waktu[i][p[i]] for i in range(3)), p) for p in permutations(range(3)))
    if biaya[0][0] == biaya[1][0]:
        err("tiu-an008: ada dua pembagian terbaik")
    kota = ["Utara", "Tengah", "Selatan"]
    harus("an008", ", ".join(f"{n} ke {kota[k]}" for n, k in zip(["Adi", "Beni", "Cici"], biaya[0][1])))
    harus("an009", tunggal("an009", [u[1] for u in urutan("KLMNO", lambda x: x["K"] < x["M"] and x["L"] == x["N"] + 1
                                                          and x["O"] not in (1, 5) and x["M"] == 3)]))
    harus("an010", tunggal("an010", ["".join(map(str, c)) for c in permutations(range(1, 10), 4)
                                     if c[1] == 2 * c[0] and c[2] == c[0] + c[1] and sum(c) == 20 and c[3] == max(c)]))
    lolos = []
    for n, lama, omzet, pernah, bencana in soal("an011")["tabel"]["baris"]:
        o = int(omzet[2:].split()[0])
        if (int(lama.split()[0]) >= 2 or bencana == "Ya") and o <= 300 and (pernah == "Tidak" or o < 100):
            lolos.append(n)
    harus("an011", " dan ".join(lolos))
    nama = [r[0] for r in soal("an012")["tabel"]["baris"]]
    akhir = [int(r[1]) for r in soal("an012")["tabel"]["baris"]]
    hasil = []
    for h in product((0, 1, 2), repeat=6):
        n = [0] * 4
        menang = []
        for (a, b), r in zip(combinations(range(4), 2), h):
            if r == 1:
                n[a] += 1
                n[b] += 1
            else:
                w, k = (a, b) if r == 0 else (b, a)
                n[w] += 3
                menang.append((w, k))
        if n == akhir:
            hasil.append(" dan ".join(nama[w] for w, k in menang if nama[k] == "Kuning"))
    harus("an012", tunggal("an012", hasil))
    rapat = [[int(j[:2]) * 60 + int(j[3:]) for j in r[1:]] for r in soal("an013")["tabel"]["baris"]]
    harus("an013", f"{max(sum(a <= t < b for a, b in rapat) for t in range(480, 780))} ruang")
    berat = {"L": 2, "K": 4, "M": 6, "N": 1}
    harus("an014", ", ".join(sorted(berat, key=berat.get, reverse=True)))

    # ---- Berhitung ----
    def angka(v, titik=False):
        v = F(v)
        if v.denominator == 1:
            t = f"{abs(int(v)):,}".replace(",", ".")
        else:
            t = f"{float(abs(v)):.10f}".rstrip("0").replace(".", ",")
        return ("−" if v < 0 else "") + t

    def d(t):
        return F(t.replace(",", "."))
    for sid, v in {
        "be001": F(64 * 75 + 75 * 36, 100), "be002": 1998 * 2002 - 1999 ** 2, "be003": F(2 ** 5 * 3 ** 4, 6 ** 3),
        "be004": F(9, 10) + F(12, 10) * 5, "be006": (3 + F(1, 3)) / (1 + F(1, 9)) * F(1, 4),
        "be007": F(175, 1000) * 2400 + F(825, 1000) * 2400 / 10, "be008": 125 * 88,
        "be009": d("0,02") * d("0,5") / d("0,004"), "be010": 56 ** 2 - F(44 ** 2, 4 ** 2),
        "be011": 2 * (2 * 3 + 2 ** 2) + 1 ** 2, "be013": F(45, 100) * 80 - F(3, 8) * 56 + F(25, 10) ** 2,
        "be014": -6 * (4 - 9) + F((-3) ** 3, 9), "be015": F(4812, 12) + F(2505, 5), "be016": isqrt(2 ** 6 * 3 ** 2) - 30,
        "be017": d("0,375") * d("1,6") + 1 / d("0,625"), "be018": sum(range(91, 100)),
    }.items():
        harus(sid, angka(v))
    assert 30 ** 3 == 27000 and F(9, 10) ** 2 == F(81, 100) and F(12, 10) ** 2 == F(144, 100)
    harus("be005", str(sum(F(1, n * (n + 1)) for n in range(1, 5))))
    harus("be012", str(F(2, 3) + F(3, 4) - F(5, 6)))

    # ---- Deret: aturan harus menghasilkan semua suku di soal, lalu suku yang ditanya ----
    def deret(sid, aturan, tanya=1):
        teks = soal(sid)["q"].split(", …")[0]
        suku = [int(x.replace(".", "")) for x in teks.split(", ")]
        n = len(suku)
        hasil = aturan(n + tanya)
        if hasil[:n] != suku:
            err(f"tiu-{sid}: aturan tidak cocok dengan suku di soal {hasil[:n]}")
        harus(sid, " dan ".join(angka(x) for x in hasil[n:]))

    def selisih(awal, f):
        def g(n):
            s = [awal]
            for i in range(n - 1):
                s.append(s[-1] + f(i))
            return s
        return g

    def langkah(awal, f):
        def g(n):
            s = [awal]
            for i in range(n - 1):
                s.append(f(i, s[-1]))
            return s
        return g
    deret("de001", selisih(3, lambda i: (i + 1) ** 2))
    deret("de002", selisih(4, lambda i: [2, 3, 5, 7, 11, 13][i]))
    deret("de003", langkah(5, lambda i, x: x * 2 if i % 2 == 0 else x - 3))
    deret("de004", lambda n: [(2 * 2 ** (i // 3), 50 - 5 * (i // 3), 5 + 5 * (i // 3))[i % 3] for i in range(n)], 2)
    harus("de005", f"{1 + 4}/{3 + 2 * 4}")
    deret("de006", langkah(3, lambda i, x: 2 * x + (-1 if i % 2 == 0 else 1)))
    deret("de007", langkah(720, lambda i, x: x // (i + 2)))
    deret("de008", langkah(2, lambda i, x: 2 * x + i + 1))
    deret("de009", selisih(100, lambda i: -2 ** (i + 1)))
    deret("de010", selisih(2, lambda i: (i + 1) ** 2 + 1))
    deret("de011", langkah(96, lambda i, x: x // 2 if i % 2 == 0 else x + 24), 2)

    def kali(n):
        s = [2, 3]
        while len(s) < n:
            s.append(s[-1] * s[-2])
        return s
    deret("de012", kali)
    deret("de013", selisih(1, lambda i: 3 * 2 ** i))
    if any(n * (n + 1) != h for n, h in ((3, 12), (4, 20), (5, 30), (6, 42))):
        err("tiu-de014: aturan salah")
    harus("de014", str(8 * 9))
    deret("de015", langkah(81, lambda i, x: x // 3 if i % 2 == 0 else x * 2))

    # ---- Perbandingan kuantitatif: daftar semua keadaan yang mungkin ----
    ragu = "Hubungan P dan Q tidak dapat ditentukan"

    def banding(sid, keadaan):
        hasil = set()
        for v in keadaan:
            if len(v) == 3:
                hasil.add(" > ".join(sorted("PQR", key=lambda h, v=v: -v["PQR".index(h)])) if len(set(v)) == 3 else "seri")
            else:
                hasil.add("P = Q" if v[0] == v[1] else "P > Q" if v[0] > v[1] else "P < Q")
        harus(sid, hasil.pop() if len(hasil) == 1 else ragu)
        if len(keadaan[0]) == 2 and all(v[0] == 2 * v[1] for v in keadaan):
            err(f"tiu-{sid}: opsi P = 2Q ikut benar")
    pecah = [F(n, 40) for n in range(1, 40)]
    banding("pk001", [(F(12, 10), F(11, 10) ** 2, F(105, 100) * F(115, 100))])
    banding("pk002", [(x ** 2, x, float(x) ** 0.5) for x in pecah])
    banding("pk003", [(x + 12 // x, 7) for x in range(1, 13) if 12 % x == 0])
    banding("pk004", [(10 * 10, 15 * 5, 12 * 8)])
    banding("pk005", [(F(2 * j) / (F(j, 60) + F(j, 40)), 50) for j in (1, 60, 120, 333)])
    banding("pk006", [(F(20 * 70 + 30 * 80, 50), 75)])
    banding("pk007", [(200000 * F(3, 4) * F(11, 10), 200000 * F(11, 10) * F(3, 4))])
    banding("pk008", [(a / b, (a + 1) / (b + 1)) for a in [F(n, 3) for n in range(1, 30)] for b in [F(n, 7) for n in range(1, 60)] if a > b])
    banding("pk009", [(F(3, 8) * 240, F(35, 100) * 260, F(534, 6))])
    banding("pk010", [(4 * a + 4, F(9, 2) * a) for a in range(1, 60) if a + 4 * a + 12 == 62])
    banding("pk011", [(x * y, x * x - y * y, 2 * x + y) for x in range(20) for y in range(20) if x + y == 10 and x - y == 4])
    dadu = list(product(range(1, 7), repeat=2))
    banding("pk012", [(sum(a + b == 7 for a, b in dadu), sum(a == b for a, b in dadu))])
    banding("pk013", [(2 + 3 * a + 3 + 3 * b, 11) for a in pecah for b in pecah])

    # ---- Soal cerita ----
    def rp(v):
        return "Rp" + angka(v)
    harus("sc001", f"{(1 - 4 * (F(1, 12) + F(1, 18))) * 18} hari")
    r = F(90000 - 72000, 72000 - 60000)
    harus("sc002", f"{r.numerator} : {r.denominator}")
    jam = 8 + F(440 - 80, 180)
    harus("sc003", f"{int(jam):02d}.{int((jam - int(jam)) * 60):02d}")
    bola = list(combinations("MMMMBBBBBB", 2))
    harus("sc004", str(F(sum(b == ("B", "B") for b in bola), len(bola))))
    harus("sc005", str(sum(p[0] != "Ani" for p in permutations(["Ani", "b", "c", "d", "e"], 3))))
    harus("sc006", angka(F(72 * 10 + (81 - 18) + (65 - 56), 10)))
    laba = 2 * 240000 - 240000 / F(12, 10) - 240000 / F(8, 10)
    harus("sc007", f"{'Rugi' if laba < 0 else 'Untung'} {rp(abs(laba))}")
    t = [int(b[1][2:].replace(".", "")) for b in soal("sc008")["tabel"]["baris"]]
    harus("sc008", rp(sum(t[0] if m <= 10 else t[1] if m <= 30 else t[2] for m in range(1, 39))))
    naik = {b[0]: F(int(b[2].replace(".", "")), int(b[1].replace(".", ""))) for b in soal("sc009")["tabel"]["baris"]}
    harus("sc009", max(naik, key=naik.get))
    harus("sc010", tunggal("sc010", [f"{i - a} tahun" for a in range(1, 60) for i in range(a + 1, 100)
                                     if 7 * a == 2 * i and 5 * (a + 8) == 2 * (i + 8)]))
    a, b = (7 - 7 // 3) * 50000, 7 * 35000
    harus("sc011", f"Toko {'A' if a < b else 'B'}, lebih murah {rp(abs(a - b))}")
    harus("sc012", f"{F(5, 8) * 1200 / (25 - 10)} menit")
    harus("sc013", tunggal("sc013", [f"{n} orang" for n in range(100, 151) if n % 6 == n % 8 == n % 10 == 3]))
    assert lcm(6, 8, 10) == 120
    harus("sc014", f"{800 - 800 * F(3, 4) * F(2, 5) * F(3, 10)} orang")

    # ---- Induktif: angka di pembahasan ----
    es = [(int(b[1].split()[0]), int(b[2]), int(b[3])) for b in soal("id001")["tabel"]["baris"]]
    if len({F(e, p) for _, p, e in es}) != 1 or es[0][2] != es[1][2]:
        err("tiu-id001: tabel tidak mendukung kunci")
    for _, _, air, sinar, hasil in soal("id002")["tabel"]["baris"]:
        if (hasil == "Layu") != (air == "Sedikit" and sinar == "Penuh"):
            err("tiu-id002: tabel tidak mendukung kunci")
    assert F(4, 200) == 2 * F(9, 900)
