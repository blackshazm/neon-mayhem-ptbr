// Multiplayer interaction test (M1) — two real pages against the dev relay:
//
//   node test/mp-interact.js
//
// A creates, B joins. Then, on real game paths (no backdoors):
//   - quick chat: A sends a phrase, B receives it by name
//   - shooting: A fires a pistol at B (combat.js fireGun -> mp event ->
//     B tests the ray against his own body and takes the damage)
//   - death/respawn sync: B is wasted, A sees Beto down; B respawns, A sees up
//   - reconnect: B drops and rejoins the same room; A sees leave + peer again
//
// Headless note (same as mp-ghost.js): a background page gets no rAF and the
// game auto-pauses, so A (the sender) stays in front and checks on B poll on
// an interval; B is ticked by hand where its own state must flow.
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
  console.log('\nMP-INTERACT: timed out after 300s');
  process.exit(1);
}, 300000);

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
async function bootPage(browser, url, name, ctx) {
  var page = ctx ? await ctx.newPage({ viewport: { width: 900, height: 500 } }) : await browser.newPage({ viewport: { width: 900, height: 500 } });
  var errors = [];
  page.on('pageerror', function (e) { errors.push('pageerror: ' + String(e.message).slice(0, 160)); });
  page.on('console', function (m) { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160)); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(function () {
    return window.GAME && GAME.mp && GAME.test && !document.getElementById('press-enter').classList.contains('loading');
  }, null, { timeout: 90000, polling: 500 });
  await page.evaluate(function (nm) {
    GAME.prefs = GAME.prefs || {};
    GAME.prefs.guide = 'done';
    GAME.story.step = 1;
    document.getElementById('mp-name').value = nm;
  }, name);
  page.__mpErrors = errors;
  return page;
}
function waitFor(page, fn, arg, ms) {
  return page.waitForFunction(fn, arg, { timeout: ms || 30000, polling: 500 }).then(function () { return true; }, function () { return false; });
}

(async function () {
  var relayInfo = await startRelay().catch(function (e) { check('relay starts', false, e.message); return null; });
  if (!relayInfo) { clearTimeout(watchdog); process.exit(1); }
  var srv = await serve();
  var origin = 'http://127.0.0.1:' + srv.address().port;
  var url = origin + '/index.html?mp=ws://127.0.0.1:' + relayInfo.port;
  var browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--enable-unsafe-swiftshader'] });
  try {
    var a = await bootPage(browser, url, 'Ana');
    await a.evaluate(function () { document.getElementById('mp-create').click(); });
    check('setup: A in room', await waitFor(a, function () { return GAME.mp.active && GAME.started; }));
    var code = await a.evaluate(function () { return GAME.mp.code; });

    var ctxB = await browser.newContext();
    var b = await bootPage(browser, url, 'Beto', ctxB);
    await b.evaluate(function (c) {
      document.getElementById('mp-code').value = c;
      document.getElementById('mp-join').click();
    }, code);
    check('setup: B in room', await waitFor(b, function () { return GAME.mp.active && GAME.started; }));
    await a.bringToFront();
    check('setup: A sees Beto', await waitFor(a, function () {
      return GAME.mp.peerList().some(function (p) { return p.name === 'Beto'; });
    }));

    // --- quick chat A -> B ---
    await a.evaluate(function () { GAME.mp.sendChat('Bora!'); });
    var chatOk = await waitFor(b, function () {
      var c = GAME.mp.lastChat();
      return c && c.text === 'Bora!' && c.name === 'Ana';
    });
    check('chat: B receives A phrase by name', chatOk,
      JSON.stringify(await b.evaluate(function () { return GAME.mp.lastChat(); })));

    // --- real shot A -> B damage ---
    // shooting gallery on open ground: the spawn strip (and parts of the
    // apron) have props/terminal boxes that (correctly) block the line, so
    // candidates are tried until the game's own segmentClear says the line
    // from A to B is open — the same test the receiver applies
    await a.evaluate(function () {
      var ap = GAME.city.airport;
      GAME.test.teleport(ap.gate.x + 16, ap.cz + 21);
      for (var i = 0; i < 90; i++) GAME.tick(1 / 60);
    });
    var gallery = null;
    var spots = [[-200, 452], [-240, 430], [-160, 410], [-200, 400], [-120, 380], [-260, 452], [-200, 480], [-300, 430]];
    for (var si = 0; si < spots.length && !gallery; si++) {
      var spot = spots[si];
      await b.evaluate(function (sp) {
        GAME.test.teleport(sp[0], sp[1]);
        for (var i = 0; i < 90; i++) GAME.tick(1 / 60);
      }, spot);
      var reached = await waitFor(a, function (sp) {
        var p = GAME.mp.peerList().filter(function (q) { return q.name === 'Beto'; })[0];
        return p && Math.abs(p.x - sp[0]) < 3 && Math.abs(p.z - sp[1]) < 3;
      }, spot, 15000);
      if (!reached) continue;
      var clear = await a.evaluate(function () {
        var P = GAME.player;
        var peer = GAME.mp.peerList().filter(function (p) { return p.name === 'Beto'; })[0];
        return GAME.city.hash.segmentClear(P.pos.x, P.pos.z, peer.x, peer.z, P.pos.y + 1.35);
      });
      if (clear) gallery = spot;
    }
    check('shot setup: clear line found and B seen there', !!gallery, JSON.stringify(gallery));
    var hpB0 = await b.evaluate(function () { return GAME.player.health; });
    var ammoAfter = await a.evaluate(function () {
      GAME.test.giveWeapon('pistol', 30);
      var P = GAME.player;
      var peer = GAME.mp.peerList().filter(function (p) { return p.name === 'Beto'; })[0];
      var yaw = Math.atan2(peer.x - P.pos.x, peer.z - P.pos.z);
      P.heading = yaw;
      GAME.cam.yaw = yaw;
      GAME.input.lockGraceT = performance.now() - 5000;   // the post-lock settle window would eat the test click
      GAME.input.lmbPressed = true;
      for (var i = 0; i < 6; i++) GAME.tick(1 / 60);
      return P.weapons.pistol.ammo;
    });
    var shotOk = await waitFor(b, function (hp0) { return GAME.player.health < hp0; }, hpB0, 20000);
    var hpB1 = await b.evaluate(function () { return GAME.player.health; });
    check('shot: B took damage from A pistol (26)', shotOk && hpB1 === hpB0 - 26, hpB0 + ' -> ' + hpB1 + ' (ammo after: ' + ammoAfter + ', B lastShot: ' + JSON.stringify(await b.evaluate(function () { return GAME.mp.lastShot(); })) + ')');

    // --- death sync: B wasted, A sees down; B respawns, A sees alive ---
    await b.evaluate(function () {
      GAME.playerDamage(999, 'shot');
      for (var i = 0; i < 30; i++) GAME.tick(1 / 60);
    });
    var downOk = await waitFor(a, function () {
      var p = GAME.mp.peerList().filter(function (q) { return q.name === 'Beto'; })[0];
      return p && p.st === 'wasted';
    }, null, 20000);
    check('death: A sees Beto wasted', downOk,
      JSON.stringify(await a.evaluate(function () { return GAME.mp.peerList().filter(function (p) { return p.name === 'Beto'; })[0]; })));
    await b.evaluate(function () {
      GAME.input.keys.KeyR = true;
      for (var i = 0; i < 900; i++) GAME.tick(1 / 60);
      GAME.input.keys.KeyR = false;
    });
    var upOk = await waitFor(a, function () {
      var p = GAME.mp.peerList().filter(function (q) { return q.name === 'Beto'; })[0];
      return p && p.st === 'alive';
    }, null, 30000);
    check('death: A sees Beto alive again after respawn', upOk,
      JSON.stringify(await a.evaluate(function () { return GAME.mp.peerList().filter(function (p) { return p.name === 'Beto'; })[0]; })));

    // --- leave + reconnect ---
    await b.evaluate(function () { GAME.mp.reconnectNow(); });
    var leftOk = await waitFor(a, function () {
      return !GAME.mp.peerList().some(function (p) { return p.name === 'Beto'; });
    }, null, 20000);
    check('leave: A stops seeing Beto when he drops', leftOk);
    var backOk = await waitFor(a, function () {
      return GAME.mp.peerList().some(function (p) { return p.name === 'Beto'; });
    }, null, 30000);
    check('reconnect: A sees Beto back in the same room', backOk,
      JSON.stringify(await a.evaluate(function () { return GAME.mp.peerList(); })));
    var bBack = await b.evaluate(function () { return { active: GAME.mp.active, code: GAME.mp.code }; });
    check('reconnect: B is active in the same code again', bBack.active === true && bBack.code === code, JSON.stringify(bBack));

    check('no page errors on A', a.__mpErrors.length === 0, a.__mpErrors[0]);
    check('no page errors on B', b.__mpErrors.length === 0, b.__mpErrors[0]);
  } catch (e) {
    check('runner', false, e.message);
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
    console.log('\nMP-INTERACT: ' + failures.length + ' failure(s): ' + failures.join(', '));
    process.exit(1);
  }
  console.log('\nMP-INTERACT: all checks passed');
})().catch(function (e) { console.error('MP-INTERACT: runner crashed — ' + e.message); process.exit(1); });
