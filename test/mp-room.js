// Multiplayer room relay test (M0) — pure Node, no browser:
//
//   node test/mp-room.js
//
// Spawns the dev relay (server/local.js, Node stdlib WebSocket) on an
// ephemeral port, connects real WebSocket clients and checks the room
// protocol: create/join with code, welcome+peers, state relay to the OTHER
// player only, leave notification, same seed for the same code, 5th client
// refused (full), and a different code is a different room.
'use strict';
var { spawn } = require('child_process');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var failures = [];
var timer = setTimeout(function () {
  console.log('  FAIL  mp-room: timed out after 20s');
  process.exit(1);
}, 20000);

function check(name, ok, detail) {
  console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail ? '  —  ' + detail : ''));
  if (!ok) failures.push(name);
}
function waitMsg(ws, pred, ms) {
  return new Promise(function (resolve, reject) {
    var to = setTimeout(function () { reject(new Error('timeout waiting for message')); }, ms || 4000);
    function h(ev) {
      var m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (pred(m)) { clearTimeout(to); ws.removeEventListener('message', h); resolve(m); }
    }
    ws.addEventListener('message', h);
  });
}
function connect(port, code, name) {
  var ws = new WebSocket('ws://127.0.0.1:' + port + '/room/' + code + '?name=' + encodeURIComponent(name));
  var ready = new Promise(function (resolve, reject) {
    var to = setTimeout(function () { reject(new Error('connect timeout')); }, 4000);
    ws.addEventListener('open', function () { clearTimeout(to); resolve(); }, { once: true });
    ws.addEventListener('error', function (e) { clearTimeout(to); reject(new Error('connect error')); }, { once: true });
  });
  return ready.then(function () { return ws; });
}

(async function () {
  var relay = spawn(process.execPath, [path.join(ROOT, 'server', 'local.js'), '0'], { stdio: ['ignore', 'pipe', 'pipe'] });
  var port = await new Promise(function (resolve, reject) {
    var to = setTimeout(function () { reject(new Error('relay did not start')); }, 8000);
    relay.stdout.on('data', function (d) {
      var m = /MP-RELAY listening on (\d+)/.exec(String(d));
      if (m) { clearTimeout(to); resolve(Number(m[1])); }
    });
    relay.on('exit', function () { clearTimeout(to); reject(new Error('relay exited early')); });
  }).catch(function (e) { console.log('  FAIL  relay start — ' + e.message); process.exit(1); });

  var clients = [];
  try {
    var a = await connect(port, 'ABCD12', 'Ana'); clients.push(a);
    var wA = await waitMsg(a, function (m) { return m.t === 'welcome'; });
    check('room: creator gets welcome', wA && wA.slot === 0 && Array.isArray(wA.peers) && wA.peers.length === 0,
      'slot=' + wA.slot + ' peers=' + (wA.peers || []).length);
    check('room: seed is a number for the code', typeof wA.seed === 'number' && wA.seed > 0, 'seed=' + wA.seed);

    var b = await connect(port, 'ABCD12', 'Beto'); clients.push(b);
    var wB = await waitMsg(b, function (m) { return m.t === 'welcome'; });
    check('room: second player joins with slot 1 and sees the first', wB.slot === 1 && wB.peers.length === 1 && wB.peers[0].name === 'Ana',
      'slot=' + wB.slot + ' peers=' + JSON.stringify(wB.peers));
    check('room: same code = same seed', wB.seed === wA.seed);
    var peerAtA = await waitMsg(a, function (m) { return m.t === 'peer'; });
    check('room: first player is told the second arrived', peerAtA.peer && peerAtA.peer.name === 'Beto' && peerAtA.peer.slot === 1);

    // state relay: A moves -> B receives A's state, A does not get his own back
    var gotOwn = false;
    a.addEventListener('message', function (ev) {
      try { var m = JSON.parse(ev.data); if (m.t === 's' && m.id === wA.id) gotOwn = true; } catch (e) { }
    });
    a.send(JSON.stringify({ t: 's', x: 123.5, y: 1, z: -40, h: 3.1, sp: 4.2, car: false, ct: null, cc: 0, wn: 3, st: 'alive' }));
    var st = await waitMsg(b, function (m) { return m.t === 's'; });
    check('room: state relayed to the other player with sender id', st.id === wA.id && st.x === 123.5 && st.z === -40 && st.car === false,
      JSON.stringify(st));
    check('room(M2): wanted level relayed in state (clamped 0-6)', st.wn === 3);

    b.send(JSON.stringify({ t: 's', x: 357, y: 0.2, z: 44, h: 0.5, sp: 29, car: true, ct: 'sports', cc: 16711680 }));
    var st2 = await waitMsg(a, function (m) { return m.t === 's'; });
    check('room: driving state relayed (car type + color)', st2.id === wB.id && st2.car === true && st2.ct === 'sports' && st2.cc === 16711680 && st2.sp === 29);
    await new Promise(function (r) { setTimeout(r, 300); });
    check('room: sender does not receive own state back', !gotOwn);

    // M1 events: shot/chat relayed with sender id; unknown kinds dropped
    a.send(JSON.stringify({ t: 'ev', k: 'shot', x: 356, y: 1.4, z: 40, dx: 1, dz: 0, amt: 26, wpn: 'pistol', range: 60 }));
    var evShot = await waitMsg(b, function (m) { return m.t === 'ev' && m.k === 'shot'; });
    check('room(M1): shot event relayed with sender id and fields',
      evShot.id === wA.id && evShot.amt === 26 && evShot.wpn === 'pistol' && evShot.dx === 1);
    b.send(JSON.stringify({ t: 'ev', k: 'chat', text: 'Bora!' }));
    var evChat = await waitMsg(a, function (m) { return m.t === 'ev' && m.k === 'chat'; });
    check('room(M1): quick chat relayed', evChat.id === wB.id && evChat.text === 'Bora!');
    var bogusSeen = false;
    var bogusH = function (ev) { try { var m = JSON.parse(ev.data); if (m.k === 'bogus') bogusSeen = true; } catch (e) { } };
    b.addEventListener('message', bogusH);
    a.send(JSON.stringify({ t: 'ev', k: 'bogus', text: 'oi' }));
    a.send(JSON.stringify({ t: 'ev', k: 'chat', text: 'depois' }));
    await waitMsg(b, function (m) { return m.t === 'ev' && m.k === 'chat' && m.text === 'depois'; });
    await new Promise(function (r) { setTimeout(r, 250); });
    b.removeEventListener('message', bogusH);
    check('room(M1): unknown event kind is dropped, known ones still flow', !bogusSeen);
    a.send(JSON.stringify({ t: 'ev', k: 'mission', phase: 'start', id: 'courier0' }));
    var evMis = await waitMsg(b, function (m) { return m.t === 'ev' && m.k === 'mission'; });
    check('room(M2): mission event relayed (sender id + mid separate)', evMis.id === wA.id && evMis.mid === 'courier0' && evMis.phase === 'start');

    // different code = different room
    var c = await connect(port, 'WXYZ99', 'Cida'); clients.push(c);
    var wC = await waitMsg(c, function (m) { return m.t === 'welcome'; });
    check('room: different code is a fresh room (slot 0, no peers)', wC.slot === 0 && wC.peers.length === 0);
    check('room: different code gets a different seed', wC.seed !== wA.seed);

    // fill to 4 (Ana, Beto + Duda, Fabio), then the 5th is refused
    var d = await connect(port, 'ABCD12', 'Duda'); clients.push(d);
    await waitMsg(d, function (m) { return m.t === 'welcome'; });
    var f4 = await connect(port, 'ABCD12', 'Fabio'); clients.push(f4);
    var w4 = await waitMsg(f4, function (m) { return m.t === 'welcome'; });
    check('room: 4th player fills the last slot', w4.slot === 3, 'slot=' + w4.slot);
    var e5 = await connect(port, 'ABCD12', 'Eva'); clients.push(e5);
    var full = await waitMsg(e5, function (m) { return m.t === 'full'; }, 3000).catch(function () { return null; });
    check('room: 5th player refused (full, max 4)', !!full);

    // leave notification
    var leaveP = waitMsg(b, function (m) { return m.t === 'leave' && m.id === wA.id; });
    a.close();
    var leave = await leaveP.catch(function () { return null; });
    check('room: leave is broadcast to the room', !!leave);
  } catch (e) {
    check('mp-room: runner', false, e.message);
  } finally {
    clients.forEach(function (w) { try { w.close(); } catch (e) { } });
    relay.kill();
    clearTimeout(timer);
  }
  if (failures.length) {
    console.log('\nMP-ROOM: ' + failures.length + ' failure(s): ' + failures.join(', '));
    process.exit(1);
  }
  console.log('\nMP-ROOM: all checks passed');
})().catch(function (e) { console.error('MP-ROOM: runner crashed — ' + e.message); process.exit(1); });
