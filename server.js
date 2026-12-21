/* KARAKUM - çevrimiçi mod sunucusu (bağımlılık yok, sadece Node.js gerekir)
 * Başlatmak için: Baslat.bat  (veya: node server.js) */
'use strict';
var http = require('http');
var fs = require('fs');
var path = require('path');
var os = require('os');
var E = require('./engine.js');

var PORT = process.env.PORT || 3000;
var FILES = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css', '/app.js': 'app.js', '/engine.js': 'engine.js', '/avatars.js': 'avatars.js', '/favicon.svg': 'favicon.svg' };
var MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
var rooms = {};

function rid(n) {
  var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  for (var i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)];
  return s;
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function body(req, cb) {
  var d = '';
  req.on('data', function (c) { d += c; if (d.length > 1e5) req.destroy(); });
  req.on('end', function () { try { cb(JSON.parse(d || '{}')); } catch (e) { cb({}); } });
}
function findMember(room, token) {
  for (var i = 0; i < room.members.length; i++) if (room.members[i].token === token) return i;
  return -1;
}
function cleanName(n, fb) { n = String(n || '').trim().slice(0, 16); return n || fb; }
function freeAvatar(room, want) {   // istenen karakter boşsa onu, değilse rastgele boş birini verir
  var used = room.members.map(function (m) { return m.avatar; }), w = parseInt(want, 10), free = [], i;
  if (w >= 0 && w < E.AVATARS.length && used.indexOf(w) < 0) return w;
  for (i = 0; i < E.AVATARS.length; i++) if (used.indexOf(i) < 0) free.push(i);
  return free.length ? free[Math.floor(Math.random() * free.length)] : 0;
}

function payloadFor(room, i) {
  return {
    lobby: {
      code: room.code, you: i, host: 0, started: !!room.game,
      members: room.members.map(function (m) { return { name: m.name, ai: m.ai, avatar: m.avatar, connected: m.ai || !!m.res }; })
    },
    view: room.game ? E.viewFor(room.game, i) : null
  };
}
function broadcast(room) {
  room.members.forEach(function (m, i) {
    if (m.res) m.res.write('data: ' + JSON.stringify(payloadFor(room, i)) + '\n\n');
  });
  room.touched = Date.now();
  scheduleAI(room);
}
function scheduleAI(room) {
  clearTimeout(room.aiTimer);
  var g = room.game;
  if (!g || g.over || !g.players[g.current].ai) return;
  room.aiTimer = setTimeout(function () {
    if (room.game !== g || g.over || !g.players[g.current].ai) return;
    E.aiStep(g);
    broadcast(room);
  }, 1400);
}

var server = http.createServer(function (req, res) {
  var url = new URL(req.url, 'http://x');
  var p = url.pathname;

  if (req.method === 'GET' && /^\/img\/(av\/)?[a-z0-9_]+\.webp$/.test(p)) {
    fs.readFile(path.join(__dirname, p), function (e, data) {
      if (e) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'max-age=3600' });
      res.end(data);
    });
    return;
  }

  if (req.method === 'GET' && /^\/audio\/[a-z0-9_]+\.mp3$/.test(p)) {   // müzik (iOS/Safari için Range desteği gerekli)
    var af = path.join(__dirname, p);
    fs.stat(af, function (e, st) {
      if (e || !st.isFile()) { res.writeHead(404); return res.end(); }
      var h = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'max-age=86400' };
      var rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (rg && (rg[1] || rg[2])) {
        var s = rg[1] ? parseInt(rg[1], 10) : st.size - parseInt(rg[2], 10);
        var en = rg[1] && rg[2] ? parseInt(rg[2], 10) : st.size - 1;
        if (s < 0) s = 0;
        if (en >= st.size) en = st.size - 1;
        if (s > en) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
        h['Content-Range'] = 'bytes ' + s + '-' + en + '/' + st.size; h['Content-Length'] = en - s + 1;
        res.writeHead(206, h);
        return fs.createReadStream(af, { start: s, end: en }).pipe(res);
      }
      h['Content-Length'] = st.size;
      res.writeHead(200, h);
      fs.createReadStream(af).pipe(res);
    });
    return;
  }

  if (req.method === 'GET' && FILES[p]) {
    var f = path.join(__dirname, FILES[p]);
    fs.readFile(f, function (e, data) {
      if (e) { res.writeHead(404); return res.end('Bulunamadi'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
    return;
  }

  if (req.method === 'GET' && p === '/api/events') {
    var room = rooms[(url.searchParams.get('code') || '').toUpperCase()];
    var idx = room ? findMember(room, url.searchParams.get('token')) : -1;
    if (idx < 0) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    var m = room.members[idx];
    if (m.res) { try { m.res.end(); } catch (e) {} }
    m.res = res;
    var ka = setInterval(function () { res.write(': ping\n\n'); }, 20000);
    req.on('close', function () {
      clearInterval(ka);
      if (m.res === res) { m.res = null; broadcast(room); }
    });
    broadcast(room);
    return;
  }

  if (req.method !== 'POST') { res.writeHead(404); return res.end(); }

  body(req, function (b) {
    if (p === '/api/create') {
      var code; do { code = rid(4); } while (rooms[code]);
      var token = rid(16);
      rooms[code] = { code: code, members: [{ name: cleanName(b.name, 'Oyuncu 1'), avatar: freeAvatar({ members: [] }, b.avatar), token: token, ai: false, res: null }], game: null, touched: Date.now() };
      return json(res, 200, { code: code, token: token });
    }
    var room = rooms[String(b.code || '').toUpperCase()];
    if (!room) return json(res, 404, { error: 'Oda bulunamadı.' });

    if (p === '/api/join') {
      if (room.game) return json(res, 400, { error: 'Bu odada oyun başlamış.' });
      if (room.members.length >= 4) return json(res, 400, { error: 'Oda dolu (en fazla 4 oyuncu).' });
      var tk = rid(16);
      room.members.push({ name: cleanName(b.name, 'Oyuncu ' + (room.members.length + 1)), avatar: freeAvatar(room, b.avatar), token: tk, ai: false, res: null });
      return json(res, 200, { code: room.code, token: tk });
    }

    var me = findMember(room, b.token);
    if (me < 0) return json(res, 403, { error: 'Yetkisiz.' });

    if (p === '/api/addbot') {
      if (me !== 0 || room.game) return json(res, 400, { error: 'Şu an bot eklenemez.' });
      if (room.members.length >= 4) return json(res, 400, { error: 'Oda dolu.' });
      var ba = freeAvatar(room, -1);
      room.members.push({ name: E.AVATARS[ba].name, avatar: ba, token: rid(16), ai: true, res: null });
      broadcast(room); return json(res, 200, { ok: true });
    }
    if (p === '/api/avatar') {
      if (room.game) return json(res, 400, { error: 'Oyun başladı, karakter değiştirilemez.' });
      var want = parseInt(b.avatar, 10);
      if (!(want >= 0 && want < E.AVATARS.length)) return json(res, 400, { error: 'Geçersiz karakter.' });
      for (var q = 0; q < room.members.length; q++) if (q !== me && room.members[q].avatar === want) return json(res, 400, { error: 'Bu karakteri başkası seçti.' });
      room.members[me].avatar = want;
      broadcast(room); return json(res, 200, { ok: true });
    }
    if (p === '/api/removebot') {
      if (me !== 0 || room.game) return json(res, 400, { error: 'Şu an çıkarılamaz.' });
      for (var k = room.members.length - 1; k > 0; k--) if (room.members[k].ai) { room.members.splice(k, 1); break; }
      broadcast(room); return json(res, 200, { ok: true });
    }
    if (p === '/api/start') {
      if (me !== 0) return json(res, 400, { error: 'Oyunu sadece oda sahibi başlatabilir.' });
      if (room.game && !room.game.over) return json(res, 400, { error: 'Oyun zaten sürüyor.' });
      if (room.members.length < 2) return json(res, 400, { error: 'En az 2 oyuncu gerekli (bot ekleyebilirsiniz).' });
      room.game = E.createGame(room.members.map(function (x) { return { name: x.name, ai: x.ai, avatar: x.avatar }; }));
      broadcast(room); return json(res, 200, { ok: true });
    }
    if (p === '/api/action') {
      if (!room.game) return json(res, 400, { error: 'Oyun başlamadı.' });
      var r = E.apply(room.game, me, b.action || {});
      if (!r.ok) return json(res, 200, { error: r.error });
      broadcast(room); return json(res, 200, { ok: true });
    }
    json(res, 404, { error: 'Bilinmeyen istek.' });
  });
});

setInterval(function () {   // 6 saatten eski, bağlantısı olmayan odaları temizle
  var now = Date.now();
  Object.keys(rooms).forEach(function (c) {
    var r = rooms[c];
    if (now - r.touched > 6 * 3600e3 && !r.members.some(function (m) { return m.res; })) delete rooms[c];
  });
}, 600e3);

server.listen(PORT, function () {
  console.log('\n  KARAKUM sunucusu çalışıyor.\n');
  console.log('  Bu bilgisayarda : http://localhost:' + PORT);
  var nets = os.networkInterfaces();
  Object.keys(nets).forEach(function (n) {
    nets[n].forEach(function (a) {
      if (a.family === 'IPv4' && !a.internal) console.log('  Evdeki diğer cihazlar: http://' + a.address + ':' + PORT);
    });
  });
  console.log('\n  Kapatmak için bu pencereyi kapatın (veya Ctrl+C).\n');
});
