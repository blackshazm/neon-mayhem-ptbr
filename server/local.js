// Servidor de sala LOCAL do multiplayer (dev/LAN) — relay WebSocket em Node puro,
// sem dependências. Espelha o protocolo do Worker Cloudflare (server/worker.js):
//
//   URL: ws://<host>:8787/room/<CODIGO>?name=<nome>
//   servidor -> cliente: {t:'welcome',id,slot,seed,code,peers:[{id,name,slot}]}
//                        {t:'peer',peer:{id,name,slot}} | {t:'leave',id}
//                        {t:'full'} (sala cheia: máx. 4)
//                        {t:'s',id,x,y,z,h,sp,car,ct,cc} (estado repassado de outro cliente)
//   cliente -> servidor: {t:'s',x,y,z,h,sp,car,ct,cc} a 10 Hz
//
// Uso: node server/local.js [porta]   (padrão 8787; porta 0 = efêmera, imprime a real)
import http from 'node:http';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

var GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
var MAX_PEERS = 4;

function seedOf(code) {
  var h = 2166136261;
  for (var i = 0; i < code.length; i++) { h ^= code.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function acceptKey(key) {
  return crypto.createHash('sha1').update(key + GUID).digest('base64');
}

function encodeFrame(fin, opcode, payload) {
  var len = payload.length;
  var header;
  if (len < 126) { header = Buffer.alloc(2); header[1] = len; }
  else if (len < 65536) { header = Buffer.alloc(4); header[1] = 126; header.writeUInt16BE(len, 2); }
  else { header = Buffer.alloc(10); header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2); }
  header[0] = (fin ? 0x80 : 0) | opcode;
  return Buffer.concat([header, payload]);
}

// Minimal RFC 6455 connection: masked client frames, unfragmented or continued
// text, ping->pong, close handshake. Built for small JSON messages only.
function attachSocket(sock, onText, onClose) {
  var buf = Buffer.alloc(0), fragments = [], closeSent = false, notified = false;
  function notify() { if (!notified) { notified = true; onClose(); } }
  function sendText(str) {
    if (closeSent || sock.destroyed) return;
    try { sock.write(encodeFrame(true, 1, Buffer.from(str, 'utf8'))); } catch (e) { }
  }
  function sendClose() {
    if (!closeSent) {
      closeSent = true;
      try { sock.write(encodeFrame(true, 8, Buffer.alloc(0))); } catch (e) { }
    }
    try { sock.end(); } catch (e) { }
    notify();
  }
  sock.on('data', function (chunk) {
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      if (buf.length < 2) return;
      var fin = (buf[0] & 0x80) !== 0, opcode = buf[0] & 0x0f;
      var masked = (buf[1] & 0x80) !== 0, len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) {
        if (buf.length < 10) return;
        var big = buf.readBigUInt64BE(2);
        if (big > 1048576n) { sendClose(); return; }
        len = Number(big); off = 10;
      }
      var maskOff = off;
      if (masked) { if (buf.length < off + 4) return; off += 4; }
      if (buf.length < off + len) return;
      var payload = Buffer.from(buf.slice(off, off + len));
      if (masked) {
        var mask = buf.slice(maskOff, maskOff + 4);
        for (var i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      }
      buf = buf.slice(off + len);
      if (opcode === 9) { try { sock.write(encodeFrame(true, 10, payload)); } catch (e) { } continue; }
      if (opcode === 8) { sendClose(); return; }
      if (opcode === 0 || opcode === 1 || opcode === 2) {
        if (opcode !== 0) fragments = [payload]; else fragments.push(payload);
        if (fin) {
          var text = Buffer.concat(fragments).toString('utf8');
          fragments = [];
          try { onText(text); } catch (e) { }
        }
        continue;
      }
      // pong e opcodes desconhecidos: ignora.
    }
  });
  sock.on('close', notify);
  sock.on('error', notify);
  return { sendText: sendText, close: sendClose };
}

function createRelay() {
  var rooms = new Map(); // code -> Map(id -> conn)
  var counter = 0;

  function peerList(room, exceptId) {
    var out = [];
    room.forEach(function (c, id) { if (id !== exceptId) out.push({ id: id, name: c.name, slot: c.slot }); });
    return out;
  }
  function broadcast(room, fromId, obj) {
    var str = JSON.stringify(obj);
    room.forEach(function (c, id) { if (id !== fromId) c.send(str); });
  }
  function relayEvent(id, room, msg) {
    // eventos esparsos do M1 (tiro/punch/chat): campos validados, resto cai fora
    function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
    if (msg.k === 'shot') {
      broadcast(room, id, {
        t: 'ev', id: id, k: 'shot',
        x: num(msg.x, 0), y: num(msg.y, 0), z: num(msg.z, 0),
        dx: num(msg.dx, 0), dz: num(msg.dz, 0),
        amt: U_clamp(num(msg.amt, 0), 0, 250), range: U_clamp(num(msg.range, 60), 1, 300),
        blk: U_clamp(num(msg.blk, 0), 0, 300),
        wpn: typeof msg.wpn === 'string' ? msg.wpn.slice(0, 16) : ''
      });
    } else if (msg.k === 'punch') {
      broadcast(room, id, {
        t: 'ev', id: id, k: 'punch', x: num(msg.x, 0), z: num(msg.z, 0),
        amt: U_clamp(num(msg.amt, 0), 0, 250),
        wpn: typeof msg.wpn === 'string' ? msg.wpn.slice(0, 16) : ''
      });
    } else if (msg.k === 'mission') {
      var mid = typeof msg.id === 'string' ? msg.id.slice(0, 32) : '';
      if (!mid || (msg.phase !== 'start' && msg.phase !== 'end')) return;
      broadcast(room, id, { t: 'ev', id: id, k: 'mission', phase: msg.phase, mid: mid, win: msg.win === true });
    } else if (msg.k === 'chat') {
      var text = String(msg.text || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 60);
      if (text) broadcast(room, id, { t: 'ev', id: id, k: 'chat', text: text });
    }
  }
  function U_clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function relayState(id, room, msg) {
    function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
    broadcast(room, id, {
      t: 's', id: id,
      x: num(msg.x, 0), y: num(msg.y, 0), z: num(msg.z, 0), h: num(msg.h, 0),
      sp: num(msg.sp, 0), car: msg.car === true,
      ct: typeof msg.ct === 'string' ? msg.ct.slice(0, 24) : null,
      cc: num(msg.cc, 0),
      wn: U_clamp(Math.round(num(msg.wn, 0)), 0, 6),
      st: (msg.st === 'wasted' || msg.st === 'busted') ? msg.st : 'alive'
    });
  }

  var server = http.createServer(function (req, res) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Neon Mayhem — servidor de sala multiplayer (dev local). Conecte via ws://<host>/room/<CODIGO>?name=<nome>\n');
  });

  server.on('upgrade', function (req, sock, head) {
    var url;
    try { url = new URL(req.url, 'http://localhost'); } catch (e) { sock.destroy(); return; }
    var m = /^\/room\/([A-Z0-9]{4,8})$/.exec(url.pathname);
    var key = req.headers['sec-websocket-key'];
    if (!m || !key || String(req.headers.upgrade || '').toLowerCase() !== 'websocket') { sock.destroy(); return; }
    var code = m[1];
    var name = String(url.searchParams.get('name') || 'Jogador').replace(/[^\u0020-\u007E\u00A0-\u00FF]/g, ' ').trim().slice(0, 20) || 'Jogador';

    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acceptKey(key) + '\r\n\r\n');
    if (head && head.length) sock.unshift(head);

    var room = rooms.get(code);
    if (!room) { room = new Map(); rooms.set(code, room); }
    var id = 'p' + (++counter) + '-' + crypto.randomBytes(4).toString('hex');
    var conn = { name: name, slot: 0, send: function () { } };
    var api = attachSocket(sock, function (text) {
      var msg;
      try { msg = JSON.parse(text); } catch (e) { return; }
      if (msg && msg.t === 's') relayState(id, room, msg);
      else if (msg && msg.t === 'ev') relayEvent(id, room, msg);
    }, function () {
      if (room.get(id) === conn) room.delete(id);
      broadcast(room, id, { t: 'leave', id: id });
      if (!room.size) rooms.delete(code);
    });

    if (room.size >= MAX_PEERS) {
      api.sendText(JSON.stringify({ t: 'full' }));
      api.close();
      return;
    }
    var used = {};
    room.forEach(function (c) { used[c.slot] = true; });
    var slot = 0;
    while (used[slot]) slot++;
    conn.slot = slot;
    conn.send = api.sendText;
    room.set(id, conn);
    conn.send(JSON.stringify({ t: 'welcome', id: id, slot: slot, seed: seedOf(code), code: code, peers: peerList(room, id) }));
    broadcast(room, id, { t: 'peer', peer: { id: id, name: name, slot: slot } });
  });

  return server;
}

export { createRelay, seedOf, MAX_PEERS };

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  var port = Number(process.argv[2] || process.env.PORT || 8787);
  var srv = createRelay();
  srv.listen(port, '0.0.0.0', function () {
    console.log('MP-RELAY listening on ' + srv.address().port);
  });
}
