/* Aturan tiap pola figural dihitung ulang dari gambar yang dilihat peserta, terpisah dari kode pembuatnya.
   Untuk setiap soal harus ada tepat satu pilihan yang memenuhi aturan, dan itu kuncinya. */
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../../assets/gen.js');
global.Gen = global.window.Gen;
require('../../assets/figural.js');
const { Gen } = global.window;
const { pembela, tebakan, KHUSUS, SIFAT, PETAK } = require('./tafsir.js');

const mod = (a, n) => ((a % n) + n) % n;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sama = (a) => a.every((x) => eq(x, a[0]));
const beda3 = (a) => new Set(a.map((x) => JSON.stringify(x))).size === 3;
const urut = (a) => [...a].sort((x, y) => x - y);
const baris = (s) => [0, 1, 2].map((b) => s.slice(b * 3, b * 3 + 3));
const kolom = (s) => [0, 1, 2].map((k) => [s[k], s[k + 3], s[k + 6]]);
const latin = (s) => [...baris(s), ...kolom(s)].every(beda3);
const xor = (a, b) => urut([...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))]);
const SISI = { segitiga: 3, persegi: 4, segilima: 5, segienam: 6 };
// Arah dari pusat gambar dalam kelipatan 45°, 0 = atas, searah jarum jam
const arah = (x, y, langkah = 45) => mod(Math.round(Math.atan2(x - 50, 50 - y) * 180 / Math.PI / langkah), 360 / langkah);
const tempat = (e) => arah(e.x, e.y);
const bentuk = (f) => f.el.filter((e) => e.b);
const petak = (f) => f.el.flatMap((e, i) => (e.isi === 'penuh' ? [i] : []));
const juring = (f) => urut(f.el.filter((e) => e.j).map((e) => Math.floor(e.j[1] / 45)));
const garis = (f) => f.el.filter((e) => e.g).map((e) => urut([e.g.slice(0, 2).join(), e.g.slice(2).join()].map((t) => t.split(',')[0] * 1000 + +t.split(',')[1])).join('-')).sort();
const jarum = (e) => arah(e.g[2], e.g[3]);
// Sisi segienam (kedua ujung di tepi) dan garis dari pusat, diberi nomor menurut arahnya
const sisi6 = (f) => urut(f.el.filter((e) => e.g && !(e.g[0] === 50 && e.g[1] === 50)).map((e) => Math.floor(mod(Math.atan2((e.g[0] + e.g[2]) / 2 - 50, 50 - (e.g[1] + e.g[3]) / 2) * 180 / Math.PI, 360) / 60)));
const pusat6 = (f) => urut(f.el.filter((e) => e.g && e.g[0] === 50 && e.g[1] === 50).map((e) => Math.floor((mod(Math.atan2(e.g[2] - 50, 50 - e.g[3]) * 180 / Math.PI, 360) + 0.01) / 60)));
// Titik sudut dari SVG yang benar-benar tampil, digeser ke pusat bentuknya dan disamakan ukurannya
const titik = (f, i = 0) => {
  const e = bentuk(f)[i], d = [...Gen.svg(f).matchAll(/<path d="M([^"]+)Z"/g)][i][1];
  return d.split('L').map((t) => { const [x, y] = t.split(' ').map(Number); return [(x - e.x) / e.r, (y - e.y) / e.r]; });
};
const OP = { diam: (x, y) => [x, y], p90: (x, y) => [-y, x], p180: (x, y) => [-x, -y], p270: (x, y) => [y, -x], kk: (x, y) => [-x, y], ab: (x, y) => [x, -y], d1: (x, y) => [y, x], d2: (x, y) => [-y, -x] };
const pas = (a, b) => a.length === b.length && a.every(([x, y]) => b.some(([u, v]) => Math.abs(x - u) < 0.02 && Math.abs(y - v) < 0.02));
const kena = (op, t) => t.map(([x, y]) => OP[op](x, y));
const cariOp = (a, b) => { const c = Object.keys(OP).filter((o) => pas(kena(o, a), b)); assert.equal(c.length, 1, 'perubahan harus terbaca satu cara: ' + c); return c[0]; };
const GRID = { ...Object.fromEntries(Object.keys(OP).map((o) => [o, (b, k) => { const [x, y] = OP[o](k - 1, b - 1); return [y + 1, x + 1]; }])), kanan: (b, k) => [b, (k + 1) % 3], bawah: (b, k) => [(b + 1) % 3, k] };
const kenaGrid = (op, s) => urut(s.map((i) => { const [b, k] = GRID[op](Math.floor(i / 3), i % 3); return b * 3 + k; }));
const isiMedia = (f) => (f.el.some((e) => e.k) ? [9, petak(f)] : f.el.length === 6 && f.el.every((e) => e.b) ? [6, petak(f)] : [8, juring(f)]);
const selisihTetap = (a, n) => { const d = mod(a[1] - a[0], n); return a.every((x, i) => !i || mod(x - a[i - 1], n) === d); };

const rot = (f) => f.el[0].rot || 0;
// Panah dengan deretan titik: besar putaran, perubahan jumlah titik, dan isian yang berulang tiap tiga gambar
const langkahPanah = (f, cocok) => { const d = f.slice(1).map((x, i) => mod(rot(x) - rot(f[i]), 360)), n = f.slice(1).map((x, i) => x.el.length - f[i].el.length); return cocok(d) && n[2] === n[0] && n[3] === n[1] && f.every((x, i) => x.el[0].isi === f[i % 3].el[0].isi); };
// serial: f = empat gambar soal ditambah pilihan yang diuji
const SERIAL = {
  putar: (f) => selisihTetap(f.map((x) => rot(x) / 45), 8) && sama(f.map((x) => [x.el[0].b, x.el[0].isi])),
  pindah: (f) => selisihTetap(f.map((x) => tempat(x.el[0])), 8) && sama(f.map((x) => [x.el[0].b, x.el[0].isi])),
  tambah: (f) => { const n = f.map((x) => x.el.length); return n.every((x, i) => !i || x - n[i - 1] === n[1] - n[0]) && sama(f.flatMap((x) => x.el.map((e) => [e.b, e.isi]))); },
  langkah: (f) => langkahPanah(f, (d) => d[0] === d[2] && d[1] === d[3] && d[0] !== d[1]),
  maju: (f) => langkahPanah(f, (d) => d.every((x, i) => !i || mod(x - d[i - 1], 360) === mod(d[1] - d[0], 360)) && d[0] !== d[1]),
  lintas: (f) => { const e = f.map((x) => x.el[0]); return sama(e.map((x) => x.b)) && selisihTetap(e.map(tempat), 8) && e.every((x, i) => x.isi === e[i % 2].isi); },
  siklus: (f) => { const e = f.map((x) => x.el[0]); return e.every((x, i) => x.b === e[i % 3].b && x.isi === e[i % 2].isi); },
  jumlah: (f) => selisihTetap(f.map((x) => x.el.length), 99) && f.every((x, i) => x.el.every((e) => e.isi === f[i % 2].el[0].isi && e.b === f[0].el[0].b)),
  domino: (f) => [(y) => y < 50, (y) => y > 50].every((s) => selisihTetap(f.map((x) => bentuk(x).filter((e) => s(e.y)).length), 99)),
  jam: (f) => [0, 1].every((i) => selisihTetap(f.map((x) => jarum(x.el.filter((e) => e.g)[i])), 8)),
  juring: (f) => {
    const s = f.map(juring), warna = f.flatMap((x) => x.el.filter((e) => e.j).map((e) => e.isi));
    if (!sama(warna)) return false;
    if (s[0].length === s[1].length) return [1, 2, 3, 4, 5, 6, 7].some((k) => s.every((x, i) => !i || eq(x, urut(s[i - 1].map((v) => mod(v + k, 8))))));
    const baru = s.map((x, i) => (i ? x.filter((v) => !s[i - 1].includes(v)) : x));
    return s.every((x, i) => !i || (x.length === i + 1 && s[i - 1].every((v) => x.includes(v)))) && baru.every((x) => x.length === 1) && selisihTetap(baru.map((x) => x[0]), 8);
  },
  titik: (f) => ['penuh', 'kosong'].every((w) => selisihTetap(f.map((x) => tempat(x.el.find((e) => e.isi === w))), 8)),
  antre: (f) => f.every((x, i) => { const [k, b] = x.el; return k.r < b.r && b.rot === 180 && !k.rot && b.isi === f[0].el[1].isi && (!i || b.b === f[i - 1].el[0].b) && !f.slice(0, i).some((y) => y.el.some((e) => e.b === k.b)) && k.b !== b.b; }),
  lapis: (f) => { const n = f.map((x) => x.el.map((e) => e.b)), p = n[1].map((b) => n[0].indexOf(b)); return n.every((x, i) => !i || eq(x, p.map((j) => n[i - 1][j]))) && f.every((x) => eq(x.el.map((e) => e.isi), ['kosong', 'kosong', 'penuh'])); },
  lepas: (f) => {
    const hilang = f.map((x) => [0, 1, 2, 3, 4, 5].filter((i) => !sisi6(x).includes(i))), ada = f.map(pusat6);
    return [hilang, ada].every((s) => { const baru = s.map((x, i) => (i ? x.filter((v) => !s[i - 1].includes(v)) : x)); return s.every((x, i) => x.length === i && (!i || s[i - 1].every((v) => x.includes(v)))) && selisihTetap(baru.slice(1).map((x) => x[0]), 6); });
  },
  geser: (f) => [0, 1, 2].every((b) => selisihTetap(f.map((x) => { const p = petak(x).filter((i) => Math.floor(i / 5) === b); return p.length === 1 ? p[0] % 5 : NaN; }), 5)),
  selang: (f) => { const n = f.map((x) => x.el.length), e = f.map((x) => x.el[0]); return n[4] - n[3] === n[2] - n[1] && e.every((x, i) => x.b === e[i % 2].b) && e[4].isi === e[0].isi && e[0].isi === e[1].isi && e[2].isi === e[3].isi && e[2].isi !== e[0].isi; },
  progresif: (f) => [0, 1].every((j) => { const p = f.map((x) => Math.floor(x.el[j].j[1] / 45)), d = p.slice(1).map((x, i) => mod(x - p[i], 8)); return sama(d) || [1, -1].some((s) => d.every((x, i) => x === mod(s * (i + 1), 8))); }) && f.every((x) => x.el[0].j[3] > x.el[1].j[3]),
  busur: (f) => { const s = f.map((x) => x.el.map((e) => e.isi + (e.rot || 0))), b = s.slice(1).map((x, i) => x.flatMap((v, k) => (v !== s[i][k] ? [k] : []))); return b.every((x) => x.length === 2 && x[1] === x[0] + 1) && selisihTetap(b.map((x) => x[0]), 99); },
  cermin: (f) => { const t = f.map((x) => titik(x)), a = cariOp(t[0], t[1]), b = cariOp(t[1], t[2]); return pas(kena(a, t[2]), t[3]) && pas(kena(b, t[3]), t[4]) && f.every((x, i) => x.el[0].isi === f[i % 3].el[0].isi); },
  tiga: (f) => selisihTetap(f.map((x) => tempat(x.el[1])), 8) && selisihTetap(f.map((x) => (x.el[0].rot || 0) / 45), 8) && f.every((x, i) => x.el[0].isi === f[i % 3].el[0].isi)
};
// analogi: a menjadi b, c menjadi o
const nama = (f) => f.el.map((e) => e.b);
const ANALOGI = {
  putar: (a, b, c, o) => mod(rot(o) - rot(c), 360) === mod(rot(b) - rot(a), 360) && o.el[0].b === c.el[0].b && o.el[0].isi === c.el[0].isi,
  tambah: (a, b, c, o) => o.el.length - c.el.length === b.el.length - a.el.length && sama([...c.el, ...o.el].map((e) => [e.b, e.isi])),
  segi: (a, b, c, o) => SISI[o.el[0].b] - SISI[c.el[0].b] === SISI[b.el[0].b] - SISI[a.el[0].b] && o.el[0].isi === c.el[0].isi && b.el[0].isi === a.el[0].isi,
  panah: (a, b, c, o) => mod(rot(o) - rot(c), 360) === mod(rot(b) - rot(a), 360) && o.el.length - c.el.length === b.el.length - a.el.length && o.el[0].isi === b.el[0].isi && a.el[0].isi === c.el[0].isi,
  bingkai: (a, b, c, o) => {
    const pojok = (f) => arah(f.el[2].x, f.el[2].y, 90), f = (x, y) => y.el[0].b === x.el[1].b && y.el[1].b === x.el[0].b && y.el[0].isi !== x.el[0].isi && y.el[1].isi !== x.el[1].isi;
    assert.ok(f(a, b)); return f(c, o) && mod(pojok(o) - pojok(c), 4) === mod(pojok(b) - pojok(a), 4);
  },
  balik: (a, b, c, o) => o.el[0].b === c.el[0].b && a.el[0].b === b.el[0].b && o.el[0].isi === b.el[0].isi && o.el.length - c.el.length === b.el.length - a.el.length,
  luardalam: (a, b, c, o) => eq(nama(b), nama(a).reverse()) && eq(nama(o), nama(c).reverse()) && eq(o.el.map((e) => e.isi), b.el.map((e) => e.isi)),
  cermin: (a, b, c, o) => pas(kena(cariOp(titik(a), titik(b)), titik(c)), titik(o)) && o.el[0].isi === c.el[0].isi,
  sisi: (a, b, c, o) => [0, 1].every((i) => SISI[o.el[i].b] - SISI[c.el[i].b] === SISI[b.el[i].b] - SISI[a.el[i].b] && o.el[i].isi === b.el[i].isi),
  negatif: (a, b, c, o) => { const komp = ([n, s]) => [n, [...Array(n).keys()].filter((i) => !s.includes(i))]; assert.deepEqual(isiMedia(b), komp(isiMedia(a))); return eq(isiMedia(o), komp(isiMedia(c))); },
  tukar: (a, b, c, o) => { const tukar = (x, y) => y.el[0].b === x.el[1].b && y.el.slice(1).every((e) => e.b === x.el[0].b && e.isi === x.el[1].isi) && y.el.length === x.el.length; assert.ok(tukar(a, b)); return tukar(c, o); },
  pecah: (a, b, c, o) => o.el.length === b.el.length && o.el.every((e) => e.b === c.el[0].b && e.isi === b.el[0].isi && (e.rot || 0) === b.el[0].rot),
  pola: (a, b, c, o) => { const op = Object.keys(GRID).filter((g) => eq(kenaGrid(g, petak(a)), petak(b))); assert.equal(op.length, 1, 'gerak harus terbaca satu cara: ' + op); return eq(kenaGrid(op[0], petak(c)), petak(o)); },
  gabung: (a, b, c, o) => { const l = nama(a).indexOf(b.el[0].b); assert.equal(b.el[1].b, a.el[1 - l].b); return o.el[0].b === c.el[l].b && o.el[1].b === c.el[1 - l].b && o.el[1].isi === b.el[1].isi; },
  ukuran: (a, b, c, o) => { const f = (x, y) => [0, 1].every((i) => y.el[i].b === x.el[i].b && y.el[i].r === x.el[1 - i].r && y.el[i].isi === x.el[1 - i].isi); assert.ok(f(a, b)); return f(c, o); },
  kait: (a, b, c, o) => { const f = (x, y) => cariOp(titik(x, 0), titik(y, 1)) === 'kk' && cariOp(titik(x, 1), titik(y, 0)) === 'p180'; assert.ok(f(a, b)); return nama(o)[0] === nama(c)[1] && pas(kena('kk', titik(c, 0)), titik(o, 1)) && pas(kena('p180', titik(c, 1)), titik(o, 0)) && eq(o.el.map((e) => e.isi), b.el.map((e) => e.isi)); },
  daun: (a, b, c, o) => ['kosong', a.el.find((e) => e.b === 'daun' && e.isi !== 'kosong').isi].every((w) => { const s = (f) => f.el.find((e) => e.b === 'daun' && e.isi === w).rot || 0; return mod(s(b) - s(a), 360) === mod(s(o) - s(c), 360); }),
  tiga: (a, b, c, o) => ['b', 'isi'].every((p) => { const v = (f) => f.el.map((e) => e[p]), g = v(b).map((x) => v(a).indexOf(x)); return eq(v(o), g.map((i) => v(c)[i])); }),
  rangka: (a, b, c, o) => { const f = (x, y) => eq(sisi6(y), pusat6(x)) && eq(pusat6(y), sisi6(x)); assert.ok(f(a, b)); return f(c, o); }
};
// matriks: s = sembilan kotak dengan pilihan yang diuji di kotak kosong
const el0 = (s, p) => s.map((f) => f.el[0][p]), el1 = (s, p) => s.map((f) => (f.el[1] || {})[p]);
const xorDua = (s) => [...baris(s), ...kolom(s)].every(([a, b, c]) => eq(xor(a, b), urut(c)));
const MATRIKS = {
  arah: (s) => [baris, kolom].every((g) => sama(g(s.map(rot)).flatMap(([a, b, c]) => [mod(b - a, 360), mod(c - b, 360)]))) && sama(s.map((f) => [f.el[0].b, f.el[0].isi])),
  urut: (s) => [baris, kolom].every((g) => sama(g(s.map((f) => f.el.length)).flatMap(([a, b, c]) => [b - a, c - b]))) && sama(s.flatMap((f) => f.el.map((e) => [e.b, e.isi]))),
  latin: (s) => latin(el0(s, 'b')) && latin(el0(s, 'isi')),
  silang: (s) => [[baris, kolom], [kolom, baris]].some(([p, q]) => p(el0(s, 'b')).every(sama) && q(el0(s, 'isi')).every(sama)),
  ukuran: (s) => baris(el0(s, 'b')).every(sama) && kolom(el0(s, 'r')).every(sama) && latin(el0(s, 'isi')),
  gabung: (s) => baris(s.map(garis)).every(([a, b, c]) => eq([...new Set([...a, ...b])].sort(), c)),
  jumlah: (s) => { const n = baris(s.map((f) => f.el.length)); return (n.every(([a, b, c]) => a + b === c) || n.every(([a, b, c]) => a - b === c)) && baris(el0(s, 'b')).every(sama) && kolom(el0(s, 'isi')).every(sama); },
  putar: (s) => { const d = baris(s.map((f) => f.el[0].rot || 0)).flatMap(([a, b, c]) => [mod(b - a, 360), mod(c - b, 360)]); return sama(d) && baris(el0(s, 'b')).every(sama) && kolom(el0(s, 'isi')).every(sama); },
  potong: (s) => { const j = s.map(juring), n = baris(j.map((x) => x.length)); return j.every((x) => x.every((v, i) => v === i)) && (n.every(([a, b, c]) => a + b === c) || n.every(([a, b, c]) => a - b === c)); },
  garis: (s) => { const b = baris(s.map(garis)), op = [(x, y) => [...new Set([...x, ...y])].sort(), (x, y) => x.filter((v) => y.includes(v)), (x, y) => [...x.filter((v) => !y.includes(v)), ...y.filter((v) => !x.includes(v))].sort()].filter((f) => b.slice(0, 2).every(([x, y, z]) => eq(f(x, y), z))); assert.equal(op.length, 1); return eq(op[0](b[2][0], b[2][1]), b[2][2]); },
  kotak: (s) => xorDua(s.map(petak)),
  dalamluar: (s) => baris(s).every(([a, b, c]) => a.el.length === 2 && b.el.length === 1 && c.el.length === 2 && b.el[0].b === a.el[1].b && c.el[0].b === b.el[0].b && c.el[1].b === a.el[0].b && b.el[0].r < 20),
  cermin: (s) => { const o = baris(s).map((b) => [b, sama(b.map((f) => f.el[0].b)) ? b.map((f) => titik(f)) : null]); if (o.some((x) => !x[1])) return false; const cari = (t) => [cariOp(t[0], t[1]), cariOp(t[1], t[2])]; return sama(o.map((x) => cari(x[1]))); },
  kolom: (s) => kolom(s).every(([a, b, c]) => { const [t, u] = a.el; return a.el.length === 2 && b.el.length === 1 && c.el.length === 1 && t.y < 50 && !t.rot && u.y > 50 && eq(b.el[0], u) && c.el[0].b === t.b && c.el[0].y === t.y && c.el[0].rot === 180; }),
  sisi: (s) => { const l = el0(s, 'b').map((x) => SISI[x]), d = el1(s, 'b').map((x) => SISI[x]); return kolom(l).every(sama) && baris(d).every(sama) && Math.abs(l[1] - l[0]) === 1 && l[2] - l[1] === l[1] - l[0] && d[6] - d[3] === d[3] - d[0] && latin(el1(s, 'isi')); },
  tiga: (s) => latin(el0(s, 'b')) && latin(el1(s, 'b')) && (kolom(el1(s, 'isi')).every(sama) || baris(el1(s, 'isi')).every(sama)),
  paritas: (s) => xorDua(s.map((f) => urut(f.el.filter((e) => e.g).map(jarum)))),
  orbit: (s) => latin(el0(s, 'b')) && ['penuh', 'kosong'].every((w) => sama(baris(s.map((f) => tempat(f.el.find((e) => e.r === 9 && e.isi === w)))).flatMap(([a, b, c]) => [mod(b - a, 8), mod(c - b, 8)]))),
  aturan: (s) => {
    const isi = s.map((f) => [[28, 28], [72, 28], [28, 72], [72, 72]].map(([x, y]) => (f.el.find((e) => e.x === x && e.y === y) || { isi: '-' }).isi)), tabel = {};
    baris(isi).slice(0, 2).forEach(([a, b, c]) => a.forEach((x, i) => { const k = [x, b[i]].sort().join(); assert.ok(!tabel[k] || tabel[k] === c[i], 'aturan bertentangan'); tabel[k] = c[i]; }));
    const [a, b, c] = baris(isi)[2];
    return a.every((x, i) => { const k = [x, b[i]].sort().join(); assert.ok(tabel[k], 'kasus belum dicontohkan: ' + k); return tabel[k] === c[i]; });
  }
};

// Pola yang tidak keluar lagi karena kuncinya bisa ditebak
const LAMA = ['serial', 'serialhard', 'serialextra', 'analogi', 'analogihard', 'analogiextra', 'matriks', 'matrikshard', 'matriksextra'];
const semua = [];
for (const jenis of ['serial', 'analogi', 'matriks']) for (const level of [1, 2, 3, 4]) for (const n of Gen.pola('figural-' + jenis, level)) semua.push([n, jenis, level]);

test('tiap tingkat punya minimal 4 pola, dan semua pola punya pemeriksa', () => {
  for (const jenis of ['serial', 'analogi', 'matriks']) for (const level of [1, 2, 3, 4]) assert.ok(Gen.pola('figural-' + jenis, level).length >= 4, jenis + level);
  const diperiksa = [['serial', SERIAL], ['analogi', ANALOGI], ['matriks', MATRIKS]].flatMap(([j, o]) => Object.keys(o).map((k) => j + k));
  assert.deepEqual(semua.map((x) => x[0]).sort(), diperiksa.sort());
  for (const n of LAMA) assert.ok(Gen.dariId('gen-' + n + '-5').q, 'soal lama di log kesalahan harus tetap bisa dibuka');
});
// Nomor pilihan yang memenuhi aturan polanya
function memenuhi(g, n, jenis) {
  const periksa = { serial: SERIAL, analogi: ANALOGI, matriks: MATRIKS }[jenis][n.slice(jenis.length)];
  return g.opsi.flatMap((o, j) => {
    const f = g.fig.gambar.slice(); f.splice(jenis === 'matriks' ? g.fig.kosong : f.length, 0, o);
    return (jenis === 'analogi' ? periksa(...f) : periksa(f)) ? [j] : [];
  });
}
for (const [n, jenis, level] of semua) test('pola ' + n + ': tepat satu pilihan memenuhi aturan', () => {
  const kunci = [0, 0, 0, 0, 0];
  for (let i = 1; i <= 400; i++) {
    const g = Gen.dariId('gen-' + n + '-' + i * 500009);
    assert.equal(g.level, level); assert.equal(g.topik, 'figural-' + jenis); assert.equal(g.fig.pola, jenis);
    assert.equal(g.fig.gambar.length, { serial: 4, analogi: 3, matriks: 8 }[jenis]);
    assert.equal(new Set(g.opsi.map(Gen.kunciAdegan)).size, 5, g.id);
    assert.deepEqual(memenuhi(g, n, jenis), [g.kunci], g.id);
    assert.doesNotMatch(g.bahas + g.opsi.map((o) => Gen.svg(o)).join(''), /undefined|NaN|null/, g.id);
    // Semua titik gambar berada di dalam kotak
    for (const o of [...g.fig.gambar, ...g.opsi]) for (const [, d] of Gen.svg(o).matchAll(/ d="([^"]+)"/g)) if (!d.includes('A')) for (const x of d.match(/-?[\d.]+/g)) assert.ok(+x >= 1.5 && +x <= 98.5, g.id + ' ' + x);
    if (i < 30) assert.deepEqual(Gen.dariId(g.id), g);
    kunci[g.kunci]++;
  }
  assert.ok(Math.min(...kunci) > 40, 'letak kunci merata ' + kunci);
});

// Semua aturan lain yang wajar dicoba juga. Kalau ada pilihan kedua yang bisa dibela, soalnya punya dua jawaban.
test('tidak ada pilihan lain yang bisa dibela dengan aturan wajar mana pun', () => {
  for (const [n] of semua) {
    if (KHUSUS.includes(n)) continue;
    assert.ok(SIFAT[n] || PETAK[n], n + ' belum punya pembaca sifat');
    for (let i = 1; i <= 700; i++) {
      const g = Gen.dariId('gen-' + n + '-' + i * 611953), p = pembela(g, n);
      assert.deepEqual(p.flatMap((x, j) => (x.length ? [j] : [])), [g.kunci], g.id + ' ' + JSON.stringify(p));
    }
  }
});
test('kunci tidak bisa ditebak dari ciri yang paling sering muncul di pilihan', () => {
  for (const [n] of semua) {
    let benar = 0;
    for (let i = 1; i <= 400; i++) benar += tebakan(Gen.dariId('gen-' + n + '-' + i * 500009)) / 400;
    assert.ok(benar < 0.4, n + ' bisa ditebak ' + Math.round(benar * 100) + '%');
  }
});

// Soal figural di sesi tryout sudah dibekukan, jadi diperiksa satu per satu. `asal` adalah nama polanya.
test('135 soal figural tryout: satu jawaban, tidak bisa ditebak, tingkatnya sesuai pola', () => {
  const level = Object.fromEntries(semua.map(([n, , l]) => [n, l])), jenisnya = Object.fromEntries(semua.map(([n, j]) => [n, j]));
  let n = 0;
  for (let i = 1; i <= 15; i++) {
    const figural = require('../../data/tryout/sesi-' + i + '.json').soal.filter((q) => q.fig);
    assert.equal(new Set(figural.map((q) => q.asal)).size, figural.length, 'sesi ' + i + ' memakai satu pola dua kali');
    for (const q of figural) {
      n++;
      assert.equal(q.tingkat, level[q.asal], q.id); assert.equal(q.topik, 'figural-' + jenisnya[q.asal], q.id);
      assert.deepEqual(memenuhi(q, q.asal, jenisnya[q.asal]), [q.kunci], q.id);
      if (!KHUSUS.includes(q.asal)) assert.deepEqual(pembela(q, q.asal).flatMap((x, j) => (x.length ? [j] : [])), [q.kunci], q.id);
      assert.ok(tebakan(q) < 0.5, q.id + ' bisa ditebak dari ciri pilihannya');
    }
  }
  assert.equal(n, 135);
});

// Angka, arah, dan tempat yang disebut pembahasan dihitung ulang dari gambarnya
const DERAJAT = {
  serialputar: (g, f) => [[rot(f[1]) - rot(f[0]), rot(f[4]) - rot(f[3])]], analogiputar: (g, f) => [[rot(f[1]) - rot(f[0]), rot(f[3]) - rot(f[2])]], analogipanah: (g, f) => [[rot(f[1]) - rot(f[0]), rot(f[3]) - rot(f[2])]],
  serialtiga: (g, f) => [[rot(f[1]) - rot(f[0]), rot(f[4]) - rot(f[3])]], matriksputar: (g, f) => [[rot(f[1]) - rot(f[0]), rot(f[5]) - rot(f[4])]], matriksarah: (g, f) => [[rot(f[1]) - rot(f[0]), rot(f[8]) - rot(f[7])], [rot(f[3]) - rot(f[0]), rot(f[8]) - rot(f[5])]],
  analogipecah: (g, f) => [[rot(f[1]) - rot(f[0]), rot(f[3]) - rot(f[2])]], serialjam: (g, f) => [0, 1].map((i) => [(jarum(f[1].el.filter((e) => e.g)[i]) - jarum(f[0].el.filter((e) => e.g)[i])) * 45]),
  analogidaun: (g, f) => [(e) => e.isi !== 'kosong', (e) => e.isi === 'kosong'].map((s) => { const a = (x) => x.el.find((e) => e.b === 'daun' && s(e)).rot || 0; return [a(f[1]) - a(f[0]), a(f[3]) - a(f[2])]; })
};
const TEMPATNYA = ['tengah atas', 'kanan atas', 'tengah kanan', 'kanan bawah', 'tengah bawah', 'kiri bawah', 'tengah kiri', 'kiri atas'];
test('pembahasan menyebut angka, arah, dan tempat yang sama dengan gambarnya', () => {
  const bertanda = (n, a) => (a === 'searah' ? 1 : -1) * n;
  for (const [n, jenis] of semua) for (let i = 1; i <= 250; i++) {
    const g = Gen.dariId('gen-' + n + '-' + i * 700001), f = g.fig.gambar.slice(), t = g.bahas, z = g.opsi[g.kunci]; f.splice(jenis === 'matriks' ? g.fig.kosong : f.length, 0, z);
    if (DERAJAT[n]) {
      const tulis = [...t.matchAll(/(\d+)° (?:(searah|berlawanan)|)/g)].map((m) => bertanda(+m[1], m[2] || 'searah')), nyata = DERAJAT[n](g, f);
      assert.equal(tulis.length, nyata.length, g.id + ' ' + t);
      nyata.forEach((a, j) => a.forEach((x) => assert.equal(mod(x - tulis[j], 360), 0, g.id + ' ' + t)));
    }
    if (n === 'seriallangkah' || n === 'serialmaju') { const m = /(searah|berlawanan) arah jarum jam|(searah) jarum jam/.exec(t), d = +/giliran (\d+)°/.exec(t)[1]; assert.equal(mod(rot(f[4]) - rot(f[3]) - bertanda(d, m[1] || m[2]), 360), 0, g.id + ' ' + t); }
    if (/^serial(lintas|pindah)$/.test(n)) { const m = /(searah|berlawanan).*?, (\d) tempat.*ada di ([a-z ]+)\./.exec(t); assert.equal(mod(tempat(f[1].el[0]) - tempat(f[0].el[0]) - bertanda(+m[2], m[1]), 8), 0, g.id); assert.equal(TEMPATNYA[tempat(z.el[0])], m[3], g.id); }
    const letak = /baris (pertama|kedua|ketiga) kolom (pertama|kedua|ketiga)/.exec(t), U = ['pertama', 'kedua', 'ketiga'];
    if (letak) assert.equal(U.indexOf(letak[1]) * 3 + U.indexOf(letak[2]), g.fig.kosong, g.id);
    const deret = /[Jj]umlah(?:nya|nya:| titiknya)?:? ((?:\d+, )+\d+)/.exec(t);
    if (jenis === 'serial' && deret) assert.deepEqual(deret[1].split(', ').map(Number), f.slice(0, 4).map((x) => x.el.length - (/langkah|maju/.test(n) ? 1 : 0)), g.id + ' ' + t);
    const akhir = /berikutnya (\d+)/.exec(t); if (akhir) assert.equal(+akhir[1], z.el.length - (/langkah|maju/.test(n) ? 1 : 0), g.id + ' ' + t);
  }
});
