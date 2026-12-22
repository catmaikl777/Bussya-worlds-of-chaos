(function (B) {
  'use strict';
  const $ = id => document.getElementById(id), I = B.Input;
  const options = B.options = { assist: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
  try { const data = JSON.parse(localStorage.getItem('bwc_options')); for (const k in options) if (typeof data?.[k] === 'boolean') options[k] = data[k]; } catch {}
  const entries = [
    'Я помню дверь посреди пустоты. Лев уже стоял в круге, а про выемки для камней даже не подумал. Я тогда ещё смеялась. Теперь у меня четыре лапы, в носу щекочет трава, и я никак не могу найти ту дверь.',
    'Снизу ущелье казалось узкой трещиной. А здесь между скалами хватает места, чтобы крылатый змей развернулся, не задев стен. Проверено. Едва успела пригнуть уши.',
    'Под лапой что-то щёлкнуло. Я отскочила, а в дальнем конце храма отозвалась другая плита. Попробую пройти ещё раз. На этот раз буду слушать.',
    'У Снежка странные представления о гостеприимстве. Сначала он предложил мне подраться с собственным отражением. Потом показал арбалет. А я всё жду, когда мы опять сядем рядом на краю утёса.',
    'Я научилась узнавать дыхание дочки даже сквозь сон. Сегодня ночью в деревне я услышала ещё чьё-то дыхание. Оно смолкало каждый раз, когда я замирала.',
    '«Какое ещё испытание?! Она же котёнок!» Снежок сказал вслух то, что я боялась произнести. А малышка тем временем ушла на три шага вперёд. И ждала нас.',
    'Мы с дочкой одновременно подняли лапу к одной и той же отметине. Она засмеялась. Я тоже. Только я точно помню, что уже касалась этого камня, когда сама была маленькой.',
    'Я всё ещё слышу, как она сонно спрашивает: «Мама?» Если во тьме снова зазвучит этот голос, я узнаю его. Главное — успеть убрать когти.'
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
    for (let i = 1; i <= entries.length; i++) {
      const b = document.createElement('button'), def = B.Levels.byId(i);
      b.disabled = i > s.level && !s.completed;
      b.textContent = '0' + i + '　' + (b.disabled ? '· · ·' : def.name);
      const select = () => {
        for (const page of $('pages').children) page.classList.toggle('selected', page === b);
        $('chapter-no').textContent = def.chapter + (s.best[i] ? '　 ·　' + B.U.fmtTime(s.best[i]) : '');
        $('place').textContent = def.name; $('memory').textContent = entries[i-1];
        $('goal').textContent = origin === 'pause' && i === s.level ? G.objective : 'Помощь в бою продлевает защиту после удара и ускоряет восстановление маны.';
      };
      b.onclick = b.onfocus = select; $('pages').append(b); if (i === s.level) select();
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
