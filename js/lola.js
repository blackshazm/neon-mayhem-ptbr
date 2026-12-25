// Lola, as the voice in your ear and not only the one with work for you.
// She runs the Señora's phones — Celeste Navarro's — from a switchboard in
// the lock-up on the harbour road: every page is hers, and so is the answer
// when you ask what something is, where it is, or what to do next.
//
// The first time something happens that the game never explains — a cassette
// picked up off the pavement, a ramp that pays, a star, a boat — nobody said
// what it was or why it mattered. Now Lola pages it, once: the first tape,
// the first jump, the first star, the first time in each kind of vehicle, the
// first shift on offer, the first night in hospital. Each line is said once
// for the life of the save, and TIPS on the pause screen turns them off for
// anybody who knows the town already.
//
// In the story you have never heard of her until she pages to say hello,
// out front of the Neon Tide (guide.js). Until then there is no Lola at all:
// no page from her (hud.js drops them), no tip (it waits, unsaid, for the
// first time after), no L, and no ASK LOLA or TIPS on the pause screen.
// (Busted on the way in from the airport, and she paged about it before you
// knew her name.)
GAME.lola = (function () {
  function K(code) { return GAME.controls ? GAME.controls.label(code) : code.replace(/^Key/, ''); }
  function onPad() { return !!(GAME.controls && GAME.controls.usingPad && GAME.controls.usingPad()); }
  function touch() { return !!GAME.isTouch; }
  // the lines, written as she talks; a function where it names a control
  var TIPS = {
    // (who is left, and their hours: strangers.js)
    strangers: function () {
      var S = GAME.strangers, left = S && S.hours ? S.hours() : [];
      var intro = 'Gente pela cidade com um favor pra pedir — um ? sobre a cabeça. Cada um tem seu horário, então se o ponto estiver vazio, volte depois. Ajude um e pronto: eles não vão precisar de você de novo.';
      if (!left.length) return intro + (S && S.done ? ' E não sobrou ninguém precisando de você — todos resolvidos.' : '');
      return intro + ' Ainda pra ajudar: ' + left.map(function (h) { return h.who.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }) + ', ' + h.text + (h.out ? ' (na rua agora)' : ''); }).join('; ') + '.';
    },
    tape: 'Essa é uma fita perdida. Um DJ pirata transmitia do fim do píer até fecharem ele, e as mixtapes dele se espalharam — trinta, nas duas ilhas. Cada uma paga; o radar brilha quando você chega perto. Ache todas e ele volta ao ar.',
    stunt: 'Salto de acrobacia único! Cada rampa da cidade paga na primeira vez que você passa — quanto mais rápido, melhor. Ache todas e vale o esforço.',
    islaJump: 'A Isla Verde tem seus próprios dez saltos, com uma contagem separada — e um prêmio próprio quando você passar por todos.',
    star: 'Você chamou a atenção da lei. Saia de vista e fique de baixa que a procuração baixa. Repintar o carro tira uma ou duas estrelas, e o sargento de plantão na delegacia faz o papel sumir — por um preço.',
    stars3: 'Três estrelas: agora eles conhecem seu rosto, pintura não engana. Quebre a linha de visão e fique de baixa, ou vá ver o sargento. Uma noite em casa também ajuda.',
    wasted: 'Você vai ficar bem. O hospital fica com seu dinheiro, mas suas armas sumiram. Se tiver um lugar seu, acorda lá, com tudo.',
    busted: 'Preso. Cobram uma multa e levam suas armas. Da próxima, perca as estrelas antes que te cerquem — parado ao lado de uma viatura, eles abrem o carro e te algemam.',
    boat: 'Um barco! Nenhuma viatura segue você na água — mas a patrulha do porto tem lanchas próprias. A baía também tem trabalho: procure os anéis perto dos píeres.',
    heli: function () { return touch() ? 'Agora você está voando. UP e DN sobem e descem. O teto é uns duzentos metros — e a lei te segue lá em cima com um helicóptero próprio.'
      : 'Agora você está voando. ' + K('Space') + ' sobe, ' + K('ShiftLeft') + ' desce. O teto é uns duzentos metros — e a lei te segue lá em cima com um helicóptero próprio.'; },
    plane: function () { return 'A pista fica naquela direção. Ganhe velocidade, puxe pra cima, e se tudo der errado, ' + (touch() ? 'EXIT' : K('KeyF')) + ' te tira de lá com um paraquedas.'; },
    swim: 'Nadando? Não dá pra segurar arma na água. Saia na areia, num píer, ou em qualquer lugar baixo pra agarrar.',
    respray: 'Pintura nova, recomeço — até duas estrelas vão embora com a tinta velha. De três pra cima eles conhecem seu rosto, e pintura não ajuda.',
    job: function () { return 'Esse veículo tem trabalho. ' + (touch() ? 'Aperte JOB' : 'Aperte ' + K('KeyJ')) + ' pra começar um turno — cada corrida paga, e cada nível pede um pouco mais de você.'; },
    shop: 'As lojas são de entrada direta: fique no tapete brilhante na porta. Armas, roupas, carros, um lugar pra morar — se tiver dinheiro.',
    home: 'Seu lugar. Durma pra pular oito horas e baixar o procurado, e se cair por perto você acorda aqui, não no hospital.',
    casino: 'O Lucky Gull. A roleta é honesta, mais ou menos, os cavalos correm nas telas à direita, e o bar te remenda. Gaste só o que pode perder.',
    derby: 'Gull Downs! Escolha um cavalo e uma aposta. As cotações estão no quadro: 4/1 paga quatro vezes a aposta mais o seu dinheiro de volta, e os azarões pagam alto porque quase sempre perdem. Depois é só ver a corrida.',
    wardrobe: 'Tudo que você tem fica pendurado aqui, e trocar é de graça. Compre algo na THREADS e aparece em todos os seus lugares.',
    robbery: 'Assaltando uma loja? Mantenha a arma nele e não pisque — o caixa esvazia enquanto você segurar. O alarme tocou no segundo em que ele levantou as mãos, então tenha uma saída.',
    business: 'Um negócio seu. O caixa enche ao longo do dia — três dias, não mais — e fica lá até você ir esvaziar no balcão. Demore demais e alguém de máscara esvazia pra você.',
    photo: function () { return 'Boa foto. Suas fotos ficam no álbum — ' + (touch() ? 'PAUSA' : 'Esc') + ', depois FOTOS — e você pode baixar as que gostar.'; }
  };

  function prefs() { GAME.prefs = GAME.prefs || {}; return GAME.prefs; }
  function seen() { var p = prefs(); return p.lolaSeen || (p.lolaSeen = {}); }
  function tipsOn() { return !prefs().tipsOff; }
  // whether she has said hello yet: always, outside the story; in it, from
  // her first page (and a save from before this was kept had her already
  // once it had her first job going, or anything past it)
  function known() {
    var pr = prefs(), S = GAME.story;
    if (pr.lolaMet || !S || !S.enabled) return true;
    return !!pr.guide || S.step > 1 || S.legacy;
  }
  function meet() {
    if (prefs().lolaMet) return;
    prefs().lolaMet = true;
    if (GAME.save) GAME.save();
  }

  // The first time `key` comes up: say it (if tips are on) and remember it
  // was said either way, so switching tips back on later does not bring a
  // backlog of everything that happened while they were off.
  function first(key) {
    var line = TIPS[key];
    if (!line || !known()) return false;   // (kept for after she has said hello)
    var s = seen();
    if (s[key]) return false;
    s[key] = true;
    if (GAME.save) GAME.save();
    if (!tipsOn() || !GAME.hud || !GAME.hud.pager) return false;
    GAME.hud.pager('LOLA', typeof line === 'function' ? line() : line);
    if (GAME.track) GAME.track('tip-' + key);
    return true;
  }
  function setTips(on) {
    prefs().tipsOff = !on;
    if (GAME.save) GAME.save();
  }

  // ---------- call her ----------
  // Lola as an assistant you can ask, not only a pager that goes off: L (or
  // ASK LOLA on the pause screen, which is how a phone reaches her) and she
  // asks what she can do for you — what to do next, how to lose the law,
  // where the money is, the way to a shop or home, what a thing is, how you
  // are doing, the controls. Where an answer is a place, she marks it on
  // your map. The game holds still while you talk, as it does on the map.
  var view = null, sel = 0, opts = [];
  function $(id) { return document.getElementById(id); }
  function F() { return GAME.focus(); }
  function dist(x, z) { var f = F(); return Math.hypot(x - f.x, z - f.z); }
  function far(x, z) {
    var d = dist(x, z);
    return d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km';
  }
  // which way, as the map has it: north is up the map (-z), east is right (+x)
  function way(x, z) {
    var f = F(), a = Math.atan2(x - f.x, -(z - f.z)) * 180 / Math.PI;
    return ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'][Math.round(((a + 360) % 360) / 45) % 8];
  }
  function there(x, z) { return far(x, z) + ' ' + way(x, z) + ' de você'; }
  function islaOpen() { return !GAME.isla || GAME.isla.isOpen(); }
  function onIsla(x, z) { return !!(GAME.isla && GAME.isla.contains && GAME.isla.contains(x, z)); }
  function reachable(x, z) { return islaOpen() || !onIsla(x, z); }
  function nearest(list, xz) {
    var best = null, bd = 1e18;
    list.forEach(function (it) {
      var p = xz(it);
      if (!p || !reachable(p.x, p.z)) return;
      var d = dist(p.x, p.z);
      if (d < bd) { bd = d; best = { it: it, x: p.x, z: p.z }; }
    });
    return best;
  }
  function locs(kind) { return GAME.shops && GAME.shops.locations ? GAME.shops.locations().filter(function (l) { return l.kind === kind && l.at && !(GAME.shops.hidden && GAME.shops.hidden(l)); }) : []; }
  function mark(x, z, what) {
    return { label: '📍 MARCAR NO MEU MAPA', fn: function () {
      if (GAME.nav) GAME.nav.setDest(x, z);
      close();
      if (GAME.hud && GAME.hud.pager) GAME.hud.pager('LOLA', 'Marcado: ' + what + '. Siga a linha no seu radar.');
    } };
  }

  // -- the answers --
  function nextThing() {
    var M = GAME.missions, a = M && M.active;
    if (!a && GAME.guide && GAME.guide.step) return { say: GAME.guide.now() };
    if (a) {
      return { say: 'Você está em ' + a.def.name + ' agora: ' + (M.objectiveText() || 'leve até o fim') +
        '. Termine — ou ' + (touch() || onPad() ? 'ABANDONE na tela de pausa' : K('KeyX') + ' duas vezes') + ' se quiser sair.' };
    }
    var bests = GAME.bests || {}, S = GAME.story;
    var KIND = { race: 'uma corrida', courier: 'uma entrega', takedown: 'uma derrubada', rampage: 'uma devastação', story: 'o negócio da Señora' };
    // the story first: whatever the Señora wants next (story.js)
    if (S && S.enabled && !S.complete) {
      // (no 'arrival' here: on the way in from the airport you have not met her)
      var nx = S.next();
      // a night call: no ring, a time (story.js)
      if (S.isCall && S.isCall(nx)) return { say: S.callHint() };
      // the last of it: her, outside the lock-up, one till five (strangers.js)
      if (nx === 'afterhours' && GAME.strangers && GAME.strangers.lolaSpot) {
        var ls = GAME.strangers.lolaSpot();
        return { say: 'Eu. Do lado de fora do depósito, das uma às cinco — estou de folga da central. Traga um carro. Um carro bom.',
          acts: ls ? [mark(ls.x, ls.z, 'LOLA')] : [] };
      }
      if (nx === 'heist') return { say: 'O grande golpe da Señora: a Savings & Loan, e o dinheiro do Rico lá dentro. Escolha O GRANDE GOLPE no meu menu quando estiver pronto.' };
      var sd = M && M.DEFS.filter(function (x) { return x.id === nx; })[0];
      if (sd && sd.start && reachable(sd.start.x, sd.start.z)) {
        return { say: sd.name + ' — ' + (KIND[sd.type] || 'um trabalho') + ', o anel dourado ' + there(sd.start.x, sd.start.z) + '. É isso que a Señora quer agora.' +
          (islaOpen() ? '' : ' As pontes para o leste abrem com a história — continue.'), acts: [mark(sd.start.x, sd.start.z, sd.name)] };
      }
    }
    var left = M ? M.DEFS.filter(function (d) { return d.start && bests[d.id] === undefined && (!d.isla || islaOpen()) && (!S || S.available(d)) && !(S && S.enabled && S.isStory(d.id)); }) : [];
    var n = nearest(left, function (d) { return d.start; });
    if (n) {
      var d = n.it, kind = KIND[d.type] || 'um trabalho';
      if (S && S.enabled) return { say: d.name + ' — ' + kind + ', ' + there(n.x, n.z) + '. Trabalho avulso que você ainda não fez, e paga.', acts: [mark(n.x, n.z, d.name)] };
      var won = M.DEFS.filter(function (dd) { return bests[dd.id] !== undefined; }).length, more = Math.max(1, 4 - won);
      var shut = !islaOpen() ? ' Vença ' + (more === 1 ? 'mais um' : 'mais ' + more) + ' dos meus trabalhos e abrem as pontes para a Isla Verde.' : '';
      return { say: d.name + ' — ' + kind + ', ' + there(n.x, n.z) + '. É o mais perto da minha lista que você ainda não fez.' + shut,
        acts: [mark(n.x, n.z, d.name)] };
    }
    var ST = GAME.stunts, T = GAME.tapes;
    if (ST && ST.found < ST.total) return { say: 'Todos os trabalhos da minha lista estão feitos — bonito. Ainda tem saltos de acrobacia que você não passou (' + ST.found + ' de ' + ST.total + '), e o radar brilha perto de uma fita perdida.' };
    return { say: 'Sinceramente? Você fez tudo. Vá gastar uma parte desse dinheiro — o cassino no píer adoraria te ver por lá.' };
  }
  function theLaw() {
    var w = GAME.police.wanted, acts = [];
    if (w <= 0) return { say: 'Você está limpo. Mantenha assim — e lembre: uma viatura parada ao seu lado pode te algemar dentro do carro.' };
    // (the respray and the desk sergeant are shut on the first day: story.js)
    if (GAME.firstDay()) {
      return { say: (w <= 2 ? (w === 1 ? 'Uma estrela.' : 'Duas estrelas.') + ' Saia de vista e fique de baixa que a procuração baixa.'
        : w + ' estrelas — eles conhecem seu rosto. Saia de vista e fique de baixa, e continue se mexendo até baixar.') + ' Depois VOLTA DA PRAIA — o trabalho não espera o dia inteiro.' };
    }
    var rs = nearest(GAME.city.pois.resprays || [], function (r) { return r.door; });
    var desk = nearest(locs('bribe'), function (l) { return l.at; });
    var home = nearest(locs('safehouse').filter(function (l) { return GAME.shops.owns(l.sh.id); }), function (l) { return l.at; });
    var say;
    if (w <= 2) {
      say = (w === 1 ? 'Uma estrela.' : 'Duas estrelas.') + ' Saia de vista e fique de baixa que a procuração baixa. Ou pintura nova: ' +
        (rs ? 'o repintar mais perto fica ' + there(rs.x, rs.z) + '.' : 'qualquer repintar serve.');
      if (rs) acts.push(mark(rs.x, rs.z, 'o repintar'));
    } else {
      say = w + ' estrelas — eles conhecem seu rosto, pintura não engana. Saia de vista e fique de baixa, ou fale com o sargento de plantão' +
        (desk ? ' na delegacia ' + there(desk.x, desk.z) : '') + ' — ele faz o papel sumir, por um preço.' +
        (home ? ' Ou vá pra casa e durma: a sua fica ' + there(home.x, home.z) + '.' : '');
      if (desk) acts.push(mark(desk.x, desk.z, 'o sargento de plantão'));
    }
    if (home && w <= 2) say += ' Seu lugar fica ' + there(home.x, home.z) + ' — ninguém vê o que acontece lá dentro.';
    if (home) acts.push({ label: '🏠 MARCAR MEU LUGAR', fn: mark(home.x, home.z, home.it.sh.name).fn });
    return { say: say, acts: acts };
  }
  function money() {
    var bests = GAME.bests || {}, M = GAME.missions, ST = GAME.stunts, T = GAME.tapes;
    var left = M ? M.DEFS.filter(function (d) { return d.start && bests[d.id] === undefined && (!d.isla || islaOpen()) && (!GAME.story || GAME.story.available(d)); }).length : 0;
    var lines = [];
    lines.push('Trabalhos pagam a cada corrida: entre num táxi, numa ambulância ou numa viatura e aperte ' + (touch() ? 'JOB' : K('KeyJ')) + '.' + (islaOpen() ? ' O caminhão de sorvete da Isla Verde também tem turnos — a buzina toca os sininhos.' : ''));
    if (left) lines.push(left + (left === 1 ? ' trabalho está' : ' trabalhos estão') + ' esperando no seu mapa, e a primeira vitória em cada um paga melhor.');
    if (ST && ST.found < ST.total) lines.push((ST.total - ST.found) + ' saltos de acrobacia ainda pagam o dinheiro da primeira vez.');
    if (T && T.found < T.total) lines.push((T.total - T.found) + ' fitas perdidas estão por aí, cada uma vale alguma coisa.');
    var B = GAME.business;
    if (B && B.count < B.total) lines.push('Ou deixe o dinheiro vir até você: compre um negócio — a barbearia, a THREADS, uma loja de ferramentas, o bar do Lucky Gull, a VERDE CABS do outro lado do canal — e o caixa enche todo dia.');
    else if (B && B.count) lines.push('Seus negócios estão arrecadando pra você — vá esvaziar os caixas.');
    lines.push('E tem o Lucky Gull, se você estiver com sorte.');
    return { say: lines.join(' ') };
  }
  var PLACES = [
    ['hardware', '🔫 ARMAS E COLETE', 'a loja de armas'], ['dress', '👕 ROUPAS', 'THREADS'], ['barber', '💈 UM CORTE DE CABELO', 'a barbearia'],
    ['showroom', '🏎 UM CARRO NOVO', 'a showroom'], ['home', '🏠 MEU LUGAR', 'seu lugar'], ['casino', '🎰 O CASSINO', 'o Lucky Gull'],
    ['hospital', '➕ UM HOSPITAL', 'o hospital'], ['bribe', '🚔 O SARGENTO DE PLANTÃO', 'a delegacia']
  ];
  function placeOf(kind) {
    if (kind === 'hospital') return nearest(GAME.city.pois.hospitals || [], function (h) { return h; });
    if (kind === 'home') {
      var owned = locs('safehouse').filter(function (l) { return GAME.shops.owns(l.sh.id); });
      return nearest(owned.length ? owned : locs('safehouse'), function (l) { return l.at; });
    }
    return nearest(locs(kind), function (l) { return l.at; });
  }
  function takeMe() {
    return { say: 'Pra onde? Eu marco no seu mapa.', list: PLACES.map(function (p) {
      return { label: p[1], fn: function () {
        var n = placeOf(p[0]);
        if (!n) { answer({ say: 'Nada desse tipo que eu possa te levar agora.' }); return; }
        var name = p[0] === 'home' && n.it.sh ? (GAME.shops.owns(n.it.sh.id) ? n.it.sh.name : n.it.sh.name + ' (à venda)') : n.it.name || p[2];
        answer({ say: (name || p[2]) + ' fica ' + there(n.x, n.z) + '.', acts: [mark(n.x, n.z, name || p[2])] });
      } };
    }) };
  }
  var TOPICS = [['tape', 'Fitas perdidas'], ['stunt', 'Saltos de acrobacia'], ['star', 'A lei'], ['job', 'Trabalhos de veículo'],
    ['shop', 'Lojas'], ['home', 'Um lugar seu'], ['wardrobe', 'Seu guarda-roupa'], ['casino', 'O cassino'], ['derby', 'Os cavalos'],
    ['boat', 'Barcos'], ['heli', 'Helicópteros'], ['plane', 'Aviões'], ['swim', 'Natação'], ['respray', 'Repinturas'], ['photo', 'Sua câmera'],
    ['strangers', 'Estranhos']];
  function explain() {
    return { say: 'Pergunte à vontade. Sobre o que você quer saber?', list: TOPICS.map(function (t) {
      return { label: t[1].toUpperCase(), fn: function () { answer({ say: lineOf(t[0]) }); } };
    }) };
  }
  function lineOf(k) { var l = TIPS[k]; return typeof l === 'function' ? l() : l; }

  // ---------- Costa Rosa, as she tells it ----------
  // Where and when you are, whose streets these are, who else is in town:
  // on a first run she tells it face to face before she offers to show you
  // around (introScene, guide.js), and TELL ME ABOUT COSTA ROSA has it to
  // read any time after. Each part says where the story has got to.
  function beat(id) { return GAME.story ? GAME.story.passed(id) : !!(GAME.bests && GAME.bests[id] !== undefined); }
  var WORLD = [
    ['🙋 QUEM É VOCÊ, LOLA?', function () {
      return 'Lola Reyes. Eu cuido dos telefones da Señora — uma central no depósito, na estrada do porto, três telefones e um mapa cheio de alfinetes. Todo pager da equipe dela passa por mim. ' +
        'Onde fica algo, quem é alguém, como funciona uma coisa — você pergunta pra mim. Se for educado.';
    }],
    ['👑 QUEM É A SEÑORA?', function () {
      var partner = GAME.story && GAME.story.enabled && GAME.story.passed('hit2');
      return 'Celeste Navarro. Desceu de um avião em \'79 com uma mala, e hoje a Ocean Strip é dela — os bares, as boates, o calçadão e os carros rápidos que correm pra cima e pra baixo nela. ' +
        'Ela recebe no andar de cima do Neon Tide. A equipe dela veste rosa e branco. Ela não chama ninguém no pager; é pra isso que eu estou aqui.' +
        (partner ? ' E agora chama você de parceiro. Nunca ouvi ela chamar ninguém assim.' : ' Se algum dia ela ligar pra você, corra.');
    }],
    ['🌴 COSTA ROSA, 1986', function () {
      return 'Costa Rosa, 1986. Neon, palmeiras e dinheiro que ninguém questiona muito. Duas ilhas: Isla Rosa, onde você está — a praia, a cidade, o porto — ' +
        'e Isla Verde, do outro lado do canal. Os dias são quentes, as noites mais ainda, o rádio nunca para e todo mundo aqui tá armando um esquema. Inclusive eu.';
    }],
    ['🏙 OS BAIRROS', function () {
      return 'Quatro na Isla Rosa. A OCEAN STRIP, na praia: o calçadão, os píeres, o cassino Lucky Gull, a roda-gigante, a boate Neon Tide e a Savings & Loan. ' +
        'CENTRO ALTO, no centro: as torres, a Rosa Pictures e a torre do heliponto. PUERTO VIEJO, o porto: os cais, os guindastes, os armazéns, o guindaste de carga e o aeroporto logo depois. ' +
        'E LAS COLINAS, na colina: o hospital, a barbearia, o estádio, as casas bonitas — e a Villa Salazar, bem no topo.';
    }],
    ['🌉 ISLA VERDE', function () {
      var dorado = beat('hit2') ? 'nossa agora' : 'o quintal do Rico';
      if (!islaOpen()) return 'Do outro lado da água. As duas pontes estão fechadas, e o espaço aéreo sobre o canal junto — fechado pra inspeção há dois anos. O Rico tem amigos na prefeitura. ' +
        (GAME.story && GAME.story.enabled ? 'A Señora tá trabalhando nisso; fique com ela e elas abrem. ' : 'Ganhe quatro dos meus trabalhos, ou ache todos os saltos de acrobacia desta ilha, e elas abrem. ') +
        'Lá é morro e curva fechada: PUERTO DORADO, o porto da ilha e ' + dorado + '; ' +
        'ALTA VERDE, bem alto na colina; e MIRADOR, com o farol, o observatório e a marina.';
      return 'As pontes abriram. PUERTO DORADO é o porto da ilha — ' + dorado + '. ALTA VERDE fica lá em cima, toda zigue-zague; MIRADOR tem o farol, o observatório e a marina. ' +
        'Mais dez saltos de acrobacia por lá, e algumas pessoas que poderiam usar uma mão.';
    }],
    ['🎨 AS GANGUES', function () {
      if (beat('hit2')) return 'Tinha dois lados nesta cidade. A equipe do Rico Salazar — roxo e preto, sedãs pretos — e a da Señora, em rosa e branco. O Rico caiu na marina dele, e a equipe foi junto. ' +
        'As duas ilhas são dela agora — e suas. A gente dela tá do seu lado: deixe eles em paz e eles deixam você.';
      var harbour = beat('hit1') ? 'Ele tinha o porto, Puerto Viejo, até o contador perder os livros — agora é nosso' : 'Ele domina o porto, Puerto Viejo';
      var crossed = GAME.story && GAME.story.enabled ? beat('tide') : beat('rampage1');
      return 'Dois lados nesta cidade. A equipe do Rico SALAZAR: roxo e preto, sedãs pretos, muita arma. ' + harbour + ', e Puerto Dorado na ilha — e ele quer a orla. ' +
        'A gente da Señora veste rosa e branco e dirige esportivos rosas; tá do seu lado. Cruze o Rico ' + (crossed ? '— e você cruzou — ' : 'o suficiente ') + 'e os homens dele atiram à vista nas ruas dele. Decore as cores.';
    }],
    ['🚓 A LEI', function () {
      return 'A polícia de Costa Rosa. Faça uma bobagem na frente de todo mundo e ganha estrelas — e quanto mais estrelas, mais eles mandam: viaturas, depois barreiras e espinhos, depois helicóptero, e no topo o Exército. ' +
        'Pra despistar: saia de vista e deixe esfriar, passe por um repintar, ou dê algo ao sargento de plantão numa delegacia. Se for preso ou morto, acorda sem as armas. Menos o bastão.';
    }]
  ];
  function costaRosa() {
    return { say: 'Puxe uma cadeira. O que você quer saber?', list: WORLD.map(function (w) {
      return { label: w[0], fn: function () { answer({ say: w[1](), list: [{ label: '↩ MAIS SOBRE COSTA ROSA', fn: function () { answer(costaRosa()); } }] }); } };
    }) };
  }
  // the first run: hers, face to face, where you stand — then `then` (her
  // offer to show you around). False when there is no scene to be had.
  function introScene(then) {
    if (!GAME.scenes) return false;
    var lines = [
      ['lola', 'Bem-vindo a Costa Rosa. Sou a Lola — cuido dos telefones da Señora. Ela comanda a Ocean Strip: os bares, as boates e os carros rápidos que correm pra cima e pra baixo nela.', 'happy'],
      ['you', 'Acabei de descer do avião. Onde é que eu estou, exatamente?', 'worried'],
      ['lola', 'Costa Rosa, 1986. Neon, palmeiras e dinheiro que ninguém questiona. Duas ilhas — esta, Isla Rosa, e Isla Verde do outro lado da água.', 'warm'],
      ['lola', 'As pontes pra Isla Verde estão fechadas, e a culpa é do Rico Salazar. A ilha é dele. O porto também — por enquanto.', 'stern'],
      ['you', 'Quem é o Rico Salazar?', 'surprised'],
      ['lola', 'O outro lado desta cidade. A equipe dele veste roxo e preto e dirige sedãs pretos. A gente da Señora veste rosa. Decore as cores.', 'stern'],
      ['lola', 'E a polícia: ganhou estrelas, eles vêm. Despiste, passe por um repintar, ou pague o sargento de plantão numa delegacia.', 'stern'],
      ['lola', 'Qualquer uma disso de novo, quando quiser — pergunte pra mim. Está em COSTA ROSA.', 'happy']
    ];
    return GAME.scenes.play({ id: 'lola-intro', shots: [{ set: 'here', cast: ['lola', 'you'], lines: lines }] }, function () { if (then) then(); });
  }
  function howAmI() {
    var M = GAME.missions, ST = GAME.stunts, T = GAME.tapes, P = GAME.player, nm = M ? M.named : { done: 0, total: 0 }, done = nm.done, Sy = GAME.story;
    var homes = GAME.shops ? locs('safehouse').filter(function (l) { return GAME.shops.owns(l.sh.id); }).length : 0;
    var g = GAME.shops && GAME.shops.garage ? GAME.shops.garage().length : 0;
    var pct = Math.round(100 * (done + (ST ? ST.found + (ST.islaFound || 0) : 0) + (T ? T.found : 0)) /
      Math.max(1, nm.total + (ST ? ST.total + (ST.islaTotal || 0) : 0) + (T ? T.total : 0)));
    var story = Sy && Sy.enabled ? (Sy.complete ? 'A história acabou — você é parceiro da Señora. ' : 'A história: ' + Sy.step + ' de ' + Sy.total + ', e o próximo é ' + Sy.name(Sy.next()) + '. ') : '';
    return { say: story + 'Trabalhos no mapa: ' + done + ' de ' + nm.total + '. Saltos de acrobacia: ' + (ST ? ST.found + ' de ' + ST.total : '—') +
      (ST && ST.islaTotal && islaOpen() ? ', e ' + ST.islaFound + ' de ' + ST.islaTotal + ' na ilha' : '') + '. Fitas perdidas: ' + (T ? T.found + ' de ' + T.total : '—') +
      (GAME.strangers ? '. Estranhos ajudados: ' + GAME.strangers.done + ' de ' + GAME.strangers.total : '') +
      (GAME.heist && (GAME.heist.offered() || GAME.heist.step > 0) ? '. O grande golpe: ' + Math.min(GAME.heist.step, 4) + ' de 4 etapas' : '') +
      (GAME.business && GAME.business.count ? '. Negócios: ' + GAME.business.count + ' de ' + GAME.business.total : '') +
      '. Você tem $' + P.cash.toLocaleString() + ', e tem ' + homes + ' de ' + locs('safehouse').length + ' lugares' + (g ? ' e ' + g + ' na garagem' : '') +
      '. É ' + pct + '% de Costa Rosa. ' + (pct < 25 ? 'Ainda tem muita coisa.' : pct < 75 ? 'Já tá indo bem.' : 'Quase lá. Tô impressionada — não conta pra ninguém.') };
  }
  // the Savings & Loan: where it stands, and the next part to go and do
  function bigScore() {
    var H = GAME.heist, b = H.board();
    return { say: b.say, list: b.next ? [{ label: '▶ ' + b.next, fn: function () { close(); H.begin(); } }] : [] };
  }
  // the story jobs you have passed: one picked, you are at its ring and it
  // runs — nothing in the town changes, it pays nothing, the best is kept
  function replays() {
    var M = GAME.missions, list = M.replays(), bests = GAME.bests || {};
    return { say: 'Qual delas? É uma repetição: nada muda na cidade, ninguém paga, e seu melhor tempo fica salvo.', list: list.map(function (d) {
      var b = bests[d.id];
      return { label: '↺ ' + d.name + (b !== undefined && d.type !== 'rampage' ? '  ·  melhor ' + b.toFixed(1) + 's' : ''), fn: function () {
        close();
        if (!M.replay(d.id)) GAME.hud.message('Agora não — termine o que está fazendo primeiro.', 2.5);
      } };
    }) };
  }
  function controlsHelp() {
    if (onPad()) return { say: 'O analógico esquerdo move, o direito olha. RT atira e LT mira a pé; em qualquer veículo são o acelerador e o freio. ' +
      'A pula, B corre, Y entra e sai, X começa um trabalho. LB e RB escolhem alvo ou atiram pela janela, R3 buzina, L3 tira foto, o D-pad escolhe armas e rádio. ' +
      'BACK abre o mapa. START pausa — e é lá que você me encontra.' };
    if (touch()) return { say: 'Polegar esquerdo: onde encostar vira o analógico. Lado direito: FIRE, JUMP e RUN a pé, os pedais no carro. EXIT entra e sai, JOB começa um turno, 📢 é a buzina, 📷 tira foto. PAUSA tem o mapa, suas configurações — e eu.' };
    return { say: K('KeyW') + K('KeyA') + K('KeyS') + K('KeyD') + ' pra andar, o mouse pra olhar, clique esquerdo pra atirar e clique direito (ou ' + K('Tab') + ') pra travar no alvo. ' +
      K('KeyF') + ' entra e sai, ' + K('Space') + ' pula ou escala, ' + K('ShiftLeft') + ' corre. ' + K('KeyJ') + ' começa um trabalho, ' + K('KeyG') + ' buzina, ' +
      K('KeyC') + ' tira foto (' + K('KeyV') + ' pra ver), ' + K('KeyP') + ' abre o mapa, e ' + K('KeyL') + ' me chama. CONTROLES na tela de pausa permite trocar tudo.' };
  }

  // How she says hello. She never called you kid — Teo does, and the
  // Señora — and the further into it the two of you are, the warmer it
  // gets (by the story's act: story.js), until it is plain she looks
  // forward to the call.
  function hello(late) {
    var S = GAME.story, me = GAME.cast ? GAME.cast.first('you') : 'Danny';
    // a new shirt or a new cut since she last saw you: she noticed
    var lk = prefs().lolaLook;
    if (lk && !GAME.firstDay()) {
      prefs().lolaLook = null;
      return (lk === 'hair' ? 'Cabelo novo.' : lk === 'pants' ? 'Calça nova.' : 'Camisa nova.') + ' Não me olhe assim — eu percebo tudo. É o trabalho.';
    }
    var on = S && S.enabled;
    // after the sunset (strangers.js: AFTER HOURS) and before it
    if (on && S.complete) return late ? 'Você de novo. Bom — eu também não consegui dormir.' : 'Ei, você. Amanhã no mesmo horário?';
    if (on && S.next() === 'afterhours') return late ? 'Você de novo. Bom — eu não consegui dormir.' : 'Ei, você. A cidade fica quieta sem você.';
    var act = on ? S.actOf(S.next()) : 1;
    if (act <= 0) return late ? 'Acordado tarde, ' + me + '?' : 'Ei, ' + me + '.';
    if (act === 1) return late ? 'Não consegui dormir também?' : 'Chegou.';
    return late ? 'Acordado tarde? Eu também. Tava esperando que fosse você.' : 'Ei, você. Tava esperando que fosse você.';
  }
  // the barber or THREADS (shops.js): what she will notice next time
  function noticed(what) { if (known()) { prefs().lolaLook = what; if (GAME.save) GAME.save(); } }
  // Back on your feet from a hospital or a cell, once Rico has a price on
  // you and before it is over: past the first time's tip, a word that is not
  // a tip — no more than once a day on the town clock. (That clock, like
  // GAME.time, starts over with every load: the day she last worried is
  // this load's, so a reload neither hushes her nor doubles her up on a
  // day number from the time before.)
  // (the load's own mark is the hour it started, not a roll: a roll here,
  // before the town is laid out, would hand the town a different hand of dice)
  var LOAD = Date.now().toString(36);
  var WORRY = {
    wasted: ['Hospital. De novo. Tive que ouvir no rádio da polícia.', 'Disseram que você saiu andando por conta própria. Não quero ouvir isso de novo.',
      'Você me assustou. Não faz isso.', 'Liguei pra todo hospital da ilha antes de me dizerem qual era. Tome cuidado. Por mim.'],
    busted: ['Uma cela. Tive que saber por um sargento de plantão.', 'Eles te soltaram. Eu teria ido te buscar eu mesma.', 'Da próxima que você estiver numa cela, me liga primeiro. Não a Señora. Eu.']
  };
  function worry(kind) {
    var S = GAME.story, pr = prefs(), list = WORRY[kind];
    if (!list || !known() || !S || !S.enabled || !S.passed('tide') || S.passed('hit2')) return false;
    if (!seen()[kind]) return false;   // (the first time is the tip)
    var lw = pr.lolaWorry, now = GAME.time || 0;
    if (lw && lw.load === LOAD && now - lw.at < (GAME.DAY_SECONDS || 720)) return false;
    var n = lw && typeof lw.n === 'number' ? lw.n + 1 : 0;
    pr.lolaWorry = { n: n, at: now, load: LOAD };
    if (GAME.hud && GAME.hud.pager) GAME.hud.pager('LOLA', list[n % list.length], 6);
    if (GAME.save) GAME.save();
    return true;
  }
  // (what she offers on the first day, by each line's mark)
  var FIRST_DAY = ['🧭', '🎓', '🚨', '🌴', '📊', '🎮', '👋'];
  function topLevel() {
    var w = GAME.police && GAME.police.wanted > 0, law;
    var list = [
      { label: '🧭 O QUE FAÇO AGORA?', fn: function () { answer(nextThing()); } },
      // her guided first day (guide.js), for anyone who turned it down or
      // walked off part way, until it has been seen through once
      GAME.guide && GAME.guide.canStart() ? { label: '🎓 ME ENSINA O BÁSICO', fn: function () { close(); GAME.guide.begin(); } } : null,
      // her big score, once the bridges are open (heist.js)
      GAME.heist && GAME.heist.offered() && !GAME.heist.busy ? { label: '💰 O GRANDE GOLPE', fn: function () { answer(bigScore()); } } : null,
      // a story job you have passed, again, for the time (missions.js replay)
      GAME.story && GAME.story.enabled && GAME.missions && GAME.missions.replays().length && !(GAME.missions.active) ?
        { label: '🎬 REPETIR UMA MISSÃO DA HISTÓRIA', fn: function () { answer(replays()); } } : null,
      law = { label: w ? '🚨 A LEI TÁ ME PERSEGUINDO' : '🚨 COMO DESPISTAR A LEI?', fn: function () { answer(theLaw()); } },
      { label: '💰 ONDE TEM DINHEIRO?', fn: function () { answer(money()); } },
      { label: '📍 ME LEVA A ALGUM LUGAR', fn: function () { answer(takeMe()); } },
      { label: '📖 ME CONTA SOBRE…', fn: function () { answer(explain()); } },
      { label: '🌴 ME CONTA SOBRE COSTA ROSA', fn: function () { answer(costaRosa()); } },
      { label: '📊 COMO EU TÔ INDO?', fn: function () { answer(howAmI()); } },
      { label: '🎮 ME LEMBRA DOS CONTROLES', fn: function () { answer(controlsHelp()); } },
      { label: '👋 NADA, OBRIGADO', fn: close }
    ];
    list = list.filter(Boolean);
    // On the first day there is one thing to do (story.js): the money, the
    // places to go and the rest of the town are for after BEACH RUN
    if (GAME.firstDay()) list = list.filter(function (o) { return FIRST_DAY.indexOf(o.label.split(' ')[0]) >= 0; });
    // with the law on you, that comes first
    if (w) { list.splice(list.indexOf(law), 1); list.unshift(law); }
    var h = hello(GAME.timeOfDay !== undefined && GAME.timeOfDay < 0.35);
    return { say: h + (w ? ' Parece movimentado aí onde você está.' : '') + ' O que posso fazer por você?', list: list, top: true };
  }

  // -- the screen --
  function render() {
    var v = view;
    // (somebody else asking — a stranger on the pavement: strangers.js)
    $('lola-from').textContent = v.from || '📟 LOLA';
    $('lola-say').textContent = v.say;
    // whose face it is: hers, or the stranger asking (cast.js)
    var fc = $('lola-face'), id = v.face || (v.from ? GAME.cast && GAME.cast.idFor(v.from) : 'lola');
    if (fc && fc.getAttribute('data-who') !== String(id)) {
      fc.innerHTML = id && GAME.cast ? GAME.cast.portrait(id) : '';
      fc.setAttribute('data-who', String(id));
    }
    opts = (v.list || []).slice();
    (v.acts || []).forEach(function (a) { opts.push(a); });
    if (!v.top) {
      opts.push({ label: '↩ OUTRA COISA', fn: function () { show(topLevel()); }, back: true });
      opts.push({ label: '✓ OBRIGADO, LOLA', fn: close });
    }
    sel = Math.min(sel, opts.length - 1);
    var box = $('lola-opts');
    box.innerHTML = '';
    opts.forEach(function (o, i) {
      var b = document.createElement('div');
      b.className = 'lola-opt' + (i === sel ? ' sel' : '');
      b.textContent = o.label;
      b.addEventListener('click', function (e) { e.preventDefault(); sel = i; pick(); });
      box.appendChild(b);
    });
    var cur = box.children[sel];
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    $('lola-hint').textContent = touch() ? 'Toque numa opção' : '↑↓ e Enter, ou clique  ·  Esc ' + (v.escSays || 'para voltar');
  }
  function show(v) {
    view = v; sel = 0; render();
    // a word or two of it in their voice, as the card comes up
    var id = v.face || (v.from ? GAME.cast && GAME.cast.idFor(v.from) : 'lola');
    if (id && GAME.cast) GAME.cast.say(id, v.say, 1.4);
  }
  function answer(v) { if (GAME.audio) GAME.audio.cashTick(); show(v); }
  // a choice is an answer: whatever it does, closing after it is not a no
  function pick() { var o = opts[sel]; if (o) { onClose = null; o.fn(); } }
  // Calling her. When the story is waiting on a night call and it is dark,
  // this is that call — her own line, not the switchboard (story.js) — and
  // her menu does not come up; otherwise it is the switchboard, as ever.
  function call() {
    if (!known() || GAME.lolaOpen || !GAME.started || GAME.mapOpen || GAME.shopOpen || GAME.shareOpen) return false;
    if (GAME.player.state !== 'alive') return false;
    if (GAME.story && GAME.story.ringing) {
      if (GAME.paused) GAME.togglePause();
      if (GAME.story.ring()) return true;
    }
    return open();
  }
  function open() {
    if (!known() || GAME.lolaOpen || !GAME.started || GAME.mapOpen || GAME.shopOpen || GAME.shareOpen) return false;
    if (GAME.player.state !== 'alive') return false;
    if (GAME.paused) GAME.togglePause();
    GAME.lolaOpen = true;
    var scr = $('lola-screen');
    // a click or a tap off her card closes it, as Esc does at her top level
    if (!scr.__offCard) {
      scr.__offCard = true;
      scr.addEventListener('click', function (e) { if (e.target === scr) { e.preventDefault(); close(); } });
    }
    scr.style.display = 'flex';
    if (GAME.audio && GAME.audio.pagerBeep) GAME.audio.pagerBeep();
    if (GAME.releasePointer) GAME.releasePointer();
    if (GAME.syncOverlayMusic) GAME.syncOverlayMusic();
    show(topLevel());
    if (GAME.track) GAME.track('lola-called');
    return true;
  }
  // Open on a question of somebody else's (guide.js), rather than her menu.
  // Closing it without an answer — Esc, L, B — is an answer too: onClose.
  var onClose = null;
  function offer(v) {
    if (!open()) return false;
    onClose = v.onClose || null;
    show(v);
    return true;
  }
  function close() {
    if (!GAME.lolaOpen) return;
    var then = onClose;
    onClose = null;
    GAME.lolaOpen = false;
    $('lola-screen').style.display = 'none';
    if (GAME.cast) GAME.cast.hush();
    if (GAME.syncOverlayMusic) GAME.syncOverlayMusic();
    if (GAME.regainPointer) GAME.regainPointer();
    if (then) then();
  }
  function key(code) {
    if (code === 'ArrowDown' || code === 'KeyS') { sel = (sel + 1) % opts.length; render(); }
    else if (code === 'ArrowUp' || code === 'KeyW') { sel = (sel - 1 + opts.length) % opts.length; render(); }
    else if (code === 'Enter' || code === 'Space' || code === 'KeyE') pick();
    else if (code === 'Escape' || code === 'Backspace' || code === 'KeyL') { if (view && !view.top) show(topLevel()); else close(); }
    else if (/^Digit[1-9]$/.test(code)) { var n = +code.slice(5) - 1; if (n < opts.length) { sel = n; pick(); } }
  }

  return {
    first: first,
    setTips: setTips,
    known: known,
    meet: meet,
    introScene: introScene,
    // headless: the world as she tells it, part by part
    world: function () { return WORLD.map(function (w) { return { label: w[0], say: w[1]() }; }); },
    open: open,
    // calling her: the night call when that is what the story waits on, or her menu
    call: call,
    noticed: noticed,
    worry: worry,
    offer: offer,
    close: close,
    key: key,
    get isOpen() { return !!GAME.lolaOpen; },
    // headless: what is on offer, and choosing one by its label
    options: function () { return opts.map(function (o) { return o.label; }); },
    choose: function (re) { for (var i = 0; i < opts.length; i++) if (re.test(opts[i].label)) { sel = i; pick(); return true; } return false; },
    get says() { return view ? view.say : ''; },
    get tips() { return tipsOn(); },
    keys: function () { return Object.keys(TIPS); },
    // headless: what a tip says, as it would be said now
    line: function (key) { var l = TIPS[key]; return typeof l === 'function' ? l() : l; }
  };
})();
