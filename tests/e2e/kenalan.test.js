const { bersamaan, skenario, assert, HP } = require('./bantu.js');
const DLG = '#dlg-kenalan[open]';
const simpanan = (a) => a.p.evaluate(() => JSON.parse(localStorage.getItem('temanskd-kenalan')));
// Server penerima ditiru; mengembalikan daftar isian yang sampai
async function penerima(a, status = () => 200) {
  const masuk = [];
  await a.p.route('**/api/identitas', (r) => {
    const s = status(masuk.length);
    if (r.request().method() === 'POST') masuk.push(r.request().postDataJSON());
    return s ? r.fulfill({ status: s, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{}' }) : r.abort();
  });
  return masuk;
}

bersamaan(() => {
for (const [nama, viewport, set] of [['HP 360, terang', { width: 360, height: 640 }, { tema: 'terang' }], ['HP 320, gelap, teks terbesar', { width: 320, height: 568 }, { tema: 'gelap', teks: 'sangat-besar' }], ['HP miring', { width: 740, height: 360 }, {}]]) {
  skenario(`form muncul saat pertama dibuka dan muat di layar: ${nama}`, { viewport, kenalan: true }, async (a) => {
    await penerima(a);
    await a.buka('', { v: 2, set });
    await a.p.waitForSelector(DLG);
    await a.tidakMeluber('form kenalan');
    await a.p.locator(DLG + ' [type=submit]').scrollIntoViewIfNeeded();
    assert.ok(await a.p.locator(DLG + ' [type=submit]').isVisible());
  });
}
skenario('form tidak bisa ditutup tanpa diisi, lalu tidak pernah muncul lagi', { viewport: HP, kenalan: true }, async (a) => {
  const masuk = await penerima(a);
  await a.buka();
  await a.p.waitForSelector(DLG);
  for (let i = 0; i < 4; i++) await a.p.keyboard.press('Escape');
  await a.p.mouse.click(5, 5);
  await a.ke('#/soal'); await a.ke('#/hari-ini');
  await a.jumlah(DLG, 1);
  // Kosong atau spasi saja ditolak dan kolomnya ditunjuk
  await a.klik(DLG + ' [type=submit]');
  assert.deepEqual([await a.p.locator('#galat-nama').isVisible(), await a.p.locator('#galat-hubungan').isVisible()], [true, true]);
  await a.p.fill('#k-nama', '   '); await a.p.fill('#k-hubungan', 'teman kuliah'); await a.klik(DLG + ' [type=submit]');
  assert.deepEqual([await a.p.locator('#galat-nama').isVisible(), await a.p.locator('#galat-hubungan').isVisible()], [true, false]);
  await a.jumlah(DLG, 1);
  assert.equal(masuk.length, 0);
  await a.p.fill('#k-nama', ' Dita '); await a.p.keyboard.press('Enter');
  await a.jumlah(DLG, 0);
  await a.p.waitForFunction(() => JSON.parse(localStorage.getItem('temanskd-kenalan')).terkirim);
  assert.deepEqual([masuk.length, masuk[0].nama, masuk[0].hubungan], [1, 'Dita', 'teman kuliah']);
  assert.match(masuk[0].kode, /^[a-z0-9]{16}$/);
  await a.p.reload(); await a.p.waitForSelector('.papan');
  await a.jumlah(DLG, 0);
  // Menghapus progres belajar tidak memunculkan form lagi
  await a.ke('#/progres'); await a.klik('[data-act=hapus-semua]'); await a.p.reload(); await a.p.waitForSelector('main h1');
  await a.jumlah(DLG, 0);
  assert.equal(masuk.length, 1);
});
skenario('gagal terkirim: tetap bisa dipakai dan dikirim ulang dengan kode yang sama', { kenalan: true, abaikanJaringan: true }, async (a) => {
  const masuk = await penerima(a, (n) => [0, 503, 200][n]);
  await a.buka();
  await a.p.fill('#k-nama', 'Raka'); await a.p.fill('#k-hubungan', 'adik kelas'); await a.klik(DLG + ' [type=submit]');
  await a.jumlah(DLG, 0);
  assert.equal((await simpanan(a)).terkirim, false);
  await a.p.reload(); await a.p.waitForSelector('.papan'); await a.jumlah(DLG, 0);
  await a.p.reload(); await a.p.waitForFunction(() => JSON.parse(localStorage.getItem('temanskd-kenalan')).terkirim);
  await a.p.reload(); await a.p.waitForSelector('.papan');
  assert.equal(masuk.length, 3);
  assert.equal(new Set(masuk.map((m) => m.kode)).size, 1);
});
skenario('tryout yang sedang berjalan tidak tertutup form', { kenalan: true }, async (a) => {
  await penerima(a);
  await a.buka();
  await a.p.evaluate(() => { localStorage.setItem('temanskd-kenalan', '{"terkirim":true}'); });
  await a.p.reload(); await a.p.waitForSelector('.papan');
  await a.ke('#/soal/tryout'); await a.klik('[data-act=mulai-tryout][data-mode=mini]'); await a.p.waitForSelector('.cat-atas');
  await a.p.evaluate(() => { localStorage.removeItem('temanskd-kenalan'); });
  await a.p.reload(); await a.p.waitForSelector('.cat-atas');
  await a.jumlah(DLG, 0);
  await a.ke('#/hari-ini');
  await a.jumlah(DLG, 1);
});
});
