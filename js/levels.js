(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const T = 32, S = BWC.Story, H = S.h;
  const LEVELS = BWC.Levels = [];

  function GB(w, h) {
    const g = Array.from({ length: h }, () => Array(w).fill(' '));
    const b = {
      w, h, g,
      rect(x, y, ww, hh, ch) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (i >= 0 && j >= 0 && i < w && j < h) g[j][i] = ch; return b; },
      put(x, y, ch) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = ch; return b; },
      plat(x, y, len, ch) { return b.rect(x, y, len, 1, ch || '-'); },
      ground(x1, x2, topY, ch) { return b.rect(x1, topY, x2 - x1 + 1, h - topY, ch || '#'); },
      col(x, y1, y2, ch) { return b.rect(x, y1, 1, y2 - y1 + 1, ch || '#'); },
      build() { return g.map(r => r.join('')); }
    };
    return b;
  }
  // Coordinates for actions use tile centres on X and surface height on Y.
  const point = (x,y,label,run,done,range=96) => ({ x:x*T+16, y:y*T-24, label, run, done, range });
  function actor(ctx,G,name,x,y) {
    const frames=BWC.Art.SPR[name].idle;
    ctx.save();ctx.translate(x*T+16,y*T);if(G.player.cx<x*T+16)ctx.scale(-1,1);
    ctx.drawImage(frames[G.time%4<.15?1:0],-32,-62,64,64);ctx.restore();
  }
  // Numeric IDs remain stable for saves; the route defines display order.
  const route = [20,9,10,1,11,2,12,3,13,14,15,16,4,23,21,17,22,5,18,6,19,7,8];

  // ============================================================
  // УРОВЕНЬ 1. ЛЕС ЛУТТИАНЫ
  // ============================================================
  (function () {
    const b = GB(150, 24);
    b.ground(0, 26, 18);
    b.plat(9, 15, 3); b.plat(13, 13, 3);
    // яма с шипами
    b.rect(27, 21, 3, 3, '#'); b.rect(27, 20, 3, 1, '^');
    b.ground(30, 46, 18);
    // скальная плита с шахтой для прыжков от стен
    b.ground(50, 66, 8);
    b.rect(46, 8, 1, 10, '#');
    b.ground(47, 49, 18);
    b.plat(47, 14, 3); b.plat(47, 10, 3);
    b.plat(66, 11, 2); b.plat(69, 9, 2);
    b.ground(72, 90, 8);
    b.ground(91, 150, 18);
    // арена босса: колонны-ограничители
    b.rect(103, 8, 1, 10, '#'); b.rect(133, 8, 1, 10, '#');
    // пьедестал с изумрудом
    b.rect(137, 16, 3, 2, '#');
    // маркеры
    b.put(3, 17, 'P');
    b.put(13, 17, 'x'); b.put(21, 17, 'x');
    b.put(14, 12, 'h');
    b.put(32, 17, 'c'); b.put(40, 17, 'x');
    b.put(52, 7, 'c'); b.put(56, 7, 'x'); b.put(60, 4, 'f'); b.put(64, 6, 'h');
    b.put(75, 7, 'c'); b.put(78, 6, 'm'); b.put(80, 3, 'f'); b.put(85, 7, 'x'); b.put(87, 4, 'f');
    b.put(95, 17, 'c'); b.put(99, 17, 'x'); b.put(94, 15, 'm');
    b.put(138, 15, 'E');
    b.put(145, 17, 'D');
    b.put(134, 17, 'B'); b.put(108, 17, 'B'); b.put(2, 17, 'B');
    LEVELS.push({
      id: 1, name: 'Логово Чудища', chapter: 'Глава 2', theme: 'forest', music: 'forest',
      w: b.w, h: b.h, map: b.build(), player: 'mother', start: { x: 3 * T + 5, y: 18 * T },
      outro: () => S.L1_outro(),
      hints: [
        { x1: 0, x2: 1350, text: 'A/D — идти · Пробел — прыжок · J — атака · K — рывок' },
        { x1: 1350, x2: 1500, text: 'Зажми направление к стене и прыжок — Буся вскарабкается сама' },
        { x1: 1500, x2: 2250, text: 'Чтобы оттолкнуться, отпусти направление к стене и нажми прыжок' },
        { x1: 2250, x2: 3250, text: 'Подойдите к краю обрыва и спуститесь к логову' },
        { x1: 3250, x2: 4260, text: 'Зелёное Чудище уязвимо, когда оглушено после рывка или прыжка!' }
      ],
      battleMusic: 'forest',
      objective(G) { const f = G.flags, t = f.taken || []; if (!f.beastDead) return 'Идите через лес к логову Зелёного Чудища'; if (!t.includes('E:138,15')) return 'Возьмите Изумруд за ареной'; return 'Войдите в дверь (E)'; },
      bossSpawn: { x: 118 * T, y: 18 * T }, bossArena: { x1: 104 * T, x2: 133 * T, y1: 8 * T, y2: 18 * T },
      doorOpen(G) { return !!G.flags.beastDead; },
      tick(G, dt) {
        const p = G.player, f = G.flags;

        if (!f.beastDead && !G.bossActive && !G.scriptBusy() && p.cx > 105.5 * T && p.cx < 133 * T && p.y > 8 * T) G.runScript(S.L1_bossIntro());
      },
      onBossDefeated(G, boss) { if (boss.type === 'beast' && !G.flags.beastDead) G.runScript(S.L1_bossAfter()); },

      drawExtra(ctx, G) {
        const t = G.time;
        // указатель-стрелка у двери
        const f = G.flags;
        if (!f.beastDead) {
          // лёгкая дымка у арены
          ctx.save(); ctx.globalAlpha = 0.18 + 0.06 * Math.sin(t * 2); ctx.fillStyle = '#163a22'; ctx.fillRect(104 * T, 17 * T, 29 * T, 2); ctx.restore();
        }
      }
    });
  })();

  // ============================================================
  // УРОВЕНЬ 2. ЧЁРТОВО УЩЕЛЬЕ (вертикальный)
  // ============================================================
  (function () {
    const b = GB(44, 124);
    // внешние стены и потолок
    b.rect(0, 0, 2, 124, '#'); b.rect(42, 0, 2, 124, '#'); b.rect(0, 0, 44, 2, '#');
    // низ
    b.rect(0, 120, 44, 4, '#');
    // Шахта 1: поднимаемся по правой стене и выходим на площадку.
    b.rect(6, 96, 1, 25, '#');
    b.plat(3, 112, 3); b.plat(3, 104, 3); b.plat(3, 98, 3);
    // площадка 1 (y=96): x=7..13
    b.rect(7, 96, 12, 1, '#');
    // шахта 2: x=15..17, стены x=14 и x=18 (y=70..95), пол y=96
    b.rect(14, 70, 1, 24, '#'); b.rect(18, 70, 1, 26, '#');
    b.plat(15, 88, 3); b.plat(15, 80, 3); b.plat(15, 73, 3);
    // площадка 2 (y=70): x=6..13
    b.rect(6, 70, 8, 1, '#');
    // шахта 3: x=6..8, стены x=5 и x=9 (y=44..69), пол y=70
    b.rect(5, 44, 1, 26, '#'); b.rect(9, 44, 1, 24, '#');
    b.plat(6, 62, 3); b.plat(6, 54, 3); b.plat(6, 47, 3);
    // площадка 3 (y=44): x=10..17 + шипы
    b.rect(10, 44, 8, 1, '#');
    // шахта 4: x=19..22, стены x=18 и x=23 (y=18..43), пол y=44
    b.rect(18, 18, 1, 24, '#'); b.rect(23, 18, 1, 26, '#');
    b.rect(18, 44, 6, 1, '#');
    b.plat(19, 36, 4); b.plat(19, 28, 4); b.plat(19, 21, 4);
    // верхняя камера: пол y=18 x=4..18, потолок y=7 x=3..18, левая стена x=3
    b.rect(4, 18, 15, 1, '#'); b.rect(3, 7, 16, 1, '#'); b.rect(3, 8, 1, 10, '#');
    // маркеры
    b.put(4, 119, 'P'); b.put(5, 119, 'c');
    b.put(9, 95, 'c'); b.put(11, 95, 'x');
    b.put(8, 69, 'c'); b.put(11, 69, 'x');
    b.put(15, 43, '^'); b.put(16, 43, '^');
    b.put(11, 43, 'c'); b.put(13, 42, 'm');
    b.put(5, 17, 'c'); b.put(14, 16, 'E'); b.put(17, 17, 'D');
    // летуны
    b.put(7, 88, 'f'); b.put(13, 76, 'f'); b.put(12, 58, 'f'); b.put(20, 36, 'f'); b.put(13, 32, 'f');
    b.put(3, 119, 'B'); b.put(16, 17, 'B');
    LEVELS.push({
      id: 2, name: 'Чёртово Ущелье', chapter: 'Глава 3', theme: 'canyon', music: 'canyon',
      w: b.w, h: b.h, map: b.build(), player: 'mother', start: { x: 4 * T, y: 120 * T }, vertical: true,
      intro: () => S.L2_intro(), outro: () => S.L2_outro(),
      hints: [
        { x1: 0, x2: 99999, text: 'Держи прыжок и направление к стене для подъёма. Шахты: → ← → ←' },
        { x1: 0, x2: 99999, text: 'На вершине — выбор сферы. Сила или зрение?', yMax: 26 * T }
      ],
      doorOpen(G) { return !!G.flags.l2Sphere; },
      objective(G) { const f = G.flags, t = f.taken || []; if (!f.l2Sphere) return 'Поднимитесь на вершину ущелья к сфере выбора'; if (!t.includes('E:14,16')) return 'Возьмите Изумруд на вершине'; return 'Войдите в дверь (E)'; },
      onLoad(G) { this._em = false; if(G.flags.l2Sphere)G.flags.forceTried=true; },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (f.l2Sphere && !this._em && !(f.taken || []).includes('E:14,16')) {
          if (!G.ents.some(e => e.kind === 'pickup' && e.type === 'emerald' && !e.dead)) { this._em = true; const gem = new BWC.Ent.Pickup('emerald', 14 * T + 3, 16 * T + 3); gem.key = 'E:14,16'; G.ents.push(gem); }
        }
      },
      actions: [
        point(6,18,'Коснуться сферы силы',G=>G.runScript(S.L2_force(),()=>{G.flags.forceTried=true;}),'forceTried',93),
        point(12,18,'Выбрать зрение',G=>G.runScript(S.L2_vision(),()=>{G.flags.forceTried=true;}),'l2Sphere',93)
      ],
      drawExtra(ctx, G) {
        const t = G.time, f = G.flags;
        if (f.l2Sphere || G.player.y > 20 * T) return;
        // парящие сферы
        const sy = Math.sin(t * 2) * 5;
        ctx.save();if(f.forceTried)ctx.globalAlpha=.18;
        // золотая — сила
        BWC.Art.drawGlow(ctx, 'gold', 6 * T - 16, 14 * T - 12 + sy, 56, 0.6 + 0.15 * Math.sin(t * 3));
        ctx.save(); ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(6 * T + 16, 15 * T + 16 + sy, 17, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.arc(6 * T + 11, 15 * T + 10 + sy, 6, 0, 7); ctx.fill(); ctx.restore();
        ctx.restore();
        // зелёная — зрение (скромная)
        BWC.Art.drawGlow(ctx, 'green', 12 * T - 12, 15 * T - 8 + sy, 46, 0.5 + 0.2 * Math.sin(t * 2.4));
        ctx.save(); ctx.fillStyle = '#2fa877'; ctx.beginPath(); ctx.arc(12 * T + 16, 15 * T + 16 + sy, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#7df0b0'; ctx.beginPath(); ctx.arc(12 * T + 16, 15 * T + 16 + sy, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#d9ffe9'; ctx.beginPath(); ctx.arc(12 * T + 12, 15 * T + 12 + sy, 3, 0, 7); ctx.fill(); ctx.restore();
        // подписи

        ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)';
        ctx.fillStyle = '#ffe6a8'; ctx.strokeText('СИЛА', 6 * T + 16, 15 * T - 8 + sy); ctx.fillText('СИЛА', 6 * T + 16, 15 * T - 8 + sy);
        ctx.fillStyle = '#a9ffd6'; ctx.strokeText('ЗРЕНИЕ', 12 * T + 16, 15 * T - 8 + sy); ctx.fillText('ЗРЕНИЕ', 12 * T + 16, 15 * T - 8 + sy);

        ctx.restore();
      }
    });
  })();

  // ============================================================
  // УРОВЕНЬ 3. ХРАМ УТРЕННЕЙ РОСЫ
  // ============================================================
  (function () {
    const b = GB(130, 26);
    b.rect(0, 0, 1, 26, '#'); b.rect(129, 0, 1, 26, '#');
    // зал 1
    b.ground(1, 30, 20);
    b.rect(22, 18, 4, 2, '#');       // пьедестал под плиту 2
    b.plat(19, 18, 2);
    // пропасть со скрытыми платформами (x=31..48)
    b.plat(29,18,2); b.plat(32, 16, 3, 'H'); b.plat(38, 15, 3, 'H'); b.plat(43, 16, 3, 'H'); b.plat(47,18,2);
    // зал 2
    b.ground(49, 74, 20);
    b.rect(49, 10, 26, 1, '#');      // балка-потолок зала
    // ворота из плит: колонна x=57, y=11..19 (убирается при всех плитах)
    b.col(57, 11, 19, '#');
    // коридор к выходу
    b.ground(75, 128, 20);
    b.rect(77, 14, 52, 1, '#');      // потолок коридора
    // три печати (вспышка)
    b.col(84, 15, 19, 'S'); b.col(95, 15, 19, 'S'); b.col(106, 15, 19, 'S');
    // маркеры
    b.put(4, 19, 'P'); b.put(6, 19, 'c');
    b.put(12, 19, 'x'); b.put(16, 19, 'p'); b.put(24, 17, 'p'); b.put(28, 19, 't');
    b.put(44, 15, 'p'); b.put(39, 14, 'h');
    b.put(51, 19, 'c'); b.put(54, 19, 'x');
    b.put(60, 19, 'c'); b.put(68, 19, 'B'); b.put(74, 19, 'B');
    b.put(79, 19, 'c'); b.put(86, 18, 'm'); b.put(90, 19, 't'); b.put(100, 17, 'h');
    b.put(112, 19, 'x'); b.put(120, 19, 'm');
    b.put(124, 19, 'D'); b.put(122, 19, 'B'); b.put(127, 19, 'B'); b.put(2, 19, 'B');
    const GATE = []; for (let y = 11; y <= 19; y++) GATE.push([57, y]);
    LEVELS.push({
      id: 3, name: 'Храм Утренней Росы', chapter: 'Глава 4', theme: 'temple', music: 'temple',
      w: b.w, h: b.h, map: b.build(), player: 'mother', start: { x: 4 * T + 5, y: 20 * T },
      intro: () => S.L3_intro(), outro: () => S.L3_outro(),
      hints: [
        { x1: 0, x2: 31 * T, text: 'Наступите на плиты-переключатели. Третья плита скрыта — включите Изумрудное Зрение (V)' },
        { x1: 31 * T, x2: 49 * T, text: 'Скрытые платформы (H) тверды, только пока активно Изумрудное Зрение (V)' },
        { x1: 49 * T, x2: 80 * T, text: 'Когда все три плиты нажаты — ворота откроются. У алтаря жмите E' },
        { x1: 80 * T, x2: 99999, text: 'Печати снимаются Изумрудной Вспышкой (L). Двойной прыжок: Пробел в воздухе' }
      ],
      doorOpen(G) { return !!G.flags.l3Altar; },
      altarEmerald: { x: 68 * T, y: 19 * T - 8 },
      onLoad(G) {
        if (G.flags.platesDone) for (const c of GATE) G.world.setTile(c[0], c[1], ' ');
        this._gate = !!G.flags.platesDone;
      },
      tick(G, dt) {
        const W = G.world, f = G.flags, p = G.player;
        // плиты
        for (const pl of W.plates) {
          if (pl.pressed) continue;
          const rc = { x: pl.x + 2, y: pl.y + 26, w: 28, h: 6 };
          if (p.alive && p.onGround && p.x + p.w > rc.x && p.x < rc.x + rc.w && p.y + p.h >= rc.y - 8 && p.y + p.h <= rc.y + 14) W.pressPlate(pl);
        }
        if (!this._gate && W.allPlatesPressed()) {
          this._gate = true; G.flags.platesDone = true;
          for (const c of GATE) W.setTile(c[0], c[1], ' ');
          BWC.Audio.sfx('seal'); G.shake(8); BWC.FX.ring(57 * T + 16, 15 * T, '#ffd76a', 20, 160, 0.5, 6); BWC.FX.burst(57 * T + 16, 15 * T, 'gold', 20, 220, { r: 9 });
          BWC.UI.toast('Все три плиты нажаты', 'Ворота открыты'); G.saveSnapshot();
          G.updateObjective();
        }

      },
      objective(G) {
        const f = G.flags, W = G.world; if (!f.platesDone) return 'Активируйте три плиты-переключателя (' + W.platesPressed + ' / ' + W.platesTotal + ')';
        if (!f.l3Altar) return 'Подойдите к алтарю в глубине храма и нажмите E';
        if (W.countChar('S') > 0) return 'Снимите печати Изумрудной Вспышкой (L) и войдите в дверь';
        return 'Войдите в дверь храма (E)';
      },
      onPlatePressed(pl, G) { BWC.Audio.sfx('checkpoint'); BWC.FX.ring(pl.x + 16, pl.y + 20, '#5ff2b4', 8, 50, 0.35, 4); },
      actions: [point(68,20,'Коснуться алтаря',G=>{
        if (!G.flags.platesDone) { G.whisper('Сначала зажгите три плиты'); return; }
        G.runScript(S.L3_altar());
      },'l3Altar',106)],
      drawExtra(ctx, G) {
        const t = G.time, f = G.flags;
        // алтарный пьедестал
        BWC.Art.drawGlow(ctx, 'gold', 68 * T - 14, 18 * T - 20, 60, 0.35 + 0.12 * Math.sin(t * 2.5));
        ctx.save(); ctx.fillStyle = '#7a5623'; ctx.fillRect(68 * T - 2, 19 * T + 6, 36, 26); ctx.fillStyle = '#dab055'; ctx.fillRect(68 * T - 4, 19 * T + 2, 40, 6); ctx.fillStyle = '#513715'; ctx.fillRect(68 * T - 2, 20 * T - 6, 36, 6);
        ctx.fillStyle = '#ffd966'; ctx.fillRect(68 * T + 8, 19 * T + 10, 16, 4); ctx.restore();

      }
    });
  })();

  // ============================================================
  // Хрустальный зал: отдельная карта, та же система координат кристалла.
  (function () {
    const b = GB(150,48), CRYSTAL_X=106*T+16;
    b.ground(0,148,46); b.col(0,0,47,'#'); b.col(149,0,47,'#');
    b.rect(1,20,148,4,'#');
    b.rect(13,39,6,7,'#'); b.plat(8,43,3); b.plat(11,41,2);
    b.rect(22,46,14,2,' '); b.plat(22,42,4); b.plat(28,40,4,'H'); b.plat(34,42,4);
    b.rect(46,37,4,9,'#'); b.plat(41,43,3); b.plat(44,40,2);
    b.col(58,24,45,'S'); b.rect(65,46,10,2,' '); b.plat(66,44,3); b.plat(71,42,3);
    b.rect(83,41,6,5,'#'); b.plat(79,43,3); b.col(94,24,45,'S');
    for(const x of [5,39,76,99,136]) b.put(x,45,'c');
    for(const x of [9,52,81,96,129,140]) b.put(x,45,'B');
    for(const x of [18,43,63,88,111]) b.put(x,38,'f');
    for(const x of [11,54,80,125]) b.put(x,45,'x');
    b.put(62,45,'m');b.put(90,45,'m');b.put(101,45,'h');b.put(144,45,'D');
    LEVELS.push({
      id:4,name: 'Хрустальный Зал',theme:'crystal',music:'crystal',player:'mother',allowSwap:false,
      w:b.w,h:b.h,map:b.build(),start:{x:3*T,y:46*T},outro:S.L4_outro,
      hints:[{x1:0,x2:96*T,text:'Зрение (V) показывает скрытые мосты. Вспышка (L) разрушает печати.'}],
      actions:[point(106,46,'Открыть книгу у кристалла',G=>G.runScript(S.L4_crystal(),()=>G.runScript(S.L4_crystal_fight())),'crystalDone',125)],
      doorOpen:G=>!!G.flags.crystalDone,
      objective:G=>G.train?'Победите теней у портала':G.flags.crystalDone?'Идите к выходу из зала':'Найдите сиреневый кристалл и книгу Мурза',
      tick(){},drawExtra(ctx,G){
        const t=G.time,f=G.flags,A=BWC.Art;
        // ---------- КРИСТАЛЛ В ХРУСТАЛЬНОМ ЗАЛЕ ----------
        const cy = 46 * T; // пол зала
        const pulse = 0.5 + 0.2 * Math.sin(t * 2.2);
        A.drawGlow(ctx, f.crystalDone ? 'cyan' : 'purple', CRYSTAL_X - 90, cy - 190, 110, f.crystalDone ? 0.25 : pulse);
        ctx.save();
        ctx.fillStyle = '#382c66'; ctx.fillRect(CRYSTAL_X - 44, cy - 40, 88, 40); ctx.fillStyle = '#584795'; ctx.fillRect(CRYSTAL_X - 38, cy - 44, 76, 10); ctx.fillStyle = '#8570c8'; ctx.fillRect(CRYSTAL_X - 38, cy - 44, 76, 3);
        ctx.fillStyle = '#2a1f52'; ctx.fillRect(CRYSTAL_X - 48, cy - 8, 96, 8);
        // кристалл
        ctx.fillStyle = f.crystalDone ? '#3d3366' : '#8a5cff'; ctx.beginPath(); ctx.moveTo(CRYSTAL_X, cy - 150); ctx.lineTo(CRYSTAL_X + 30, cy - 92); ctx.lineTo(CRYSTAL_X + 16, cy - 44); ctx.lineTo(CRYSTAL_X - 16, cy - 44); ctx.lineTo(CRYSTAL_X - 30, cy - 92); ctx.closePath(); ctx.fill();
        ctx.fillStyle = f.crystalDone ? '#4d427e' : '#c9a8ff'; ctx.beginPath(); ctx.moveTo(CRYSTAL_X, cy - 150); ctx.lineTo(CRYSTAL_X + 30, cy - 92); ctx.lineTo(CRYSTAL_X + 4, cy - 70); ctx.closePath(); ctx.fill();
        ctx.fillStyle = f.crystalDone ? '#2f2756' : '#5b3fd0'; ctx.beginPath(); ctx.moveTo(CRYSTAL_X, cy - 150); ctx.lineTo(CRYSTAL_X - 30, cy - 92); ctx.lineTo(CRYSTAL_X - 4, cy - 70); ctx.closePath(); ctx.fill();
        if (!f.crystalDone) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(CRYSTAL_X - 8, cy - 128, 4, 20); }
        // книга на подставке
        ctx.fillStyle = '#2a2148'; ctx.fillRect(CRYSTAL_X + 58, cy - 58, 30, 8); ctx.fillStyle = '#8a8fa8'; ctx.fillRect(CRYSTAL_X + 60, cy - 72, 26, 16); ctx.fillStyle = '#c6cbe0'; ctx.fillRect(CRYSTAL_X + 60, cy - 72, 26, 3); ctx.fillStyle = '#5ff2b4'; ctx.fillRect(CRYSTAL_X + 70, cy - 67, 6, 6);
        ctx.restore();
      }
    });
  })();

  // ============================================================
  // УРОВЕНЬ 5. НОЧНАЯ ДЕРЕВНЯ
  // ============================================================
  (function () {
    const b = GB(100,26);
    b.col(0,0,25,'#'); b.col(99,0,25,'#'); b.ground(1,98,20);
    b.plat(14, 15, 8); b.plat(30, 14, 9); b.plat(48, 15, 8); b.plat(64, 16, 6);
    // зоны тени
    b.rect(10, 17, 8, 3, 'z'); b.rect(24, 17, 8, 3, 'z'); b.rect(39, 17, 9, 3, 'z'); b.rect(55, 17, 6, 3, 'z'); b.rect(70, 17, 9, 3, 'z'); b.rect(84, 17, 8, 3, 'z');
    // ворота к арене (убираются после разговора с Шаманкой)
    b.col(94, 6, 19, '#');
    // маркеры
    b.put(3, 19, 'P'); b.put(5, 19, 'c');
    b.put(9, 19, 'x'); b.put(21, 18, 's'); b.put(17, 14, 'h');
    b.put(33, 19, 'x'); b.put(34, 13, 'm'); b.put(36, 18, 's');
    b.put(38, 19, 'c'); b.put(52, 19, 'x'); b.put(51, 14, 'h'); b.put(51, 18, 's');
    b.put(62, 19, 'c'); b.put(68, 18, 's');
    b.put(72, 19, 'c'); b.put(82, 18, 's'); b.put(79, 19, 'x'); b.put(92, 19, 'x');
    b.put(96,19,'D');
    for(const x of [7,19,29,44,61,75,88])b.put(x,19,'B');
    const GATE = []; for (let y = 6; y <= 19; y++) GATE.push([94, y]);
    const HOUSE_X = 80*T+16;
    LEVELS.push({
      id: 17, name: 'Ночная Деревня', chapter: 'Глава 7', theme: 'night', music: 'night',
      w: b.w, h: b.h, map: b.build(), player: 'mother', start: { x: 3 * T + 5, y: 20 * T }, allowSwap: false, hasStealth: true,
      intro: () => S.L5_intro_hint(),
      hints: [
        { x1: 0, x2: 99999, text: 'Прячьтесь в тенях (тёмные зоны): теневые враги не видят вас, пока вы в тени' }
      ],
      actions:[point(80,20,'Войти к Шаманке',G=>G.runScript(S.L5_shaman()),'shamanMet',112)],
      doorOpen:G=>!!G.flags.shamanMet,
      onLoad(G) { this._gateOpen = !!G.flags.shamanMet; if (this._gateOpen) for (const c of GATE) G.world.setTile(c[0], c[1], ' '); },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (f.shamanMet && !this._gateOpen) { this._gateOpen = true; for (const c of GATE) G.world.setTile(c[0], c[1], ' '); BWC.Audio.sfx('seal'); BWC.FX.ring(94 * T + 16, 14 * T, '#8fa8ff', 20, 150, 0.5, 6); G.shake(8); }
        if (G.scriptBusy() || G.bossActive) return;
        if (!f.murkaWhisper && p.cx > 65 * T && p.cx < 70 * T) { G.runScript(S.L5_murka()); return; }
      },
      objective:G=>G.flags.shamanMet?'Тени уже у площади — спешите к воротам':G.flags.murkaWhisper?'Найдите дом Шаманки':'Пройдите деревню, прячась в тенях',
      drawExtra(ctx, G) {
        const t = G.time, A = BWC.Art, gy = 20 * T;
        // дома деревни
        const house = (x, w, h, roof, lit, seed) => {
          ctx.save();
          ctx.fillStyle = '#1b2450'; ctx.fillRect(x, gy - h, w, h);
          ctx.fillStyle = '#232e63'; for (let i = 0; i < 5; i++) ctx.fillRect(x + 6, gy - h + 12 + i * 24, w - 12, 2);
          ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 14, gy - h); ctx.lineTo(x + w / 2, gy - h - h * 0.42); ctx.lineTo(x + w + 14, gy - h); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#0e1538'; ctx.beginPath(); ctx.moveTo(x + w / 2, gy - h - h * 0.42); ctx.lineTo(x + w + 14, gy - h); ctx.lineTo(x + w * 0.62, gy - h); ctx.closePath(); ctx.fill();
          // труба
          ctx.fillStyle = '#39416b'; ctx.fillRect(x + w - 28, gy - h - h * 0.36, 12, 26);
          for (let i = 0; i < 3; i++) { const wx = x + 18 + i * (w - 52) / 2.4, wy = gy - h + 34, on = lit && ((Math.floor(t * 0.7) + i + seed) % 5 !== 0); ctx.fillStyle = on ? '#ffc857' : '#28325e'; ctx.fillRect(wx, wy, 22, 26); if (on) { ctx.fillStyle = '#ffe6a0'; ctx.fillRect(wx + 3, wy + 3, 6, 8); A.drawGlow(ctx, 'gold', wx - 16, wy - 12, 44, 0.25 + 0.05 * Math.sin(t * 3 + i)); } ctx.fillStyle = '#10183a'; ctx.fillRect(wx + 10, wy, 2, 26); }
          ctx.restore();
        };
        house(140, 150, 120, '#7a2a3a', true, 1); house(420, 170, 140, '#5a2a6a', true, 2); house(700, 140, 110, '#7a3a2a', true, 3);
        house(1000, 180, 150, '#3a2a7a', true, 4); house(1380, 150, 120, '#6a2a4a', true, 5); house(1700, 160, 130, '#2a3a7a', true, 6);
        house(2060, 150, 120, '#7a2a3a', true, 7);
        // хижина Шаманки
        const hx = HOUSE_X;
        A.drawGlow(ctx, 'purple', hx - 110, gy - 140, 100, 0.28 + 0.08 * Math.sin(t * 2));
        ctx.save(); ctx.fillStyle = '#2c2650'; ctx.fillRect(hx - 86, gy - 130, 172, 130); ctx.fillStyle = '#3a326a'; for (let i = 0; i < 6; i++) ctx.fillRect(hx - 80, gy - 120 + i * 20, 160, 2);
        ctx.fillStyle = '#4a3a7a'; ctx.beginPath(); ctx.moveTo(hx - 108, gy - 130); ctx.lineTo(hx, gy - 196); ctx.lineTo(hx + 108, gy - 130); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2e2456'; ctx.beginPath(); ctx.moveTo(hx, gy - 196); ctx.lineTo(hx + 108, gy - 130); ctx.lineTo(hx + 40, gy - 130); ctx.closePath(); ctx.fill();
        // рога-оберег над дверью
        ctx.strokeStyle = '#d8c7a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hx - 26, gy - 138); ctx.quadraticCurveTo(hx - 40, gy - 162, hx - 30, gy - 178); ctx.stroke(); ctx.beginPath(); ctx.moveTo(hx + 26, gy - 138); ctx.quadraticCurveTo(hx + 40, gy - 162, hx + 30, gy - 178); ctx.stroke();
        // дверь
        ctx.fillStyle = '#161032'; ctx.fillRect(hx - 20, gy - 64, 40, 64); ctx.fillStyle = '#ffc857'; ctx.fillRect(hx - 14, gy - 58, 28, 5);
        // окна-свечи
        for (const wx of [hx - 58, hx + 40]) { ctx.fillStyle = '#ffc857'; ctx.fillRect(wx, gy - 92, 18, 22); A.drawGlow(ctx, 'gold', wx - 14, gy - 96, 34, 0.35 + 0.08 * Math.sin(t * 4 + wx)); }
        ctx.restore();

      }
    });
  })();

  // ============================================================
  // УРОВЕНЬ 6. ДОЛИНА ШЕПЧУЩИХ КАМНЕЙ
  // ============================================================
  (function () {
    const b = GB(150, 30);
    b.rect(0, 0, 1, 30, '#'); b.rect(149, 0, 1, 30, '#');
    b.ground(1, 22, 24);
    b.rect(21, 22, 2, 8, '#'); b.rect(23, 20, 8, 10, '#');
    b.ground(31, 56, 24);
    b.plat(57, 22, 3); b.plat(61, 21, 3);
    b.rect(64, 20, 10, 10, '#');
    b.ground(74, 100, 24);
    b.plat(102, 22, 2); b.plat(105, 20, 2); b.plat(108, 22, 2);
    b.ground(111, 148, 24);
    // маркеры
    b.put(4, 23, 'P'); b.put(6, 23, 'c'); b.put(12, 23, 'x');
    b.put(28, 19, 'r'); b.put(24, 19, 'c'); b.put(30, 18, 'm');
    b.put(34, 23, 'c'); b.put(38, 23, 'x'); b.put(36, 18, 'f'); b.put(44, 17, 'f'); b.put(44, 23, 'r');
    b.put(48, 23, 's'); b.put(50, 23, 'r'); b.put(52, 19, 'f'); b.put(54, 23, 'x');
    b.put(60, 22, 'f'); b.put(66, 19, 'c'); b.put(68, 18, 'h'); b.put(70, 19, 'r'); b.put(72, 19, 'f');
    b.put(78, 23, 'r'); b.put(82, 23, 'x'); b.put(85, 18, 'f'); b.put(86, 23, 's'); b.put(92, 23, 't'); b.put(90, 23, 'x'); b.put(95, 17, 'f'); b.put(96, 23, 'r'); b.put(98, 21, 'm');
    b.put(113, 23, 'c'); b.put(116, 22, 'h'); b.put(122, 23, 'r'); b.put(130, 23, 'r'); b.put(126, 23, 'x');
    b.put(140, 23, 'D');
    b.put(3, 23, 'B'); b.put(27, 19, 'B'); b.put(69, 19, 'B'); b.put(112, 23, 'B'); b.put(138, 23, 'B');
    const HERB = { x: 119 * T + 16, y: 24 * T };
    const WHISPER_LINES = ['…он идёт за тобой…', '…она — твоё будущее…', '…семь изумрудов…', '…дыра в мироздании…', '…не отпускай…', '…мама, я помню…', '…Луттиана жива…', '…зашей её…'];
    LEVELS.push({
      id: 6, name: 'Долина Шепчущих Камней', chapter: 'Глава 8', theme: 'valley', music: 'valley',
      w: b.w, h: b.h, map: b.build(), player: 'mother', start: { x: 4 * T + 5, y: 24 * T }, allowSwap: false,
      outro: () => S.L6_outro(),
      hints: [
        { x1: 0, x2: 99999, text: 'Ищите камни с голубыми знаками и поляну Лунных Трав' }
      ],
      altarEmerald: { x: 122 * T, y: 23 * T - 22 },
      doorOpen(G) { return !!G.flags.farewell; },
      onLoad(G) { this._ambush = !!G.flags.ambushDone; },
      tick(G, dt) {
        const p = G.player, f = G.flags;

        if (G.scriptBusy()) return;
        if (!this._ambush && p.cx > 76 * T && p.cx < 84 * T) { this._ambush = true; G.flags.ambushDone = true; G.runScript(S.L6_ambush()); return; }
        if (!f.farewell) G.objective = 'Найдите Лунные Травы на поляне среди синих грибов';
        else G.objective = 'Идите к выходу из долины';
      },
      actions:[point(119,24,'Сорвать Лунную Траву',G=>G.runScript([...S.L6_echo(),...S.L6_farewell(),H.act(g=>g.giveEmeraldAtAltar())]),'farewell',113)],
      stones:WHISPER_LINES,
      drawExtra(ctx, G) {
        const t = G.time, A = BWC.Art, f = G.flags;
        // шепчущие камни
        for (let i = 0; i < G.world.specials.r.length; i++) {
          const r = G.world.specials.r[i], cx = r.x + 16, by = r.y + 30;
          A.drawGlow(ctx, 'cyan', cx - 26, by - 54, 34, 0.28 + 0.12 * Math.sin(t * 2 + i * 1.7));
          ctx.save(); ctx.fillStyle = '#3a4d5e'; ctx.beginPath(); ctx.moveTo(cx - 14, by); ctx.lineTo(cx - 11, by - 34); ctx.lineTo(cx - 3, by - 46); ctx.lineTo(cx + 9, by - 40); ctx.lineTo(cx + 14, by); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#52708a'; ctx.beginPath(); ctx.moveTo(cx - 11, by - 34); ctx.lineTo(cx - 3, by - 46); ctx.lineTo(cx + 9, by - 40); ctx.lineTo(cx, by - 26); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#9becff'; const gl = 0.5 + 0.5 * Math.sin(t * 3 + i);
          ctx.globalAlpha = 0.5 + 0.5 * gl; ctx.fillRect(cx - 4, by - 30, 3, 14); ctx.fillRect(cx + 2, by - 26, 3, 8); ctx.fillRect(cx - 8, by - 20, 4, 3); ctx.globalAlpha = 1;
          ctx.restore();
        }
        // поляна Лунных Трав
        if (!f.farewell) {
          for (let i = 0; i < 11; i++) {
            const fx = 114 * T + i * 34 + (i % 3) * 8, fy = 24 * T - 16 - (i % 2) * 10;
            A.drawGlow(ctx, 'blue', fx - 12, fy - 14, 20, 0.35 + 0.15 * Math.sin(t * 2.4 + i));
            const spr = A.SPR.herb; ctx.drawImage(spr, fx, fy - 20, 32, 32);
          }
          A.drawGlow(ctx, 'white', HERB.x - 50, HERB.y - 84, 60, 0.35 + 0.15 * Math.sin(t * 3));
          ctx.save(); ctx.drawImage(A.SPR.herb, HERB.x - 24, HERB.y - 76, 48, 48); ctx.restore();

        }
      }
    });
  })();

  // ============================================================
  // УРОВЕНЬ 7. СВЯТИЛИЩЕ ПЕРВОГО КОДА
  // ============================================================
  (function () {
    const b = GB(160, 28);
    b.rect(0, 0, 1, 28, '#'); b.rect(159, 0, 1, 28, '#');
    b.ground(1, 159, 22);
    b.plat(44, 18, 4); b.plat(50, 16, 4); b.plat(88, 18, 3);
    b.rect(93, 18, 4, 1, '#'); b.rect(114, 18, 5, 1, '#');
    // замки-стены: каждая с балкой-потолком
    const lock = (x, ch, w) => { b.col(x, 15, 21, ch); if (w === 2) b.col(x + 1, 15, 21, ch === 'S' ? 'K' : 'S'); b.rect(x - 1, 14, 2 + (w || 1), 1, '#'); };
    lock(10, 'K'); lock(38, 'S'); lock(56, 'K'); lock(66, 'S'); lock(80, 'S', 2); lock(99, 'S'); lock(104, 'K');
    // маркеры
    b.put(3, 21, 'P'); b.put(6, 21, 'c'); b.put(13, 21, 'm'); b.put(16, 21, 't'); b.put(18, 16, 'f'); b.put(19, 21, 'x');
    b.put(28, 21, 'c'); b.put(33, 21, 'm');
    b.put(46, 15, 'f'); b.put(52, 15, 'h'); b.put(58, 21, 'c'); b.put(60, 21, 'm');
    b.put(70, 21, 't'); b.put(72, 17, 'f'); b.put(84, 21, 'c'); b.put(86, 21, 'm');
    b.put(94, 17, 't'); b.put(101, 14, 'f'); b.put(107, 16, 'f'); b.put(113, 21, 'c'); b.put(116, 16, 'h'); b.put(118, 21, 'x'); b.put(124, 21, 'm');
    b.put(137, 21, 'D');
    b.put(2, 21, 'B'); b.put(17, 21, 'B'); b.put(30, 21, 'B'); b.put(40, 21, 'B'); b.put(64, 21, 'B'); b.put(78, 21, 'B'); b.put(86, 21, 'B'); b.put(111, 21, 'B'); b.put(128, 21, 'B'); b.put(135, 21, 'B');
    const ALTAR_X = 130 * T + 16, FLOOR_Y = 22 * T;
    LEVELS.push({
      id: 7, name: 'Святилище Первого Кода', chapter: 'Глава 9', theme: 'tech', music: 'tech',
      w: b.w, h: b.h, map: b.build(), player: 'daughter', start: { x: 3 * T + 5, y: FLOOR_Y },

      allowSwap: true, needMotherJoin: true,
      hints: [
        { x1: 0, x2: 11 * T, text: 'Дочь: магия взгляда (L) — самонаводящийся снаряд, взламывает коды Техно-Кота' },
        { x1: 11 * T, x2: 31 * T, text: 'Идите вперёд навстречу матери' },
        { x1: 31 * T, x2: 110 * T, text: 'Tab — смена персонажа: мать снимает печати Вспышкой (L), дочь взламывает коды взглядом (L)' },
        { x1: 110 * T, x2: 99999, text: 'Святилище Лунных Котов — за последними башнями' }
      ],
      doorOpen(G) { return !!G.flags.awakened; },
      onLoad(G) { },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (G.scriptBusy()) return;
        if (!f.mentorMet && p.cx > 4 * T) { G.runScript(S.L7_mentorStart(), () => { G.flags.mentorMet = true; }); return; }
        if (!f.motherJoined && p.cx > 31 * T) { G.runScript(S.L7_motherJoin()); return; }
        if (f.motherJoined && !f.michaelAttack && p.cx > 86 * T) { G.runScript(S.L7_michael()); return; }
        if (!f.motherJoined) G.objective = 'Взламывайте коды магией взгляда дочери (L) и идите вперёд';
        else if (!f.michaelAttack) G.objective = 'Печати — Вспышкой матери (L), коды — взглядом дочери (L). Tab — смена персонажа';
        else if (!f.awakened) G.objective = 'Доберитесь до Святилища Лунных Котов';
        else G.objective = 'Войдите в дверь Святилища';
      },
      actions:[point(130,22,'Войти в Святилище',G=>G.runScript([...S.L7_awake(),...S.L7_fusion()]),'awakened',132)],
      drawExtra(ctx, G) {
        const t = G.time, A = BWC.Art, f = G.flags;
        // алтарь-консоль Святилища
        A.drawGlow(ctx, f.awakened ? 'green' : 'cyan', ALTAR_X - 90, FLOOR_Y - 150, 100, 0.3 + 0.12 * Math.sin(t * 2.4));
        ctx.save();
        ctx.fillStyle = '#131a2e'; ctx.fillRect(ALTAR_X - 56, FLOOR_Y - 38, 112, 38); ctx.fillStyle = '#232d48'; ctx.fillRect(ALTAR_X - 50, FLOOR_Y - 44, 100, 8);
        ctx.fillStyle = '#3ff2ff'; ctx.fillRect(ALTAR_X - 44, FLOOR_Y - 42, 88, 3); ctx.fillStyle = '#ff4fd8'; ctx.fillRect(ALTAR_X - 32, FLOOR_Y - 26, 22, 4); ctx.fillStyle = '#3ff2ff'; ctx.fillRect(ALTAR_X + 6, FLOOR_Y - 26, 32, 4);
        // пилон-голограмма
        ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 3); ctx.strokeStyle = '#3ff2ff'; ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) { const r = 44 + i * 14 + Math.sin(t * 2 + i) * 4; ctx.beginPath(); ctx.ellipse(ALTAR_X, FLOOR_Y - 96, r, r * 0.32, 0, 0, 7); ctx.stroke(); }
        ctx.globalAlpha = 1; ctx.fillStyle = '#3ff2ff'; ctx.fillRect(ALTAR_X - 2, FLOOR_Y - 78, 4, 34); ctx.fillStyle = '#c9fbff'; ctx.fillRect(ALTAR_X - 5, FLOOR_Y - 128 + Math.sin(t * 2) * 4, 10, 10);
        ctx.restore();
        A.drawGlow(ctx, 'green', ALTAR_X - 20, FLOOR_Y - 136 + Math.sin(t * 2) * 4, 26, 0.6);

      }
    });
  })();

  // ============================================================
  // УРОВЕНЬ 8. ЯДРО ПУСТОТЫ (ФИНАЛ)
  // ============================================================
  (function () {
    const b = GB(44, 24);
    b.rect(0, 0, 44, 1, '#'); b.rect(0, 23, 44, 1, '#'); b.rect(0, 0, 1, 24, '#'); b.rect(43, 0, 1, 24, '#');
    b.put(22, 12, 'B'); b.put(8, 8, 'B'); b.put(36, 8, 'B'); b.put(8, 18, 'B'); b.put(36, 18, 'B');
    LEVELS.push({
      id: 8, name: 'Ядро Пустоты', chapter: 'Глава 10', theme: 'void', music: 'void',
      w: b.w, h: b.h, map: b.build(), player: 'koto', start: { x: 22 * T, y: 14 * T }, allowSwap: false, isFinal: true,
      intro: () => S.L8_intro(), outro: null,
      hints: [{ x1: 0, x2: 99999, text: 'A/D — влево-вправо · W/S — вверх-вниз · L — луч Котородицы · K — рывок' }],
      doorOpen() { return false; },
      bossSpawn: { x: 22 * T, y: 6 * T }, bossArena: { x1: 70, x2: 1210, y1: 70, y2: 650 },
      onLoad(G) { this._started = false; },
      tick(G, dt) {
        if (!this._started && !G.scriptBusy() && !G.bossActive) { this._started = true; G.startBoss('lion'); }
      },
      objective(G) {
        const boss = G.bossByType('lion');
        if (boss && boss.phase === 3) return 'Уберите когти. Подлетите к дочке и обнимите её (E)';
        return 'Победите Льва666 — Ядро Пустоты';
      },

      onBossDefeated(G, boss) { },
      drawExtra(ctx, G) {
        const t = G.time, A = BWC.Art, boss = G.bossByType && G.bossByType('lion');
        const ph = boss ? boss.phase : 1;
        A.drawGlow(ctx, ph === 3 ? 'red' : 'purple', 640, 250, 260, 0.22 + 0.07 * Math.sin(t * 1.8));
        A.drawGlow(ctx, 'red', 640, 250, 36 + 6 * Math.sin(t * 3), 0.5);
      }
    });
  })();

  // Additional journeys. Terrain, encounter positions and checkpoints are in tiles.
  function journey(id,name,theme,width,design,options) {
    const b=GB(width,26);
    b.ground(0,width-1,20); b.col(0,0,19,'#'); b.col(width-1,0,19,'#');
    b.put(3,19,'P');b.put(width-5,19,'D');
    const tools={
      gap:(x,w)=>b.rect(x,20,w,6,' '),
      step:(x,w,height)=>b.rect(x,20-height,w,height,'#'),
      marks:(ch,...xs)=>xs.forEach(x=>b.put(x,19,ch)),
      ledges:(...rows)=>rows.forEach(row=>b.plat(...row))
    };
    design(b,tools);
    LEVELS.push({id,name,theme,music:theme,w:b.w,h:b.h,map:b.build(),player:'mother',
      start:{x:3*T+5,y:20*T},allowSwap:false,tick(){},...options});
  }
  function signal(x,y,key,label,message,requiresMentor=false) {
    const a=point(x,y,label,G=>{
      if(requiresMentor && !G.flags.mentorMet){G.whisper('Сначала спроси совета у Уголька');return;}
      G.flags[key]=true;G.saveSnapshot();G.updateObjective();
      BWC.Audio.sfx('checkpoint'); BWC.FX.ring(a.x,a.y,'#86ffe0',6,74,.4,4);
      G.whisper(message);
    },key,74);
    a.beacon=true;return a;
  }
  const guide=(text)=>[{x1:0,x2:Infinity,text}];
  const all=(G,keys)=>keys.every(k=>G.flags[k]);
  const count=(G,keys)=>keys.filter(k=>G.flags[k]).length+' / '+keys.length;
  const exit='Пройдите через ворота справа';

  journey(9,'Лес Луттианы','forest',85,(b,{gap,step,marks,ledges})=>{
    step(12,4,2);gap(22,3);step(31,5,2);step(36,5,4);gap(44,7);
    ledges([19,17,3],[26,16,4],[44,18,3],[49,18,4],[57,17,5],[63,15,3]);
    marks('c',18,42,55);marks('B',6,28,54,69,75);marks('x',27,60);b.put(38,15,'h');marks('o',19,43,66);
  },{
    intro:S.L1_intro,
    barks:[{x1:480,x2:760,who:'ugol',text:'Не бойся травы под лапами, Буся. Она помнит тебя.'},{x1:1900,x2:2200,who:'mother',text:'Странное место… но здесь пахнет домом.'}],
    actions:[point(72,20,'Поговорить с Угольком',G=>G.runScript(S.L1_ugol()),'ugolMet',112)],
    doorOpen:G=>!!G.flags.ugolMet,objective:G=>G.flags.ugolMet?exit:'Идите вдоль огней к чёрному коту на поляне',
    hints:[{x1:0,x2:650,text:'A / D — идти   ·   Пробел — прыгать   ·   J — удар   ·   K — рывок'},
      {x1:650,x2:1950,text:'Над пропастью прыгайте с уступа на уступ. Маяк сохранит путь.'}],
    drawExtra(c,G){if(!G.flags.ugolMet)actor(c,G,'ugol',72,20);}
  });
  journey(10,'Дозорный перевал','forest',99,(b,{gap,step,marks,ledges})=>{
    step(15,6,3);step(21,6,6);gap(27,9);step(36,5,5);step(41,4,3);
    ledges([10,18,3],[28,13,3],[33,14,2],[55,17,4],[61,15,4],[68,14,4]);
    step(74,5,5);marks('x',8,51,66);marks('c',13,48,81);marks('B',5,49,84,91);marks('o',12,52,70);
    b.put(38,12,'f');b.put(63,12,'f');b.put(56,16,'h');b.rect(58,19,3,1,'^');
  },{
    barks:[{x1:220,x2:460,who:'snow',text:'Тише… Чудище слышит каждый шорох.'},{x1:1500,x2:1850,who:'snow',text:'Держись рядом. Я знаю тропу.'}],
    actions:[point(87,20,'Познакомиться со Снежком',G=>G.runScript(S.meetSnow()),'snowMet',108)],
    doorOpen:G=>!!G.flags.snowMet,objective:G=>G.flags.snowMet?exit:'Найдите командира стражи за перевалом',
    hints:guide('К стене + прыжок — взобраться. В воздухе можно сделать рывок.'),
    drawExtra(c,G){actor(c,G,'snow',87,20);}
  });
  journey(11,'Разбитый мост','canyon',106,(b,{gap,step,marks,ledges})=>{
    gap(13,16);gap(40,17);gap(71,16);step(30,6,3);step(63,5,3);
    ledges([14,18,3],[19,16,4],[25,17,3],[40,18,4],[46,16,3],[51,15,4],[56,17,2],
      [71,18,3],[76,17,4],[82,15,4],[88,17,3]);
    marks('c',10,38,69,93);marks('B',7,37,59,95);marks('x',8,60,98);
    for(const x of [26,52,83])b.put(x,12,'f');b.put(47,15,'h');
  },{
    actions:[signal(32,17,'bridgeWest','Зажечь западный огонь','Сквозь туман видна вторая опора'),
      signal(65,17,'bridgeEast','Зажечь восточный огонь','Слышишь ветер в шахте?')],
    doorOpen:G=>G.flags.bridgeWest&&G.flags.bridgeEast,
    objective(G){return this.doorOpen(G)?exit:'Зажгите огни на двух опорах моста: '+count(G,['bridgeWest','bridgeEast']);}
  });
  journey(12,'Сады утренней росы','temple',105,(b,{gap,step,marks,ledges})=>{
    gap(16,16);gap(50,13);gap(78,12);
    ledges([17,18,3,'H'],[22,16,4,'H'],[28,17,3],[39,18,4],[44,16,3],[49,15,4,'H'],
      [55,17,3,'H'],[60,18,3],[78,18,4],[83,16,4,'H'],[88,15,4,'H'],[92,17,3]);
    marks('c',13,35,71);marks('x',10,41,73,95);marks('B',7,38,70,94);b.put(30,13,'f');b.put(54,12,'f');marks('o',34,72);
  },{
    barks:[{x1:200,x2:520,who:'mother',text:'Утренняя роса… Капли как маленькие звёзды.'}],
    actions:[signal(23,16,'dew1','Собрать росу','Капля дрожит на кончике уса'),signal(50,15,'dew2','Собрать росу','В воде отражается храм'),signal(89,15,'dew3','Собрать росу','Из храма доносится звон')],
    doorOpen:G=>all(G,['dew1','dew2','dew3']),objective(G){return this.doorOpen(G)?exit:'Соберите три капли на скрытых мостах: '+count(G,['dew1','dew2','dew3']);},
    hints:guide('Включите Изумрудное Зрение (V или ◉), чтобы встать на скрытые платформы.')
  });

  // The three lessons share a dedicated sanctuary, not the crystal map.
  journey(13,'Алтарь Снежка','temple',98,(b,{step,marks,ledges})=>{
    step(50,4,4);ledges([9,18,5],[16,16,6],[23,18,4],[55,17,4],[66,16,3],[75,16,3]);
    marks('B',6,19,26,47,55,60,81,90);marks('c',29,45,57,87);marks('o',22,72);
  },{
    intro:S.L4_intro,runeCells:[[64,19],[73,19],[82,19]],
    barks:[{x1:700,x2:1000,who:'snow',text:'Смотри в оба. Зеркало любит подшутить.'}],
    actions:[point(34,20,'Вызвать отражение',G=>G.runScript(S.L4_t1_start()),'t1',112),
      point(51,18,'Начать тренировку со Снежком',G=>{
        if(!G.flags.t1)return G.whisper('Сначала победи отражение у зеркала');
        G.runScript(S.L4_t2_start());
      },'t2',153),
      point(61,20,'Пробудить руны',G=>{
        if(!G.flags.t2)return G.whisper('Сначала закончи тренировку со стрелами');
        G.runScript(S.L4_t3_start());
      },'t3',105)],
    doorOpen:G=>all(G,['t1','t2','t3']),
    objective(G){
      if(G.train)return {clone:'Победите своё отражение',bolts:'Уклоняйтесь от стрел Снежка',runes:'Разрушьте три печати Вспышкой (L)'}[G.train.type];
      if(!G.flags.t1)return '1 / 3   Найдите зеркало у крепости';
      if(!G.flags.t2)return '2 / 3   Подойдите к Снежку на помосте';
      return G.flags.t3?exit:'3 / 3   Коснитесь круга за помостом';
    },
    drawExtra(ctx,G){
      const t=G.time,A=BWC.Art,FLOOR_Y=20*T;
        // ---------- КРЕПОСТЬ (задний план плато) ----------
        const gx = 27 * T, gy = FLOOR_Y; // начало частокола
        ctx.save();
        // частокол
        ctx.fillStyle = '#5a3c22'; ctx.fillRect(gx, gy - 112, 6 * T, 112);
        for (let i = 0; i < 24; i++) { const x = gx + i * 8; ctx.fillStyle = i % 2 ? '#6b4828' : '#4a3019'; ctx.fillRect(x, gy - 122, 8, 122); ctx.beginPath(); ctx.moveTo(x, gy - 122); ctx.lineTo(x + 4, gy - 132); ctx.lineTo(x + 8, gy - 122); ctx.closePath(); ctx.fill(); }
        // башни-ворота
        for (const tx of [gx + 10, gx + 5 * T + 14]) {
          ctx.fillStyle = '#4a3019'; ctx.fillRect(tx - 6, gy - 208, 92, 208); ctx.fillStyle = '#6b4828'; ctx.fillRect(tx, gy - 200, 80, 200);
          ctx.fillStyle = '#7a2a2a'; ctx.beginPath(); ctx.moveTo(tx - 14, gy - 208); ctx.lineTo(tx + 40, gy - 268); ctx.lineTo(tx + 94, gy - 208); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#5a1c1c'; ctx.beginPath(); ctx.moveTo(tx + 40, gy - 268); ctx.lineTo(tx + 94, gy - 208); ctx.lineTo(tx + 54, gy - 208); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffc857'; ctx.fillRect(tx + 26, gy - 170, 28, 32); ctx.fillStyle = '#2a1a0c'; ctx.fillRect(tx + 38, gy - 170, 3, 32); ctx.fillRect(tx + 26, gy - 156, 28, 3);
          ctx.fillStyle = '#2c66c8'; ctx.fillRect(tx + 18, gy - 128, 44, 30); ctx.fillStyle = '#a9d8ff'; ctx.fillRect(tx + 18, gy - 128, 44, 4); ctx.fillStyle = '#7df0b0'; ctx.fillRect(tx + 35, gy - 118, 10, 10);
        }
        // ворота
        ctx.fillStyle = '#3a2412'; ctx.fillRect(gx + 64, gy - 118, 178, 118); ctx.fillStyle = '#5c3d22';
        for (let i = 0; i < 8; i++) ctx.fillRect(gx + 68 + i * 22, gy - 114, 18, 114);
        ctx.fillStyle = '#8a8fa8'; ctx.fillRect(gx + 64, gy - 70, 178, 6); ctx.fillStyle = '#c6cbe0'; for (let i = 0; i < 8; i++) ctx.fillRect(gx + 70 + i * 22, gy - 72, 4, 4);
        // вывеска-герб
        ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(gx + 153, gy - 132, 16, 0, 7); ctx.fill(); ctx.fillStyle = '#2f8f66'; ctx.beginPath(); ctx.arc(gx + 153, gy - 132, 10, 0, 7); ctx.fill();
        // флаги на шестах
        for (const fx of [gx - 10, gx + 250]) { ctx.fillStyle = '#3a2412'; ctx.fillRect(fx, gy - 230, 4, 230); ctx.fillStyle = '#2c66c8'; ctx.beginPath(); ctx.moveTo(fx + 4, gy - 228); ctx.quadraticCurveTo(fx + 34 + Math.sin(t * 3) * 4, gy - 220, fx + 44, gy - 224); ctx.lineTo(fx + 44, gy - 198); ctx.quadraticCurveTo(fx + 24, gy - 202 + Math.sin(t * 3) * 3, fx + 4, gy - 196); ctx.closePath(); ctx.fill(); }
        ctx.restore();
        // ---------- ЗЕРКАЛО ----------
        const mx = 34 * T + 16, my = FLOOR_Y - 92;
        A.drawGlow(ctx, 'cyan', mx - 44, my - 30, 54, 0.25 + 0.1 * Math.sin(t * 2));
        ctx.drawImage(A.SPR.mirror, mx - 32, my);
      actor(ctx,G,'snow',52,16);
      for(const [x,y] of [[61,19],...this.runeCells]){
        const lit=G.flags.t3 || (G.train?.type==='runes' && G.world.tileAt(x,y)!=='S');
        if(G.world.tileAt(x,y)==='S')continue;
        A.drawGlow(ctx,lit?'green':'gold',x*T+16,y*T+16,39,.4);
        ctx.drawImage(A.SPR.rune[lit?1:0],x*T,y*T);
      }
    }
  });
  journey(14,'Эхо над крепостью','canyon',83,(b,{step,marks,ledges})=>{
    step(10,5,4);step(17,5,7);ledges([7,18,3],[24,16,4],[31,17,5],[52,17,4]);
    marks('c',26,69);marks('B',5,28,60,74);b.put(19,9,'f');b.put(63,19,'h');
  },{
    bossSpawn:{x:44*T,y:12*T},bossArena:{x1:29*T,x2:61*T,y1:8*T,y2:20*T},
    tick(G){if(!G.bossActive&&!G.flags.echoDead&&G.player.cx>30*T)G.runScript(S.L4_echo());},
    onBossDefeated(G){G.runScript(S.L4_echo_done());},doorOpen:G=>!!G.flags.echoDead,
    objective:G=>G.flags.echoDead?exit:G.bossActive?'Уклоняйтесь от лапы и бейте после удара':'Проверьте, отчего дрожат стены крепости'
  });
  journey(15,'Звёзды над утёсом','night',94,(b,{gap,step,marks,ledges})=>{
    gap(19,12);gap(55,15);step(34,6,4);step(42,5,7);step(48,5,4);
    ledges([14,17,4],[20,15,4],[26,16,4],[55,17,3],[60,15,4],[66,17,3]);
    marks('B',11,32,54,71,86);marks('c',16,53,73);marks('o',31,80);
  },{
    barks:[{x1:1500,x2:1850,who:'snow',text:'Здесь звёзды ближе всего. Сядешь рядом?'}],
    actions:[point(81,20,'Сесть рядом со Снежком',G=>G.runScript(S.L4_romance()),'romance',110)],
    doorOpen:G=>!!G.flags.romance,objective:G=>G.flags.romance?exit:'Найдите Снежка на дальнем краю утёса',
    drawExtra(c,G){actor(c,G,'snow',81,20);}
  });
  journey(16,'Ледяной спуск','crystal',116,(b,{gap,step,marks,ledges})=>{
    step(12,7,4);gap(23,20);gap(72,18);
    ledges([22,17,4],[28,14,4],[34,15,3,'H'],[39,18,4],[72,17,4,'H'],[79,14,4],[85,16,4]);
    for(const x of [49,66,96])b.col(x,0,19,'S');
    marks('c',21,46,70,93);marks('m',47,64,94);marks('B',10,45,69,100);marks('x',8,56,104);marks('o',60);
    b.put(31,12,'f');b.put(86,11,'f');b.put(61,19,'t');
  },{barks:[{x1:200,x2:520,who:'mother',text:'Лёд любит тишину. Ступай мягче.'}],doorOpen:G=>!G.world.countChar('S'),objective:G=>G.world.countChar('S')?'Пробейте завалы Вспышкой и спуститесь к залу':exit,
    hints:guide('Двойной прыжок и рывок помогут преодолеть провалы. Скрытые опоры видны со Зрением.')});

  journey(5,'Охота Мурки-Тени','night',150,(b,{gap,step,marks,ledges})=>{
    for(const x of [11,39,64,81])b.rect(x,17,6,3,'z');
    step(20,6,4);step(50,5,5);gap(28,10);gap(70,10);
    ledges([28,16,4],[34,18,3],[47,18,3],[56,16,5],[70,17,3],[76,16,4]);
    marks('c',18,43,67,95);marks('B',8,44,68,92,135);marks('m',65,98);
    for(const x of [17,46,61,88])b.put(x,18,'s');
    b.put(133,18,'E');b.put(145,19,' ');b.put(142,19,'D');
  },{
    hasStealth:true,outro:S.L5_outro,
      bossSpawn: { x: 114 * T, y: 20 * T }, bossArena: { x1: 97 * T, x2: 131 * T, y1: 8 * T, y2: 20 * T },
      doorOpen(G) { return !!G.flags.murkaDead; },
    tick(G){if(!G.flags.murkaDead&&!G.bossActive&&G.player.cx>99*T)G.runScript(S.L5_bossIntro());},
      onBossDefeated(G, boss) { if (boss.type === 'murka' && !G.flags.murkaDead) G.runScript(S.L5_bossAfter()); },
    objective:G=>G.flags.murkaDead?'Заберите изумруд и пройдите в ворота':G.bossActive?'Победите Мурку-Тень':'Пересеките овраг и выведите Мурку из укрытия'
  });
  journey(18,'Древний Корень','valley',109,(b,{gap,step,marks,ledges})=>{
    gap(18,14);gap(64,16);step(37,6,4);step(46,7,8);step(55,6,4);
    ledges([18,17,4],[25,15,4],[30,18,3],[64,17,3],[70,14,4],[76,17,4],[86,17,4]);
    marks('c',14,34,62,84);marks('B',12,33,59,89,101);marks('x',9,82);b.put(56,11,'f');b.put(75,11,'f');
  },{
    actions:[point(96,20,'Спросить Шаманку о дочери',G=>G.runScript(S.L6_intro(),()=>{G.flags.rootAdvice=true;}),'rootAdvice',112)],
    doorOpen:G=>!!G.flags.rootAdvice,objective:G=>G.flags.rootAdvice?exit:'Дойдите до Древнего Корня и поговорите с Шаманкой',
    drawExtra(c,G){actor(c,G,'shaman',96,20);}
  });
  journey(19,'Одна в Техно-Коте','tech',112,(b,{gap,step,marks,ledges})=>{
    gap(27,12);gap(73,16);step(44,5,4);step(51,6,7);
    ledges([27,17,4],[34,16,3],[60,16,4],[74,17,4],[80,14,3],[86,17,4]);
    for(const x of [20,68,96])b.col(x,0,19,'K');
    marks('c',16,41,71,93);marks('B',5,24,66,99);marks('m',18,65,94);marks('x',42,101);
    b.put(36,12,'f');b.put(84,11,'f');
  },{
    player:'daughter',intro:S.L7_intro,
    actions:[point(10,20,'Спросить Уголька о кодах',G=>G.runScript(S.L7_mentorStart(),()=>{G.flags.mentorMet=true;}),'mentorMet'),
      signal(103,20,'linkReady','Передать сигнал маме','Портал ответил!',true)],
    doorOpen:G=>G.flags.mentorMet&&G.flags.linkReady,
    objective:G=>!G.flags.mentorMet?'Подойдите к Угольку у первого шлюза':G.flags.linkReady?exit:'Взломайте шлюзы взглядом (L) и вызовите маму',
    drawExtra(c,G){actor(c,G,'ugol',10,20);}
  });

  // ============================================================
  // СЮЖЕТНЫЕ УРОВНИ-СЦЕНЫ: у каждого своя механика
  // ============================================================

  // --- 20. ПУСТОТА ДО МИРА (пролог: низкая гравитация, три искры) ---
  journey(20,'Пустота до мира','void',74,(b,{gap,skip,step,marks,ledges})=>{
    gap(12,10);gap(33,10);gap(55,9);
    ledges([13,17,3],[18,15,3],[34,17,3],[39,15,3],[56,17,3],[60,15,3]);
    marks('c',9,29,49);marks('B',2,24,44,67);
  },{
    gravity:0.42,
    actions:[
      point(7,20,'Коснуться искры Буси',G=>G.runScript(S.P0_busia()),'p0b',104),
      point(27,20,'Коснуться тёмной материи',G=>G.runScript(S.P0_lion()),'p0l',104),
      point(47,20,'Коснуться точки расширения',G=>G.runScript(S.P0_expand()),'p0e',104),
      point(66,20,'Создать три вселенные',G=>{
        if(!(G.flags.p0b&&G.flags.p0l&&G.flags.p0e))return G.whisper('Сначала коснитесь трёх искр');
        G.runScript(S.P0_create());
      },'p0done',118)
    ],
    doorOpen:G=>!!G.flags.p0done,
    objective(G){
      if(G.flags.p0done)return exit;
      const n=(G.flags.p0b?1:0)+(G.flags.p0l?1:0)+(G.flags.p0e?1:0);
      return n<3?'Коснитесь трёх искр мироздания: '+n+' / 3':'Создайте три вселенные у алтаря';
    },
    hints:guide('В пустоте прыжки легче: удерживайте прыжок, чтобы парить дольше.'),
    drawExtra(ctx,G){
      const t=G.time,A=BWC.Art,gy=20*T,f=G.flags;
      const orb=(tx,tone,on)=>{
        const ox=tx*T+16,oy=gy-46;
        if(on){
          A.drawGlow(ctx,tone,ox-64,oy-64,70,0.5+0.15*Math.sin(t*3+tx));
          ctx.save();ctx.strokeStyle='#ffffff';ctx.globalAlpha=0.55+0.25*Math.sin(t*4);ctx.lineWidth=2;
          ctx.beginPath();ctx.ellipse(ox,oy,28,9,Math.sin(t*1.3+tx)*0.7,0,7);ctx.stroke();ctx.restore();
          A.drawGlow(ctx,'white',ox-14,oy-14,16,0.9);
        }else A.drawGlow(ctx,tone,ox-18,oy-18,20,0.22+0.08*Math.sin(t*2+tx));
      };
      orb(7,'green',!f.p0b);orb(27,'red',!f.p0l);orb(47,'cyan',!f.p0e);
      // алтарь творения
      const ax=66*T+16;
      A.drawGlow(ctx,f.p0done?'green':'purple',ax-130,gy-150,140,0.32+0.1*Math.sin(t*2));
      ctx.save();
      ctx.strokeStyle=f.p0done?'#9dffd0':'#c9a8ff';ctx.lineWidth=3;ctx.globalAlpha=0.6+0.25*Math.sin(t*3);
      for(let i=0;i<3;i++)ctx.strokeRect(ax-52-i*10,gy-12-i*6,104+i*20,10+i*4);
      if(!f.p0done)for(let i=0;i<7;i++){const a=t*0.9+i*Math.PI*2/7;A.drawGlow(ctx,'green',ax+Math.cos(a)*46-8,gy-72+Math.sin(a)*16-8,10,0.55);}
      ctx.restore();
      // звёздная пыль
      for(let i=0;i<18;i++){const sx=(i*263+t*20*(i%2?1:-1))%(74*T);A.drawGlow(ctx,i%3?'purple':'cyan',sx,gy-40-((i*97)%300)+Math.sin(t*1.4+i)*8,6,0.3+0.2*Math.sin(t*2+i));}
    }
  });

  // --- 23. ОБВАЛ (погоня: стена тьмы наступает справа налево... наоборот) ---
  journey(23,'Обвал','crystal',118,(b,{gap,step,marks,ledges})=>{
    gap(22,6);gap(48,8);gap(74,7);gap(96,8);
    step(14,4,2);step(38,5,3);step(62,4,2);step(88,5,3);
    ledges([48,18,3],[53,17,3],[74,18,3],[79,17,3],[96,18,3],[101,17,3]);
    marks('c',10,36,60,86,110);marks('m',30,70,92);marks('B',5,28,56,82,108,115);
  },{
    intro:S.obval_intro,outro:S.obval_outro,
    actions:[point(109,20,'Вырваться из зала',G=>{
      if(G.flags.obvalDone)return;
      G.flags.obvalDone=true;BWC.Audio.setIntensity(0);G.flashScreen('#ffffff',0.35);G.shake(10);G.updateObjective();
    },'obvalDone',104)],
    doorOpen:G=>!!G.flags.obvalDone,
    onLoad(G){this.chase={active:false,x:-9999,t:0,cool:0,sT:0};},
    tick(G,dt){
      const p=G.player,f=G.flags,ch=this.chase;
      if(f.obvalDone||!p.alive){if(ch)ch.active=false;return;}
      if(G.scriptBusy())return;
      if(!ch.active&&p.cx>8*T){ch.active=true;ch.x=Math.max(-60,p.cx-580);ch.t=0;ch.cool=0;ch.sT=0;G.whisper('Зал рушится — беги!');BWC.Audio.setIntensity(2);G.shake(10);}
      if(!ch.active)return;
      ch.t+=dt;
      const sp=112+Math.min(46,ch.t*2.4);
      if(ch.cool>0)ch.cool-=dt;else ch.x+=sp*dt;
      const dist=p.cx-(ch.x+26);
      if(dist<260){ch.sT-=dt;if(ch.sT<=0){ch.sT=0.22;G.shake(4*(1-dist/260));}}
      if(dist<0&&ch.cool<=0){
        if(p.hurt(1,ch.x-30)){ch.cool=1.0;G.shake(9);BWC.FX.burst(p.cx-20,p.cy,'purple',16,220,{r:9});}
        else ch.cool=0.25;
      }
    },
    objective(G){
      if(G.flags.obvalDone)return exit;
      return this.chase&&this.chase.active?'Бегите вправо! Стена тьмы не должна настигнуть':'Выйдите к порталу на другом конце зала';
    },
    hints:guide('Бегите вправо без остановки: рывок (K) помогает оторваться от тьмы.'),
    drawExtra(ctx,G){
      const ch=this.chase;if(!ch||!ch.active||G.flags.obvalDone)return;
      const W=G.world,t=G.time,x=ch.x,H=W.ph,A=BWC.Art;
      const edge=y=>x+18+Math.sin(y*0.045+t*6)*10+Math.sin(y*0.11-t*4.4)*6;
      ctx.save();
      const g=ctx.createLinearGradient(x-300,0,x+24,0);
      g.addColorStop(0,'rgba(10,3,26,0)');g.addColorStop(0.55,'rgba(16,5,38,0.78)');g.addColorStop(1,'rgba(44,10,84,0.97)');
      ctx.fillStyle=g;ctx.fillRect(x-300,0,324,H);
      ctx.fillStyle='#0b0418';ctx.beginPath();ctx.moveTo(x+24,0);
      for(let y=0;y<=H;y+=22)ctx.lineTo(edge(y),y);
      ctx.lineTo(x-50,H);ctx.lineTo(x-50,0);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(190,110,255,'+(0.55+0.3*Math.sin(t*9)).toFixed(3)+')';ctx.lineWidth=4;ctx.beginPath();let first=true;
      for(let y=0;y<=H;y+=22){const px=edge(y);if(first){ctx.moveTo(px,y);first=false;}else ctx.lineTo(px,y);}
      ctx.stroke();
      for(let i=0;i<16;i++){const yy=(i*61+t*70)%H;A.drawGlow(ctx,'magenta',x+6+Math.sin(i*2.3+t*3)*14-12,yy-12,14,0.5);}
      for(let i=0;i<10;i++){const yy=(i*97+t*40)%H;ctx.fillStyle='rgba(255,120,220,'+(0.35+0.25*Math.sin(t*7+i)).toFixed(3)+')';ctx.beginPath();ctx.arc(edge(yy)-6,yy,3+(i%3),0,7);ctx.fill();}
      ctx.restore();
    }
  });

  // --- 21. КОЛЫБЕЛЬ (тихий обход: зажечь четыре фонаря и подойти к колыбели) ---
  journey(21,'Колыбель','night',64,(b,{step,marks})=>{
    step(22,4,2);step(42,4,3);
    marks('c',12,34,52);marks('B',6,30,48);
  },{
    intro:S.birth_intro,
    actions:[
      point(10,20,'Зажечь фонарь',G=>G.runScript(S.birth_lantern(0)),'lant1',96),
      point(24,18,'Зажечь фонарь',G=>G.runScript(S.birth_lantern(1)),'lant2',96),
      point(38,20,'Зажечь фонарь',G=>G.runScript(S.birth_lantern(2)),'lant3',96),
      point(44,17,'Зажечь фонарь',G=>G.runScript(S.birth_lantern(3)),'lant4',96),
      point(56,20,'Подойти к колыбели',G=>{
        if(!(G.flags.lant1&&G.flags.lant2&&G.flags.lant3&&G.flags.lant4))return G.whisper('Сначала зажгите все четыре фонаря');
        G.runScript(S.L5_intro());
      },'born',120)
    ],
    doorOpen:G=>!!G.flags.born,
    objective(G){
      if(G.flags.born)return exit;
      const n=(G.flags.lant1?1:0)+(G.flags.lant2?1:0)+(G.flags.lant3?1:0)+(G.flags.lant4?1:0);
      return n<4?'Зажгите фонари у домов: '+n+' / 4':'Подойдите к колыбели у дома Шаманки';
    },
    hints:guide('Фонари зажигаются клавишей E. Когда вспыхнут все четыре — подойдите к колыбели.'),
    drawExtra(ctx,G){
      const t=G.time,A=BWC.Art,gy=20*T,f=G.flags;
      const house=(x,w,h,roof,lit,seed)=>{
        ctx.save();
        ctx.fillStyle='#1b2450';ctx.fillRect(x,gy-h,w,h);
        ctx.fillStyle='#232e63';for(let i=0;i<4;i++)ctx.fillRect(x+6,gy-h+12+i*24,w-12,2);
        ctx.fillStyle=roof;ctx.beginPath();ctx.moveTo(x-14,gy-h);ctx.lineTo(x+w/2,gy-h-h*0.42);ctx.lineTo(x+w+14,gy-h);ctx.closePath();ctx.fill();
        ctx.fillStyle='#0e1538';ctx.beginPath();ctx.moveTo(x+w/2,gy-h-h*0.42);ctx.lineTo(x+w+14,gy-h);ctx.lineTo(x+w*0.62,gy-h);ctx.closePath();ctx.fill();
        for(let i=0;i<2;i++){const wx=x+16+i*(w-52),wy=gy-h+30;ctx.fillStyle=lit?'#ffc857':'#28325e';ctx.fillRect(wx,wy,20,24);if(lit)A.drawGlow(ctx,'gold',wx-12,wy-10,40,0.24+0.06*Math.sin(t*3+i+seed));}
        ctx.restore();
      };
      house(40,140,112,'#7a2a3a',f.lant1,1);house(430,150,126,'#5a2a6a',f.lant2,2);
      house(900,150,120,'#3a2a7a',f.lant3,3);house(1520,150,124,'#6a2a4a',f.lant4,4);
      // дом Шаманки и колыбель
      const hx=57*T+16;
      A.drawGlow(ctx,'purple',hx-110,gy-140,100,0.26+0.08*Math.sin(t*2));
      ctx.save();ctx.fillStyle='#2c2650';ctx.fillRect(hx-90,gy-134,180,134);ctx.fillStyle='#3a326a';for(let i=0;i<6;i++)ctx.fillRect(hx-84,gy-124+i*20,168,2);
      ctx.fillStyle='#4a3a7a';ctx.beginPath();ctx.moveTo(hx-112,gy-134);ctx.lineTo(hx,gy-200);ctx.lineTo(hx+112,gy-134);ctx.closePath();ctx.fill();
      ctx.fillStyle='#2e2456';ctx.beginPath();ctx.moveTo(hx,gy-200);ctx.lineTo(hx+112,gy-134);ctx.lineTo(hx+42,gy-134);ctx.closePath();ctx.fill();
      ctx.fillStyle='#161032';ctx.fillRect(hx-20,gy-64,40,64);ctx.fillStyle='#ffc857';ctx.fillRect(hx-14,gy-58,28,5);
      ctx.restore();
      const cx=56*T+16,lx=(f.lant1?1:0)+(f.lant2?1:0)+(f.lant3?1:0)+(f.lant4?1:0);
      A.drawGlow(ctx,lx>=4?'gold':'purple',cx-40,gy-56,44,0.3+0.12*Math.sin(t*3)+(lx>=4?0.25:0));
      ctx.save();ctx.fillStyle='#3a2a66';ctx.fillRect(cx-24,gy-20,48,20);ctx.fillStyle='#5a4690';ctx.fillRect(cx-26,gy-24,52,6);
      ctx.fillStyle='#ffd76a';ctx.beginPath();ctx.arc(cx,gy-30,8,0,7);ctx.fill();ctx.restore();
      // фонари на столбах
      const lamps=[[10,20,f.lant1],[24,18,f.lant2],[38,20,f.lant3],[44,17,f.lant4]];
      for(const [tx,surf,on] of lamps){
        const px=tx*T+16,base=surf*T,top=base-42;
        ctx.save();ctx.fillStyle='#2a2350';ctx.fillRect(px-3,top,6,42);ctx.fillRect(px-9,top-4,18,5);
        ctx.fillStyle=on?'#ffd76a':'#444a72';ctx.beginPath();ctx.arc(px,top+6,7,0,7);ctx.fill();
        ctx.restore();
        if(on){A.drawGlow(ctx,'gold',px-40,top-32,44,0.5+0.15*Math.sin(t*5+tx));for(let i=0;i<5;i++){const a=t*1.6+i*1.257;A.drawGlow(ctx,'gold',px+Math.cos(a)*20-4,top+6+Math.sin(a)*14-4,6,0.4);}}
      }
      // светлячки
      for(let i=0;i<12;i++){const fx=(i*173+t*14*(i%2?1:-1)+64*T)%(64*T);A.drawGlow(ctx,'gold',fx,gy-70-((i*61)%180)+Math.sin(t*1.6+i)*10,5,0.32+0.22*Math.sin(t*2+i));}
    }
  });

  // --- 22. ОСАДА НОЧНОЙ ДЕРЕВНИ (волны теней: удержать площадь) ---
  journey(22,'Осада Ночной Деревни','night',90,(b,{step,marks})=>{
    marks('c',12,28,82);marks('h',40,58);marks('m',34,64);marks('B',6,20,44,56,76,86);
  },{
    intro:S.defend_intro,
    onLoad(G){this.def={wave:0,ids:[],left:0,active:false};},
    startWave(G,n){
      const d=this.def;d.wave=n;G.flags.defendWave=n;d.ids=[];
      const ns=n===1?3:n===2?4:5,nf=n===1?0:n===2?1:2;
      for(let i=0;i<ns;i++){const left=i%2===0;const x=(left?32+i*2:78-i*2)*T;const s=new BWC.Ent.Shadow(x,17*T+(i%3)*26);G.ents.push(s);d.ids.push(s.id);}
      for(let i=0;i<nf;i++){const fl=new BWC.Ent.Flyer((i%2?36:74)*T,(13+i)*T);G.ents.push(fl);d.ids.push(fl.id);}
      d.left=d.ids.length;
      G.whisper('Волна '+n+' / 3!');BWC.Audio.sfx('roar');BWC.FX.ring(G.player.cx,360,'#b25cff',20,300,0.6,8);G.shake(8);
    },
    tick(G,dt){
      const p=G.player,f=G.flags,d=this.def;
      if(f.defendDone||!p.alive)return;
      if(G.scriptBusy())return;
      if(!d.active){
        if(p.cx>30*T){
          d.active=true;G.arenaLock={x1:30*T,x2:80*T};BWC.Audio.setIntensity(2);
          G.flashScreen('#b25cff',0.25);G.shake(10);
          this.startWave(G,Math.max(1,f.defendWave||1));
        }
        return;
      }
      d.left=G.ents.filter(e=>!e.dead&&d.ids.includes(e.id)).length;
      if(d.left===0){
        if(d.wave>=3){d.active=false;G.arenaLock=null;BWC.Audio.setIntensity(0);G.runScript(S.defend_outro());}
        else this.startWave(G,d.wave+1);
      }
    },
    doorOpen:G=>!!G.flags.defendDone,
    objective(G){
      const d=this.def,f=G.flags;
      if(f.defendDone)return exit;
      if(d&&d.active)return 'Волна '+d.wave+' / 3 — теней осталось: '+d.left;
      return 'Выйдите на площадь деревни и отразите тени';
    },
    hints:guide('Тени лезут с двух сторон. Бейте когтями (J), помогают рывок (K) и Вспышка (L).'),
    drawExtra(ctx,G){
      const t=G.time,A=BWC.Art,gy=20*T,d=this.def;
      const house=(x,w,h,roof,lit,seed)=>{
        ctx.save();
        ctx.fillStyle='#1b2450';ctx.fillRect(x,gy-h,w,h);
        ctx.fillStyle='#232e63';for(let i=0;i<4;i++)ctx.fillRect(x+6,gy-h+12+i*24,w-12,2);
        ctx.fillStyle=roof;ctx.beginPath();ctx.moveTo(x-14,gy-h);ctx.lineTo(x+w/2,gy-h-h*0.42);ctx.lineTo(x+w+14,gy-h);ctx.closePath();ctx.fill();
        ctx.fillStyle='#0e1538';ctx.beginPath();ctx.moveTo(x+w/2,gy-h-h*0.42);ctx.lineTo(x+w+14,gy-h);ctx.lineTo(x+w*0.62,gy-h);ctx.closePath();ctx.fill();
        for(let i=0;i<2;i++){const wx=x+16+i*(w-50),wy=gy-h+30;ctx.fillStyle=lit?'#ffc857':'#28325e';ctx.fillRect(wx,wy,20,24);if(lit)A.drawGlow(ctx,'gold',wx-12,wy-10,38,0.22+0.06*Math.sin(t*3+i+seed));}
        ctx.restore();
      };
      // дома за площадью (не перекрывают землю)
      const lit=!G.bossActive;
      house(40,150,118,'#7a2a3a',true,1);house(360,160,130,'#5a2a6a',true,2);
      house(1120,170,136,'#3a2a7a',true,3);house(1460,160,124,'#6a2a4a',true,4);
      house(1900,170,130,'#7a3a2a',true,5);house(2300,160,120,'#2a3a7a',true,6);house(2600,150,112,'#6a2a4a',true,7);
      // границы площади, пока идёт осада
      if(d&&d.active){
        for(const bx of [30*T,80*T]){
          ctx.save();ctx.globalAlpha=0.35+0.2*Math.sin(t*6);const g=ctx.createLinearGradient(bx-30,0,bx+30,0);
          g.addColorStop(0,'rgba(178,92,255,0)');g.addColorStop(0.5,'rgba(178,92,255,0.55)');g.addColorStop(1,'rgba(178,92,255,0)');
          ctx.fillStyle=g;ctx.fillRect(bx-30,gy-360,60,360);ctx.restore();
        }
      }
      for(let i=0;i<10;i++){const fx=(i*199+t*12*(i%2?1:-1)+90*T)%(90*T);A.drawGlow(ctx,'gold',fx,gy-80-((i*67)%150)+Math.sin(t*1.5+i)*8,5,0.25+0.15*Math.sin(t*2+i));}
    }
  });

  const byId = new Map(LEVELS.map(level=>[level.id,level]));
  LEVELS.splice(0,LEVELS.length,...route.map(id=>byId.get(id)));
  LEVELS.byId = id=>byId.get(id);
  LEVELS.forEach((def,i)=>{
    def.number=i+1;
    def.chapter='Акт '+(i<8?'I':i<14?'II':i<20?'III':'IV')+' · '+def.number+'/'+LEVELS.length;
    def.next=LEVELS[i+1]?.id;
  });
})();
