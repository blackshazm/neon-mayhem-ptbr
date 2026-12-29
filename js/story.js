// The story: one road through Costa Rosa, walked in order.
//
// Every marked job used to be open from the first minute, in any order, as
// often as you liked: four of anything (or every stunt jump) opened the
// bridges, and HIGH TIDE — Rico's last stand — could be the first real job
// you took, and the tenth time you killed him. Now the jobs that tell the
// story are a chain. One ring is out at a time, each is played once, and
// what it changes in the town (whose streets, the bridges, Rico's price on
// you) follows where the chain has got to. The rest of the work — races,
// odd jobs, a rampage, the regatta — is side work: it opens as the story
// gets to it and can be run as often as you like for a better time.
//
// Where the story stands is its own record (GAME.prefs.story), not the
// table of best times it used to be read from. A save from before the
// chain is walked along it once: whatever it had already done counts.
GAME.story = (function () {
  // In the order it is played. Each is a mission def's id (missions.js),
  // but for 'arrival' (prologue.js: the flight in and the ride with Teo)
  // and 'heist' (heist.js: the Savings & Loan, four parts of its own), the
  // night calls (call1-3: a call to Lola's own line, after dark — below) and
  // 'afterhours' (strangers.js: Lola, the lighthouse and the sunset, and the
  // credits after it).
  var CHAIN = [
    // ACT I — THE STRIP
    'arrival', 'courier2', 'race0', 'rampage0', 'courier1', 'tide', 'call1',
    // ACT II — THE HARBOUR
    'rampage1', 'hit0', 'hit1', 'vega', 'villa', 'call2',
    // ACT III — ISLA VERDE
    'race3', 'courier3', 'rampage3', 'heist', 'rat', 'call3', 'hit2', 'afterhours'
  ];
  // (the chain as it was before the calls and AFTER HOURS: a save holds its
  // place in it as a number, so one from then is read along this one)
  var OLD = ['arrival', 'courier2', 'race0', 'rampage0', 'courier1', 'tide', 'rampage1', 'hit0', 'hit1', 'vega', 'villa',
    'race3', 'courier3', 'rampage3', 'heist', 'rat', 'hit2'];
  var ACTS = [{ name: 'A ORLA', from: 'arrival' }, { name: 'O PORTO', from: 'rampage1' }, { name: 'ISLA VERDE', from: 'race3' }];
  var NAMES = { arrival: 'A ÚLTIMA CADEIRA', heist: 'O GRANDE GOLPE', call1: 'FORA DO REGISTRO', call2: 'O ALFINETE NO MAPA', call3: 'CHAMANDO ATÉ CAIR', afterhours: 'FORA DO HORÁRIO' };
  // Side work, and the story step that opens each: a job somebody hands you
  // once the town knows your name, not before.
  var SIDE = {
    race2: 'race0',       // DOWNTOWN DASH — the racers want a rematch
    rampage2: 'rampage0', // UPTOWN HAVOC
    courier0: 'courier1', // HOT PLATES
    race1: 'rampage1',    // HARBOUR LOOP — once the harbour has heard of you
    boat0: 'hit1',        // BAY REGATTA — the harbour is the Señora's
    boat1: 'hit1',        // CONTRABAND
    race4: 'villa',       // MIRADOR RUN — over the bridges
    hit3: 'afterhours'    // LEFTOVERS — Rico's loyalists, after the story (its ring is at the
                          // lock-up, where Lola waits for AFTER HOURS: not out until she has gone)
  };
  // what Lola pages when the next of them is ready for you: who wants you,
  // and where (the ring is on the map by then)
  var CALLS = {
    courier2: 'Lola, no depósito. Os bares da praia precisam de suprimentos — o anel está no seu mapa. Depois a arrecadação vem pra mim.',
    race0: 'Os corredores da orla se encontram hoje à noite. O Teo anotou seu nome — o anel está na orla. Vença.',
    rampage0: 'Alguém tá vendendo na orla da Señora sem pedir permissão. O ponto está no seu mapa. Faça uma bagunça que eles não esqueçam.',
    courier1: 'Envelopes pra entregar. O anel está no seu mapa. Não abra e não se atrase.',
    tide: 'Sábado no Neon Tide, e a Señora quer você na porta. O Teo tá atrasado. O anel está na boate.',
    rampage1: 'As equipes do Rico entraram nos nossos depósitos no porto ontem à noite. A Señora quer eles de volta. O anel está no seu mapa.',
    hit0: 'O cobrador do Rico tá fazendo a ronda na nossa orla. A Señora quer ele fora do negócio — o anel está no seu mapa.',
    hit1: 'Um contador dos Salazar tá fugindo da cidade com os livros do Rico. A Señora quer esse livro. O anel está no seu mapa.',
    vega: 'É sexta. O Manny paga o vereador no Lucky Gull hoje à noite. Leve uma câmera — o anel está no pé do píer.',
    villa: 'A Señora diz que é hora. Villa Salazar, lá em Las Colinas. O anel está na estrada logo abaixo.',
    race3: 'Você tá na Isla Verde agora. Os ricos da ilha correm nas curvas da Alta Verde — vença, e a ilha vai saber seu nome.',
    courier3: 'A fábrica de sorvete em Puerto Dorado move a mercadoria do Rico. A Señora quer que passe a mover a nossa. O anel está no seu mapa.',
    rampage3: 'O tenente do Rico domina Puerto Dorado. A Señora quer a cidade sacudida até ele cair fora.',
    heist: 'A Señora tem algo maior que um anel no mapa. Ligue pra mim — O GRANDE GOLPE.',
    rat: 'A Señora quer você no depósito. Agora. É sobre o banco.',
    // (the Señora pages nobody — that is what Lola is for — but for this)
    hit2: ['CELESTE', 'Isso termina hoje, garoto. O Rico corre para a marina na maré alta. O anel está no seu mapa.'],
    // the night calls: hers to ask for, yours to make (and the last of them
    // the Señora's, because after the docks Lola won't)
    call1: function () { return 'Ligue pra mim hoje à noite, quando escurecer. Na minha linha — não na central. (' + lKey() + ')'; },
    call2: function () { return 'Antes de atravessar as pontes — ligue pra mim hoje à noite. Tarde. Na minha linha. (' + lKey() + ')'; },
    call3: function () { return ['CELESTE', 'O Rico zarpa às seis amanhã, com a maré. Hoje à noite, ligue para a Lola. Ela não vai ligar pra você — não depois dos cais. (' + lKey() + ')']; },
    afterhours: 'Amanhã saio da central das uma às cinco. Do lado de fora do depósito. Traga um carro — um carro bom.'
  };
  // (and the last of it, after the lighthouse and the credits: what is left)
  var AFTER = 'Obrigado pelo farol. Era a última coisa — a cidade é sua. Um dos capangas que sobraram do Rico ainda anda por aí como se dono fosse — tem um anel no depósito quando quiser ele. Quer repetir alguma missão da história: ligue pra mim, REPETIR. E alguém me contou de fitas escondidas pela cidade…';
  var enabled = true;
  var callT = -1, called = null, backT = -1;
  // how she is reached, said the way this player reaches her
  function lKey() {
    if (GAME.isTouch) return 'o botão 📟';
    if (GAME.controls && GAME.controls.usingPad && GAME.controls.usingPad()) return 'PERGUNTAR À LOLA na tela de pausa';
    return GAME.controls ? GAME.controls.label('KeyL') : 'L';
  }

  function bests() { return GAME.bests || {}; }
  function anyBest() { for (var k in bests()) return true; return false; }
  function heistStep() { return (GAME.prefs && GAME.prefs.heist && GAME.prefs.heist.step) || 0; }
  // the record from before there was a chain: a best on file was a job done
  function didBefore(id) {
    if (id === 'heist') return heistStep() >= 4;
    if (id === 'arrival') return true;            // an old save is already in town
    // (a call from before there were calls: made, if what came after it was)
    if (isCall(id)) return didBefore(CHAIN[index(id) + 1]);
    if (id === 'afterhours') return false;
    return bests()[id] !== undefined;
  }
  // and the bridges as the old rule had them: four marked jobs, or every jump
  function oldBridges() {
    var n = 0, M = GAME.missions, b = bests();
    if (M) M.DEFS.forEach(function (d) { if (!d.isNew && b[d.id] !== undefined) n++; });
    var st = GAME.prefs && GAME.prefs.stunts;
    return n >= 4 || !!(st && st.rewarded) || !!(GAME.stunts && GAME.stunts.complete);
  }
  // ...and the rest of what a save from before the chain can hold that is
  // not a mission best: jumps found, tapes, favours done, a home, a car in
  // the garage, a business. Somebody with any of that has been in town a
  // while — not off the plane, and not on a first day with it all shut.
  function some(o) {
    if (!o) return false;
    if (Array.isArray(o)) return o.length > 0;
    for (var k in o) if (o[k]) return true;
    return false;
  }
  function playedBefore(pr) {
    var st = pr.stunts || {};
    return some(st.found) || some(st.isla) || !!st.rewarded || some(pr.strangers) || some(pr.safehouses) ||
      some(pr.garage) || some(pr.tapes && pr.tapes.got) || some(pr.business && pr.business.owned);
  }
  function migrate() {
    var s = { step: 0, v: 2 }, pr = GAME.prefs || {};
    if (anyBest() || pr.storyIntro || heistStep() > 0 || playedBefore(pr)) {
      s.legacy = true;
      // Rico already went down on his marina: all that is left is the
      // evening off with Lola (AFTER HOURS), and the credits
      if (bests().hit2 !== undefined) s.step = index('afterhours');
      else while (s.step < CHAIN.length && didBefore(CHAIN[s.step])) s.step++;
    }
    // and bridges that were open stay open, whatever else the save had done:
    // nobody is shut out of a place they have already been
    if (oldBridges()) s.bridges = true;
    return s;
  }
  function state() {
    GAME.prefs = GAME.prefs || {};
    if (!GAME.prefs.story) GAME.prefs.story = migrate();
    var s = GAME.prefs.story;
    if (!s.v) restep(s);
    return s;
  }
  // A save from before the night calls had its place as a number along the
  // old chain: the same job, along this one. One just past a job that a call
  // now follows is put on the call (you have just come from the Tide, the
  // villa or the docks); a finished story has AFTER HOURS still to come.
  function restep(s) {
    var n = typeof s.step === 'number' ? s.step : 0;
    if (n >= OLD.length) s.step = index('afterhours');
    else {
      var i = index(OLD[n]);
      if (i > 0 && isCall(CHAIN[i - 1])) i--;
      s.step = Math.max(0, i);
    }
    s.v = 2;
  }

  function index(id) { return CHAIN.indexOf(id); }
  function next() { var s = state(); return s.step < CHAIN.length ? CHAIN[s.step] : null; }
  function complete() { return state().step >= CHAIN.length; }
  // done in the story. With the chain switched off (the regression suite plays
  // the jobs as they were), a job is done when it has a best on file.
  function passed(id) {
    if (!enabled) return id === 'heist' ? heistStep() >= 4 : id === 'arrival' || bests()[id] !== undefined;
    var i = index(id);
    return i >= 0 && i < state().step;
  }
  function isStory(id) { return index(id) >= 0; }
  function isCall(id) { return /^call\d$/.test(id || ''); }
  // The first day: from the plane until BEACH RUN is delivered, the city
  // keeps its side business to itself, so the way in is one road. No street
  // happenings (streetlife.js), no strangers, no cheats, every door shut
  // (shops.js) and the respray, no side jobs, shifts, jumps, tapes, export
  // or toy race, nothing lying about to pick up, and no front pages. It all
  // comes out the moment the first delivery is in. (A save from before the
  // chain has had its first day: its BEACH RUN may still be to run, but its
  // homes, shops and the rest stay open.)
  function firstDay() { return enabled && !passed('courier2') && !state().legacy; }
  // ...and what is said to anything tried meanwhile: Teo's ride, then
  // nothing in particular until Lola has said hello, then her first job
  function holdText() {
    if (!passed('arrival')) return 'Ainda não — o Teo tá esperando o carro dele.';
    if (GAME.lola && GAME.lola.known && !GAME.lola.known()) return 'Ainda não.';
    return 'Ainda não — primeiro VOLTA DA PRAIA. O anel dourado no seu mapa.';
  }
  // whether a mission's ring is out: the story's next one, or side work it
  // has opened (and any side job you had already run before the chain came)
  function available(d) {
    if (!enabled) return !d.isNew;
    if (isStory(d.id)) return next() === d.id;
    if (firstDay()) return false;
    var from = SIDE[d.id];
    return !from || passed(from) || bests()[d.id] !== undefined;
  }
  function sideFrom(id) { return SIDE[id] || null; }
  function bridgesOpen() { return enabled ? passed('vega') || !!state().bridges : oldBridges(); }
  function actOf(id) {
    var i = index(id), a = 0;
    for (var k = 0; k < ACTS.length; k++) if (i >= index(ACTS[k].from)) a = k;
    return a;
  }

  // ---------- the night calls ----------
  // Three times the story waits on a call: after the Neon Tide, before the
  // bridges, and the night before high tide. No ring on the map — Lola asks
  // you to call her own line, not the switchboard, once it is dark (seven at
  // night to five in the morning, the hours her hello calls late; any time
  // with the clock pinned), and calling her then (L, her 📟, ASK LOLA) is the
  // call: a scene on the phone, and the story goes on. The third time she
  // does not pick up — it rings out, and a little later she pages to say
  // sorry, call back.
  function hourNow() { return ((((GAME.dayPhase || 0) % 1) + 1) % 1) * 24; }
  function dark() {
    if (GAME.timeMode && GAME.timeMode !== 'auto') return true;
    var h = hourNow();
    return h >= 19 || h < 5;
  }
  // nothing else on: a job, the law, a scene, a card
  function free() {
    var P = GAME.player;
    return !!GAME.started && !GAME.sceneOpen && !GAME.shareOpen && !(GAME.missions && GAME.missions.active) &&
      !(GAME.onJob && GAME.onJob()) && !!P && P.state === 'alive' && !(GAME.police && GAME.police.wanted > 0) && !(GAME.credits && GAME.credits.active);
  }
  function ringing() { var n = next(); return enabled && isCall(n) && dark() && free() ? n : null; }
  function me() { return GAME.cast ? GAME.cast.first('you') : 'Danny'; }
  var NIGHT = {
    // after the Neon Tide: the first time anybody called her back
    call1: function () { return [
      ['lola', 'Você ligou.', 'surprised'],
      ['you', 'Você mandou.', 'warm'],
      ['lola', 'Eu digo muita coisa pra muita gente. Quase ninguém liga.', 'warm'],
      ['lola', 'Esta não é a central. Ninguém registra esta linha. A Señora tem uma regra sobre os telefones dela — ninguém tem tratamento especial.', 'neutral'],
      ['you', 'É disso que se trata?', 'smug'],
      ['lola', 'É eu não conseguindo dormir.', 'shy'],
      ['lola', 'Eu tinha dezenove anos quando entrei no Tide procurando trabalho. Ela me colocou no telefone atrás do balcão, e eu nunca mais saí de lá.', 'sad'],
      ['lola', 'Todo pager desta cidade passa por mim. Ninguém nunca liga de volta.', 'sad'],
      ['you', 'Alguém acabou de ligar.', 'warm'],
      ['lola', '…Vai dormir, ' + me() + '.', 'shy']]; },
    // before the bridges: the pin on her map
    call2: function () { return [
      ['lola', 'Você vai atravessar amanhã.', 'worried'],
      ['you', 'É o trabalho.', 'neutral'],
      ['lola', 'Nunca fui. Mandei tanta gente atravessar essa água, e nunca atravessei.', 'sad'],
      ['you', 'Nunca?', 'surprised'],
      ['lola', 'Não dirijo. Não ri. A garota que manda todo carro de Costa Rosa pra algum lugar nunca dirigiu um.', 'shy'],
      ['you', 'Eu levo você. Quando isso acabar.', 'warm'],
      ['lola', 'Tem um farol na ponta sudoeste da ilha. Anos que eu tenho um alfinete fincado nele no meu mapa. Não significa nada. Eu só gosto do alfinete.', 'warm'],
      ['you', 'Então é lá.', 'happy'],
      ['lola', 'Volte da ilha, ' + me() + '. Isso não é pedido.', 'worried']]; },
    // the night before high tide, after the docks
    call3: function () { return [
      ['lola', 'Não atendi. Desculpa.', 'sad'],
      ['you', 'Eu vigiei os seus cais.', 'sad'],
      ['lola', 'Sei. Te vi vigiando eles pela janela. Nunca quis tanto que alguém não encontrasse nada.', 'sad'],
      ['lola', 'O Teo me ensinou a jogar cartas. Sabia? Ele me deixou ganhar um ano antes de eu perceber.', 'warm'],
      ['you', 'Ele disse uma coisa. No fim.', 'sad'],
      ['lola', 'O quê?', 'worried'],
      ['you', 'Que você estava a fim de mim. Desde os bares da praia.', 'shy'],
      ['lola', '…Ele sempre falou demais mesmo.', 'shy'],
      ['lola', 'Seis horas. O barco do Rico. Volte da marina — e depois venha me encontrar.', 'warm']]; }
  };
  // with the scenes switched off, the call is her last word, on the pager
  var NIGHT_PAGE = {
    call1: 'Esta linha não é a central — ninguém registra. Ninguém nunca liga de volta, você sabe. Você ligou. …Vai dormir.',
    call2: 'Nunca atravessei essa água. Tem um farol na ilha onde eu tenho um alfinete fincado há anos. Volte da ilha. Isso não é pedido.',
    call3: 'Eu te vi vigiar os meus cais. Volte da marina amanhã — e depois venha me encontrar.'
  };
  // Calling her when a call is what the story is waiting on: true if it was
  // that (the call, or her line ringing out), false for her menu as usual
  function ring() {
    var id = ringing();
    if (!id) return false;
    var s = state();
    if (id === 'call3' && !s.back) {
      if (!s.rang && GAME.track) GAME.track('story-started-call3', 'História iniciada: ' + NAMES.call3);
      s.rang = (s.rang || 0) + 1;
      if (GAME.audio && GAME.audio.pagerBeep) GAME.audio.pagerBeep();
      GAME.hud.message(s.rang > 1 ? 'Nada ainda. O telefone dela toca até parar.' : 'O telefone dela toca e toca. Ninguém atende.', 3.5);
      if (backT < 0) backT = 25;
      if (GAME.save) GAME.save();
      return true;
    }
    if (GAME.track && id !== 'call3') GAME.track('story-started-' + id, 'História iniciada: ' + NAMES[id]);
    var ok = GAME.scenes && GAME.scenes.play({ id: 'night-' + id, shots: [{ set: null, lines: NIGHT[id]() }] }, function () { advance(id); });
    if (!ok) {
      if (GAME.hud && GAME.hud.pager) GAME.hud.pager('LOLA', NIGHT_PAGE[id], 9);
      advance(id);
    }
    return true;
  }
  // what she says about it from the switchboard, in the daytime (lola.js)
  function callHint() {
    var n = next();
    if (!isCall(n)) return '';
    if (dark()) {
      if (GAME.police && GAME.police.wanted > 0) return 'Despiste a polícia primeiro. Depois ligue pra mim — na minha linha, não nesta.';
      return 'Já escureceu. Ligue pra mim — na minha linha, não nesta. (' + lKey() + ', quando terminar aqui.)';
    }
    var h = hourNow(), mins = Math.max(1, Math.ceil((19 - h) * (GAME.DAY_SECONDS || 720) / 24 / 60));
    var when = 'Escurece por volta das sete — daqui a ' + (mins === 1 ? 'um minuto' : 'uns ' + mins + ' minutos') + '.';
    if (n === 'call3') return 'O Rico zarpa na maré de amanhã, às seis. Hoje à noite… ligue, se quiser. Não sei se atendo. ' + when;
    return 'Hoje à noite, quando escurecer — ligue pra mim. Na minha linha, não na central. ' + when + ' Tem muita coisa na cidade pra te ocupar até lá.';
  }
  // the third call's ring-out: a little later, she pages to say sorry
  function stepCalls(dt) {
    var n = next(), s = state();
    if (n !== 'call3' || !s.rang || s.back) { backT = -1; return; }
    if (backT < 0) backT = 25;
    if (!free() || GAME.lolaOpen || GAME.paused) return;
    backT -= dt;
    if (backT > 0) return;
    backT = -1;
    s.back = true;
    if (GAME.hud && GAME.hud.pager) GAME.hud.pager('LOLA', '…Desculpa. Vi que era você. Ligue de volta. (' + lKey() + ')', 9);
    if (GAME.save) GAME.save();
  }
  // and once it is dark, if the call has not been made: a word to say so
  // (once per call — and after a reload too, when her first page is gone)
  function nudge() {
    var n = next(), s = state();
    if (!isCall(n) || s.nudged === n || !dark() || !free() || GAME.lolaOpen || GAME.paused || callT >= 0) return;
    s.nudged = n;
    if (n === 'call3') GAME.hud.message('Já escureceu. Ligue para a Lola — ' + lKey() + '.', 4);
    else if (GAME.hud && GAME.hud.pager) GAME.hud.pager('LOLA', 'Já escureceu. Ligue pra mim. (' + lKey() + ')', 7);
  }

  // A story job done: the chain moves on — past anything an old save had
  // already done out of order — and the next one is called in a moment.
  function advance(id) {
    if (!enabled || next() !== id) return false;
    var s = state();
    s.step++;
    if (s.legacy) while (s.step < CHAIN.length && didBefore(CHAIN[s.step])) s.step++;
    if (GAME.track) GAME.track('story-' + id, 'História concluída: ' + GAME.story.name(id));
    // what the step opened: side work, named once
    var opened = [];
    for (var k in SIDE) if (SIDE[k] === id && bests()[k] === undefined) opened.push(k);
    var M = GAME.missions, names = opened.map(function (k) {
      var d = M && M.DEFS.filter(function (x) { return x.id === k; })[0];
      return d ? d.name : k;
    });
    if (names.length) s.newSide = names;
    callT = 2.5; called = null;
    if (GAME.save) GAME.save();
    return true;
  }

  // Lola's call for whatever is next, once the screen is clear: after the
  // result card, any scene, and the job itself
  function update(dt) {
    if (!enabled || !GAME.started) return;
    stepCalls(dt);
    nudge();
    if (callT < 0) return;
    if (GAME.shareOpen || GAME.sceneOpen || GAME.lolaOpen || GAME.paused) return;
    if ((GAME.missions && GAME.missions.active) || (GAME.onJob && GAME.onJob())) return;
    if (GAME.player.state !== 'alive') return;
    callT -= dt;
    if (callT > 0) return;
    callT = -1;
    var s = state(), n = next();
    if (s.newSide && s.newSide.length) {
      GAME.hud.message('Novos no seu mapa: ' + s.newSide.join(', ') + ' — trabalhos avulsos, faça quantas vezes quiser.', 5);
      s.newSide = null;
    }
    // (the big score is begun from her menu: once it is, she has called)
    if (n === 'heist' && GAME.heist && (GAME.heist.busy || GAME.heist.step > 0)) called = n;
    if (n && CALLS[n] && called !== n) {
      called = n;
      var c = typeof CALLS[n] === 'function' ? CALLS[n]() : CALLS[n], from = Array.isArray(c) ? c[0] : 'LOLA', text = Array.isArray(c) ? c[1] : c;
      if (GAME.hud && GAME.hud.pager) GAME.hud.pager(from, text, 9);
      // (dark already: that was the word to call, there is no other)
      if (isCall(n) && dark()) s.nudged = n;
    } else if (!n && called !== 'after') {
      called = 'after';
      if (GAME.hud && GAME.hud.pager) GAME.hud.pager('LOLA', AFTER, 10);
    }
    if (GAME.save) GAME.save();
  }

  return {
    CHAIN: CHAIN,
    get enabled() { return enabled; },
    set enabled(v) { enabled = !!v; },
    next: next,
    get complete() { return complete(); },
    passed: passed,
    firstDay: firstDay,
    holdText: holdText,
    isStory: isStory,
    available: available,
    sideFrom: sideFrom,
    bridgesOpen: bridgesOpen,
    advance: advance,
    update: update,
    index: index,
    actOf: actOf,
    actName: function (id) { return ACTS[actOf(id)].name; },
    name: function (id) {
      if (NAMES[id]) return NAMES[id];
      var M = GAME.missions, d = M && M.DEFS.filter(function (x) { return x.id === id; })[0];
      return d ? d.name : id;
    },
    call: function (id) { var c = typeof CALLS[id] === 'function' ? CALLS[id]() : CALLS[id]; return Array.isArray(c) ? c[1] : c || ''; },
    // the night calls
    isCall: isCall,
    get dark() { return dark(); },
    get ringing() { return ringing(); },
    ring: ring,
    callHint: callHint,
    get rangOut() { var s = state(); return { rang: s.rang || 0, back: !!s.back }; },
    // somebody else has called you about this one already (guide.js)
    hush: function (id) { called = id; },
    // how far along, for the pause screen and Lola's tally
    get step() { return Math.min(state().step, CHAIN.length); },
    // headless: put the story at a step (an index or a chain id)
    set step(v) { var s = state(); s.step = typeof v === 'string' ? Math.max(0, index(v)) : Math.max(0, Math.min(CHAIN.length, v | 0)); callT = -1; s.rang = 0; s.back = false; s.nudged = null; backT = -1; },
    get total() { return CHAIN.length; },
    get legacy() { return !!state().legacy; },
    // the record as an old save would be walked into it (headless)
    testMigrate: function () { return migrate(); },
    // (and a place on the old chain, read along this one)
    testRestep: function (n) { var s = { step: n }; restep(s); return CHAIN[s.step] || null; }
  };
})();
// (the same question, from anywhere, story or no story)
GAME.firstDay = function () { return !!(GAME.story && GAME.story.firstDay()); };
