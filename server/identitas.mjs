/* Worker Cloudflare untuk satu tugas: menerima isian form kenalan dan form masukan, lalu menambahkannya sebagai baris CSV
   di repo GitHub privat (pengunjung.csv dan masukan.csv).
   Berkas web tetap dilayani langsung sebagai aset; Worker hanya dipanggil kalau alamatnya bukan berkas.
   GITHUB_TOKEN disimpan sebagai Secret di dashboard Cloudflare, jangan pernah ditulis di repo ini. */
const ASAL = ['https://teman-skd.cpns-2026.workers.dev', 'https://egooo-0-0-0.github.io'];
const BATAS = { nama: 40, hubungan: 80, isi: 500, soal: 80, urutan: 5 };

// Baris baru, karakter kendali, dan pembalik arah tulisan dibuang supaya satu isian selalu satu baris
const rapikan = (s, maks) => (typeof s === 'string' ? [...s.replace(/[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]+/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, maks).join('') : '');
// Isian yang diawali = + - @ dijalankan sebagai rumus kalau CSV dibuka di Excel, jadi diberi tanda petik di depannya
const sel = (s) => '"' + (/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"';
const waktuWib = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
const keBase64 = (s) => { let b = ''; for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x); return btoa(b); };
const dariBase64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

// Kolom "hubungan" dulu berisi jawaban "Siapanya Ego yaa?", sekarang "Tahu web ini dari mana?". Judul lama di berkas diganti saat ada isian baru.
export const FORM = {
  '/api/identitas': { berkas: 'pengunjung.csv', kolom: ['nama', 'hubungan'], wajib: ['nama', 'hubungan'],
    judul: 'Waktu (WIB),Nama panggilan,Siapanya Ego / tahu dari mana,Kode\r\n',
    judulLama: 'Waktu (WIB),Nama panggilan,Siapanya Ego,Kode\r\n' },
  // Masukan anonim: nama tidak diterima, dan kolom nama dari versi sebelumnya dibuang dari berkas.
  // soal dan urutan hanya terisi untuk laporan dari tombol "Laporkan soal ini"
  '/api/masukan': { berkas: 'masukan.csv', kolom: ['isi', 'soal', 'urutan'], wajib: ['isi'], judul: 'Waktu (WIB),Masukan,Nomor soal,Urutan pilihan,Kode\r\n',
    judulLama: 'Waktu (WIB),Nama panggilan,Masukan,Nomor soal,Urutan pilihan,Kode\r\n', ubahBaris: (s) => s.replace(/^("[^"]*"),"(?:[^"]|"")*",/gm, '$1,') }
};
export function baris(f, d, ms) { return [waktuWib(ms), ...f.kolom.map((k) => d[k]), d.kode].map(sel).join(',') + '\r\n'; }
export function periksa(f, d) {
  const o = { kode: d && /^[a-z0-9]{12,32}$/.test(d.kode) ? d.kode : '' };
  for (const k of f.kolom) o[k] = rapikan(d && d[k], BATAS[k]);
  return o.kode && f.wajib.every((k) => o[k]) ? o : null;
}

async function tambahkan(f, d, env) {
  const alamat = `https://api.github.com/repos/${env.REPO_DATA}/contents/${f.berkas}`;
  const kepala = { authorization: 'Bearer ' + env.GITHUB_TOKEN, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'teman-skd-worker' };
  // Dua orang bisa mengisi bersamaan. GitHub menolak tulisan yang berangkat dari isi lama (409), jadi isinya dibaca ulang.
  for (let i = 0; i < 5; i++) {
    const r = await fetch(alamat, { headers: kepala });
    if (!r.ok && r.status !== 404) throw new Error('baca ' + r.status);
    const lama = r.ok ? await r.json() : null;
    if (lama && lama.size && !lama.content) throw new Error('berkas terlalu besar');
    let isi = lama ? dariBase64(lama.content) : f.judul;
    if (f.judulLama && isi.startsWith(f.judulLama)) isi = f.judul + (f.ubahBaris || String)(isi.slice(f.judulLama.length));
    if (isi.includes(`"${d.kode}"`)) return; // kiriman ulang dari browser yang sama
    const t = await fetch(alamat, {
      method: 'PUT', headers: kepala,
      body: JSON.stringify({ message: 'Tambah satu isian ke ' + f.berkas, content: keBase64(isi + baris(f, d, Date.now())), ...(lama ? { sha: lama.sha } : {}) })
    });
    if (t.ok) return;
    if (t.status !== 409 && t.status !== 422) throw new Error('tulis ' + t.status);
    await new Promise((ok) => setTimeout(ok, 150 * (i + 1) + Math.random() * 200));
  }
  throw new Error('bentrok terus');
}

export default {
  async fetch(q, env) {
    const jalur = new URL(q.url).pathname, f = Object.hasOwn(FORM, jalur) ? FORM[jalur] : null;
    if (!f) return new Response('Halaman tidak ditemukan', { status: 404 });
    const asal = q.headers.get('origin');
    const kepala = { 'cache-control': 'no-store', vary: 'Origin' };
    if (ASAL.includes(asal)) Object.assign(kepala, { 'access-control-allow-origin': asal, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' });
    const jawab = (status, isi) => Response.json(isi, { status, headers: kepala });
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: kepala });
    // Untuk mengecek pemasangan: hanya menyebut sudah siap atau belum
    if (q.method === 'GET') return jawab(200, { siap: !!(env.GITHUB_TOKEN && env.REPO_DATA) });
    if (q.method !== 'POST') return jawab(405, { ok: false });
    if (!ASAL.includes(asal)) return jawab(403, { ok: false });
    if (env.PEMBATAS && !(await env.PEMBATAS.limit({ key: q.headers.get('cf-connecting-ip') || '-' })).success) return jawab(429, { ok: false });
    const teks = await q.text();
    if (teks.length > 2000) return jawab(413, { ok: false });
    let d = null;
    try { d = periksa(f, JSON.parse(teks)); } catch (e) { /* bukan JSON */ }
    if (!d) return jawab(400, { ok: false });
    if (!env.GITHUB_TOKEN || !env.REPO_DATA) return jawab(503, { ok: false });
    try { await tambahkan(f, d, env); } catch (e) { console.error('Gagal menyimpan isian:', e.message); return jawab(502, { ok: false }); }
    return jawab(200, { ok: true });
  }
};
