// The papers. After the big moments — a manhunt you slipped, an armoured van
// hit, a getaway stopped by somebody passing, Rico Salazar's last ride — the
// next morning's front page slides in for a few seconds: the masthead, the
// date, the headline, and the scene in newsprint grey (photo.js takes it).
//
// It never stops the game: it hangs at the top of the screen, waits out any
// menu or map, goes when it has been read, and a click sends it away sooner.
// The same kind of story twice reads differently, and a big one comes once.
GAME.herald = (function () {
  var SHOW = 9, COOLDOWN = 150;   // seconds on screen, and between front pages
  var lastT = -1e9, queue = [], showing = null, showT = 0, el = null, printed = [], total = 0;
  var MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  // what each kind of story says, by how many times it has run before
  var STORIES = {
    manhunt: [
      function (o) { return { head: 'CAÇADA TERMINA NO NADA', sub: 'A busca de ' + o.stars + ' estrelas pela cidade foi encerrada. "A gente pegou, e depois não pegou mais", diz um capitão que prefere não se identificar.' }; },
      function (o) { return { head: 'POLÍCIA PERDE SUSPEITO — DE NOVO', sub: 'Viatura, barreira e helicóptero, e nenhuma prisão. A corporação diz estar "revisando os procedimentos".' }; },
      function (o) { return { head: 'QUEM É O FANTASMA DE COSTA ROSA?', sub: 'Mais uma perseguição de ' + o.stars + ' estrelas, mais uma rua vazia. Policiais, fora do registro, admitem que não têm nome nem rosto.' }; }
    ],
    van: [
      function () { return { head: 'VAN BLINDADA ASSALTADA EM PLENA LUZ DO DIA', sub: 'Guardas abalados, mas ilesos, enquanto a grana some no ar. Empresa de segurança "profundamente constrangida".' }; },
      function () { return { head: 'OUTRA VAN, OUTRO GOLPE', sub: 'As empresas de segurança dobram a escolta nas rotas. Seguradoras perguntam se isso vai bastar.' }; }
    ],
    hero: [
      function (o) { return o.what === 'thief'
        ? { head: 'HERÓI DA ESQUINA FRUSTRA ASSALTO', sub: 'Um transeunte derruba um ladrão que fugia de ' + (o.shop || 'uma loja') + ' com a grana. "Não pensei duas vezes", diz uma testemunha.' }
        : { head: 'FUGA TERMINA EM FERRO-VELHO', sub: 'Um carro em fuga é tirado da pista por um transeunte durante a perseguição. A corporação agradece, em nota.' }; },
      function (o) { return { head: 'O JUSTICEIRO MISTERIOSO DA CIDADE ATUA DE NOVO', sub: 'Mais uma prisão, mais um estranho que não deixou nome. A polícia agradece. Mais ou menos.' }; }
    ],
    samaritan: [
      function () { return { head: 'O ESTRANHO QUE AJUDA ESTRANHOS', sub: 'Voo perdido, bike roubada, cachorro sumido, um encontro — Costa Rosa está cheia de gente com história sobre a mesma alma gentil. Ninguém sabe o nome.' }; }
    ],
    rico: [
      function () { return { head: 'A ÚLTIMA CORRIDA DE SALAZAR TERMINA NA MARINA', sub: 'Rico Salazar, que diziam comandar o porto, sumiu na maré alta. Dizem que a orla agora é de Celeste Navarro.' }; }
    ],
    heist: [
      function (o) { return { head: 'SAVINGS & LOAN ESVAZIADA', sub: o.alarm
        ? 'O alarme tocava, a rua estava cheia de polícia, e mesmo assim o cofre na orla segue vazio. "Profissionais", diz um detetive, com algo parecido com respeito.'
        : 'Ninguém ouviu nada. O cofre na orla foi aberto como uma lata de sardinha, e nenhuma testemunha concorda sobre a cor do carro de fuga.' }; }
    ]
  };
  var ONCE = { rico: true, samaritan: true, heist: true };

  function prefs() { GAME.prefs = GAME.prefs || {}; return GAME.prefs; }
  function runs(kind) { var h = prefs().herald || {}; return h[kind] || 0; }
  function counted(kind) {
    var p = prefs(); p.herald = p.herald || {};
    p.herald[kind] = (p.herald[kind] || 0) + 1;
    if (GAME.save) GAME.save();
  }
  // the camera's way with the date: today's, in 1986
  function dateline() {
    var now = new Date(), d = new Date(1986, now.getMonth(), now.getDate());
    return DAYS[d.getDay()] + ', ' + d.getDate() + ' de ' + MONTHS[d.getMonth()] + ' de 1986';
  }

  function build() {
    el = document.getElementById('herald');
    if (!el) return;
    el.addEventListener('click', function () { if (showing) showT = Math.min(showT, 0.35); });
  }
  function busy() {
    return GAME.paused || GAME.mapOpen || GAME.shopOpen || GAME.shareOpen || GAME.lolaOpen ||
      (GAME.photo && (GAME.photo.albumOpen || GAME.photo.viewing));
  }

  // Run a story. Returns whether it made the paper — a once-only story that
  // already ran, or anything inside the cooldown of the last one, does not
  // (unless it is `big`).
  function front(kind, o) {
    var list = STORIES[kind];
    if (!list) return false;
    if (GAME.firstDay()) return false;   // (no papers on the first day: story.js)
    var n = runs(kind);
    if (ONCE[kind] && n > 0) return false;
    if (!ONCE[kind] && GAME.time - lastT < COOLDOWN) return false;
    lastT = GAME.time;
    var story = list[Math.min(n, list.length - 1)](o || {});
    counted(kind);
    var page = { kind: kind, head: story.head, sub: story.sub, date: dateline(), photo: null };
    printed.push(page); total++;
    if (printed.length > 3) printed.shift();   // (a photograph each: keep only the last few)
    // the scene, as it is right now
    if (GAME.photo && GAME.photo.grab) GAME.photo.grab(function (c) { page.photo = c; if (showing === page) fill(page); });
    queue.push(page);
    if (GAME.track) GAME.track('front-page');
    return true;
  }

  function fill(page) {
    if (!el) return;
    el.querySelector('.hd-date').textContent = page.date + '  ·  Edição final  ·  25¢';
    el.querySelector('.hd-head').textContent = page.head;
    el.querySelector('.hd-sub').textContent = page.sub;
    var ph = el.querySelector('.hd-photo');
    ph.innerHTML = '';
    if (page.photo) ph.appendChild(page.photo);
    ph.style.display = page.photo ? '' : 'none';
  }
  function update(dt) {
    if (!el) return;
    if (showing) {
      // a menu over it puts it away until the game is back
      if (busy()) { el.classList.remove('on'); return; }
      el.classList.add('on');
      showT -= dt;
      if (showT <= 0) { showing = null; el.classList.remove('on'); }
      return;
    }
    if (!queue.length || busy()) return;
    showing = queue.shift();
    showT = SHOW;
    fill(showing);
    el.classList.add('on');
  }

  return {
    init: build,
    front: front,
    update: update,
    get showing() { return showing; },
    get printed() { return printed; },
    get total() { return total; },   // pages run this session (printed keeps the last few)
    // headless hook: let the next story run whatever ran last
    resetCooldown: function () { lastT = -1e9; }
  };
})();
