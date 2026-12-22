/* KARAKUM - arayüz (tek kişilik + çevrimiçi) */
(function () {
  'use strict';
  var E = KarakumEngine;
  var ICON = { jewel: '💍', silk: '🧣', spice: '🌶️', honey: '🍯', paper: '📜', gold: '🪙' };
  var TYPE_ORDER = ['jewel', 'silk', 'spice', 'honey', 'paper', 'gold'];

  var CAMEL_SVG = '<svg class="camelsvg" viewBox="0 0 120 90"><g fill="currentColor">' +
    '<ellipse cx="55" cy="50" rx="30" ry="14"/><ellipse cx="52" cy="33" rx="13" ry="10"/>' +
    '<path d="M78 46C90 40 88 26 90 16L100 12C106 11 110 14 108 18L99 21C98 32 100 44 88 56Z"/>' +
    '<rect x="31" y="56" width="6" height="28" rx="2"/><rect x="41" y="56" width="6" height="28" rx="2"/>' +
    '<rect x="68" y="56" width="6" height="28" rx="2"/><rect x="78" y="56" width="6" height="28" rx="2"/>' +
    '<path d="M26 46Q16 52 20 66L23 66Q21 54 28 50Z"/>' +
    '<rect x="42" y="29" width="22" height="16" rx="4" fill="rgba(255,255,255,.18)"/></g></svg>';
  var LEADER_SVG = '<svg viewBox="0 0 80 100"><g fill="currentColor">' +
    '<circle cx="38" cy="20" r="8"/><path d="M28 16Q38 4 48 16L48 19L28 19Z"/>' +
    '<path d="M26 32L50 32L58 92L18 92Z"/></g><line x1="64" y1="6" x2="64" y2="96" stroke="currentColor" stroke-width="3"/></svg>';
  var CAMEL_ROW_SVG = '<svg class="cs" viewBox="0 0 120 40"><g fill="currentColor">' +
    '<ellipse cx="25" cy="28" rx="12" ry="5"/><ellipse cx="62" cy="28" rx="12" ry="5"/><ellipse cx="98" cy="28" rx="12" ry="5"/>' +
    '<rect x="14" y="30" width="3" height="9"/><rect x="34" y="30" width="3" height="9"/><rect x="51" y="30" width="3" height="9"/>' +
    '<rect x="70" y="30" width="3" height="9"/><rect x="87" y="30" width="3" height="9"/><rect x="106" y="30" width="3" height="9"/></g></svg>';

  var $ = function (s) { return document.querySelector(s); };
  var mode = null, game = null, view = null, sel = { camel: null, cards: [] };
  var online = null, es = null, lobby = null, aiT = null, toastT = null;

  /* ---------- karakterler (avatar) ---------- */
  var AV = KarakumAvatars, AVL = E.AVATARS;
  var myAv = parseInt(localStorage.getItem('karakum_avatar'), 10);
  if (!(myAv >= 0 && myAv < AVL.length)) myAv = 0;
  function avIdx(p, i) { return p && p.avatar >= 0 && p.avatar < AVL.length ? p.avatar : i % AVL.length; }   // eski kayıtlı oyunlarda avatar yoksa sıraya göre
  function avStyle(a) { return '--pc:' + AVL[a].color + ';--pca:' + AVL[a].color + '44'; }
  function avBadge(a, cls) { return '<span class="avb' + (cls ? ' ' + cls : '') + '" style="--pc:' + AVL[a].color + '">' + AV.svg(a) + '</span>'; }
  function avPickBlock(cur, taken) {   // 8 karakterlik seçim şeridi; başkasının seçtiği soluk görünür
    var h = '<div class="avgrid">';
    AVL.forEach(function (A, i) {
      var off = taken.indexOf(i) >= 0;
      h += '<button class="avo' + (i === cur ? ' on' : '') + (off ? ' off' : '') + '" data-act="avpick" data-n="' + i + '" title="' + esc(A.name) + '" style="--pc:' + A.color + '"' + (off ? ' disabled' : '') + '>' + AV.svg(i) + '</button>';
    });
    return h + '</div><div class="avnm">' + esc(AVL[cur] ? AVL[cur].name : '') + '</div>';
  }
  function refreshPickers() {
    var a = $('#avpick'), b = $('#avpick2');
    if (a) a.innerHTML = avPickBlock(myAv, []);
    if (b) b.innerHTML = avPickBlock(myAv, []);
  }
  function setMyAv(n) { myAv = n; localStorage.setItem('karakum_avatar', String(n)); refreshPickers(); }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show(name) {
    ['menu', 'lobby', 'game'].forEach(function (n) { $('#' + n).classList.toggle('hidden', n !== name); });
  }
  function toast(msg, info) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast' + (info ? ' info' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.add('hidden'); }, 3200);
  }
  function myName() { return ($('#pname').value || '').trim() || 'Oyuncu'; }

  /* ---------- kart çizimi ---------- */
  function resCard(c, cls, attrs) {
    return '<div class="card res t-' + c.type + ' ' + (cls || '') + '" data-cid="' + c.id + '" ' + (attrs || '') + '><div class="orn"></div><div class="medal"><span>' +
      ICON[c.type] + '</span></div><div class="rib">' + E.NAMES[c.type] + '</div></div>';
  }
  function camelCard(c, cls, attrs) {
    return '<div class="card camel c-' + c.color + ' ' + (cls || '') + '" data-cid="' + c.id + '" ' + (attrs || '') + '><div class="orn"></div>' + CAMEL_SVG +
      '<div class="cost">' + c.cost + '</div></div>';
  }
  function backRes() { return '<div class="card back-res"><div class="orn"></div><div class="logo">KARAKUM</div></div>'; }
  function backCamel() { return '<div class="card back-camel"><div class="orn"></div><div class="moon"></div>' + CAMEL_ROW_SVG + '</div>'; }
  function leaderCard(k) {   // kervanbaşı kartı her zaman orijinal görselle; avatar yalnızca oyuncu başlığında gösterilir
    return '<div class="card leader l' + k + '"><div class="orn"></div>' + LEADER_SVG + '<div class="rib">KERVANBAŞI</div></div>';
  }

  /* ---------- durum yardımcıları ---------- */
  function canAct() { return view && !view.over && view.current === view.you; }
  function myHand() { return view.players[view.you].hand || []; }
  function selCamel() { return sel.camel !== null ? view.camelMarket[sel.camel] : null; }
  function needFor(c) { return c.cost + E.surcharge(view, c); }
  function canBuyPhase() { var t = view.turn; return canAct() && t.taken === 0 && !t.bought && !t.free && !t.left; }
  function canTakePhase() { var t = view.turn; return canAct() && !t.bought && !t.free && !t.left && t.taken < 2; }

  function cleanSel() {
    if (!canBuyPhase() || !selCamel()) { sel.camel = null; sel.cards = []; return; }
    var ids = myHand().map(function (c) { return c.id; });
    sel.cards = sel.cards.filter(function (id) { return ids.indexOf(id) >= 0; });
  }

  var nudgeT = null, wasMine = false, audioCtx = null;
  function beep() { sfx('turn'); }
  function beepOld() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t0 = audioCtx.currentTime;
      o.connect(g); g.connect(audioCtx.destination); o.frequency.value = 660;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      o.start(t0); o.stop(t0 + 0.45);
    } catch (e) { /* ses çalınamadı */ }
  }
  var fsVal = 0, peek = false;
  function fitToScreen() {   // içerik ekran yüksekliğine tam sığana kadar kart boyutunu ölçerek ayarlar
    var g = $('#game');
    if (!g || g.classList.contains('hidden')) return;
    var ih = window.innerHeight, iw = window.innerWidth;
    if (iw <= 900) { g.style.removeProperty('--fs'); return; }
    var maxFs = Math.min((iw - 60) / 84, 40), lo = 7, hi = maxFs;
    g.classList.add('measure');
    for (var i = 0; i < 9; i++) {   // ekrana sığan en büyük boyutu ikili aramayla bul
      var mid = (lo + hi) / 2;
      g.style.setProperty('--fs', mid.toFixed(2) + 'px');
      if (g.scrollHeight <= ih - 4) lo = mid; else hi = mid;
    }
    fsVal = Math.floor(lo * 2) / 2;
    g.style.setProperty('--fs', fsVal.toFixed(1) + 'px');
    g.classList.remove('measure');
  }

  var prevRev = null, prevCurrent = null, prevHandIds = null, lastFs = 0, GHOSTMS = 750, overSeen = false;
  var muted = localStorage.getItem('karakum_muted') === '1', actx = null;
  function tone(f, t0, d, type, v) {
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, (v || 0.15) * sfxScale()), t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.start(t0); o.stop(t0 + d + 0.05);
  }
  function sfx(n) {   // küçük sentez ses efektleri (dosya gerekmez)
    if (muted || sfxScale() === 0) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var t = actx.currentTime;
      var seq = {
        card: [[520, 0, .07, 'triangle', .12], [780, .04, .06, 'triangle', .08]],
        buy: [[523, 0, .2, 'sine', .18], [659, .09, .2, 'sine', .18], [784, .18, .3, 'sine', .18]],
        turn: [[660, 0, .18, 'sine', .2], [880, .12, .28, 'sine', .2]],
        win: [[523, 0, .2, 'triangle', .2], [659, .15, .2, 'triangle', .2], [784, .3, .2, 'triangle', .2], [1047, .45, .5, 'triangle', .22]],
        lose: [[392, 0, .3, 'sine', .18], [349, .25, .3, 'sine', .18], [311, .5, .5, 'sine', .18]]
      }[n] || [];
      seq.forEach(function (s) { tone(s[0], t + s[1], s[2], s[3], s[4]); });
    } catch (e) { /* ses yok */ }
  }
  var levelVal = localStorage.getItem('karakum_level') || 'normal';
  function markLevel() {
    document.querySelectorAll('#segLevel button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-n') === levelVal); });
  }

  /* ---------- görselli rehber ---------- */
  var guideStep = 0, GUIDE_N = 10;
  function gC(color, cost, o) {
    o = o || {};
    return '<div class="gitem">' + (o.plus ? '<span class="plus">+1</span>' : '') + '<div class="card camel c-' + color + (o.dim ? ' dim' : '') + '"><div class="orn"></div>' + CAMEL_SVG +
      '<div class="cost">' + cost + '</div></div>' + (o.lab ? '<div class="lab ' + (o.cls || '') + '">' + o.lab + '</div>' : '') + '</div>';
  }
  function gR(type, lab, cls) {
    return '<div class="gitem"><div class="card res t-' + type + '"><div class="orn"></div><div class="medal"><span>' + ICON[type] + '</span></div><div class="rib">' + E.NAMES[type] + '</div></div>' +
      (lab ? '<div class="lab ' + (cls || '') + '">' + lab + '</div>' : '') + '</div>';
  }
  function gL(lab) { return '<div class="gitem">' + leaderCard(0) + (lab ? '<div class="lab">' + lab + '</div>' : '') + '</div>'; }
  function gB(kind, lab) { return '<div class="gitem">' + (kind === 'camel' ? backCamel() : backRes()) + (lab ? '<div class="lab">' + lab + '</div>' : '') + '</div>'; }
  function gT(t) { return '<div class="gtext">' + t + '</div>'; }
  var gA = '<div class="garrow">➜</div>', gEq = '<div class="garrow">=</div>', gPl = '<div class="garrow">+</div>';
  function row(s) { return '<div class="grow">' + s + '</div>'; }
  function guideSteps() {
    return [
      { t: 'Oyunun amacı', fig: row(gL('Kervanbaşı') + gA + gC('blue', 3) + gC('blue', 1) + gC('purple', 1)),
        tx: '<p>Ürün kartlarını harcayarak <b>deve</b> satın alır ve develerinden bir <b>kervan</b> dizersin. Kervanın ne kadar uzun ve değerliyse o kadar çok puan kazanırsın.</p><p>Pazarda yeni deve açılamayınca oyun biter; en çok puanı olan kazanır.</p>' },
      { t: 'Kartlar', fig: row(gC('blue', 3, { lab: 'Deve' }) + gT('sayı = maliyet = puan')) + row(gR('jewel') + gR('silk') + gR('spice') + gR('honey') + gR('paper') + gR('gold', 'Joker', 'gok')),
        tx: '<p><b>Deve kartı:</b> Üzerindeki sayı, satın almak için harcayacağın ürün sayısıdır ve aynı zamanda puanıdır. Devenin rengi, hangi ürünle ödeyeceğini belirler (mavi deve = mücevher, mor = ipek, kırmızı = baharat, turuncu = bal, yeşil = kağıt).</p><p><b>Altın</b> herhangi bir ürün yerine geçer.</p>' },
      { t: 'Sıranda ne yaparsın?', fig: row(gR('jewel') + gR('silk') + gT('<b>Ürün topla</b>') + '<div class="garrow" style="font-size:16px">ya da</div>' + gT('<b>Deve satın al</b>') + gC('red', 2)),
        tx: '<p>Her turda <b>yalnızca birini</b> yaparsan: iki ürün kartı al ya da bir deve satın al. Sonra sıra sıradaki oyuncuya geçer.</p><p>Elinde tutabileceğin kart sayısının sınırı yok.</p>' },
      { t: 'Ürün topla', fig: row(gB('res', 'Deste') + gR('honey') + gR('paper') + gR('gold', 'Açık altın', 'gok') + gA + gT('elin')),
        tx: '<p>Ürün destesinden ya da yanındaki <b>açık kartlardan</b> toplam <b>2 kart</b> al. İstersen biri desteden, biri açıktan olabilir.</p><p><b>Açıkta duran altını</b> almak tüm aksiyonundur: yalnızca 1 kart alırsın. Desteden altın çekersen ikinci kartı yine alabilirsin, ama ikincisi açık altın olamaz.</p>' },
      { t: 'Deve satın al', fig: row(gC('blue', 3, { lab: 'Mavi 3' }) + gEq + gR('jewel') + gR('jewel') + gR('jewel')) +
          row(gC('blue', 2, { lab: 'Mavi 2' }) + gEq + gR('jewel') + gPl + '<div class="gpair">' + gR('silk') + gR('silk') + '</div>' + gT('<small>aynı türden 2 kart = 1 ürün</small>')) +
          row(gC('blue', 3, { lab: 'Mavi 3' }) + gEq + gR('jewel') + gR('jewel') + gPl + gR('gold', 'Joker', 'gok')),
        tx: '<p>Pazardaki bir deveyi, <b>rengindeki ürün kartları</b> ile öde: maliyet kadar kart. Ödeme tam olmalı; fazla kart harcayamazsın.</p><p>Eksik kartı <b>altınla</b> ya da <b>aynı türden iki kartla</b> (iki ipek = bir mücevher yerine) tamamlayabilirsin. Oyunda bir deveye tıklayıp “Otomatik Seç” düğmesini kullanabilirsin.</p>' },
      { t: '+1 fiyat rengi', fig: row(gB('camel', 'Deste') + gC('green', 3, { plus: 1, lab: 'fiyat rengi', cls: 'gno' }) + gC('blue', 2) + gC('green', 1, { plus: 1 }) + gC('red', 2) + gC('green', 4, { plus: 1 })),
        tx: '<p>Deve destesine <b>en yakın</b> pazar kartının rengi neyse (burada yeşil), pazardaki <b>o renkteki tüm develer</b> +1 ürün fazlaya mal olur; o kartın kendisi de.</p><p>Her satın almadan sonra kartlar desteden uzaklaşırıp yeni deve açılır; yani <b>fiyat rengi sürekli değişir</b>. Oyunda bu develerin üstünde kırmızı “+1” rozeti görünür.</p>' },
      { t: 'Kervan kuralı', fig: row(gL('Kervanbaşı') + gC('red', 3) + gC('red', 1, { lab: '✓ aynı renk', cls: 'gok' }) + gC('blue', 1, { lab: '✓ aynı sayı', cls: 'gok' }) + gC('green', 2, { lab: '✗ uymaz', cls: 'gno' })),
        tx: '<p>Satın aldığın deve kervanının <b>sonuna</b> eklenir. Yeni deve, kervanının son devesiyle <b>aynı renkte</b> ya da <b>aynı sayıda</b> olmalıdır. İlk deve her zaman uyar.</p>' },
      { t: 'Kervanbaşının solu', fig: row(gC('green', 2, { dim: 1, lab: 'sol: yarı puan' }) + gL() + gC('red', 3) + gC('red', 1) + gC('blue', 1)) +
          row(gL() + gC('red', 3) + gC('red', 1) + gC('blue', 1) + gC('green', 1, { lab: 'yeni', cls: 'gok' }) + gA + gC('green', 2, { lab: 'sol’dan kervana geçer', cls: 'gok' })),
        tx: '<p>Kervana uymayan deve kervanbaşının <b>soluna</b> konur. Bu develer oyun sonunda puanın <b>yarısını</b> (aşağı yuvarlanır) getirir. Ancak deveyi satın alırken kervana ekleyebiliyorsan soluna koyamazsın.</p><p>Kervanın son devesi değişince soldaki bir deve uyar hale gelirse <b>hemen kervana geçer</b>. Birden fazlası uyuyorsa, oyunda parlayan kartlardan birini seçersin.</p>' },
      { t: '"1" değerli deve', fig: row(gC('orange', 1, { lab: '"1" değerli deve' }) + gA + gR('gold', 'bedava 1 kart', 'gok')),
        tx: '<p>Üzerinde <b>"1"</b> yazan bir deve satın alırsan hemen <b>bedava bir ürün kartı</b> alırsın: desteden ya da açık kartlardan, altın da olabilir.</p>' },
      { t: 'Oyun sonu ve puan', fig: row(gL() + gC('blue', 3) + gC('blue', 1) + gC('purple', 1) + gT('3 + 1 + 1 = <b>5</b>')) + row(gC('green', 2, { dim: 1 }) + gC('green', 3, { dim: 1 }) + gT('sol: (2 + 3) ÷ 2 = <b>2</b> <small>(aşağı)</small>')),
        tx: '<p>Bir oyuncunun turu bittiğinde pazar yeni bir deve ile doldurulamıyorsa (deve destesi bitti) oyun biter.</p><p><b>Puan</b> = kervanındaki deve sayılarının toplamı + soldaki develerin toplamının yarısı. Beraberlikte <b>en uzun kervan</b> kazanır, yine eşitse galibiyet paylaşılır.</p>' },
      { t: 'Hazırsın!', fig: row(gL('Kervanbaşı') + gC('orange', 1) + gC('orange', 3) + gC('red', 3) + gC('red', 4)),
        tx: '<p>İpucu: Kervanını uzun tutmak için renk ve sayı uyumunu düşün; pazardaki fiyat rengine ve rakiplerin beklediği develere dikkat et.</p><p>İyi oyunlar!</p>' }
    ];
  }
  function openGuide(i) {
    var steps = guideSteps();
    guideStep = Math.max(0, Math.min(steps.length - 1, i));
    var s = steps[guideStep], dots = '';
    steps.forEach(function (x, k) { dots += '<button class="gdot' + (k === guideStep ? ' on' : '') + '" data-act="guide" data-n="' + k + '" title="' + x.t + '"></button>'; });
    $('#modal').innerHTML = '<div class="mcard guide"><div class="gstep">Adım ' + (guideStep + 1) + ' / ' + steps.length + '</div><h2>' + s.t + '</h2>' +
      '<div class="gfig">' + s.fig + '</div><div class="gtx">' + s.tx + '</div><div class="gdots">' + dots + '</div>' +
      '<div class="row"><button class="btn" data-act="guide" data-n="' + (guideStep - 1) + '"' + (guideStep === 0 ? ' disabled' : '') + '>← Önceki</button>' +
      (guideStep < steps.length - 1 ? '<button class="btn ok" data-act="guide" data-n="' + (guideStep + 1) + '">Sonraki →</button>' : '<button class="btn ok" data-act="close-modal">Kapat</button>') + '</div></div>';
    $('#modal').classList.remove('hidden');
  }

  function markBots() {
    var v = $('#botcount').value;
    document.querySelectorAll('#segBots button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-n') === v); });
  }
  function miniCamel(c, cls) {
    return '<div class="card camel c-' + c.color + ' ' + (cls || '') + '"><div class="orn"></div><div class="cost">' + c.cost + '</div></div>';
  }
  function resultHtml2() {
    var r = view.result, me = view.you, iWon = r.winners.indexOf(me) >= 0, delay = overSeen ? 0 : 1.7;
    var names = r.winners.map(function (i) { return esc(view.players[i].name); }).join(' & ');
    var order = view.players.map(function (p, i) { return i; }).sort(function (a, b) {
      return r.scores[b].total - r.scores[a].total || view.players[b].caravan.length - view.players[a].caravan.length ||
        (r.winners.indexOf(b) >= 0) - (r.winners.indexOf(a) >= 0);
    });
    var h = '<div class="overlay" style="animation-delay:' + delay + 's">';
    if (iWon && !overSeen) {
      var cols = ['#ffd45a', '#ff6b6b', '#6bdc8a', '#6aa8ff', '#c08bff'], cf = '';
      for (var k = 0; k < 60; k++) cf += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[k % 5] + ';animation-delay:' + (1.8 + Math.random() * 1.5).toFixed(2) + 's;animation-duration:' + (2.5 + Math.random() * 2).toFixed(2) + 's"></i>';
      h += '<div class="confetti">' + cf + '</div>';
    }
    h += '<div class="rcard ' + (iWon ? 'won' : 'lost') + '"><div class="rcrown">' + (iWon ? '🏆' : '🐪') + '</div>' +
      '<div class="rtitle">' + (iWon ? (r.winners.length > 1 ? 'Ortak Zafer!' : 'Zafer!') : 'Kazanan: ' + names) + '</div>' +
      '<div class="rsub">' + (iWon ? 'Karakum Çölü\'nün en iyi kervanbaşısı sensin' : names + ' kervanını çölden geçirdi') + '</div><div class="rlist">';
    order.forEach(function (i, rank) {
      var p = view.players[i], s = r.scores[i], win = r.winners.indexOf(i) >= 0;
      h += '<div class="rrow' + (win ? ' win' : '') + '"><div class="rrank">' + (['🥇', '🥈', '🥉', '4'][rank] || rank + 1) + '</div><div class="rmain">' +
        '<div class="rname">' + esc(p.name) + (i === me ? ' <small>(sen)</small>' : '') + '</div><div class="rvan">';
      p.left.forEach(function (c) { h += miniCamel(c, 'lft'); });
      p.caravan.forEach(function (c) { h += miniCamel(c); });
      h += '</div><div class="rdet">Kervan ' + s.caravan + ' + sol yarısı ' + s.left + ' · ' + p.caravan.length + ' deve</div></div>' +
        '<div class="rscore"><span class="cnt-up" data-n="' + s.total + '">' + s.total + '</span><small>puan</small></div></div>';
    });
    h += '</div><div class="row">';
    if (mode === 'solo') h += '<button class="btn ok big" data-act="solo-again">Yeniden Oyna</button>';
    else if (lobby && lobby.you === 0) h += '<button class="btn ok big" data-act="start">Yeni Oyun</button>';
    else h += '<span class="hint">Oda sahibinin yeni oyun başlatması bekleniyor…</span>';
    return h + '<button class="btn" data-act="leave">Menü</button></div></div></div>';
  }
  function resultHtml3() {   // ayrıntılı sonuç ekranı
    var r = view.result, me = view.you, iWon = r.winners.indexOf(me) >= 0, delay = overSeen ? 0 : 1.7;
    var names = r.winners.map(function (i) { return esc(view.players[i].name); }).join(' & ');
    var order = view.players.map(function (p, i) { return i; }).sort(function (a, b) {
      return r.scores[b].total - r.scores[a].total || view.players[b].caravan.length - view.players[a].caravan.length ||
        (r.winners.indexOf(b) >= 0) - (r.winners.indexOf(a) >= 0);
    });
    var h = '<div class="overlay" style="animation-delay:' + delay + 's">';
    if (iWon && !overSeen) {
      var cols = ['#ffd45a', '#ff6b6b', '#6bdc8a', '#6aa8ff', '#c08bff'], cf = '';
      for (var k = 0; k < 60; k++) cf += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[k % 5] + ';animation-delay:' + (1.8 + Math.random() * 1.5).toFixed(2) + 's;animation-duration:' + (2.5 + Math.random() * 2).toFixed(2) + 's"></i>';
      h += '<div class="confetti">' + cf + '</div>';
    }
    h += '<div class="rcard wide ' + (iWon ? 'won' : 'lost') + '"><div class="rtitleline"><span class="rcrown">' + (iWon ? '🏆' : '🐪') + '</span><div><div class="rtitle">' +
      (iWon ? (r.winners.length > 1 ? 'Ortak Zafer!' : 'Zafer!') : 'Kazanan: ' + names) + '</div><div class="rsub">' +
      (iWon ? 'Karakum Çölü\'nün en iyi kervanbaşısı sensin' : names + ' kervanını çölden geçirdi') + '</div>' + levelChip() + '</div></div><div class="rlist">';
    order.forEach(function (i, rank) {
      var p = view.players[i], s = r.scores[i], win = r.winners.indexOf(i) >= 0;
      var cs = p.caravan.map(function (c) { return c.cost; }), ls = p.left.map(function (c) { return c.cost; });
      var form = 'Kervan: ' + (cs.length ? cs.join(' + ') + ' = <b>' + s.caravan + '</b>' : '<b>0</b>') +
        (ls.length ? ' &nbsp;·&nbsp; Sol: (' + ls.join(' + ') + ') ÷ 2 = <b>' + s.left + '</b> <small>(aşağı yuvarlanır)</small>' : ' &nbsp;·&nbsp; Sol: yok');
      h += '<div class="rrow2' + (win ? ' win' : '') + '" style="' + avStyle(avIdx(p, i)) + '"><div class="rhead"><div class="rrank">' + (['🥇', '🥈', '🥉', '4'][rank] || rank + 1) + '</div>' +
        '<div class="rname">' + avBadge(avIdx(p, i), 'lg') + esc(p.name) + (i === me ? ' <small>(sen)</small>' : '') + '</div>' +
        '<div class="rstats"><div><b>' + s.caravan + '</b><small>kervan puanı</small></div><div><b>' + s.left + '</b><small>sol (yarı)</small></div>' +
        '<div><b>' + p.caravan.length + '</b><small>kervan uzunluğu</small></div>' + (p.left.length ? '<div><b>' + p.left.length + '</b><small>soldaki deve</small></div>' : '') + '</div>' +
        '<div class="rscore"><span class="cnt-up" data-n="' + s.total + '">' + s.total + '</span><small>toplam</small></div></div>' +
        '<div class="rsum">Kervan <b>' + s.caravan + '</b> + Sol <b>' + s.left + '</b> · ' + p.caravan.length + ' deve</div>' +
        '<div class="rvan2">';
      if (p.left.length) {
        h += '<div class="rgrp"><div class="rl">SOL · yarı puan</div><div class="rcards">';
        p.left.forEach(function (c) { h += miniCamel(c, 'dim'); });
        h += '</div></div>';
      }
      h += '<div class="rgrp"><div class="rl">KERVANBAŞI</div><div class="rcards">' + leaderCard(p.leader, avIdx(p, i)) + '</div></div>' +
        '<div class="rgrp rgrow"><div class="rl">KERVAN · tam puan</div><div class="rcards">';
      p.caravan.forEach(function (c) { h += miniCamel(c); });
      h += '</div></div></div><div class="rform">' + form + '</div></div>';
    });
    h += '</div><div class="row">';
    if (mode === 'solo') h += '<button class="btn ok big" data-act="solo-again">Yeniden Oyna</button>';
    else if (lobby && lobby.you === 0) h += '<button class="btn ok big" data-act="start">Yeni Oyun</button>';
    else h += '<span class="hint">Oda sahibinin yeni oyun başlatması bekleniyor…</span>';
    return h + '<button class="btn" data-act="peek">Masayı İncele</button><button class="btn" data-act="leave">Menü</button></div></div></div>';
  }
  function celebrate() {   // sonuç ekranı açılınca puanlar sayaç gibi artar, ses çalınır
    var els = document.querySelectorAll('.cnt-up');
    els.forEach(function (el) { el.textContent = '0'; });
    setTimeout(function () {
      els.forEach(function (el) {
        var n = +el.getAttribute('data-n'), t0 = performance.now();
        (function step(now) {
          var k = Math.min(1, (now - t0) / 1100);
          el.textContent = Math.round(n * k);
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, 2100);
    setTimeout(function () { if (view && view.result) sfx(view.result.winners.indexOf(view.you) >= 0 ? 'win' : 'lose'); }, 1750);
  }
  var zoomT = null, zoomEl = null;
  function hideZoom() { clearTimeout(zoomT); if (zoomEl) { zoomEl.remove(); zoomEl = null; } }

  var cfg = {};
  try { cfg = JSON.parse(localStorage.getItem('karakum_cfg') || '{}'); } catch (e) { cfg = {}; }
  cfg.anim = cfg.anim || 750; cfg.bot = cfg.bot || 1400; cfg.zoom = cfg.zoom !== false;
  cfg.mvol = cfg.mvol === undefined ? 45 : cfg.mvol; cfg.svol = cfg.svol === undefined ? 100 : cfg.svol;   // müzik ve efekt ses seviyeleri (0-100)
  function sfxScale() { return cfg.svol / 100; }
  GHOSTMS = cfg.anim;
  var BOT_NAMES = ['🧔 Tüccar Hasan', '👳 Kervancı Kemal', '🧕 Deveci Zeynep', '🧑‍🌾 Gezgin Aylin'];
  var prevScores = null;
  function seg(k, opts, cur) {
    return '<div class="seg">' + opts.map(function (o) {
      return '<button class="' + (String(o[1]) === String(cur) ? 'on' : '') + '" data-act="cfg" data-k="' + k + '" data-v="' + o[1] + '">' + o[0] + '</button>';
    }).join('') + '</div>';
  }
  function openSettings() {
    var m = $('#modal');
    m.innerHTML = '<div class="mcard"><h2>Ayarlar</h2><p>Ses</p>' + seg('sound', [['Açık', '1'], ['Kapalı', '0']], muted ? '0' : '1') + volumeControls() +
      '<p>Kart animasyon hızı</p>' + seg('anim', [['Hızlı', 450], ['Normal', 750], ['Yavaş', 1100]], cfg.anim) +
      '<p>Bot oynama hızı (tek kişilik)</p>' + seg('bot', [['Hızlı', 800], ['Normal', 1400], ['Yavaş', 2200]], cfg.bot) +
      '<p>Kart önizleme (üzerinde beklerken büyütme)</p>' + seg('zoom', [['Açık', '1'], ['Kapalı', '0']], cfg.zoom ? '1' : '0') +
      '<div class="row"><button class="btn" data-act="close-modal">Kapat</button></div></div>';
    m.classList.remove('hidden');
  }
  function popScore(i, d) {   // puan arttığında kart yerine ulaşınca "+N" yükselir
    setTimeout(function () {
      var b = document.querySelector('.pl[data-pi="' + i + '"] .pstat b');
      if (!b) return;
      var r = b.getBoundingClientRect(), e = document.createElement('div');
      e.className = 'scorepop'; e.textContent = '+' + d;
      e.style.left = (r.left + r.width / 2) + 'px'; e.style.top = r.top + 'px';
      document.body.appendChild(e);
      setTimeout(function () { e.remove(); }, 1500);
    }, GHOSTMS * 0.85);
  }

  var LEVEL_TR = { easy: 'Kolay', normal: 'Normal', hard: 'Zor', expert: 'Uzman' };
  function levelChip() {   // botlu oyunlarda zorluk seviyesi rozeti (oyun üst çubuğu ve sonuç ekranı)
    if (!view || !view.players.some(function (p) { return p.ai; })) return '';
    var lv = 'normal';
    if (mode === 'solo' && game) { var b = game.players.filter(function (p) { return p.ai; })[0]; lv = (b && b.level) || 'normal'; }
    return '<span class="lvchip lv-' + lv + '" title="Bot zorluğu">⚔ Zorluk: ' + (LEVEL_TR[lv] || 'Normal') + '</span>';
  }

  function myBadge() {
    var t = view.turn;
    if (t.left) return '▶ SENDE · deveyi seç';
    if (t.free) return '▶ SENDE · bedava kart al';
    if (t.taken === 1) return '▶ SENDE · 1 kart daha';
    return '▶ SIRA SENDE';
  }
  function zoneOf(el) {
    return el.closest('.hand') ? 'hand' : el.closest('.slot.rm') ? 'rmarket' : el.closest('.slot.cm') ? 'cmarket' : el.closest('.van') ? 'van' : 'other';
  }
  function snapshotCards() {
    var m = {};
    document.querySelectorAll('#game [data-cid]').forEach(function (el) {
      var r = el.getBoundingClientRect();
      m[el.getAttribute('data-cid')] = { x: r.left, y: r.top, w: r.width, h: r.height, html: el.outerHTML, zone: zoneOf(el), fs: getComputedStyle(el).fontSize };
    });
    return m;
  }
  function makeGhost(html, r, fs) {
    var d = document.createElement('div');
    d.className = 'ghost'; d.innerHTML = html;
    d.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;font-size:' + fs;
    document.body.appendChild(d);
    return d;
  }
  function fly(el, r, from, i) {   // kart eski yerinden yeni yerine uçar
    var g = makeGhost(el.outerHTML, { x: r.left, y: r.top, w: r.width, h: r.height }, getComputedStyle(el).fontSize);
    el.style.visibility = 'hidden';
    var a = g.animate([
      { transform: 'translate(' + (from.x - r.left) + 'px,' + (from.y - r.top) + 'px) scale(' + (from.w / r.width) + ')' },
      { transform: 'none' }
    ], { duration: GHOSTMS, delay: i * 110, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    a.onfinish = function () { g.remove(); el.style.visibility = ''; };
  }
  function animateCards(before) {
    if (!before || !Object.keys(before).length || lastFs !== fsVal) return;
    var idx = 0, seen = {}, bought = false;
    var deckC = document.querySelector('.cdeck .card'), deckR = document.querySelector('.rdeck .card');
    document.querySelectorAll('#game [data-cid]').forEach(function (el) {
      var id = el.getAttribute('data-cid'), r = el.getBoundingClientRect(), f = before[id], from;
      seen[id] = 1;
      if (f) {
        if (f.zone === zoneOf(el) && Math.abs(f.x - r.left) < f.w * .35 && Math.abs(f.y - r.top) < f.h * .35) return;
        from = f;
      } else {
        var d = id.charAt(0) === 'c' ? deckC : deckR;
        if (!d) return;
        var dr = d.getBoundingClientRect();
        from = { x: dr.left, y: dr.top, w: dr.width, h: dr.height };
      }
      if (id.charAt(0) === 'c' && f && f.zone === 'cmarket' && zoneOf(el) === 'van') bought = true;
      fly(el, r, from, idx++);
    });
    if (idx) sfx(bought ? 'buy' : 'card');
    Object.keys(before).forEach(function (id) {   // kaybolan kartlar: başka oyuncu aldı ya da ödeme yapıldı
      if (seen[id]) return;
      var b = before[id], t;
      if (b.zone === 'rmarket') {
        var pl = document.querySelector('.pl[data-pi="' + prevCurrent + '"]');
        if (!pl) return;
        var pr = pl.getBoundingClientRect(); t = { x: pr.left + pr.width / 2, y: pr.top + pr.height / 2 };
      } else if (b.zone === 'hand' && deckR) {
        var q = deckR.getBoundingClientRect(); t = { x: q.left + q.width / 2, y: q.top + q.height / 2 };
      } else return;
      var g = makeGhost(b.html, b, b.fs);
      g.animate([{ transform: 'none', opacity: 1 },
        { transform: 'translate(' + (t.x - b.x - b.w / 2) + 'px,' + (t.y - b.y - b.h / 2) + 'px) scale(.4)', opacity: 0 }],
        { duration: GHOSTMS, delay: idx * 110, easing: 'ease-in', fill: 'both' }).onfinish = function () { g.remove(); };
      idx++;
    });
  }

  function turnAlerts() {   // sıra sende olunca ses + başlık; 15 sn işlem yoksa tekrar uyar
    var mine = canAct();
    document.title = mine ? '▶ Sıra sende! – Karakum' : 'Karakum';
    clearTimeout(nudgeT);
    if (mine) {
      if (!wasMine) beep();
      nudgeT = setTimeout(function () {
        beep();
        var s = document.querySelector('.pl.me .turnbadge'), a = document.querySelector('.pl.me');
        if (s) s.classList.add('nudge'); if (a) a.classList.add('nudge');
      }, 15000);
    }
    wasMine = mine;
  }
  function bannerHtml() {
    if (view.over) return 'Oyun bitti!';
    var t = view.turn;
    if (canAct()) return '<b>▶ ' + ((t.taken === 1 || t.free || t.left) ? 'SIRA HÂLÂ SENDE' : 'SIRA SENDE') + '</b> — ' + statusText();
    return '⏳ ' + statusText();
  }
  function lastMove() {
    var l = view.log[view.log.length - 1];
    return l ? '<div class="note">Son hamle: ' + esc(l) + '</div>' : '';
  }

  function statusText() {
    var v = view, t = v.turn, p = v.players[v.current];
    if (v.over) return 'Oyun bitti!';
    if (v.endTriggered) { /* pazar dolamadı ama tur tamamlanıyor */ }
    if (v.current !== v.you) return esc(p.name) + ' oynuyor…' + (p.ai ? ' 🤖' : '');
    if (t.left) return 'Kervanına eklenecek deveyi seç (parlayan sol kartlar).';
    if (t.free) return '"1" değerli deve: bedava bir ürün kartı al (desteden ya da açık kartlardan).';
    if (t.taken === 1) return 'Bir ürün kartı daha al (açıktaki altın alınamaz).';
    return 'Sıra sende: 2 ürün kartı al ya da bir deve satın al.';
  }

  /* ---------- çizim ---------- */
  function playerRow(p, i, isMe, extra) {   // sol: büyük karakter portresi + ad + puan; sağ: kervan (ve elim)
    var a = avIdx(p, i), cur = view.current === i && !view.over;
    var h = '<div class="pl' + (cur ? ' cur' : '') + (isMe ? ' me' : '') + '" data-pi="' + i + '" style="' + avStyle(a) + '">' +
      '<div class="pside"><div class="pport">' + AV.svg(a) + '</div><div class="pn">' + esc(p.name) + (isMe ? ' <small>(sen)</small>' : '') + '</div>' +
      '<div class="pstat">Puan <b>' + p.score.total + '</b>' + (isMe ? '' : ' · ' + p.handCount + ' kart') + '</div>' +
      '<span class="turnbadge' + (cur ? '' : ' ph') + '">' + (cur ? (isMe ? myBadge() : '▶ SIRADA') : (isMe ? '▶ SIRA SENDE' : '▶ SIRADA')) + '</span></div>' +   // sıra rozeti hep yer tutar (gizlisi de), yükseklik değişmesin
      '<div class="pmain"><div class="van' + (isMe ? '' : ' opp-van') + '">';
    p.left.forEach(function (c, k) {
      var glow = isMe && view.turn.left && view.turn.left.indexOf(k) >= 0;
      h += camelCard(c, 'lft' + (glow ? ' glow' : ''), glow ? 'data-act="left" data-i="' + k + '"' : '');
    });
    h += leaderCard(p.leader);
    p.caravan.forEach(function (c) { h += camelCard(c); });
    if (!view.over) {   // kervanın sonunda: sıradaki devenin uyması gereken renk ya da sayı
      var lastC = p.caravan[p.caravan.length - 1];
      h += '<div class="phslot' + (cur ? ' on' : '') + '" title="' + (lastC ? 'Sıradaki deve bu renkte ya da bu sayıda olmalı' : 'İlk deve her zaman uyar') + '">' +
        (lastC ? '<span class="phdot c-' + lastC.color + '"></span><span class="phor">ya da</span><span class="phnum">' + lastC.cost + '</span>' : '<span class="phtx">ilk<br>deve</span>') + '</div>';
    }
    return h + '</div>' + (extra || '') + '</div></div>';
  }
  function playerRowOld(p, i, isMe, extra) {
    var a = avIdx(p, i);
    var h = '<div class="pl' + (view.current === i ? ' cur' : '') + (isMe ? ' me' : '') + '" data-pi="' + i + '" style="' + avStyle(a) + '"><div class="phead"><span class="pname">' + avBadge(a) + '<span class="pn">' +
      esc(p.name) + (isMe ? ' (sen)' : '') + (view.current === i && !view.over ? ' <span class="turnbadge">' + (isMe ? myBadge() : '▶ SIRADA') + '</span>' : '') + '</span></span><span>Puan: <b>' + p.score.total + '</b>' +
      (isMe ? '' : ' · Elinde ' + p.handCount + ' kart') + '</span></div>';
    h += '<div class="van' + (isMe ? '' : ' opp-van') + '">';

    p.left.forEach(function (c, k) {
      var glow = isMe && view.turn.left && view.turn.left.indexOf(k) >= 0;
      h += camelCard(c, 'lft' + (glow ? ' glow' : ''), glow ? 'data-act="left" data-i="' + k + '"' : '');
    });
    h += leaderCard(p.leader, a);
    p.caravan.forEach(function (c) { h += camelCard(c); });
    return h + '</div>' + (extra || '') + '</div>';
  }

  function tableHtml() {
    var v = view, h = '<div class="table"><div class="tgrp"><div class="tl">DEVELER</div><div class="slot deck cdeck">' + backCamel() +
      '<span class="cnt">' + v.camelDeckCount + '</span></div>';
    var buy = canBuyPhase(), hand = myHand();
    v.camelMarket.forEach(function (c, i) {
      if (!c) { h += '<div class="slot empty"></div>'; return; }
      var sur = E.surcharge(v, c), aff = buy && E.autoPay(hand, c.color, c.cost + sur);
      h += '<div class="slot cm' + (sel.camel === i ? ' sel' : '') + (aff ? ' afford' : '') + '" data-act="camel" data-i="' + i + '">' +
        (sur ? '<span class="plus">+1</span>' : '') + camelCard(c) +
        '</div>';
    });
    var f = v.camelMarket[0];
    h += '</div><div class="tgrp"><div class="tl">ÜRÜNLER</div><div class="slot deck rdeck' + (canTakePhase() || (canAct() && v.turn.free) ? ' click' : '') + '" data-act="take-deck">' + backRes() +
      '<span class="cnt">' + v.resDeckCount + '</span></div>';
    v.resMarket.forEach(function (c, i) {
      if (!c) { h += '<div class="slot empty"></div>'; return; }
      h += '<div class="slot rm" data-act="take-market" data-i="' + i + '">' + resCard(c) + '</div>';
    });
    return h + '</div></div>';
  }

  function handHtml() {
    var hand = myHand().slice().sort(function (a, b) { return TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type); });
    var pay = sel.camel !== null;
    var h = '<div class="hand">';
    if (!hand.length) h += '<span class="note">Elinde kart yok.</span>';
    hand.forEach(function (c) {
      h += '<div class="hc' + (pay ? ' pay' : '') + (sel.cards.indexOf(c.id) >= 0 ? ' sel' : '') + (prevHandIds && prevHandIds.indexOf(c.id) < 0 ? ' newc' : '') + '" data-act="hand" data-id="' + c.id + '">' + resCard(c) + '</div>';
    });
    return h + '</div>';
  }

  function actionHtml() {
    var v = view, t = v.turn, h = '<div class="actbar' + (canAct() ? ' mine' : '') + '"><div class="msg">';
    var camel = selCamel();
    if (canBuyPhase() && camel) {
      var need = needFor(camel), chosen = myHand().filter(function (c) { return sel.cards.indexOf(c.id) >= 0; });
      var val = E.paymentValue(chosen, camel.color), ok = E.validatePayment(chosen, camel.color, need);
      h += '<b>' + E.COLOR_NAMES[camel.color] + ' "' + camel.cost + '" deve</b> — gereken: <b>' + need + '</b> ürün' +
        (need > camel.cost ? ' (+1 fiyat rengi)' : '') + ' · seçilen: <b>' + (val < 0 ? '? (aynı türden 2\'şer kart seç)' : val) + '</b>' +
        '</div><button class="btn small" data-act="auto">Otomatik Seç</button>' +
        '<button class="btn ok" data-act="buy"' + (ok ? '' : ' disabled') + '>Satın Al</button>' +
        '<button class="btn small" data-act="cancel">Vazgeç</button>';
    } else {
      var needPass = canAct() && t.taken === 0 && !t.bought && !t.free && !t.left && !(v.resDeckCount || v.resMarket.some(Boolean));
      if (!needPass) return '<div class="actbar idle"></div>';
      h += '<b>Ürün kartı kalmadı.</b></div>';
      if (canAct() && t.taken === 0 && !t.bought && !t.free && !t.left && !(v.resDeckCount || v.resMarket.some(Boolean)))
        h += '<button class="btn" data-act="pass">Pas Geç</button>';
    }
    return h + '</div>';
  }

  function sideHtml() {
    var h = '<div class="box"><h4>PUANLAR</h4><table>';
    view.players.forEach(function (p, i) {
      h += '<tr><td>' + (view.current === i ? '▶ ' : '') + esc(p.name) + '</td><td class="n">' + p.score.total + '</td></tr>';
    });
    h += '</table><div class="note" style="margin-top:6px">Kalan deve destesi: ' + view.camelDeckCount + '. Pazar yeni deve ile doldurulamazsa oyun biter.</div></div>';
    h += '<div class="box"><h4>OYUN GÜNLÜĞÜ</h4><ul class="log">';
    view.log.forEach(function (m) { h += '<li>' + esc(m) + '</li>'; });
    h += '</ul></div>';
    return h;
  }

  function resultHtml() {
    var r = view.result, h = '<div class="overlay" style="animation-delay:' + (overSeen ? 0 : 1.7) + 's"><div class="rcard"><h2>';
    var names = r.winners.map(function (i) { return esc(view.players[i].name); });
    h += (r.winners.length > 1 ? 'Kazananlar: ' : 'Kazanan: ') + names.join(' & ') + ' 🏆</h2>';
    h += '<table><tr><th>Oyuncu</th><th>Kervan</th><th>Sol (yarı)</th><th>Toplam</th><th>Uzunluk</th></tr>';
    view.players.map(function (p, i) { return i; }).sort(function (a, b) {
      return r.scores[b].total - r.scores[a].total || view.players[b].caravan.length - view.players[a].caravan.length ||
        (r.winners.indexOf(b) >= 0) - (r.winners.indexOf(a) >= 0);
    }).forEach(function (i) {
      var p = view.players[i], s = r.scores[i];
      h += '<tr' + (r.winners.indexOf(i) >= 0 ? ' class="win"' : '') + '><td>' + esc(p.name) + (i === view.you ? ' <small>(sen)</small>' : '') + '</td><td>' + s.caravan + '</td><td>' + s.left +
        '</td><td>' + s.total + '</td><td>' + p.caravan.length + '</td></tr>';
    });
    h += '</table><div class="row">';
    if (mode === 'solo') h += '<button class="btn ok" data-act="solo-again">Yeniden Oyna</button>';
    else if (lobby && lobby.you === 0) h += '<button class="btn ok" data-act="start">Yeni Oyun</button>';
    else h += '<span class="hint">Oda sahibinin yeni oyun başlatması bekleniyor…</span>';
    h += '<button class="btn" data-act="leave">Menü</button></div></div></div>';
    return h;
  }

  function render() {
    if (!view) return;
    cleanSel();
    if (prevRev === null || view.rev < prevRev) { prevHandIds = null; prevScores = null; }
    var me = view.you, h = '<header class="bar"><div class="title">KARAKUM</div>' + levelChip() + '<div class="status' + '">' +
      '</div><div class="bbtns"><button data-act="settings" title="Ayarlar">⚙</button><button data-act="mute" title="Ses">' + (muted ? '🔇' : '🔊') + '</button><button data-act="rules" title="Kurallar">?</button><button data-act="fs" title="Tam ekran">⛶</button><button data-act="leave" title="Menü">☰</button></div></header>';
    h += '<div class="main"><div class="board"><div class="opps">';
    view.players.forEach(function (p, i) { if (i !== me) h += playerRow(p, i, false); });
    h += '</div>' + tableHtml() + playerRow(view.players[me], me, true, handHtml()) + actionHtml() + '</div></div>';
    if (!view.over) peek = false;
    if (view.over) h += peek ? '<button class="btn peekback" data-act="unpeek">🏆 Sonuçlara dön</button>' : resultHtml3();
    var before = (prevRev !== null && view.rev >= prevRev) ? snapshotCards() : null;
    document.querySelectorAll('.ghost').forEach(function (g) { g.remove(); });
    hideZoom();
    $('#game').innerHTML = h;
    turnAlerts();
    fitToScreen();
    animateCards(before);
    var firstOver = view.over && !overSeen;
    lastFs = fsVal; prevRev = view.rev; prevCurrent = view.current; overSeen = !!view.over;
    if (firstOver) celebrate();
    prevHandIds = myHand().map(function (c) { return c.id; });
    var scoreNow = view.players.map(function (p) { return p.score.total; });
    if (prevScores && prevScores.length === scoreNow.length) scoreNow.forEach(function (t, i) { if (t > prevScores[i]) popScore(i, t - prevScores[i]); });
    prevScores = scoreNow;
  }

  /* ---------- hamle gönderme ---------- */
  function dispatch(a) {
    if (mode === 'solo') {
      var r = E.apply(game, 0, a);
      if (!r.ok) { toast(r.error); return; }
      sel = { camel: null, cards: [] };
      afterSolo();
    } else {
      sel = { camel: null, cards: [] };
      post('/api/action', { action: a }).then(function (d) { if (d && d.error) toast(d.error); });
    }
  }
  function afterSolo() {
    view = E.viewFor(game, 0);
    if (game.over) localStorage.removeItem('karakum_solo');
    else localStorage.setItem('karakum_solo', JSON.stringify(game));
    render();
    clearTimeout(aiT);
    if (!game.over && game.players[game.current].ai)
      aiT = setTimeout(function () { E.aiStep(game); afterSolo(); }, cfg.bot);
  }

  function startSolo(resume) {
    mode = 'solo';
    if (resume) game = JSON.parse(localStorage.getItem('karakum_solo'));
    else {
      var n = parseInt($('#botcount').value, 10) || 1, pl = [{ name: myName(), ai: false, avatar: myAv }];
      for (var i = 1; i <= n; i++) pl.push({ name: '', ai: true, level: levelVal });   // botlar rastgele boş bir karakter alır, adı karakterin adı olur
      game = E.createGame(pl);
    }
    sel = { camel: null, cards: [] };
    show('game');
    afterSolo();
  }

  /* ---------- çevrimiçi ---------- */
  function post(url, body) {
    var b = Object.assign({ code: online && online.code, token: online && online.token }, body || {});
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
      .then(function (r) { return r.json(); }).catch(function () { return { error: 'Sunucuya ulaşılamadı.' }; });
  }
  function onlineAvailable() { return location.protocol.indexOf('http') === 0; }

  function renderOnlineEntry() {
    $('#lobby').innerHTML = '<div class="menu-card"><h1 class="logo">KARAKUM</h1><p class="sub">Çevrimiçi oda</p>' +
      '<label class="fld">Adın<input id="oname" maxlength="16" value="' + esc(myName()) + '"></label>' +
      '<div class="fld">Karakterin<div class="avpick" id="avpick2">' + avPickBlock(myAv, []) + '</div></div>' +
      '<div class="grp"><button class="btn big" data-act="create">Yeni Oda Kur</button></div>' +
      '<div class="grp"><label class="fld">Oda kodu<input id="ocode" maxlength="4" placeholder="ABCD" style="text-transform:uppercase"></label>' +
      '<button class="btn big" data-act="join">Odaya Katıl</button></div>' +
      '<div class="row"><button class="btn small" data-act="leave">← Menü</button></div></div>';
    show('lobby');
  }

  function renderLobby() {
    var L = lobby, host = L.you === 0, h = '<div class="menu-card"><h1 class="logo">KARAKUM</h1><p class="sub">Oda kodu</p><div class="code">' + L.code + '</div>' +
      '<p class="hint">Diğer oyuncular "Çevrimiçi → Odaya Katıl" ile bu kodu girsin.</p><ul class="members">';
    L.members.forEach(function (m, i) {
      h += '<li class="' + (m.connected ? '' : 'off') + '"><span class="mrow">' + avBadge(avIdx(m, i)) + '<span>' + esc(m.name) + (m.ai ? ' 🤖' : '') + (i === 0 ? ' (oda sahibi)' : '') + (i === L.you ? ' — sen' : '') + '</span></span><span>' + (m.connected ? '●' : 'bağlantı yok') + '</span></li>';
    });
    h += '</ul>';
    var taken = L.members.map(function (m, i) { return i === L.you ? -1 : m.avatar; });
    h += '<div class="fld">Karakterini seç<div class="avpick" id="avpick3">' + avPickBlock(avIdx(L.members[L.you], L.you), taken) + '</div></div>';
    if (host) h += '<div class="row"><button class="btn small" data-act="addbot">+ Bot Ekle</button><button class="btn small" data-act="removebot">− Bot Çıkar</button></div>' +
      '<div class="grp"><button class="btn big ok" data-act="start"' + (L.members.length < 2 ? ' disabled' : '') + '>Oyunu Başlat</button></div>';
    else h += '<p class="hint">Oda sahibinin oyunu başlatması bekleniyor…</p>';
    h += '<div class="row"><button class="btn small" data-act="leave">Odadan Çık</button></div></div>';
    $('#lobby').innerHTML = h;
    show('lobby');
  }

  function connect() {
    if (es) es.close();
    es = new EventSource('/api/events?code=' + online.code + '&token=' + online.token);
    es.onmessage = function (m) {
      var d = JSON.parse(m.data);
      lobby = d.lobby; mode = 'online';
      if (d.view) { view = d.view; show('game'); render(); }
      else { view = null; renderLobby(); }
    };
    es.onerror = function () {
      if (es.readyState === 2) { localStorage.removeItem('karakum_online'); online = null; toast('Odayla bağlantı kesildi.'); goMenu(); }
    };
  }
  function enterRoom(d) {
    online = { code: d.code, token: d.token };
    localStorage.setItem('karakum_online', JSON.stringify(online));
    connect();
  }

  function goMenu() {
    clearTimeout(nudgeT); wasMine = false; document.title = 'Karakum';
    prevRev = null; prevHandIds = null; prevScores = null; lastFs = 0; $('#game').innerHTML = '';
    clearTimeout(aiT);
    if (es) { es.close(); es = null; }
    mode = null; view = null;
    $('#resumeBtn').style.display = localStorage.getItem('karakum_solo') ? '' : 'none';
    show('menu');
    placeLead();
  }

  /* ---------- kurallar ---------- */
  function rulesHtml() {
    return '<div class="mcard"><h2>Nasıl Oynanır?</h2>' +
      '<p><b>Amaç:</b> Ürün kartlarıyla deve satın alıp en değerli kervanı kurmak. Pazar yeni bir deve ile doldurulamadığında oyun biter; en çok puanı olan kazanır.</p>' +
      '<p><b>Sıranda iki seçeneğin var:</b></p><ul>' +
      '<li><b>Ürün topla:</b> 2 kart al (desteden ya da açık kartlardan). Açık bir <b>altın</b> alırsan yalnızca 1 kart alırsın (tüm aksiyon budur). Desteden altın çekersen ikinci kartı yine alırsın ama ikincisi açık altın olamaz.</li>' +
      '<li><b>Deve satın al:</b> Pazardaki bir deveyi, devenin <b>rengindeki</b> ürün kartlarıyla öde. Maliyet = üzerindeki sayı. Altın joker, <b>aynı türden 2 kart</b> herhangi 1 ürün yerine geçer.</li></ul>' +
      '<p><b>+1 fiyat:</b> Deve destesine en yakın pazar kartının rengindeki tüm develer +1 ürün fazla tutar. Her satın almadan sonra kartlar kayar, bu renk değişir.</p>' +
      '<p><b>Kervan:</b> İlk deve kervanbaşının sağına gelir. Sonraki her deve, bir öncekiyle <b>aynı renk ya da aynı sayıda</b> olmalıdır. Uymuyorsa kervanbaşının soluna konur (oyun sonunda puanının yarısını — aşağı yuvarlanır — getirir). Soldaki deve kervana uyar hale gelince hemen kervana eklenir.</p>' +
      '<p><b>"1" değerli deve:</b> Satın alınca bedava 1 ürün kartı alırsın (desteden ya da açık kartlardan, altın dahil).</p>' +
      '<p><b>Puan:</b> Kervandaki develerin sayıları toplamı + soldaki develerin toplamının yarısı. Beraberlikte en uzun kervan, yine eşitse galibiyet paylaşılır.</p>' +
      '<div class="row"><button class="btn" data-act="close-modal">Kapat</button></div></div>';
  }

  /* ---------- tıklamalar ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act'), i = parseInt(el.getAttribute('data-i'), 10), t, camel;
    switch (act) {
      case 'solo-start': localStorage.setItem('karakum_name', myName()); startSolo(false); break;
      case 'solo-again': startSolo(false); break;
      case 'resume': startSolo(true); break;
      case 'online-open':
        if (!onlineAvailable()) { toast('Çevrimiçi mod için Baslat.bat ile sunucuyu açıp http://localhost:3000 adresini kullan.', true); break; }
        localStorage.setItem('karakum_name', myName()); renderOnlineEntry(); break;
      case 'create':
        $('#pname').value = $('#oname').value;
        post('/api/create', { name: $('#oname').value, avatar: myAv }).then(function (d) { if (d.error) toast(d.error); else enterRoom(d); }); break;
      case 'join':
        $('#pname').value = $('#oname').value;
        post('/api/join', { code: $('#ocode').value.trim(), name: $('#oname').value, avatar: myAv }).then(function (d) { if (d.error) toast(d.error); else enterRoom(d); }); break;
      case 'avpick':
        var an = parseInt(el.getAttribute('data-n'), 10);
        if (online && lobby && !view) post('/api/avatar', { avatar: an }).then(function (d) { if (d && d.error) toast(d.error); else setMyAv(an); });
        else setMyAv(an);
        break;
      case 'addbot': post('/api/addbot').then(function (d) { if (d.error) toast(d.error); }); break;
      case 'removebot': post('/api/removebot'); break;
      case 'start': post('/api/start').then(function (d) { if (d.error) toast(d.error); }); break;
      case 'leave':
        if (mode === 'online') { localStorage.removeItem('karakum_online'); online = null; }
        goMenu(); break;
      case 'bots': $('#botcount').value = el.getAttribute('data-n'); localStorage.setItem('karakum_bots', el.getAttribute('data-n')); markBots(); break;
      case 'mute': openVolume(); break;
      case 'vmute':
        muted = !muted; localStorage.setItem('karakum_muted', muted ? '1' : '0'); if (!muted) sfx('card'); musicSync(); syncMuteLabels();
        if (view) render();
        if (!$('#modal').classList.contains('hidden') && $('#modal .vctl')) openSettings();
        break;
      case 'peek': peek = true; render(); break;
      case 'unpeek': peek = false; render(); break;
      case 'settings': openSettings(); break;
      case 'cfg':
        var ck = el.getAttribute('data-k'), cv = el.getAttribute('data-v');
        if (ck === 'sound') { muted = cv === '0'; localStorage.setItem('karakum_muted', muted ? '1' : '0'); if (!muted) sfx('card'); musicSync(); }
        else { cfg[ck] = ck === 'zoom' ? cv === '1' : +cv; if (ck === 'anim') GHOSTMS = cfg.anim; localStorage.setItem('karakum_cfg', JSON.stringify(cfg)); }
        openSettings(); if (view) render(); break;
      case 'rules': openGuide(0); break;
      case 'guide': openGuide(+el.getAttribute('data-n')); break;
      case 'level': levelVal = el.getAttribute('data-n'); localStorage.setItem('karakum_level', levelVal); markLevel(); break;
      case 'close-modal': $('#modal').classList.add('hidden'); break;
      case 'fs':
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        break;
      case 'camel':
        if (!canBuyPhase()) { if (canAct()) toast('Bu turda zaten ürün aldın.', true); break; }
        sel.camel = sel.camel === i ? null : i; sel.cards = []; render(); break;
      case 'hand':
        if (sel.camel === null) break;
        var id = el.getAttribute('data-id'), k = sel.cards.indexOf(id);
        if (k >= 0) sel.cards.splice(k, 1); else sel.cards.push(id);
        render(); break;
      case 'auto':
        camel = selCamel(); if (!camel) break;
        var ids = E.autoPay(myHand(), camel.color, needFor(camel));
        if (ids) { sel.cards = ids; render(); } else toast('Bu deve için yeterli kartın yok.'); break;
      case 'buy': dispatch({ type: 'buy', index: sel.camel, cards: sel.cards.slice() }); break;
      case 'cancel': sel = { camel: null, cards: [] }; render(); break;
      case 'pass': dispatch({ type: 'pass' }); break;
      case 'left': if (canAct() && view.turn.left) dispatch({ type: 'chooseLeft', index: i }); break;
      case 'take-deck':
        if (!canAct()) break;
        t = view.turn;
        if (t.free) dispatch({ type: 'takeFree', from: 'deck' });
        else if (canTakePhase()) dispatch({ type: 'take', from: 'deck' });
        break;
      case 'take-market':
        if (!canAct()) break;
        t = view.turn;
        if (t.free) dispatch({ type: 'takeFree', from: 'market', index: i });
        else if (canTakePhase()) dispatch({ type: 'take', from: 'market', index: i });
        else if (t.left) toast('Önce kervanına eklenecek deveyi seç.');
        break;
    }
  });
  $('#modal').addEventListener('click', function (e) { if (e.target === this) this.classList.add('hidden'); });

  /* ---------- müzik: audio/muzik1.mp3, muzik2.mp3 ... (olmayan dosyalar sessizce atlanır, en fazla 5) ---------- */
  var tracks = [], trackI = 0, curAudio = null, musicOn = false;
  function musicVol() { return cfg.mvol / 100 * 0.5; }   // kaydırıcı 0-100 → gercek ses 0-0.5 (telefon seslerini bastırmasın)
  function applyMusicVol() { tracks.forEach(function (a) { if (a) a.volume = musicVol(); }); }
  function volumeControls() {   // ses açma/kapama + müzik ve efekt kaydırıcıları (üst çubuk ses düğmesi ve ayarlar paneli kullanır)
    return '<div class="vctl"><div class="vrow"><button class="btn small vmute" data-act="vmute">' + (muted ? '🔇 Sessiz — aç' : '🔊 Ses açık — kapat') + '</button></div>' +
      '<label class="vrow"><span>🎵 Müzik</span><input type="range" id="volMusic" min="0" max="100" value="' + cfg.mvol + '"></label>' +
      '<label class="vrow"><span>🔔 Efekt</span><input type="range" id="volSfx" min="0" max="100" value="' + cfg.svol + '"></label></div>';
  }
  function openVolume() {   // üst çubuktaki ses düğmesi: küçük ses paneli açar/kapatır (tam ekranda da çalışır)
    var p = $('#volpop');
    if (p) { p.remove(); return; }
    p = document.createElement('div'); p.id = 'volpop'; p.className = 'volpop'; p.innerHTML = volumeControls();
    document.body.appendChild(p);
  }
  function syncMuteLabels() {
    document.querySelectorAll('.vmute').forEach(function (b) { b.textContent = muted ? '🔇 Sessiz — aç' : '🔊 Ses açık — kapat'; });
  }
  function liveTracks() { return tracks.filter(Boolean); }
  function loadTracks() {
    for (var n = 1; n <= 5; n++) (function (n) {
      var a = new Audio();
      a.preload = 'metadata'; a.volume = musicVol();
      a.addEventListener('loadedmetadata', function () { tracks[n - 1] = a; if (musicOn) musicSync(); });
      a.addEventListener('ended', nextTrack);
      a.src = 'audio/muzik' + n + '.mp3';
    })(n);
  }
  function nextTrack() {
    var L = liveTracks();
    if (!L.length) return;
    if (curAudio) curAudio.pause();
    trackI = (trackI + 1) % L.length;
    curAudio = L[trackI]; curAudio.currentTime = 0;
    musicSync();
  }
  function musicSync() {   // sessiz/sekme gizliyse durdurur, değilse çalar
    var L = liveTracks();
    if (!musicOn || !L.length) return;
    if (!curAudio) curAudio = L[trackI % L.length];
    if (muted || document.hidden) { curAudio.pause(); return; }
    var p = curAudio.play();
    if (p && p.catch) p.catch(function () { /* tarayıcı izin vermedi, bir sonraki tıklamada yeniden denenir */ });
  }
  document.addEventListener('click', function () { musicOn = true; musicSync(); }, true);   // tarayıcılar ilk tıklamadan önce ses çalmaya izin vermez
  document.addEventListener('visibilitychange', musicSync);
  document.addEventListener('input', function (e) {   // ses kaydırıcıları
    var id = e.target.id;
    if (id !== 'volMusic' && id !== 'volSfx') return;
    var v = +e.target.value;
    if (id === 'volMusic') {
      cfg.mvol = v; applyMusicVol();
      if (muted && v > 0) { muted = false; localStorage.setItem('karakum_muted', '0'); musicSync(); syncMuteLabels(); if (view) render(); }   // sesi yükseltince sessiz kalkar
    } else cfg.svol = v;
    localStorage.setItem('karakum_cfg', JSON.stringify(cfg));
    document.querySelectorAll('#' + id).forEach(function (x) { x.value = v; });
  });
  document.addEventListener('change', function (e) { if (e.target.id === 'volSfx') sfx('card'); });   // efekt sesini bıraktığında örnek çalınır
  document.addEventListener('click', function (e) {   // panelin dışına tıklayınca ses paneli kapanır
    var p = $('#volpop');
    if (p && !p.contains(e.target) && !e.target.closest('[data-act="mute"]')) p.remove();
  }, true);

  /* ---------- başlangıç ---------- */
  window.addEventListener('resize', fitToScreen);
  document.addEventListener('mouseover', function (e) {   // kart üzerinde bekleyince büyük önizleme
    var c = e.target.closest && e.target.closest('#game .card');
    if (!cfg.zoom || !c || c.classList.contains('back-res') || c.classList.contains('back-camel')) return;
    hideZoom();
    zoomT = setTimeout(function () {
      if (!document.body.contains(c)) return;
      var r = c.getBoundingClientRect(), W = 230, H = W * 8 / 5.6, d = document.createElement('div');
      d.className = 'zoomcard';
      d.innerHTML = c.outerHTML.replace(/data-cid="[^"]*"/, '');
      var x = Math.max(8, Math.min(innerWidth - W - 8, r.left + r.width / 2 - W / 2)), y = r.top - H - 10;
      if (y < 8) y = r.bottom + 10;
      if (y + H > innerHeight - 8) y = Math.max(8, innerHeight - H - 8);
      d.style.cssText = 'width:' + W + 'px;height:' + H + 'px;font-size:' + (W / 5.6) + 'px;left:' + x + 'px;top:' + y + 'px';
      document.body.appendChild(d); zoomEl = d;
    }, 450);
  });
  document.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest('#game .card')) hideZoom(); });
  document.addEventListener('click', hideZoom, true);
  (function () {   // img klasörü varsa gerçek kart görsellerini kullan
    var probe = new Image();
    probe.onload = function () { document.body.classList.add('imgs'); };
    probe.src = 'img/res_gold.webp';
  })();
  $('#pname').value = localStorage.getItem('karakum_name') || '';
  if (localStorage.getItem('karakum_bots')) $('#botcount').value = localStorage.getItem('karakum_bots');
  markBots();
  markLevel();
  refreshPickers();
  loadTracks();
  (function () {   // menü arkasında yürüyen kervanlar: bacaklar, gövde ve kuyruk ayrı ayrı hareket eder
    var w = document.querySelector('#menu .walker');
    if (!w) return;
    var legs = [31, 41, 68, 78].map(function (x, k) { return '<rect class="leg g' + k + '" x="' + x + '" y="56" width="6" height="28" rx="2"/>'; }).join('');
    var body = '<g class="cbob"><ellipse cx="55" cy="50" rx="30" ry="14"/><ellipse cx="52" cy="33" rx="13" ry="10"/>' +
      '<path d="M78 46C90 40 88 26 90 16L100 12C106 11 110 14 108 18L99 21C98 32 100 44 88 56Z"/>' +
      '<path class="tail" d="M26 46Q16 52 20 66L23 66Q21 54 28 50Z"/></g>';
    function camelAt(x, n) { return '<g class="cam c' + n + '" transform="translate(' + x + ' 0)">' + legs + body + '</g>'; }
    var h = '<svg viewBox="0 0 460 90" aria-hidden="true"><g fill="currentColor">';
    [0, 170, 340].forEach(function (x, n) { h += camelAt(x, n); });
    w.innerHTML = h + '</g></svg>';

    // öndeki grup: 2 deve + kervanbaşı gölgesi (deveyi ipinden çekiyor), menü kartının hemen sağından başlar
    var man = '<g class="man" transform="translate(308 15) scale(.78)">' +
      '<rect class="mleg ml0" x="13" y="60" width="6" height="28" rx="2.5"/><rect class="mleg ml1" x="23" y="60" width="6" height="28" rx="2.5"/>' +
      '<g class="mbob"><path d="M9 27Q21 19 33 27L37 76Q21 81 5 76Z"/><circle cx="21" cy="14" r="6.6"/><circle cx="27.6" cy="15" r="1.7"/>' +
      '<ellipse cx="21" cy="8" rx="9.5" ry="6.5"/><circle cx="21" cy="2.2" r="1.8"/>' +
      '<g class="staff"><path d="M34 24L37 88" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="33.6" cy="22" r="2.6"/></g></g></g>';
    var rope = '<path d="M259 20Q300 56 333 36" stroke="currentColor" stroke-width="1.1" fill="none"/><path d="M108 19Q135 56 172 56" stroke="currentColor" stroke-width="1.1" fill="none"/>';
    var lead = document.createElement('div');
    lead.className = 'walker lead';
    lead.innerHTML = '<svg viewBox="0 0 400 90" aria-hidden="true"><g fill="currentColor">' + rope + camelAt(0, 1) + camelAt(150, 2) + man + '</g></svg>';
    w.parentNode.insertBefore(lead, w.nextSibling);
    placeLead();
  })();
  function placeLead() {   // iki grubun başlangıç yeri: kervanbaşılı grup solda (%7), üçlü deve grubu menü kartının hemen sağında
    var lead = document.querySelector('#menu .walker.lead'), trio = document.querySelector('#menu .walker:not(.lead)'), card = document.querySelector('#menu .menu-card');
    if (!lead || !trio || !card) return;
    var r = card.getBoundingClientRect(), W = window.innerWidth;
    if (!r.width) return;   // menü gizliyken ölçülemez
    lead.style.animationDelay = (-((0.07 * W + 200) / (W + 220) * 130)).toFixed(1) + 's';        // walklead: -200px'ten (100vw+20px)'e 130 sn
    trio.style.animationDelay = (-((r.right + 24 + 0.2 * W) / (1.3 * W) * 150)).toFixed(1) + 's';   // walk: -20vw'den 110vw'ye 150 sn
  }
  window.addEventListener('resize', function () { if (!$('#menu').classList.contains('hidden')) placeLead(); });
  (function () {   // img/masa.webp varsa masa zemini olarak kullan
    var im = new Image();
    im.onload = function () { document.body.classList.add('masa'); };
    im.src = 'img/masa.webp';
  })();
  AV.onReady = function () {   // img/av/ klasörüne kendi görsellerin konduysa yüklenince ekranı yenile
    refreshPickers();
    if (view) render(); else if (lobby && mode === 'online') renderLobby();
  };
  $('#onlineHint').textContent = onlineAvailable() ? '' : 'Bu mod için Baslat.bat ile sunucuyu başlatıp tarayıcıdan http://localhost:3000 adresini aç.';
  $('#resumeBtn').style.display = localStorage.getItem('karakum_solo') ? '' : 'none';
  try {
    var saved = JSON.parse(localStorage.getItem('karakum_online') || 'null');
    if (saved && onlineAvailable()) { online = saved; connect(); }
  } catch (e) { /* yok say */ }
})();
