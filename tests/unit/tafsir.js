/* Pembaca soal figural yang tidak tahu aturan pembuatnya. Tiap gambar diuraikan menjadi sifat yang terlihat, lalu SEMUA aturan
   yang wajar dicoba pada gambar soal. Pilihan yang bisa dijelaskan oleh salah satu aturan itu disebut "bisa dibela".
   Soal yang baik hanya punya satu pilihan yang bisa dibela, yaitu kuncinya.
   Nilai sifat: { c, m } angka melingkar (arah, letak), { n } jumlah, { h } himpunan petak atau garis, teks = jenis. */
const mod = (a, n) => ((a % n) + n) % n;
const J = JSON.stringify;
const sama = (a, b) => J(a) === J(b);
const SISI = { segitiga: 3, persegi: 4, segilima: 5, segienam: 6 };
const SEGI = Object.fromEntries(Object.entries(SISI).map(([b, n]) => [n, b]));
const delapan = (x, y) => mod(Math.round(Math.atan2(x - 50, 50 - y) * 180 / Math.PI / 45), 8);

/* ---------- Gambar menjadi sifat ---------- */
const isiPetak = (e) => e.flatMap((x, i) => (x.isi === 'penuh' ? [i] : []));
function busur(H) { const a = H.find((x) => !H.includes(mod(x - 1, 8))); return { pangkal: { c: a, m: 8 }, n: { n: H.length }, utuh: H.filter((x) => !H.includes(mod(x - 1, 8))).length === 1 ? 'ya' : 'tidak' }; }
const panahTitik = (e) => ({ rot: { c: e[0].rot || 0, m: 360 }, isi: e[0].isi, n: { n: e.length - 1 } });
const hitung = (e) => ({ n: { n: e.length }, b: e[0].b, isi: e[0].isi });
const satuBentuk = (e) => ({ b: e[0].b, rot: { c: e[0].rot || 0, m: 360 }, isi: e[0].isi });
const garisGaris = (e) => ({ h: { h: e.filter((x) => x.g).map((x) => x.g.map(Math.round).join()).sort() } });
function tiapElemen(e, letak) {
  const s = {};
  e.forEach((x, i) => { const p = 'e' + i + '.'; s[p + 'b'] = x.b; s[p + 'isi'] = x.isi; s[p + 'r'] = 'r' + Math.round(x.r); if (letak && Math.hypot(x.x - 50, x.y - 50) > 12) s[p + 'pos'] = { c: delapan(x.x, x.y), m: 8 }; });
  return s;
}
const SIFAT = {
  serialputar: satuBentuk, analogiputar: satuBentuk, matriksarah: satuBentuk, matriksputar: satuBentuk,
  serialtambah: hitung, serialjumlah: hitung, serialselang: hitung, analogitambah: hitung, matriksjumlah: hitung, matriksurut: hitung,
  seriallangkah: panahTitik, serialmaju: panahTitik, analogipanah: panahTitik,
  serialtiga: (e) => ({ ...tiapElemen(e, true), 'e0.rot': { c: e[0].rot || 0, m: 360 } }),
  analogidaun: (e) => ({ ...tiapElemen(e), 'e0.rot': { c: e[0].rot || 0, m: 360 }, 'e1.rot': { c: e[1].rot || 0, m: 360 } }),
  analogipecah: (e) => ({ ...satuBentuk(e), n: { n: e.length } }),
  analogibalik: (e) => ({ b: e[0].b, isi: e[0].isi, n: { n: e.length - 1 } }),
  analogitukar: (e) => ({ 'e0.b': e[0].b, 'e1.b': e[1].b, 'e1.isi': e[1].isi, n: { n: e.length } }),
  analogisegi: (e) => ({ b: e[0].b, isi: e[0].isi }),
  analogibingkai: (e) => ({ 'e0.b': e[0].b, 'e1.b': e[1].b, isi: e[0].isi, pos: { c: [[11, 11], [89, 11], [89, 89], [11, 89]].findIndex(([x, y]) => e[2].x === x && e[2].y === y), m: 4 } }),
  serialjuring: (e) => { const j = e.filter((x) => x.j); return { ...busur(j.map((x) => Math.floor(x.j[1] / 45)).sort()), isi: j[0].isi }; },
  matrikspotong: (e) => SIFAT.serialjuring(e),
  serialprogresif: (e) => ({ luar: { c: Math.floor(e[0].j[1] / 45), m: 8 }, dalam: { c: Math.floor(e[1].j[1] / 45), m: 8 } }),
  serialjam: (e) => { const g = e.filter((x) => x.g).map((x) => ({ c: delapan(x.g[2], x.g[3]), m: 8 })); return { panjang: g[0], pendek: g[1] }; },
  serialdomino: (e) => { const b = e.filter((x) => x.b); return { atas: { n: b.filter((x) => x.y < 50).length }, bawah: { n: b.filter((x) => x.y > 50).length } }; },
  serialgeser: (e) => Object.fromEntries([0, 1, 2].map((b) => ['baris' + b, { c: e.slice(b * 5, b * 5 + 5).findIndex((x) => x.isi === 'penuh'), m: 5 }])),
  seriallepas: (e) => {
    const g = e.filter((x) => x.g), enam = (x, y) => mod(Math.atan2(x - 50, 50 - y) * 180 / Math.PI, 360) / 60, pusat = (x) => x.g[0] === 50 && x.g[1] === 50;
    const sisi = g.filter((x) => !pusat(x)).map((x) => Math.floor(enam((x.g[0] + x.g[2]) / 2, (x.g[1] + x.g[3]) / 2)));
    return { hilang: [0, 1, 2, 3, 4, 5].filter((i) => !sisi.includes(i)).join(''), muncul: g.filter(pusat).map((x) => mod(Math.round(enam(x.g[2], x.g[3])), 6)).sort().join('') };
  },
  matriksgabung: garisGaris, matriksgaris: garisGaris, matriksparitas: garisGaris, matrikskotak: (e) => ({ h: { h: isiPetak(e) } })
};
['seriallintas', 'serialpindah', 'serialtitik', 'matriksorbit'].forEach((n) => { SIFAT[n] = (e) => tiapElemen(e, true); });
['serialsiklus', 'seriallapis', 'analogiluardalam', 'analogisisi', 'analogigabung', 'analogiukuran', 'analogitiga', 'matrikssilang', 'matrikslatin', 'matriksukuran', 'matrikssisi', 'matrikstiga'].forEach((n) => { SIFAT[n] = (e) => tiapElemen(e); });
// Pola petak: seluruh gambarnya dibaca sekaligus
const PETAK = {
  analogipola: (e) => [isiPetak(e), 9],
  analoginegatif: (e) => (e.some((x) => x.k) ? [isiPetak(e), 9] : e.length === 6 && e.every((x) => x.b) ? [isiPetak(e), 6] : [e.filter((x) => x.j).map((x) => Math.floor(x.j[1] / 45)), 8])
};
// Aturan pola ini hanya bisa dibaca satu cara. Pembuktiannya ada di figural.test.js, jadi di sini cukup diuji bisa ditebak atau tidak.
const KHUSUS = ['serialantre', 'serialcermin', 'serialbusur', 'analogicermin', 'analogikait', 'analogirangka', 'matriksdalamluar', 'matrikscermin', 'matrikskolom', 'matriksaturan'];

/* ---------- Aturan ---------- */
const angka = (v) => v && typeof v === 'object' && ('c' in v || 'n' in v);
const nilai = (v) => ('c' in v ? v.c : v.n);
const jadi = (v, x) => ('c' in v ? { c: mod(x, v.m), m: v.m } : { n: x });
const selisih = (v, x, y) => (v.m ? mod(x - y, v.m) : x - y);
const OPERASI = {
  gabungan: (a, b) => [...new Set([...a, ...b])], irisan: (a, b) => a.filter((x) => b.includes(x)), beda: (a, b) => [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))],
  kurang: (a, b) => a.filter((x) => !b.includes(x)), 'kurang terbalik': (a, b) => b.filter((x) => !a.includes(x))
};
const rapi = (h) => ({ h: [...h].sort((x, y) => (typeof x === 'number' ? x - y : x < y ? -1 : 1)) });

function aturanSerial(v, nama) {
  const o = [], t = (k, x) => o.push([k, x]);
  if (/hilang|muncul/.test(nama)) {
    const a = v.map((x) => [...x].map(Number)), b = [1, 2, 3].map((i) => a[i].find((x) => !a[i - 1].includes(x))), d = mod(b[1] - b[0], 6);
    if (mod(b[2] - b[1], 6) === d) t('satu lagi di arah yang sama', [...a[3], mod(b[2] + d, 6)].sort().join(''));
    return o;
  }
  if (v.every((x) => sama(x, v[0]))) return [['tetap', v[0]]];
  if (sama(v[0], v[2]) && sama(v[1], v[3])) t('berulang tiap dua', v[0]);
  if (sama(v[0], v[3])) t('berulang tiap tiga', v[1]);
  if (sama(v[0], v[1]) && sama(v[2], v[3])) t('berganti tiap dua', v[0]);
  if (v.every(angka)) {
    const a = v.map(nilai), d = [1, 2, 3].map((i) => selisih(v[0], a[i], a[i - 1])), dd = selisih(v[0], d[1], d[0]);
    if (d[0] === d[1] && d[1] === d[2]) t('langkah tetap', jadi(v[0], a[3] + d[0]));
    else {
      if (d[0] === d[2]) t('langkah bergantian', jadi(v[0], a[3] + d[1]));
      if (dd === selisih(v[0], d[2], d[1])) t('langkah bertingkat', jadi(v[0], a[3] + d[2] + dd));
    }
  }
  return o;
}
function aturanMatriks(v, kosong) {
  const o = [], b0 = Math.floor(kosong / 3), k0 = kosong % 3;
  for (const [arah, ambil, i, j] of [['baris', (r, c) => v[r * 3 + c], b0, k0], ['kolom', (r, c) => v[c * 3 + r], k0, b0]]) {
    const t = (k, x) => o.push([arah + ' ' + k, x]), lengkap = [0, 1, 2].filter((x) => x !== i).map((x) => [0, 1, 2].map((c) => ambil(x, c))), P = [0, 1, 2].filter((x) => x !== j), q = P.map((p) => ambil(i, p));
    if (lengkap.every((g) => sama(g[0], g[1]) && sama(g[1], g[2])) && sama(q[0], q[1])) t('sama', q[0]);
    // Isi tiap garis sama walau urutannya berbeda: tiga berbeda, atau dua kembar dan satu lain
    const susun = lengkap.map((g) => g.map(J).sort());
    if (sama(susun[0], susun[1]) && new Set(susun[0]).size > 1) { const s = susun[0].slice(); if (q.map(J).every((y) => { const z = s.indexOf(y); if (z >= 0) s.splice(z, 1); return z >= 0; })) t('isinya sama', JSON.parse(s[0])); }
    const semua = [...lengkap.flat(), ...q];
    if (semua.every(angka) && semua.every((x) => x.m === semua[0].m)) {
      const V = semua[0], a = lengkap.map((g) => g.map(nilai)), w = q.map(nilai), d = selisih(V, a[0][1], a[0][0]), kali = (n) => (V.m ? mod(n, V.m) : n);
      if (d && a.every((x) => selisih(V, x[1], x[0]) === d && selisih(V, x[2], x[1]) === d) && selisih(V, w[1], w[0]) === kali(d * (P[1] - P[0]))) t('langkah tetap', jadi(V, w[0] + d * (j - P[0])));
      if (!V.m) {
        if (a.every((x) => x[0] + x[1] === x[2])) t('dijumlahkan', { n: j === 2 ? w[0] + w[1] : w[1] - w[0] });
        if (a.every((x) => x[0] - x[1] === x[2])) t('dikurangkan', { n: j < 2 && P[0] === 1 ? w[0] + w[1] : w[0] - w[1] });
      }
    }
    if (semua.every((x) => x && x.h)) for (const k of Object.keys(OPERASI)) {
      if ((j === 2 || k === 'beda') && lengkap.every((g) => sama(rapi(OPERASI[k](g[0].h, g[1].h)), rapi(g[2].h)))) t(k, rapi(OPERASI[k](q[0].h, q[1].h)));
    }
  }
  return o;
}
// Satu bacaan dipakai utuh untuk seluruh gambar: cara membaca arah × cara membaca jenis bentuk × cara membaca isian
const PINDAH = { 1: [[0]], 2: [[0, 1], [1, 0]], 3: [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]] };
function bacaanAnalogi(A, B, C) {
  const ks = Object.keys(C).filter((k) => A[k] !== undefined && B[k] !== undefined), cari = (re) => ks.filter((k) => re.test(k)), rot = cari(/(^|\.)rot$/), bt = cari(/(^|\.)b$/), isi = cari(/(^|\.)isi$/), R = [], S = [], I = [], tetap = {};
  const buat = (k, f) => Object.fromEntries(k.map((x, i) => [x, f(x, i)]));
  R.push(['diputar', buat(rot, (k) => jadi(C[k], nilai(C[k]) + nilai(B[k]) - nilai(A[k])))]);
  if (rot.some((k) => !sama(A[k], B[k]))) for (const [nama, t] of [['dicerminkan kiri–kanan', 0], ['dicerminkan atas–bawah', 180]]) if (rot.every((k) => mod(t - nilai(A[k]), 360) === mod(nilai(B[k]), 360))) R.push([nama, buat(rot, (k) => jadi(C[k], t - nilai(C[k])))]);
  for (const p of PINDAH[bt.length] || []) if (bt.every((k, i) => sama(B[k], A[bt[p[i]]]))) S.push(['bentuk ' + (p.every((x, i) => x === i) ? 'tetap' : 'bertukar'), buat(bt, (k, i) => C[bt[p[i]]])]);
  if (bt.some((k) => !sama(A[k], B[k])) && bt.every((k) => SISI[A[k]] && SISI[B[k]] && SEGI[SISI[C[k]] + SISI[B[k]] - SISI[A[k]]])) S.push(['sisi berubah', buat(bt, (k) => SEGI[SISI[C[k]] + SISI[B[k]] - SISI[A[k]]])]);
  if (isi.length && isi.every((k) => sama(A[k], B[k]))) I.push(['isian tetap', buat(isi, (k) => C[k])]);
  else if (isi.length && isi.every((k) => sama(A[k], C[k]))) I.push(['isian seperti contoh', buat(isi, (k) => B[k])]);
  else if (isi.length) {
    if (isi.length > 1) for (const p of PINDAH[isi.length]) if (isi.every((k, i) => sama(B[k], A[isi[p[i]]]))) I.push(['isian pindah', buat(isi, (k, i) => C[isi[p[i]]])]);
    const peta = {}; let ok = true;
    isi.forEach((k) => { if (peta[A[k]] && peta[A[k]] !== B[k]) ok = false; peta[A[k]] = B[k]; });
    if (ok && isi.every((k) => peta[C[k]])) I.push(['isian berganti', buat(isi, (k) => peta[C[k]])]);
  }
  ks.filter((k) => ![...rot, ...bt, ...isi].includes(k)).forEach((k) => {
    if (angka(C[k])) tetap[k] = [['berubah ' + k, jadi(C[k], nilai(C[k]) + nilai(B[k]) - nilai(A[k]))]]; else if (sama(A[k], B[k])) tetap[k] = [['tetap', C[k]]]; else { const z = k.replace(/^e\d/, (x) => (x === 'e0' ? 'e1' : 'e0')); if (sama(B[k], A[z])) tetap[k] = [['bertukar', C[z]]]; }
    if (!angka(C[k])) return;
    const [a, b, c] = [A[k], B[k], C[k]].map(nilai), ada = tetap[k];
    if ('n' in C[k] && a && b % 1 === 0 && a !== b && b * c % a === 0) ada.push(['dikali', { n: b * c / a }]);
    // Empat sudut 0 kiri atas, 1 kanan atas, 2 kanan bawah, 3 kiri bawah: pindah satu sudut bisa juga berarti dicerminkan
    if (C[k].m === 4) for (const f of [(x) => mod(1 - x, 4), (x) => mod(3 - x, 4), (x) => mod(-x, 4), (x) => mod(2 - x, 4)]) if (f(a) === b && a !== b) ada.push(['dicerminkan', { c: f(c), m: 4 }]);
  });
  let out = [['', {}]];
  for (const pilih of [R, S.length ? S : null, I.length ? I : null, ...Object.entries(tetap).map(([k, x]) => x.map(([n, y]) => [n, { [k]: y }]))]) if (pilih) out = out.flatMap(([n, x]) => pilih.map(([m, y]) => [n + (n ? ', ' : '') + m, { ...x, ...y }]));
  return out;
}
const GERAK = {
  9: Object.fromEntries([...Object.entries({ 'diputar 90°': (x, y) => [-y, x], 'diputar 180°': (x, y) => [-x, -y], 'diputar 270°': (x, y) => [y, -x], 'dicerminkan kiri–kanan': (x, y) => [-x, y], 'dicerminkan atas–bawah': (x, y) => [x, -y], 'dicerminkan miring': (x, y) => [y, x], 'dicerminkan miring lain': (x, y) => [-y, -x] })
    .map(([n, f]) => [n, (i) => { const [x, y] = f(i % 3 - 1, Math.floor(i / 3) - 1); return (y + 1) * 3 + x + 1; }]), ['digeser ke kanan', (i) => Math.floor(i / 3) * 3 + (i + 1) % 3], ['digeser ke kiri', (i) => Math.floor(i / 3) * 3 + (i + 2) % 3], ['digeser ke bawah', (i) => (i + 3) % 9], ['digeser ke atas', (i) => (i + 6) % 9]]),
  8: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((k) => ['diputar ' + k * 45 + '°', (i) => (i + k) % 8]).concat([['dicerminkan kiri–kanan', (i) => 7 - i], ['dicerminkan atas–bawah', (i) => mod(3 - i, 8)]])),
  6: { 'diputar 180°': (i) => 5 - i, 'dicerminkan kiri–kanan': (i) => Math.floor(i / 3) * 3 + 2 - i % 3, 'dicerminkan atas–bawah': (i) => (i + 3) % 6 }
};
function bacaanPetak([a, na], [b], [c, nc]) {
  const balik = (s, n) => [...Array(n).keys()].filter((i) => !s.includes(i)), sama1 = (x, y) => sama(rapi(x), rapi(y)), o = [];
  if (sama1(balik(a, na), b)) o.push(['isian dibalik', balik(c, nc)]);
  for (const n of Object.keys(GERAK[na])) if (GERAK[nc][n] && sama1(a.map(GERAK[na][n]), b)) o.push([n, c.map(GERAK[nc][n])]);
  return o.map(([n, x]) => [n, rapi(x)]);
}

/* ---------- Pemakaian ---------- */
// Mengembalikan, untuk tiap pilihan, daftar aturan yang membelanya. Kosong berarti pilihan itu tidak bisa dibela.
function pembela(q, nama) {
  const E = (f) => f.el, soal = q.fig.gambar, jenis = q.fig.pola;
  if (PETAK[nama]) { const b = bacaanPetak(...soal.map((f) => PETAK[nama](E(f)))); return q.opsi.map((f) => b.filter(([, x]) => sama(x, rapi(PETAK[nama](E(f))[0]))).map(([n]) => n)); }
  const S = (f) => SIFAT[nama](E(f)), G = soal.map(S), O = q.opsi.map(S);
  if (jenis === 'analogi') { const b = bacaanAnalogi(...G); return O.map((o) => b.filter(([, x]) => Object.keys(x).every((k) => sama(x[k], o[k]))).map(([n]) => n)); }
  const n = q.fig.kosong === undefined ? 8 : q.fig.kosong, v = G.slice(), R = {};
  if (jenis === 'matriks') v.splice(n, 0, {});
  for (const k of Object.keys(G[0])) { const d = v.map((x) => x[k]); R[k] = jenis === 'matriks' ? aturanMatriks(d, n) : aturanSerial(d, k); }
  return O.map((o) => {
    const alasan = Object.keys(R).map((k) => { const a = R[k].filter(([, x]) => sama(x.h ? rapi(x.h) : x, o[k] && o[k].h ? rapi(o[k].h) : o[k])); return a.length ? k + ': ' + a.map(([m]) => m).join('/') : null; });
    return alasan.every(Boolean) ? [alasan.join('; ')] : [];
  });
}
// Peluang menjawab benar tanpa melihat soal, dengan memilih opsi yang cirinya paling sering muncul di antara kelima opsi
function tebakan(q) {
  const ciri = q.opsi.map((f) => new Set(f.el.flatMap((e, i) => [i + 'b' + e.b + e.k, i + 'isi' + e.isi, i + 'rot' + (e.rot || 0) + '/' + (e.c || 0), i + 'xy' + [e.x, e.y, e.r, e.g, e.j].join()]).concat('n' + f.el.length)));
  const skor = ciri.map((a) => ciri.reduce((n, b) => n + [...a].filter((x) => b.has(x)).length / a.size, 0)), maks = Math.max(...skor), atas = skor.flatMap((x, i) => (Math.abs(x - maks) < 1e-9 ? [i] : []));
  return atas.includes(q.kunci) ? 1 / atas.length : 0;
}
module.exports = { pembela, tebakan, KHUSUS, SIFAT, PETAK };
