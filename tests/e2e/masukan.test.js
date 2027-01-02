const { bersamaan, skenario, assert, bank, sesi, HP } = require('./bantu.js');
const DLG = '#dlg-masukan[open]';
const antrean = (a) => a.p.evaluate(() => JSON.parse(localStorage.getItem('temanskd-masukan')).antre || []);
async function penerima(a, status = () => 200) {
  const masuk = [];
  await a.p.route('**/api/masukan', (r) => {
    const s = status(masuk.length);
    if (r.request().method() === 'POST') masuk.push(r.request().postDataJSON());
    return s ? r.fulfill({ status: s, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{}' }) : r.abort();
  });
  return masuk;
}
const sampai = async (a, masuk, n) => { for (let i = 0; i < 100 && masuk.length < n; i++) await a.p.waitForTimeout(20); assert.equal(masuk.length, n); };
const namai = (a, nama) => a.c.addInitScript((n) => localStorage.setItem('temanskd-kenalan', JSON.stringify({ terkirim: true, nama: n })), nama);

bersamaan(() => {
for (const [nama, viewport, set] of [['HP 360, terang', { width: 360, height: 640 }, { tema: 'terang' }], ['HP 320, gelap, teks terbesar', { width: 320, height: 568 }, { tema: 'gelap', teks: 'sangat-besar' }], ['HP miring', { width: 740, height: 360 }, {}]]) {
  skenario(`form masukan muat di layar walau namanya panjang: ${nama}`, { viewport }, async (a) => {
    await namai(a, 'Muhammadabdurrahmanalfarizikusumawardana');
    await a.buka('', { v: 2, set });
    await a.klik('[data-act=masukan]'); await a.p.waitForSelector(DLG);
    await a.tidakMeluber('form masukan');
    await a.p.locator(DLG + ' [type=submit]').scrollIntoViewIfNeeded();
    assert.ok(await a.p.locator(DLG + ' [type=submit]').isVisible());
  });
}
skenario('muncul sendiri sekali setelah 10 soal, bisa ditutup, dan tidak muncul saat tryout berjalan', { viewport: HP, masukan: true }, async (a) => {
  await a.buka('', { v: 2, stat: { bahasa: { n: 9, b: 5 } } }); await a.p.waitForSelector('.papan'); await a.jumlah(DLG, 0);
  await a.buka('', { v: 2, stat: { bahasa: { n: 6, b: 5 }, deret: { n: 4, b: 1 } } }); await a.jumlah(DLG, 1);
  await a.klik('[data-tutup]'); await a.jumlah(DLG, 0);
  await a.p.reload(); await a.p.waitForSelector('.papan'); await a.ke('#/soal'); await a.ke('#/hari-ini'); await a.jumlah(DLG, 0);
  await a.p.evaluate(() => localStorage.removeItem('temanskd-masukan'));
  await a.ke('#/soal/tryout'); await a.klik('[data-act=mulai-tryout][data-mode=mini]'); await a.p.waitForSelector('.cat-atas');
  await a.ke('#/hari-ini'); await a.p.waitForSelector('.papan'); await a.jumlah(DLG, 0);
});
skenario('masukan umum: kosong ditolak, lalu terkirim dengan nama dari form kenalan', { viewport: HP }, async (a) => {
  const masuk = await penerima(a);
  await namai(a, 'Dita');
  await a.buka('#/progres'); await a.klik('[data-act=masukan]'); await a.p.waitForSelector(DLG);
  assert.equal(await a.teks(DLG + ' [type=submit]'), 'Kirim sebagai Dita');
  await a.p.fill('#m-isi', '  '); await a.klik(DLG + ' [type=submit]');
  assert.ok(await a.p.locator('#galat-isi').isVisible()); assert.equal(masuk.length, 0);
  await a.p.fill('#m-isi', ' Tambah soal deret '); await a.klik(DLG + ' [type=submit]');
  await a.jumlah(DLG, 0); await sampai(a, masuk, 1);
  await a.p.waitForFunction(() => /sudah terkirim/.test(document.getElementById('toast').textContent));
  assert.deepEqual({ ...masuk[0], kode: '' }, { kode: '', nama: 'Dita', isi: 'Tambah soal deret', soal: '', urutan: '' });
  assert.deepEqual(await antrean(a), []);
  await a.klik('[data-act=masukan]'); assert.equal(await a.p.inputValue('#m-isi'), '');
});
skenario('lapor dari latihan: id soal dan urutan pilihan yang dilihat ikut terkirim', { viewport: HP }, async (a) => {
  const masuk = await penerima(a);
  await a.buka('#/soal'); await a.klik('main [data-topik=silogisme]'); await a.p.waitForSelector('.op');
  await a.jumlah('[data-act=lapor]', 0);
  const tampak = await a.p.locator('.op').allInnerTexts();
  await a.klik('.op'); await a.klik('[data-act=lapor]'); await a.p.waitForSelector(DLG);
  assert.equal(await a.teks('#h-masukan'), 'Laporkan soal ini');
  await a.p.fill('#m-isi', 'Harusnya B'); await a.klik(DLG + ' [type=submit]'); await sampai(a, masuk, 1);
  const q = bank[masuk[0].soal];
  assert.equal(q.topik, 'silogisme'); assert.match(masuk[0].urutan, /^[A-E]{5}$/);
  [...masuk[0].urutan].forEach((h, i) => assert.ok(tampak[i].includes(q.opsi['ABCDE'.indexOf(h)]), `pilihan ${i + 1}`));
  // Tulisan yang belum dikirim tidak terbawa ke soal berikutnya
  await a.klik('[data-act=lapor]'); await a.p.fill('#m-isi', 'belum jadi'); await a.klik('[data-tutup]');
  await a.klik('[data-act=lanjut-latihan]'); await a.klik('.op'); await a.klik('[data-act=lapor]');
  assert.equal(await a.p.inputValue('#m-isi'), '');
});
skenario('lapor dari pembahasan tryout, soal otomatis, dan log kesalahan', { viewport: HP }, async (a) => {
  const masuk = await penerima(a), s = sesi[3].soal;
  const lapor = async (n) => { await a.klik('[data-act=lapor]:visible'); await a.p.fill('#m-isi', 'cek'); await a.klik(DLG + ' [type=submit]'); await sampai(a, masuk, n); return masuk[n - 1]; };
  await a.buka('#/hasil/t1/bahas/3', { v: 2, salah: ['gen-deret-7'], log: { 'gen-deret-7': { s: 1 } }, tryout: [{ id: 't1', mode: 'penuh', sesi: 'sesi-4', edisi: 2, tgl: '2026-12-28', mulai: 1, durasi: 1000, skor: { TWK: 1, TIU: 1, TKP: 1 }, total: 3,
    topik: {}, items: s.map((q) => ({ r: q.id, p: [3, 1, 0, 2, 4] })), jawab: s.map(() => 0), faktor: 1 }] });
  await a.p.waitForSelector('.umpan');
  assert.deepEqual([(await lapor(1)).soal, masuk[0].urutan], [s[3].id, 'DBACE']);
  await a.ke('#/log'); await a.klik('.log summary');
  assert.deepEqual([(await lapor(2)).soal, masuk[1].urutan], ['gen-deret-7', '']);
});
skenario('gagal terkirim: disimpan, lalu dikirim ulang berurutan dengan kode yang sama', { abaikanJaringan: true }, async (a) => {
  const masuk = await penerima(a, (n) => (n < 2 ? 503 : 200));
  await a.buka();
  for (const isi of ['satu', 'dua']) { await a.klik('[data-act=masukan]'); await a.p.fill('#m-isi', isi); await a.klik(DLG + ' [type=submit]'); await a.jumlah(DLG, 0); }
  await a.p.waitForFunction(() => /Belum terkirim/.test(document.getElementById('toast').textContent));
  assert.equal((await antrean(a)).length, 2);
  await sampai(a, masuk, 2); await a.p.reload(); await sampai(a, masuk, 4);
  await a.p.waitForFunction(() => !JSON.parse(localStorage.getItem('temanskd-masukan')).antre.length);
  assert.deepEqual(masuk.slice(2).map((m) => m.isi), ['satu', 'dua']);
  assert.deepEqual(masuk.slice(2).map((m) => m.kode), masuk.slice(0, 2).map((m) => m.kode));
});
});
