const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
global.window = {};
require('../../assets/gen.js');
global.Gen = global.window.Gen;
require('../../assets/figural.js');
const { Gen } = global.window;
const TOPIK = ['figural-serial', 'figural-analogi', 'figural-matriks', 'deret', 'perbandingan-kuantitatif'];

test('soal otomatis: 5 opsi unik, kunci sah, bisa dibuat ulang dari id', () => {
  for (const t of TOPIK) for (let i = 1; i <= 3000; i++) {
    const g = Gen.buat(t, i * 700001);
    const o = g.opsi.map((x) => JSON.stringify(x));
    assert.equal(new Set(o).size, 5, g.id);
    assert.ok(g.kunci >= 0 && g.kunci < 5, g.id);
    assert.equal(g.topik, t);
    if (i < 200) assert.deepEqual(Gen.dariId(g.id), g);
  }
  assert.equal(Gen.dariId('twk-01'), null);
  assert.equal(Gen.dariId('gen-ngawur-1'), null);
});

test('perbandingan: tabel 2 atau 3 data, kunci cocok dengan nilai', () => {
  const jumlah = { 2: 0, 3: 0 };
  let takTentu = 0;
  for (let i = 1; i <= 5000; i++) {
    const g = Gen.buat('perbandingan-kuantitatif', i * 400009), n = g.tabel.baris.length;
    jumlah[n]++;
    assert.ok(g.tabel.baris.every((b) => b.length === g.tabel.kepala.length));
    const benar = g.opsi[g.kunci], v = g.nilai;
    if (benar.includes('tidak dapat')) { takTentu++; assert.ok(v.some((x) => Array.isArray(x)), g.id); continue; }
    if (n === 2) assert.equal(benar, v[0] === v[1] ? 'P = Q' : v[0] > v[1] ? 'P > Q' : 'P < Q', g.id);
    else {
      const urut = ['P', 'Q', 'R'].map((h, j) => [h, v[j]]).sort((a, b) => b[1] - a[1]);
      assert.equal(new Set(v).size, 3, g.id);
      assert.equal(benar, urut.map((x) => x[0]).join(' > '), g.id);
    }
    for (const x of v.flat()) assert.ok(Number.isInteger(x) && x >= -20, g.id + ' ' + x);
  }
  assert.ok(jumlah[2] > 1000 && jumlah[3] > 2000 && takTentu > 100, JSON.stringify([jumlah, takTentu]));
});

// Hitung ulang dari teks yang dibaca peserta, terpisah dari kode pembuat soal.
function hitung(t) {
  const a = (t.match(/\d[\d.]*/g) || []).map((x) => +x.replace(/\./g, ''));
  if (/^\d+% dari/.test(t)) return a[0] * a[1] / 100;
  if (/^\d\/\d dari/.test(t)) return a[2] * a[0] / a[1];
  if (/^Rata-rata/.test(t)) return (a[0] + a[1] + a[2]) / 3;
  if (/^Nilai x jika \d+x/.test(t)) return (a[2] - a[1]) / a[0];
  if (/^Luas/.test(t) || /^Jarak/.test(t)) return a[0] * a[1];
  if (/²$/.test(t)) return a[0] ** 2;
  throw new Error('bentuk tidak dikenal: ' + t);
}
test('perbandingan: teks tabel menghasilkan nilai yang dipakai kunci', () => {
  for (let i = 1; i <= 5000; i++) {
    const g = Gen.buat('perbandingan-kuantitatif', i * 300007);
    if (Array.isArray(g.nilai[0])) { const x = +/x² = (\d+)/.exec(g.tabel.baris[0][1])[1]; assert.equal(g.nilai[0][0] ** 2, x); assert.equal(+g.tabel.baris[1][1], g.nilai[1]); continue; }
    g.tabel.baris.forEach((b, j) => assert.equal(hitung(b[1]), g.nilai[j], g.id + ' ' + b[1]));
  }
});

// Dihitung ulang dari gambar yang dilihat peserta: hanya satu opsi yang memenuhi pola.
const putar = (a) => ((a % 360) + 360) % 360;
test('figural empat tingkat: 5 opsi unik, level benar, bisa dibuat ulang dari id', () => {
  for (const t of TOPIK.slice(0, 3)) for (const level of [1, 2, 3, 4]) for (let i = 1; i <= 1500; i++) {
    const g = Gen.buat(t, i * 700001, level);
    assert.equal(new Set(g.opsi.map((x) => JSON.stringify(x))).size, 5, g.id);
    assert.ok(g.kunci >= 0 && g.kunci < 5, g.id);
    assert.equal(g.level, level); assert.equal(g.topik, t);
    if (i < 200) assert.deepEqual(Gen.dariId(g.id), g);
  }
});
test('serial hard: putaran, titik, dan isian mengikuti pola yang terlihat', () => {
  for (let i = 1; i <= 1000; i++) {
    const g = Gen.dariId('gen-serialhard-' + i * 500009), f = g.fig.gambar;
    const beda = (a, b) => putar(b.rot - a.rot);
    const cocok = g.opsi.filter((o) => beda(f[3], o) === beda(f[1], f[2]) && o.isi === f[1].isi && o.titik - f[3].titik === f[2].titik - f[1].titik);
    assert.deepEqual(cocok, [g.opsi[g.kunci]], g.id);
  }
});
test('analogi hard dan extra: perubahan pertama berlaku sama pada gambar ketiga', () => {
  for (const jenis of ['hard', 'extra']) for (let i = 1; i <= 1000; i++) {
    const g = Gen.dariId('gen-analogi' + jenis + '-' + i * 500009), [a, b, c] = g.fig.gambar;
    const cocok = g.opsi.filter((o) => putar(o.rot - c.rot) === putar(b.rot - a.rot) && o.titik - c.titik === b.titik - a.titik && o.isi === b.isi);
    assert.deepEqual(cocok, [g.opsi[g.kunci]], g.id);
    for (const x of [a, b, c, ...cocok]) assert.ok(x.titik >= 1 && x.titik <= 5, g.id);
  }
});
test('matriks hard dan extra: hanya satu opsi yang melengkapi baris dan kolom', () => {
  let tumpuk = 0;
  for (const jenis of ['hard', 'extra']) for (let i = 1; i <= 1500; i++) {
    const g = Gen.dariId('gen-matriks' + jenis + '-' + i * 500009), n = g.fig.kosong;
    const cocok = g.opsi.filter((o) => {
      const s = g.fig.gambar.slice(); s.splice(n, 0, o);
      const baris = [0, 1, 2].map((b) => s.slice(b * 3, b * 3 + 3)), kolom = [0, 1, 2].map((k) => [s[k], s[k + 3], s[k + 6]]);
      const beda3 = (a, f) => new Set(a.map(f)).size === 3, sama = (a, f) => new Set(a.map(f)).size === 1;
      if (o.jenis === 'tumpuk') return baris.every((b) => beda3(b, (x) => x.kiri) && sama(b, (x) => x.kanan) && b.filter((x) => x.isi === 'penuh').length === 1) && kolom.every((k) => sama(k, (x) => x.depan));
      if (o.jenis === 'bentuk') return baris.concat(kolom).every((a) => beda3(a, (x) => x.bentuk) && beda3(a, (x) => x.isi));
      return baris.every((b) => b[0].titik + b[1].titik === b[2].titik && beda3(b, (x) => x.isi) && putar(b[2].rot - b[1].rot) === putar(baris[0][1].rot - baris[0][0].rot));
    });
    if (g.opsi[0].jenis === 'tumpuk') tumpuk++;
    assert.deepEqual(cocok, [g.opsi[g.kunci]], g.id);
  }
  assert.ok(tumpuk > 500, String(tumpuk));
});
// Log kesalahan pengguna hanya menyimpan id, jadi soal lama harus tetap persis sama setelah pembuat soal ditambah
test('soal otomatis lama di log kesalahan tidak berubah', () => {
  // Tingkatnya boleh dibagi ulang, isinya tidak
  const h = createHash('sha256'), tanpaLevel = (g) => { delete g.level; return JSON.stringify(g); };
  for (const n of ['serial', 'serialhard', 'serialextra', 'analogi', 'analogihard', 'analogiextra', 'matriks', 'matrikshard', 'matriksextra', 'deret', 'banding']) for (let i = 1; i <= 300; i++) h.update(tanpaLevel(Gen.dariId('gen-' + n + '-' + i * 700001)));
  assert.equal(h.digest('hex').slice(0, 16), 'df1c35d154b41d86');
});
test('Gen.buat bisa meminta satu pola, dan tanpa nama memakai semua pola di tingkat itu', () => {
  for (const t of TOPIK.slice(0, 3)) for (const level of [1, 2, 3, 4]) {
    const semua = Gen.pola(t, level), muncul = new Set();
    for (let i = 1; i <= 600; i++) muncul.add(/^gen-([a-z]+)-/.exec(Gen.buat(t, i * 7919, level).id)[1]);
    assert.deepEqual([...muncul].sort(), semua.slice().sort());
    for (const n of semua) assert.ok(Gen.buat(t, 77, level, n).id.startsWith('gen-' + n + '-'));
  }
});
