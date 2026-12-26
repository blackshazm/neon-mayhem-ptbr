// MULTIJOGADOR — M0 "sala fantasma": criar/entrar numa sala 2-4 com código,
// ver o outro andando e dirigindo (com nome), sem tocar no single-player.
//
// Cada cliente é dono do próprio personagem/carro: a cada 100 ms (10 Hz) manda
// o próprio estado; o servidor de sala só repassa. Aqui o remoto é mostrado com
// buffer de interpolação (~120 ms de atraso) sobre snapshots recebidos.
// NPC/trânsito/polícia continuam locais (M2 trata a semente compartilhada).
//
// Servidor: relay local de dev (server/local.js) ou Worker/DO Cloudflare
// (server/worker.js) — mesmo protocolo. Endereço, por prioridade:
//   ?mp=ws://host:porta na URL  >  localStorage 'nm_mp_server'
//   > ws://<mesmo host>:8787 em localhost/LAN  >  wss://<mesmo host> (deploy).
// Sem servidor acessível, o single-player segue intacto (nada conecta sozinho).
GAME.mp = (function () {
  var ws = null, myId = null, mySlot = 0, seedVal = 0, roomCode = '', myName = '';
  var active = false, connecting = false, sendT = 0, connectTimer = 0;
  var lastSentKey = '';
  // M1: reconexão automática (backoff) depois de uma queda pós-welcome
  var manualClose = false, hadWelcome = false, retryTimer = 0, retryStep = 0;
  var RETRY_DELAYS = [1000, 2000, 4000, 8000];
  // M1: chat rápido (frases prontas, tecla Y) — nada de texto livre no M1
  var PHRASES = ['Oi!', 'Bora!', 'Me siga', 'Espera aí', 'Boa!', 'Valeu!'];
  var lastChatRec = null, chatBar = null, chatOpen = false, lastShotRec = null;
  // M2 coop: missão compartilhada (poll de início + gancho de fim) e calor do grupo
  var lastMissionId = null, coopSuppressId = null, suppressEcho = 0, lastMissionRec = null;
  var heatT = 0;
  var peers = {};        // id -> avatar {name, slot, snaps[], ped, carObj, carMesh, carType, carColor, label, walkPhase}
  var INTERP_DELAY = 0.12, SNAP_CAP = 24;
  var SHIRTS = [0xff2f7a, 0x38e8ff, 0xffe14f, 0xb040ff, 0x6ae8a0, 0xff8a3d];
  var SKINS = [0xeac8a8, 0xc89878, 0x8a6848, 0x6a4c34, 0xf0d8c0, 0xd8a888];

  function $(id) { return document.getElementById(id); }
  function seedOf(code) {
    var h = 2166136261;
    for (var i = 0; i < code.length; i++) { h ^= code.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function genCode() {
    var alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    var bytes = new Uint8Array(6);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (var i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < 6; j++) out += alpha[bytes[j] % alpha.length];
    return out;
  }
  function cleanName(v) {
    var s = String(v || '').trim().replace(/\s+/g, ' ').slice(0, 20);
    return s || ('Jogador-' + Math.floor(1000 + Math.random() * 9000));
  }
  function cleanCode(v) {
    return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }
  function isLanHost(h) {
    return h === 'localhost' || h === '127.0.0.1' || h === '::1' ||
      /^192\.168\./.test(h) || /^10\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
  }
  function serverBase() {
    try {
      var q = new URLSearchParams(location.search).get('mp');
      if (q && /^wss?:\/\//i.test(q)) return q.replace(/\/+$/, '');
      var saved = localStorage.getItem('nm_mp_server');
      if (saved && /^wss?:\/\//i.test(saved)) return saved.replace(/\/+$/, '');
    } catch (e) { }
    var host = location.hostname || '127.0.0.1';
    if (isLanHost(host)) return 'ws://' + host + ':8787';
    return 'wss://' + location.host;
  }
  function setStatus(text, bad) {
    var el = $('mp-status');
    if (!el) return;
    el.textContent = text;
    el.className = bad ? 'bad' : '';
  }

  // ---------- servidor ----------
  function closeSocket() {
    if (connectTimer) { clearTimeout(connectTimer); connectTimer = 0; }
    if (ws) { try { ws.onclose = null; ws.close(); } catch (e) { } ws = null; }
    connecting = false;
  }
  function disconnect() {
    manualClose = true;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = 0; }
    closeSocket();
    active = false;
  }
  function scheduleRetry() {
    if (manualClose || retryTimer) return;
    var delay = RETRY_DELAYS[Math.min(retryStep, RETRY_DELAYS.length - 1)];
    retryStep++;
    retryTimer = setTimeout(function () {
      retryTimer = 0;
      if (!manualClose && roomCode) connect(roomCode, true);
    }, delay);
  }
  function connect(code, isRetry) {
    var nameEl = $('mp-name'), name = cleanName(nameEl ? nameEl.value : '');
    code = cleanCode(code);
    if (!/^[A-Z0-9]{4,8}$/.test(code)) { setStatus('Código inválido: use 4 a 8 letras/números, como ABCD12.', true); return false; }
    myName = isRetry && myName ? myName : name;
    try { localStorage.setItem('nm_mp_name', myName); } catch (e) { }
    manualClose = false;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = 0; }
    closeSocket();
    active = false;
    roomCode = code;
    var url = serverBase() + '/room/' + encodeURIComponent(code) + '?name=' + encodeURIComponent(myName);
    if (!isRetry) setStatus('Conectando à sala ' + code + '…');
    connecting = true;
    try { ws = new WebSocket(url); } catch (e) {
      connecting = false;
      setStatus('Não consegui abrir a conexão. Confira o endereço do servidor (?mp=).', true);
      return false;
    }
    connectTimer = setTimeout(function () {
      if (connecting && !active) {
        if (hadWelcome && GAME.started) { closeSocket(); scheduleRetry(); return; }
        setStatus('Sem resposta do servidor de sala. Para testar no PC/rede local: node server/local.js — ou jogue o single-player (aperte Enter).', true);
        disconnect();
      }
    }, 8000);
    ws.onmessage = function (ev) { onMessage(ev.data); };
    ws.onerror = function () {
      if (!active) setStatus('Não consegui conectar ao servidor de sala (' + serverBase() + '). Rode node server/local.js na sua rede ou ajuste ?mp=.', true);
    };
    ws.onclose = function () {
      var was = active;
      active = false; connecting = false; myId = null;
      if (connectTimer) { clearTimeout(connectTimer); connectTimer = 0; }
      if (manualClose) return;
      if (hadWelcome && GAME.started) {
        if (GAME.hud) GAME.hud.message('A conexão da sala caiu — reconectando…', 4);
        scheduleRetry();
      } else if (!was && GAME.started !== true) setStatus('A conexão com a sala fechou antes de entrar.', true);
    };
    return true;
  }

  function onMessage(data) {
    var msg;
    try { msg = JSON.parse(String(data)); } catch (e) { return; }
    if (!msg || !msg.t) return;
    if (msg.t === 'welcome') {
      if (connectTimer) { clearTimeout(connectTimer); connectTimer = 0; }
      var reconnected = hadWelcome && GAME.started;
      connecting = false; active = true; hadWelcome = true; retryStep = 0;
      myId = msg.id; seedVal = msg.seed >>> 0; roomCode = msg.code || roomCode;
      if (!reconnected) mySlot = msg.slot | 0;
      var seen = {};
      (msg.peers || []).forEach(function (p) { seen[p.id] = true; addPeer(p.id, p.name, p.slot | 0); });
      if (reconnected) {
        // quem saiu enquanto a gente estava fora some da tela
        Object.keys(peers).forEach(function (id) { if (!seen[id]) removePeer(id); });
        if (GAME.hud) GAME.hud.message('Reconectado à sala ' + roomCode + '.', 4);
        sendNow(true);
      }
      setStatus('Sala ' + roomCode + ' — entre você e seus amigos com este código.');
      if (!GAME.started && GAME.startGame) {
        GAME.startGame();
        placeAtSlot();
        if (GAME.hud) GAME.hud.message('Sala ' + roomCode + ' (' + (Object.keys(peers).length + 1) + '/4) — você é ' + myName + '.', 6);
        sendNow(true);
      }
      return;
    }
    if (msg.t === 'full') {
      setStatus('Sala cheia (máx. 4 jogadores). Peça um código novo a quem criou.', true);
      disconnect();
      return;
    }
    if (msg.t === 'peer' && msg.peer) { addPeer(msg.peer.id, msg.peer.name, msg.peer.slot | 0); return; }
    if (msg.t === 'leave' && msg.id) { removePeer(msg.id); return; }
    if (msg.t === 's' && msg.id && msg.id !== myId) {
      var av = peers[msg.id];
      if (!av) { av = addPeer(msg.id, 'Jogador', 0); }
      if (!av) return;
      function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
      av.snaps.push({
        rt: performance.now(), x: num(msg.x, 0), y: num(msg.y, 0), z: num(msg.z, 0),
        h: num(msg.h, 0), sp: num(msg.sp, 0), car: msg.car === true,
        ct: typeof msg.ct === 'string' ? msg.ct : null, cc: num(msg.cc, 0),
        wn: Math.max(0, Math.min(6, Math.round(num(msg.wn, 0)))),
        st: (msg.st === 'wasted' || msg.st === 'busted') ? msg.st : 'alive'
      });
      while (av.snaps.length > SNAP_CAP) av.snaps.shift();
      if (!av.label && av.name && av.name !== 'Jogador') av.label = makeLabel(av.name);
      return;
    }
    if (msg.t === 'ev' && msg.id && msg.id !== myId) onEvent(peers[msg.id], msg);
  }

  // ---------- M1: eventos (tiro/punch/chat) ----------
  // A autoridade é de quem RECEBE o dano: o atirador manda o raio e o dano, e
  // cada cliente testa contra o próprio corpo/carro e aplica em si.
  function sendEv(obj) {
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(JSON.stringify(Object.assign({ t: 'ev' }, obj))); return true; } catch (e) { return false; }
  }
  function rayCircle(ox, oz, dx, dz, cx, cz, r) {
    var mx = ox - cx, mz = oz - cz;
    var b = mx * dx + mz * dz;
    var c = mx * mx + mz * mz - r * r;
    if (c > 0 && b > 0) return -1;
    var disc = b * b - c;
    if (disc < 0) return -1;
    var t = -b - Math.sqrt(disc);
    return t < 0 ? 0 : t;
  }
  function numOr(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function applyShot(av, msg) {
    var P = GAME.player;
    var ox = numOr(msg.x, 0), oy = numOr(msg.y, 0), oz = numOr(msg.z, 0);
    var dx = numOr(msg.dx, 0), dz = numOr(msg.dz, 0);
    var len = Math.sqrt(dx * dx + dz * dz);
    if (len < 0.001) return;
    dx /= len; dz /= len;
    var amt = Math.max(0, Math.min(250, numOr(msg.amt, 0)));
    var range = Math.max(1, Math.min(300, numOr(msg.range, 60)));
    var inCar = !!(P.inCar && P.car);
    var onBike = inCar && P.onBike;
    var hitT = -1, hitKind = null, tx = 0, tz = 0;
    if (inCar) {
      if (onBike) {
        // piloto exposto: o corpo conta antes da carenagem
        var tr = rayCircle(ox, oz, dx, dz, P.car.pos.x, P.car.pos.z, 0.5);
        if (tr >= 0 && Math.abs(oy - (P.pos.y + 1.1)) < 1.6) { hitT = tr; hitKind = 'player'; tx = P.car.pos.x; tz = P.car.pos.z; }
      }
      if (!hitKind) {
        var tc = rayCircle(ox, oz, dx, dz, P.car.pos.x, P.car.pos.z, P.car.radius * 0.9);
        if (tc >= 0 && Math.abs(oy - (P.car.pos.y + 0.8)) < 2.2) { hitT = tc; hitKind = 'car'; tx = P.car.pos.x; tz = P.car.pos.z; }
      }
    } else {
      var tp = rayCircle(ox, oz, dx, dz, P.pos.x, P.pos.z, 0.55);
      if (tp >= 0 && Math.abs(oy - (P.pos.y + 1.1)) < 1.6) { hitT = tp; hitKind = 'player'; tx = P.pos.x; tz = P.pos.z; }
    }
    // Occlusão é do mundo do ATIRADOR (o raycast dele já bateu em parede/
    // carro/ped e manda a distância em blk): o mundo local do receptor pode
    // divergir em props, e um LOS daqui daria falso-negativo. Sem anti-cheat
    // neste marco, como no plano.
    var blk = Math.max(0, Math.min(300, numOr(msg.blk, 0)));
    var los = !hitKind || !(blk > 0 && blk < hitT - 0.3);
    lastShotRec = { fromId: msg.id, hitKind: hitKind, los: los, hitT: hitT, blk: blk, amt: amt, ox: ox, oy: oy, oz: oz, dx: dx, dz: dz };
    var endT = hitKind && los ? hitT : Math.min(range, 70);
    try { GAME.fx.tracer(ox, oy, oz, ox + dx * endT, oy, oz + dz * endT); } catch (e) { }
    try { GAME.fx.flash(ox, oy, oz, 0.8); } catch (e) { }
    var dOwn = Math.sqrt(U.dist2(ox, oz, GAME.focus().x, GAME.focus().z));
    if (dOwn < 70 && GAME.audio && GAME.audio.gunshot) { try { GAME.audio.gunshot(msg.wpn || 'pistol'); } catch (e) { } }
    if (!hitKind || !los || amt <= 0 || P.state !== 'alive' || !GAME.started) return;
    if (hitKind === 'player') {
      GAME.playerDamage(amt, 'shot', ox, oz);
    } else if (hitKind === 'car' && GAME.vehicles && GAME.vehicles.damageCar) {
      GAME.vehicles.damageCar(P.car, amt * 0.8, 'remote-mp', false);
      try { GAME.fx.spawn(ox + dx * hitT, oy, oz + dz * hitT, { count: 3, color: 0xffe0a0, spread: 2, life: 0.3 }); } catch (e) { }
    }
  }
  function applyPunch(av, msg) {
    var P = GAME.player;
    if (P.state !== 'alive' || !GAME.started) return;
    if (P.inCar && !P.onBike) return; // dentro do carro fechado, soco não pega
    var amt = Math.max(0, Math.min(250, numOr(msg.amt, 0)));
    if (amt <= 0) return;
    var f = GAME.focus();
    if (U.dist2(f.x, f.z, numOr(msg.x, 0), numOr(msg.z, 0)) < 2.4 * 2.4) {
      GAME.playerDamage(amt, 'fist', numOr(msg.x, 0), numOr(msg.z, 0));
    }
  }
  function onEvent(av, msg) {
    if (msg.k === 'shot') applyShot(av, msg);
    else if (msg.k === 'punch') applyPunch(av, msg);
    else if (msg.k === 'mission') onMissionEvent(av, msg);
    else if (msg.k === 'chat') {
      var text = String(msg.text || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 60);
      if (!text) return;
      lastChatRec = { fromId: msg.id, name: av ? av.name : 'Jogador', text: text, at: Date.now() };
      if (GAME.hud) GAME.hud.message(lastChatRec.name + ': ' + text, 3.5);
    }
  }
  function sendChat(text) {
    var clean = String(text || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 60);
    if (!clean) return false;
    if (!sendEv({ k: 'chat', text: clean })) return false;
    lastChatRec = { fromId: myId, name: myName, text: clean, at: Date.now() };
    if (GAME.hud) GAME.hud.message(myName + ': ' + clean, 2.5);
    return true;
  }
  // chamados de combat.js (fireGun/punch): o tiro local já resolveu contra o
  // mundo local; aqui só repassamos o raio para quem estiver na sala
  function emitShot(x, y, z, dx, dz, amt, wpn, range, blk) {
    if (!active) return;
    sendEv({ k: 'shot', x: x, y: y, z: z, dx: dx, dz: dz, amt: amt, wpn: wpn || '', range: range || 60, blk: blk || 0 });
  }
  function emitPunch(x, z, amt, wpn) {
    if (!active) return;
    sendEv({ k: 'punch', x: x, z: z, amt: amt, wpn: wpn || 'fist' });
  }

  // ---------- M2: missão compartilhada + polícia do grupo ----------
  function defName(id) {
    var defs = GAME.missions && GAME.missions.DEFS;
    if (!defs) return id;
    for (var i = 0; i < defs.length; i++) if (defs[i].id === id) return defs[i].name || id;
    return id;
  }
  // chamado por missions.finish(): o fim real (ganho ou perdido) da nossa cópia
  function missionEnded(id, win) {
    lastMissionId = null;
    if (suppressEcho > 0) { suppressEcho--; return; }
    if (!active) return;
    lastMissionRec = { phase: 'end', id: id, win: !!win, at: Date.now() };
    sendEv({ k: 'mission', phase: 'end', id: id, win: !!win });
  }
  function pollMission() {
    var M = GAME.missions;
    var cur = (M && M.active && M.active.def) ? M.active.def.id : null;
    if (cur && cur !== lastMissionId) {
      lastMissionId = cur;
      if (coopSuppressId === cur) { coopSuppressId = null; return; }   // veio da sala: não ecoa
      if (active) {
        lastMissionRec = { phase: 'start', id: cur, at: Date.now() };
        sendEv({ k: 'mission', phase: 'start', id: cur });
      }
    } else if (!cur && lastMissionId) {
      // sumiu sem passar pelo finish() (cleanup direto): fim perdido do grupo
      var ended = lastMissionId;
      lastMissionId = null;
      if (active && suppressEcho === 0) {
        lastMissionRec = { phase: 'end', id: ended, win: false, at: Date.now() };
        sendEv({ k: 'mission', phase: 'end', id: ended, win: false });
      } else if (suppressEcho > 0) suppressEcho--;
    }
  }
  function applyGroupHeat() {
    if (!active || !GAME.started || !GAME.police || !GAME.police.setWanted) return;
    var own = GAME.police.wanted | 0;
    var f = GAME.focus();
    var maxWn = 0;
    for (var id in peers) {
      var av = peers[id];
      if (!av.snaps.length) continue;
      var s = av.snaps[av.snaps.length - 1];
      if (s.wn > maxWn && U.dist2(f.x, f.z, s.x, s.z) < 300 * 300) maxWn = s.wn;
    }
    if (maxWn > own) {
      GAME.police.setWanted(maxWn);
      if (GAME.hud) GAME.hud.message('A polícia pegou o rastro do grupo — ' + maxWn + ' estrela(s).', 3.5);
    }
  }
  function onMissionEvent(av, msg) {
    var from = av ? av.name : 'Jogador';
    var id = typeof msg.mid === 'string' ? msg.mid.slice(0, 32) : '';
    if (!id) return;
    var name = defName(id);
    if (msg.phase === 'start') {
      lastMissionRec = { phase: 'start', id: id, from: from, at: Date.now() };
      var M = GAME.missions;
      if (!M || M.active) {
        if (GAME.hud) GAME.hud.message(from + ' começou: ' + name + ' (você está em outra missão)', 4);
        return;
      }
      coopSuppressId = id;
      var ok = M.coopStart && M.coopStart(id);
      if (GAME.hud) GAME.hud.message(ok ? 'Missão compartilhada: ' + name + ' — vamos juntos!' : from + ' começou: ' + name, 4.5);
    } else if (msg.phase === 'end') {
      lastMissionRec = { phase: 'end', id: id, win: msg.win === true, from: from, at: Date.now() };
      var M2 = GAME.missions;
      if (M2 && M2.active && M2.active.def && M2.active.def.id === id && M2.coopEnd) {
        suppressEcho++;
        M2.coopEnd(id, msg.win === true);
        if (GAME.hud) GAME.hud.message((msg.win === true ? 'Missão cumprida pelo grupo: ' : 'Missão encerrada: ') + name, 4);
      } else if (GAME.hud) {
        GAME.hud.message(from + (msg.win === true ? ' concluiu: ' : ' encerrou: ') + name, 4);
      }
    }
  }

  // ---------- M1: barra de chat rápido ----------
  function buildChatBar() {
    if (chatBar || !document.body) return;
    chatBar = document.createElement('div');
    chatBar.id = 'mp-chat';
    chatBar.style.display = 'none';
    PHRASES.forEach(function (phrase, i) {
      var b = document.createElement('span');
      b.className = 'mbtn';
      b.textContent = (i + 1) + ' · ' + phrase;
      b.addEventListener('click', function (e) {
        e.stopPropagation(); e.preventDefault();
        sendChat(phrase);
        setChatOpen(false);
      });
      chatBar.appendChild(b);
    });
    document.body.appendChild(chatBar);
  }
  function setChatOpen(on) {
    if (on === chatOpen) return;
    if (on && (!active || !GAME.started || GAME.paused)) return;
    chatOpen = on;
    buildChatBar();
    if (chatBar) chatBar.style.display = on ? 'flex' : 'none';
    if (on) { if (GAME.releasePointer) GAME.releasePointer(); }
    else if (GAME.regainPointer) GAME.regainPointer();
  }
  function chatKeys(e) {
    // captura: enquanto a barra está aberta, 1-6 mandam a frase e nada disso
    // pode vazar para as teclas do jogo (arma, pausa...)
    if (chatOpen) {
      var m = /^Digit([1-6])$/.exec(e.code || '');
      if (m) {
        e.stopPropagation(); e.preventDefault();
        sendChat(PHRASES[Number(m[1]) - 1]);
        setChatOpen(false);
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyY') {
        e.stopPropagation(); e.preventDefault();
        setChatOpen(false);
        return;
      }
      e.stopPropagation();
      return;
    }
    if (e.code === 'KeyY' && active && GAME.started && !GAME.paused && !GAME.shopOpen && !GAME.mapOpen &&
        !GAME.lolaOpen && !GAME.shareOpen && !(GAME.credits && GAME.credits.active)) {
      e.stopPropagation(); e.preventDefault();
      setChatOpen(true);
    }
  }

  function placeAtSlot() {
    var P = GAME.player;
    if (!P || !P.pos) return;
    if (P.inCar && GAME.exitCar) { try { GAME.exitCar(true); } catch (e) { } }
    if (GAME.stopSwim) GAME.stopSwim();
    if (GAME.interiors && GAME.interiors.reset) GAME.interiors.reset();
    var x = 356 + mySlot * 3, z = 40;
    P.pos.set(x, GAME.city.groundY(x, z), z);
    P.heading = Math.PI;
    P.velY = 0; P.airborne = false;
    GAME.cam.yaw = Math.PI; GAME.cam.pitch = 0.32;
    GAME.cam.x = GAME.cam.y = GAME.cam.z = null;
  }

  // ---------- envio (10 Hz) ----------
  function buildState() {
    var P = GAME.player, f = GAME.focus();
    var inCar = !!(P.inCar && P.car);
    return {
      t: 's',
      x: Math.round(f.x * 100) / 100, y: Math.round(f.y * 100) / 100, z: Math.round(f.z * 100) / 100,
      h: Math.round((inCar ? P.car.heading : P.heading) * 1000) / 1000,
      sp: Math.round((inCar ? (P.car.speed || 0) : (P.moveSpeed || 0)) * 100) / 100,
      car: inCar,
      ct: inCar ? P.car.type : null,
      cc: inCar ? (P.car.color >>> 0) : 0,
      st: P.state || 'alive',
      wn: (GAME.police ? (GAME.police.wanted | 0) : 0)
    };
  }
  function sendNow(force) {
    if (!ws || ws.readyState !== 1 || !GAME.started) return;
    var st = buildState();
    var key = st.car + '|' + st.ct + '|' + st.cc;
    if (!force && key === lastSentKey && sendT > 0) return;
    lastSentKey = key;
    try { ws.send(JSON.stringify(st)); } catch (e) { }
  }

  // ---------- avatares remotos ----------
  function makeLabel(name) {
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    var x = cv.getContext('2d');
    x.fillStyle = 'rgba(10,4,20,0.62)';
    if (x.roundRect) { x.beginPath(); x.roundRect(8, 8, 240, 48, 12); x.fill(); }
    else x.fillRect(8, 8, 240, 48);
    x.strokeStyle = 'rgba(255,105,180,0.85)'; x.lineWidth = 3;
    if (x.roundRect) { x.beginPath(); x.roundRect(8, 8, 240, 48, 12); x.stroke(); }
    x.font = 'bold 30px "Segoe UI", Arial, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffffff';
    x.fillText(String(name).slice(0, 16), 128, 34);
    var tex = new THREE.CanvasTexture(cv);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    var sp = new THREE.Sprite(mat);
    sp.scale.set(2.6, 0.65, 1);
    sp.renderOrder = 999;
    GAME.scene.add(sp);
    return sp;
  }
  function addPeer(id, name, slot) {
    if (!id || peers[id]) return peers[id];
    var h = hashStr(id);
    var av = {
      id: id, name: cleanName(name), slot: slot | 0, snaps: [],
      ped: null, carObj: null, carMesh: null, carType: null, carColor: 0,
      label: null, walkPhase: Math.random() * 6
    };
    var mesh = GAME.peds.buildPedMesh({
      look: {
        shirt: SHIRTS[h % SHIRTS.length], pants: 0x2a2a34,
        skin: SKINS[(h >> 3) % SKINS.length], hair: 'crew', hairCol: 0x1c1a18
      }
    });
    mesh.rotation.order = 'YXZ';
    mesh.visible = false;
    GAME.scene.add(mesh);
    av.ped = mesh;
    av.label = makeLabel(av.name);
    av.label.visible = false;
    peers[id] = av;
    return av;
  }
  function destroyCar(av) {
    if (av.carObj && GAME.vehicles && GAME.vehicles.removeCar) {
      try { GAME.vehicles.removeCar(av.carObj); } catch (e) { }
    } else if (av.carMesh && GAME.scene) {
      GAME.scene.remove(av.carMesh);
      if (typeof disposeTree === 'function') disposeTree(av.carMesh);
    }
    av.carObj = null; av.carMesh = null; av.carType = null;
  }
  function removePeer(id) {
    var av = peers[id];
    if (!av) return;
    destroyCar(av);
    if (av.ped) { GAME.scene.remove(av.ped); if (typeof disposeTree === 'function') disposeTree(av.ped); }
    if (av.label) {
      GAME.scene.remove(av.label);
      if (av.label.material) {
        if (av.label.material.map) av.label.material.map.dispose();
        av.label.material.dispose();
      }
    }
    delete peers[id];
  }
  function ensureCar(av, ct, cc, snap) {
    if (av.carMesh && av.carType === ct && av.carColor === cc) return;
    destroyCar(av);
    var car = null;
    try {
      car = GAME.vehicles.spawnCar(ct || 'sedan', snap.x, snap.z, snap.h, { color: cc >>> 0 });
    } catch (e) { car = null; }
    if (!car) return;
    // fantasma: fora do tráfego/colisão locais — só o mesh, dirigido pelo snapshot
    var i = GAME.world.cars.indexOf(car);
    if (i >= 0) GAME.world.cars.splice(i, 1);
    car.occupied = 'remote-mp';
    av.carObj = car; av.carMesh = car.mesh; av.carType = car.type; av.carColor = car.color >>> 0;
    av.carMesh.position.set(snap.x, snap.y, snap.z);
    av.carMesh.rotation.y = snap.h;
  }
  function sampleAt(av, when) {
    var snaps = av.snaps;
    if (!snaps.length) return null;
    var last = snaps[snaps.length - 1];
    if (when <= snaps[0].rt) return snaps[0];
    if (when >= last.rt) return last;
    for (var i = snaps.length - 1; i > 0; i--) {
      var b = snaps[i], a = snaps[i - 1];
      if (when >= a.rt && when <= b.rt) {
        if (Math.abs(b.x - a.x) > 40 || Math.abs(b.z - a.z) > 40) return b; // teleporte: não desliza
        var k = b.rt > a.rt ? (when - a.rt) / (b.rt - a.rt) : 1;
        return {
          x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k,
          h: U.angleLerp(a.h, b.h, k), sp: b.sp, car: b.car, ct: b.ct, cc: b.cc, wn: b.wn || 0, st: b.st || a.st || 'alive'
        };
      }
    }
    return last;
  }
  function updateRemotes(dt) {
    var now = performance.now() - INTERP_DELAY * 1000;
    for (var id in peers) {
      var av = peers[id];
      var s = sampleAt(av, now);
      if (!s) {
        if (av.ped) av.ped.visible = false;
        if (av.carMesh) av.carMesh.visible = false;
        if (av.label) av.label.visible = false;
        continue;
      }
      var showName = true;
      if (s.car) {
        ensureCar(av, s.ct, s.cc, s);
        if (av.ped) av.ped.visible = false;
        if (av.carMesh) {
          av.carMesh.visible = true;
          av.carMesh.position.set(s.x, s.y, s.z);
          av.carMesh.rotation.y = s.h;
        }
        if (av.label) {
          av.label.visible = showName;
          av.label.position.set(s.x, s.y + 2.0, s.z);
        }
      } else {
        if (av.carMesh) av.carMesh.visible = false;
        if (av.ped) {
          av.ped.visible = true;
          var fallen = !!(s.st && s.st !== 'alive');   // morto/preso: o corpo cai
          av.ped.position.set(s.x, s.y + (fallen ? 0.35 : 0), s.z);
          av.ped.rotation.y = s.h;
          av.ped.rotation.x = fallen ? Math.PI / 2 : 0;
          var j = av.ped.userData.joints;
          if (j && fallen) {
            j.legL.rotation.x = j.legR.rotation.x = j.armL.rotation.x = j.armR.rotation.x = 0;
          }
          if (j && !fallen) {
            av.walkPhase += dt * Math.abs(s.sp) * 2.2;
            var swing = Math.sin(av.walkPhase) * Math.min(1, Math.abs(s.sp) / 4) * 0.65;
            j.legL.rotation.x = swing; j.legR.rotation.x = -swing;
            j.armL.rotation.x = -swing * 0.8; j.armR.rotation.x = swing * 0.8;
          }
        }
        if (av.label) {
          av.label.visible = showName;
          av.label.position.set(s.x, s.y + 2.1, s.z);
        }
      }
    }
  }

  function update(dt) {
    updateRemotes(dt);
    pollMission();
    heatT -= dt;
    if (heatT <= 0) { heatT = 0.5; applyGroupHeat(); }
    if (!active || !ws || ws.readyState !== 1 || !GAME.started) return;
    sendT -= dt;
    if (sendT <= 0) { sendNow(false); sendT = 0.1; }
    else {
      // troca de carro entra na hora, sem esperar o relógio de 10 Hz
      var P = GAME.player;
      var key = (P.inCar && P.car) ? P.car.type + '|' + (P.car.color >>> 0) : '';
      if (key && lastSentKey.indexOf(key) < 0) sendNow(true);
    }
  }

  // ---------- lobby (tela inicial) ----------
  function init() {
    var box = $('mp-lobby');
    if (!box) return;
    var nameEl = $('mp-name'), codeEl = $('mp-code');
    try {
      var savedName = localStorage.getItem('nm_mp_name');
      if (savedName && nameEl) nameEl.value = savedName;
    } catch (e) { }
    // o lobby mora dentro da tela inicial, cujo clique COMEÇA o jogo: nada aqui
    // pode vazar para esse clique/Enter (hud.js titlePress / main.js onKeyDown).
    box.addEventListener('click', function (e) { e.stopPropagation(); });
    box.addEventListener('touchend', function (e) { e.stopPropagation(); e.preventDefault(); }, { passive: false });
    box.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.code === 'Enter') {
        e.preventDefault();
        if (document.activeElement === codeEl) connect(codeEl ? codeEl.value : '');
        else if (document.activeElement === nameEl && roomCode) connect(roomCode);
        else if (document.activeElement === $('mp-server')) saveServer();
      }
    }, true);
    var create = $('mp-create'), join = $('mp-join');
    if (create) create.addEventListener('click', function (e) {
      e.stopPropagation();
      var c = genCode();
      if (codeEl) codeEl.value = c;
      connect(c);
    });
    if (join) join.addEventListener('click', function (e) {
      e.stopPropagation();
      connect(codeEl ? codeEl.value : '');
    });
    if (nameEl) nameEl.addEventListener('change', function () {
      try { localStorage.setItem('nm_mp_name', cleanName(nameEl.value)); } catch (err) { }
    });
    // servidor da sala (no APK não há como editar a URL: o endereço do PC na
    // LAN vai aqui e fica em nm_mp_server; vazio volta ao padrão)
    var serverEl = $('mp-server');
    function saveServer() {
      var v = serverEl ? serverEl.value.trim().replace(/\/+$/, '') : '';
      try {
        if (!v) localStorage.removeItem('nm_mp_server');
        else if (/^wss?:\/\//i.test(v)) localStorage.setItem('nm_mp_server', v);
        else { setStatus('Servidor precisa começar com ws:// ou wss:// (ex.: ws://192.168.0.10:8787).', true); return; }
      } catch (err) { }
      setStatus(v ? 'Servidor salvo: ' + v + ' — crie ou entre na sala.' : 'Servidor limpo: usando o padrão (PC local / mesmo host).');
    }
    var serverBtn = $('mp-server-save');
    if (serverBtn) serverBtn.addEventListener('click', function (e) { e.stopPropagation(); saveServer(); });
    try {
      var savedServer = localStorage.getItem('nm_mp_server');
      if (savedServer && serverEl) serverEl.value = savedServer;
    } catch (err) { }
    window.addEventListener('keydown', chatKeys, true);
  }

  return {
    init: init,
    update: update,
    connect: connect,
    disconnect: disconnect,
    shot: emitShot,
    punch: emitPunch,
    missionEnded: missionEnded,
    lastMission: function () { return lastMissionRec; },
    sendChat: sendChat,
    lastChat: function () { return lastChatRec; },
    lastShot: function () { return lastShotRec; },
    phrases: PHRASES.slice(),
    // teste/reconexão manual: derruba o socket e já tenta de novo (o caminho
    // de produção é o mesmo, disparado pelo onclose com backoff)
    reconnectNow: function () {
      if (!roomCode || manualClose) return false;
      retryStep = 0;
      closeSocket();
      active = false;
      connect(roomCode, true);
      return true;
    },
    get active() { return active; },
    get id() { return myId; },
    get slot() { return mySlot; },
    get seed() { return seedVal; },
    get code() { return roomCode; },
    get name() { return myName; },
    // API de teste (test/mp-ghost.js): quem está na sala e onde o fantasma está
    peerList: function () {
      return Object.keys(peers).map(function (id) {
        var av = peers[id];
        var s = av.snaps.length ? av.snaps[av.snaps.length - 1] : null;
        return {
          id: id, name: av.name, slot: av.slot,
          x: s ? s.x : null, z: s ? s.z : null, inCar: s ? s.car : false,
          st: s ? (s.st || 'alive') : 'alive', wn: s ? (s.wn || 0) : 0,
          carType: s ? s.ct : null, hasPed: !!av.ped, hasCar: !!av.carMesh
        };
      });
    }
  };
})();
