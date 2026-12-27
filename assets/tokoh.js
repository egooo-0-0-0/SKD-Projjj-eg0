/* Tiga tokoh, satu untuk tiap tes: TWK segi lima, TIU kotak, TKP lingkaran. Bentuknya diambil dari soal figural.
   suasana: 'senang' (tangan naik), 'biasa', 'mikir'. Hanya hiasan, jadi selalu disembunyikan dari pembaca layar. */
(function (root) {
  'use strict';
  var GARIS = '#1B2559';
  var WARNA = { TWK: '#FF6FA5', TIU: '#49B2F7', TKP: '#FF9F38' };
  // Garis tepi biru tua seperti komponen lain. Sudut segi lima dibulatkan dengan dua garis bertumpuk.
  var LIMA = '<path d="M50 17L84 42L71 81H29L16 42Z" stroke-linejoin="round" ';
  var BADAN = {
    TWK: LIMA + 'stroke="' + GARIS + '" stroke-width="13"/>' + LIMA + 'stroke="' + WARNA.TWK + '" stroke-width="6"/>',
    TIU: '<rect x="14" y="16" width="72" height="70" rx="13" stroke="' + GARIS + '" stroke-width="3.5"/>',
    TKP: '<circle cx="50" cy="50" r="38" stroke="' + GARIS + '" stroke-width="3.5"/>'
  };
  var MULUT = {
    senang: '<path d="M37 57Q50 60 63 57Q61 72 50 72Q39 72 37 57Z" fill="' + GARIS + '"/><path d="M43 68Q50 63 57 68Q54 71.5 50 71.5Q46 71.5 43 68Z" fill="#FF7D7D"/>',
    biasa: '<path d="M41 60Q50 68 59 60" fill="none" stroke="' + GARIS + '" stroke-width="4" stroke-linecap="round"/>',
    mikir: '<path d="M43 64Q48 59 58 62" fill="none" stroke="' + GARIS + '" stroke-width="4" stroke-linecap="round"/><path d="M33 36L43 38M57 35Q62 31 67 34" fill="none" stroke="' + GARIS + '" stroke-width="3.5" stroke-linecap="round"/>'
  };
  var TANGAN = { senang: 'M15 56Q3 47 5 32M85 56Q97 47 95 32', biasa: 'M15 60Q4 68 6 80M85 60Q96 68 94 80', mikir: 'M15 60Q4 68 6 80M85 62Q97 74 82 78Q74 79 68 73' };
  function wajah(tes, suasana) {
    var y = suasana === 'mikir' ? 46 : 47;
    return '<g fill="' + WARNA[tes] + '">' + BADAN[tes] + '</g>'
      + '<circle cx="38" cy="' + y + '" r="4.6" fill="' + GARIS + '"/><circle cx="62" cy="' + y + '" r="4.6" fill="' + GARIS + '"/>' + MULUT[suasana];
  }
  function svg(tes, suasana) {
    return '<svg class="tokoh" viewBox="0 0 100 114" aria-hidden="true" focusable="false"><path d="' + TANGAN[suasana] + 'M38 84V108H31M62 84V108H69" fill="none" stroke="' + GARIS + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' + wajah(tes, suasana) + '</svg>';
  }
  function kepala(tes, suasana) { return '<svg class="tokoh-kecil" viewBox="8 8 84 84" aria-hidden="true" focusable="false">' + wajah(tes, suasana || 'biasa') + '</svg>'; }
  function trio(suasana) { return '<span class="trio">' + ['TWK', 'TIU', 'TKP'].map(function (t) { return svg(t, suasana || 'senang'); }).join('') + '</span>'; }
  root.Tokoh = { svg: svg, kepala: kepala, trio: trio };
})(window);
