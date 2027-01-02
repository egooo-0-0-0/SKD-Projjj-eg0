/* Pola tambahan untuk soal figural: serial, analogi, dan matriks 3×3.
   Gambar disusun dari elemen sederhana ("adegan") yang digambar oleh Gen.svg():
     { b: bentuk, x, y, r, isi, rot, c }  bentuk; c = 1 berarti dicerminkan kiri–kanan sebelum diputar
     { k: [x, y, sisi], isi }             kotak kisi
     { g: [x1, y1, x2, y2], w }           garis
     { j: [r, a, z, r0], isi }            juring berpusat di tengah gambar, sudut a sampai z dari arah atas
   isi: 'kosong', 'arsir', 'penuh', atau 'terang' (menutup, untuk titik di atas bentuk penuh).
   Tiap pembuat menerima r (acak) dan mengembalikan { gambar atau sel + kosong, benar, salah, bahas },
   atau null kalau undiannya tidak layak supaya diundi ulang. */
(function () {
  'use strict';
  var Gen = window.Gen, pick = Gen.alat.pick, int = Gen.alat.int, shuffle = Gen.alat.shuffle;

  /* ---------- Bentuk: titik sudut dalam lingkaran berjari-jari 1, y ke bawah ---------- */
  function teratur(n, dalam) {
    var t = [], m = dalam ? n * 2 : n;
    for (var i = 0; i < m; i++) { var a = 2 * Math.PI * i / m, j = dalam && i % 2 ? dalam : 1; t.push([Math.sin(a) * j, -Math.cos(a) * j]); }
    return t;
  }
  function kurva(n, f) { var t = []; for (var i = 0; i <= n; i++) t.push(f(i / n)); return t; }
  function busur(t, dari, ke, j, x, y) { var a = (dari + (ke - dari) * t) * Math.PI / 180; return [(x || 0) + Math.sin(a) * j, (y || 0) - Math.cos(a) * j]; }
  var BENTUK = {
    lingkaran: null,
    persegi: [[-0.78, -0.78], [0.78, -0.78], [0.78, 0.78], [-0.78, 0.78]],
    segitiga: teratur(3), segilima: teratur(5), segienam: teratur(6),
    belahketupat: [[0, -1], [0.7, 0], [0, 1], [-0.7, 0]],
    bintang: teratur(5, 0.42), bintangempat: teratur(4, 0.36),
    palang: [[-0.32, -0.95], [0.32, -0.95], [0.32, -0.32], [0.95, -0.32], [0.95, 0.32], [0.32, 0.32], [0.32, 0.95], [-0.32, 0.95], [-0.32, 0.32], [-0.95, 0.32], [-0.95, -0.32], [-0.32, -0.32]],
    hati: kurva(48, function (t) { var a = 2 * Math.PI * t; return [Math.pow(Math.sin(a), 3) * 0.98, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.5 - 0.1]; }),
    tetes: [[0, -1]].concat(kurva(16, function (t) { return busur(t, 62, 298, 0.62, 0, 0.36); })),
    setengah: kurva(16, function (t) { return busur(t, -90, 90, 1, 0, 0.45); }),
    sabit: kurva(16, function (t) { return busur(t, 35, 325, 0.95, 0, 0); }).concat(kurva(12, function (t) { return busur(t, 312, 48, 0.72, 0.34, 0); })),
    trapesium: [[-0.5, -0.62], [0.5, -0.62], [1, 0.62], [-1, 0.62]],
    jajargenjang: [[-0.45, -0.6], [1, -0.6], [0.45, 0.6], [-1, 0.6]],
    panah: [[0, -1], [0.78, -0.12], [0.3, -0.12], [0.3, 0.95], [-0.3, 0.95], [-0.3, -0.12], [-0.78, -0.12]],
    jamur: kurva(16, function (t) { return busur(t, -90, 90, 0.95, 0, 0); }).concat([[0.28, 0], [0.28, 0.9], [-0.28, 0.9], [-0.28, 0]]),
    // Tidak punya sumbu cermin, jadi hasil cermin dan hasil putar selalu bisa dibedakan
    hurufl: [[-0.6, -0.95], [-0.05, -0.95], [-0.05, 0.4], [0.7, 0.4], [0.7, 0.95], [-0.6, 0.95]],
    huruff: [[-0.6, -0.95], [0.72, -0.95], [0.72, -0.48], [-0.08, -0.48], [-0.08, -0.1], [0.45, -0.1], [0.45, 0.36], [-0.08, 0.36], [-0.08, 0.95], [-0.6, 0.95]],
    sikusiku: [[-0.55, -0.95], [0.68, 0.9], [-0.55, 0.9]],
    bendera: [[-0.62, -0.95], [-0.36, -0.95], [0.78, -0.42], [-0.36, 0.1], [-0.36, 0.95], [-0.62, 0.95]],
    trapesiumsiku: [[-0.7, -0.7], [0, -0.7], [0.85, 0.7], [-0.7, 0.7]],
    panahsebelah: [[-0.2, -1], [0.7, 0], [0.2, 0], [0.2, 0.95], [-0.2, 0.95]],
    daun: [[0, 0], [0.13, -0.18], [0.22, -0.42], [0.19, -0.68], [0, -1], [-0.19, -0.68], [-0.22, -0.42], [-0.13, -0.18]]
  };
  var SEBUT = {
    belahketupat: 'belah ketupat', bintangempat: 'bintang bersudut empat', palang: 'tanda tambah', tetes: 'tetes air', setengah: 'setengah lingkaran', sabit: 'bulan sabit',
    jajargenjang: 'jajar genjang', hurufl: 'huruf L', huruff: 'huruf F', sikusiku: 'segitiga siku-siku', trapesiumsiku: 'trapesium siku-siku', panahsebelah: 'panah sebelah'
  };
  function nm(b) { return SEBUT[b] || b; }
  function Nm(b) { b = nm(b); return b.charAt(0).toUpperCase() + b.slice(1); }
  var ISI = ['kosong', 'arsir', 'penuh'];
  var SEDERHANA = ['lingkaran', 'persegi', 'segitiga', 'belahketupat', 'segilima', 'segienam', 'bintang', 'hati', 'palang', 'tetes', 'setengah', 'trapesium'];
  var KECIL = ['lingkaran', 'persegi', 'segitiga', 'bintang', 'belahketupat', 'hati', 'palang'];
  var TEGAK = ['segitiga', 'tetes', 'hati', 'panah', 'trapesium', 'setengah', 'jamur']; // dibalik atas–bawah langsung terlihat
  var ARAH = ['tetes', 'panah', 'setengah', 'hati', 'jamur', 'trapesium', 'sabit', 'bendera']; // diputar kelipatan 45° selalu terlihat beda
  var KIRAL = ['hurufl', 'huruff', 'sikusiku', 'bendera', 'trapesiumsiku', 'panahsebelah'];
  var LAPIS = ['lingkaran', 'persegi', 'segitiga', 'segilima', 'segienam', 'belahketupat'];
  var SISI = { 3: 'segitiga', 4: 'persegi', 5: 'segilima', 6: 'segienam' };

  /* ---------- Menggambar ---------- */
  function sudutBentuk(e) {
    var a = (e.rot || 0) * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), m = e.c ? -1 : 1;
    return BENTUK[e.b].map(function (t) { var x = t[0] * e.r * m, y = t[1] * e.r; return [e.x + x * c - y * s, e.y + x * s + y * c]; });
  }
  function bulat(n) { return Math.round(n * 10) / 10; }
  function titikLingkar(sudut, j) { var a = sudut * Math.PI / 180; return [50 + Math.sin(a) * j, 50 - Math.cos(a) * j]; }
  function warna(isi, id) { return isi === 'terang' ? 'class="alas"' : 'fill="' + (isi === 'penuh' ? 'currentColor' : isi === 'arsir' ? 'url(#' + id + ')' : 'none') + '"'; }
  function jalur(t) { return 'M' + t.map(function (p) { return bulat(p[0]) + ' ' + bulat(p[1]); }).join('L') + 'Z'; }
  function lukisElemen(e, id) {
    var tepi = function (w) { return e.isi === 'terang' ? '/>' : ' stroke="currentColor" stroke-width="' + w + '" stroke-linejoin="round"/>'; };
    if (e.g) return '<line x1="' + bulat(e.g[0]) + '" y1="' + bulat(e.g[1]) + '" x2="' + bulat(e.g[2]) + '" y2="' + bulat(e.g[3]) + '" stroke="currentColor" stroke-width="' + (e.w || 4.5) + '" stroke-linecap="round"/>';
    if (e.k) {
      // Petak penuh diberi celah tipis di dalam garisnya supaya petak yang berdampingan tetap bisa dihitung
      var petak = function (d, sisa) { return '<rect x="' + bulat(e.k[0] + d) + '" y="' + bulat(e.k[1] + d) + '" width="' + bulat(e.k[2] - 2 * d) + '" height="' + bulat(e.k[2] - 2 * d) + '" ' + sisa + '/>'; };
      return petak(0, 'fill="none" stroke="currentColor" stroke-width="2"') + (e.isi === 'kosong' ? '' : petak(2.4, warna(e.isi, id)));
    }
    if (e.j) {
      var a = titikLingkar(e.j[1], e.j[0]), z = titikLingkar(e.j[2], e.j[0]), n = [e.j[0], e.j[3] || 0], besar = e.j[2] - e.j[1] > 180 ? 1 : 0;
      var d = 'M' + bulat(a[0]) + ' ' + bulat(a[1]) + 'A' + n[0] + ' ' + n[0] + ' 0 ' + besar + ' 1 ' + bulat(z[0]) + ' ' + bulat(z[1]);
      if (n[1]) { a = titikLingkar(e.j[2], n[1]); z = titikLingkar(e.j[1], n[1]); d += 'L' + bulat(a[0]) + ' ' + bulat(a[1]) + 'A' + n[1] + ' ' + n[1] + ' 0 ' + besar + ' 0 ' + bulat(z[0]) + ' ' + bulat(z[1]); } else d += 'L50 50';
      return '<path d="' + d + 'Z" ' + warna(e.isi, id) + '/>';
    }
    var w = e.w || (e.r >= 20 ? 4.5 : 3);
    if (!BENTUK[e.b]) return '<circle cx="' + e.x + '" cy="' + e.y + '" r="' + e.r + '" ' + warna(e.isi, id) + tepi(w);
    return '<path d="' + jalur(sudutBentuk(e)) + '" ' + warna(e.isi, id) + tepi(w);
  }
  Gen.lukis.adegan = function (f, id) { return f.el.map(function (e) { return lukisElemen(e, id); }).join(''); };

  /* Kunci visual dari letak titik sudut: dua gambar yang terlihat sama selalu punya kunci yang sama,
     termasuk bentuk simetris yang diputar atau dicerminkan. */
  function kunci(f) {
    var q = function (n) { return Math.round(n * 3.37); };
    return f.el.map(function (e) {
      if (e.g) { var a = q(e.g[0]) + ',' + q(e.g[1]), z = q(e.g[2]) + ',' + q(e.g[3]); return 'g' + (a < z ? a + ',' + z : z + ',' + a) + (e.w || ''); }
      if (e.k) return 'k' + e.k.join() + e.isi;
      if (e.j) return 'j' + e.j.join() + e.isi;
      return e.isi + (BENTUK[e.b] ? sudutBentuk(e).map(function (t) { return q(t[0]) + ',' + q(t[1]); }).sort().join(';') : [q(e.x), q(e.y), q(e.r)].join());
    }).sort().join('|');
  }

  /* ---------- Penyusun ---------- */
  function adegan(el) { return { jenis: 'adegan', el: [].concat.apply([], el) }; }
  function B(b, x, y, r, isi, rot, c) { var e = { b: b, x: x, y: y, r: r, isi: isi || 'kosong' }; if (rot) e.rot = m360(rot); if (c) e.c = 1; return e; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function m360(a) { return mod(a, 360); }
  function salin(x) { return JSON.parse(JSON.stringify(x)); }
  function lain(r, daftar, x) { return pick(r, daftar.filter(function (y) { return y !== x; })); }
  function kali(n, f) { var o = []; for (var i = 0; i < n; i++) o.push(f(i)); return o; }
  function sama(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function arah(d) { return d > 0 ? 'searah jarum jam' : 'berlawanan arah jarum jam'; }
  var BACA = { kosong: 'kosong', arsir: 'diarsir', penuh: 'terisi penuh' };
  // Pengecoh dari daftar gambar: yang kembar dibuang, empat pertama dipakai
  function pilihan(benar, daftar) {
    var ada = {}, out = []; ada[kunci(benar)] = 1;
    daftar.forEach(function (g) { if (!g || out.length === 4) return; var k = kunci(g); if (!ada[k]) { ada[k] = 1; out.push(g); } });
    return out;
  }
  /* Pengecoh dari kombinasi perubahan. Dua atau lebih pengecoh meleset di satu sifat saja, dan ada satu sifat yang salah
     di tiga pengecoh. Jadi jawabannya tidak bisa ditebak dari ciri yang paling sering muncul di pilihan. */
  function silang(r, s, ubah, lukis) {
    var ada = {}, calon = [], hasil = null; ada[kunci(lukis(s))] = 1;
    for (var m = 1; m < 1 << ubah.length; m++) {
      var t = salin(s), banyak = 0;
      for (var i = 0; i < ubah.length; i++) if (m >> i & 1) { ubah[i](t); banyak++; }
      var g = lukis(t), k = g && kunci(g);
      if (g && !ada[k]) { ada[k] = 1; calon.push({ m: m, banyak: banyak, g: g }); }
    }
    if (calon.length < 4) return [];
    for (var c = 0; c < 80; c++) {
      hasil = shuffle(r, calon).slice(0, 4);
      var tunggal = hasil.filter(function (x) { return x.banyak === 1; }).length;
      var maks = Math.max.apply(null, ubah.map(function (_, j) { return hasil.filter(function (x) { return x.m >> j & 1; }).length; }));
      if (tunggal >= 2 && maks >= 3) break;
    }
    return hasil.map(function (x) { return x.g; });
  }
  var TANYA = {
    'figural-serial': 'Gambar mana yang melanjutkan pola berikut?',
    'figural-analogi': 'Gambar pertama berubah menjadi gambar kedua. Terapkan perubahan yang sama pada gambar ketiga.',
    'figural-matriks': 'Gambar mana yang tepat mengisi kotak kosong?'
  };
  function pola(nama, topik, level, buat) {
    var jenis = topik.replace('figural-', '');
    nama = jenis + nama;
    Gen.daftar(nama, topik, level, function (seed) {
      var r = Gen.alat.rng(seed), o = null;
      for (var i = 0; i < 400 && !(o && o.salah.length === 4); i++) o = buat(r);
      var opsi = shuffle(r, [o.benar].concat(o.salah)), fig = { pola: jenis };
      if (o.sel) { fig.kosong = o.kosong; fig.gambar = o.sel.filter(function (_, j) { return j !== o.kosong; }); } else fig.gambar = o.gambar;
      return { id: 'gen-' + nama + '-' + seed, subtes: 'TIU', topik: topik, q: TANYA[topik], fig: fig, opsi: opsi, kunci: opsi.indexOf(o.benar), bahas: o.bahas };
    });
  }
  function serial(nama, level, buat) { pola(nama, 'figural-serial', level, buat); }
  function analogi(nama, level, buat) { pola(nama, 'figural-analogi', level, buat); }
  function matriks(nama, level, buat) { pola(nama, 'figural-matriks', level, buat); }

  // Delapan tempat di tepi kotak, searah jarum jam mulai kiri atas. t = jarak dari tepi.
  function tepi(i, t) { t = t || 19; var u = 100 - t; return [[t, t], [50, t], [u, t], [u, 50], [u, u], [50, u], [t, u], [t, 50]][mod(i, 8)]; }
  var TEMPAT = ['kiri atas', 'tengah atas', 'kanan atas', 'tengah kanan', 'kanan bawah', 'tengah bawah', 'kiri bawah', 'tengah kiri'];
  // n bentuk kecil tersusun rapi, paling banyak tiga per baris
  function tata(n, b, isi) {
    var baris = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [3, 1, 3], 8: [3, 2, 3], 9: [3, 3, 3] }[n], o = [];
    baris.forEach(function (m, i) { for (var k = 0; k < m; k++) o.push(B(b, 50 + (k - (m - 1) / 2) * 28, 50 + (i - (baris.length - 1) / 2) * 28, 9.5, isi)); });
    return adegan(o);
  }
  var TITIK = { 1: [[0, 0]], 2: [[-9, 0], [9, 0]], 3: [[0, -9], [-9, 8], [9, 8]], 4: [[-9, -9], [9, -9], [-9, 9], [9, 9]], 5: [[0, 0], [-12, -10], [12, -10], [-12, 11], [12, 11]] };
  // Garis pembagi lingkaran menjadi delapan bagian, dari jari-jari r0 sampai r. Bagian penuh diberi celah supaya bisa dihitung.
  function jari(r0, r) { return kali(8, function (i) { var a = titikLingkar(i * 45, r0), z = titikLingkar(i * 45, r); return { g: [a[0], a[1], z[0], z[1]], w: 1.8 }; }); }
  function lingkar(r) { return B('lingkaran', 50, 50, r, 'kosong'); }
  function bagian(i, r, isi, r0) { i = mod(i, 8); return { j: [r - 3.2, i * 45 + (r0 ? 3 : 4), i * 45 + (r0 ? 42 : 41), r0 ? r0 + 3 : 6], isi: isi }; }
  // Bangun segitiga digeser ke bawah supaya tampak di tengah kotak
  function pusatY(b, r) { return b === 'segitiga' ? 50 + r * 0.17 : 50; }
  function duaLapis(l, d, isiL, isiD) { return adegan([B(l, 50, pusatY(l, 43), 43, isiL), B(d, 50, pusatY(l, 43), 17, isiD)]); }
  // Cermin kiri–kanan dan atas–bawah untuk gambar yang tersimpan sebagai (putar, cermin)
  function cerminKK(o) { return { rot: m360(-o.rot), c: 1 - o.c }; }
  function cerminAB(o) { return { rot: m360(180 - o.rot), c: 1 - o.c }; }
  function putarO(o, a) { return { rot: m360(o.rot + a), c: o.c }; }
  var DELAPAN = []; [0, 90, 180, 270].forEach(function (a) { DELAPAN.push({ rot: a, c: 0 }, { rot: a, c: 1 }); });
  function lima(st, lukis) { return kali(4, function (i) { return lukis(st(i)); }); }
  // Panah dengan deretan titik di bawahnya: tiga sifat yang bisa berubah sendiri-sendiri (arah, isian, jumlah titik)
  function panahTitik(s) { return adegan([B('panah', 50, 40, 30, s.isi, s.a), kali(s.n, function (i) { return B('lingkaran', 50 + (i - (s.n - 1) / 2) * 14, 88, 4.4, 'penuh'); })]); }
  // Bentuk bersumbu yang berputar kadang tampak seperti dicerminkan, misalnya panah kanan menjadi panah kiri. Contoh seperti itu tidak dipakai.
  function mirip(a, d) { return m360(-a) === m360(a + d) || m360(180 - a) === m360(a + d); }
  function putaran(d) { return Math.abs(d) + '° ' + arah(d); }
  var SUDUT = [45, 90, 135, -45, -90, -135];

  /* ====================== SERIAL ====================== */
  serial('putar', 1, function (r) {
    var b = pick(r, ARAH.concat('panah')), d = pick(r, SUDUT), a = int(r, 0, 7) * 45, isi = pick(r, ISI), z = a + d * 4;
    var lukis = function (x) { return adegan([B(b, 50, 50, 36, isi, x)]); };
    return {
      gambar: lima(function (i) { return a + d * i; }, lukis), benar: lukis(z), salah: pilihan(lukis(z), [z - d, z + d].concat(shuffle(r, [z + 180, z + 90, z - 90, z + 45, z - 45])).map(lukis)),
      bahas: 'Hanya arahnya yang berubah: ' + nm(b) + ' berputar ' + putaran(d) + ' tiap langkah. Putar gambar keempat sekali lagi dengan sudut yang sama.'
    };
  });
  serial('pindah', 1, function (r) {
    var b = pick(r, KECIL), a = int(r, 0, 7), d = pick(r, [1, -1, 2, -2, 3, -3]), isi = pick(r, ISI), z = a + d * 4, lukis = function (x) { var p = tepi(x); return adegan([B(b, p[0], p[1], 16, isi)]); };
    return {
      gambar: lima(function (i) { return a + d * i; }, lukis), benar: lukis(z), salah: pilihan(lukis(z), [z - d, z + d].concat(shuffle(r, [z + 1, z - 1, z + 2, z - 2, z + 4])).map(lukis)),
      bahas: 'Hanya letaknya yang berubah. ' + Nm(b) + ' menyusuri tepi kotak ' + arah(d) + ', ' + Math.abs(d) + ' tempat tiap langkah (sudut dan tengah sisi masing-masing satu tempat). Berikutnya ada di ' + TEMPAT[mod(z, 8)] + '.'
    };
  });
  serial('tambah', 1, function (r) {
    var b = pick(r, KECIL), n = pick(r, [1, 2, -1, -2]), a = n === 2 ? 1 : n === -2 ? 9 : n > 0 ? int(r, 1, 5) : int(r, 5, 9), isi = pick(r, ['kosong', 'penuh']), z = a + n * 4;
    var lukis = function (x) { return x < 1 || x > 9 ? null : tata(x, b, isi); };
    return {
      gambar: lima(function (i) { return a + n * i; }, lukis), benar: lukis(z), salah: pilihan(lukis(z), [z - n].concat(shuffle(r, [z + 1, z - 1, z + 2, z - 2]), [z + 3, z - 3, z + 4, z - 4]).map(lukis)),
      bahas: 'Hitung jumlahnya: ' + kali(4, function (i) { return a + n * i; }).join(', ') + '. Tiap gambar ' + (n > 0 ? 'bertambah ' : 'berkurang ') + Math.abs(n) + ', jadi berikutnya ' + z + '. Bentuk dan isiannya tetap.'
    };
  });
  // maju: besar putarannya sendiri berubah teratur. Kalau tidak, putarannya bergantian dua besar.
  function langkahPanah(r, maju) {
    var d = pick(r, [1, -1]), x = shuffle(r, [45, 90, 135, 180]), isi = shuffle(r, ISI), naik = r() < 0.5, u = naik ? [2, -1] : [-2, 1], f = [{ a: int(r, 0, 7) * 45, n: naik ? int(r, 1, 2) : int(r, 4, 5), isi: isi[0] }];
    var l = maju ? pick(r, [[45, 90, 135, 180], [180, 135, 90, 45]]) : [x[0], x[1], x[0], x[1]];
    // Kalau tiga putaran pertama genap 360°, gambar keempat sama arahnya dengan gambar pertama dan polanya terbaca berulang tiap tiga gambar
    if ((l[0] + l[1] + l[2]) % 360 === 0) return null;
    for (var i = 0; i < 4; i++) f.push({ a: m360(f[i].a + d * l[i]), n: f[i].n + u[i % 2], isi: isi[(i + 1) % 3] });
    var z = f[4], salahN = [f[3].n + u[0], f[3].n].filter(function (n) { return n >= 1 && n <= 6; })[0];
    return {
      gambar: f.slice(0, 4).map(panahTitik), benar: panahTitik(z),
      salah: silang(r, z, [function (s) { s.a = m360(f[3].a + d * l[2]); }, function (s) { s.n = salahN; }, function (s) { s.isi = f[3].isi; }], panahTitik),
      bahas: (maju ? 'Besar putaran panah berubah teratur: ' + l.slice(0, 3).join('°, ') + '°, lalu ' + l[3] + '° ' : 'Putaran panah bergantian ' + l[0] + '° dan ' + l[1] + '° ') + arah(d) + ', jadi sekarang giliran ' + l[3] + '°. Jumlah titiknya '
        + f.slice(0, 4).map(function (s) { return s.n; }).join(', ') + ' (bergantian ' + (naik ? '+2 dan −1' : '−2 dan +1') + '), jadi berikutnya ' + z.n + '. Isiannya berulang ' + isi.map(function (s) { return BACA[s]; }).join(', ') + ', jadi gambar kelima ' + BACA[z.isi] + '.'
    };
  }
  serial('langkah', 3, function (r) { return langkahPanah(r, false); });
  serial('maju', 4, function (r) { return langkahPanah(r, true); });
  serial('lintas', 2, function (r) {
    var b = pick(r, ['bintang', 'segitiga', 'hati', 'tetes', 'segilima', 'palang', 'persegi']), a = int(r, 0, 7), d = pick(r, [1, -1]), n = pick(r, [1, 1, 3]), isi = shuffle(r, ISI);
    var st = function (i) { return { p: a + d * n * i, isi: isi[i % 2] }; }, z = st(4);
    var lukis = function (s) { var p = tepi(s.p); return adegan([B(b, p[0], p[1], 16, s.isi)]); };
    return {
      gambar: lima(st, lukis), benar: lukis(z),
      salah: silang(r, z, [function (s) { s.p -= d * n; }, function (s) { s.p += d; }, function (s) { s.isi = isi[1]; }], lukis),
      bahas: Nm(b) + ' menyusuri tepi kotak ' + arah(d) + ', ' + n + ' tempat tiap langkah (sudut dan tengah sisi masing-masing satu tempat). Berikutnya ada di ' + TEMPAT[mod(z.p, 8)] + '. Isiannya bergantian ' + BACA[isi[0]] + ' dan ' + BACA[isi[1]] + ', jadi sekarang ' + BACA[isi[0]] + '.'
    };
  });
  serial('siklus', 2, function (r) {
    var u = shuffle(r, SEDERHANA).slice(0, 3), isi = shuffle(r, ISI);
    var st = function (i) { return { b: u[i % 3], isi: isi[i % 2] }; }, z = st(4), lukis = function (s) { return adegan([B(s.b, 50, pusatY(s.b, 36), 36, s.isi)]); };
    return {
      gambar: lima(st, lukis), benar: lukis(z),
      salah: silang(r, z, [function (s) { s.b = u[2]; }, function (s) { s.b = u[0]; }, function (s) { s.isi = isi[1]; }], lukis),
      bahas: 'Dua urutan berjalan bersamaan. Bentuk berulang tiap tiga gambar: ' + u.map(nm).join(', ') + '. Isian berulang tiap dua gambar: ' + BACA[isi[0]] + ', ' + BACA[isi[1]] + '. Gambar kelima adalah ' + nm(z.b) + ' yang ' + BACA[z.isi] + '.'
    };
  });
  serial('jumlah', 2, function (r) {
    var b = pick(r, KECIL), n = pick(r, [1, 2, -1, -2]), a = n === 2 ? 1 : n === -2 ? 9 : n > 0 ? int(r, 1, 5) : int(r, 5, 9), isi = pick(r, [['kosong', 'penuh'], ['penuh', 'kosong']]);
    var st = function (i) { return { n: a + n * i, isi: isi[i % 2] }; }, z = st(4), dekat = [z.n + 1, z.n - 1, z.n + 2, z.n - 2].filter(function (x) { return x >= 1 && x <= 9 && x !== z.n - n; })[0];
    var lukis = function (s) { return tata(s.n, b, s.isi); };
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.n = z.n - n; }, function (s) { s.n = dekat; }, function (s) { s.isi = isi[1]; }], lukis),
      bahas: 'Hitung jumlahnya: ' + kali(4, function (i) { return st(i).n; }).join(', ') + '. Tiap gambar ' + (n > 0 ? 'bertambah ' : 'berkurang ') + Math.abs(n) + ', jadi berikutnya ' + z.n + '. Isiannya bergantian, jadi gambar kelima ' + BACA[z.isi] + '.'
    };
  });
  function domino(a, b) {
    var pip = function (n, y) { return ({ 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n]).map(function (p) { return B('lingkaran', 50 + (p % 3 - 1) * 14, y + (Math.floor(p / 3) - 1) * 12, 4, 'penuh'); }); };
    return adegan([{ g: [24, 7, 76, 7], w: 3.4 }, { g: [76, 7, 76, 93], w: 3.4 }, { g: [76, 93, 24, 93], w: 3.4 }, { g: [24, 93, 24, 7], w: 3.4 }, { g: [24, 50, 76, 50], w: 2.4 }].concat(pip(a, 28), pip(b, 72)));
  }
  serial('domino', 2, function (r) {
    var n = pick(r, [[1, -1], [-1, 1], [1, 0], [0, -1], [-1, 0], [0, 1], [1, 1], [-1, -1]]), awal = n.map(function (x) { return x > 0 ? int(r, 0, 2) : x < 0 ? int(r, 4, 6) : int(r, 1, 5); });
    if (n[0] === n[1] && awal[0] === awal[1]) return null;
    var st = function (i) { return [awal[0] + n[0] * i, awal[1] + n[1] * i]; }, z = st(4), lukis = function (s) { return s[0] < 0 || s[1] < 0 || s[0] > 6 || s[1] > 6 ? null : domino(s[0], s[1]); };
    var sebut = function (x) { return x > 0 ? 'bertambah satu' : x < 0 ? 'berkurang satu' : 'tetap'; };
    return {
      gambar: lima(st, lukis), benar: lukis(z),
      salah: silang(r, z, [function (s) { s[0] += n[0] > 0 || z[0] === 6 ? -1 : 1; }, function (s) { s[1] += n[1] > 0 || z[1] === 6 ? -1 : 1; }, function (s) { s.reverse(); }], lukis),
      bahas: 'Baca bagian atas dan bawah sendiri-sendiri. Titik di atas ' + sebut(n[0]) + ', titik di bawah ' + sebut(n[1]) + '. Hasilnya ' + z[0] + ' di atas dan ' + z[1] + ' di bawah.'
    };
  });
  serial('jam', 2, function (r) {
    var a = int(r, 0, 7), b = int(r, 0, 7), p = pick(r, [2, -2]), q = pick(r, [1, -1, 3, -3]);
    var st = function (i) { return { a: mod(a + p * i, 8), b: mod(b + q * i, 8) }; }, z = st(4);
    if (kali(5, st).some(function (s) { return s.a === s.b; })) return null;
    var lukis = function (s) {
      if (mod(s.a, 8) === mod(s.b, 8)) return null;
      var u = titikLingkar(s.a * 45, 32), v = titikLingkar(s.b * 45, 19);
      return adegan([lingkar(44), { g: [50, 50, u[0], u[1]], w: 4 }, { g: [50, 50, v[0], v[1]], w: 9 }]);
    };
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.a = mod(s.a - p, 8); }, function (s) { s.b = mod(s.b - q, 8); }, function (s) { s.b = mod(s.b + q, 8); }], lukis),
      bahas: 'Pisahkan kedua jarum. Jarum panjang berputar ' + Math.abs(p) * 45 + '° ' + arah(p) + ', jarum pendek yang tebal berputar ' + Math.abs(q) * 45 + '° ' + arah(q) + ' tiap langkah.'
    };
  });
  serial('juring', 1, function (r) {
    var tumbuh = r() < 0.5, a = int(r, 0, 7), d = pick(r, [1, -1]), n = pick(r, [1, 3]), w = pick(r, [2, 3]), isi = pick(r, ['penuh', 'arsir']);
    var st = function (i) { return tumbuh ? { a: d > 0 ? a : a - i, w: i + 1 } : { a: a + d * n * i, w: w }; }, z = st(4);
    var lukis = function (s) { return adegan([kali(s.w, function (i) { return bagian(s.a + i, 43, isi); }), jari(0, 43), lingkar(43)]); };
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.a += d; }, function (s) { s.w += 1; }, function (s) { s.w -= 1; }].concat(tumbuh ? [] : [function (s) { s.a -= d * n; }]), lukis),
      bahas: tumbuh ? 'Bagian yang terisi bertambah satu tiap gambar, selalu di sisi yang ' + arah(d) + '. Pangkalnya tidak bergeser, jadi gambar kelima terisi lima bagian.'
        : 'Bagian yang terisi selalu ' + w + ' dari 8 dan letaknya berurutan. Seluruhnya bergeser ' + n + ' bagian ' + arah(d) + ' tiap langkah.'
    };
  });
  serial('titik', 2, function (r) {
    var h = int(r, 0, 7), p = int(r, 0, 7), d = pick(r, [1, -1]), n = pick(r, [[1, 2], [2, 1], [1, 3], [3, 1], [1, 1], [2, 3], [3, 2]]);
    var st = function (i) { return { h: mod(h + d * n[0] * i, 8), p: mod(p - d * n[1] * i, 8) }; }, z = st(4);
    if (kali(5, st).some(function (s) { return s.h === s.p; })) return null;
    var lukis = function (s) { if (mod(s.h, 8) === mod(s.p, 8)) return null; var a = tepi(s.h), b = tepi(s.p); return adegan([B('lingkaran', a[0], a[1], 11, 'penuh'), B('lingkaran', b[0], b[1], 11, 'kosong')]); };
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.h -= d * n[0]; }, function (s) { s.p += d * n[1]; }, function (s) { s.h += d; }, function (s) { s.p -= d; }], lukis),
      bahas: 'Lacak satu titik dulu, lalu yang lain. Titik penuh bergeser ' + n[0] + ' tempat ' + arah(d) + ' di sepanjang tepi, jadi sampai di ' + TEMPAT[z.h] + '. Titik kosong bergeser ' + n[1] + ' tempat ' + arah(-d) + ', jadi sampai di ' + TEMPAT[z.p] + '.'
    };
  });
  serial('antre', 3, function (r) {
    var u = shuffle(r, TEGAK).slice(0, 6), isi = pick(r, ['penuh', 'arsir']), lama = u[int(r, 1, 3)];
    var st = function (i) { return { k: u[i + 1], b: u[i], balik: 180 }; }, z = st(4);
    var lukis = function (s) { return adegan([B(s.k, 79, 21, 14, 'kosong'), B(s.b, 36, 62, 28, isi, s.balik)]); };
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.k = lama; }, function (s) { s.b = u[3]; }, function (s) { s.balik = 0; }], lukis),
      bahas: 'Bentuk kecil di kanan atas pindah ke kiri bawah, menjadi besar, ' + BACA[isi] + ', dan terbalik. Bentuk besar yang lama hilang, lalu muncul bentuk kecil yang benar-benar baru. Jadi di kiri bawah harus ada ' + nm(z.b) + ' terbalik, dan bentuk kecilnya belum pernah muncul: ' + nm(z.k) + '.'
    };
  });
  serial('lapis', 3, function (r) {
    var u = shuffle(r, LAPIS).slice(0, 3), masuk = r() < 0.5;
    if (u.indexOf('segilima') >= 0 && u.indexOf('segienam') >= 0) return null;
    var st = function (i) { return kali(3, function (k) { return u[mod(masuk ? k + i : k - i, 3)]; }); }, z = st(4);
    var lukis = function (s) { var y = pusatY(s[0], 45); return adegan([B(s[0], 50, y, 45, 'kosong'), B(s[1], 50, y, 21, 'kosong', 0), B(s[2], 50, y, 7.5, 'penuh')]); };
    var urut = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(function (p) { return lukis(p.map(function (i) { return u[i]; })); });
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: pilihan(lukis(z), shuffle(r, urut)),
      bahas: 'Bentuk ' + (masuk ? 'paling luar pindah menjadi yang paling dalam' : 'paling dalam pindah menjadi yang paling luar') + ', sedangkan dua lainnya bergeser satu lapis. Dari luar ke dalam, gambar kelima berisi ' + z.map(nm).join(', ') + '. Isian penuh selalu di lapis terdalam.'
    };
  });
  // Segienam dengan sisi dan garis pusat yang bisa ada atau tidak. tengah: garis pusat menuju tengah sisi, bukan ke sudut.
  function rangka(sisi, jeruji, tengah) {
    var p = kali(6, function (i) { return titikLingkar(i * 60, 42); }), t = tengah ? kali(6, function (i) { return titikLingkar(i * 60 + 30, 27); }) : p;
    return adegan([sisi.map(function (i) { i = mod(i, 6); var a = p[i], b = p[(i + 1) % 6]; return { g: [a[0], a[1], b[0], b[1]] }; }), jeruji.map(function (i) { var a = t[mod(i, 6)]; return { g: [50, 50, a[0], a[1]], w: 4.4 }; }), tengah ? [B('lingkaran', 50, 50, 4, 'penuh')] : []]);
  }
  serial('lepas', 3, function (r) {
    var a = int(r, 0, 5), c = int(r, 0, 5), d = pick(r, [1, -1]), e = pick(r, [1, -1]);
    var st = function (i) { return { a: a, c: c, n: i, m: i }; }, z = st(4);
    var lukis = function (s) { var hilang = kali(s.n, function (i) { return mod(s.a + d * i, 6); }); return rangka(kali(6, function (i) { return i; }).filter(function (i) { return hilang.indexOf(i) < 0; }), kali(s.m, function (i) { return s.c + e * i; })); };
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.n = 3; }, function (s) { s.m = 3; }, function (s) { s.c += e; }, function (s) { s.a += d; }], lukis),
      bahas: 'Ada dua perubahan sekaligus. Tiap langkah satu sisi segienam hilang ' + arah(d) + ', dan satu garis dari pusat muncul ' + arah(e) + '. Di gambar kelima tersisa 2 sisi dan ada 4 garis dari pusat.'
    };
  });
  serial('geser', 3, function (r) {
    var v = shuffle(r, [1, -1, 2, 0]).slice(0, 3), a = kali(3, function () { return int(r, 0, 4); });
    var st = function (i) { return a.map(function (x, k) { return mod(x + v[k] * i, 5); }); }, z = st(4);
    var lukis = function (s) { return adegan(kali(15, function (i) { var b = Math.floor(i / 5); return { k: [7 + i % 5 * 17.2, 24 + b * 17.2, 17.2], isi: mod(s[b], 5) === i % 5 ? 'penuh' : 'kosong' }; })); };
    var sebut = function (x) { return x === 0 ? 'diam' : 'bergeser ' + Math.abs(x) + ' kotak ke ' + (x > 0 ? 'kanan' : 'kiri'); };
    return {
      gambar: lima(st, lukis), benar: lukis(z),
      salah: silang(r, z, v.map(function (x, k) { return function (s) { s[k] += x ? -x : pick(r, [1, -1]); }; }).concat(function (s) { s[1] += v[1] >= 0 ? 1 : -1; }), lukis),
      bahas: 'Tiap baris punya aturan sendiri. Baris atas ' + sebut(v[0]) + ', baris tengah ' + sebut(v[1]) + ', baris bawah ' + sebut(v[2]) + '. Kotak yang keluar di satu ujung muncul lagi di ujung lain pada baris yang sama.'
    };
  });
  serial('selang', 3, function (r) {
    var p = pick(r, [[2, [3, -1]], [1, [3, -1]], [8, [-3, 1]], [9, [-3, 1]], [1, [4, -2]], [3, [4, -2]], [9, [-4, 2]], [7, [-4, 2]], [2, [4, -1]]]), n = p[1], u = shuffle(r, KECIL).slice(0, 2), isi = pick(r, [['kosong', 'penuh'], ['penuh', 'kosong']]), j = [p[0]];
    for (var i = 0; i < 4; i++) j.push(j[i] + n[i % 2]);
    var st = function (i) { return { n: j[i], b: u[i % 2], isi: isi[Math.floor(i / 2) % 2] }; }, z = st(4);
    if (j.some(function (x) { return x < 1 || x > 9; })) return null;
    var lukis = function (s) { return tata(s.n, s.b, s.isi); }, salahN = j[3] + n[0];
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.n = salahN >= 1 && salahN <= 9 ? salahN : z.n > 1 ? z.n - 1 : z.n + 1; }, function (s) { s.b = u[1]; }, function (s) { s.isi = isi[1]; }], lukis),
      bahas: 'Jumlahnya ' + j.slice(0, 4).join(', ') + ', jadi selisihnya bergantian ' + n.map(function (x) { return x > 0 ? '+' + x : '−' + -x; }).join(' dan ') + '. Berikutnya ' + j[4] + '. Bentuk berganti tiap gambar (' + u.map(nm).join(', ') + '), sedangkan isian berganti tiap dua gambar, jadi gambar kelima ' + BACA[z.isi] + '.'
    };
  });
  serial('progresif', 4, function (r) {
    var a = int(r, 0, 7), b = int(r, 0, 7), d = pick(r, [1, -1]), n = pick(r, [0, 0, 1, 2, 3]), maju = [0, 1, 3, 6, 10]; // n = 0: lingkar dalam juga makin jauh
    var st = function (i) { return { a: a + d * maju[i], b: b - d * (n ? n * i : maju[i]) }; }, z = st(4);
    var lukis = function (s) { return adegan([bagian(s.a, 44, 'penuh', 27), bagian(s.b, 27, 'penuh'), jari(0, 44), lingkar(44), { b: 'lingkaran', x: 50, y: 50, r: 27, isi: 'kosong', w: 3 }]); };
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.a -= d; }, function (s) { s.b += d; }, function (s) { s.a += d; }, function (s) { s.b -= d; }], lukis),
      bahas: 'Bagian penuh di lingkar luar maju 1, 2, 3, lalu 4 tempat ' + arah(d) + '. Di lingkar dalam, bagian penuh ' + (n ? 'selalu maju ' + n + ' tempat' : 'juga maju 1, 2, 3, lalu 4 tempat, tetapi') + ' ' + arah(-d) + '. Catat langkahnya seperti deret angka supaya tidak salah hitung.'
    };
  });
  serial('busur', 4, function (r) {
    var b = pick(r, ['segitiga', 'setengah', 'tetes', 'panah']), warnaSaja = r() < 0.35, kanan = r() < 0.5, awal = kali(5, function () { return int(r, 0, 1); }), langkah = kanan ? [0, 1, 2, 3] : [3, 2, 1, 0], f = [awal];
    for (var i = 0; i < 4; i++) f.push(f[i].map(function (x, k) { return k === langkah[i] || k === langkah[i] + 1 ? 1 - x : x; }));
    var lukis = function (s) { return adegan(s.map(function (x, k) { return warnaSaja ? B('lingkaran', 14 + 18 * k, 50, 8, x ? 'penuh' : 'kosong') : B(b, 14 + 18 * k, 50, 9, 'penuh', x ? 180 : 0); })); };
    var balik = function (k) { return function (s) { s[k] = 1 - s[k]; }; }, u = langkah[3];
    return {
      gambar: f.slice(0, 4).map(lukis), benar: lukis(f[4]), salah: silang(r, f[4], [balik(u), balik(u + 1), balik(kanan ? 0 : 4), balik(2)], lukis),
      bahas: 'Bandingkan dua gambar yang berdekatan. Tiap langkah, dua ' + (warnaSaja ? 'lingkaran' : nm(b)) + ' bersebelahan ' + (warnaSaja ? 'bertukar isian (kosong menjadi penuh, penuh menjadi kosong)' : 'dibalik') + ', dan pasangannya bergeser satu ke ' + (kanan ? 'kanan' : 'kiri') + '. Langkah terakhir mengenai dua yang paling ' + (kanan ? 'kanan' : 'kiri') + '.'
    };
  });
  serial('cermin', 3, function (r) {
    var b = pick(r, KIRAL), kk = r() < 0.5, a = pick(r, [90, -90, 180]), o = [pick(r, DELAPAN)], isi = shuffle(r, ISI), cermin = kk ? cerminKK : cerminAB;
    for (var i = 0; i < 4; i++) o.push(i % 2 ? putarO(o[i], a) : cermin(o[i]));
    // Cermin lalu putar dua kali selalu kembali ke arah semula, jadi isiannya dibuat berulang tiap tiga gambar
    var st = function (i) { return { o: o[i], isi: isi[i % 3] }; }, lukis = function (s) { return adegan([B(b, 50, 50, 38, s.isi, s.o.rot, s.o.c)]); };
    return {
      gambar: lima(st, lukis), benar: lukis(st(4)),
      salah: silang(r, st(4), [function (s) { s.o = cermin(o[3]); }, function (s) { s.o = a === 180 ? putarO(o[3], 90) : putarO(o[3], -a); }, function (s) { s.isi = isi[0]; }], lukis),
      bahas: 'Dua perubahan bergantian: dicerminkan ' + (kk ? 'kiri–kanan' : 'atas–bawah') + ', lalu diputar ' + Math.abs(a) + '°' + (a === 180 ? '' : ' ' + arah(a)) + '. Langkah berikutnya adalah putaran, jadi putar gambar keempat ' + Math.abs(a) + '°' + (a === 180 ? '' : ' ' + arah(a)) + '. Isiannya berulang tiap tiga gambar: ' + isi.map(function (x) { return BACA[x]; }).join(', ') + ', jadi gambar kelima ' + BACA[isi[1]] + '.'
    };
  });
  serial('tiga', 4, function (r) {
    var b = pick(r, ['panah', 'tetes', 'jamur', 'bendera']), p = int(r, 0, 7), n = pick(r, [1, -1, 3, -3]), a = pick(r, [0, 45, 90, 135, 180, 225, 270, 315]), q = pick(r, [45, -45, 90, -90, 135, -135]), isi = shuffle(r, ISI);
    var st = function (i) { return { p: p + n * i, a: a + q * i, isi: isi[i % 3] }; }, z = st(4);
    var lukis = function (s) { var t = tepi(s.p, 13); return adegan([B(b, 50, 50, 24, s.isi, s.a), B('lingkaran', t[0], t[1], 8, 'penuh')]); };
    return {
      gambar: lima(st, lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.p -= n; }, function (s) { s.a -= q; }, function (s) { s.isi = isi[2]; }], lukis),
      bahas: 'Ada tiga hal yang berjalan sendiri-sendiri. Titik menyusuri tepi ' + Math.abs(n) + ' tempat ' + arah(n) + '. ' + Nm(b) + ' di tengah berputar ' + Math.abs(q) + '° ' + arah(q) + '. Isiannya berulang ' + isi.map(function (x) { return BACA[x]; }).join(', ') + ', jadi gambar kelima ' + BACA[z.isi] + '.'
    };
  });

  /* ====================== ANALOGI ====================== */
  analogi('putar', 1, function (r) {
    var u = shuffle(r, ARAH), d = pick(r, SUDUT), a = int(r, 0, 7) * 45, c = int(r, 0, 7) * 45, isi = shuffle(r, ISI), z = c + d;
    if (a === c || mirip(a, d)) return null;
    var lukis = function (k) { return function (x) { return adegan([B(u[k], 50, 50, 36, isi[k], x)]); }; }, L = lukis(1);
    return {
      gambar: [lukis(0)(a), lukis(0)(a + d), L(c)], benar: L(z), salah: pilihan(L(z), [c - d].concat(shuffle(r, [c, c + 180, c + 90, c - 90, c + 45, c - 45])).map(L)),
      bahas: 'Hanya arahnya yang berubah: ' + nm(u[0]) + ' berputar ' + putaran(d) + '. Putar ' + nm(u[1]) + ' dengan sudut dan arah yang sama. Isiannya tetap.'
    };
  });
  analogi('tambah', 1, function (r) {
    var u = shuffle(r, KECIL), d = pick(r, [1, 2, -1, -2]), nA = int(r, 1, 8), nC = int(r, 1, 8), isi = pick(r, ['kosong', 'penuh']), z = { b: u[1], n: nC + d };
    if (nA === nC || nA + d < 1 || nA + d > 9 || z.n < 1 || z.n > 9) return null;
    // 1 menjadi 2 juga bisa dibaca "dikali dua", jadi hasil perkaliannya tidak boleh ada di pilihan
    var lainN = shuffle(r, [z.n + 1, z.n - 1, z.n + 2, z.n - 2]).filter(function (n) { return n >= 1 && n <= 9 && n !== nC && n * nA !== nC * (nA + d); })[0], lukis = function (s) { return tata(s.n, s.b, isi); };
    if (!lainN) return null;
    return {
      gambar: [{ b: u[0], n: nA }, { b: u[0], n: nA + d }, { b: u[1], n: nC }].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.n = nC; }, function (s) { s.n = lainN; }, function (s) { s.b = u[0]; }], lukis),
      bahas: 'Hanya jumlahnya yang berubah: ' + nA + ' menjadi ' + (nA + d) + ', berarti ' + (d > 0 ? 'bertambah ' : 'berkurang ') + Math.abs(d) + '. Gambar ketiga berisi ' + nC + ' ' + nm(u[1]) + ', jadi jawabannya ' + z.n + ' ' + nm(u[1]) + '.'
    };
  });
  analogi('segi', 1, function (r) {
    var d = pick(r, [1, -1]), n = shuffle(r, d > 0 ? [3, 4, 5] : [4, 5, 6]), p = pick(r, ISI), q = pick(r, ISI), z = { n: n[1] + d, isi: q }, lukis = function (s) { return adegan([B(SISI[s.n], 50, pusatY(SISI[s.n], 38), 38, s.isi)]); };
    return {
      gambar: [{ n: n[0], isi: p }, { n: n[0] + d, isi: p }, { n: n[1], isi: q }].map(lukis), benar: lukis(z),
      salah: silang(r, z, [function (s) { s.n = n[1]; }, function (s) { s.n = [3, 4, 5, 6].filter(function (x) { return x !== z.n && x !== n[1]; })[d > 0 ? 0 : 1]; }, function (s) { s.isi = p === q ? lain(r, ISI, q) : p; }], lukis),
      bahas: 'Hitung sisinya: ' + n[0] + ' menjadi ' + (n[0] + d) + ', berarti ' + (d > 0 ? 'bertambah' : 'berkurang') + ' satu. ' + Nm(SISI[n[1]]) + ' punya ' + n[1] + ' sisi, jadi berubah menjadi ' + nm(SISI[z.n]) + ' dengan ' + z.n + ' sisi. Isiannya tidak berubah, jadi tetap ' + BACA[q] + '.'
    };
  });
  analogi('panah', 3, function (r) {
    var d = pick(r, SUDUT), e = pick(r, [1, 2, -1, -2]), isi = shuffle(r, ISI), A = { a: int(r, 0, 7) * 45, n: int(r, 1, 5), isi: isi[0] }, C = { a: int(r, 0, 7) * 45, n: int(r, 1, 5), isi: isi[0] };
    var ubah = function (s) { return { a: m360(s.a + d), n: s.n + e, isi: isi[1] }; }, z = ubah(C), B1 = ubah(A);
    if (A.a === C.a || A.n === C.n || B1.n < 1 || B1.n > 5 || z.n < 1 || z.n > 5 || mirip(A.a, d)) return null;
    return {
      gambar: [A, B1, C].map(panahTitik), benar: panahTitik(z), salah: silang(r, z, [function (s) { s.a = m360(C.a - d); }, function (s) { s.n = C.n; }, function (s) { s.isi = isi[0]; }], panahTitik),
      bahas: 'Ada tiga perubahan sekaligus: panah berputar ' + putaran(d) + ', isiannya berubah dari ' + BACA[isi[0]] + ' menjadi ' + BACA[isi[1]] + ', dan titiknya ' + (e > 0 ? 'bertambah ' : 'berkurang ') + Math.abs(e) + '. Pada gambar ketiga, ' + C.n + ' titik menjadi ' + z.n + '.'
    };
  });
  analogi('bingkai', 4, function (r) {
    var a = shuffle(r, LAPIS).slice(0, 2), c = shuffle(r, LAPIS).slice(0, 2), n = pick(r, [1, -1, 2]), g = pick(r, [0, 1]), pA = int(r, 0, 3), pC = int(r, 0, 3), pasang = function (x) { return x.indexOf('segilima') >= 0 && x.indexOf('segienam') >= 0; };
    if (sama(a.slice().sort(), c.slice().sort()) || pasang(a) || pasang(c) || pA === pC) return null;
    var S = [[11, 11], [89, 11], [89, 89], [11, 89]], SUDUTNYA = ['kiri atas', 'kanan atas', 'kanan bawah', 'kiri bawah'];
    var lukis = function (s) { var y = pusatY(s.l, 34), t = S[mod(s.p, 4)]; return adegan([B(s.l, 50, y, 34, s.g ? 'penuh' : 'kosong'), B(s.d, 50, y, 14, s.g ? 'terang' : 'penuh'), B('lingkaran', t[0], t[1], 6, 'penuh')]); };
    var ubah = function (s) { return { l: s.d, d: s.l, g: 1 - s.g, p: mod(s.p + n, 4) }; }, A = { l: a[0], d: a[1], g: g, p: pA }, C = { l: c[0], d: c[1], g: g, p: pC }, z = ubah(C);
    // Titik yang pindah satu sudut juga bisa dibaca "dicerminkan", jadi letak hasil cerminnya tidak ditawarkan di pilihan
    var salahP = n === 2 ? pC + pick(r, [1, 3]) : pC + pick(r, [0, 2]);
    return {
      gambar: [A, ubah(A), C].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.l = c[0]; s.d = c[1]; }, function (s) { s.g = g; }, function (s) { s.p = salahP; }], lukis),
      bahas: 'Ada tiga perubahan. Bentuk luar dan dalam bertukar, jadi ' + nm(c[1]) + ' pindah ke luar dan ' + nm(c[0]) + ' ke dalam. Warnanya dibalik: bagian luar yang ' + (g ? 'penuh menjadi kosong' : 'kosong menjadi penuh') + ', dan bentuk dalamnya kebalikannya. Titik di sudut pindah '
        + (n === 2 ? 'ke sudut seberangnya' : 'satu sudut ' + arah(n)) + ', jadi sekarang di ' + SUDUTNYA[z.p] + '.'
    };
  });
  analogi('balik', 2, function (r) {
    var u = shuffle(r, ['segitiga', 'persegi', 'segilima', 'lingkaran', 'segienam']), gelap = r() < 0.5, d = pick(r, [1, 2, -1]), nA = int(r, 1, 5), nC = int(r, 1, 5);
    if (nA === nC || nA + d < 1 || nA + d > 5 || nC + d < 1 || nC + d > 5) return null;
    var lukis = function (s) { var y = pusatY(s.b, 44); return adegan([B(s.b, 50, y, 44, s.g ? 'penuh' : 'kosong'), TITIK[s.n].map(function (t) { return B('lingkaran', 50 + t[0], y + t[1], 4.6, s.g ? 'terang' : 'penuh'); })]); };
    var A = { b: u[0], g: gelap, n: nA }, C = { b: u[1], g: gelap, n: nC }, ubah = function (s) { return { b: s.b, g: !s.g, n: s.n + d }; }, z = ubah(C);
    return {
      gambar: [A, ubah(A), C].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.g = gelap; }, function (s) { s.n = nC; }, function (s) { s.b = u[0]; }], lukis),
      bahas: 'Bentuknya tetap, isiannya dibalik (' + (gelap ? 'penuh menjadi kosong' : 'kosong menjadi penuh') + '), dan titiknya ' + (d > 0 ? 'bertambah ' : 'berkurang ') + Math.abs(d) + '. Jadi jawabannya ' + nm(C.b) + ' yang ' + (z.g ? 'terisi penuh' : 'kosong') + ' dengan ' + z.n + ' titik.'
    };
  });
  analogi('luardalam', 3, function (r) {
    var a = shuffle(r, LAPIS).slice(0, 2), c = shuffle(r, LAPIS).slice(0, 2), pasang = function (x) { return x.indexOf('segilima') >= 0 && x.indexOf('segienam') >= 0; };
    if (sama(a.slice().sort(), c.slice().sort()) || pasang(a) || pasang(c)) return null;
    var z = { l: c[1], d: c[0], isi: 'penuh' }, lukis = function (s) { return duaLapis(s.l, s.d, 'kosong', s.isi); };
    return {
      gambar: [{ l: a[0], d: a[1], isi: 'penuh' }, { l: a[1], d: a[0], isi: 'penuh' }, { l: c[0], d: c[1], isi: 'penuh' }].map(lukis), benar: lukis(z),
      salah: silang(r, z, [function (s) { s.l = c[0]; }, function (s) { s.d = c[1]; }, function (s) { s.isi = 'kosong'; }], lukis),
      bahas: 'Bentuk luar dan bentuk dalam bertukar tempat, tetapi isiannya tetap mengikuti tempat: yang luar kosong, yang dalam penuh. Jadi ' + nm(c[1]) + ' pindah ke luar dan ' + nm(c[0]) + ' pindah ke dalam.'
    };
  });
  analogi('cermin', 2, function (r) {
    var u = shuffle(r, KIRAL), isi = shuffle(r, ISI), kk = r() < 0.5, f = kk ? cerminKK : cerminAB, A = pick(r, DELAPAN), C = pick(r, DELAPAN);
    var lukis = function (b, i) { return function (s) { return adegan([B(b, 50, 50, 38, i, s.rot, s.c)]); }; }, a = lukis(u[0], isi[0]), c = lukis(u[1], isi[1]), z = f(C);
    return {
      gambar: [a(A), a(f(A)), c(C)], benar: c(z), salah: pilihan(c(z), shuffle(r, [putarO(C, 180), putarO(C, 90), putarO(C, -90), (kk ? cerminAB : cerminKK)(C)]).map(c)),
      bahas: 'Gambar pertama dicerminkan ' + (kk ? 'kiri–kanan' : 'atas–bawah') + ', bukan diputar. Cara membedakannya: hasil putaran masih bisa ditumpuk pas dengan gambar asal kalau diputar balik, sedangkan hasil cermin tidak bisa. Terapkan cermin yang sama pada ' + nm(u[1]) + '.'
    };
  });
  analogi('sisi', 2, function (r) {
    var n = pick(r, [[1, 1], [-1, -1], [1, -1], [-1, 1]]), isi = pick(r, ['penuh', 'arsir']), acakSisi = function () { return { l: int(r, 3, 6), d: int(r, 3, 6), isi: isi }; }, A = acakSisi(), C = acakSisi();
    var ubah = function (s) { return { l: s.l + n[0], d: s.d + n[1], isi: s.isi }; }, B1 = ubah(A), z = ubah(C), lukis = function (s) { return SISI[s.l] && SISI[s.d] ? duaLapis(SISI[s.l], SISI[s.d], 'kosong', s.isi) : null; };
    // Persegi berisi segitiga menjadi segitiga berisi persegi lebih wajar dibaca "bertukar", jadi contoh seperti itu tidak dipakai
    if (!lukis(B1) || !lukis(z) || A.l === C.l || A.d === C.d || (B1.l === A.d && B1.d === A.l)) return null;
    var sebut = function (x) { return x > 0 ? 'bertambah satu sisi' : 'berkurang satu sisi'; };
    return {
      gambar: [A, B1, C].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.l = C.l; }, function (s) { s.d = C.d; }, function (s) { s.isi = 'kosong'; }], lukis),
      bahas: 'Hitung sisinya. Bentuk luar ' + sebut(n[0]) + ' (' + A.l + ' menjadi ' + B1.l + '), bentuk dalam ' + sebut(n[1]) + ' (' + A.d + ' menjadi ' + B1.d + '). Pada gambar ketiga, sisi luar ' + C.l + ' menjadi ' + z.l + ' dan sisi dalam ' + C.d + ' menjadi ' + z.d + ', jadi ' + nm(SISI[z.l]) + ' berisi ' + nm(SISI[z.d]) + '.'
    };
  });
  // Tiga media untuk pola isi/kosong: lingkaran delapan bagian, kisi 3×3, dan enam lingkaran
  var MEDIA = {
    juring: [8, function (s) { return adegan([s.map(function (x, i) { return x ? bagian(i, 43, 'penuh') : null; }).filter(Boolean), jari(0, 43), lingkar(43)]); }],
    kisi: [9, function (s) { return adegan(s.map(function (x, i) { return { k: [9.5 + i % 3 * 27, 9.5 + Math.floor(i / 3) * 27, 27], isi: x ? 'penuh' : 'kosong' }; })); }],
    titik: [6, function (s) { return adegan(s.map(function (x, i) { return B('lingkaran', 20 + i % 3 * 30, i < 3 ? 33 : 67, 12, x ? 'penuh' : 'kosong'); })); }]
  };
  // Apakah b bisa didapat dari a hanya dengan memutar, mencerminkan, atau menggeser seluruh polanya?
  function bergerak(a, b) {
    var n = a.length, k = n === 9 ? 3 : n === 6 ? 2 : 0, f = [];
    if (n === 8) kali(8, function (g) { f.push(function (i) { return mod(i + g, 8); }, function (i) { return mod(g - i, 8); }); });
    else {
      f.push(function (i) { return n - 1 - i; }, function (i) { return Math.floor(i / 3) * 3 + 2 - i % 3; }, function (i) { return (k - 1 - Math.floor(i / 3)) * 3 + i % 3; }, function (i) { return Math.floor(i / 3) * 3 + (i + 1) % 3; }, function (i) { return Math.floor(i / 3) * 3 + (i + 2) % 3; }, function (i) { return (i + 3) % n; }, function (i) { return (i + n - 3) % n; });
      if (n === 9) f.push(function (i) { return (2 - i % 3) * 3 + Math.floor(i / 3); }, function (i) { return i % 3 * 3 + 2 - Math.floor(i / 3); });
    }
    return f.some(function (g) { return b.every(function (x, i) { return x === a[g(i)]; }); });
  }
  function acakIsi(r, n, kecil, besar) { var k = int(r, kecil, besar), a = shuffle(r, kali(n, function (i) { return i; })).slice(0, k); return kali(n, function (i) { return a.indexOf(i) >= 0 ? 1 : 0; }); }
  analogi('negatif', 1, function (r) {
    var m = shuffle(r, ['juring', 'kisi', 'titik']), a = MEDIA[m[0]], c = MEDIA[m[1]], A = acakIsi(r, a[0], 2, a[0] - 2), C = acakIsi(r, c[0], 2, c[0] - 2), balik = function (s) { return s.map(function (x) { return 1 - x; }); }, z = balik(C);
    if (bergerak(A, balik(A))) return null;
    return {
      gambar: [a[1](A), a[1](balik(A)), c[1](C)], benar: c[1](z), salah: silang(r, z, balikPetak(r, z, C), c[1]),
      bahas: 'Isian dibalik seperti negatif foto: bagian kosong menjadi penuh dan bagian penuh menjadi kosong, tanpa ada yang bergeser. Gambar ketiga punya ' + C.filter(Boolean).length + ' bagian penuh dari ' + c[0] + ', jadi jawabannya punya ' + z.filter(Boolean).length + ' dan letaknya saling melengkapi.'
    };
  });
  analogi('tukar', 2, function (r) {
    var u = shuffle(r, ['segitiga', 'persegi', 'lingkaran', 'bintang', 'hati', 'segilima', 'palang', 'belahketupat']), n = shuffle(r, [2, 3]);
    var lukis = function (s) { return adegan([B(s.a, 50, 27, 21, 'kosong'), kali(s.n, function (i) { return B(s.b, 50 + (i - (s.n - 1) / 2) * 30, 77, 11.5, s.isi); })]); };
    var A = { a: u[0], b: u[1], n: n[0], isi: 'penuh' }, C = { a: u[2], b: u[3], n: n[1], isi: 'penuh' }, ubah = function (s) { return { a: s.b, b: s.a, n: s.n, isi: s.isi }; }, z = ubah(C);
    return {
      gambar: [A, ubah(A), C].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.a = C.a; }, function (s) { s.b = C.b; }, function (s) { s.isi = 'kosong'; }, function (s) { s.n = n[0]; }], lukis),
      bahas: 'Bentuk atas dan bentuk bawah bertukar jenis. Ukuran, jumlah, dan isiannya tetap mengikuti tempat: satu besar kosong di atas, ' + C.n + ' kecil penuh di bawah. Jadi ' + nm(C.b) + ' di atas dan ' + nm(C.a) + ' di bawah.'
    };
  });
  analogi('pecah', 3, function (r) {
    var u = shuffle(r, ['segitiga', 'tetes', 'hati', 'panah', 'setengah', 'jamur', 'trapesium']), n = pick(r, [2, 3]), a = pick(r, [180, 90, -90]), isi = shuffle(r, ISI);
    var T = { 1: [[50, 50]], 2: [[28, 50], [72, 50]], 3: [[50, 27], [27, 72], [73, 72]] };
    var lukis = function (s) { return adegan(T[s.n].map(function (t) { return B(s.b, t[0], t[1], s.n === 1 ? 36 : 18, s.isi, s.a); })); };
    var awal = function (b) { return { b: b, n: 1, a: 0, isi: isi[0] }; }, ubah = function (s) { return { b: s.b, n: n, a: a, isi: isi[1] }; }, z = ubah(awal(u[1]));
    return {
      gambar: [lukis(awal(u[0])), lukis(ubah(awal(u[0]))), lukis(awal(u[1]))], benar: lukis(z),
      salah: silang(r, z, [function (s) { s.n = 5 - n; }, function (s) { s.a = a === 180 ? 0 : -a; }, function (s) { s.isi = isi[0]; }], lukis),
      bahas: 'Satu bentuk besar pecah menjadi ' + n + ' bentuk kecil yang sama. Tiap pecahannya diputar ' + Math.abs(a) + '°' + (a === 180 ? '' : ' ' + arah(a)) + ' dan isiannya berubah dari ' + BACA[isi[0]] + ' menjadi ' + BACA[isi[1]] + '.'
    };
  });
  // Gerak pada kisi 3×3. Nilai baru di petak i diambil dari petak asal.
  var GERAK = {
    'diputar 90° searah jarum jam': function (b, k) { return (2 - k) * 3 + b; }, 'diputar 90° berlawanan arah jarum jam': function (b, k) { return k * 3 + 2 - b; }, 'diputar 180°': function (b, k) { return (2 - b) * 3 + 2 - k; },
    'dicerminkan kiri–kanan': function (b, k) { return b * 3 + 2 - k; }, 'dicerminkan atas–bawah': function (b, k) { return (2 - b) * 3 + k; },
    'digeser satu petak ke kanan': function (b, k) { return b * 3 + (k + 2) % 3; }, 'digeser satu petak ke bawah': function (b, k) { return (b + 2) % 3 * 3 + k; }
  };
  function gerak(nama, s) { return s.map(function (_, i) { return s[GERAK[nama](Math.floor(i / 3), i % 3)]; }); }
  analogi('pola', 2, function (r) {
    var semua = Object.keys(GERAK), g = pick(r, semua), A = acakIsi(r, 9, 3, 4), C = acakIsi(r, 9, 3, 4), hasil = function (s) { return semua.map(function (n) { return gerak(n, s).join(''); }).concat(['digeser satu petak ke kanan', 'digeser satu petak ke bawah'].map(function (n) { return gerak(n, gerak(n, s)).join(''); })); };
    var beda = function (s) { var h = hasil(s).concat(s.join('')); return h.every(function (x, i) { return h.indexOf(x) === i; }); };
    if (!beda(A) || !beda(C) || A.join('') === C.join('')) return null;
    var lukis = MEDIA.kisi[1], z = gerak(g, C);
    return {
      gambar: [A, gerak(g, A), C].map(lukis), benar: lukis(z), salah: pilihan(lukis(z), shuffle(r, semua).map(function (n) { return lukis(gerak(n, C)); })),
      bahas: 'Seluruh pola ' + g + '. Ikuti satu petak yang mudah dikenali dulu, lalu cocokkan sisanya.' + (/geser/.test(g) ? ' Petak yang keluar di satu sisi muncul lagi di sisi seberangnya.' : '')
    };
  });
  analogi('gabung', 3, function (r) {
    var a = shuffle(r, LAPIS).slice(0, 2), c = shuffle(r, LAPIS).slice(0, 2), kiriLuar = r() < 0.5, isi = pick(r, ['penuh', 'arsir']), pasang = function (x) { return x.indexOf('segilima') >= 0 && x.indexOf('segienam') >= 0; };
    if (pasang(a) || pasang(c) || a[0] === c[0] || a[1] === c[1]) return null;
    var dua = function (x) { return adegan([B(x[0], 26, 50, 20, 'kosong'), B(x[1], 74, 50, 20, 'kosong')]); }, satu = function (s) { return duaLapis(s.l, s.d, 'kosong', s.isi); };
    var jadi = function (x) { return { l: x[kiriLuar ? 0 : 1], d: x[kiriLuar ? 1 : 0], isi: isi }; }, z = jadi(c);
    return {
      gambar: [dua(a), satu(jadi(a)), dua(c)], benar: satu(z), salah: silang(r, z, [function (s) { s.l = z.d; }, function (s) { s.d = z.l; }, function (s) { s.isi = 'kosong'; }], satu),
      bahas: 'Dua bentuk digabung. Yang ' + (kiriLuar ? 'kiri' : 'kanan') + ' membesar menjadi bentuk luar, yang ' + (kiriLuar ? 'kanan' : 'kiri') + ' mengecil masuk ke dalam dan menjadi ' + BACA[isi] + '. Hasilnya ' + nm(z.l) + ' berisi ' + nm(z.d) + '.'
    };
  });
  analogi('ukuran', 3, function (r) {
    var u = shuffle(r, ['segitiga', 'persegi', 'lingkaran', 'bintang', 'hati', 'segienam', 'palang', 'belahketupat']), miring = r() < 0.5;
    var lukis = function (s) { return adegan([B(s.a, 30, miring ? 70 : 30, s.besar ? 24 : 12, s.gelap ? 'penuh' : 'kosong'), B(s.b, 70, miring ? 30 : 70, s.besar ? 12 : 24, s.gelap ? 'kosong' : 'penuh')]); };
    var A = { a: u[0], b: u[1], besar: r() < 0.5, gelap: r() < 0.5 }, C = { a: u[2], b: u[3], besar: r() < 0.5, gelap: r() < 0.5 }, ubah = function (s) { return { a: s.a, b: s.b, besar: !s.besar, gelap: !s.gelap }; }, z = ubah(C);
    if (A.besar === C.besar && A.gelap === C.gelap) return null;
    return {
      gambar: [A, ubah(A), C].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.besar = !s.besar; }, function (s) { s.gelap = !s.gelap; }, function (s) { var t = s.a; s.a = s.b; s.b = t; }], lukis),
      bahas: 'Kedua bentuk tetap di tempatnya, tetapi ukuran dan isiannya bertukar. Yang besar mengecil, yang kecil membesar. Yang penuh menjadi kosong, yang kosong menjadi penuh. Jadi ' + nm(z.besar ? z.a : z.b) + ' sekarang besar dan ' + BACA[z.besar === z.gelap ? 'penuh' : 'kosong'] + '.'
    };
  });
  analogi('kait', 4, function (r) {
    var u = shuffle(r, KIRAL.filter(function (b) { return b !== 'huruff'; })), tegak = [{ rot: 0, c: 0 }, { rot: 0, c: 1 }, { rot: 180, c: 0 }, { rot: 180, c: 1 }], isi = shuffle(r, ['kosong', 'penuh']);
    var satu = function (b, y, j, i, o) { var e = B(b, 50, y, j, i, o.rot, o.c); e.w = 3; return e; };
    var lukis = function (s) { return adegan([satu(s.a, 21, 17, s.ia, s.oa), satu(s.b, 70, 26, s.ib, s.ob)]); };
    var awal = function (a, b) { return { a: a, oa: pick(r, tegak), ia: isi[0], b: b, ob: pick(r, tegak), ib: isi[0] }; };
    var ubah = function (s) { return { a: s.b, oa: putarO(s.ob, 180), ia: isi[0], b: s.a, ob: cerminKK(s.oa), ib: isi[1] }; };
    var A = awal(u[0], u[1]), C = awal(u[2], u[3]), z = ubah(C);
    return {
      gambar: [A, ubah(A), C].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.ob = putarO(C.oa, 180); }, function (s) { s.oa = cerminKK(C.ob); }, function (s) { s.ib = isi[0]; }], lukis),
      bahas: 'Lacak satu bentuk dulu. Bentuk atas pindah ke bawah, membesar, dicerminkan kiri–kanan, dan isiannya berubah dari ' + BACA[isi[0]] + ' menjadi ' + BACA[isi[1]] + '. Bentuk bawah pindah ke atas, mengecil, dan diputar 180° (bukan dicerminkan), dengan isian tetap.'
    };
  });
  analogi('daun', 3, function (r) {
    var p = pick(r, [45, 90, 135]), q = pick(r, [45, 90, 135]), d = pick(r, [1, -1]), isi = pick(r, ['penuh', 'arsir']), acakDaun = function () { return { a: int(r, 0, 7) * 45, b: int(r, 0, 7) * 45, tukar: 0 }; };
    var ubah = function (s) { return { a: m360(s.a + d * p), b: m360(s.b - d * q), tukar: 0 }; }, A = acakDaun(), C = acakDaun(), z = ubah(C);
    if ([A, ubah(A), C, z].some(function (s) { return s.a === s.b; }) || m360(A.a - C.a) === m360(A.b - C.b)) return null;
    // Dua daun yang hasil putarannya sama dengan hasil cermin bisa dibaca dua cara
    if (mirip(A.a, d * p) && mirip(A.b, -d * q)) return null;
    var lukis = function (s) { return m360(s.a) === m360(s.b) ? null : adegan([B('daun', 50, 50, 44, s.tukar ? 'kosong' : isi, s.a), B('daun', 50, 50, 44, s.tukar ? isi : 'kosong', s.b), B('lingkaran', 50, 50, 4, 'penuh')]); };
    return {
      gambar: [A, ubah(A), C].map(lukis), benar: lukis(z),
      salah: silang(r, z, [function (s) { s.a = m360(C.a - d * p); }, function (s) { s.b = m360(C.b + d * q); }, function (s) { s.tukar = 1; }], lukis),
      bahas: 'Kedua daun berputar ke arah yang berlawanan. Daun yang ' + BACA[isi] + ' berputar ' + p + '° ' + arah(d) + ', daun kosong berputar ' + q + '° ' + arah(-d) + '. Hitung satu per satu dari gambar ketiga.'
    };
  });
  analogi('tiga', 4, function (r) {
    var T = [[50, 24], [76, 72], [24, 72]], g = pick(r, [1, 2]), h = pick(r, [0, 3 - g]), putar = function (a, n) { return a.map(function (_, i) { return a[mod(i - n, 3)]; }); };
    var lukis = function (s) { return adegan(s.b.map(function (b, i) { return B(b, T[i][0], T[i][1], 19, s.f[i]); })); };
    var u = shuffle(r, SEDERHANA), A = { b: u.slice(0, 3), f: shuffle(r, ISI) }, C = { b: u.slice(3, 6), f: shuffle(r, ISI) }, ubah = function (s) { return { b: putar(s.b, g), f: putar(s.f, h) }; }, z = ubah(C);
    // Kalau urutan isian gambar ketiga berlawanan dengan gambar pertama, "isian pindah tempat" dan "kosong menjadi penuh, dan seterusnya" memberi jawaban berbeda
    if (h && ![0, 1, 2].some(function (n) { return sama(putar(A.f, n), C.f); })) return null;
    return {
      gambar: [A, ubah(A), C].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.b = C.b; }, function (s) { s.b = putar(C.b, 3 - g); }, function (s) { s.f = putar(C.f, g); }, function (s) { s.f = putar(C.f, h ? 0 : 3 - g); }], lukis),
      bahas: 'Bentuk dan isian bergerak sendiri-sendiri. Bentuk pindah satu tempat ' + arah(g === 1 ? 1 : -1) + ', sedangkan isian ' + (h ? 'pindah satu tempat ' + arah(h === 1 ? 1 : -1) : 'tetap di tempatnya') + '. Hasilnya: ' + z.b.map(function (b, i) { return nm(b) + ' ' + BACA[z.f[i]] + ' di ' + ['atas', 'kanan bawah', 'kiri bawah'][i]; }).join(', ') + '.'
    };
  });
  analogi('rangka', 4, function (r) {
    var acakSet = function () { return { s: acakIsi(r, 6, 2, 4), j: acakIsi(r, 6, 2, 4) }; }, A = acakSet(), C = acakSet(), ubah = function (s) { return { s: s.j, j: s.s }; }, z = ubah(C);
    var geser = function (a, n) { return a.map(function (_, i) { return a[mod(i - n, 6)]; }); };
    // Pastikan perubahannya tidak bisa dibaca sebagai putaran biasa
    var kode = function (s) { return s.s.join('') + s.j.join(''); }, putaran = function (s) { return kali(6, function (n) { return kode({ s: geser(s.s, n), j: geser(s.j, n) }); }); };
    if (putaran(A).indexOf(kode(ubah(A))) >= 0 || sama(A.s, A.j) || sama(C.s, C.j)) return null;
    var lukis = function (s) { var ada = function (a) { return kali(6, function (i) { return i; }).filter(function (i) { return a[i]; }); }; return rangka(ada(s.s), ada(s.j), true); };
    return {
      gambar: [A, ubah(A), C].map(lukis), benar: lukis(z), salah: silang(r, z, [function (s) { s.s = geser(z.s, 1); }, function (s) { s.j = geser(z.j, 1); }, function (s) { s.s = C.s; }, function (s) { s.j = C.j; }], lukis),
      bahas: 'Garis di tepi dan garis dari pusat bertukar peran. Tiap sisi berubah menjadi garis pusat yang menghadap sisi itu, dan tiap garis pusat berubah menjadi sisi di depannya. Gambar ketiga punya ' + C.s.filter(Boolean).length + ' sisi dan ' + C.j.filter(Boolean).length + ' garis pusat, jadi jawabannya punya ' + z.s.filter(Boolean).length + ' sisi dan ' + z.j.filter(Boolean).length + ' garis pusat.'
    };
  });

  /* ====================== MATRIKS 3×3 ====================== */
  // Pengubah untuk silang(): tiap sifat punya satu nilai salah yang tetap, jadi ciri yang benar tidak selalu paling sering muncul di pilihan
  function setel(o) { return Object.keys(o).map(function (k) { return function (s) { s[k] = o[k]; }; }); }
  function kisi9(f) { return kali(9, function (i) { return f(Math.floor(i / 3), i % 3); }); }
  // ubah: daftar fungsi pengubah untuk silang(), atau langsung daftar gambar pengecoh
  function matriksDari(r, st, n, lukis, ubah, bahas) { return { sel: st.map(lukis), kosong: n, benar: lukis(st[n]), salah: typeof ubah[0] === 'function' ? silang(r, st[n], ubah, lukis) : ubah, bahas: bahas }; }
  var URUT = ['pertama', 'kedua', 'ketiga'];
  function letak(n) { return 'baris ' + URUT[Math.floor(n / 3)] + ' kolom ' + URUT[n % 3]; }

  matriks('arah', 1, function (r) {
    var b = pick(r, ARAH.concat('panah')), p = pick(r, SUDUT), q = pick(r, SUDUT), a = int(r, 0, 7) * 45, isi = pick(r, ISI), n = int(r, 0, 8), lukis = function (x) { return adegan([B(b, 50, 50, 36, isi, x)]); };
    var st = kisi9(function (i, k) { return a + p * k + q * i; }), z = st[n];
    return matriksDari(r, st, n, lukis, pilihan(lukis(z), [z + p, z - p].concat(shuffle(r, [z + 180, z + 90, z - 90, z + 45, z - 45])).map(lukis)),
      'Bentuk dan isiannya sama di semua kotak, jadi cukup lihat arahnya. Dari kiri ke kanan, ' + nm(b) + ' berputar ' + putaran(p) + ' tiap kotak. Cek lagi dari atas ke bawah: putarannya selalu ' + putaran(q) + '.');
  });
  matriks('urut', 1, function (r) {
    var b = pick(r, KECIL), d = pick(r, [1, 2, -1, -2]), e = pick(r, [1, 2, 3, -1, -2, -3]), a = int(r, 1, 9), isi = pick(r, ['kosong', 'penuh']), n = int(r, 0, 8), lukis = function (x) { return x < 1 || x > 9 ? null : tata(x, b, isi); };
    var st = kisi9(function (i, k) { return a + d * k + e * i; }), z = st[n], i = Math.floor(n / 3) * 3, sebut = function (x) { return (x > 0 ? 'bertambah ' : 'berkurang ') + Math.abs(x); };
    if (st.some(function (x) { return x < 1 || x > 9; })) return null;
    return matriksDari(r, st, n, lukis, pilihan(lukis(z), shuffle(r, [z + 1, z - 1, z + 2, z - 2]).concat([z + 3, z - 3, z + 4, z - 4]).map(lukis)),
      'Hitung jumlahnya. Dari kiri ke kanan selalu ' + sebut(d) + ', jadi baris ' + URUT[i / 3] + ' berisi ' + st.slice(i, i + 3).join(', ') + '. Cek lagi dari atas ke bawah: selalu ' + sebut(e) + '.');
  });
  matriks('latin', 4, function (r) {
    var u = shuffle(r, SEDERHANA).slice(0, 3), isi = shuffle(r, ISI), g = pick(r, [1, 2]), n = int(r, 0, 8);
    var st = kisi9(function (b, k) { return { b: u[(b * g + k) % 3], isi: isi[(b * (3 - g) + k) % 3] }; }), z = st[n], ub = u.filter(function (x) { return x !== z.b; }), ui = isi.filter(function (x) { return x !== z.isi; });
    return matriksDari(r, st, n, function (s) { return adegan([B(s.b, 50, pusatY(s.b, 37), 37, s.isi)]); },
      [function (s) { s.b = ub[0]; }, function (s) { s.b = ub[1]; }, function (s) { s.isi = ui[0]; }, function (s) { s.isi = ui[1]; }],
      'Bentuk dan isian punya aturan yang sama tetapi berjalan sendiri-sendiri: tiap baris dan tiap kolom memuat ketiganya tepat satu kali. Di ' + letak(n) + ', bentuk yang belum muncul adalah ' + nm(z.b) + ', dan isian yang belum muncul adalah ' + BACA[z.isi].replace('terisi ', '') + '.');
  });

  matriks('silang', 2, function (r) {
    var u = shuffle(r, SEDERHANA).slice(0, 3), isi = shuffle(r, ISI), kolBentuk = r() < 0.5, n = int(r, 0, 8);
    var st = kisi9(function (b, k) { return { b: u[kolBentuk ? k : b], isi: isi[kolBentuk ? b : k] }; }), z = st[n], ub = u.filter(function (x) { return x !== z.b; }), ui = isi.filter(function (x) { return x !== z.isi; });
    return matriksDari(r, st, n, function (s) { return adegan([B(s.b, 50, pusatY(s.b, 37), 37, s.isi)]); },
      [function (s) { s.b = ub[0]; }, function (s) { s.b = ub[1]; }, function (s) { s.isi = ui[0]; }, function (s) { s.isi = ui[1]; }],
      'Baca seperti tabel silang. Tiap kolom punya ' + (kolBentuk ? 'bentuk' : 'isian') + ' yang sama, tiap baris punya ' + (kolBentuk ? 'isian' : 'bentuk') + ' yang sama. Kotak kosong ada di ' + letak(n) + ', jadi isinya ' + nm(z.b) + ' yang ' + BACA[z.isi] + '.');
  });
  matriks('ukuran', 3, function (r) {
    var u = shuffle(r, SEDERHANA).slice(0, 3), isi = shuffle(r, ISI), j = r() < 0.5 ? [14, 25, 40] : [40, 25, 14], g = pick(r, [1, 2]), n = int(r, 0, 8), kata = { 14: 'kecil', 25: 'sedang', 40: 'besar' };
    var st = kisi9(function (b, k) { return { b: u[b], r: j[k], isi: isi[(b * g + k) % 3] }; }), z = st[n];
    return matriksDari(r, st, n, function (s) { return adegan([B(s.b, 50, pusatY(s.b, s.r), s.r, s.isi)]); },
      setel({ b: lain(r, u, z.b), r: lain(r, j, z.r), isi: lain(r, isi, z.isi) }),
      'Ada tiga aturan. Bentuk sama dalam satu baris (' + nm(z.b) + '). Ukuran sama dalam satu kolom (' + kata[z.r] + '). Isian tidak berulang dalam satu baris maupun kolom, jadi yang tersisa ' + BACA[z.isi] + '.');
  });
  var GARIS = [[18, 18, 82, 18], [82, 18, 82, 82], [82, 82, 18, 82], [18, 82, 18, 18], [18, 18, 82, 82], [82, 18, 18, 82], [50, 18, 50, 82], [18, 50, 82, 50]];
  var NAMAGARIS = ['sisi atas', 'sisi kanan', 'sisi bawah', 'sisi kiri', 'diagonal dari kiri atas', 'diagonal dari kanan atas', 'garis tegak tengah', 'garis mendatar tengah'];
  function lukisGaris(s) { return adegan(s.map(function (x, i) { return x ? { g: GARIS[i] } : null; }).filter(Boolean)); }
  function sebutGaris(s) { var a = NAMAGARIS.filter(function (_, i) { return s[i]; }); return a.length > 1 ? a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1] : a[0]; }
  function gab(a, b, f) { return a.map(function (x, i) { return f(x, b[i]) ? 1 : 0; }); }
  var ATAU = function (x, y) { return x || y; }, DAN = function (x, y) { return x && y; }, BEDA = function (x, y) { return x !== y; };
  /* Aturan lain yang kebetulan cocok di dua baris (atau dua kolom) lengkap tidak boleh memberi jawaban berbeda.
     st: sembilan himpunan, n: kotak kosong. */
  function bocor(st, n) {
    var tanpa = function (x, y) { return x && !y; }, balik = function (x, y) { return y && !x; };
    return [[3, 1], [1, 3]].some(function (l) {
      var g = l[0] === 3 ? Math.floor(n / 3) : n % 3, sel = function (i, j) { return st[i * l[0] + j * l[1]]; }, lengkap = [0, 1, 2].filter(function (i) { return i !== g; });
      return [ATAU, DAN, BEDA, tanpa, balik].some(function (f) {
        return lengkap.every(function (i) { return sama(gab(sel(i, 0), sel(i, 1), f), sel(i, 2)); }) && !sama(gab(sel(g, 0), sel(g, 1), f), sel(g, 2));
      });
    });
  }
  function jml(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function ganti(a, i) { a = a.slice(); a[i] = 1 - a[i]; return a; }
  matriks('gabung', 1, function (r) {
    var brs = kali(3, function () { var u = shuffle(r, kali(8, function (i) { return i; })), a = int(r, 1, 2), b = int(r, a === 1 ? 2 : 1, 2), s = function (d) { return kali(8, function (i) { return d.indexOf(i) >= 0 ? 1 : 0; }); }; return [s(u.slice(0, a)), s(u.slice(a, a + b))]; });
    var st = kisi9(function (b, k) { return k < 2 ? brs[b][k] : gab(brs[b][0], brs[b][1], ATAU); });
    if ([2, 5, 8].some(function (i) { return [2, 5, 8].some(function (j) { return i < j && sama(st[i], st[j]); }); }) || bocor(st, 8)) return null;
    var z = st[8], ada = shuffle(r, kali(8, function (i) { return i; }).filter(function (i) { return z[i]; })), tak = shuffle(r, kali(8, function (i) { return i; }).filter(function (i) { return !z[i]; }));
    return matriksDari(r, st, 8, lukisGaris, [function (s) { s[ada[0]] = 0; }, function (s) { s[tak[0]] = 1; }, function (s) { s[ada[1]] = 0; }],
      'Kolom ketiga adalah gabungan kolom pertama dan kedua. Tumpuk dua gambar di baris ketiga, maka hasilnya ' + sebutGaris(z) + '.');
  });
  matriks('jumlah', 2, function (r) {
    var u = shuffle(r, KECIL).slice(0, 3), isi = pick(r, [['kosong', 'penuh', 'kosong'], ['penuh', 'kosong', 'penuh'], ['kosong', 'kosong', 'penuh']]), tambah = r() < 0.6;
    var brs = kali(3, function () { var a = int(r, 1, 5), b = int(r, 1, 4); return tambah ? [a, b, a + b] : [a + b, b, a]; });
    if (brs.some(function (x) { return x[0] === x[1] || x[2] === x[1]; }) || sama(brs[0], brs[1]) || sama(brs[1], brs[2]) || sama(brs[0], brs[2])) return null;
    var st = kisi9(function (b, k) { return { n: brs[b][k], b: u[b], isi: isi[k] }; }), z = st[8];
    return matriksDari(r, st, 8, function (s) { return tata(s.n, s.b, s.isi); }, [function (s) { s.n = z.n > 1 ? z.n - 1 : 2; }, function (s) { s.b = u[1]; }, function (s) { s.isi = z.isi === 'penuh' ? 'kosong' : 'penuh'; }, function (s) { s.n = z.n < 9 ? z.n + 1 : 7; }],
      'Hitung jumlah bentuknya per baris: kolom pertama ' + (tambah ? 'ditambah' : 'dikurangi') + ' kolom kedua sama dengan kolom ketiga. Di baris ketiga, ' + brs[2][0] + (tambah ? ' + ' : ' − ') + brs[2][1] + ' = ' + z.n + '. Bentuknya sama dalam satu baris dan isiannya sama dalam satu kolom.');
  });
  matriks('putar', 2, function (r) {
    var u = shuffle(r, ARAH).slice(0, 3), a = pick(r, [45, 90, 135, -45, -90, -135]), awal = kali(3, function () { return int(r, 0, 7) * 45; }), isi = shuffle(r, ISI), n = pick(r, [2, 5, 8, 8, 6, 3]);
    var st = kisi9(function (b, k) { return { b: u[b], a: m360(awal[b] + a * k), isi: isi[k] }; }), z = st[n], g = Math.floor(n / 3);
    // Dua baris lengkap yang memuat tiga arah yang sama akan terbaca "tiga arah bergiliran", bukan berputar
    var tigaArah = function (b) { return [0, 1, 2].map(function (k) { return st[b * 3 + k].a; }).sort().join(); }, lengkap = [0, 1, 2].filter(function (b) { return b !== g; }).map(tigaArah);
    if (lengkap[0] === lengkap[1]) return null;
    return matriksDari(r, st, n, function (s) { return adegan([B(s.b, 50, 50, 36, s.isi, s.a)]); }, [function (s) { s.a = m360(z.a + a); }, function (s) { s.a = m360(z.a - 2 * a); }, function (s) { s.isi = lain(r, isi, z.isi); }],
      'Baca dari kiri ke kanan. Tiap pindah kolom, bentuknya berputar ' + Math.abs(a) + '° ' + arah(a) + '. Bentuk sama dalam satu baris dan isian sama dalam satu kolom, jadi kotak kosong berisi ' + nm(z.b) + ' yang ' + BACA[z.isi] + ' dengan arah sesuai putaran itu.');
  });
  matriks('potong', 1, function (r) {
    var tambah = r() < 0.6, brs = kali(3, function () { var a = int(r, 1, 4), b = int(r, 1, 3); return tambah ? [a, b, a + b] : [a + b, b, a]; });
    var isinya = brs.map(function (x) { return x.slice().sort().join(); });
    // Dua baris berisi angka yang sama akan terbaca "tiga jumlah bergiliran", bukan dijumlahkan
    if (isinya[0] === isinya[1] || sama(brs[1], brs[2]) || sama(brs[0], brs[2]) || brs.some(function (x) { return x[2] === x[1]; })) return null;
    var st = kisi9(function (b, k) { return brs[b][k]; }), z = st[8], lukis = function (n) { return n < 1 || n > 7 ? null : adegan([kali(n, function (i) { return bagian(i, 43, 'penuh'); }), jari(0, 43), lingkar(43)]); };
    return matriksDari(r, st, 8, lukis, pilihan(lukis(z), [Math.abs(brs[2][0] - brs[2][1]), z + pick(r, [1, -1])].concat(shuffle(r, [1, 2, 3, 4, 5, 6, 7])).map(lukis)),
      'Hitung bagian yang terisi, mulai dari atas searah jarum jam. Kolom pertama ' + (tambah ? 'ditambah' : 'dikurangi') + ' kolom kedua sama dengan kolom ketiga: ' + brs[2][0] + (tambah ? ' + ' : ' − ') + brs[2][1] + ' = ' + z + ' bagian.');
  });
  matriks('garis', 3, function (r) {
    var o = pick(r, [[ATAU, 'semua garis dari kedua gambar digabung'], [DAN, 'hanya garis yang ada di kedua gambar yang dipertahankan'], [BEDA, 'garis yang ada di kedua gambar dihapus, sisanya dipertahankan'], [BEDA, 'garis yang ada di kedua gambar dihapus, sisanya dipertahankan']]);
    var brs = kali(3, function () { return [acakIsi(r, 8, 3, 4), acakIsi(r, 8, 3, 4)]; });
    // Tiap baris punya garis yang sama dan garis yang berbeda di kedua gambar, jadi aturannya hanya bisa dibaca satu cara
    if (brs.some(function (x) { var s = jml(gab(x[0], x[1], DAN)); return s < 1 || s >= jml(x[0]) || s >= jml(x[1]) || jml(gab(x[0], x[1], BEDA)) < 2; })) return null;
    var st = kisi9(function (b, k) { return k < 2 ? brs[b][k] : gab(brs[b][0], brs[b][1], o[0]); }), z = st[8], i = shuffle(r, kali(8, function (x) { return x; }));
    if (sama(st[2], st[5]) || sama(st[2], z) || sama(st[5], z) || bocor(st, 8)) return null;
    var salah = pilihan(lukisGaris(z), [ATAU, DAN, BEDA].map(function (f) { return gab(brs[2][0], brs[2][1], f); }).concat([ganti(z, i[0]), ganti(z, i[1]), ganti(ganti(z, i[0]), i[1])].filter(jml)).map(lukisGaris));
    return matriksDari(r, st, 8, lukisGaris, salah, 'Tumpuk gambar kolom pertama dan kedua, lalu bandingkan dengan kolom ketiga. Aturannya: ' + o[1] + '. Di baris ketiga hasilnya ' + sebutGaris(z) + '.');
  });
  /* Pengubah untuk silang() pada pola petak: seluruh bagian yang membedakan z dari jawaban keliru yang wajar, lalu dua bagian
     lain satu-satu. Jadi jawaban keliru itu dan variasinya sama seringnya muncul dengan jawaban benar. */
  function balikPetak(r, z, keliru) {
    var beda = kali(z.length, function (i) { return i; }).filter(function (i) { return z[i] !== keliru[i]; }), i = shuffle(r, kali(z.length, function (x) { return x; })).slice(0, 2);
    return [beda, [i[0]], [i[1]]].map(function (l) { return function (s) { l.forEach(function (x) { s[x] = 1 - s[x]; }); }; });
  }
  // Tumpukan dua gambar lain yang sebaris, atau kebalikan jawabannya kalau tumpukan itu kebetulan benar
  function tumpuk(st, n) {
    var b = Math.floor(n / 3) * 3, t = [b, b + 1, b + 2].filter(function (i) { return i !== n; }), h = gab(st[t[0]], st[t[1]], ATAU);
    return sama(h, st[n]) ? h.map(function (x) { return 1 - x; }) : h;
  }
  // Sembilan pola yang berlaku per baris sekaligus per kolom
  function duaArah(r, n, kecil, besar) {
    var a = acakIsi(r, n, kecil, besar), b = acakIsi(r, n, kecil, besar), c = acakIsi(r, n, kecil, besar), d = acakIsi(r, n, kecil, besar), x = function (p, q) { return gab(p, q, BEDA); };
    var st = [a, b, x(a, b), c, d, x(c, d), x(a, c), x(b, d), x(x(a, b), x(c, d))], ada = {};
    return st.every(function (s) { var k = s.join(''), j = jml(s), baru = !ada[k]; ada[k] = 1; return baru && j >= kecil && j <= besar; }) ? st : null;
  }
  matriks('kotak', 3, function (r) {
    var st = duaArah(r, 9, 2, 6), n = int(r, 0, 8); if (!st || bocor(st, n)) return null;
    return matriksDari(r, st, n, MEDIA.kisi[1], balikPetak(r, st[n], tumpuk(st, n)),
      'Tumpuk dua gambar yang sebaris. Petak yang penuh di keduanya, atau kosong di keduanya, menjadi kosong. Petak yang penuh di salah satu saja menjadi penuh. Aturan ini berlaku untuk pasangan mana pun di tiap baris dan kolom, jadi hasilnya bisa dicek dua kali.');
  });
  matriks('dalamluar', 2, function (r) {
    var u = shuffle(r, LAPIS), n = int(r, 0, 8), brs = kali(3, function (i) { return [u[i], u[(i + pick(r, [1, 2, 3])) % 6]]; });
    if (brs.some(function (x) { return x.indexOf('segilima') >= 0 && x.indexOf('segienam') >= 0; })) return null;
    var lukis = function (s) { return s[0] ? duaLapis(s[0], s[1], 'kosong', 'penuh') : adegan([B(s[1], 50, pusatY(s[1], 17), 17, 'penuh')]); };
    var st = kisi9(function (b, k) { var x = brs[b]; return k === 0 ? x : k === 1 ? [null, x[1]] : [x[1], x[0]]; }), z = st[n], p = brs[Math.floor(n / 3)], k = n % 3;
    var luar = function (x) { return function (s) { s[0] = x; }; }, dalam = function (x) { return function (s) { s[1] = x; }; };
    return matriksDari(r, st, n, lukis, k === 1 ? [dalam(p[0]), luar(p[0]), luar(p[1])] : [luar(z[1]), dalam(z[0]), luar(null)],
      'Ikuti satu baris. Bentuk dalam di kolom pertama muncul sendirian di kolom kedua, lalu membesar menjadi bentuk luar di kolom ketiga. Bentuk luar kolom pertama ganti masuk ke dalam. Di baris ini pasangannya ' + nm(p[0]) + ' dan ' + nm(p[1]) + ', jadi jawabannya ' + (z[0] ? nm(z[0]) + ' berisi ' + nm(z[1]) : nm(z[1]) + ' kecil sendirian') + '.');
  });
  matriks('cermin', 3, function (r) {
    var u = shuffle(r, KIRAL).slice(0, 3), n = int(r, 0, 8), kkDulu = r() < 0.5, isi = shuffle(r, ISI), awal = kali(3, function () { return pick(r, DELAPAN); });
    var f = kkDulu ? [cerminKK, cerminAB] : [cerminAB, cerminKK], o = awal.map(function (a) { var b = f[0](a); return [a, b, f[1](b)]; });
    var st = kisi9(function (b, k) { return { b: b, o: o[b][k] }; }), z = st[n], lukis = function (s) { return adegan([B(u[s.b], 50, 50, 37, isi[s.b], s.o.rot, s.o.c)]); };
    return matriksDari(r, st, n, lukis, pilihan(lukis(z), shuffle(r, DELAPAN).map(function (x) { return lukis({ b: z.b, o: x }); })),
      'Tiap baris memakai satu bentuk. Kolom kedua adalah kolom pertama yang dicerminkan ' + (kkDulu ? 'kiri–kanan' : 'atas–bawah') + ', kolom ketiga adalah kolom kedua yang dicerminkan ' + (kkDulu ? 'atas–bawah' : 'kiri–kanan') + '. Terapkan pada ' + nm(u[z.b]) + ' di ' + letak(n) + '.');
  });
  matriks('kolom', 3, function (r) {
    var t = shuffle(r, TEGAK).slice(0, 3), b = shuffle(r, ['lingkaran', 'persegi', 'segienam', 'bintang', 'belahketupat', 'palang']).slice(0, 3), n = int(r, 0, 8);
    var lukis = function (s) { return adegan([s.t ? [B(s.t, 50, 27, 19, 'kosong', s.f ? 180 : 0)] : [], s.b ? [B(s.b, 50, 74, 19, 'arsir')] : []]); };
    var st = kisi9(function (i, k) { return i === 0 ? { t: t[k], f: 0, b: b[k] } : i === 1 ? { t: null, f: 0, b: b[k] } : { t: t[k], f: 1, b: null }; }), k = n % 3, i = Math.floor(n / 3), T = t[k], U = b[k], W = t[(k + 1) % 3], V = b[(k + 1) % 3];
    return matriksDari(r, st, n, lukis, setel([{ t: W, f: 1, b: V }, { t: T, f: 1, b: V }, { t: W, f: 0, b: U }][i]),
      'Dari kiri ke kanan tidak ada hubungannya, jadi baca dari atas ke bawah. Baris kedua hanya menyisakan bentuk bawah dari baris pertama. Baris ketiga hanya menyisakan bentuk atasnya, dan dibalik. Jadi di ' + letak(n) + ' isinya ' + [nm(T) + ' di atas dan ' + nm(U) + ' di bawah', nm(U) + ' saja', nm(T) + ' terbalik saja'][i] + '.');
  });
  matriks('sisi', 3, function (r) {
    var a = pick(r, [3, 4]), c = pick(r, [3, 4]), naik = r() < 0.5, naikB = r() < 0.5, isi = shuffle(r, ['kosong', 'penuh', 'arsir']), n = int(r, 0, 8);
    var luar = [a, a + 1, a + 2], dalam = [c, c + 1, c + 2]; if (!naik) luar.reverse(); if (!naikB) dalam.reverse();
    var st = kisi9(function (b, k) { return { l: luar[k], d: dalam[b], isi: isi[(b + k) % 3] }; }), z = st[n];
    return matriksDari(r, st, n, function (s) { return duaLapis(SISI[s.l], SISI[s.d], 'kosong', s.isi); },
      setel({ l: lain(r, luar, z.l), d: lain(r, dalam, z.d), isi: lain(r, isi, z.isi) }),
      'Hitung sisinya. Bentuk luar ' + (naik ? 'bertambah' : 'berkurang') + ' satu sisi tiap pindah kolom, bentuk dalam ' + (naikB ? 'bertambah' : 'berkurang') + ' satu sisi tiap pindah baris. Isian bentuk dalam tidak berulang dalam satu baris maupun kolom. Jadi jawabannya ' + nm(SISI[z.l]) + ' berisi ' + nm(SISI[z.d]) + ' yang ' + BACA[z.isi] + '.');
  });
  matriks('tiga', 4, function (r) {
    var u = shuffle(r, LAPIS), l = u.slice(0, 3), d = shuffle(r, ['lingkaran', 'persegi', 'segitiga', 'belahketupat', 'bintang', 'palang']).slice(0, 3), isi = shuffle(r, ISI), g = pick(r, [1, 2]), kol = r() < 0.5, n = int(r, 0, 8);
    var st = kisi9(function (b, k) { return { l: l[(b * g + k) % 3], d: d[(b * (3 - g) + k) % 3], isi: isi[kol ? k : b] }; }), z = st[n];
    return matriksDari(r, st, n, function (s) { return duaLapis(s.l, s.d, 'kosong', s.isi); },
      setel({ l: lain(r, l, z.l), d: lain(r, d, z.d), isi: lain(r, isi, z.isi) }),
      'Periksa tiga sifat satu per satu. Bentuk luar tidak berulang dalam satu baris maupun kolom, jadi di sini ' + nm(z.l) + '. Bentuk dalam juga tidak berulang, jadi ' + nm(z.d) + '. Isian bentuk dalam sama dalam satu ' + (kol ? 'kolom' : 'baris') + ', jadi ' + BACA[z.isi] + '.');
  });
  matriks('paritas', 4, function (r) {
    var st = duaArah(r, 8, 3, 5), n = int(r, 0, 8); if (!st || bocor(st, n)) return null;
    var lukis = function (s) { return adegan([s.map(function (x, i) { if (!x) return null; var a = titikLingkar(i * 45, 13), z = titikLingkar(i * 45, 43); return { g: [a[0], a[1], z[0], z[1]], w: 5 }; }).filter(Boolean), B('lingkaran', 50, 50, 11, 'kosong')]); };
    return matriksDari(r, st, n, lukis, balikPetak(r, st[n], tumpuk(st, n)),
      'Pilih satu arah garis, lalu hitung berapa kali arah itu muncul dalam satu baris. Jawabannya selalu nol atau dua kali, tidak pernah satu atau tiga. Hal yang sama berlaku di tiap kolom. Di kotak kosong, gambar garis untuk setiap arah yang baru muncul sekali di barisnya: ada ' + jml(st[n]) + ' garis.');
  });
  matriks('orbit', 4, function (r) {
    var h = int(r, 0, 7), p = int(r, 0, 7), d = pick(r, [1, -1]), a = pick(r, [1, 2, 3]), b = pick(r, [1, 2]), u = shuffle(r, ['segitiga', 'persegi', 'lingkaran', 'bintang', 'palang', 'belahketupat']).slice(0, 3), g = pick(r, [1, 2]), n = int(r, 0, 8);
    // Antar kolom kedua titik berlawanan arah. Antar baris keduanya maju satu tempat supaya tiap baris berbeda.
    var st = kisi9(function (i, k) { return { h: mod(h + d * a * k + i, 8), p: mod(p - d * b * k + i, 8), b: u[(i * g + k) % 3] }; }), z = st[n];
    if (st.some(function (s) { return s.h === s.p; })) return null;
    var lukis = function (s) { if (mod(s.h, 8) === mod(s.p, 8)) return null; var x = tepi(s.h, 14), y = tepi(s.p, 14); return adegan([B(s.b, 50, 50, 19, 'arsir'), B('lingkaran', x[0], x[1], 9, 'penuh'), B('lingkaran', y[0], y[1], 9, 'kosong')]); };
    return matriksDari(r, st, n, lukis, setel({ h: z.h + pick(r, [1, -1]), p: z.p + pick(r, [1, -1]), b: lain(r, u, z.b) }),
      'Lacak satu per satu, dari kiri ke kanan. Titik penuh bergeser ' + a + ' tempat ' + arah(d) + ', titik kosong bergeser ' + b + ' tempat ' + arah(-d) + '. Bentuk di tengah tidak berulang dalam satu baris maupun kolom. Jadi titik penuh di ' + TEMPAT[z.h] + ', titik kosong di ' + TEMPAT[z.p] + ', dan di tengah ' + nm(z.b) + '.');
  });
  matriks('aturan', 4, function (r) {
    // 0 tidak ada, 1 penuh, 2 kosong. Penuh + penuh = kosong, kosong + kosong = penuh, penuh + kosong = hilang.
    var brs = kali(3, function () { var a = kali(4, function () { return int(r, 0, 2); }), b = kali(4, function () { return int(r, 0, 2); }); return [a, b, a.map(function (x, i) { return (x + b[i]) % 3; })]; });
    var pasang = function (x) { return x[0].map(function (a, i) { return Math.min(a, x[1][i]) + '' + Math.max(a, x[1][i]); }); }, lihat = pasang(brs[0]).concat(pasang(brs[1])), perlu = pasang(brs[2]);
    var ada = function (s) { return s.filter(Boolean).length; }, unik = perlu.filter(function (x, i) { return perlu.indexOf(x) === i; });
    if (perlu.some(function (x) { return lihat.indexOf(x) < 0; }) || unik.length < 3 || perlu.indexOf('11') < 0 && perlu.indexOf('22') < 0 || brs.some(function (b) { return b.some(function (s) { return ada(s) < 2; }); })) return null;
    var T = [[28, 28], [72, 28], [28, 72], [72, 72]];
    var lukis = function (s) { return adegan([{ g: [50, 8, 50, 92], w: 1.8 }, { g: [8, 50, 92, 50], w: 1.8 }, s.map(function (x, i) { return x ? B('lingkaran', T[i][0], T[i][1], 13, x === 1 ? 'penuh' : 'kosong') : null; }).filter(Boolean)]); };
    var z = brs[2][2], i = shuffle(r, [0, 1, 2, 3]), U = function (k, n) { return function (s) { s[i[k]] = (z[i[k]] + n) % 3; }; };
    return matriksDari(r, kisi9(function (b, k) { return brs[b][k]; }), 8, lukis, [U(0, 1), U(1, 2), U(2, 1), U(0, 2)],
      'Bandingkan tempat yang sama di kolom pertama dan kedua, lalu lihat hasilnya di kolom ketiga. Dari dua baris pertama: ' + [['11', 'dua lingkaran penuh menghasilkan lingkaran kosong'], ['22', 'dua lingkaran kosong menghasilkan lingkaran penuh'], ['12', 'penuh bertemu kosong menjadi hilang'], ['01', 'lingkaran penuh yang sendirian tetap'], ['02', 'lingkaran kosong yang sendirian tetap']].filter(function (x) { return perlu.indexOf(x[0]) >= 0; }).map(function (x) { return x[1]; }).join('; ') + '. Terapkan di keempat tempat pada baris ketiga.');
  });
  Gen.kunciAdegan = kunci;
})();
