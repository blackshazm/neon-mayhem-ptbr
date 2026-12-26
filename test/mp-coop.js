// Multiplayer coop test (M2) — two real pages against the dev relay:
//
//   node test/mp-coop.js
//
//   - shared mission: A starts a marked job (missions.coopStart, the same
//     entry a ring start uses) and B auto-starts the same one
//   - shared end: A fails the run and B's copy ends with it
//   - group heat: A picks up wanted stars and B's wanted level rises to match
//
// Headless note (same as mp-ghost/mp-interact): A stays in front (background
// pages get no rAF and auto-pause); B is ticked by hand where its state flows.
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
  console.log('\nMP-COOP: timed out after 300s');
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

    // --- shared mission start: first available non-race job A can start ---
    var missionId = await a.evaluate(function () {
      var ids = ['courier0', 'courier1', 'courier2', 'rampage0', 'rampage1', 'takedown0', 'hit0'];
      for (var i = 0; i < ids.length; i++) {
        if (GAME.missions.coopStart(ids[i])) return ids[i];
        if (GAME.missions.active) break;
      }
      return GAME.missions.active ? GAME.missions.active.def.id : null;
    });
    check('mission: A started a marked job', !!missionId, String(missionId));
    // A's loop ticks send the start event; let the fade/countdown roll a little
    await a.evaluate(function () { for (var i = 0; i < 30; i++) GAME.tick(1 / 60); });
    var bStarted = await waitFor(b, function (id) {
      return GAME.missions.active && GAME.missions.active.def.id === id;
    }, missionId, 25000);
    check('mission: B auto-started the same job', bStarted,
      JSON.stringify(await b.evaluate(function () {
        return {
          active: GAME.missions.active ? GAME.missions.active.def.id : null,
          last: GAME.mp.lastMission()
        };
      })));

    // --- shared end: A fails the run, B copy ends with the group ---
    await a.evaluate(function () { GAME.missions.failActive('teste do multiplayer'); });
    var bEnded = await waitFor(b, function () { return !GAME.missions.active; }, null, 25000);
    check('mission: B copy ended when A run failed', bEnded,
      JSON.stringify(await b.evaluate(function () { return GAME.mp.lastMission(); })));

    // --- group heat: A wanted 3 -> B wanted rises to 3 ---
    await a.evaluate(function () {
      GAME.police.setWanted(3);
      for (var i = 0; i < 60; i++) GAME.tick(1 / 60);
    });
    var wnSeen = await waitFor(b, function () {
      var p = GAME.mp.peerList().filter(function (q) { return q.name === 'Ana'; })[0];
      return p && p.wn === 3;
    }, null, 20000);
    check('heat: B sees A wanted level in state', wnSeen,
      JSON.stringify(await b.evaluate(function () { return GAME.mp.peerList(); })));
    await b.evaluate(function () { for (var i = 0; i < 180; i++) GAME.tick(1 / 60); });
    var heatOk = await b.evaluate(function () { return GAME.police.wanted | 0; });
    check('heat: police reacts to the group (B rises to 3 stars)', heatOk === 3, 'B wanted=' + heatOk);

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
    console.log('\nMP-COOP: ' + failures.length + ' failure(s): ' + failures.join(', '));
    process.exit(1);
  }
  console.log('\nMP-COOP: all checks passed');
})().catch(function (e) { console.error('MP-COOP: runner crashed — ' + e.message); process.exit(1); });
