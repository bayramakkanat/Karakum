/* KARAKUM - oyun motoru (tarayıcıda ve Node.js'te ortak çalışır)
 * Kurallar: Brain Games Karakum Türkçe kural kitapçığına göre.
 * Deve dağılımı (renk başına 7): 1, 2 ve 3 numaralılardan ikişer, 4 numaralıdan bir adet.
 * Fiziksel destedeki dağılım farklıysa camelCosts satırını düzeltin. */
(function (root) {
  'use strict';

  var CONFIG = {
    colors: ['blue', 'purple', 'red', 'orange', 'green'],
    typeOfColor: { blue: 'jewel', purple: 'silk', red: 'spice', orange: 'honey', green: 'paper' },
    camelCosts: [1, 1, 2, 2, 3, 3, 4],   // her renkten 7 deve = toplam 35 deve
    resPerType: 13,
    goldCount: 6,
    removeCamels: { 2: 12, 3: 8, 4: 0 },
    startHand: 5,
    marketSize: 5
  };
  var TYPES = CONFIG.colors.map(function (c) { return CONFIG.typeOfColor[c]; });

  var NAMES = { jewel: 'Mücevher', silk: 'İpek', spice: 'Baharat', honey: 'Bal', paper: 'Kağıt', gold: 'Altın' };
  var COLOR_NAMES = { blue: 'Mavi', purple: 'Mor', red: 'Kırmızı', orange: 'Turuncu', green: 'Yeşil' };

  /* Oyuncu karakterleri (çizimleri avatars.js içinde, aynı sırada). Renk: oyuncunun alanını ayırt etmek için. */
  var AVATARS = [
    { id: 'hasan', name: 'Tüccar Hasan', short: 'Hasan', color: '#d1453b' },
    { id: 'kemal', name: 'Kervancı Kemal', short: 'Kemal', color: '#3d78d8' },
    { id: 'zeynep', name: 'Deveci Zeynep', short: 'Zeynep', color: '#3fae78' },
    { id: 'aylin', name: 'Gezgin Aylin', short: 'Aylin', color: '#f0a030' },
    { id: 'selim', name: 'Bilge Selim', short: 'Selim', color: '#a45fc9' },
    { id: 'leyla', name: 'Tacir Leyla', short: 'Leyla', color: '#d6559b' },
    { id: 'orhan', name: 'Kaşif Orhan', short: 'Orhan', color: '#2aa7b5' },
    { id: 'mustafa', name: 'Hancı Mustafa', short: 'Mustafa', color: '#a8672d' }
  ];
  function assignAvatars(players, rnd) {   // herkese farklı karakter: seçileni korur, boşları rastgele doldurur
    var n = AVATARS.length, used = {}, out = [], i;
    players.forEach(function (p, k) {
      var a = parseInt(p.avatar, 10);
      if (a >= 0 && a < n && !used[a]) { used[a] = 1; out[k] = a; }
    });
    players.forEach(function (p, k) {
      if (out[k] !== undefined) return;
      var free = [];
      for (i = 0; i < n; i++) if (!used[i]) free.push(i);
      var a = free[Math.floor(rnd() * free.length)];
      used[a] = 1; out[k] = a;
    });
    return out;
  }

  function shuffle(a, rnd) {
    rnd = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function newTurn() { return { taken: 0, bought: false, free: false, left: null }; }

  function createGame(players, rnd) {
    rnd = rnd || Math.random;
    var n = players.length, id = 0, i;
    var camels = [];
    CONFIG.colors.forEach(function (c) {
      CONFIG.camelCosts.forEach(function (v) { camels.push({ id: 'c' + (id++), color: c, cost: v }); });
    });
    shuffle(camels, rnd);
    camels.splice(0, CONFIG.removeCamels[n] || 0);
    var res = [];
    TYPES.forEach(function (t) {
      for (i = 0; i < CONFIG.resPerType; i++) res.push({ id: 'r' + (id++), type: t });
    });
    for (i = 0; i < CONFIG.goldCount; i++) res.push({ id: 'r' + (id++), type: 'gold' });
    shuffle(res, rnd);

    var avs = assignAvatars(players, rnd);
    var s = {
      players: players.map(function (p, k) {
        return { name: p.name || AVATARS[avs[k]].name, ai: !!p.ai, level: p.level || 'normal', hand: [], caravan: [], left: [], leader: k % 2, avatar: avs[k] };
      }),
      camelDeck: camels, camelMarket: [],
      resDeck: res, resMarket: [], discard: [],
      current: Math.floor(rnd() * n), turn: newTurn(),
      endTriggered: false, over: false, result: null, log: [], rev: 0
    };
    for (i = 0; i < CONFIG.marketSize; i++) s.camelMarket.push(s.camelDeck.pop());
    s.players.forEach(function (p) {
      for (var k = 0; k < CONFIG.startHand; k++) p.hand.push(s.resDeck.pop());
    });
    for (i = 0; i < CONFIG.marketSize; i++) s.resMarket.push(s.resDeck.pop());
    log(s, s.players[s.current].name + ' oyuna başlıyor.');
    return s;
  }

  function log(s, msg) { if (s.quiet) return; s.log.push(msg); if (s.log.length > 40) s.log.shift(); }

  function drawRes(s) {
    if (!s.resDeck.length && s.discard.length) { s.resDeck = shuffle(s.discard); s.discard = []; }
    return s.resDeck.pop() || null;
  }

  function fits(prev, camel) { return prev.color === camel.color || prev.cost === camel.cost; }
  function surcharge(s, camel) {
    var f = s.camelMarket[0];
    return f && f.color === camel.color ? 1 : 0;
  }

  /* ---- ödeme ---- */
  function paymentValue(cards, color) {
    var type = CONFIG.typeOfColor[color], m = 0, others = {}, pairs = 0, t;
    cards.forEach(function (c) {
      if (c.type === type || c.type === 'gold') m++;
      else others[c.type] = (others[c.type] || 0) + 1;
    });
    for (t in others) { if (others[t] % 2) return -1; pairs += others[t] / 2; }
    return m + pairs;
  }
  function validatePayment(cards, color, need) { return cards.length > 0 && paymentValue(cards, color) === need; }

  function autoPay(hand, color, need) {
    var type = CONFIG.typeOfColor[color], ids = [], rem = need, i;
    var matching = [], gold = [], others = {};
    hand.forEach(function (c) {
      if (c.type === type) matching.push(c);
      else if (c.type === 'gold') gold.push(c);
      else (others[c.type] = others[c.type] || []).push(c);
    });
    for (i = 0; i < matching.length && rem > 0; i++) { ids.push(matching[i].id); rem--; }
    var order = Object.keys(others).sort(function (a, b) { return others[b].length - others[a].length; });
    order.forEach(function (t) {
      var arr = others[t];
      for (var k = 0; k + 1 < arr.length && rem > 0; k += 2) { ids.push(arr[k].id, arr[k + 1].id); rem--; }
    });
    for (i = 0; i < gold.length && rem > 0; i++) { ids.push(gold[i].id); rem--; }
    return rem > 0 ? null : ids;
  }
  function potential(hand, color) {   // elde ödeyebileceği en fazla "ürün birimi"
    var type = CONFIG.typeOfColor[color], m = 0, others = {}, pairs = 0, t;
    hand.forEach(function (c) {
      if (c.type === type || c.type === 'gold') m++; else others[c.type] = (others[c.type] || 0) + 1;
    });
    for (t in others) pairs += Math.floor(others[t] / 2);
    return m + pairs;
  }

  function resAvailable(s) {
    return s.resDeck.length || s.discard.length || s.resMarket.some(function (c) { return c; });
  }

  /* ---- hamle uygulama ---- */
  function apply(s, pi, a) {
    if (s.over) return err('Oyun bitti.');
    if (pi !== s.current) return err('Sıra sizde değil.');
    var p = s.players[pi], t = s.turn, i, card;
    s.rev++;

    if (t.left) {
      if (a.type !== 'chooseLeft' || t.left.indexOf(a.index) < 0) return err('Kervana eklenecek kartı seçmelisiniz.');
      moveLeft(s, p, a.index);
      t.left = null;
      resolveLeft(s, p);
      return afterStep(s, p);
    }
    if (t.free) {
      if (a.type !== 'takeFree') return err('Bedava ürün kartınızı almalısınız.');
      card = takeFrom(s, a);
      if (card === false) return err('Geçersiz seçim.');
      if (card) { p.hand.push(card); log(s, p.name + ' bedava ürün kartı aldı' + (a.from === 'market' ? ' (' + NAMES[card.type] + ').' : '.')); }
      t.free = false;
      return afterStep(s, p);
    }
    if (a.type === 'take') {
      if (t.bought || t.taken >= 2) return err('Bu turda başka kart alamazsınız.');
      if (a.from === 'market') {
        var mc = s.resMarket[a.index];
        if (mc && mc.type === 'gold' && t.taken > 0) return err('Açıktaki altını ancak ilk seçim olarak alabilirsiniz (tek kartlık aksiyon).');
      }
      card = takeFrom(s, a);
      if (card === false) return err('Geçersiz seçim.');
      if (!card) return err('Bu kart yok.');
      p.hand.push(card);
      if (a.from === 'market') {
        log(s, p.name + ' pazardan ' + NAMES[card.type] + ' aldı.');
        t.taken += card.type === 'gold' ? 2 : 1;
      } else { log(s, p.name + ' desteden kart çekti.'); t.taken += 1; }
      if (t.taken >= 2 || !canTakeMore(s)) endTurn(s);
      return { ok: true };
    }
    if (a.type === 'pass') {
      if (t.bought || t.taken > 0 || resAvailable(s)) return err('Pas geçemezsiniz.');
      log(s, p.name + ' pas geçti.');
      endTurn(s);
      return { ok: true };
    }
    if (a.type === 'buy') {
      if (t.bought || t.taken > 0) return err('Bu turda zaten ürün topladınız.');
      var camel = s.camelMarket[a.index];
      if (!camel) return err('Geçersiz deve.');
      var need = camel.cost + surcharge(s, camel);
      var ids = a.cards || [], chosen = [];
      for (i = 0; i < ids.length; i++) {
        var hc = p.hand.filter(function (c) { return c.id === ids[i]; })[0];
        if (!hc || chosen.indexOf(hc) >= 0) return err('Geçersiz ödeme kartı.');
        chosen.push(hc);
      }
      if (!validatePayment(chosen, camel.color, need))
        return err('Ödeme tutmuyor: tam olarak ' + need + ' ürün gerekli (aynı türden 2 kart = 1 ürün, altın = joker).');
      p.hand = p.hand.filter(function (c) { return chosen.indexOf(c) < 0; });
      chosen.forEach(function (c) { s.discard.push(c); });
      for (i = a.index; i > 0; i--) s.camelMarket[i] = s.camelMarket[i - 1];
      s.camelMarket[0] = s.camelDeck.pop() || null;
      if (!s.camelMarket[0]) s.endTriggered = true;
      var last = p.caravan[p.caravan.length - 1];
      if (!last || fits(last, camel)) {
        p.caravan.push(camel);
        log(s, p.name + ' ' + COLOR_NAMES[camel.color] + ' "' + camel.cost + '" deveyi kervanına ekledi.');
      } else {
        p.left.push(camel);
        log(s, p.name + ' ' + COLOR_NAMES[camel.color] + ' "' + camel.cost + '" deveyi kervanbaşının soluna koydu.');
      }
      t.bought = true;
      t.free = camel.cost === 1;
      resolveLeft(s, p);
      return afterStep(s, p);
    }
    return err('Geçersiz hamle.');
  }

  function err(m) { return { ok: false, error: m }; }

  function takeFrom(s, a) {
    var card;
    if (a.from === 'deck') return drawRes(s) || false;
    if (a.from === 'market') {
      card = s.resMarket[a.index];
      if (!card) return false;
      s.resMarket[a.index] = drawRes(s);
      return card;
    }
    return false;
  }
  function canTakeMore(s) {
    if (s.resDeck.length || s.discard.length) return true;
    return s.resMarket.some(function (c) { return c && c.type !== 'gold'; });
  }
  function moveLeft(s, p, idx) {
    var c = p.left.splice(idx, 1)[0];
    p.caravan.push(c);
    log(s, p.name + ' kervanbaşının solundaki ' + COLOR_NAMES[c.color] + ' "' + c.cost + '" deveyi kervanına ekledi.');
  }
  function leftOptions(p) {
    var last = p.caravan[p.caravan.length - 1], o = [];
    if (!last) return o;
    p.left.forEach(function (c, i) { if (fits(last, c)) o.push(i); });
    return o;
  }
  function resolveLeft(s, p) {
    for (;;) {
      var o = leftOptions(p);
      if (!o.length) return;
      if (o.length === 1) { moveLeft(s, p, o[0]); continue; }
      s.turn.left = o; return;
    }
  }
  function afterStep(s, p) {
    var t = s.turn;
    if (t.left) return { ok: true };
    if (t.free) {
      if (resAvailable(s)) return { ok: true };
      t.free = false;
    }
    endTurn(s);
    return { ok: true };
  }

  function score(p) {
    var a = 0, b = 0;
    p.caravan.forEach(function (c) { a += c.cost; });
    p.left.forEach(function (c) { b += c.cost; });
    return { caravan: a, left: Math.floor(b / 2), total: a + Math.floor(b / 2) };
  }
  function endTurn(s) {
    if (s.endTriggered) {
      s.over = true;
      var sc = s.players.map(score), best = -1, w = [];
      sc.forEach(function (x) { if (x.total > best) best = x.total; });
      s.players.forEach(function (p, i) { if (sc[i].total === best) w.push(i); });
      if (w.length > 1) {
        var ml = -1; w.forEach(function (i) { ml = Math.max(ml, s.players[i].caravan.length); });
        w = w.filter(function (i) { return s.players[i].caravan.length === ml; });
      }
      s.result = { scores: sc, winners: w };
      log(s, 'Pazar dolduramadı: oyun bitti!');
      return;
    }
    s.current = (s.current + 1) % s.players.length;
    s.turn = newTurn();
  }

  /* ---- oyuncuya özel görünüm (rakip elleri gizli) ---- */
  function viewFor(s, pi) {
    return {
      you: pi, rev: s.rev,
      players: s.players.map(function (p, i) {
        return { name: p.name, ai: p.ai, leader: p.leader, avatar: p.avatar, handCount: p.hand.length,
                 hand: i === pi ? p.hand : null, caravan: p.caravan, left: p.left, score: score(p) };
      }),
      camelMarket: s.camelMarket, camelDeckCount: s.camelDeck.length,
      resMarket: s.resMarket, resDeckCount: s.resDeck.length + s.discard.length,
      current: s.current, turn: s.turn, endTriggered: s.endTriggered,
      over: s.over, result: s.result, log: s.log.slice(-14)
    };
  }

  /* ---- yapay zeka ---- */
  function aiAction(s, pi) {
    var p = s.players[pi], t = s.turn;
    if (t.left) {
      var bi = t.left[0];
      t.left.forEach(function (k) { if (p.left[k].cost > p.left[bi].cost) bi = k; });
      return { type: 'chooseLeft', index: bi };
    }
    if (p.level === 'hard') return mcAction(s, pi, MC_WORLDS);
    if (p.level === 'expert') return mcAction(s, pi, MC_EXPERT);
    var plan = aiPlan2(s, p, p.level || 'normal');
    if (t.free) return pickCard(s, plan, true, 0);
    if (t.taken === 0 && plan.buy) return { type: 'buy', index: plan.buy.index, cards: plan.buy.cards };
    return pickCard(s, plan, false, t.taken);
  }

  function aiStep(s) {
    var pi = s.current, a = aiAction(s, pi), r = apply(s, pi, a);
    if (!r.ok) {
      r = apply(s, pi, { type: s.turn.free ? 'takeFree' : 'take', from: 'deck' });
      if (!r.ok) apply(s, pi, { type: 'pass' });
    }
  }

  function aiPlan(s, p) {
    var last = p.caravan[p.caravan.length - 1], best = null, bestBuy = null;
    s.camelMarket.forEach(function (c, idx) {
      if (!c) return;
      var need = c.cost + surcharge(s, c);
      var ok = !last || fits(last, c);
      var compat = s.camelMarket.filter(function (o) { return o && o !== c && (o.color === c.color || o.cost === c.cost); }).length;
      var val = ok ? c.cost + 0.3 * compat : Math.floor(c.cost / 2) * 0.8;
      if (c.cost === 1) val += 1.5;
      var have = potential(p.hand, c.color);
      var sc = val - 0.35 * need;
      var cand = { index: idx, camel: c, need: need, score: sc, missing: Math.max(0, need - have) };
      var pay = autoPay(p.hand, c.color, need);
      if (pay) { cand.cards = pay; if (!bestBuy || sc > bestBuy.score) bestBuy = cand; }
      var tsc = sc - 0.9 * cand.missing;
      if (!best || tsc > best.tscore) { best = cand; best.tscore = tsc; }
    });
    var thr = !resAvailable(s) ? -Infinity : (s.camelDeck.length <= 3 ? 0 : 0.5);
    return { buy: bestBuy && bestBuy.score > thr ? bestBuy : null, target: best };
  }

  /* ---- ZOR / UZMAN SEVİYE: Monte Carlo (hamleleri sonuna kadar oynatıp dener) ---- */
  function cloneState(s) {   // kartlar hiç değişmediği için sadece dizileri kopyalamak yeterli
    return {
      players: s.players.map(function (p) {
        return { name: p.name, ai: true, level: 'normal', hand: p.hand.slice(), caravan: p.caravan.slice(), left: p.left.slice(), leader: p.leader };
      }),
      camelDeck: s.camelDeck.slice(), camelMarket: s.camelMarket.slice(),
      resDeck: s.resDeck.slice(), resMarket: s.resMarket.slice(), discard: s.discard.slice(),
      current: s.current, turn: { taken: s.turn.taken, bought: s.turn.bought, free: s.turn.free, left: s.turn.left ? s.turn.left.slice() : null },
      endTriggered: s.endTriggered, over: s.over, result: null, log: [], rev: s.rev, quiet: true
    };
  }
  function determinize(s, pi) {   // rakiplerin elini ve deste sırasını bilmediğimiz için rastgele varsayır
    var c = cloneState(s), pool = c.resDeck.slice(), counts = [];
    c.players.forEach(function (p, i) { if (i !== pi) { counts[i] = p.hand.length; pool = pool.concat(p.hand); } });
    shuffle(pool);
    c.players.forEach(function (p, i) { if (i !== pi) p.hand = pool.splice(0, counts[i]); });
    c.resDeck = pool;
    shuffle(c.camelDeck);
    return c;
  }
  function listOptions(s, pi) {
    var t = s.turn, p = s.players[pi], opts = [], seen = {};
    var base = t.free ? 'takeFree' : 'take';
    if (!t.free && t.taken === 0) {
      s.camelMarket.forEach(function (c, idx) {
        if (!c) return;
        var pay = autoPay(p.hand, c.color, c.cost + surcharge(s, c));
        if (pay) opts.push({ type: 'buy', index: idx, cards: pay });
      });
    }
    if (s.resDeck.length || s.discard.length) opts.push({ type: base, from: 'deck' });
    s.resMarket.forEach(function (c, idx) {
      if (!c || seen[c.type]) return;
      if (!t.free && t.taken > 0 && c.type === 'gold') return;
      seen[c.type] = 1;
      opts.push({ type: base, from: 'market', index: idx });
    });
    return opts;
  }
  function mcAction(s, pi, W) {
    var opts = listOptions(s, pi);
    if (!opts.length) return { type: 'pass' };
    if (opts.length === 1) return opts[0];
    var sums = opts.map(function () { return 0; }), cnt = opts.map(function () { return 0; });
    for (var w = 0; w < W; w++) {
      var world = determinize(s, pi);
      for (var k = 0; k < opts.length; k++) {
        var c = cloneState(world);
        if (!apply(c, pi, opts[k]).ok) continue;
        var n = 0;
        while (!c.over && n < 300) { aiStep(c); n++; }
        if (!c.over) continue;
        var sc = c.result.scores.map(function (x) { return x.total; }), opp = -1;
        sc.forEach(function (v, i) { if (i !== pi && v > opp) opp = v; });
        var win = c.result.winners.indexOf(pi) >= 0 ? (c.result.winners.length > 1 ? 0.5 : 1) : 0;
        sums[k] += (sc[pi] - opp) + 6 * win; cnt[k]++;
      }
    }
    var bi = 0, bv = -Infinity;
    opts.forEach(function (o, k) { var v = cnt[k] ? sums[k] / cnt[k] : -Infinity; if (v > bv) { bv = v; bi = k; } });
    return opts[bi];
  }
  var MC_WORLDS = 16, MC_EXPERT = 64;

  function aiPlan2(s, p, lvl) {   // seviyeye göre karar: easy / normal / hard
    var last = p.caravan[p.caravan.length - 1], all = [], buys = [], hard = lvl === 'hard';
    s.camelMarket.forEach(function (c, idx) {
      if (!c) return;
      var need = c.cost + surcharge(s, c);
      var ok = !last || fits(last, c);
      var compat = s.camelMarket.filter(function (o) { return o && o !== c && (o.color === c.color || o.cost === c.cost); }).length;
      var val = ok ? c.cost + (hard ? HW.compat : 0.3) * compat : Math.floor(c.cost / 2) * (hard ? HW.left : 0.8);
      if (c.cost === 1) val += hard ? HW.free : 1.5;
      var sc = val - (hard ? HW.need : 0.35) * need;
      var cand = { index: idx, camel: c, need: need, score: sc, missing: Math.max(0, need - potential(p.hand, c.color)) };
      var pay = autoPay(p.hand, c.color, need);
      if (pay) { cand.cards = pay; buys.push(cand); }
      cand.tscore = sc - 0.9 * cand.missing;
      all.push(cand);
    });
    if (!all.length) return { buy: null, target: null };
    var avail = resAvailable(s);
    if (lvl === 'easy') {   // kolay: bazen rastgele hamle yapar, plan kurmaz
      var pick = buys.length ? buys[Math.floor(Math.random() * buys.length)] : null;
      return { buy: pick && (!avail || Math.random() < 0.5) ? pick : null, target: all[Math.floor(Math.random() * all.length)] };
    }
    var best = all[0], bestBuy = null;
    all.forEach(function (c) { if (c.tscore > best.tscore) best = c; });
    buys.forEach(function (c) { if (!bestBuy || c.score > bestBuy.score) bestBuy = c; });
    var thr = !avail ? -Infinity : (s.camelDeck.length <= 3 ? 0 : (hard ? HW.thr : 0.5));
    if (hard && avail && buys.length && s.camelDeck.length <= 1) {   // oyunu bitirecek hamlede geride kalma
      var mine = score(p).total, opp = 0;
      s.players.forEach(function (q) { if (q !== p) opp = Math.max(opp, score(q).total); });
      var gain = function (c) { return (!last || fits(last, c.camel)) ? c.camel.cost : Math.floor(c.camel.cost / 2); };
      if (s.camelDeck.length === 0) {
        var okB = buys.filter(function (c) { return mine + gain(c) > opp; });
        bestBuy = null; okB.forEach(function (c) { if (!bestBuy || gain(c) > gain(bestBuy)) bestBuy = c; });
        thr = -Infinity;
      } else if (mine >= opp) thr = -Infinity;
    }
    return { buy: bestBuy && bestBuy.score > thr ? bestBuy : null, target: best };
  }
  var HW = { compat: 0.2, left: 0.5, free: 1, need: 0.7, thr: 0.7 };   // zor seviye ağırlıkları (simülasyonla ayarlandı)

  function pickCard(s, plan, free, taken) {
    var want = plan.target ? CONFIG.typeOfColor[plan.target.camel.color] : null;
    var p = s.players[s.current], i, c;
    var deckOk = s.resDeck.length || s.discard.length;
    var typ = free ? 'takeFree' : 'take';
    for (i = 0; i < s.resMarket.length; i++) {
      c = s.resMarket[i];
      if (c && c.type === want) return { type: typ, from: 'market', index: i };
    }
    if (taken === 0 || free) {
      for (i = 0; i < s.resMarket.length; i++) {
        c = s.resMarket[i];
        if (c && c.type === 'gold' && (free || (plan.target && plan.target.missing >= 1))) return { type: typ, from: 'market', index: i };
      }
    }
    for (i = 0; i < s.resMarket.length; i++) {   // çift yapmaya yarayan kart
      c = s.resMarket[i];
      if (c && c.type !== 'gold' && p.hand.filter(function (h) { return h.type === c.type; }).length % 2 === 1)
        return { type: typ, from: 'market', index: i };
    }
    if (deckOk) return { type: typ, from: 'deck' };
    for (i = 0; i < s.resMarket.length; i++) {
      c = s.resMarket[i];
      if (c && (free || c.type !== 'gold')) return { type: typ, from: 'market', index: i };
    }
    if (taken === 0) {
      for (i = 0; i < s.resMarket.length; i++) if (s.resMarket[i]) return { type: 'take', from: 'market', index: i };
      return { type: 'pass' };
    }
    return { type: 'take', from: 'deck' };
  }

  var api = {
    CONFIG: CONFIG, TYPES: TYPES, NAMES: NAMES, COLOR_NAMES: COLOR_NAMES, AVATARS: AVATARS,
    createGame: createGame, apply: apply, viewFor: viewFor, aiAction: aiAction, aiStep: aiStep,
    surcharge: surcharge, fits: fits, autoPay: autoPay, validatePayment: validatePayment,
    paymentValue: paymentValue, score: score, shuffle: shuffle
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KarakumEngine = api;
})(typeof self !== 'undefined' ? self : this);
