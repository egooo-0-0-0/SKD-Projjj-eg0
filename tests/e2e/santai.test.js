const { bersamaan, skenario, assert, data, bank, PC } = require('./bantu.js');
const bintang = (l) => l + ' dari 4 bintang, ' + { 1: 'mudah', 2: 'sedang', 3: 'sulit', 4: 'sangat sulit' }[l];
const mulai = async (a, topik, n) => { await a.ke('#/soal'); if (n) await a.p.selectOption('#n-latihan', String(n)); await a.klik(`main [data-topik="${topik}"]`); };

bersamaan(() => {
skenario('sesi kilat 5 dan 10 menit', async (a) => {
  await a.buka();
  await a.klik('[data-act=kilat][data-menit="5"]'); assert.equal((await a.latihan()).length, 5);
  assert.match(await a.teks('main'), /Latihan sesi kilat/);
  await a.ke('#/hari-ini'); await a.klik('[data-act=kilat][data-menit="10"]'); assert.equal((await a.latihan()).length, 9);
});
// Semua topik diuji, dibagi tiga bagian supaya bisa berjalan bersamaan
for (const bagian of [0, 1, 2]) skenario('tiap topik 10 soal, bagian ' + (bagian + 1), async (a) => {
  await a.buka('#/soal');
  const semua = await a.p.$$eval('.chip[data-topik]', (e) => e.map((x) => x.dataset.topik));
  assert.ok(semua.length >= 20, String(semua.length));
  for (const t of semua.filter((_, i) => i % 3 === bagian)) { await mulai(a, t); assert.equal((await a.latihan()).length, 10, t); }
});
skenario('campuran selalu memuat 3 tes', async (a) => {
  await a.buka('#/soal');
  for (const n of [5, 10, 15]) { await mulai(a, 'campur', n); assert.equal(new Set(await a.latihan()).size, 3, 'campur ' + n); }
});
skenario('tingkat soal: tercampur merata, urutannya acak, paling banyak tiga beruntun', async (a) => {
  // Tingkat baru terlihat di pembahasan, jadi uji ini menitipkan tandanya di teks soal
  await a.p.route('**/data/soal-t*.json', async (r) => {
    const f = await (await r.fetch()).json();
    f.soal.forEach((q) => { q.q += ' [L' + (q.level || 1) + ']'; });
    await r.fulfill({ json: f });
  });
  await a.p.route('**/assets/gen.js*', async (r) => {
    const body = await (await r.fetch()).text();
    await r.fulfill({ contentType: 'text/javascript', body: body + ';(function () { var asli = Gen.buat; Gen.buat = function () { var g = asli.apply(Gen, arguments); g.q += " [L" + (g.level || 1) + "]"; return g; }; })();' });
  });
  await a.buka('#/soal');
  assert.equal(await a.p.locator('[data-act=set-level]').count(), 0, 'tidak ada tombol tingkat');
  assert.doesNotMatch(await a.teks('main'), /Medium|Hard|Extra|Sangat sulit/);
  const pola = new Set();
  for (const topik of ['silogisme', 'deret', 'figural-matriks', 'bahasa', 'anti-radikalisme', 'campur', 'campur-tiu']) {
    await mulai(a, topik, 10);
    const urut = [];
    await a.latihan(async () => {
      urut.push((await a.teks('main')).match(/\[L(\d)\]/)[1]);
      assert.doesNotMatch(await a.teks('main'), /Level soal|★/, 'level tidak tampil sebelum menjawab');
    }, async () => assert.equal(await a.p.locator('.umpan .bintang').getAttribute('aria-label'), bintang(urut[urut.length - 1])));
    for (const l of '1234') assert.ok(urut.filter((x) => x === l).length >= 2, topik + ' ' + urut.join(''));
    assert.doesNotMatch(urut.join(''), /(.)\1\1\1/, topik);
    pola.add(urut.join(''));
  }
  assert.ok(pola.size >= 6, 'urutan harus berbeda tiap sesi: ' + [...pola].join(' '));
});
for (const viewport of [undefined, PC]) skenario('perbandingan kuantitatif: tabel 2 dan 3 data' + (viewport ? ' (desktop)' : ' (HP)'), viewport ? { viewport } : {}, async (a) => {
  await a.buka(); await mulai(a, 'perbandingan-kuantitatif', 20);
  const baris = new Set();
  await a.p.waitForSelector('.op');
  assert.match(await a.teks('.label-tes'), /Fokus 2026/);
  while (await a.p.locator('.op').count()) {
    const n = await a.p.locator('main .tabel-wrap tbody tr').count();
    // Soal kecukupan data memakai dua pernyataan (1) dan (2), bukan tabel
    if (n) baris.add(n); else assert.match(await a.teks('main'), /\(1\)[\s\S]+\(2\)/);
    assert.ok([0, 2, 3].includes(n), 'baris ' + n);
    await a.tidakMeluber('tabel');
    await a.klik('.op'); await a.klik('[data-act=lanjut-latihan]');
  }
  assert.equal(baris.size, 2);
});
// Tabel harus selalu berbentuk tabel dan muat di layar: baris tetap baris, tidak ditumpuk, tidak perlu digeser, tidak ada kata yang terpotong
const bacaTabel = (a) => a.p.evaluate(() => [...document.querySelectorAll('main .tabel-wrap')].filter((w) => w.getClientRects().length).map((w) => {
  const t = w.querySelector('table'), r = document.createRange();
  const patah = [...t.querySelectorAll('td, th')].some((c) => c.firstChild && [...c.firstChild.data.matchAll(/\p{L}{2,}/gu)].some((m) => {
    r.setStart(c.firstChild, m.index); r.setEnd(c.firstChild, m.index + m[0].length);
    return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1;
  }));
  const sebaris = [...t.rows].every((b) => getComputedStyle(b).display === 'table-row' && new Set([...b.cells].map((c) => Math.round(c.getBoundingClientRect().top))).size === 1);
  return { huruf: parseFloat(getComputedStyle(t).fontSize), sebaris, patah, geser: w.scrollWidth > w.clientWidth + 1, isi: t.rows[0].textContent };
}));
const cekTabel = (t, min, maks) => t.forEach((x) => { assert.ok(x.sebaris && !x.patah && !x.geser && x.huruf >= min && x.huruf <= maks, JSON.stringify(x)); });
const HP_KECIL = { width: 360, height: 740 };
for (const [nama, viewport, teks, min, maks] of [['HP', HP_KECIL, '', 10.5, 14], ['HP, teks terbesar', HP_KECIL, 'sangat-besar', 11, 17], ['desktop', PC, '', 15, 17]]) skenario('tabel soal tetap berbentuk tabel dan muat: ' + nama, { viewport }, async (a) => {
  const id = Object.values(bank).filter((q) => q.tabel).map((q) => q.id).slice(0, 110);
  await a.buka('#/log', { v: 2, set: { teks }, salah: id, log: Object.fromEntries(id.map((i) => [i, { s: 1 }])) });
  await a.p.evaluate(() => document.querySelectorAll('.log details').forEach((d) => { d.open = true; }));
  await a.p.waitForTimeout(400);
  const t = await bacaTabel(a);
  assert.ok(t.length > 60, String(t.length)); cekTabel(t, min, maks);
  await a.tidakMeluber('tabel soal');
});
skenario('tabel materi tetap berbentuk tabel dan muat di HP', { viewport: HP_KECIL }, async (a) => {
  const slide = data('materi.json').bab.flatMap((b) => b.slide.flatMap((s, i) => (s.tabel ? [b.id + '/' + i] : [])));
  await a.buka('#/materi');
  assert.ok(slide.length > 30);
  for (const s of slide) { await a.ke('#/materi/' + s); const t = await bacaTabel(a); assert.equal(t.length, 1, s); cekTabel(t, 12, 18); }
});
for (const viewport of [undefined, PC]) skenario('matriks 3x3 tampil dan bisa diperbesar' + (viewport ? ' (desktop)' : ' (HP)'), viewport ? { viewport } : {}, async (a) => {
  await a.buka(); await mulai(a, 'figural-matriks', 5);
  await a.p.waitForSelector('main .fig-matriks');
  await a.jumlah('main .fig-matriks .sel', 9);
  const lebar = (s) => a.p.locator(s).first().evaluate((e) => e.getBoundingClientRect().width);
  const kecil = await lebar('main .fig-matriks .sel');
  await a.klik('[data-act=perbesar]');
  await a.jumlah('#zoom-isi .sel', 9);
  assert.ok(await lebar('#zoom-isi .sel') > kecil * 1.15);
  await a.tidakMeluber('zoom');
  await a.p.keyboard.press('Escape');
  await a.jumlah('dialog[open]', 0);
});
for (const topik of ['figural-serial', 'figural-analogi', 'figural-matriks']) for (const viewport of [undefined, PC]) skenario(topik + ': pola tidak berulang sebelum semua keluar, gambar tampil' + (viewport ? ' (desktop)' : ' (HP)'), viewport ? { viewport } : {}, async (a) => {
  await a.buka('#/soal'); await mulai(a, topik, 10);
  const kotak = { 'figural-serial': 4, 'figural-analogi': 3, 'figural-matriks': 8 }[topik];
  await a.latihan(async () => {
    assert.equal(await a.p.locator('main .fig-wadah svg').count(), kotak);
    assert.equal(await a.p.locator('.op svg').count(), 5);
    // Tiap gambar punya isi yang terlihat. Satu garis tegak punya lebar 0, jadi cukup salah satu ukurannya yang dicek
    const isi = await a.p.locator('main .fig-wadah svg, .op svg').evaluateAll((s) => s.map((x) => { const b = x.getBBox(); return Math.max(b.width, b.height) > 10 && x.getBoundingClientRect().width > 40; }));
    assert.ok(isi.every(Boolean));
    await a.tidakMeluber(topik);
  });
  const pola = await a.p.evaluate((t) => { const s = JSON.parse(localStorage.getItem('temanskd')); return [s.salah.filter((x) => x.startsWith('gen-' + t)).map((x) => x.split('-')[1]), [1, 2, 3, 4].map((l) => window.Gen.pola('figural-' + t, l))]; }, topik.slice(8));
  // Sepuluh soal berarti paling banyak tiga per tingkat, dan tiap tingkat punya minimal empat pola
  assert.equal(new Set(pola[0]).size, pola[0].length, 'pola berulang: ' + pola[0]);
  assert.ok(pola[1].every((x) => x.length >= 4));
});
skenario('TKP: rincian nilai 5, 4, 3 sesuai skor soal', async (a) => {
  await a.buka(); await mulai(a, 'adaptasi-tik', 5); await a.p.waitForSelector('.op');
  const teks = await a.teks('.soal-teks'), q = Object.values(bank).find((x) => x.q === teks);
  await a.klik('.op'); await a.p.waitForSelector('.gradasi');
  await a.p.evaluate(() => { document.querySelector('.gradasi').open = true; });
  const li = await a.p.locator('.gradasi li').allInnerTexts();
  [5, 4, 3].forEach((n, i) => { assert.ok(li[i].startsWith(String(n)), li[i]); assert.ok(li[i].includes(q.opsi[q.skor.indexOf(n)])); });
});
skenario('umpan balik TKP bertingkat: 5 dan 4 hijau, 3 kuning, 2 dan 1 merah', async (a) => {
  await a.buka();
  for (const [nilai, kelas] of [[5, 'ok'], [4, 'ok'], [3, 'sedang'], [2, 'no'], [1, 'no']]) {
    await mulai(a, 'jejaring-kerja', 5); await a.p.waitForSelector('.op');
    const teks = await a.teks('.soal-teks'), q = Object.values(bank).find((x) => x.q === teks);
    const opsi = await a.p.locator('.op .teks').allInnerTexts();
    await a.klik(`.op >> nth=${opsi.indexOf(q.opsi[q.skor.indexOf(nilai)])}`);
    await a.p.waitForSelector('.umpan.' + kelas);
    // Nilai 4 ke atas tidak masuk log kesalahan
    assert.equal((await a.simpanan()).salah.includes(q.id), nilai < 4, 'nilai ' + nilai);
    await a.klik('text=Berhenti');
  }
});
skenario('log: salah otomatis masuk, tebak dan ragu bisa ditandai, soal otomatis ikut', async (a) => {
  await a.buka(); await mulai(a, 'figural-matriks', 20); await a.latihan();
  const n = (await a.simpanan()).salah.length;
  assert.ok(n > 5 && (await a.simpanan()).salah.every((id) => /^gen-matriks[a-z]*-/.test(id)));
  assert.match(await a.teks('main'), new RegExp(n + ' soal masuk log'));
  await a.klik('main [data-topik=ulang]'); await a.p.waitForSelector('.fig-matriks');
  // Jawab benar tetapi menebak: tetap di log dengan tanda Tebak
  await a.ke('#/hari-ini'); await a.klik('.pintasan a[href="#/log"]');
  await a.jumlah('.log details', n);
  await a.klik('.log summary'); await a.p.waitForSelector('.log-isi .umpan svg');
  await a.tidakMeluber('log');
  await a.klik('[data-act=hapus-log]'); await a.jumlah('.log details', n - 1);
  await mulai(a, 'silogisme', 5); await a.p.waitForSelector('.op');
  const teks = await a.teks('.soal-teks'), q = Object.values(bank).find((x) => x.q === teks);
  await a.p.locator('.op', { has: a.p.getByText(q.opsi[q.kunci], { exact: true }) }).click();
  await a.p.waitForSelector('.umpan.ok'); assert.ok(!(await a.simpanan()).salah.includes(q.id));
  await a.klik('[data-act=yakin][data-v=tebak]');
  assert.deepEqual((await a.simpanan()).log[q.id], { y: 'tebak' });
  await a.ke('#/log/tebak'); await a.jumlah('.log details', 1);
  await a.ke('#/log/ragu'); assert.match(await a.teks('main'), /Tidak ada soal dengan tanda ini/);
});
skenario('kartu SM-2: jadwal per tombol, kartu lupa diulang lalu muncul besok', { jam: '2026-12-24T08:00' }, async (a) => {
  const [k] = data('kartu.json').kartu;
  await a.buka('#/kartu', { v: 2, kartu: { [k.id]: { n: 2, i: 6, e: 2.5, d: '2026-12-23', b: 3 } } });
  await a.klik('[data-act=mulai-kartu][data-n="10"]');
  assert.equal(await a.teks('.depan'), k.depan); // jatuh tempo didahulukan
  await a.klik('[data-act=buka-kartu]');
  assert.deepEqual((await a.p.locator('.bar-kartu .btn').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['Lupa besok', 'Sulit 15 hari', 'Ingat 15 hari', 'Mudah 15 hari']);
  await a.klik('[data-act=nilai-kartu][data-q="4"]');
  for (let i = 0; i < 9; i++) { await a.klik('[data-act=buka-kartu]'); await a.klik('[data-act=nilai-kartu][data-q="1"]'); }
  for (let i = 0; i < 9; i++) { await a.klik('[data-act=buka-kartu]'); await a.jumlah('.bar-kartu .btn', 2); await a.klik('[data-act=nilai-kartu][data-q="4"]'); }
  assert.match(await a.teks('main'), /1 kartu diingat, 9 perlu diulang/);
  const st = Object.values((await a.simpanan()).kartu);
  assert.equal(st.filter((x) => x.d === '2026-12-25' && x.i === 1).length, 9);
  assert.equal(st.filter((x) => x.d === '2027-01-08').length, 1);
});
skenario('Pomodoro: alarm jelas saat habis, lalu istirahat, lalu berhenti', { jam: '2026-12-24T08:00' }, async (a) => {
  await a.p.addInitScript(() => {
    window.nada = 0;
    const asli = window.AudioContext.prototype.createOscillator;
    window.AudioContext.prototype.createOscillator = function () { window.nada++; return asli.call(this); };
  });
  await a.buka(); await a.klik('[data-act=fokus-mulai]');
  await a.p.clock.runFor(24 * 60000); await a.jumlah('#dlg-alarm[open]', 0);
  assert.match(await a.teks('[data-fokus]'), /^(1:00|0:59)$/);
  await a.p.clock.runFor(61000);
  await a.p.waitForSelector('#dlg-alarm[open]');
  assert.match(await a.p.title(), /Waktu habis/);
  const n1 = await a.p.evaluate(() => window.nada); assert.ok(n1 >= 3);
  await a.p.clock.runFor(6000); assert.ok(await a.p.evaluate(() => window.nada) > n1, 'alarm berulang');
  await a.klik('[data-act=alarm-rehat]');
  await a.p.waitForFunction(() => !/Waktu habis/.test(document.title)); assert.match(await a.teks('.fokus'), /Istirahat dulu/);
  await a.p.clock.runFor(5 * 60000 + 1000);
  assert.match(await a.teks('#dlg-alarm'), /Istirahat selesai/);
  await a.klik('#dlg-alarm [data-act=tutup-dlg]');
  const n2 = await a.p.evaluate(() => window.nada); await a.p.clock.runFor(10000);
  assert.equal(await a.p.evaluate(() => window.nada), n2, 'alarm sudah mati');
  await a.jumlah('[data-act=fokus-mulai]', 1);
});
skenario('keyboard di latihan: panah memindah fokus, spasi memilih', async (a) => {
  await a.buka(); await mulai(a, 'bahasa'); await a.p.waitForSelector('.op');
  await a.p.focus('.op input');
  await a.p.keyboard.press('ArrowDown'); await a.jumlah('.umpan', 0);
  await a.p.keyboard.press('ArrowDown'); await a.p.keyboard.press('Space');
  assert.equal(await a.p.locator('.op input:checked').getAttribute('value'), '2');
  await a.p.evaluate(() => window.scrollTo(0, 9999)); await a.klik('[data-act=lanjut-latihan]');
  assert.ok(await a.p.evaluate(() => window.scrollY) < 5);
});
});
