/* Service worker: simpan semua file app supaya bisa dipakai offline.
   Ganti VERSI setiap kali isi app berubah. Awalan 'temanskd-' wajib: situs lain di domain github.io yang sama
   berbagi tempat simpan, jadi hanya simpanan berawalan ini yang boleh dihapus. */
var VERSI = 'temanskd-v24';
// Halaman utama disimpan sebagai './', bukan 'index.html': Cloudflare mengalihkan /index.html ke /,
// dan browser menolak jawaban hasil pengalihan untuk membuka halaman.
var FILE = [
  './', 'manifest.webmanifest',
  'assets/app.css', 'assets/app.js', 'assets/skd.js', 'assets/gen.js', 'assets/figural.js', 'assets/tokoh.js', 'assets/kenalan.js', 'assets/masukan.js', 'assets/ikon.svg', 'assets/ikon-192.png',
  'assets/fonts/gabarito-latin-wght-normal.woff2',
  'assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2',
  'assets/fonts/plus-jakarta-sans-latin-wght-italic.woff2',
  'data/soal-twk.json', 'data/soal-tiu.json', 'data/soal-tkp.json',
  'data/materi.json', 'data/kartu.json', 'data/rencana.json', 'data/cara.json',
  'data/tryout/indeks.json', 'data/tryout/arsip-1.json',
  'data/tryout/sesi-1.json', 'data/tryout/sesi-2.json', 'data/tryout/sesi-3.json', 'data/tryout/sesi-4.json', 'data/tryout/sesi-5.json',
  'data/tryout/sesi-6.json', 'data/tryout/sesi-7.json', 'data/tryout/sesi-8.json', 'data/tryout/sesi-9.json', 'data/tryout/sesi-10.json',
  'data/tryout/sesi-11.json', 'data/tryout/sesi-12.json', 'data/tryout/sesi-13.json', 'data/tryout/sesi-14.json', 'data/tryout/sesi-15.json',
  'buku/Buku-Materi-SKD-2026.pdf'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(FILE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('temanskd-') === 0 && k !== VERSI; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Jaringan dulu supaya materi terbaru langsung masuk. Kalau offline, atau belum ada jawaban setelah 4 detik, pakai simpanan. */
var BATAS_MS = 4000;
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\.apk$/.test(u.pathname)) return; // APK tidak perlu disimpan di HP dua kali
  var jaringan = fetch(e.request).then(function (r) {
    if (r && r.ok) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(e.request, salin); }); }
    return r;
  });
  function simpanan() { return caches.open(VERSI).then(function (c) { return c.match(e.request, { ignoreSearch: true }); }); }
  e.respondWith(new Promise(function (selesai) {
    var waktu = setTimeout(function () { simpanan().then(function (m) { if (m) selesai(m); }); }, BATAS_MS);
    jaringan.then(function (r) { clearTimeout(waktu); selesai(r); }, function () {
      clearTimeout(waktu);
      simpanan().then(function (m) { return m || caches.match('./'); }).then(function (m) { selesai(m || Response.error()); });
    });
  }));
});
