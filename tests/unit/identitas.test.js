const test = require('node:test');
const assert = require('node:assert/strict');

const ASAL = 'https://teman-skd.cpns-2026.workers.dev';
const ENV = { GITHUB_TOKEN: 'rahasia', REPO_DATA: 'ego/data' };
const d = (o) => ({ kode: 'abc123abc123abc1', nama: 'Dita', hubungan: 'teman kuliah', ...o });
let Worker, Mod;
test.before(async () => { Mod = await import('../../server/identitas.mjs'); Worker = Mod.default; });

const minta = (isi, { method = 'POST', origin = ASAL, env = ENV, jalur = '/api/identitas' } = {}) =>
  Worker.fetch(new Request(ASAL + jalur, { method, headers: origin ? { origin } : {}, body: method === 'POST' ? (typeof isi === 'string' ? isi : JSON.stringify(isi)) : undefined }), env);

// GitHub tiruan: menyimpan satu berkas dan menolak tulisan yang sha-nya sudah basi, seperti aslinya
function github(t, { awal = null, jeda = 0, status, berkas = 'pengunjung.csv' } = {}) {
  const g = { isi: awal, versi: 0, tulis: 0, kepala: null };
  const kirim = (s, o) => new Response(JSON.stringify(o || {}), { status: s });
  t.mock.method(globalThis, 'fetch', async (url, o) => {
    assert.equal(url, 'https://api.github.com/repos/ego/data/contents/' + berkas);
    g.kepala = o.headers;
    if (status) return kirim(status);
    if (o.method !== 'PUT') {
      const r = g.isi == null ? kirim(404) : kirim(200, { sha: 'v' + g.versi, size: g.isi.length, content: Buffer.from(g.isi).toString('base64') });
      await new Promise((ok) => setTimeout(ok, jeda));
      return r;
    }
    const b = JSON.parse(o.body);
    if (g.isi == null ? b.sha : b.sha !== 'v' + g.versi) return kirim(409);
    g.isi = Buffer.from(b.content, 'base64').toString(); g.versi++; g.tulis++;
    return kirim(200);
  });
  return g;
}

test('isian pertama membuat berkas beserta judul kolomnya, isian berikutnya menambah baris', async (t) => {
  const g = github(t);
  assert.equal((await minta(d())).status, 200);
  assert.equal((await minta(d({ kode: 'xyz789xyz789', nama: 'Ayu 🌸', hubungan: 'sepupu, "yang bungsu"' }))).status, 200);
  const b = g.isi.trim().split('\r\n');
  assert.equal(b.length, 3);
  assert.equal(b[0], 'Waktu (WIB),Nama panggilan,Siapanya Ego / tahu dari mana,Kode');
  assert.match(b[1], /^"\d{4}-\d\d-\d\d \d\d:\d\d","Dita","teman kuliah","abc123abc123abc1"$/);
  assert.match(b[2], /,"Ayu 🌸","sepupu, ""yang bungsu""","xyz789xyz789"$/);
  assert.equal(g.kepala.authorization, 'Bearer rahasia');
});
test('judul kolom lama diganti tanpa menyentuh baris yang sudah ada', async (t) => {
  const lama = '"2027-01-02 08:00","Budi","sepupu","abcabcabcabc"\r\n';
  const g = github(t, { awal: 'Waktu (WIB),Nama panggilan,Siapanya Ego,Kode\r\n' + lama });
  await minta(d({ hubungan: 'Threads' }));
  const b = g.isi.split('\r\n');
  assert.equal(b[0], 'Waktu (WIB),Nama panggilan,Siapanya Ego / tahu dari mana,Kode');
  assert.equal(b[1] + '\r\n', lama); assert.match(b[2], /"Dita","Threads"/); assert.equal(b.length, 4);
});
test('masukan umum dan laporan soal masuk ke masukan.csv, lengkap dengan nomor soal dan urutan pilihannya', async (t) => {
  const g = github(t, { berkas: 'masukan.csv' }), jalur = { jalur: '/api/masukan' };
  // Versi web yang masih tersimpan di HP bisa tetap mengirim nama; nama itu tidak boleh tercatat
  const m = (o) => ({ kode: 'abc123abc123abc1', nama: 'Dita', isi: 'Tambah\nsoal deret', ...o });
  assert.equal((await minta(m(), jalur)).status, 200);
  assert.equal((await minta(m({ kode: 'xyz789xyz789', isi: 'Harusnya B', soal: 'to04-tiu-27', urutan: 'DBACE' }), jalur)).status, 200);
  const b = g.isi.trim().split('\r\n');
  assert.equal(b[0], 'Waktu (WIB),Masukan,Nomor soal,Urutan pilihan,Kode');
  assert.match(b[1], /^"[^"]+","Tambah soal deret","","","abc123abc123abc1"$/);
  assert.match(b[2], /^"[^"]+","Harusnya B","to04-tiu-27","DBACE","xyz789xyz789"$/);
  assert.ok(!g.isi.includes('Dita'));
  assert.equal((await minta(m({ isi: ' ' }), jalur)).status, 400);
  assert.equal((await minta(m({ kode: 'panjang00000', isi: '"'.repeat(500), soal: 'y'.repeat(80) }), jalur)).status, 200);
});
test('kolom nama di masukan.csv versi lama dibuang, isi lainnya tetap', async (t) => {
  const g = github(t, { berkas: 'masukan.csv', awal: 'Waktu (WIB),Nama panggilan,Masukan,Nomor soal,Urutan pilihan,Kode\r\n"2027-01-02 10:25","Budi ""B"", S","Bagus, ""lanjut""","","","aaaaaaaaaaaa"\r\n"2027-01-02 10:26","","Tes","twk-x15","ABCDE","bbbbbbbbbbbb"\r\n' });
  await minta({ kode: 'cccccccccccc', isi: 'Baru' }, { jalur: '/api/masukan' });
  const b = g.isi.trim().split('\r\n');
  assert.deepEqual(b.slice(0, 3), ['Waktu (WIB),Masukan,Nomor soal,Urutan pilihan,Kode', '"2027-01-02 10:25","Bagus, ""lanjut""","","","aaaaaaaaaaaa"', '"2027-01-02 10:26","Tes","twk-x15","ABCDE","bbbbbbbbbbbb"']);
  assert.match(b[3], /^"[^"]+","Baru","","","cccccccccccc"$/); assert.equal(b.length, 4);
  await minta({ kode: 'dddddddddddd', isi: 'Lagi' }, { jalur: '/api/masukan' });
  assert.ok(g.isi.startsWith(b.join('\r\n')), 'baris yang sudah benar tidak diubah lagi');
});
test('kiriman ulang dari browser yang sama tidak dicatat dua kali', async (t) => {
  const g = github(t);
  await minta(d()); assert.equal((await minta(d())).status, 200);
  assert.equal(g.tulis, 1);
});
test('empat orang mengisi bersamaan: semuanya tercatat', async (t) => {
  const g = github(t, { jeda: 5 });
  const r = await Promise.all([1, 2, 3, 4].map((i) => minta(d({ kode: 'kodeacak0000' + i, nama: 'Orang' + i }))));
  assert.deepEqual(r.map((x) => x.status), [200, 200, 200, 200]);
  for (const i of [1, 2, 3, 4]) assert.ok(g.isi.includes('"Orang' + i + '"'));
});
test('waktu ditulis dalam WIB, rumus dilumpuhkan, baris baru dan pembalik arah dibuang', () => {
  const F = Mod.FORM['/api/identitas'];
  assert.match(Mod.baris(F, d(), Date.UTC(2026, 11, 31, 18, 5)), /^"2027-01-01 01:05"/);
  assert.match(Mod.baris(F, d({ nama: '=HYPERLINK("x")' }), 0), /"'=HYPERLINK\(""x""\)"/);
  assert.deepEqual(Mod.periksa(F, d({ nama: '  Di\r\nta\u202E  ', hubungan: 'x'.repeat(200) })), { kode: 'abc123abc123abc1', nama: 'Di ta', hubungan: 'x'.repeat(80) });
});
test('isian kosong, rusak, terlalu besar, atau dari situs lain ditolak tanpa menyentuh GitHub', async (t) => {
  const g = github(t);
  for (const isi of [d({ nama: '   ' }), d({ hubungan: '' }), d({ nama: 5 }), d({ kode: '../../x' }), null, 'bukan json']) assert.equal((await minta(isi)).status, 400);
  assert.equal((await minta('x'.repeat(3000))).status, 413);
  assert.equal((await minta(d(), { origin: 'https://situs-lain.com' })).status, 403);
  assert.equal((await minta(d(), { origin: null })).status, 403);
  assert.equal((await minta(d(), { env: { ...ENV, PEMBATAS: { limit: async () => ({ success: false }) } } })).status, 429);
  assert.equal(g.kepala, null);
});
test('belum dipasangi token atau GitHub gagal: dijawab gagal, tanpa membocorkan apa pun', async (t) => {
  t.mock.method(console, 'error', () => {});
  assert.equal((await minta(d(), { env: { REPO_DATA: 'ego/data' } })).status, 503);
  github(t, { status: 401 });
  const r = await minta(d());
  assert.equal(r.status, 502); assert.deepEqual(await r.json(), { ok: false });
});
test('GET hanya menyebut siap atau belum, alamat lain 404, izin lintas situs hanya untuk dua alamat web', async () => {
  assert.deepEqual(await (await minta(null, { method: 'GET' })).json(), { siap: true });
  assert.deepEqual(await (await minta(null, { method: 'GET', env: {} })).json(), { siap: false });
  assert.equal((await minta(null, { method: 'GET', jalur: '/pengunjung.csv' })).status, 404);
  const o = async (origin) => (await minta(null, { method: 'OPTIONS', origin })).headers.get('access-control-allow-origin');
  assert.equal(await o('https://egooo-0-0-0.github.io'), 'https://egooo-0-0-0.github.io');
  assert.equal(await o('https://situs-lain.com'), null);
});
