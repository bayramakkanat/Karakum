/* KARAKUM - karakter (avatar) çizimleri
 * 8 karakter, hepsi koda gömülü SVG: dosya gerekmez.
 * İstersen kendi görsellerini img/av/av0.webp ... av7.webp olarak koyabilirsin; varsa çizimin yerine onlar kullanılır.
 * Karakter adı/rengi engine.js içindeki AVATARS listesindedir (sıra aynıdır). */
(function (root) {
  'use strict';

  var EYE = '#241610';

  function eyes(o) {
    var y = o.eyeY || 45, h = o.lash ? '<path d="M39.6 43.4Q43 41.4 46.4 43.6M53.6 43.6Q57 41.4 60.4 43.4" stroke="' + EYE + '" stroke-width="1.5" fill="none" stroke-linecap="round"/>' : '';
    return '<ellipse cx="43" cy="' + y + '" rx="2.1" ry="2.6" fill="' + EYE + '"/><ellipse cx="57" cy="' + y + '" rx="2.1" ry="2.6" fill="' + EYE + '"/>' +
      '<circle cx="43.8" cy="' + (y - .9) + '" r=".75" fill="#fff"/><circle cx="57.8" cy="' + (y - .9) + '" r=".75" fill="#fff"/>' + h;
  }
  function brows(color, w, lift) {
    var l = lift || 0;
    return '<path d="M38 ' + (40.6 - l) + 'Q43 ' + (37.8 - l) + ' 47.4 ' + (40 - l) + 'M52.6 ' + (40 - l) + 'Q57 ' + (37.8 - l) + ' 62 ' + (40.6 - l) + '" stroke="' + color + '" stroke-width="' + (w || 2.1) + '" fill="none" stroke-linecap="round"/>';
  }
  function nose(d) { return '<path d="M50 46.5Q47.4 52.5 50.8 53.6" stroke="' + d + '" stroke-width="1.5" fill="none" stroke-linecap="round"/>'; }
  function smile(c, big) {
    return big ? '<path d="M43 58Q50 66 57 58Z" fill="#fff" stroke="' + c + '" stroke-width="1.3" stroke-linejoin="round"/>'
      : '<path d="M44.5 58.2Q50 61.8 55.5 58.2" stroke="' + c + '" stroke-width="1.9" fill="none" stroke-linecap="round"/>';
  }

  function build(o) {
    var rx = o.rx || 16, ry = o.ry || 19, s = '';
    s += '<rect width="100" height="100" fill="' + o.bg + '"/>';
    s += '<circle cx="50" cy="44" r="38" fill="' + o.glow + '" opacity=".24"/>';
    s += '<circle cx="50" cy="44" r="26" fill="' + o.glow + '" opacity=".16"/>';
    s += o.back || '';
    s += '<path d="M4 100C4 77 24 68 50 68S96 77 96 100Z" fill="' + o.cloth + '"/>';
    s += o.bodyDeco || '';
    if (!o.noNeck) s += '<path d="M42 55h16v17c-3 5-13 5-16 0z" fill="' + o.skinD + '"/>';
    s += '<circle cx="' + (50 - rx - 1.4) + '" cy="46" r="3.8" fill="' + o.skin + '"/><circle cx="' + (50 + rx + 1.4) + '" cy="46" r="3.8" fill="' + o.skin + '"/>';
    s += '<ellipse cx="50" cy="45" rx="' + rx + '" ry="' + ry + '" fill="' + o.skin + '"/>';
    s += o.cheek ? '<circle cx="38.6" cy="53" r="3.4" fill="' + o.cheek + '" opacity=".32"/><circle cx="61.4" cy="53" r="3.4" fill="' + o.cheek + '" opacity=".32"/>' : '';
    s += o.under || '';
    s += nose(o.skinD) + eyes(o) + brows(o.brow || '#1b120d', o.browW, o.browLift);
    s += o.mouth || smile('#7a2e2e', o.bigSmile);
    s += o.front || '';
    return '<svg class="avsvg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + s + '</svg>';
  }

  var ART = [];

  /* 0 · Tüccar Hasan — kırmızı sarık, gür bıyık */
  ART[0] = build({
    bg: '#4d1613', glow: '#ff8a65', skin: '#d9a066', skinD: '#b17a44', cloth: '#8e1f2b',
    bodyDeco: '<path d="M35 69L50 92L65 69" fill="none" stroke="#e0b856" stroke-width="4"/><circle cx="50" cy="84" r="1.8" fill="#e0b856"/><circle cx="50" cy="92" r="1.8" fill="#e0b856"/>',
    mouth: '<path d="M45.4 61Q50 63.6 54.6 61" stroke="#6e2a26" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    browW: 2.6,
    front: '<path d="M36 55.6C41 50.4 47 52 50 55.2C53 52 59 50.4 64 55.6C60 59.4 54 57.2 50 58.2C46 57.2 40 59.4 36 55.6Z" fill="#17100c"/>' +
      '<path d="M28 44C22 21 37 5 54 7C72 9 79 28 72 44C63 36 37 36 28 44Z" fill="#c62828"/>' +
      '<path d="M29.5 36C42 26 61 25 72 35" stroke="#8e1b1b" stroke-width="2.8" fill="none"/>' +
      '<path d="M32 28C45 18 63 18 72 28" stroke="#ef9a9a" stroke-width="1.6" fill="none" opacity=".65"/>' +
      '<path d="M29 42.4C40 36.6 61 36.6 71.4 42.4" stroke="#ffd45a" stroke-width="3.4" fill="none"/>' +
      '<circle cx="50" cy="36.6" r="4" fill="#ffd45a" stroke="#fff3c0" stroke-width=".8"/><circle cx="50" cy="36.6" r="1.7" fill="#1565c0"/>'
  });

  /* 1 · Kervancı Kemal — mavi-beyaz kefiye, kısa sakal */
  ART[1] = build({
    bg: '#10264f', glow: '#64b5f6', skin: '#c08a5a', skinD: '#9b6a3f', cloth: '#1d3f8a',
    bodyDeco: '<path d="M30 69L50 80L70 69L66 74L50 84L34 74Z" fill="#f5f1e6"/>',
    under: '<path d="M34.4 50C35 63 42 68 50 68C58 68 65 63 65.6 50C62 58 57 60.4 50 60.4C43 60.4 38 58 34.4 50Z" fill="#241913"/>',
    mouth: '<path d="M44.6 58.4Q50 62 55.4 58.4" stroke="#ead9c8" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    front: '<path d="M38 53.8C43 51 47 52.4 50 54.4C53 52.4 57 51 62 53.8C57 56 53.6 54.8 50 55.4C46.4 54.8 43 56 38 53.8Z" fill="#241913"/>' +
      '<path d="M29 42C25 20 38 10 50 10C62 10 75 20 71 42C63 34 37 34 29 42Z" fill="#f5f1e6"/>' +
      '<path d="M29 41C24 52 24 64 15 78L35 74C33 64 34 52 35 42Z" fill="#f5f1e6"/><path d="M71 41C76 52 76 64 85 78L65 74C67 64 66 52 65 42Z" fill="#f5f1e6"/>' +
      '<path d="M31 22H69M29 27H71M28.6 32H71.4" stroke="#2c5db8" stroke-width="1.7" stroke-dasharray="2.4 2.4" opacity=".85"/>' +
      '<path d="M22 60L17 76M78 60L83 76M26 52L22 68M74 52L78 68" stroke="#2c5db8" stroke-width="1.7" stroke-dasharray="2.4 2.4" opacity=".85"/>' +
      '<path d="M28.6 37C40 31 60 31 71.4 37" stroke="#15151a" stroke-width="3.4" fill="none"/><path d="M28.6 42C40 36 60 36 71.4 42" stroke="#15151a" stroke-width="3" fill="none"/>'
  });

  /* 2 · Deveci Zeynep — yeşil başörtüsü, küpe */
  ART[2] = build({
    bg: '#0f3d2a', glow: '#81c784', skin: '#e3b08a', skinD: '#c08a66', cloth: '#1d6a47', noNeck: true,
    cheek: '#e57373', lash: true, brow: '#3a2418',
    back: '<path d="M26 50C22 22 36 8 50 8C64 8 78 22 74 50C74 62 70 72 62 76L38 76C30 72 26 62 26 50Z" fill="#2e9e6b"/>',
    bodyDeco: '<path d="M24 69C32 76 68 76 76 69L82 100H18Z" fill="#2e9e6b"/><path d="M28 80C40 86 60 86 72 80M24 90C38 96 62 96 76 90" stroke="#7bd3a3" stroke-width="1.6" fill="none" opacity=".7" stroke-dasharray="3 3"/>',
    under: '<path d="M33.4 50C34 64 42 71 50 71C58 71 66 64 66.6 50C63 61 57 64.4 50 64.4C43 64.4 37 61 33.4 50Z" fill="#2e9e6b"/>',
    bigSmile: true, mouth: '<path d="M44.4 57.6Q50 63.6 55.6 57.6Z" fill="#fff" stroke="#a23a3a" stroke-width="1.3" stroke-linejoin="round"/>',
    front: '<path d="M33.6 42C35 28 65 28 66.4 42C60 34.6 40 34.6 33.6 42Z" fill="#2e9e6b"/>' +
      '<path d="M36 33C44 28 56 28 64 33" stroke="#7bd3a3" stroke-width="1.5" fill="none" opacity=".75"/>' +
      '<circle cx="33" cy="54" r="2.4" fill="#ffd45a"/><circle cx="67" cy="54" r="2.4" fill="#ffd45a"/>'
  });

  /* 3 · Gezgin Aylin — turuncu başlıklı pelerin, örgü */
  ART[3] = build({
    bg: '#4a2a08', glow: '#ffcc80', skin: '#ad6e44', skinD: '#8a5230', cloth: '#d97a1e', brow: '#24140c', cheek: '#e57373', lash: true,
    back: '<path d="M20 62C13 28 31 6 50 6C69 6 87 28 80 62C73 74 63 78 50 78C37 78 27 74 20 62Z" fill="#e8892b"/>' +
      '<path d="M29 54C26 30 37 17 50 17C63 17 74 30 71 54C67 66 59 71 50 71C41 71 33 66 29 54Z" fill="#7a3c0a"/>',
    bodyDeco: '<path d="M30 68C38 78 62 78 70 68L68 76C60 84 40 84 32 76Z" fill="#f3d9a0"/><path d="M34 74L66 74" stroke="#c9a060" stroke-width="1.4" stroke-dasharray="2 2.6"/>' +
      '<circle cx="50" cy="88" r="4.4" fill="#ffd45a" stroke="#b8860b" stroke-width="1"/><path d="M50 84.6L51.4 88L50 91.4L48.6 88Z" fill="#b8860b"/>',
    bigSmile: true, mouth: '<path d="M44.4 57.8Q50 64 55.6 57.8Z" fill="#fff" stroke="#8a2f2f" stroke-width="1.3" stroke-linejoin="round"/>',
    front: '<path d="M33 42C34 28 66 28 67 42C62 35 52 33 47 34C41 35 36 38 33 42Z" fill="#24140c"/>' +
      '<path d="M66 50C75 60 73 73 67 84" stroke="#24140c" stroke-width="5.6" fill="none" stroke-linecap="round"/><circle cx="67" cy="84" r="2.8" fill="#ffd45a"/>' +
      '<circle cx="45" cy="52" r=".7" fill="#7a4a2a"/><circle cx="55" cy="52" r=".7" fill="#7a4a2a"/><circle cx="42" cy="50.6" r=".7" fill="#7a4a2a"/><circle cx="58" cy="50.6" r=".7" fill="#7a4a2a"/>'
  });

  /* 4 · Bilge Selim — uzun beyaz sakal, takke */
  ART[4] = build({
    bg: '#2a1445', glow: '#ce93d8', skin: '#d7a77f', skinD: '#b3825a', cloth: '#6a3b8f', brow: '#f2f2f2', browW: 3.2, browLift: -.6,
    bodyDeco: '<path d="M30 69L50 86L70 69" fill="none" stroke="#e0b856" stroke-width="4"/>',
    under: '<path d="M34 48C28 70 37 91 50 98C63 91 72 70 66 48C64 61 58 66 50 66C42 66 36 61 34 48Z" fill="#f6f6f6"/>' +
      '<path d="M45 70C46 80 48 88 50 94M55 70C54 80 52 88 50 94M40 66C40 76 43 84 46 90M60 66C60 76 57 84 54 90" stroke="#cfd2d6" stroke-width="1.3" fill="none"/>' +
      '<path d="M43 35.6Q50 33.6 57 35.6M42 38.4Q50 36.6 58 38.4" stroke="#b3825a" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".7"/>',
    mouth: '<path d="M46.4 61.2Q50 62.8 53.6 61.2" stroke="#8a4a4a" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    front: '<path d="M37 55.4C42 50.6 47 52.4 50 55.4C53 52.4 58 50.6 63 55.4C58 60.4 53.6 58 50 59C46.4 58 42 60.4 37 55.4Z" fill="#fff"/>' +
      '<path d="M34 36C34 17 66 17 66 36C58 30.6 42 30.6 34 36Z" fill="#f4efe0" stroke="#d9cfa8" stroke-width=".8"/>' +
      '<path d="M34.4 34C42 29.4 58 29.4 65.6 34" stroke="#c9a24a" stroke-width="2.2" fill="none"/>' +
      '<circle cx="50" cy="23" r="2" fill="#c9a24a"/><path d="M44 26.6L50 20.6L56 26.6" stroke="#c9a24a" stroke-width="1" fill="none"/>'
  });

  /* 5 · Tacir Leyla — uzun siyah saç, altın taç */
  ART[5] = build({
    bg: '#4a0f33', glow: '#f48fb1', skin: '#efc29d', skinD: '#cc9c78', cloth: '#b0307a', brow: '#1a0f1c', cheek: '#ec6f8f', lash: true,
    back: '<path d="M24 52C19 22 35 9 50 9C65 9 81 22 76 52C78 68 76 82 72 92H28C24 82 22 68 24 52Z" fill="#1a0f1c"/>' +
      '<path d="M30 30C36 16 52 12 66 18" stroke="#4a3a52" stroke-width="2" fill="none" opacity=".7"/>',
    bodyDeco: '<path d="M32 69C38 78 62 78 68 69L66 74C60 82 40 82 34 74Z" fill="#ffd45a"/>' +
      '<circle cx="50" cy="80" r="3.2" fill="#e91e63" stroke="#fff3c0" stroke-width=".9"/><path d="M26 86C40 94 60 94 74 86" stroke="#ffd45a" stroke-width="1.8" fill="none" stroke-dasharray="1.6 3" stroke-linecap="round"/>',
    mouth: '<path d="M44.6 58Q50 62.6 55.4 58Q50 59.6 44.6 58Z" fill="#c2185b" stroke="#c2185b" stroke-width="1.6" stroke-linejoin="round"/>',
    front: '<path d="M33.6 43C34 27 66 27 66.4 43C63 36 55 31 49 32C42 33 36.4 37 33.6 43Z" fill="#1a0f1c"/>' +
      '<path d="M32 33L37 23L43.6 29L50 17L56.4 29L63 23L68 33C58 28.4 42 28.4 32 33Z" fill="#ffd45a" stroke="#b8860b" stroke-width=".9" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="24" r="2.4" fill="#e91e63" stroke="#fff3c0" stroke-width=".6"/><circle cx="38" cy="27.8" r="1.4" fill="#26c6da"/><circle cx="62" cy="27.8" r="1.4" fill="#26c6da"/>' +
      '<circle cx="33" cy="54.6" r="2.3" fill="#ffd45a"/><circle cx="67" cy="54.6" r="2.3" fill="#ffd45a"/><circle cx="33" cy="59" r="1.7" fill="#e91e63"/><circle cx="67" cy="59" r="1.7" fill="#e91e63"/>'
  });

  /* 6 · Kaşif Orhan — geniş şapka, gözlük, kırmızı atkı */
  ART[6] = build({
    bg: '#0e3d44', glow: '#4dd0e1', skin: '#c89162', skinD: '#a06f44', cloth: '#6d7f3a', brow: '#2d1f17', browW: 2.4,
    bodyDeco: '<path d="M28 68C38 78 62 78 72 68L74 76C62 86 38 86 26 76Z" fill="#d1453b"/><path d="M30 76L36 90L44 82Z" fill="#b53a31"/><path d="M34 72H66" stroke="#f08a80" stroke-width="1.3" stroke-dasharray="2 2.6"/>' +
      '<path d="M16 86L34 76M84 86L66 76" stroke="#4d5a26" stroke-width="3"/>',
    under: '<path d="M34.6 50C35.4 62 43 66 50 66C57 66 64.6 62 65.4 50C61 58 56 60.4 50 60.4C44 60.4 39 58 34.6 50Z" fill="#2d1f17" opacity=".5"/>',
    bigSmile: true, mouth: '<path d="M43.4 57.4Q50 64.4 56.6 57.4Z" fill="#fff" stroke="#7a2e2e" stroke-width="1.3" stroke-linejoin="round"/>',
    front: '<ellipse cx="50" cy="31" rx="35" ry="7" fill="#c9a063"/><ellipse cx="50" cy="32" rx="35" ry="7" fill="none" stroke="#a07a3e" stroke-width="1"/>' +
      '<path d="M35.6 30C34 10 66 10 64.4 30C57 33 43 33 35.6 30Z" fill="#b08a4e"/><path d="M35.2 27.4C43 30.6 57 30.6 64.8 27.4L64.4 31C57 34 43 34 35.6 31Z" fill="#5a3a1c"/>' +
      '<path d="M38 14C44 10.6 56 10.6 62 14" stroke="#d4b27a" stroke-width="1.6" fill="none" opacity=".8"/>' +
      '<path d="M32.4 24C40 18 60 18 67.6 24" stroke="#3a2a1a" stroke-width="2" fill="none"/>' +
      '<circle cx="43" cy="21" r="5" fill="#26323a" stroke="#c9a24a" stroke-width="1.7"/><circle cx="57" cy="21" r="5" fill="#26323a" stroke="#c9a24a" stroke-width="1.7"/>' +
      '<circle cx="43" cy="21" r="3" fill="#4dd0e1" opacity=".8"/><circle cx="57" cy="21" r="3" fill="#4dd0e1" opacity=".8"/><path d="M48 21H52" stroke="#c9a24a" stroke-width="1.6"/>'
  });

  /* 7 · Hancı Mustafa — fes, kıvrık bıyık, güler yüz */
  ART[7] = build({
    bg: '#40250f', glow: '#e0a870', skin: '#e0a878', skinD: '#bd8456', cloth: '#7a4a22', rx: 18, ry: 19, cheek: '#e57373', brow: '#3a2418', browW: 2.4, bigSmile: true,
    bodyDeco: '<path d="M33 69L50 100L67 69Z" fill="#f1e4c4"/><circle cx="50" cy="80" r="1.5" fill="#7a4a22"/><circle cx="50" cy="88" r="1.5" fill="#7a4a22"/><circle cx="50" cy="96" r="1.5" fill="#7a4a22"/>' +
      '<path d="M33 69L50 100M67 69L50 100" stroke="#e0b856" stroke-width="2.2"/>',
    mouth: '<path d="M43.8 60.6Q50 66.6 56.2 60.6Z" fill="#fff" stroke="#7a2e2e" stroke-width="1.3" stroke-linejoin="round"/>',
    front: '<path d="M34 55C37 49.6 45 49.6 50 54C55 49.6 63 49.6 66 55C67 57 64 57.6 62.6 56C58 54 54 56.4 50 57C46 56.4 42 54 37.4 56C36 57.6 33 57 34 55Z" fill="#3a2418"/>' +
      '<path d="M34 55C31 55 30 52 32.4 50.6" stroke="#3a2418" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M66 55C69 55 70 52 67.6 50.6" stroke="#3a2418" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M33 35L37 12L63 12L67 35C58 31 42 31 33 35Z" fill="#b3261e"/><ellipse cx="50" cy="12" rx="13" ry="3.4" fill="#8f1c16"/>' +
      '<path d="M33.4 33.4C42 29.8 58 29.8 66.6 33.4" stroke="#8f1c16" stroke-width="2" fill="none"/>' +
      '<path d="M50 12C62 8 70 16 68 30" stroke="#e0b856" stroke-width="1.8" fill="none"/><path d="M68 30L66.6 38M68 30L68 39M68 30L69.6 38" stroke="#e0b856" stroke-width="1.6" stroke-linecap="round"/><circle cx="68" cy="29.4" r="2.2" fill="#e0b856"/>'
  });

  /* ---- görsel dosyası varsa (img/av/avN.webp) onu kullan ---- */
  var IMG = {}, onReady = null;
  function probe(n) {
    if (typeof Image === 'undefined') return;
    var im = new Image();
    im.onload = function () { IMG[n] = true; if (onReady) onReady(); };
    im.src = 'img/av/av' + n + '.webp';
  }
  for (var k = 0; k < ART.length; k++) probe(k);

  function svg(i) {
    i = ((i % ART.length) + ART.length) % ART.length;
    return IMG[i] ? '<img class="avsvg" alt="" src="img/av/av' + i + '.webp">' : ART[i];
  }

  root.KarakumAvatars = { count: ART.length, svg: svg, set onReady(f) { onReady = f; } };
})(typeof self !== 'undefined' ? self : this);
