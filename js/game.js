(function () {
  'use strict';
  const BWC = window.BWC, U = BWC.U, T = 32, CFG = BWC.CFG, STEP = CFG.STEP;
  let canvas = null, ctx = null, stage = null;

  const G = BWC.Game = {
    state: 'title', time: 0, acc: 0, last: 0, levelTime: 0, deadT: 0,
    save: null, flags: {}, levelDef: null, levelId: 0, world: null, player: null, boss: null, ents: [],
    camera: { x: 0, y: 0 }, shakeT: 0, shakeMag: 0, hitStopT: 0, hurtFlash: 0, camShakeT: 0,
    vision: false, partnerChar: null, partnerPos: { x: 0, y: 0 }, objective: '', checkpoint: { x: 0, y: 0, idx: -1 },
    train: null, arenaLock: null, pendingFinal: false, finishing: false, whispers: [], bigText: { text: '', t: 0, max: 1.6 },
    // Эпичные эффекты: вспышка экрана, замедление, кинополосы, наезд камеры, молнии.
    flash: { a: 0, color: '#ffffff' }, slowT: 0, slowScale: 1, cineT: 0, cineMax: 0, zoomPunch: 0,
    lightningT: 4, lightningFlash: 0, heartT: 0,
    says: [], bossRun: null, badEndToast: false,
    controlsFrom: 'title', exiting: false, timers: [], debug: {}
  };

  // ================= ЭПИЧНЫЕ ЭФФЕКТЫ =================
  G.flashScreen = function (color, strength) { G.flash.color = color || '#ffffff'; G.flash.a = Math.max(G.flash.a, strength === undefined ? 0.5 : strength); };
  G.slowmo = function (t, scale) {
    if (BWC.options && BWC.options.calm) return;
    const sc = scale || 0.4;
    if (G.slowT > 0) { G.slowScale = Math.min(G.slowScale, sc); G.slowT = Math.max(G.slowT, t); }
    else { G.slowScale = sc; G.slowT = t; }
  };
  G.cinematic = function (t) { G.cineT = Math.max(G.cineT, t); G.cineMax = Math.max(G.cineMax, t); };
  G.punch = function (amt) { G.zoomPunch = Math.max(G.zoomPunch || 0, amt); };
  G.resetSpectacle = function () { G.flash.a = 0; G.slowT = 0; G.slowScale = 1; G.cineT = 0; G.cineMax = 0; G.zoomPunch = 0; G.lightningFlash = 0; G.heartT = 0; };

  G.abilities = function () { return G.save.abilities; };
  G.visionOn = function () { return !!G.vision; };

  // ================= ЗАПУСК =================
  Object.defineProperty(G, 'state', { get() { return G._state || 'title'; }, set(v) { G._state = v; }, configurable: true });
  Object.defineProperty(G, 'bossActive', { get() { return !!(G.boss && !G.boss.dead); }, configurable: true });
  G.frameCount = 0;
  G.tickOnce = function (dt) {
    BWC.Input.update(); G.updateAmbient(dt || STEP);
    if (G.state === 'play') { G.acc += (dt || STEP) * (G.slowT > 0 ? Math.max(0.2, G.slowScale) : 1); let n = 0; while (G.acc >= STEP && n < 6) { G.stepGame(STEP); G.acc -= STEP; n++; if (G.state !== 'play') break; } }
    try { G.render(dt || STEP); } catch (e) { console.error('render error', e); }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { G.last = performance.now(); G.acc = 0; } });

  G.debugScene = null;
  G.init = function () {
    canvas = document.getElementById('game'); ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
    stage = document.getElementById('stage');
    BWC.Art.init();
    G.save = BWC.Save.load() || BWC.Save.defaults();
    BWC.Input.init(); BWC.UI.init(G); BWC.Menu.init(G);
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    document.addEventListener('gesturestart', e => e.preventDefault());
    resize();
    G.toTitle();
    G.last = performance.now();
    requestAnimationFrame(loop);
  };
  function resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const scale = Math.min(w / CFG.VIEW_W, h / CFG.VIEW_H);
    G.phoneView = BWC.Input.isTouchDevice() && Math.min(w,h) <= 600;
    // Expand the canvas, not the pixels. Keep the 16:9 simulation and safe frame.
    const width = Math.ceil(w / scale / 2) * 2;
    if (canvas.width !== width) canvas.width = width;
    stage.style.width = width + 'px';
    stage.style.transform = 'translate(' + (w-width*scale)/2 + 'px,' + (h-CFG.VIEW_H*scale)/2 + 'px) scale(' + scale + ')';
    const css = getComputedStyle(stage);
    G.safeLeft = Math.ceil((parseFloat(css.getPropertyValue('--safe-left')) || 0) / scale);
    G.safeRight = Math.ceil((parseFloat(css.getPropertyValue('--safe-right')) || 0) / scale);
    stage.style.setProperty('--side-pad', Math.max(G.safeLeft,G.safeRight) + 'px');
    stage.style.setProperty('--extra', (width-CFG.VIEW_W)/2 + 'px');
  }
  G.after = function (sec, fn) { G.timers.push({ t: sec, fn }); };

  function loop(ts) {
    requestAnimationFrame(loop);
    G.frameCount++;
    const raw = (ts - G.last) / 1000; G.last = ts;
    if (document.hidden) return;
    const dt = Math.min(0.1, raw > 0 ? raw : 0.016);
    BWC.Input.update();
    G.updateAmbient(dt);
    if (G.state === 'play') {
      G.acc += dt * (G.slowT > 0 ? Math.max(0.2, G.slowScale) : 1); let n = 0;
      while (G.acc >= STEP && n < 5) { G.stepGame(STEP); G.acc -= STEP; n++; if (G.state !== 'play') break; }
      if (n >= 5) G.acc = 0;
    } else G.acc = 0;
    try { G.render(dt); } catch (e) { console.error('render error', e); }
  }

  G.updateAmbient = function (dt) {
    G.time += dt;
    const hideTouch = G.state !== 'play' || BWC.UI.scriptActive();
    if (hideTouch && BWC.Input.joy.active) BWC.Input.resetJoy();
    document.getElementById('touch').classList.toggle('hidden', hideTouch);
    if (G.shakeT > 0) G.shakeT -= dt;
    if (G.hurtFlash > 0) G.hurtFlash -= dt;
    if (G.bigText.t > 0) G.bigText.t -= dt;
    // затухание эпичных эффектов
    if (G.flash.a > 0) G.flash.a = Math.max(0, G.flash.a - dt * 2.1);
    if (G.slowT > 0) { G.slowT -= dt; if (G.slowT <= 0) { G.slowT = 0; G.slowScale = 1; } }
    if (G.cineT > 0) G.cineT = Math.max(0, G.cineT - dt);
    if (G.zoomPunch > 0) G.zoomPunch = G.zoomPunch < 0.002 ? 0 : G.zoomPunch * Math.exp(-dt * 3.4);
    if (G.lightningFlash > 0) G.lightningFlash = Math.max(0, G.lightningFlash - dt * 2.4);
    // грозовое небо и сердцебиение на последнем сердце
    if (G.state === 'play' && G.world && !(BWC.options && BWC.options.calm)) {
      const th = G.world.theme, stormy = th === 'night' || th === 'canyon' || th === 'void' || th === 'tech';
      if (stormy) { G.lightningT -= dt; if (G.lightningT <= 0) { G.lightningT = U.rand(4.2, 8.5); G.lightningFlash = 1; G.stormStrike = 1; BWC.Audio.sfx('thunder'); } }
      const p = G.player;
      if (p && p.alive && p.hp === 1 && p.maxHp > 1) { G.heartT -= dt; if (G.heartT <= 0) { G.heartT = 0.95; BWC.Audio.sfx('heartbeat'); } } else G.heartT = 0;
    }
    for (let i = G.timers.length - 1; i >= 0; i--) { const tm = G.timers[i]; tm.t -= dt; if (tm.t <= 0) { G.timers.splice(i, 1); try { tm.fn(); } catch (e) { console.error(e); } } }
    if (BWC.UI.scriptActive()) { BWC.UI.updateScript(dt); BWC.Input.clearPressed(); G.handlePending(); return; }
    G.handlePending();
    if (BWC.Menu.update(G)) return;
    if (G.state === 'play' && BWC.Input.pressed('pause')) { G.pauseGame(); return; }
  };
  G.handlePending = function () {
    if (BWC.UI.scriptActive()) return;
    if (G.pendingFinal) { G.pendingFinal = false; G.startLevel(8, { intro: true }); return; }
    if (G.finishing) { G.finishing = false; const bad = G.badEndToast; G.badEndToast = false; G.toTitle(); if (bad) BWC.UI.toast('Лев666 победил в Торге. Истинная концовка ждёт за другим выбором.', 'Плохая концовка'); }
  };

  // ================= МЕНЮ И ПЕРЕХОДЫ =================
  G.toTitle = function () {
    G.timers.length = 0; BWC.Input.clearPressed();
    G.state = 'title'; G.world = null; G.player = null; G.boss = null; G.ents = []; G.levelDef = null; G.train = null; G.arenaLock = null; G.partnerChar = null; G.exiting = false; G.pendingFinal = false;
    G.says = []; G.bossRun = null;
    G.resetSpectacle(); BWC.FX.reset(); BWC.UI.hideAllOverlays(); BWC.UI.showTitle();
    BWC.Audio.setIntensity(0); BWC.Audio.playMusic('forest', 0);
  };
  G.newGame = function () {
    G.save = BWC.Save.newGame(); G.flags = G.save.flags = {};
    G.state = 'loading'; BWC.UI.hideScreens(); BWC.Audio.unlock(); BWC.UI.fade(true);
    G.after(0.4, () => {
      G.state = 'story'; BWC.UI.hideAllOverlays(); BWC.UI.fade(false);
      BWC.Audio.playMusic('temple', 0);
      G.runScript(BWC.Story.prologue(), () => { G.startLevel(BWC.Levels[0].id, { intro: true }); });
    });
  };
  G.continueGame = function () {
    const s = BWC.Save.load(); if (!s || !s.started) return;
    G.save = s; G.flags = s.flags || {};
    G.state = 'loading'; BWC.UI.hideScreens(); BWC.Audio.unlock(); BWC.UI.fade(true);
    G.after(0.35, () => { G.startLevel(s.level, { fromSave: true, cp: s.cp }); BWC.UI.fade(false); });
  };
  G.openControls = function (from) { G.controlsFrom = from || 'title'; if (from === 'pause') BWC.UI.hidePause(); else BWC.UI.hideScreens(); G.state = 'controls'; BWC.UI.showControls(); };
  G.closeControls = function () { BWC.UI.hideControls(); if (G.controlsFrom === 'pause') { G.state = 'pause'; BWC.UI.showPause(); } else { G.state = 'title'; BWC.UI.showTitle(); } };
  G.showExit = function () { G.state = 'exit'; BWC.UI.showExit(); };
  G.closeExit = function () { BWC.UI.hideExit(); G.state = 'title'; };
  G.pauseGame = function () { if (G.state !== 'play' || BWC.UI.scriptActive()) return; G.saveSnapshot(); G.state = 'pause'; BWC.UI.showPause(); };
  G.resumeGame = function () { if (G.state !== 'pause') return; BWC.UI.hidePause(); BWC.Input.clearPressed(); G.state = 'play'; };
  G.showGameOver = function () { if (G.state !== 'play') return; G.state = 'gameover'; BWC.UI.showGameOver(); };
  G.restartFromCheckpoint = function () {
    const cp = G.checkpoint; BWC.UI.hideGameOver(); BWC.Input.clearPressed();
    G.startLevel(G.levelId, { respawn: true, cp: { x: cp.x, y: cp.y, idx: cp.idx }, skipIntro: true });
  };

  // ================= УРОВНИ =================
  G.startLevel = function (id, opts) {
    opts = opts || {};
    const def = BWC.Levels.byId(id); if (!def) return;
    G.levelDef = def; G.levelId = id; G.levelTime = opts.respawn ? G.levelTime : opts.fromSave ? (G.save.elapsed || 0) : 0; G.deadT = 0; G.exiting = false; G.pendingFinal = false;
    G.save.level = id; G.flags = G.save.flags = G.flags || {};
    G.interactBuffer=0;
    if (def.player === 'koto') G.save.abilities.flight = true;
    BWC.UI.hideAllOverlays(); BWC.UI.fade(false);
    G.buildLevel(opts);
    BWC.Audio.playMusic(def.music, 0);
    const skipIntro = opts.skipIntro || (opts.respawn) || (opts.fromSave && opts.cp && opts.cp.idx >= 0 && opts.cp.x);
    if (!skipIntro && def.intro) {
      G.state = 'story';
      const steps = def.intro(G);
      if (steps && steps.length) { G.runScript(steps, () => G.beginPlay()); }
      else G.beginPlay();
    } else G.beginPlay();
  };
  G.buildLevel = function (opts) {
    const def = G.levelDef;
    G.world = new BWC.World(def, G);
    G.ents = []; BWC.FX.reset(); G.boss = null; G.train = null; G.arenaLock = null; G.vision = false; G.partnerChar = null; G.whispers = [];
    if (def.onLoad) def.onLoad(G);
    for (const key of Array.isArray(G.flags.broken) ? G.flags.broken : []) {
      const [level, x, y] = String(key).split(',').map(Number);
      if (level === def.id && Number.isInteger(x) && Number.isInteger(y) && ['S','K'].includes(G.world.tileAt(x,y))) G.world.setTile(x,y,' ');
    }
    BWC.Ent.fromWorld(G, G.world);
    G.actions = (def.actions || []).slice();
    if (def.stones) G.world.specials.r.forEach((stone,i)=>{
      G.actions.push({x:stone.x+16,y:stone.y+16,range:64,label:'Слушать камень',run(g){
        g.whisper(def.stones[i%def.stones.length]); BWC.Audio.sfx('whisper');
      }});
    });
    for(const door of G.world.doors) G.actions.push({
      x:door.x+16,y:door.y-8,range:82,door:true,label:'Пройти в ворота',run:g=>g.tryDoor(door)
    });
    const char = def.player || 'mother'; const cw = CFG.PLAYER[char].hitW;
    let cx, bottom, cpIdx = -1;
    if (opts && opts.cp && opts.cp.x && (opts.fromSave || opts.respawn)) { cx = opts.cp.x; bottom = opts.cp.y; cpIdx = opts.cp.idx !== undefined ? opts.cp.idx : -1; }
    else { cx = def.start.x + cw / 2; bottom = def.start.y; }
    // Старый старт ущелья находился под закрытой площадкой вне шахты.
    if (def.id === 2 && bottom >= 119 * T && cx >= 7 * T) cx = def.start.x + cw / 2;
    G.player = new BWC.Player(G, char, cx - cw / 2, bottom);
    G.checkpoint = { x: cx, y: bottom, idx: cpIdx };
    G.camera.x = U.clamp(cx - 640, 0, Math.max(0, G.world.pw - 1280));
    G.camera.y = U.clamp(bottom - 120 - 360, 0, Math.max(0, G.world.ph - 720));
    G.objective = ''; G.deadT = 0; G.bigText.t = 0; G.hurtFlash = 0; G.hitStopT = 0; G.shakeT = 0;
    G.says = []; G.bossRun = null;
    G.resetSpectacle(); G.lightningT = U.rand(2.5, 6);
  };
  G.beginPlay = function () {
    G.state = 'play'; BWC.UI.hideAllOverlays(); BWC.UI.fade(false); BWC.Input.clearPressed();
    const def = G.levelDef; if (!def) return;
    BWC.Audio.playMusic(def.music, 0);
    BWC.UI.showBanner(def.chapter || '', def.name);
    G.updateObjective();
    G.saveSnapshot();
  };
  G.updateObjective = function () { if (G.levelDef && G.levelDef.objective) { try { G.objective = G.levelDef.objective(G); } catch (e) { } } };
  G.saveSnapshot = function () {
    if (!G.levelDef) return; const s = G.save;
    s.level = G.levelId; s.flags = G.flags; s.cp = { x: G.checkpoint.x, y: G.checkpoint.y, idx: G.checkpoint.idx };
    s.elapsed = G.levelTime;
    G.countEmeralds(); BWC.Save.save(s);
  };
  G.exitLevel = function () {
    if (G.exiting) return; const def = G.levelDef; G.exiting = true;
    G.save.best[def.id] = Math.min(G.save.best[def.id] || 1e9, G.levelTime);
    G.saveSnapshot();
    BWC.FX.ring(G.player.cx, G.player.cy, '#ffffff', 10, 160, 0.5, 6);
    const nextId = def.next;
    const go = () => { G.exiting = false; G.startLevel(nextId, { intro: true }); };
    if (def.outro) {
      const st = def.outro(G);
      if (st && st.length) { G.state = 'story'; BWC.UI.fade(true); G.after(0.32, () => { BWC.UI.fade(false); G.runScript(st, go); }); return; }
    }
    go();
  };
  G.gotoFinal = function () { G.save.best[G.levelId] = G.levelTime; G.pendingFinal = true; };
  G.finishGame = function () { G.save.best[8] = G.levelTime; G.save.completed = true; G.save.goodEnd = true; G.flags.completed = true; G.saveSnapshot(); G.finishing = true; };
  G.playBadEnding = function () {
    if (G.flags.badEnded) return;
    G.flags.badEnded = true; G.flags.badEnd = true; G.save.badEnd = true;
    const b = G.boss; if (b) { b.dead = true; b.invuln = true; b.illusion = null; G.boss = null; }
    G.arenaLock = null; G.train = null; BWC.Audio.setIntensity(0); BWC.Audio.sfx('bossDown');
    G.shake(18); G.slowmo(0.6, 0.3); G.flashScreen('#ff2a4a', 0.5); G.punch(0.14);
    G.runScript(BWC.Story.bad_ending(), () => { G.saveSnapshot(); G.badEndToast = true; G.finishing = true; });
  };

  // ================= СКРИПТЫ =================
  G.scriptBusy = function () { return BWC.UI.scriptActive(); };
  G.runScript = function (steps, onDone) {
    G.interactBuffer=0;
    const level = G.levelId;
    BWC.UI.startScript(steps, () => {
      if (onDone) onDone();
      if (G.state === 'play' && G.levelId === level && !G.pendingFinal && !G.finishing && !G.scriptBusy()) G.saveSnapshot();
    });
  };

  // ================= СНАБЖЕНИЕ / СПОСОБНОСТИ =================
  G.giveAbility = function (name) {
    const ab = G.abilities(); if (ab[name]) return; ab[name] = true;
    const info = CFG.ABILITIES[name]; BWC.Audio.sfx('unlock'); BWC.UI.toast(info ? info.name : name, 'Получена способность');
    const p = G.player; if (p) { BWC.FX.ring(p.cx, p.cy, '#9dffd0', 14, 230, 0.6, 8); BWC.FX.ring(p.cx, p.cy, '#ffffff', 8, 130, 0.4, 5); BWC.FX.burst(p.cx, p.cy, 'green', 26, 280, { r: 9 }); }
    G.flashScreen('#9dffd0', 0.28); G.punch(0.08);
    G.saveSnapshot(); G.updateObjective();
  };
  G.setTransformed = function (v) { G.save.transformed = !!v; if (v) { BWC.FX.ring(G.player.cx, G.player.cy, '#ffffff', 14, 220, 0.6, 8); BWC.FX.burst(G.player.cx, G.player.cy, 'white', 26, 240, { r: 9 }); } };
  G.toggleVision = function () {
    if (!G.player || !G.player.hasVision()) return;
    G.vision = !G.vision; BWC.Audio.sfx(G.vision ? 'hack' : 'menu');
    BWC.FX.ring(G.player.cx, G.player.cy, '#5ff2b4', 10, 90, 0.35, 4);
    if (G.world) G.world.vision = G.vision;
  };
  G.countEmeralds = function () {
    const t = G.flags.taken || []; let n = 0; for (const k of t) if (k.indexOf('E:') === 0) n++;
    G.save.emeralds = Math.min(7, n); return G.save.emeralds;
  };
  G.collectEmerald = function (pk) {
    const f = G.flags; if (!Array.isArray(f.taken)) f.taken = [];
    const key = pk.key || ('E:' + pk.tx + ',' + pk.ty); if (!f.taken.includes(key)) f.taken.push(key);
    const n = G.countEmeralds();
    BWC.Audio.sfx('emerald'); BWC.FX.ring(pk.cx, pk.cy, '#5ff2b4', 12, 200, 0.65, 7); BWC.FX.ring(pk.cx, pk.cy, '#ffffff', 8, 130, 0.45, 5); BWC.FX.burst(pk.cx, pk.cy, 'green', 34, 280, { r: 10, life: 0.75 }); BWC.FX.burst(pk.cx, pk.cy, 'white', 16, 200, { r: 8 });
    G.flashScreen('#7dffd0', 0.38); G.slowmo(0.5, 0.38); G.punch(0.12); G.shake(10);
    G.bigText = { text: 'Изумруд Кош-Хаоса', sub: n + ' / 7', t: 1.9, max: 1.9, color: '#8fffd0' };
    if (!G.bossActive) BWC.UI.toast('Изумруд Кош-Хаоса — ' + n + ' / 7', 'Изумруд получен!');
    G.saveSnapshot(); G.updateObjective();
  };
  G.giveEmeraldAtAltar = function () {
    const key = 'E:altar' + G.levelId;
    if (!(G.flags.taken || []).includes(key)) G.collectEmerald({ key, cx: G.player.cx, cy: G.player.cy });
  };
  G.activateCheckpoint = function (cp) {
    const p = G.player; p.healFull();
    G.checkpoint = { x: cp.x + 20, y: cp.y + cp.h, idx: cp.idx };
    if (!Array.isArray(G.flags.cps)) G.flags.cps = []; const key = G.levelId + ':' + cp.idx;
    if (!G.flags.cps.includes(key)) G.flags.cps.push(key);
    BWC.Audio.sfx('checkpoint'); BWC.FX.ring(cp.cx, cp.cy, '#5ff2b4', 10, 110, 0.55, 6); BWC.FX.ring(cp.cx, cp.cy, '#ffffff', 6, 70, 0.35, 4); BWC.FX.text(cp.cx, cp.y - 12, 'Чекпоинт!', '#5ff2b4', true);
    for (let i = 0; i < 16; i++) BWC.FX.spawn({ x: cp.cx + U.rand(-16, 16), y: cp.y + cp.h - U.rand(0, 46), vy: -U.rand(70, 190), life: 0.85, r: 10, color: i % 3 ? 'green' : 'white', type: 'spark', drag: 1.2 });
    G.flashScreen('#5ff2b4', 0.16); G.punch(0.04);
    G.saveSnapshot();
  };

  // ================= СМЕНА ПЕРСОНАЖА =================
  G.canSwap = function () {
    if (!G.levelDef || !G.save.abilities.swap) return false;
    if (G.levelDef.allowSwap === false) return false;
    if (G.levelDef.needMotherJoin && !G.flags.motherJoined) return false;
    return true;
  };
  G.swapCharacter = function () {
    const p = G.player; if (!p.alive) return;
    const other = p.char === 'mother' ? 'daughter' : 'mother';
    const oldChar = p.char, oldCx = p.cx, oldBottom = p.y + p.h;
    p.setChar(other); p.invulnT = Math.max(p.invulnT, 0.4);
    G.partnerChar = oldChar; G.partnerPos = { x: oldCx, y: oldBottom };
    BWC.Audio.sfx('swap'); BWC.FX.ring(p.cx, p.cy, '#bff7e6', 8, 64, 0.3, 4); BWC.FX.burst(p.cx, p.cy, 'green', 10, 140, { r: 7 });
  };

  // ================= БОЙ =================
  G.applyPlayerMelee = function (p, box, dmg, idx) {
    let hitAny = false;
    for (const e of G.ents) {
      if (e.dead) continue;
      if (e.kind === 'projectile' && e.owner === 'enemy') {
        // Удар когтями отражает вражеские снаряды обратно во врага.
        if (U.aabb(box, e) && !p.attackHitIds.has('pr' + e.id)) {
          p.attackHitIds.add('pr' + e.id);
          e.owner = 'player'; e.vx = -e.vx * 1.45; e.vy = -e.vy * 1.45; e.speed = Math.hypot(e.vx, e.vy); e.dmg = Math.max(2, dmg + 1); e.color = 'green'; e.type = 'orb'; e.hitIds = new Set(); e.homing = null; e.turn = 0;
          hitAny = true;
          BWC.FX.ring(e.cx, e.cy, '#9dffd0', 6, 52, 0.26, 4); BWC.FX.burst(e.cx, e.cy, 'green', 6, 120, { r: 6 });
          BWC.Audio.sfx('deflect');
        }
        continue;
      }
      if (!e.isEnemy || p.attackHitIds.has(e.id)) continue;
      if (U.aabb(box, e)) {
        if (e.applyDamage(dmg, p.facing, G)) { p.attackHitIds.add(e.id); hitAny = true; e.impact = G.levelTime + .12; BWC.FX.burst(e.cx + p.facing * 8, e.cy, idx === 2 ? 'gold' : 'green', 6, 150, { r: 7 }); }
        else if (e.invuln) p.attackHitIds.add(e.id);
      }
    }
    if (hitAny) {
      G.hitStopT = Math.max(G.hitStopT, 0.035 + idx * 0.012); G.shake(4 + idx);
      if (idx === 2) { G.punch(0.04); G.flashScreen('#ffe9a0', 0.1); BWC.FX.ring(p.cx + p.facing * 30, p.cy, '#ffe6a8', 8, 84, 0.28, 5); }
    }
  };
  G.playerFlash = function (p) {
    const R = CFG.COSTS.flashRadius, cx = p.cx, cy = p.cy;
    BWC.FX.ring(cx, cy, '#5ff2b4', 20, R, 0.42, 8); BWC.FX.ring(cx, cy, '#ffffff', 10, R * 0.72, 0.3, 5);
    BWC.FX.burst(cx, cy, 'green', 34, 340, { r: 10, life: 0.55 });
    G.shake(10); G.hitStopT = Math.max(G.hitStopT, 0.05); G.flashScreen('#7dffd0', 0.2); G.punch(0.07);
    for (const e of G.ents) {
      if (e.dead) continue;
      if (e.isEnemy && U.circRect(cx, cy, R, e)) e.applyDamage(6, Math.sign(e.cx - cx) || 1, G);
      else if (e.kind === 'projectile' && e.owner === 'enemy' && Math.hypot(e.cx - cx, e.cy - cy) < R) { e.dead = true; BWC.FX.burst(e.cx, e.cy, 'white', 4, 90, { r: 5 }); }
    }
    const W = G.world, t0x = Math.floor((cx - R) / T), t1x = Math.floor((cx + R) / T), t0y = Math.floor((cy - R) / T), t1y = Math.floor((cy + R) / T);
    const toBreak = [];
    for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) { if (W.tileAt(tx, ty) === 'S') { const dx = tx * T + 16 - cx, dy = ty * T + 16 - cy; if (Math.hypot(dx, dy) <= R + 12) toBreak.push([tx, ty]); } }
    for (const c of toBreak) G.breakSeal(c[0], c[1]);
  };
  G.addBroken = function (tx, ty) { const f = G.flags; if (!Array.isArray(f.broken)) f.broken = []; const k = G.levelId + ',' + tx + ',' + ty; if (!f.broken.includes(k)) f.broken.push(k); };
  G._floodBreak = function (tx, ty, ch, color) {
    const W = G.world, stack = [[tx, ty]], seen = new Set(); let n = 0;
    while (stack.length && n < 60) {
      const c = stack.pop(); const key = c[0] + ',' + c[1]; if (seen.has(key)) continue; seen.add(key);
      if (W.tileAt(c[0], c[1]) !== ch) continue;
      W.setTile(c[0], c[1], ' '); G.addBroken(c[0], c[1]); n++;
      if (n <= 12) { BWC.FX.burst(c[0] * T + 16, c[1] * T + 16, color, 8, 190, { r: 8 }); }
      stack.push([c[0] + 1, c[1]], [c[0] - 1, c[1]], [c[0], c[1] + 1], [c[0], c[1] - 1]);
    }
    BWC.FX.ring(tx * T + 16, ty * T + 16, ch === 'S' ? '#ffd76a' : '#5ff2ff', 10, 80, 0.4, 5);
    return n;
  };
  G.breakSeal = function (tx, ty) {
    const W = G.world; if (W.tileAt(tx, ty) !== 'S') return;
    G._floodBreak(tx, ty, 'S', 'gold');
    BWC.Audio.sfx('seal'); G.shake(6);
    if (G.train && G.train.type === 'runes') { if (W.countChar('S') === 0) { G.train = null; G.runScript(BWC.Story.L4_t3_done()); } }
  };
  G.breakCode = function (tx, ty) {
    if (G.world.tileAt(tx, ty) !== 'K') return;
    G._floodBreak(tx, ty, 'K', 'cyan');
    BWC.Audio.sfx('hack'); BWC.FX.text(tx * T + 16, ty * T - 4, 'Код взломан!', '#5ff2ff');
  };
  G.findGazeTarget = function (x, y) {
    let best = null, bestD = 560;
    for (const e of G.ents) { if (e.dead || !e.isEnemy || e.invuln) continue; const d = Math.hypot(e.cx - x, e.cy - y); if (d < bestD) { bestD = d; best = { ref: e, x: e.cx, y: e.cy, isCode: false }; } }
    const W = G.world; if (W) {
      const tx0 = Math.floor((x - 560) / T), tx1 = Math.floor((x + 560) / T), ty0 = Math.floor((y - 560) / T), ty1 = Math.floor((y + 560) / T);
      for (let ty = Math.max(0, ty0); ty <= Math.min(W.h - 1, ty1); ty++) for (let tx = Math.max(0, tx0); tx <= Math.min(W.w - 1, tx1); tx++) {
        if (W.grid[ty][tx] === 'K') { const cxp = tx * T + 16, cyp = ty * T + 16, d = Math.hypot(cxp - x, cyp - y); if (d < bestD) { bestD = d; best = { isCode: true, tx, ty, x: cxp, y: cyp }; } }
      }
    }
    return best;
  };
  G.spawnZone = function (o) { const z = new BWC.Ent.Zone(o); G.ents.push(z); return z; };
  G.spawnProjectile = function (o) { return BWC.Ent.spawnProjectile(G, o); };
  G.whisper = function (text) { const p = G.player; BWC.FX.text(p.cx, p.y - 26, text, '#bfe6ff', true); };
  G.shake = function (m) { if (BWC.options.calm) return;
    G.shakeMag = G.shakeT > 0 ? Math.max(G.shakeMag, m) : m; G.shakeT = 0.25; G.camShakeT = 0.25; };
  G.hitStop = function (t) { G.hitStopT = Math.max(G.hitStopT, t); };
  G.onPerfectDodge = function (p) {
    if (!p || p._perf) return; p._perf = true;
    if (p.char !== 'koto') p.mana = Math.min(p.maxMana, p.mana + 14);
    G.slowmo(0.22, 0.35); G.flashScreen('#9dffd0', 0.16); G.punch(0.05);
    BWC.Audio.sfx('perfect'); BWC.FX.text(p.cx, p.y - 18, 'Идеальный рывок!', '#9dffd0', true);
    BWC.FX.ring(p.cx, p.cy, '#9dffd0', 8, 76, 0.32, 4);
    G.save.perfects = (G.save.perfects || 0) + 1;
  };
  // Короткая реплика-пузырь над героем (спутники, мысли вслух).
  G.say = function (who, text, dur) {
    if (!G.world || !G.player) return;
    const max = dur || Math.max(2.4, Math.min(4.8, String(text).length * 0.058));
    G.says.push({ who, text: String(text), t: 0, max });
    if (G.says.length > 3) G.says.shift();
    BWC.Audio.sfx('text');
  };
  G.wrapSay = function (ctx, text, maxW) {
    if (!ctx._sayW) ctx._sayW = new WeakMap();
    let cache = ctx._sayW.get(ctx); if (!cache) { cache = new Map(); ctx._sayW.set(ctx, cache); }
    const key = maxW + '|' + text; if (cache.has(key)) return cache.get(key);
    const words = text.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); if (cache.size > 80) cache.clear(); cache.set(key, lines); return lines;
  };
  G.collectShard = function (pk) {
    const key = pk.key || ('o:' + G.levelId + ':' + pk.tx + ',' + pk.ty);
    const f = G.flags; if (!Array.isArray(f.shardKeys)) f.shardKeys = [];
    if (f.shardKeys.includes(key)) return;
    f.shardKeys.push(key); f.shards = (f.shards || 0) + 1;
    BWC.Audio.sfx('emerald'); BWC.FX.ring(pk.cx, pk.cy, '#bfe6ff', 8, 120, 0.5, 5); BWC.FX.burst(pk.cx, pk.cy, 'cyan', 18, 200, { r: 8, life: 0.6 }); BWC.FX.burst(pk.cx, pk.cy, 'white', 8, 140, { r: 6 });
    BWC.FX.text(pk.cx, pk.y - 10, 'Осколок воспоминания', '#bfe6ff', true);
    G.flashScreen('#bfe6ff', 0.14);
    G.saveSnapshot();
  };
  G.onPlayerHurt = function (dmg) {
    G.shake(10); G.hitStopT = Math.max(G.hitStopT, 0.05); G.hurtFlash = 0.36; G.punch(0.05); BWC.Audio.sfx('hurt');
    if (G.boss && G.bossRun) G.bossRun.hits++;
    if (G.train && G.train.type === 'bolts') {
      G.train.hits++;
      if (G.train.hits > G.train.maxHits) { G.train = null; G.arenaLock = null; G.player.healFull(); G.clearBolts(); G.runScript(BWC.Story.L4_t2_fail()); }
    }
  };
  G.onPlayerDeath = function (cause) {
    G.save.deaths++; G.saveSnapshot(); G.deadT = 0; G.shake(12); G.hitStopT = Math.max(G.hitStopT, 0.08);
    G.flashScreen('#ff2a4a', 0.45); G.slowmo(0.8, 0.3); G.punch(0.09);
  };

  // ================= БОССЫ =================
  const BOSS_TAGLINE = { beast: 'Страж лесной тропы', echo: 'Тень львиной лапы', murka: 'Тень Льва666', lion: 'Отрицание · Гнев · Торг' };
  const BOSS_COLOR = { beast: '#9dffb0', echo: '#d7b3ff', murka: '#ff9be6', lion: '#ff8a98' };
  G.startBoss = function (type) {
    const def = G.levelDef; if (!def || !def.bossSpawn) return; const sp = def.bossSpawn, ar = def.bossArena;
    const b = BWC.Bosses.create(type, G, { x: sp.x, y: sp.y }); if (!b) return;
    b.arena = ar; b.invuln = true; G.ents.push(b); G.boss = b; G.bossRun = { hits: 0, type };
    G.arenaLock = { x1: ar.x1, x2: ar.x2, y1: def.isFinal ? ar.y1 : undefined, y2: def.isFinal ? ar.y2 : undefined };
    BWC.Audio.playMusic(def.music, type === 'lion' ? 2 : 1); BWC.Audio.sfx('roar'); BWC.Audio.sfx('sting');
    G.shake(15); G.hitStop(0.07); G.slowmo(0.55, 0.35);
    G.flashScreen(BOSS_COLOR[type] || '#ffffff', 0.42); G.punch(0.14); G.cinematic(2.5); G.lightningFlash = 1;
    BWC.FX.ring(b.cx, b.cy, BOSS_COLOR[type] || '#ffffff', 20, 380, 0.7, 10);
    if (BWC.UI.hideBanner) BWC.UI.hideBanner();
    G.bigText = { text: b.name, sub: BOSS_TAGLINE[type] || '', t: 2.2, max: 2.2, color: BOSS_COLOR[type] || '#ffb0b8' };
    G.objective = 'Победите: ' + b.name;
  };
  G.bossByType = function (type) { return G.boss && G.boss.type === type ? G.boss : null; };
  G.onBossDefeated = function (boss) {
    if (G.boss === boss) G.boss = null;
    G.arenaLock = null; G.vision = false; if (G.world) G.world.vision = false;
    BWC.Audio.setIntensity(0); if (G.levelDef) BWC.Audio.playMusic(G.levelDef.music, 0);
    BWC.Audio.sfx('win'); G.shake(16); G.hitStop(0.08); G.slowmo(0.7, 0.3);
    G.flashScreen('#ffffff', 0.72); G.punch(0.18); G.cinematic(1.9);
    const perfect = G.bossRun && G.bossRun.hits === 0;
    if (perfect) { G.save.perfectRuns = (G.save.perfectRuns || 0) + 1; G.flashScreen('#ffd76a', 0.3); BWC.UI.toast('Бой без единой раны', 'Идеально!'); }
    G.bigText = { text: 'Победа!', sub: boss.name + ' — повержен' + (perfect ? ' · Идеально!' : ''), t: 1.9, max: 1.9, color: '#a9ffd6' };
    G.bossRun = null;
    if (G.levelDef && G.levelDef.onBossDefeated) G.levelDef.onBossDefeated(G, boss);
    G.saveSnapshot();
  };
  G.onBossPhase = function (boss, phase) {
    let label = 'Фаза ' + phase, color = '#ffb0b8';
    if (boss.type === 'lion') { label = ({ 2: 'Гнев', 3: 'Торг' })[phase] || label; color = phase === 3 ? '#ffd0a0' : '#ff8a98'; }
    if (boss.type === 'murka') { label = ({ 2: 'Тень сгущается', 3: 'Лунная охота' })[phase] || label; color = phase === 3 ? '#ff9be6' : '#ff7fe0'; }
    G.bigText = { text: label, sub: boss.name, t: 1.7, max: 1.7, color };
    if (boss.type === 'lion' && phase === 3) G.objective = 'Обними её (E), а не атакуй!';
    G.flashScreen(color, 0.3); G.punch(0.09); G.shake(16); G.slowmo(0.4, 0.45); BWC.Audio.sfx('phase');
  };
  G.onLionIllusion = function (spawned) {
    if (spawned) G.bigText = { text: 'Торг', t: 1.2, max: 1.2, color: '#ffd0a0' };
    else {
      const hits = (G.boss && G.boss.illHits) || 0;
      if (hits >= 2) { G.bigText = { text: 'Ещё удар — и всё кончится!', sub: 'Не бей её!', t: 1.6, max: 1.6, color: '#ff8a98' }; }
      else G.bigText = { text: 'Иллюзия рассыпается…', sub: hits ? 'Она не настоящая. Обними её!' : '', t: 1.5, max: 1.5, color: '#ffb0bd' };
      G.objective = 'Обними её (E), а не атакуй!';
    }
  };
  G.onLionHug = function () {
    const b = G.boss; if (b) { b.hp = 0; b.invuln = true; b.dead = true; b.phase = 4; G.boss = null; }
    G.arenaLock = null; BWC.Audio.setIntensity(0);
    BWC.Audio.sfx('hug'); BWC.FX.ring(640, 360, '#ffffff', 20, 540, 0.8, 10); BWC.FX.ring(640, 360, '#ffd76a', 12, 380, 0.6, 7);
    G.player.hp = G.player.maxHp;
    G.flashScreen('#ffffff', 0.8); G.slowmo(0.8, 0.3); G.punch(0.16); G.cinematic(1.6);
    G.runScript(BWC.Story.L8_ending());
  };

  // ================= ТРЕНИРОВКИ =================
  G.startCloneFight = function () {
    const c = new BWC.Ent.Clone(40 * T, 20 * T - 34); c.onDeath = () => G.onCloneDefeated(); G.ents.push(c);
    G.arenaLock = { x1: 32 * T, x2: 49 * T }; G.train = { type: 'clone' };
    G.objective = 'Победите своё отражение в магическом зеркале!';
    BWC.Audio.sfx('teleport'); BWC.FX.ring(c.cx, c.cy, '#c9a8ff', 10, 90, 0.4, 5);
  };
  G.onCloneDefeated = function () { G.train = null; G.arenaLock = null; G.runScript(BWC.Story.L4_t1_done()); };
  G.clearBolts = function () { for (const e of G.ents) if(e.kind==='projectile' && e.type==='bolt') e.dead=true; };
  G.startBoltTraining = function () {
    G.player.healFull();
    G.player.x=39*T; G.player.y=20*T-G.player.h; G.player.vx=G.player.vy=0;
    G.train = { type: 'bolts', t: 0, dur: 11, hits: 0, maxHits: 2, cd: 0.6, snowX: 52 * T + 16, snowY: 16 * T };
    G.arenaLock = { x1: 32 * T, x2: 49 * T };
    G.objective = 'Уклоняйтесь от арбалетных стрел Снежка!';
    G.saveSnapshot();
  };
  G.startRuneTraining = function () {
    G.player.healFull();
    const cells = G.levelDef.runeCells || [];
    for (const c of cells) if (G.world.tileAt(c[0], c[1]) === ' ') G.world.setTile(c[0], c[1], 'S');
    G.train = { type: 'runes' };
    G.objective = 'Зажгите три руны Изумрудной Вспышкой (L)!';
  };
  G.startCrystalWave = function () {
    const s1 = new BWC.Ent.Shadow(112 * T + 3, 43 * T), s2 = new BWC.Ent.Shadow(121 * T + 3, 44 * T);
    G.ents.push(s1, s2);
    G.train = { type: 'crystal', ids: [s1.id, s2.id] };
    G.arenaLock = { x1: 96 * T, x2: 134 * T };
    BWC.Audio.setIntensity(1); BWC.Audio.sfx('whisper');
    G.objective = 'Отбейте теней Техно-Кота!';
  };
  G.countCrystalShadows = function () { if (!G.train || !G.train.ids) return 0; return G.ents.filter(e => !e.dead && G.train.ids.includes(e.id)).length; };
  G.spawnAmbush = function (kind) {
    const p = G.player, W = G.world;
    const mk = (x, y) => { const s = new BWC.Ent.Shadow(U.clamp(x, 40, W.pw - 70), U.clamp(y, 60, W.ph - 80)); G.ents.push(s); G.shake(6); return s; };
    mk(p.cx + 190, p.y - 10); mk(p.cx + 320, p.y + 24); mk(p.cx - 170, p.y - 30);
    const f = new BWC.Ent.Flyer(U.clamp(p.cx + 240, 40, W.pw - 80), U.clamp(p.y - 150, 60, W.ph - 100)); G.ents.push(f);
  };
  G.updateTraining = function (dt) {
    const tr = G.train; if (!tr) return; const p = G.player;
    if (tr.type === 'bolts') {
      tr.t += dt; tr.cd -= dt;
      if (tr.cd <= 0) {
        tr.cd = Math.max(0.44, 0.92 - tr.t * 0.045);
        const sx = tr.snowX - 14, sy = tr.snowY - 42, tx = p.cx + p.vx * 0.16, ty = p.cy;
        const a = Math.atan2(ty - sy, tx - sx), sp = 320 + Math.min(60, tr.t * 5);
        BWC.Ent.spawnProjectile(G, { x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 6, dmg: 1, owner: 'enemy', type: 'bolt', color: 'cyan', life: 3, ignoreWalls: true });
        BWC.Audio.sfx('shoot'); BWC.FX.burst(sx, sy, 'cyan', 5, 80, { r: 5, life: 0.2 });
      }
      if (tr.t >= tr.dur) { G.train = null; G.arenaLock = null; p.healFull(); G.clearBolts(); G.runScript(BWC.Story.L4_t2_done()); }
    } else if (tr.type === 'crystal') {
      if (G.countCrystalShadows() === 0) { G.train = null; G.arenaLock = null; BWC.Audio.setIntensity(0); G.runScript(BWC.Story.L4_transform()); }
    }
  };

  // ================= ВЗАИМОДЕЙСТВИЕ =================
  // The hint, touch button and all input devices share this exact target.
  G.actionAt = function (p) {
    if (!p || !p.alive || G.state!=='play' || G.scriptBusy() || G.exiting || G.train) return null;
    if (G.bossActive) {
      const boss=G.boss;
      if(boss.type==='lion' && boss.canHug(p))return {label:'Обнять дочь',run:g=>boss.tryHug(g)};
      return null;
    }
    // Уровень может дать своё действие/подсказку по E (загадки вместо кнопок).
    if (G.levelDef && G.levelDef.actionAt) { try { const a = G.levelDef.actionAt(G, p); if (a) return a; } catch (e) { console.error('actionAt', e); } }
    let nearest=null,dist=Infinity;
    for(const a of G.actions){
      if(a.done && G.flags[a.done])continue;
      const d=Math.hypot(p.cx-a.x,p.cy-a.y);
      if(d<=a.range && d<dist){nearest=a;dist=d;}
    }
    return nearest;
  };
  G.tryInteract = function (p) {
    const action=G.actionAt(p);
    if(action){action.run(G);return true;}
    if(p.alive && !G.scriptBusy()) G.whisper(G.train?'Испытание ещё идёт':G.bossActive?'Подойдите ближе':'Рядом нет действия');
    return false;
  };
  G.tryDoor = function (d) {
    if (G.isDoorOpen(G.world, d)) {
      const gem = G.ents.find(e => !e.dead && e.type === 'emerald' && e.kind === 'pickup');
      if (gem) {
        BWC.UI.toast(gem.cx < G.player.cx ? 'Вернитесь влево' : 'Посмотрите справа', 'Сначала заберите изумруд');
        return;
      }
      if (G.exiting) return; BWC.Audio.sfx('door'); G.exitLevel(); }
    else { BWC.Audio.sfx('nomana'); BWC.FX.text(d.x + 16, d.y - 72, 'Сначала выполните цель уровня', '#ffd76a', true); }
  };
  G.isDoorOpen = function (W, d) { return G.levelDef.doorOpen ? !!G.levelDef.doorOpen(G) : true; };
  G.onPlatePressed = function (pl) {
    const plates = G.flags.plates ||= [], key = pl.tx + ',' + pl.ty;
    if (!plates.includes(key)) plates.push(key);
    G.saveSnapshot();
    if (G.levelDef && G.levelDef.onPlatePressed) G.levelDef.onPlatePressed(pl, G); };

  // ================= ФИКСИРОВАННЫЙ ШАГ =================
  G.stepGame = function (dt) {
    if (BWC.UI.scriptActive()) return;
    if (G.hitStopT > 0) { G.hitStopT -= dt; BWC.FX.update(dt * 0.3); return; }
    G.levelTime += dt; G.save.playTime += dt;
    if (G.shakeT <= 0) G.shakeMag = 0;
    const p = G.player, W = G.world, def = G.levelDef; if (!p || !W) return;
    W.vision = G.vision;
    p.update(dt, BWC.Input);
    if (G.player !== p || G.state !== 'play' || BWC.UI.scriptActive()) return;
    for (let i = 0; i < G.ents.length; i++) { const e = G.ents[i]; if (!e.dead) e.update(dt, G); }
    if (G.train) G.updateTraining(dt);
    if (BWC.UI.scriptActive()) { G.updateCamera(dt); BWC.FX.update(dt); return; }
    const b = G.boss;
    if (b && !b.dead && p.alive && b.contactDmg > 0 && U.aabb(p, b)) p.hurt(b.contactDmg, b.cx);
    if (p.alive && p.invulnT <= 0) {
      for (const e of G.ents) { if (e.dead || !e.isEnemy || e.isBoss || !(e.contactDmg > 0)) continue; if (U.aabb(p, e)) { p.hurt(e.contactDmg, e.cx); break; } }
    }
    if (G.arenaLock && p.alive) {
      const a = G.arenaLock;
      if (p.x < a.x1) { p.x = a.x1; if (p.vx < 0) p.vx = 0; }
      if (p.x + p.w > a.x2) { p.x = a.x2 - p.w; if (p.vx > 0) p.vx = 0; }
      if (a.y1 !== undefined) { if (p.y < a.y1) { p.y = a.y1; if (p.vy < 0) p.vy = 0; } if (p.y + p.h > a.y2) { p.y = a.y2 - p.h; if (p.vy > 0) p.vy = 0; } }
    }
    if (G.partnerChar) {
      const dx = (p.x + p.w / 2) - G.partnerPos.x, dy = (p.y + p.h) - G.partnerPos.y;
      if (Math.hypot(dx, dy) > 520) { let px2 = U.clamp(p.cx - p.facing * 36, 24, W.pw - 24); if (W.rectSolid(px2 - 10, p.y, 20, p.h, false)) px2 = U.clamp(p.cx + p.facing * 36, 24, W.pw - 24); G.partnerPos = { x: px2, y: p.y + p.h }; }
    }
    if (G.ents.some(e => e.dead)) G.ents = G.ents.filter(e => !e.dead);
    if (!BWC.UI.scriptActive()) { try { def.tick(G, dt); } catch (e) { console.error('level tick', e); } }
    // Реплики-пузыри: таймеры и триггеры уровня
    for (let i = G.says.length - 1; i >= 0; i--) { G.says[i].t += dt; if (G.says[i].t >= G.says[i].max) G.says.splice(i, 1); }
    if (def.barks && !BWC.UI.scriptActive()) {
      for (let i = 0; i < def.barks.length; i++) {
        const bk = def.barks[i], key = 'bark' + G.levelId + '_' + i;
        if (G.flags[key]) continue;
        if (bk.need && !G.flags[bk.need]) continue;
        if (p.cx >= bk.x1 && p.cx <= bk.x2) { G.flags[key] = true; G.say(bk.who, bk.text); }
      }
    }
    if (def.objective && !BWC.UI.scriptActive()) { try { G.objective = def.objective(G); } catch (e) { } }
    G.updateCamera(dt);
    BWC.FX.update(dt);
    if (!p.alive) { G.deadT += dt; if (G.deadT > 1.15 && G.state === 'play') G.showGameOver(); }
  };
  // Zoom the world only. Keep the entire arena visible during locked encounters.
  G.viewZoom = () => (G.phoneView && !G.levelDef?.isFinal && !G.arenaLock ? 1.17 : 1) * (1 + (G.zoomPunch || 0));
  G.updateCamera = function (dt) {
    const W = G.world, p = G.player; if (!W || !p) return;
    const zoom=G.viewZoom();
    const maxX = Math.max(0, W.pw - 1280), maxY = Math.max(0, W.ph - 720);
    const insetX=Math.min(0,(canvas.width/zoom-1280)/2), insetY=(720/zoom-720)/2;
    let tx, ty;
    if (G.levelDef.isFinal) { tx = 0; ty = 0; }
    else {
      const a = G.arenaLock;
      if (a && (a.x2 - a.x1) <= 1230) tx = (a.x1 + a.x2) / 2 - 640; else tx = p.cx + p.facing * 40 - 640;
      ty = p.cy - 360 + (p.vy > 300 ? 36 : 0);
    }
    tx = U.clamp(tx, insetX, maxX-insetX); ty = U.clamp(ty, insetY, maxY-insetY);
    const k = 1 - Math.exp(-7.5 * dt);
    G.camera.x = U.clamp(G.camera.x + (tx - G.camera.x) * k, insetX, maxX-insetX);
    G.camera.y = U.clamp(G.camera.y + (ty - G.camera.y) * k, insetY, maxY-insetY);
  };

  // ================= ОТРИСОВКА =================
  G.render = function (dt) {
    if (!ctx) return; ctx.imageSmoothingEnabled = false;
    if (G.debugScene) { G.debugSceneT = (G.debugSceneT || 0) + dt; BWC.Scenes.draw(ctx, G.debugScene, G.debugSceneT, { k: 0.6 }, G); return; }
    const si = BWC.UI.sceneInfo(dt);
    const titleBg = G.state === 'title' || G.state === 'exit' || (G.state === 'controls' && G.controlsFrom === 'title') || !G.world;
    if (titleBg && !si.active) { BWC.Scenes.draw(ctx, 'title', G.time, {}, G); return; }
    if (si.active) { BWC.Scenes.draw(ctx, si.name, si.t, { k: si.k }, G); return; }
    G.drawWorld(ctx);
  };
  G.drawPartner = function (ctx) {
    const ch = G.partnerChar; if (!ch) return; const A = BWC.Art;
    const arr = ch === 'mother' ? A.SPR.mother.idle : A.SPR.daughter.idle; const spr = arr[G.time % 3.7 < .13 ? 1 : 0];
    const sw = ch === 'mother' ? 64 : 48; const alpha = (ch === 'mother' && G.save.transformed) ? 0.68 : 1;
    ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(spr, Math.round(G.partnerPos.x - sw / 2), Math.round(G.partnerPos.y - sw + 2)); ctx.restore();
    A.drawGlow(ctx, ch === 'mother' ? 'white' : 'cyan', G.partnerPos.x - 28, G.partnerPos.y - 54, 28, 0.18 + 0.06 * Math.sin(G.time * 3));
  };
  G.drawWorld = function (ctx) {
    const W = G.world, p = G.player, def = G.levelDef; if (!W || !p) return;
    const sh = G.shakeT > 0 ? G.shakeMag * Math.max(0, G.shakeT / 0.25) : 0;
    const sx = sh ? (Math.random() * 2 - 1) * sh : 0, sy = sh ? (Math.random() * 2 - 1) * sh : 0;
    const width=ctx.canvas.width, zoom=G.viewZoom();
    const viewW=width/zoom, viewH=CFG.VIEW_H/zoom, extra=(viewW-CFG.VIEW_W)/2;
    const left=W.pw<viewW ? (W.pw-viewW)/2 : U.clamp(G.camera.x-extra,0,W.pw-viewW);
    const top=U.clamp(G.camera.y+(CFG.VIEW_H-viewH)/2,0,Math.max(0,W.ph-viewH));
    const camX=Math.round(def.isFinal ? -extra : left), camY=Math.round(top);
    BWC.Art.drawBackground(ctx,W.theme,camX,camY,viewW,viewH);
    BWC.Light.air(ctx,G,camX);
    ctx.save();ctx.scale(zoom,zoom);ctx.translate(-camX+sx,-camY+sy);
    W.drawStatic(ctx,camX,camY,G.time,G.vision,viewW,viewH);
    if (def.drawExtra) { try { def.drawExtra(ctx, G); } catch (e) { console.error('drawExtra', e); } }
    W.drawProps(ctx,G.time,camX,camY,viewW,viewH);
    if (G.bossActive && G.boss.drawAtmosphere) { try { G.boss.drawAtmosphere(ctx, G); } catch (e) { } }
    if(!G.bossActive && !G.train) for(const a of G.actions){
      if(a.door || (a.done && G.flags[a.done]))continue;
      if(a.beacon){
        BWC.Art.drawGlow(ctx,'gold',a.x,a.y,44,.48);
        ctx.drawImage(BWC.Art.SPR.rune[0],a.x-16,a.y-16);
      }
      const y=Math.round(a.y-(a.beacon?40:76)+Math.sin(G.time*3)*3);
      ctx.save();ctx.translate(a.x,y);ctx.rotate(Math.PI/4);
      ctx.fillStyle='#201633';ctx.fillRect(-7,-7,14,14);ctx.fillStyle='#ffe293';ctx.fillRect(-5,-5,10,10);ctx.restore();
    }
    if (G.partnerChar) G.drawPartner(ctx);
    for (const e of G.ents) { if (!e.dead) { try { e.draw(ctx, G); } catch (e2) { console.error('entity draw', e.kind, e2); } } }
    BWC.Light.combat(ctx, G);
    p.draw(ctx);
    // речевой пузырь над героем
    if (G.says && G.says.length) {
      const sy = G.says[G.says.length - 1];
      const a = Math.min(1, sy.t * 8) * Math.min(1, (sy.max - sy.t) * 3);
      const names = CFG.NAMES; const who = sy.who || 'mother';
      const nm = names[who] !== undefined ? names[who] : who;
      ctx.save(); ctx.globalAlpha = U.clamp(a, 0, 1);
      ctx.font = 'italic 16px "Segoe UI", Arial, sans-serif';
      const lines = G.wrapSay(ctx, sy.text, 280);
      let w = 0; for (const l of lines) w = Math.max(w, ctx.measureText(l).width);
      if (nm) { ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif'; w = Math.max(w, ctx.measureText(nm).width + 10); }
      const bw = Math.ceil(w) + 26, bh = lines.length * 20 + (nm ? 18 : 0) + 16;
      const bx = Math.round(U.clamp(p.cx - bw / 2, 8, G.world.pw - bw - 8)), by = Math.round(p.y - 28 - bh - Math.min(10, sy.t * 24) + Math.sin(G.time * 5) * 1.5);
      ctx.fillStyle = 'rgba(10,7,26,.9)'; ctx.strokeStyle = 'rgba(255,214,120,.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx + 8, by); ctx.arcTo(bx + bw, by, bx + bw, by + bh, 8); ctx.arcTo(bx + bw, by + bh, bx, by + bh, 8); ctx.arcTo(bx, by + bh, bx, by, 8); ctx.arcTo(bx, by, bx + bw, by, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      const tx0 = U.clamp(p.cx, bx + 14, bx + bw - 14);
      ctx.beginPath(); ctx.moveTo(tx0 - 7, by + bh); ctx.lineTo(tx0, by + bh + 8); ctx.lineTo(tx0 + 7, by + bh); ctx.closePath(); ctx.fillStyle = 'rgba(10,7,26,.9)'; ctx.fill();
      let ty = by + 19;
      if (nm) { ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif'; ctx.fillStyle = 'rgba(255,214,120,.95)'; ctx.fillText(nm, bx + 13, ty); ty += 18; }
      ctx.font = 'italic 16px "Segoe UI", Arial, sans-serif'; ctx.fillStyle = '#f3ecff';
      for (const l of lines) { ctx.fillText(l, bx + 13, ty); ty += 20; }
      ctx.restore();
    }
    BWC.FX.draw(ctx);
    ctx.restore();
    BWC.Art.drawWeather(ctx, W.theme, G.time, camX, camY, width, 720);
    if (G.vision) { ctx.save(); ctx.fillStyle = 'rgba(60,240,170,.05)'; ctx.fillRect(0, 0, width, 720); ctx.strokeStyle = 'rgba(125,240,176,.18)'; ctx.lineWidth = 2; ctx.strokeRect(8, 8, width-16, 704); ctx.restore(); }
    BWC.UI.drawVignette(ctx);
    if (G.hurtFlash > 0 && !BWC.options.calm) { ctx.save(); ctx.fillStyle = 'rgba(255,40,70,' + (G.hurtFlash * 0.48).toFixed(3) + ')'; ctx.fillRect(0, 0, width, 720); ctx.restore(); }
    // последнее сердце: пульс красной виньетки
    if (p.alive && p.hp === 1 && p.maxHp > 1 && !BWC.options.calm) {
      const hb = 0.5 + 0.5 * Math.sin(G.time * 6.6);
      ctx.save(); const vg = ctx.createRadialGradient(width / 2, 360, 240, width / 2, 360, 760);
      vg.addColorStop(0, 'rgba(255,20,50,0)'); vg.addColorStop(1, 'rgba(255,20,50,' + (0.16 + 0.18 * hb).toFixed(3) + ')');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, width, 720); ctx.restore();
    }
    // молния
    if (G.lightningFlash > 0.01) {
      const a = Math.min(1, G.lightningFlash), fl = 0.55 + 0.45 * Math.sin(G.time * 53);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(140,180,255,' + (0.12 * a * fl).toFixed(3) + ')'; ctx.fillRect(0, 0, width, 720);
      if (a > 0.25) {
        const seed = Math.floor(G.time * 9) % 7;
        let x = width * (0.15 + 0.7 * U.hash(seed, 5)), y = 0;
        ctx.strokeStyle = 'rgba(224,238,255,' + (0.8 * a).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.shadowColor = '#9fc8ff'; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let i = 0; i < 9; i++) { x += (U.hash(seed * 9 + i, 7) - 0.5) * 110; y += 74; ctx.lineTo(x, y); if (i === 4 && seed % 2) ctx.lineTo(x + 44, y + 30); }
        ctx.stroke(); ctx.lineTo(width * (0.15 + 0.7 * U.hash(seed, 5)), 0);
        ctx.stroke();
      }
      ctx.restore();
    }
    // эпичная вспышка экрана
    if (G.flash.a > 0.004 && !BWC.options.calm) {
      ctx.save(); ctx.globalAlpha = Math.min(1, G.flash.a); ctx.fillStyle = G.flash.color; ctx.fillRect(0, 0, width, 720); ctx.restore();
    }
    // кинематографические полосы
    if (G.cineT > 0) {
      const k = Math.min(1, (G.cineMax - G.cineT) / 0.22) * Math.min(1, G.cineT / 0.35), bh = Math.round(74 * k);
      if (bh > 0) { ctx.save(); ctx.fillStyle = '#030208'; ctx.fillRect(0, 0, width, bh); ctx.fillRect(0, 720 - bh, width, bh); ctx.fillStyle = 'rgba(255,214,120,.35)'; ctx.fillRect(0, bh, width, 1); ctx.fillRect(0, 720 - bh - 1, width, 1); ctx.restore(); }
    }
    if (G.state === 'play' || G.state === 'pause' || G.state === 'gameover' || (G.state === 'controls' && G.controlsFrom === 'pause')) BWC.UI.drawHUD(ctx, G);
    // подсказка взаимодействия на тач-устройствах
    BWC.Input.setInteractBtn(!!G.actionAt(p));
  };

  // ================= ОТЛАДКА =================
  G.debug.jump = function (id) { G.flags = G.flags || {}; G.startLevel(id, { skipIntro: true }); };
  G.debug.giveAll = function () { const a = G.abilities(); for (const k in a) a[k] = true; };

  window.addEventListener('DOMContentLoaded', () => { try { G.init(); } catch (e) { console.error('init failed', e); } });
})();
