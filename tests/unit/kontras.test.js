const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const css = fs.readFileSync(require('path').join(__dirname, '../../assets/app.css'), 'utf8');
const token = (blok) => Object.fromEntries([...blok.matchAll(/--([a-z-]+): (#[0-9A-F]{6});/g)].map((m) => [m[1], m[2]]));
const ambil = (awal) => { const i = css.indexOf(awal); return token(css.slice(i, css.indexOf('}', i))); };
const terang = ambil(':root {'), gelap = ambil(':root[data-tema="gelap"] {'), sistem = ambil(':root[data-tema="otomatis"] {');
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const kontras = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('kontras teks minimal 4,5:1 di tema terang dan gelap', () => {
  const pasangan = [['tinta', 'kertas'], ['tinta', 'lembar'], ['pudar', 'kertas'], ['pudar', 'lembar'], ['garis', 'lembar'], ['garis', 'kertas'],
    ['benar', 'benar-latar'], ['salah', 'salah-latar'], ['ragu', 'ragu-latar'], ['teks-isi', 'isi'], ['stabilo-tinta', 'stabilo'], ['cat-tinta', 'cat'], ['tinta', 'garis-latar']];
  for (const [nama, t] of [['terang', terang], ['gelap', gelap]]) for (const [a, b] of pasangan) {
    const k = kontras(t[a] || terang[a], t[b] || terang[b]);
    assert.ok(k >= 4.5, `${nama}: ${a} di atas ${b} hanya ${k.toFixed(2)}`);
  }
  for (const [nama, t] of [['terang', terang], ['gelap', gelap]]) {
    for (const [a, b] of [['teks-utama', 'utama'], ['twk-tinta', 'twk-latar'], ['tiu-tinta', 'tiu-latar'], ['tkp-tinta', 'tkp-latar'], ['tinta', 'benar-latar'], ['tinta', 'salah-latar'], ['tinta', 'ragu-latar'], ['pudar', 'garis-latar'],
      ...['twk', 'tiu', 'tkp'].map((w) => ['tinta', w + '-latar']), ...['kuning', 'merah-muda', 'jingga', 'biru', 'hijau'].map((w) => ['pita-tinta', 'pita-' + w])]) assert.ok(kontras(t[a], t[b]) >= 4.5, `${nama}: ${a} di atas ${b}`);
    for (const b of ['kertas', 'lembar']) assert.ok(kontras(t.tinta, t[b]) >= 7, `${nama}: teks utama di ${b} harus 7:1`);
  }
  assert.ok(kontras(terang['balon-tinta'], terang.balon) >= 4.5);
  for (const t of [terang, gelap]) assert.ok(kontras('#FFFFFF', t.hijau) >= 4.5);
});
test('tema ikut sistem sama persis dengan tema gelap', () => assert.deepEqual(sistem, gelap));
