// Servidor de sala do multiplayer — Cloudflare Worker + Durable Object (1 sala
// por código). Mesmo protocolo do relay local (server/local.js):
//
//   URL: wss://<worker>/room/<CODIGO>?name=<nome>
//   servidor -> cliente: welcome / peer / leave / full / s (estado repassado)
//   cliente -> servidor: {t:'s',x,y,z,h,sp,car,ct,cc} a 10 Hz
//
// Publicar exige conta Cloudflare gratuita do Weslley (decisão dele, com ele
// presente) — este arquivo fica pronto, sem deploy feito aqui. Ver server/README.md.
'use strict';

var MAX_PEERS = 4;

function seedOf(code) {
  var h = 2166136261;
  for (var i = 0; i < code.length; i++) { h ^= code.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function cleanName(v) {
  var s = String(v || 'Jogador').trim().slice(0, 20);
  return s || 'Jogador';
}

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  attached() {
    return this.state.getWebSockets().map(function (ws) {
      var a = {};
      try { a = ws.deserializeAttachment() || {}; } catch (e) { }
      return { ws: ws, id: a.id, name: a.name, slot: a.slot };
    }).filter(function (p) { return p.id; });
  }

  broadcast(exceptWs, obj) {
    var str = JSON.stringify(obj);
    this.attached().forEach(function (p) {
      if (p.ws !== exceptWs) { try { p.ws.send(str); } catch (e) { } }
    });
  }

  async fetch(request) {
    var url = new URL(request.url);
    var m = /^\/room\/([A-Z0-9]{4,8})$/.exec(url.pathname);
    if (!m) return new Response('Neon Mayhem — sala multiplayer. Conecte via /room/<CODIGO>?name=<nome>\n', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Use WebSocket em /room/<CODIGO>?name=<nome>\n', { status: 426 });
    }
    var code = m[1];
    var pair = new WebSocketPair();
    var client = pair[0], server = pair[1];
    var peers = this.attached();

    if (peers.length >= MAX_PEERS) {
      // sala cheia: avisa e fecha (4403 = sala cheia, só informativo)
      try {
        server.accept();
        server.send(JSON.stringify({ t: 'full' }));
        server.close(4403, 'sala cheia');
      } catch (e) { }
      return new Response(null, { status: 101, webSocket: client });
    }

    var used = {};
    peers.forEach(function (p) { used[p.slot] = true; });
    var slot = 0;
    while (used[slot]) slot++;
    var id = 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    var name = cleanName(url.searchParams.get('name'));

    this.state.acceptWebSocket(server);
    server.serializeAttachment({ id: id, name: name, slot: slot, code: code });
    var others = peers.map(function (p) { return { id: p.id, name: p.name, slot: p.slot }; });
    try { server.send(JSON.stringify({ t: 'welcome', id: id, slot: slot, seed: seedOf(code), code: code, peers: others })); } catch (e) { }
    this.broadcast(server, { t: 'peer', peer: { id: id, name: name, slot: slot } });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    var msg;
    try { msg = JSON.parse(typeof raw === 'string' ? raw : String(raw)); } catch (e) { return; }
    if (!msg) return;
    var a = {};
    try { a = ws.deserializeAttachment() || {}; } catch (e) { }
    if (!a.id) return;
    function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    if (msg.t === 's') {
      this.broadcast(ws, {
        t: 's', id: a.id,
        x: num(msg.x, 0), y: num(msg.y, 0), z: num(msg.z, 0), h: num(msg.h, 0),
        sp: num(msg.sp, 0), car: msg.car === true,
        ct: typeof msg.ct === 'string' ? msg.ct.slice(0, 24) : null,
        cc: num(msg.cc, 0),
        wn: clamp(Math.round(num(msg.wn, 0)), 0, 6),
        st: (msg.st === 'wasted' || msg.st === 'busted') ? msg.st : 'alive'
      });
    } else if (msg.t === 'ev' && msg.k === 'shot') {
      this.broadcast(ws, {
        t: 'ev', id: a.id, k: 'shot',
        x: num(msg.x, 0), y: num(msg.y, 0), z: num(msg.z, 0),
        dx: num(msg.dx, 0), dz: num(msg.dz, 0),
        amt: clamp(num(msg.amt, 0), 0, 250), range: clamp(num(msg.range, 60), 1, 300),
        blk: clamp(num(msg.blk, 0), 0, 300),
        wpn: typeof msg.wpn === 'string' ? msg.wpn.slice(0, 16) : ''
      });
    } else if (msg.t === 'ev' && msg.k === 'punch') {
      this.broadcast(ws, {
        t: 'ev', id: a.id, k: 'punch', x: num(msg.x, 0), z: num(msg.z, 0),
        amt: clamp(num(msg.amt, 0), 0, 250),
        wpn: typeof msg.wpn === 'string' ? msg.wpn.slice(0, 16) : ''
      });
    } else if (msg.t === 'ev' && msg.k === 'mission') {
      var mid = typeof msg.id === 'string' ? msg.id.slice(0, 32) : '';
      if (!mid || (msg.phase !== 'start' && msg.phase !== 'end')) return;
      this.broadcast(ws, { t: 'ev', id: a.id, k: 'mission', phase: msg.phase, mid: mid, win: msg.win === true });
    } else if (msg.t === 'ev' && msg.k === 'chat') {
      var text = String(msg.text || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 60);
      if (text) this.broadcast(ws, { t: 'ev', id: a.id, k: 'chat', text: text });
    }
  }

  async webSocketClose(ws) {
    var a = {};
    try { a = ws.deserializeAttachment() || {}; } catch (e) { }
    if (a.id) this.broadcast(ws, { t: 'leave', id: a.id });
  }

  async webSocketError(ws) {
    this.webSocketClose(ws);
  }
}

export default {
  async fetch(request, env) {
    var url = new URL(request.url);
    if (/^\/room\/[A-Z0-9]{4,8}$/.test(url.pathname)) {
      var code = url.pathname.slice(6);
      var id = env.ROOMS.idFromName(code);
      var stub = env.ROOMS.get(id);
      return stub.fetch(request);
    }
    return new Response('Neon Mayhem — servidor de sala multiplayer.\n', { status: 404 });
  }
};
