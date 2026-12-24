(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const UI = BWC.UI = {};
  const U = BWC.U;
  let G = null;
  const el = {};
  const IDS = ['title', 'title-menu', 'btn-continue', 'story', 'story-panel', 'story-chapter', 'story-title', 'story-text', 'story-hint', 'story-skip', 'dialog', 'dialog-portrait', 'dialog-name', 'dialog-text', 'dialog-choices', 'dialog-hint', 'pause', 'pause-stats', 'btn-resume', 'btn-pause-controls', 'btn-pause-menu', 'gameover', 'gameover-sub', 'btn-respawn', 'btn-gameover-menu', 'controls', 'btn-controls-back', 'opt-touch', 'opt-sound', 'exit', 'btn-exit-back', 'banner', 'banner-chapter', 'banner-title', 'toast', 'fade'];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let bannerTimer = 0, toastTimer = 0;

  UI.init = function (game) {
    G = game;
    IDS.forEach(id => { el[id] = document.getElementById(id); });
    UI.el = el;
    // титульное меню
    document.querySelectorAll('#title-menu .btn').forEach(b => b.addEventListener('click', () => {
      BWC.Audio.unlock(); BWC.Audio.sfx('menu');
      const act = b.getAttribute('data-act');
      if (G.state !== 'title') return;
      if (act === 'new') BWC.Save.has() ? BWC.Menu.replace() : G.newGame();
      else if (act === 'journal') BWC.Menu.open();
      else if (act === 'continue') G.continueGame();
      else if (act === 'controls') G.openControls('title');
      else if (act === 'exit') G.showExit();
    }));
    // управление
    el['btn-controls-back'].addEventListener('click', () => { BWC.Audio.sfx('menu'); G.closeControls(); });
    el['opt-touch'].addEventListener('change', () => {
      BWC.Input.touchOpt = el['opt-touch'].checked ? 'on' : 'off';
      try { localStorage.setItem('bwc_touch_opt', BWC.Input.touchOpt); } catch (e) { }
      BWC.Input.applyTouchOpt && BWC.Input.applyTouchOpt(); el['opt-touch'].checked = el['opt-touch'].checked;
      if (BWC.Input.touchOpt === 'on') BWC.Input.setTouchVisible(true);
    });
    el['opt-sound'].addEventListener('change', () => { BWC.Audio.unlock(); BWC.Audio.setMuted(!el['opt-sound'].checked); });
    // пауза
    el['btn-resume'].addEventListener('click', () => { BWC.Audio.sfx('menu'); G.resumeGame(); });
    el['btn-pause-controls'].addEventListener('click', () => { BWC.Audio.sfx('menu'); G.openControls('pause'); });
    el['btn-pause-menu'].addEventListener('click', () => { BWC.Audio.sfx('menu'); G.toTitle(); });
    el['btn-respawn'].addEventListener('click', () => { BWC.Audio.sfx('select'); G.restartFromCheckpoint(); });
    el['btn-gameover-menu'].addEventListener('click', () => { BWC.Audio.sfx('menu'); G.toTitle(); });
    el['btn-exit-back'].addEventListener('click', () => { BWC.Audio.sfx('menu'); G.closeExit(); });
    // сюжет и диалоги — клик/касание = далее
    el.story.addEventListener('pointerdown', e => { if (e.target === el['story-skip']) return; e.preventDefault(); UI.clickAdv = true; });
    el['story-skip'].addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); BWC.Audio.sfx('menu'); UI.skipScript(); });
    el.dialog.addEventListener('pointerdown', e => { e.preventDefault(); UI.clickAdv = true; });
    window.addEventListener('keydown', e => { if (e.code === 'Escape') { /* обрабатывается в Game */ } });
  };

  // ============ ЭКРАНЫ ============
  UI.hideScreens = function () { document.querySelectorAll('.screen').forEach(k => k.classList.add('hidden')); };
  UI.hideStoryUI = function () { el.story.classList.add('hidden'); el.story.classList.remove('slide-mode', 'cut-mode', 'credits-mode'); };
  UI.closeDialogUI = function () { el.dialog.classList.add('hidden'); el.dialog.classList.remove('side-right'); if (el['dialog-choices']) { el['dialog-choices'].classList.add('hidden'); el['dialog-choices'].innerHTML = ''; } UI.dlg.active = false; };
  UI.hideAllOverlays = function () { UI.hideScreens(); UI.hideStoryUI(); UI.closeDialogUI(); if (UI.script) { UI.script = null; UI.cur = null; } el.banner.classList.add('hidden'); };
  UI.showTitle = function () {
    UI.hideAllOverlays(); el['title-menu'].style.display = '';
    const has = BWC.Save.has(); el['btn-continue'].disabled = !has;
    const s = BWC.Save.load();
    document.getElementById('save-info').textContent = has ? BWC.Levels.byId(s.level).number + ' · ' + BWC.Levels.byId(s.level).name + '   ·   ◆ ' + s.emeralds + ' / 7   ·   ' + U.fmtTime(s.playTime) : '';
    el.title.classList.remove('hidden');
  };
  UI.showPause = function () {
    const s = G.save, lvl = G.levelDef;
    el['pause-stats'].innerHTML = 'Уровень: <b>' + (lvl ? lvl.name : '') + '</b><br>Изумруды: ' + s.emeralds + ' / 7 · Смертей: ' + s.deaths + '<br>Время уровня: ' + U.fmtTime(G.levelTime);
    el.pause.classList.remove('hidden');
  };
  UI.hidePause = function () { el.pause.classList.add('hidden'); };
  UI.showGameOver = function () { el['gameover-sub'].textContent = 'Смертей всего: ' + G.save.deaths + ' · Изумрудов: ' + G.save.emeralds + ' / 7'; el.gameover.classList.remove('hidden'); };
  UI.hideGameOver = function () { el.gameover.classList.add('hidden'); };
  UI.showControls = function () { el['opt-touch'].checked = document.body.classList.contains('touch-on'); el['opt-sound'].checked = !BWC.Audio.isMuted(); el.controls.classList.remove('hidden'); };
  UI.hideControls = function () { el.controls.classList.add('hidden'); };
  UI.showExit = function () { el.exit.classList.remove('hidden'); };
  UI.hideExit = function () { el.exit.classList.add('hidden'); };
  UI.onMute = function (m) { if (el['opt-sound']) el['opt-sound'].checked = !m; UI.toast(m ? 'Звук выключен' : 'Звук включён', 'Звук'); };

  UI.showBanner = function (chapter, title) {
    el['banner-chapter'].textContent = chapter || ''; el['banner-title'].textContent = title || '';
    el.banner.classList.add('hidden'); void el.banner.offsetWidth; el.banner.classList.remove('hidden');
    el.banner.style.animation = 'none'; void el.banner.offsetWidth; el.banner.style.animation = '';
    clearTimeout(bannerTimer); bannerTimer = setTimeout(() => el.banner.classList.add('hidden'), 3300);
  };
  UI.hideBanner = function () { clearTimeout(bannerTimer); el.banner.classList.add('hidden'); };
  UI.toast = function (sub, title) {
    el.toast.innerHTML = '<div class="t1">' + esc(title || '') + '</div><div class="t2">' + esc(sub || '') + '</div>';
    el.toast.classList.add('hidden'); void el.toast.offsetWidth; el.toast.classList.remove('hidden');
    el.toast.style.animation = 'none'; void el.toast.offsetWidth; el.toast.style.animation = '';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 3600);
  };
  UI.fade = function (on) { el.fade.classList.toggle('on', !!on); };

  // ============ СЦЕНАРИИ ============
  UI.script = null; UI.cur = null; UI.clickAdv = false; UI.phaseT = 0; UI.sceneKey = ''; UI.sceneT = 0;
  UI.creditsPages = []; UI.creditsIdx = 0;
  const dlg = UI.dlg = { active: false, lines: [], idx: 0, chars: 0, full: '', soundT: 0 };

  UI.scriptActive = function () { return !!(UI.script && UI.script.active); };
  UI.startScript = function (steps, onDone) {
    BWC.Input.clearPressed(); UI.clickAdv = false;
    steps = (steps || []).filter(Boolean);
    UI.script = { steps, i: -1, onDone, active: true };
    UI.nextStep();
  };
  UI.nextStep = function () {
    const s = UI.script; if (!s) return;
    UI.closeDialogUI(); UI.hideStoryUI();
    while (true) {
      s.i++;
      if (s.i >= s.steps.length) { UI.finishScript(); return; }
      const st = s.steps[s.i]; if (!st) continue;
      if (st.t === 'do') { try { st.fn(G); } catch (e) { console.error('script do failed', e); } if (UI.script !== s) return; continue; }
      UI.cur = st; UI.phaseT = 0; UI.enterStep(st); return;
    }
  };
  UI.finishScript = function () {
    const s = UI.script; UI.script = null; UI.cur = null; UI.hideStoryUI(); UI.closeDialogUI(); UI.sceneKey = '';
    BWC.Input.clearPressed(); if (s && s.onDone) { try { s.onDone(); } catch (e) { console.error(e); } }
  };
  UI.skipScript = function () {
    const s = UI.script; if (!s) return;
    UI.script = null; UI.cur = null; UI.hideStoryUI(); UI.closeDialogUI(); UI.sceneKey = '';
    BWC.Input.clearPressed(); UI.clickAdv = false;
    const rest = s.steps.slice(s.i + 1);
    for (const st of rest) { if (st && st.t === 'do') { try { st.fn(G); } catch (e) { console.error(e); } } }
    if (s.onDone) { try { s.onDone(); } catch (e) { console.error(e); } }
  };
  UI.enterStep = function (st) {
    if (st.t === 'slide' || st.t === 'cut') UI.showStoryStep(st);
    else if (st.t === 'dialog') UI.openDialog(st.lines);
    else if (st.t === 'choice') UI.openChoice(st);
    else if (st.t === 'banner') UI.showBanner(st.chapter, st.title);
    else if (st.t === 'credits') UI.openCredits(st.lines);
    else if (st.t === 'wait') { }
  };
  UI.updateScript = function (dt) {
    UI.phaseT += dt;
    const st = UI.cur; if (!st) return;
    let adv = (BWC.Input.confirm() || UI.clickAdv); UI.clickAdv = false;
    if (UI.phaseT < 0.12) adv = false;
    if (st.t === 'slide' || st.t === 'cut') {
      if (adv) { BWC.Audio.sfx('select'); UI.nextStep(); }
    } else if (st.t === 'dialog') {
      UI.updateDialog(dt, adv);
    } else if (st.t === 'choice') {
      for (let i = 0; i < st.options.length && i < 3; i++) { if (BWC.Input.pressed('choice' + (i + 1))) { UI.chooseOption(i); return; } }
    } else if (st.t === 'banner') {
      if (UI.phaseT > 1.45 || (adv && UI.phaseT > 0.3)) { el.banner.classList.add('hidden'); UI.nextStep(); }
    } else if (st.t === 'wait') {
      if (UI.phaseT >= (st.dur || 0.4)) UI.nextStep();
    } else if (st.t === 'credits') {
      if (adv && UI.phaseT > 0.25) { UI.creditsNext(); return; }
      if (UI.phaseT > 8.5) UI.creditsNext();
    }
  };
  UI.fmtTextItem = function (item) {
    if (Array.isArray(item)) {
      const who = item[0], text = item[1] || '';
      if (who === 'narr') return '<p><em>' + esc(text) + '</em></p>';
      const nm = BWC.CFG.NAMES[who] !== undefined ? BWC.CFG.NAMES[who] : who;
      const cls = BWC.CFG.WHO_CLASS[who] || 'narr';
      return '<p><span class="who ' + cls + '">' + esc(nm) + ':</span> «' + esc(text) + '»</p>';
    }
    if (item === '') return '<p>&nbsp;</p>';
    return '<p>' + esc(item) + '</p>';
  };
  UI.showStoryStep = function (st) {
    const s = el.story; s.classList.remove('hidden', 'slide-mode', 'cut-mode', 'credits-mode');
    if (st.mode === 'cut') {
      s.classList.add('cut-mode');
      el['story-chapter'].textContent = st.chapter || ''; el['story-chapter'].style.display = st.chapter ? 'block' : 'none';
      el['story-title'].style.display = 'none';
    } else {
      s.classList.add('slide-mode');
      el['story-chapter'].textContent = st.chapter || ''; el['story-chapter'].style.display = st.chapter ? 'block' : 'none';
      el['story-title'].textContent = st.title || ''; el['story-title'].style.display = st.title ? 'block' : 'none';
    }
    el['story-text'].innerHTML = (st.text || []).map(UI.fmtTextItem).join('');
    el['story-hint'].textContent = 'Пробел / J / касание — далее';
    el['story-skip'].style.display = '';
    const pn = el['story-panel']; pn.style.animation = 'none'; void pn.offsetWidth; pn.style.animation = '';
    UI.sceneKey = ''; UI.sceneT = 0;
  };
  UI.openCredits = function (lines) {
    lines = (lines && lines.length) ? lines : BWC.Story.credits;
    const per = 10; UI.creditsPages = [];
    for (let i = 0; i < lines.length; i += per) UI.creditsPages.push(lines.slice(i, i + per));
    UI.creditsIdx = 0; UI.renderCreditsPage();
  };
  UI.renderCreditsPage = function () {
    const s = el.story; s.classList.remove('hidden', 'slide-mode', 'cut-mode'); s.classList.add('credits-mode');
    el['story-chapter'].textContent = 'Титры · ' + (UI.creditsIdx + 1) + ' / ' + UI.creditsPages.length; el['story-chapter'].style.display = 'block';
    el['story-title'].textContent = 'Bousya: Worlds of Chaos'; el['story-title'].style.display = 'block';
    el['story-text'].innerHTML = UI.creditsPages[UI.creditsIdx].map(l => l === '' ? '<p>&nbsp;</p>' : '<p>' + esc(l) + '</p>').join('');
    el['story-text'].style.fontSize = '22px'; el['story-text'].style.textAlign = 'center';
    el['story-hint'].textContent = 'Пробел — далее';
    el['story-skip'].style.display = '';
  };
  UI.creditsNext = function () {
    BWC.Audio.sfx('select'); UI.creditsIdx++;
    if (UI.creditsIdx >= UI.creditsPages.length) { el['story-text'].style.textAlign = ''; UI.nextStep(); return; }
    UI.renderCreditsPage();
  };

  UI.openDialog = function (lines) {
    el['dialog-choices'].classList.add('hidden'); el['dialog-choices'].innerHTML = '';
    dlg.active = true; dlg.lines = (lines || []).map(l => Array.isArray(l) ? l : ['narr', l]); dlg.idx = 0; dlg.chars = 0; dlg.soundT = 0;
    el.dialog.classList.remove('hidden'); el.dialog.style.animation = 'none'; void el.dialog.offsetWidth; el.dialog.style.animation = ''; UI.showDialogLine();
  };
  // ===== ВЫБОР ОТВЕТА (сюжетные развилки) =====
  UI.openChoice = function (st) {
    dlg.active = false; dlg.lines = []; dlg.idx = 0;
    el.dialog.classList.remove('hidden', 'side-right'); el.dialog.style.animation = 'none'; void el.dialog.offsetWidth; el.dialog.style.animation = '';
    const who = st.speaker || 'narr', names = BWC.CFG.NAMES; const name = names[who] !== undefined ? names[who] : who;
    const nameEl = el['dialog-name']; nameEl.textContent = name; nameEl.style.display = name ? 'inline-block' : 'none';
    const pc = el['dialog-portrait'].getContext('2d'); pc.imageSmoothingEnabled = false; pc.fillStyle = '#0d0920'; pc.fillRect(0, 0, 128, 128);
    let key = who; if (who === 'voice' || who === 'shard' || who === 'narr') key = 'narr';
    const pt = BWC.Art.portraits[key] || BWC.Art.portraits.narr; if (pt) pc.drawImage(pt, 0, 0, 128, 128);
    el['dialog-text'].textContent = st.prompt || '';
    el['dialog-hint'].textContent = 'Выберите ответ: 1–' + Math.min(3, st.options.length) + ' или клик';
    const box = el['dialog-choices']; box.innerHTML = ''; st._done = false;
    st.options.forEach((o, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'choice-btn' + (o.dark ? ' dark' : '');
      b.innerHTML = '<span class="key">' + (i + 1) + '</span>' + esc(o.text);
      b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); });
      b.addEventListener('click', e => { e.stopPropagation(); UI.chooseOption(i); });
      box.appendChild(b);
    });
    box.classList.remove('hidden');
  };
  UI.chooseOption = function (i) {
    const st = UI.cur; if (!st || st.t !== 'choice' || st._done) return;
    const o = st.options[i]; if (!o) return;
    st._done = true; UI.clickAdv = false;
    BWC.Audio.sfx(o.dark ? 'seal' : 'select');
    if (G) {
      if (o.key) G.flags[o.key] = o.val;
      if (o.dark) { G.flags.darkCount = (G.flags.darkCount || 0) + 1; if (G.flashScreen) G.flashScreen('#4a0a1e', 0.22); }
      if (o.key) { const log = Array.isArray(G.flags.choices) ? G.flags.choices : (G.flags.choices = []); log.push(o.key + ':' + o.val); if (G.saveSnapshot) G.saveSnapshot(); }
      if (typeof o.run === 'function') { try { o.run(G); } catch (e) { console.error('choice run', e); } }
    }
    el['dialog-choices'].classList.add('hidden'); el['dialog-choices'].innerHTML = '';
    if (o.lines && o.lines.length) { UI.cur = { t: 'dialog' }; UI.openDialog(o.lines); UI.phaseT = 0; }
    else UI.nextStep();
  };
  UI.showDialogLine = function () {
    const l = dlg.lines[dlg.idx] || ['narr', '']; const who = l[0] || 'narr', text = l[1] || '', side = l[2];
    const names = BWC.CFG.NAMES; const name = names[who] !== undefined ? names[who] : who;
    const nameEl = el['dialog-name']; nameEl.textContent = name; nameEl.style.display = name ? 'inline-block' : 'none';
    el.dialog.classList.toggle('side-right', side === 'r');
    // портрет
    const pc = el['dialog-portrait'].getContext('2d'); pc.imageSmoothingEnabled = false; pc.fillStyle = '#0d0920'; pc.fillRect(0, 0, 128, 128);
    let key = who; if (who === 'voice' || who === 'shard' || who === 'narr') key = 'narr';
    const pt = BWC.Art.portraits[key] || BWC.Art.portraits.narr;
    if (pt) pc.drawImage(pt, 0, 0, 128, 128);
    dlg.full = text; dlg.chars = 0; el['dialog-text'].textContent = '';
    el['dialog-hint'].textContent = 'Пробел / J — далее';
  };
  UI.updateDialog = function (dt, adv) {
    if (!dlg.active) return;
    if (dlg.chars < dlg.full.length) {
      dlg.chars = Math.min(dlg.full.length, dlg.chars + dt * 70);
      if (adv) { dlg.chars = dlg.full.length; adv = false; }
      const n = Math.floor(dlg.chars);
      el['dialog-text'].textContent = dlg.full.slice(0, n) + (n < dlg.full.length ? '▌' : '');
      dlg.soundT -= dt; if (dlg.soundT <= 0) { dlg.soundT = 0.07; BWC.Audio.sfx('text'); }
    }
    if (adv && dlg.chars >= dlg.full.length) {
      dlg.idx++;
      if (dlg.idx >= dlg.lines.length) { UI.nextStep(); }
      else { BWC.Audio.sfx('menu'); UI.showDialogLine(); }
    }
  };

  // информация о сцене для рендера
  UI.sceneInfo = function (dt) {
    if (!UI.script || !UI.cur) return { active: false };
    const st = UI.cur;
    if (st.t === 'credits') return { active: true, name: 'credits', t: UI.phaseT, k: 0 };
    if (st.t === 'slide' || st.t === 'cut') {
      const name = st.scene || 'ambient';
      if (UI.sceneKey !== UI.script.i + ':' + name) { UI.sceneKey = UI.script.i + ':' + name; UI.sceneT = 0; }
      UI.sceneT += dt || 0;
      const len = Math.max(2.5, (st.text ? st.text.length : 3) * 1.25);
      return { active: true, name, t: UI.sceneT, k: Math.min(1, UI.sceneT / len) };
    }
    return { active: false };
  };

  // ============ HUD ============
  let vignette = null;
  function makeVignette() { const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const c = cv.getContext('2d'); const g = c.createRadialGradient(640, 360, 260, 640, 360, 760); g.addColorStop(0, 'rgba(4,2,12,0)'); g.addColorStop(1, 'rgba(4,2,12,.62)'); c.fillStyle = g; c.fillRect(0, 0, 1280, 720); return cv; }
  UI.drawVignette = function (ctx) { if (!vignette) vignette = makeVignette(); ctx.drawImage(vignette, 0, 0, ctx.canvas.width, 720); };
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function txt(ctx, s, x, y, font, fill, align, stroke, sw) {
    ctx.save(); ctx.font = font; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    if (stroke) { ctx.lineWidth = sw || 4; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = fill; ctx.fillText(s, x, y); ctx.restore();
  }
  function wrap(ctx, text, maxW) { const words = String(text).split(' '), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }

  UI.drawHUD = function (ctx, game) {
    const G2 = game || G, p = G2.player; if (!p || !G2.levelDef) return;
    if (UI.scriptActive()) return;
    const A = BWC.Art, C = BWC.CFG;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    // ---- левая панель ----
    const extra=ctx.canvas.width-1280;
    ctx.save();ctx.translate(G2.safeLeft || 0,0);
    const px=18, py=16, pw=318, ph=120;
    const jade=p.char==='daughter'?'#c1a4ff':'#70f5d5';
    const panel=ctx.createLinearGradient(px,py,px+pw,py+ph);
    panel.addColorStop(0,'#0a162cf7');panel.addColorStop(1,'#10162fd9');
    rr(ctx,px,py,pw,ph,14);ctx.fillStyle=panel;ctx.fill();
    ctx.strokeStyle='#8bb8c47a';ctx.lineWidth=2;ctx.stroke();
    ctx.save();ctx.beginPath();ctx.arc(69,65,36,0,Math.PI*2);ctx.clip();
    ctx.drawImage(A.portraits[p.char],29,25,80,80);ctx.restore();
    ctx.beginPath();ctx.arc(69,65,37,0,Math.PI*2);ctx.strokeStyle=jade;ctx.stroke();
    ctx.beginPath();ctx.arc(69,65,41,-2.7,-.45);ctx.strokeStyle='#ffdb90';ctx.stroke();
    txt(ctx,C.PLAYER[p.char].name,122,43,'bold 18px Segoe UI, Arial', '#fff1ca','left');
    ctx.drawImage(A.SPR.emerald[Math.floor(G2.time*3)%5],253,22,24,24);
    txt(ctx,G2.save.emeralds+' / 7',320,41,'bold 16px Consolas, monospace',jade,'right');
    for(let i=0;i<p.maxHp;i++){
      ctx.globalAlpha=i<p.hp?1:.23;ctx.drawImage(A.SPR.heart[0],120+i*25,50,24,24);
    }
    ctx.globalAlpha=1;
    const bx=122,by=82,bw=196,mana=Math.round(bw*U.clamp(p.mana/p.maxMana,0,1));
    ctx.fillStyle='#05091c';ctx.fillRect(bx-2,by-2,bw+4,14);
    const bar=ctx.createLinearGradient(bx,0,bx+bw,0);bar.addColorStop(0,'#596eff');bar.addColorStop(1,'#4df7ef');
    ctx.fillStyle=bar;ctx.fillRect(bx,by,mana,10);ctx.fillStyle='#ffffff70';ctx.fillRect(bx,by,mana,2);
    ctx.fillStyle='#09133199';for(let i=1;i<5;i++)ctx.fillRect(bx+Math.round(i*bw/5),by,2,10);
    // способности-индикаторы (строка иконок)
    const ab = G2.abilities(); const chips = [];
    if (p.hasVision()) chips.push(['V', 'зрение', !!G2.vision]);
    if (p.char === 'mother' && ab.flash) chips.push(['L', 'вспышка', p.specialCdT <= 0 && p.mana >= C.COSTS.flash]);
    if (p.char === 'daughter') chips.push(['L', 'взгляд', p.specialCdT <= 0 && p.mana >= C.COSTS.gaze]);
    if (p.char === 'koto') chips.push(['L', 'луч', p.specialCdT <= 0 && p.mana >= C.COSTS.ray]);
    chips.unshift(['K', p.dashCdT > 0 ? p.dashCdT.toFixed(1) : 'рывок', p.dashCdT <= 0 && (p.char === 'koto' || !p.hasEDash() || p.mana >= (p.cfg.eDashCost || 0))]);
    if(G2.canSwap()) chips.push(['Tab','',true]);
    let cx0 = px + 12;
    for (const ch of chips) { const label = ch[0] + ' ' + ch[1]; ctx.font = '12px Consolas, monospace'; const w = ctx.measureText(label).width + 12; rr(ctx, cx0, py + 92, w, 20, 5); ctx.fillStyle = ch[2] ? 'rgba(95,240,164,.16)' : 'rgba(255,255,255,.05)'; ctx.fill(); ctx.strokeStyle = ch[2] ? 'rgba(95,240,164,.55)' : 'rgba(160,150,200,.25)'; ctx.lineWidth = 1; ctx.stroke(); txt(ctx, label, cx0 + 6, py + 106, '12px Consolas, monospace', ch[2] ? '#bff7dc' : '#8f84b5', 'left'); cx0 += w + 5; if (cx0 > px + pw - 40) break; }

    // ---- справа сверху: уровень и цель ----
    ctx.restore();ctx.save();ctx.translate(extra-(G2.safeRight || 0),0);
    const lvl = G2.levelDef;
    const shade=ctx.createLinearGradient(797,0,1280,0);
    shade.addColorStop(0,'#080e2200');shade.addColorStop(.32,'#080e2299');shade.addColorStop(1,'#080e22dc');
    ctx.fillStyle=shade;ctx.fillRect(797,10,483,94);ctx.fillStyle=jade;ctx.fillRect(1275,15,4,83);
    txt(ctx, ((lvl.chapter ? lvl.chapter + ' · ' : '') + lvl.name).toUpperCase(), 1262, 32, 'bold 17px Consolas, "Courier New", monospace', '#ffd76a', 'right', 'rgba(8,4,20,.92)', 5);
    if (G2.objective) {
      ctx.save(); ctx.font = '15px "Segoe UI", Arial, sans-serif'; const lines = wrap(ctx, G2.objective, 440); ctx.textAlign = 'right'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#f0e9ff'; ctx.lineJoin = 'round';
      lines.slice(0, 3).forEach((ln, i) => { const y = 56 + i * 20; ctx.strokeText(ln, 1262, y); ctx.fillText(ln, 1262, y); }); ctx.restore();
    }
    ctx.restore();ctx.translate(extra/2,0);
    // ---- индикатор тени ----
    if (lvl.hasStealth) {
      const hidden = p.hidden; const label = hidden ? 'ВЫ В ТЕНИ — ВАС НЕ ВИДНО' : 'ВАС ВИДНО — ПРЯЧЬТЕСЬ В ТЕНЬ';
      ctx.save(); ctx.font = 'bold 15px Consolas, monospace'; const w = ctx.measureText(label).width + 28; rr(ctx, 640 - w / 2, 24, w, 30, 15);
      ctx.fillStyle = hidden ? 'rgba(20,70,50,.82)' : 'rgba(70,24,36,.8)'; ctx.fill(); ctx.strokeStyle = hidden ? 'rgba(125,240,176,.8)' : 'rgba(255,120,140,.6)'; ctx.lineWidth = 1.5; ctx.stroke();
      txt(ctx, label, 640, 45, 'bold 15px Consolas, monospace', hidden ? '#bff7dc' : '#ffc4cc', 'center'); ctx.restore();
    }
    // ---- полоса босса ----
    if (G2.boss && !G2.boss.dead) {
      const b = G2.boss, w = 520, x = 640 - w / 2, y = 100;
      const fl = b.hpFlashT > 0 ? Math.min(1, b.hpFlashT / 0.24) : 0;
      const nm = b.name + (b.phaseNames && b.phaseNames[b.phase] ? ' · ' + b.phaseNames[b.phase] : (b.type === 'murka' && b.phase ? ' · Фаза ' + b.phase : ''));
      txt(ctx, nm, 640 + (fl > 0 ? Math.sin(G2.time * 70) * fl * 2.5 : 0), y - 12, 'bold 20px Georgia, "Times New Roman", serif', fl > 0 ? '#ffffff' : '#ffe6a8', 'center', 'rgba(8,4,20,.95)', 6);
      if (fl > 0) { ctx.save(); ctx.shadowColor = '#ff3b5a'; ctx.shadowBlur = 20 * fl; rr(ctx, x - 5, y - 5, w + 10, 28, 7); ctx.strokeStyle = 'rgba(255,120,140,' + (0.8 * fl).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
      rr(ctx, x - 5, y - 5, w + 10, 28, 7); ctx.fillStyle = 'rgba(8,5,20,.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,214,120,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      rr(ctx, x, y, w, 18, 4); ctx.fillStyle = '#2a0f22'; ctx.fill();
      const fr = U.clamp(b.hp / b.maxHp, 0, 1);
      if (fr > 0) { ctx.save(); rr(ctx, x, y, Math.max(4, w * fr), 18, 4); const bg = ctx.createLinearGradient(x, y, x, y + 18); bg.addColorStop(0, '#ff8a98'); bg.addColorStop(0.5, '#ff3b5a'); bg.addColorStop(1, '#a81c36'); ctx.fillStyle = bg; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.5 * fl).toFixed(3) + ')'; ctx.fillRect(x + 2, y + 2, Math.max(0, w * fr - 4), 4); if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (0.45 * fl).toFixed(3) + ')'; ctx.fillRect(x, y, w * fr, 18); } ctx.restore(); }
      const total = (b.type === 'murka' || b.type === 'lion') ? 3 : 0;
      if (total) for (let i = 1; i < total; i++) { const mx = x + w * (1 - i / total); const pulse = 0.55 + 0.45 * Math.sin(G2.time * 4 + i); ctx.fillStyle = 'rgba(255,230,168,' + (0.45 + 0.55 * pulse).toFixed(3) + ')'; ctx.fillRect(mx - 1.5, y - 3, 3, 24); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(mx - 0.5, y - 3, 1, 24); }
    }
    // ---- тренировка ----
    if (G2.train) {
      let msg = '';
      if (G2.train.type === 'bolts') msg = 'Уклоняйтесь от стрел! Попаданий: ' + G2.train.hits + ' / ' + G2.train.maxHits + ' · Осталось: ' + Math.max(0, Math.ceil(G2.train.dur - G2.train.t)) + ' с';
      else if (G2.train.type === 'runes') msg = 'Зажгите руны Изумрудной Вспышкой (L)! Осталось: ' + G2.world.countChar('S');
      else if (G2.train.type === 'crystal') msg = 'Отбейте теней Техно-Кота! Осталось: ' + G2.countCrystalShadows();
      if (msg) { ctx.save(); ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif'; const w = ctx.measureText(msg).width + 30; rr(ctx, 640 - w / 2, 140, w, 32, 8); ctx.fillStyle = 'rgba(10,7,24,.7)'; ctx.fill(); ctx.strokeStyle = 'rgba(125,240,176,.5)'; ctx.lineWidth = 1.2; ctx.stroke(); txt(ctx, msg, 640, 162, 'bold 17px "Segoe UI", Arial, sans-serif', '#d9ffec', 'center'); ctx.restore(); }
    }
    // ---- крупный текст (фазы боссов) ----
    if (G2.bigText && G2.bigText.t > 0) {
      const bt = G2.bigText, gone = bt.max - bt.t, a = Math.min(1, bt.t * 3.2) * Math.min(1, gone * 4 && 1);
      const pop = 1 + 0.26 * Math.max(0, 1 - gone * 8);
      const col = bt.color || '#ffd76a';
      ctx.save(); ctx.globalAlpha = U.clamp(Math.min(1, gone * 12) * Math.min(1, bt.t * 3.5), 0, 1);
      ctx.translate(640, 250); ctx.scale(pop, pop);
      // подложка-сияние
      ctx.save(); ctx.globalAlpha *= 0.55; const grd = ctx.createRadialGradient(0, -14, 20, 0, -14, 340); grd.addColorStop(0, 'rgba(8,4,22,.72)'); grd.addColorStop(1, 'rgba(8,4,22,0)'); ctx.fillStyle = grd; ctx.fillRect(-360, -110, 720, 190); ctx.restore();
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.font = 'italic bold 50px Georgia, "Times New Roman", serif';
      ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(8,4,20,.95)'; ctx.strokeText(bt.text, 0, 0);
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.fillStyle = col; ctx.fillText(bt.text, 0, 0); ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillText(bt.text, 0, -2);
      // декоративные линии
      ctx.strokeStyle = col; ctx.globalAlpha *= 0.55; ctx.lineWidth = 2;
      const lw = Math.max(120, ctx.measureText(bt.text).width * 0.5 + 30) * Math.min(1, gone * 5);
      ctx.beginPath(); ctx.moveTo(-lw, 14); ctx.lineTo(-40, 14); ctx.moveTo(40, 14); ctx.lineTo(lw, 14); ctx.stroke();
      ctx.globalAlpha = U.clamp(Math.min(1, gone * 12) * Math.min(1, bt.t * 3.5), 0, 1);
      if (bt.sub) { ctx.font = 'italic 22px Georgia, "Times New Roman", serif'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,4,20,.95)'; ctx.strokeText(bt.sub, 0, 42); ctx.fillStyle = '#f0e9ff'; ctx.fillText(bt.sub, 0, 42); }
      ctx.restore();
    }
    // ---- подсказка внизу ----
    const action=G2.actionAt(p);
    if(action){
      const label='E  ·  '+action.label;
      ctx.save();ctx.font='bold 19px Segoe UI, Arial';
      const w=ctx.measureText(label).width+42;
      rr(ctx,640-w/2,626,w,42,10);ctx.fillStyle='#08182df2';ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle='#7ff4d0';ctx.stroke();
      txt(ctx,label,640,654,ctx.font,'#fff4c4','center');ctx.restore();
    } else if (lvl.hints && !G2.train) {
      for (const h of lvl.hints) { if (p.cx >= h.x1 && p.cx < h.x2 && (!h.yMax || p.y < h.yMax)) {
        ctx.save(); ctx.font = '15px "Segoe UI", Arial, sans-serif'; const w = ctx.measureText(h.text).width + 34; rr(ctx, 640 - w / 2, 678, w, 30, 15); ctx.fillStyle = 'rgba(8,5,20,.68)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,214,120,.28)'; ctx.lineWidth = 1; ctx.stroke(); txt(ctx, h.text, 640, 698, '15px "Segoe UI", Arial, sans-serif', '#e9defc', 'center'); ctx.restore(); break; } }
    }
    // ---- шёпот (всплывающий текст) ----
    if (G2.whispers && G2.whispers.length) {
      for (const w of G2.whispers) { const a = Math.min(1, w.t * 3) * Math.min(1, (w.max - w.t) * 1.5); ctx.save(); ctx.globalAlpha = U.clamp(a, 0, 1); txt(ctx, w.text, w.x, w.y - w.t * 26, 'italic 22px Georgia, "Times New Roman", serif', '#bfe6ff', 'center', 'rgba(4,10,24,.9)', 5); ctx.restore(); }
    }
    ctx.restore();
  };
})();
