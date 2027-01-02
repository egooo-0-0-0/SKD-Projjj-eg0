/* Form masukan: satu isian, dibuka lewat tombol "Tulis masukan", dan muncul sendiri satu kali setelah peserta cukup lama mencoba.
   Form yang sama dipakai tombol "Laporkan soal ini" di pembahasan. Bedanya, id soal dan urutan pilihannya ikut terkirim.
   Alur kirimnya sama dengan form kenalan: disimpan di browser dulu, dikirim ke server/identitas.mjs, dan dicoba lagi
   setiap web dibuka kalau gagal. Bedanya, form ini boleh ditutup dan boleh diisi berkali-kali. */
(function () {
  'use strict';
  var KEY = 'temanskd-masukan', MINIMAL_SOAL = 10;
  var TUJUAN = 'https://teman-skd.cpns-2026.workers.dev/api/masukan';
  var dlg = document.getElementById('dlg-masukan'), form = dlg.querySelector('form'), isi = form.elements.isi, galat = document.getElementById('galat-isi');
  var judul = document.getElementById('h-masukan'), tanya = form.querySelector('label'), tutup = dlg.querySelector('[data-tutup]');
  var mengirim = false, soal = null;

  function baca(kunci) { try { return JSON.parse(localStorage.getItem(kunci)) || {}; } catch (e) { return {}; } }
  // Dibaca ulang sebelum ditulis, karena web bisa terbuka di dua tab
  function ubah(f) {
    var d = baca(KEY);
    d.antre = Array.isArray(d.antre) ? d.antre : [];
    f(d);
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* penyimpanan diblokir: tetap dikirim sekali */ }
  }
  function kodeAcak() { var s = ''; while (s.length < 16) s += Math.random().toString(36).slice(2); return s.slice(0, 16); }
  function kirim(m) {
    return fetch(TUJUAN, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(m) }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      ubah(function (d) { d.antre = d.antre.filter(function (x) { return x.kode !== m.kode; }); });
    });
  }
  // Satu per satu, berhenti di kegagalan pertama. Sisanya menunggu web dibuka lagi.
  function kirimAntrean() {
    var m = (baca(KEY).antre || [])[0];
    if (!m || mengirim) return;
    mengirim = true;
    kirim(m).then(function () { mengirim = false; kirimAntrean(); }, function () { mengirim = false; });
  }
  function tandaiGalat(ada) { galat.hidden = !ada; isi.setAttribute('aria-invalid', String(ada)); }

  // lapor: { id, urutan } untuk laporan soal, kosong untuk masukan umum
  function buka(lapor) {
    if (dlg.open || !dlg.showModal) return;
    if ((soal && soal.id) !== (lapor && lapor.id)) isi.value = ''; // tulisan untuk soal lain jangan terbawa
    soal = lapor || null;
    judul.textContent = soal ? 'Laporkan soal ini' : 'Ada masukan?';
    tanya.textContent = soal ? 'Apa yang salah di soal ini?' : 'Apa yang perlu diperbaiki atau ditambah di Teman SKD?';
    galat.textContent = soal ? 'Tulis dulu apa yang salah.' : 'Tulis masukanmu dulu.';
    tutup.textContent = soal ? 'Batal' : 'Nanti saja';
    var nama = baca('temanskd-kenalan').nama;
    form.querySelector('[type=submit]').textContent = nama ? 'Kirim sebagai ' + nama : 'Kirim';
    tandaiGalat(false);
    if (!soal) ubah(function (d) { d.tampil = true; });
    dlg.showModal();
    // Di HP papan ketik tidak langsung dibuka supaya pertanyaannya terbaca dulu
    (window.matchMedia('(pointer: fine)').matches ? isi : judul).focus();
  }
  // Dipanggil setiap halaman Hari ini digambar
  function tawarkan(dijawab, sedangUjian) {
    if (dijawab < MINIMAL_SOAL || sedangUjian || baca(KEY).tampil || document.querySelector('dialog[open]')) return;
    buka();
  }

  dlg.querySelector('.trio-kenalan').innerHTML = window.Tokoh.trio('senang');
  tutup.addEventListener('click', function () { dlg.close(); });
  isi.addEventListener('input', function () { if (isi.value.trim()) tandaiGalat(false); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!isi.value.trim()) { tandaiGalat(true); return isi.focus(); }
    var m = { kode: kodeAcak(), nama: baca('temanskd-kenalan').nama || '', isi: isi.value.trim(), soal: soal ? soal.id : '', urutan: soal ? soal.urutan : '' };
    var apa = soal ? 'laporanmu' : 'masukanmu';
    ubah(function (d) { d.antre.push(m); });
    isi.value = ''; dlg.close();
    kirim(m).then(function () { window.pesanSingkat('Makasih, ' + apa + ' sudah terkirim.'); },
      function () { window.pesanSingkat('Belum terkirim, tetapi ' + apa + ' sudah disimpan. Nanti dikirim lagi saat kamu membuka web ini.'); });
  });

  window.Masukan = { buka: buka, tawarkan: tawarkan };
  kirimAntrean();
})();
