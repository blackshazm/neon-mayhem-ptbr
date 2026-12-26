// Multiplayer ghost test (M0) — two real pages against the dev relay:
//
//   node test/mp-ghost.js
//
// Needs playwright + Chromium (same as smoke.js). Page A creates a room,
// page B joins with the code; then A walks, then A drives, and B must see
// A's named avatar move on foot and then in a car. This is the M0 proof
// ("ver o outro andando e dirigindo com nome") without needing two devices.
'use strict';
var http = require('http');
var fs = require('fs');
var path = require('path');
var { spawn } = require('child_process');
var { chromium } = require('playwright');

var ROOT = path.join(__dirname, '..');
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
var failures = [];
var watchdog = setTimeout(function () {
  console.log('\nMP-GHOST: timed out after 240s');
  process.exit(1);
}, 240000);

function check(name, ok, detail) {
  console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail ? '  —  ' + detail : ''));
  if (!ok) failures.push(name);
}
function serve() {
  return new Promise(function (resolve) {
    var srv = http.createServer(function (req, res) {
      var p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split('?')[0])));
      if (!p.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
      if (p === ROOT || p === ROOT + path.sep) p = path.join(ROOT, 'index.html');
      fs.readFile(p, function (err, data) {
        if (err) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    srv.listen(0, '127.0.0.1', function () { resolve(srv); });
  });
}
function startRelay() {
  return new Promise(function (resolve, reject) {
    var relay = spawn(process.execPath, [path.join(ROOT, 'server', 'local.js'), '0'], { stdio: ['ignore', 'pipe', 'pipe'] });
    var to = setTimeout(function () { reject(new Error('relay start timeout')); }, 10000);
    relay.stdout.on('data', function (d) {
      var m = /MP-RELAY listening on (\d+)/.exec(String(d));
      if (m) { clearTimeout(to); resolve({ relay: relay, port: Number(m[1]) }); }
    });
    relay.on('exit', function () { clearTimeout(to); reject(new Error('relay exited')); });
  });
}
async function bootPage(browser, url, name) {
  var page = await browser.newPage({ viewport: { width: 900, height: 500 } });
  var errors = [];
  page.on('pageerror', function (e) { errors.push('pageerror: ' + String(e.message).slice(0, 160)); });
  page.on('console', function (m) { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160)); });
  // domcontentloaded, not load: the synchronous city build can hold the
  // load event past goto's default 30 s on a slow machine (probe-verified)
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(function () {
    return window.GAME && GAME.mp && GAME.test && GAME.peds && !document.getElementById('press-enter').classList.contains('loading');
  }, null, { timeout: 90000, polling: 500 });
  await page.evaluate(function (nm) {
    GAME.prefs = GAME.prefs || {};
    GAME.prefs.guide = 'done';      // same prep as smoke.js: no first-time question holding the sim
    GAME.story.step = 1;
    document.getElementById('mp-name').value = nm;
  }, name);
  page.__mpErrors = errors;
  return page;
}

(async function () {
  var relayInfo = await startRelay().catch(function (e) { check('relay starts', false, e.message); return null; });
  if (!relayInfo) { clearTimeout(watchdog); process.exit(1); }
  var srv = await serve();
  var origin = 'http://127.0.0.1:' + srv.address().port;
  var url = origin + '/index.html?mp=ws://127.0.0.1:' + relayInfo.port;
  var browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--enable-unsafe-swiftshader'] });
  try {
    // A creates the room
    var a = await bootPage(browser, url, 'Ana');
    await a.evaluate(function () { document.getElementById('mp-create').click(); });
    await a.waitForFunction(function () { return GAME.mp.active && GAME.started; }, null, { timeout: 30000, polling: 500 });
    var roomA = await a.evaluate(function () { return { code: GAME.mp.code, slot: GAME.mp.slot, seed: GAME.mp.seed }; });
    check('ghost: creator enters a room and starts playing', !!roomA.code && roomA.slot === 0, JSON.stringify(roomA));

    // B joins with A's code (own context: own name/save, like a second device)
    var ctxB = await browser.newContext();
    var b = await ctxB.newPage({ viewport: { width: 900, height: 500 } });
    var bErrors = [];
    b.on('pageerror', function (e) { bErrors.push('pageerror: ' + String(e.message).slice(0, 160)); });
    b.on('console', function (m) { if (m.type() === 'error') bErrors.push('console: ' + m.text().slice(0, 160)); });
    b.__mpErrors = bErrors;
    await b.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await b.waitForFunction(function () {
      return window.GAME && GAME.mp && GAME.test && !document.getElementById('press-enter').classList.contains('loading');
    }, null, { timeout: 90000, polling: 500 });
    await b.evaluate(function (code) {
      GAME.prefs = GAME.prefs || {};
      GAME.prefs.guide = 'done';
      GAME.story.step = 1;
      document.getElementById('mp-name').value = 'Beto';
      document.getElementById('mp-code').value = code;
      document.getElementById('mp-join').click();
    }, roomA.code);
    await b.waitForFunction(function () { return GAME.mp.active && GAME.started; }, null, { timeout: 30000, polling: 500 });
    // A in front from here: a background page gets no rAF (and the game
    // auto-pauses), so the sender must be the visible one. B's checks below
    // poll on an interval, which works from a background page.
    await a.bringToFront();
    var roomB = await b.evaluate(function () { return { code: GAME.mp.code, slot: GAME.mp.slot, seed: GAME.mp.seed }; });
    check('ghost: second player joins same room, slot 1, same seed', roomB.code === roomA.code && roomB.slot === 1 && roomB.seed === roomA.seed,
      'A=' + JSON.stringify(roomA) + ' B=' + JSON.stringify(roomB));

    // B sees Ana (named peer + avatar) once A's state ticks arrive
    var sawPeer = false;
    try {
      await b.waitForFunction(function () {
        var ps = GAME.mp.peerList();
        return ps.some(function (p) { return p.name === 'Ana' && p.x !== null; });
      }, null, { timeout: 30000, polling: 500 });
      sawPeer = true;
    } catch (e) { }
    var peer0 = sawPeer ? await b.evaluate(function () {
      return GAME.mp.peerList().filter(function (p) { return p.name === 'Ana'; })[0];
    }) : null;
    check('ghost: B sees A by name with an avatar ped', sawPeer && peer0 && peer0.hasPed === true, JSON.stringify(peer0));

    // A walks forward for ~3 s of ticks; B's snapshot of A must move
    await a.evaluate(function () {
      GAME.test.pressKey('KeyW', true);
      for (var i = 0; i < 180; i++) GAME.tick(1 / 60);
      GAME.test.pressKey('KeyW', false);
    });
    var walked = false;
    try {
      await b.waitForFunction(function (from) {
        var p = GAME.mp.peerList().filter(function (q) { return q.name === 'Ana'; })[0];
        if (!p || p.x === null) return false;
        var dx = p.x - from.x, dz = p.z - from.z;
        return Math.sqrt(dx * dx + dz * dz) > 2 && p.inCar === false;
      }, peer0, { timeout: 30000, polling: 500 });
      walked = true;
    } catch (e) { }
    var peer1 = await b.evaluate(function () { return GAME.mp.peerList().filter(function (p) { return p.name === 'Ana'; })[0]; });
    check('ghost: B sees A walking (position moved > 2 m)', walked && peer1 && peer1.inCar === false,
      'from=(' + (peer0 && peer0.x) + ',' + (peer0 && peer0.z) + ') to=(' + (peer1 && peer1.x) + ',' + (peer1 && peer1.z) + ')');

    // A gets in a car and drives; B must see the car avatar
    await a.evaluate(function () {
      var car = GAME.test.spawnCar('sedan', 4, 0);
      GAME.test.enterNearestCar(car);
      for (var i = 0; i < 90; i++) GAME.tick(1 / 60);
      GAME.test.pressKey('KeyW', true);
      for (var j = 0; j < 240; j++) GAME.tick(1 / 60);
      GAME.test.pressKey('KeyW', false);
    });
    var drove = false;
    try {
      await b.waitForFunction(function () {
        var p = GAME.mp.peerList().filter(function (q) { return q.name === 'Ana'; })[0];
        return p && p.inCar === true && p.hasCar === true;
      }, null, { timeout: 30000, polling: 500 });
      drove = true;
    } catch (e) { }
    var peer2 = await b.evaluate(function () { return GAME.mp.peerList().filter(function (p) { return p.name === 'Ana'; })[0]; });
    check('ghost: B sees A driving (car avatar, sedan)', drove && peer2 && peer2.carType === 'sedan',
      'carType=' + (peer2 && peer2.carType) + ' x=' + (peer2 && peer2.x) + ' z=' + (peer2 && peer2.z));

    // screenshot evidence (M0 report): B looking at A's driving ghost if close,
    // otherwise just B's own view shortly after the drive state arrived
    try {
      await Promise.race([
        b.screenshot({ path: path.join(ROOT, 'test', 'mp-ghost-b.png') }),
        new Promise(function (r) { setTimeout(r, 20000); })
      ]);
    } catch (e) { }

    check('ghost: no page errors on A', a.__mpErrors.length === 0, a.__mpErrors[0]);
    check('ghost: no page errors on B', b.__mpErrors.length === 0, b.__mpErrors[0]);
  } catch (e) {
    check('ghost: runner', false, e.message);
  } finally {
    try {
      await Promise.race([
        browser.close(),
        new Promise(function (r) { setTimeout(r, 15000); })
      ]);
    } catch (e) { }
    srv.close();
    relayInfo.relay.kill();
    clearTimeout(watchdog);
  }
  if (failures.length) {
    console.log('\nMP-GHOST: ' + failures.length + ' failure(s): ' + failures.join(', '));
    process.exit(1);
  }
  console.log('\nMP-GHOST: all checks passed');
})().catch(function (e) { console.error('MP-GHOST: runner crashed — ' + e.message); process.exit(1); });
