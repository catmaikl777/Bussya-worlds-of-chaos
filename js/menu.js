(function (B) {
  'use strict';
  const $ = id => document.getElementById(id), I = B.Input;
  const options = B.options = { assist: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
  try { const data = JSON.parse(localStorage.getItem('bwc_options')); for (const k in options) if (typeof data?.[k] === 'boolean') options[k] = data[k]; } catch {}
  const original = [
    'Я помню дверь посреди пустоты. Лев уже стоял в круге, а про выемки для камней даже не подумал. Я тогда ещё смеялась. Теперь у меня четыре лапы, в носу щекочет трава, и я никак не могу найти ту дверь.',
    'Снизу ущелье казалось узкой трещиной. А здесь между скалами хватает места, чтобы крылатый змей развернулся, не задев стен. Проверено. Едва успела пригнуть уши.',
    'Под лапой что-то щёлкнуло. Я отскочила, а в дальнем конце храма отозвалась другая плита. Попробую пройти ещё раз. На этот раз буду слушать.',
    'У Снежка странные представления о гостеприимстве. Сначала он предложил мне подраться с собственным отражением. Потом показал арбалет. А я всё жду, когда мы опять сядем рядом на краю утёса.',
    'Я научилась узнавать дыхание дочки даже сквозь сон. Сегодня ночью в деревне я услышала ещё чьё-то дыхание. Оно смолкало каждый раз, когда я замирала.',
    '«Какое ещё испытание?! Она же котёнок!» Снежок сказал вслух то, что я боялась произнести. А малышка тем временем ушла на три шага вперёд. И ждала нас.',
    'Мы с дочкой одновременно подняли лапу к одной и той же отметине. Она засмеялась. Я тоже. Только я точно помню, что уже касалась этого камня, когда сама была маленькой.',
    'Я всё ещё слышу, как она сонно спрашивает: «Мама?» Если во тьме снова зазвучит этот голос, я узнаю его. Главное — успеть убрать когти.'
  ];
  const entries = [
    original[0],
    'Белый кот назвал меня Белой. Представляю, как бы он обрадовался, если бы я в ответ назвала его Сугробом.',
    'У самой земли трава примята широкими полосами. Если Чудище разбежится, ему негде будет повернуть. Надо дождаться последнего мгновения.',
    'Доски под лапами поют на разные голоса. Когда мост ещё был цел, дозорные зажигали огни на обеих опорах. Сегодня это сделаю я.',
    original[1],
    'На тропе повисли три капли. Я зажмурилась и открыла глаза снова. Под каждой из них проступили ступени.',
    original[2],original[3],
    'Земля задрожала. На стене крепости появилась тень огромной лапы. Я вспомнила, как Снежок учил меня слушать тетиву.',
    'Я нашла место, откуда видно все огни деревни. Подвинусь немного. Вдвоём здесь тоже можно сесть.',
    'В ледяном коридоре эхо моих шагов опережает меня. Кто-то внизу идёт точно так же, как я.',
    'В лёд вмёрзла книга. На корешке два имени: Мурз и Майкл. Буквы незнакомые, а я почему-то могу их прочесть.',
    original[4],
    'Мы оставили дом Шаманки позади. Впереди, в овраге, вспыхивают два розовых глаза. Пускай она идёт за мной, подальше от колыбели.',
    'Шаманка узнала меня по шагам. Я хотела сразу спросить про малышку, а когда открыла рот, не смогла вымолвить ни слова.',
    original[5],
    'Уголёк дал мне мамину книжку и велел записать всё важное. Важное: здесь даже двери умеют разговаривать. И я очень хочу домой.',
    original[6],original[7]
  ];
  let G, origin, previous;
  function show(state) {
    B.UI.hideScreens(); I.clearPressed(); G.state = state; $(state).classList.remove('hidden');
  }
  function close() {
    B.UI.hideScreens(); I.clearPressed(); G.state = origin;
    if (origin === 'pause') B.UI.showPause(); else B.UI.showTitle();
  }
  function labels() {
    $('assist').textContent = 'Помощь в бою: ' + (options.assist ? 'вкл' : 'выкл');
    $('calm').textContent = 'Тряска и мигание: ' + (options.calm ? 'выкл' : 'вкл');
    document.body.classList.toggle('calm', options.calm);
  }
  function open() {
    origin = G.state; const s = origin === 'pause' ? G.save : B.Save.load() || B.Save.defaults();
    show('journal'); $('pages').replaceChildren();
    $('totals').textContent = '◆ ' + s.emeralds + ' / 7　 ·　' + B.U.fmtTime(s.playTime) + '　 ·　Потери: ' + s.deaths;
    const current=B.Levels.byId(s.level).number;
    for (const def of B.Levels) {
      const i=def.number, b = document.createElement('button');
      b.disabled = i > current && !s.completed;
      b.textContent = String(i).padStart(2,'0') + '　' + (b.disabled ? '· · ·' : def.name);
      const select = () => {
        const list=$('pages');
        if(b.offsetTop<list.scrollTop || b.offsetTop+b.offsetHeight>list.scrollTop+list.clientHeight) list.scrollTop=b.offsetTop-list.clientHeight/2;
        for (const page of list.children) page.classList.toggle('selected', page === b);
        $('chapter-no').textContent = def.chapter + (s.best[def.id] ? '　 ·　' + B.U.fmtTime(s.best[def.id]) : '');
        $('place').textContent = def.name; $('memory').textContent = entries[i-1] + (B.Story && B.Story.diaryNote ? B.Story.diaryNote(s, def) : '');
        $('goal').textContent = origin === 'pause' && i === current ? G.objective : 'Помощь в бою продлевает защиту после удара и ускоряет восстановление маны.';
      };
      b.onclick = b.onfocus = select; $('pages').append(b); if (i === current) select();
    }
  }
  B.Menu = {
    open, replace() { origin = 'title'; show('replace'); },
    init(game) {
      G = game; labels(); $('pause-book').onclick = open; $('close-book').onclick = $('cancel-new').onclick = close;
      $('start-new').onclick = () => G.newGame();
      for (const key of ['assist','calm']) $(key).onclick = () => {
        options[key] = !options[key]; labels();
        try { localStorage.setItem('bwc_options', JSON.stringify(options)); } catch {}
      };
      const pause = () => { I.clearPressed(); if (G.state === 'play') G.pauseGame(); };
      window.addEventListener('blur', pause);
      document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    },
    update(game) {
      if (!['title','journal','replace','controls','gameover','pause','exit'].includes(game.state)) { previous = ''; return false; }
      const screen = $(game.state), buttons = [...screen.querySelectorAll('button:enabled,input:enabled')];
      if (previous !== game.state) {
        previous = game.state;
        (screen.querySelector('.selected') || buttons[0])?.focus({preventScroll:true});
      }
      const dir = (I.pressed('down') || I.pressed('right')) ? 1 : (I.pressed('up') || I.pressed('left')) ? -1 : 0;
      if (dir && buttons.length) buttons[(buttons.indexOf(document.activeElement)+dir+buttons.length)%buttons.length].focus();
      if (I.pressed('pause') || I.pressed('dash')) {
        if (game.state === 'pause') G.resumeGame(); else if (game.state === 'controls') G.closeControls();
        else if (game.state === 'journal' || game.state === 'replace') close();
      } else if (I.confirm() && buttons.includes(document.activeElement)) document.activeElement.click();
      I.clearPressed(); return true;
    }
  };
})(window.BWC);
