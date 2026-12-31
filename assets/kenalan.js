/* Form kenalan: muncul sekali saat web pertama kali dibuka dan baru tertutup setelah diisi.
   Isian disimpan di browser dulu, lalu dikirim ke server/identitas.mjs. Kalau sedang offline atau server menolak,
   isian yang belum terkirim dicoba lagi setiap web dibuka. */
(function () {
  'use strict';
  var KEY = 'temanskd-kenalan';
  var TUJUAN = 'https://teman-skd.cpns-2026.workers.dev/api/identitas';
  var dlg = document.getElementById('dlg-kenalan'), form = dlg.querySelector('form');
  var isian = null;
  try { isian = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* penyimpanan diblokir atau isinya rusak: tanya lagi */ }

  function simpan() { try { localStorage.setItem(KEY, JSON.stringify(isian)); } catch (e) { /* tetap dikirim walau tidak bisa disimpan */ } }
  function kirim() {
    if (isian.terkirim) return;
    fetch(TUJUAN, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kode: isian.kode, nama: isian.nama, hubungan: isian.hubungan }) })
      .then(function (r) { if (r.ok) { isian.terkirim = true; simpan(); } })
      .catch(function () { /* offline: dicoba lagi saat web dibuka berikutnya */ });
  }
  function kodeAcak() { var s = ''; while (s.length < 16) s += Math.random().toString(36).slice(2); return s.slice(0, 16); }

  // Tryout yang sedang berjalan dihitung waktunya, jadi formnya menunggu sampai peserta keluar dari halaman ujian
  function sedangUjian() {
    if (location.hash.indexOf('#/tryout/kerjakan') !== 0) return false;
    try { return !!JSON.parse(localStorage.getItem('temanskd')).aktif; } catch (e) { return false; }
  }
  function tampilkan() {
    if (isian || dlg.open || !dlg.showModal || sedangUjian()) return;
    dlg.showModal();
    // Di HP papan ketik tidak langsung dibuka supaya isi formnya terbaca dulu
    (window.matchMedia('(pointer: fine)').matches ? form.elements.nama : document.getElementById('h-kenalan')).focus();
  }
  function cek(kolom) {
    var kosong = !kolom.value.trim();
    document.getElementById('galat-' + kolom.name).hidden = !kosong;
    kolom.setAttribute('aria-invalid', String(kosong));
    return !kosong;
  }

  dlg.querySelector('.trio-kenalan').innerHTML = window.Tokoh.trio('senang');
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); });
  dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape') e.preventDefault(); });
  // Sebagian browser tetap menutup dialog saat Escape atau tombol kembali ditekan dua kali
  dlg.addEventListener('close', tampilkan);
  window.addEventListener('hashchange', function () { setTimeout(tampilkan); });
  form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') cek(e.target); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var salah = [form.elements.nama, form.elements.hubungan].filter(function (k) { return !cek(k); });
    if (salah.length) return salah[0].focus();
    isian = { kode: kodeAcak(), nama: form.elements.nama.value.trim(), hubungan: form.elements.hubungan.value.trim(), terkirim: false };
    simpan(); kirim(); dlg.close();
    document.getElementById('isi').focus();
  });

  if (isian) kirim(); else tampilkan();
})();
