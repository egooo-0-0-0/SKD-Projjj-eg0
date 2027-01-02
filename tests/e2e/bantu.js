/* Server kecil di subpath /teman-skd/ (meniru GitHub Pages) dan pembungkus halaman Playwright.
   Setiap skenario gagal otomatis kalau ada error konsol, permintaan 404, atau halaman meluber ke samping. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..');
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json' };
const AWALAN = '/teman-skd/';

// Tiap skenario memakai konteks browser sendiri, jadi aman dijalankan bersamaan
const bersamaan = (isi) => test.describe('skenario', { concurrency: 3 }, isi);
const HP = { width: 390, height: 844 };
const PC = { width: 1280, height: 800 };
let browser, server, U;

test.before(async () => {
  server = http.createServer((q, s) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    const file = p.startsWith(AWALAN) && path.join(ROOT, p.slice(AWALAN.length) || 'index.html');
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': JENIS[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(s);
  });
  await new Promise((ok) => server.listen(0, ok));
  U = `http://localhost:${server.address().port}${AWALAN}`;
  browser = await chromium.launch();
});
test.after(async () => { await browser.close(); server.close(); });

function skenario(nama, opsi, jalan) {
  if (typeof opsi === 'function') { jalan = opsi; opsi = {}; }
  test(nama, { timeout: 60000 }, async () => {
    // kenalan dan masukan: true membiarkan formnya muncul sendiri; skenario lain dianggap sudah melewatinya
    const { jam, kenalan, masukan, abaikanJaringan, ...konteks } = opsi;
    const c = await browser.newContext({ viewport: HP, serviceWorkers: 'block', ...konteks });
    const p = await c.newPage();
    const error = [];
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => error.push(e.message));
    p.on('console', (m) => m.type() === 'error' && error.push(m.text()));
    p.on('response', (r) => r.status() >= 400 && error.push(r.status() + ' ' + r.url()));
    p.on('dialog', (d) => d.accept());
    if (!kenalan) await c.addInitScript(() => { try { localStorage.setItem('temanskd-kenalan', '{"terkirim":true}'); } catch (e) { /* halaman kosong */ } });
    if (!masukan) await c.addInitScript(() => { try { if (!localStorage.getItem('temanskd-masukan')) localStorage.setItem('temanskd-masukan', '{"tampil":true}'); } catch (e) { /* halaman kosong */ } });
    if (jam) await p.clock.install({ time: new Date(jam) });
    const a = {
      p, c, U,
      // Buka rute; progres (opsional) dipasang dulu di localStorage
      async buka(rute = '', progres) {
        await p.goto(U + (progres ? 'data/rencana.json' : rute));
        if (progres) { await p.evaluate((s) => localStorage.setItem('temanskd', JSON.stringify(s)), progres); await p.goto(U + rute); }
        await p.waitForSelector('#memuat', { state: 'detached' });
      },
      ke: async (rute) => { await p.evaluate((h) => { location.hash = h; }, rute); await p.waitForTimeout(30); },
      klik: (s) => p.locator(s).first().click(),
      teks: (s) => p.locator(s).first().innerText(),
      // Menunggu sampai jumlah elemen sesuai, karena pindah rute baru digambar setelah hashchange
      async jumlah(s, n) {
        const batas = Date.now() + 4000; let k;
        while ((k = await p.locator(s).count()) !== n && Date.now() < batas) await p.waitForTimeout(20);
        assert.equal(k, n, s);
      },
      simpanan: () => p.evaluate(() => JSON.parse(localStorage.getItem('temanskd') || '{}')),
      hash: () => p.evaluate(() => location.hash),
      async tidakMeluber(di) {
        // Diukur per elemen, karena .app memotong yang lewat tepi layar sehingga scrollWidth saja tidak cukup
        const o = await p.evaluate(() => {
          const bisaGeser = (e) => { for (let q = e.parentElement; q; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX) && q.scrollWidth > q.clientWidth) return true; return false; };
          const keluar = [...document.querySelectorAll('.isi *, .nav *, dialog[open] *')].filter((e) => {
            const k = e.getBoundingClientRect();
            return k.width && k.height && (k.right > innerWidth + 1 || k.left < -1) && !e.closest('svg') && !bisaGeser(e);
          }).map((e) => `${e.tagName}.${e.className} ${e.textContent.slice(0, 30)}`);
          if (document.documentElement.scrollWidth > innerWidth) keluar.push('halaman');
          return keluar.slice(0, 5);
        });
        assert.deepEqual(o, [], `${di} meluber`);
      },
      // Kerjakan latihan sampai habis dengan opsi pertama; mengembalikan subtes tiap soal
      async latihan(tiapSoal, sesudahJawab) {
        const tes = [];
        await p.waitForSelector('.op');
        while (await p.locator('.op').count()) {
          tes.push((await a.teks('.label-tes')).split(':')[0]);
          if (tiapSoal) await tiapSoal();
          await a.klik('.op');
          if (sesudahJawab) { await p.waitForSelector('.umpan'); await sesudahJawab(); }
          await a.klik('[data-act=lanjut-latihan]');
        }
        return tes;
      }
    };
    try { await jalan(a); assert.deepEqual(abaikanJaringan ? error.filter((e) => !/Failed to load resource|^503 /.test(e)) : error, [], 'error di konsol'); } finally { await c.close(); }
  });
}
const data = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
const bank = Object.fromEntries(['twk', 'tiu', 'tkp'].flatMap((f) => { const j = data(`soal-${f}.json`); return j.soal.map((q) => [q.id, { ...q, subtes: j.subtes }]); }));
// Soal sesi tryout tetap: terpisah dari bank latihan, tetapi dinilai dengan cara yang sama
const sesi = data('tryout/indeks.json').sesi.map((s) => data('tryout/' + s.berkas)), arsip = data('tryout/arsip-1.json');
sesi.concat(arsip).forEach((s) => s.soal.forEach((q) => { bank[q.id] = q; }));
const kunciItem = (it) => { if (it.g) return it.g.kunci; const q = bank[it.r]; return it.p.indexOf(q.skor ? q.skor.indexOf(5) : q.kunci); };
module.exports = { bersamaan, skenario, assert, data, bank, sesi, arsip, kunciItem, HP, PC };
