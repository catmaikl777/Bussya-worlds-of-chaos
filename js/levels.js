(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const T = 32, S = BWC.Story, H = S.h, U = BWC.U;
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
  // Значки-символы для рун и созвездий: изумруд (ромб), владения Льва (корона), Техно-Кот (молния).
  function drawGlyph(ctx, kind, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
    if (kind === 'emerald') { ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.75, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.75, 0); ctx.closePath(); ctx.fill(); }
    else if (kind === 'lion') { ctx.beginPath(); ctx.moveTo(-s, s * 0.55); ctx.lineTo(-s, -s * 0.25); ctx.lineTo(-s * 0.5, s * 0.05); ctx.lineTo(0, -s * 0.7); ctx.lineTo(s * 0.5, s * 0.05); ctx.lineTo(s, -s * 0.25); ctx.lineTo(s, s * 0.55); ctx.closePath(); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(s * 0.25, -s); ctx.lineTo(-s * 0.55, s * 0.12); ctx.lineTo(-s * 0.05, s * 0.12); ctx.lineTo(-s * 0.3, s); ctx.lineTo(s * 0.6, -s * 0.18); ctx.lineTo(s * 0.08, -s * 0.18); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // Капля росы / падающая звезда — общий рисунок для «находок».
  function drawDrop(ctx, x, y, alpha, tone) {
    const A = BWC.Art; ctx.save(); ctx.globalAlpha = alpha;
    A.drawGlow(ctx, tone || 'cyan', x - 28, y - 30, 24, 0.5);
    ctx.fillStyle = '#dff7ff'; ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.quadraticCurveTo(x + 10, y + 2, x, y + 9); ctx.quadraticCurveTo(x - 10, y + 2, x, y - 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - 2, y + 1, 2.2, 0, 7); ctx.fill(); ctx.restore();
  }
  function drawStar(ctx, x, y, s, alpha, color) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.fillStyle = color || '#ffe9b0';
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.34 : s; const a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.restore();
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
        { x1: 0, x2: 99999, text: 'На вершине ждёт сфера выбора: сила или зрение? Яркая манит, скромная светится в тени у стены.', yMax: 26 * T }
      ],
      doorOpen(G) { return !!G.flags.l2Sphere; },
      objective(G) { const f = G.flags, t = f.taken || []; if (!f.l2Sphere) return 'Поднимитесь на вершину ущелья к сфере выбора'; if (!t.includes('E:14,16')) return 'Возьмите Изумруд на вершине'; return 'Войдите в дверь (E)'; },
      onLoad(G) { this._em = false; if(G.flags.l2Sphere)G.flags.forceTried=true; },
      actionAt(G, p) {
        const f = G.flags; if (f.l2Sphere) return null;
        const d = Math.hypot(p.cx - (6 * T + 16), p.cy - (15 * T + 16));
        if (d < 93) {
          if (!f.forceTried) return { label: 'Коснуться сферы силы', run: g => g.runScript(S.L2_force(), () => { g.flags.forceTried = true; g.updateObjective(); }) };
          return { label: 'Осмотреть погасшую сферу', run: g => { g.whisper('Золотая сфера погасла. Скромная зелёная всё ещё ждёт её лапы…'); BWC.Audio.sfx('whisper'); } };
        }
        return null;
      },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (!f.l2Sphere && p.alive && !G.scriptBusy() && !G.bossActive && Math.hypot(p.cx - 4.35 * T, p.cy - (18 * T - 10)) < 40) {
          BWC.Audio.sfx('flash'); BWC.FX.burst(4.35 * T, 18 * T - 14, 'green', 20, 190, { r: 8 }); BWC.FX.ring(4.35 * T, 18 * T - 14, '#7df0b0', 8, 96, .5, 5); G.shake(5);
          G.runScript(S.L2_vision(), () => { G.flags.forceTried = true; G.updateObjective(); });
          return;
        }
        if (f.l2Sphere && !this._em && !(f.taken || []).includes('E:14,16')) {
          if (!G.ents.some(e => e.kind === 'pickup' && e.type === 'emerald' && !e.dead)) { this._em = true; const gem = new BWC.Ent.Pickup('emerald', 14 * T + 3, 16 * T + 3); gem.key = 'E:14,16'; G.ents.push(gem); }
        }
      },
      drawExtra(ctx, G) {
        const t = G.time, f = G.flags;
        if (f.l2Sphere || G.player.y > 20 * T) return;
        const sy = Math.sin(t * 2) * 5;
        // золотая — сила (обманка: яркая и подписанная)
        ctx.save(); if (f.forceTried) ctx.globalAlpha = 0.18;
        BWC.Art.drawGlow(ctx, 'gold', 6 * T - 16, 14 * T - 12 + sy, 56, 0.6 + 0.15 * Math.sin(t * 3));
        ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(6 * T + 16, 15 * T + 16 + sy, 17, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.arc(6 * T + 11, 15 * T + 10 + sy, 6, 0, 7); ctx.fill();
        ctx.restore();
        if (!f.forceTried) {
          ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)';
          ctx.fillStyle = '#ffe6a8'; ctx.strokeText('СИЛА', 6 * T + 16, 15 * T - 8 + sy); ctx.fillText('СИЛА', 6 * T + 16, 15 * T - 8 + sy); ctx.restore();
        }
        // скромная зелёная сфера — зрение: без подписи, в тени у левой стены, прикрыта лозой
        const gx = 4.35 * T, gy = 18 * T - 10 + Math.sin(t * 2.4 + 1) * 2;
        BWC.Art.drawGlow(ctx, 'green', gx - 26, gy - 26, 24, 0.3 + 0.14 * Math.sin(t * 2.2));
        ctx.save(); ctx.fillStyle = '#2fa877'; ctx.beginPath(); ctx.arc(gx, gy, 10, 0, 7); ctx.fill(); ctx.fillStyle = '#7df0b0'; ctx.beginPath(); ctx.arc(gx, gy, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#d9ffe9'; ctx.beginPath(); ctx.arc(gx - 2, gy - 3, 2, 0, 7); ctx.fill(); ctx.restore();
        ctx.save(); ctx.strokeStyle = '#20502f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(4.1 * T, 16.2 * T); ctx.quadraticCurveTo(4.7 * T, 17.2 * T, 4.2 * T, 18 * T); ctx.stroke(); ctx.beginPath(); ctx.moveTo(5.05 * T, 16.4 * T); ctx.quadraticCurveTo(4.7 * T, 17.4 * T, 5.1 * T, 18 * T); ctx.stroke(); ctx.restore();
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
        { x1: 49 * T, x2: 80 * T, text: 'Когда все три плиты нажаты — ворота откроются. Войдите в круг у алтаря' },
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
        // Алтарь пробуждается сам, когда в круг входит Буся (и плиты уже нажаты) — без E.
        if (!f.l3Altar && f.platesDone && !G.scriptBusy() && !G.bossActive && p.alive && p.onGround && Math.abs(p.cx - (68 * T + 16)) < 72) {
          BWC.Audio.sfx('flash'); G.shake(6); G.flashScreen('#ffd76a', 0.2);
          BWC.FX.ring(68 * T + 16, 19 * T, '#ffd76a', 12, 160, .5, 6); BWC.FX.burst(68 * T + 16, 19 * T - 8, 'gold', 26, 220, { r: 9 });
          G.runScript(S.L3_altar());
        }
      },
      objective(G) {
        const f = G.flags, W = G.world; if (!f.platesDone) return 'Активируйте три плиты-переключателя (' + W.platesPressed + ' / ' + W.platesTotal + ')';
        if (!f.l3Altar) return 'Войдите в круг у алтаря в глубине храма';
        if (W.countChar('S') > 0) return 'Снимите печати Изумрудной Вспышкой (L) и войдите в дверь';
        return 'Войдите в дверь храма (E)';
      },
      onPlatePressed(pl, G) { BWC.Audio.sfx('checkpoint'); BWC.FX.ring(pl.x + 16, pl.y + 20, '#5ff2b4', 8, 50, 0.35, 4); },
      actions: [],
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
      hints:[{x1:0,x2:96*T,text:'Зрение (V) показывает скрытые мосты. Вспышка (L) разрушает печати и будит спящие кристаллы.'}],
      actions:[],
      doorOpen:G=>!!G.flags.crystalDone,
      objective:G=>G.train?'Победите теней у портала':G.flags.crystalDone?'Идите к выходу из зала':G.flags.crystalAwake?'Откройте книгу у кристалла':'Найдите сиреневый кристалл и разбудите его Вспышкой (L)',
      actionAt(G,p){
        const f=G.flags; if(f.crystalDone)return null;
        if(Math.hypot(p.cx-CRYSTAL_X,p.cy-(46*T-40))<140){
          if(!f.crystalAwake) return {label:'Потрогать книгу',run:g=>{ g.whisper('Книга в металлическом переплёте заперта. Кристалл рядом словно спит — разбуди его Изумрудной Вспышкой (L).'); BWC.Audio.sfx('whisper'); }};
          return {label:'Открыть книгу у кристалла',run:g=>g.runScript(S.L4_crystal(),()=>g.runScript(S.L4_crystal_fight()))};
        }
        return null;
      },
      tick(G,dt){
        const p=G.player,f=G.flags; if(f.crystalAwake||f.crystalDone||!p.alive)return;
        if(p.state==='cast'&&p.castKind==='flash'&&Math.hypot(p.cx-CRYSTAL_X,p.cy-(46*T-40))<230){
          f.crystalAwake=true; BWC.Audio.sfx('flash'); G.shake(6); G.flashScreen('#c9a8ff',0.25);
          BWC.FX.ring(CRYSTAL_X,46*T-96,'#c9a8ff',14,170,.6,6); BWC.FX.burst(CRYSTAL_X,46*T-96,'purple',28,230,{r:9});
          G.whisper('Кристалл вспыхнул! Книга на подставке приоткрылась.'); G.updateObjective();
        }
      },drawExtra(ctx,G){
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
      actions:[],
      doorOpen:G=>!!G.flags.shamanMet,
      onLoad(G) { this._gateOpen = !!G.flags.shamanMet; if (this._gateOpen) for (const c of GATE) G.world.setTile(c[0], c[1], ' '); },
      actionAt(G,p){
        if(G.flags.shamanMet)return null;
        const gy=20*T;
        if(Math.abs(p.cx-HOUSE_X)<96&&p.onGround&&p.y+p.h>gy-10) return {label:'Осмотреть дверь хижины',run:g=>{ g.whisper('Дверь заперта. В окнах горит свет, но никто не выходит. Может, постучать когтями (J)?'); BWC.Audio.sfx('whisper'); }};
        return null;
      },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (f.shamanMet && !this._gateOpen) { this._gateOpen = true; for (const c of GATE) G.world.setTile(c[0], c[1], ' '); BWC.Audio.sfx('seal'); BWC.FX.ring(94 * T + 16, 14 * T, '#8fa8ff', 20, 150, 0.5, 6); G.shake(8); }
        if (G.scriptBusy() || G.bossActive) return;
        if (!f.murkaWhisper && p.cx > 65 * T && p.cx < 70 * T) { G.runScript(S.L5_murka()); return; }
        // Стук в дверь хижины Шаманки (J у двери) — она открывает только тем, кто стучит.
        if (!f.shamanMet && attackHits(p,{x:HOUSE_X-24,y:20*T-68,w:48,h:68})){
          BWC.Audio.sfx('seal'); G.shake(5); BWC.FX.ring(HOUSE_X,20*T-40,'#ffc857',8,70,.4,4);
          G.runScript(S.L5_shaman());
        }
      },
      objective:G=>G.flags.shamanMet?'Тени уже у площади — спешите к воротам':G.flags.murkaWhisper?'Найдите дом Шаманки и постучите в дверь':'Пройдите деревню, прячась в тенях',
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
        { x1: 0, x2: 99999, text: 'Ищите поляну Лунных Трав. Настоящая трава — серебристая, а не синяя, как грибы' }
      ],
      altarEmerald: { x: 122 * T, y: 23 * T - 22 },
      doorOpen(G) { return !!G.flags.farewell; },
      onLoad(G) { this._ambush = !!G.flags.ambushDone; },
      tick(G, dt) {
        const p = G.player, f = G.flags;

        if (G.scriptBusy()) return;
        if (!this._ambush && p.cx > 76 * T && p.cx < 84 * T) { this._ambush = true; G.flags.ambushDone = true; G.runScript(S.L6_ambush()); return; }
        if (!f.farewell) G.objective = 'Найдите Лунную Траву на поляне среди синих грибов — настоящая трава серебристая';
        else G.objective = 'Идите к выходу из долины';
      },
      actionAt(G, p) {
        const f = G.flags; if (f.farewell) return null;
        if (Math.hypot(p.cx - HERB.x, p.cy - (HERB.y - 30)) < 78) return { label: 'Сорвать серебристую траву', run: g => g.runScript([...S.L6_echo(), ...S.L6_farewell(), H.act(g2 => g2.giveEmeraldAtAltar())]) };
        for (let i = 0; i < 11; i++) {
          const fx = 114 * T + i * 34 + (i % 3) * 8, fy = 24 * T - 16 - (i % 2) * 10;
          if (Math.hypot(p.cx - (fx + 16), p.cy - (fy - 4)) < 46) return { label: 'Сорвать гриб', run: g => { BWC.Audio.sfx('fail'); BWC.FX.burst(fx + 16, fy - 6, 'blue', 10, 100, { r: 6 }); g.whisper('Это просто синий гриб. Не всякое свечение — Лунная Трава. Ищи серебряный свет.'); } };
        }
        return null;
      },
      actions:[],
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
        // поляна Лунных Трав: синие грибы-обманки и одна серебристая трава
        if (!f.farewell) {
          for (let i = 0; i < 11; i++) {
            const fx = 114 * T + i * 34 + (i % 3) * 8, fy = 24 * T - 16 - (i % 2) * 10;
            A.drawGlow(ctx, 'blue', fx - 12, fy - 14, 22, 0.4 + 0.18 * Math.sin(t * 2.4 + i));
            const spr = A.SPR.herb; ctx.drawImage(spr, fx, fy - 20, 32, 32);
            // светящаяся шляпка гриба
            ctx.save(); ctx.fillStyle = '#4fa8ff'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(fx + 16, fy - 4, 10, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.ellipse(fx + 13, fy - 6, 4, 2, 0, 0, 7); ctx.fill(); ctx.restore();
          }
          const sway = Math.sin(t * 1.6) * 0.08;
          A.drawGlow(ctx, 'white', HERB.x - 34, HERB.y - 56, 30, 0.35 + 0.14 * Math.sin(t * 3));
          ctx.save(); ctx.translate(HERB.x, HERB.y - 4); ctx.rotate(sway); ctx.drawImage(A.SPR.herb, -17, -36, 34, 34);
          ctx.fillStyle = '#f4fffd'; ctx.beginPath(); ctx.arc(0, -30, 3.2, 0, 7); ctx.fill(); ctx.restore();
          for (let i = 0; i < 4; i++) { const a = t * 1.9 + i * 1.57; A.drawGlow(ctx, 'white', HERB.x + Math.cos(a) * 22 - 4, HERB.y - 44 + Math.sin(a * 1.3) * 12 - 4, 4, 0.5 + 0.3 * Math.sin(t * 4 + i)); }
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
        { x1: 110 * T, x2: 99999, text: 'Святилище Лунных Котов — за последними башнями. Алтарь слышит только двоих: коснись его одной Бусью, затем переключись (Tab) и коснись другой' }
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
        else if (!f.awakened) G.objective = 'Доберитесь до Святилища: обе Буси должны коснуться алтаря по очереди (Tab)';
        else G.objective = 'Войдите в дверь Святилища';
      },
      actionAt(G,p){
        const f=G.flags; if(f.awakened)return null;
        if(Math.abs(p.cx-ALTAR_X)<110&&p.onGround&&p.y+p.h>FLOOR_Y-12) return {label:'Коснуться алтаря',run:g=>{
          if(!f.l7Altar1){
            f.l7Altar1=p.char; BWC.Audio.sfx('checkpoint'); g.shake(4); BWC.FX.ring(ALTAR_X,FLOOR_Y-40,'#5ff2ff',10,110,.5,5); BWC.FX.burst(ALTAR_X,FLOOR_Y-40,'cyan',16,170,{r:8});
            g.whisper('Алтарь отозвался. Но он ждёт вторую половину — переключись (Tab) и коснись снова.');
          }else if(f.l7Altar1!==p.char){
            BWC.Audio.sfx('flash'); g.flashScreen('#5ff2ff',0.3); BWC.FX.ring(ALTAR_X,FLOOR_Y-40,'#ffffff',12,160,.6,6);
            g.runScript([...S.L7_awake(),...S.L7_fusion()]);
          }else{
            BWC.Audio.sfx('whisper'); g.whisper('Алтарь уже знает эту половину. Нужна вторая Буся — нажми Tab и коснись алтаря другой.');
          }
        }};
        return null;
      },
      actions:[],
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
        if (!f.awakened && f.l7Altar1) {
          const dc = f.l7Altar1 === 'daughter';
          A.drawGlow(ctx, dc ? 'cyan' : 'green', ALTAR_X - 24, FLOOR_Y - 70, 18, 0.5 + 0.2 * Math.sin(t * 4));
          ctx.save(); ctx.fillStyle = dc ? '#5ff2ff' : '#5ff2b4'; ctx.beginPath(); ctx.arc(ALTAR_X - 18, FLOOR_Y - 60, 6, 0, 7); ctx.fill();
          ctx.fillStyle = '#2a3048'; ctx.beginPath(); ctx.arc(ALTAR_X + 18, FLOOR_Y - 60, 6, 0, 7); ctx.fill(); ctx.restore();
        }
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
  // Боевой хитбокс удара (как в player.js) — для «хитрых» взаимодействий: постучать/разбить/сбить.
  function attackBoxOf(p){const c=p.cfg,bw=c.atkBox[0],bh=c.atkBox[1];return {x:p.facing>0?p.x+p.w-6:p.x-bw+6,y:p.cy-bh/2+(p.attackIndex===2?2:0),w:bw,h:bh};}
  function attackHits(p,rect){if(p.state!=='attack')return false;const c=p.cfg;if(p.attackT<c.atkActive[0]||p.attackT>c.atkActive[1])return false;return U.aabb(attackBoxOf(p),rect);}

  journey(9,'Лес Луттианы','forest',85,(b,{gap,step,marks,ledges})=>{
    step(12,4,2);gap(22,3);step(31,5,2);step(36,5,4);gap(44,7);
    ledges([19,17,3],[26,16,4],[44,18,3],[49,18,4],[57,17,5],[63,15,3]);
    marks('c',18,42,55);marks('B',6,28,54,69,75);marks('x',27,60);b.put(38,15,'h');marks('o',19,43,66);
  },{
    intro:S.L1_intro,
    barks:[{x1:480,x2:760,who:'ugol',text:'Не бойся травы под лапами, Буся. Она помнит тебя.'},{x1:1900,x2:2080,who:'mother',text:'Странное место… но здесь пахнет домом.'},{x1:2180,x2:2340,who:'mother',text:'Кто-то тихо сопит в кроне старого дуба…'}],
    onLoad(G){ this.oak={decoy:[{x:62*T+16,on:true},{x:77*T+16,on:true}]}; },
    actionAt(G,p){
      const f=G.flags,o=this.oak; if(!o||f.ugolMet)return null;
      for(const d of o.decoy) if(d.on&&Math.hypot(p.cx-d.x,p.cy-(20*T-22))<96) return {label:'Коснуться силуэта',run:g=>{ d.on=false; BWC.Audio.sfx('whisper'); BWC.FX.burst(d.x,20*T-22,'purple',12,120,{r:7}); g.whisper('Холодный туман… Это не кот, а тень.'); }};
      if(Math.abs(p.cx-(72*T+16))<120&&p.onGround&&p.y+p.h>19*T) return {label:'Осмотреть старый дуб',run:g=>{ g.whisper('Из дупла доносится сонное сопение. Может, постучать когтями (J)?'); BWC.Audio.sfx('whisper'); }};
      return null;
    },
    tick(G,dt){
      const p=G.player,f=G.flags,o=this.oak; if(!o||f.ugolMet)return;
      for(const d of o.decoy) if(d.on&&Math.hypot(p.cx-d.x,p.cy-(20*T-22))<46){ d.on=false; BWC.Audio.sfx('whisper'); BWC.FX.burst(d.x,20*T-26,'purple',14,130,{r:8}); G.whisper('Мираж рассыпался туманом.'); }
      if(!G.scriptBusy()&&!G.bossActive&&attackHits(p,{x:72*T-2,y:13*T,w:36,h:7*T})){
        BWC.Audio.sfx('flash'); G.shake(9); G.punch(0.05); BWC.FX.burst(72*T+16,15*T,'green',26,200,{r:9}); BWC.FX.burst(72*T+16,16*T,'gold',12,150,{r:7});
        G.runScript(S.L1_ugol());
      }
    },
    doorOpen:G=>!!G.flags.ugolMet,objective:G=>G.flags.ugolMet?exit:'Найдите чёрного кота на поляне у старого дуба',
    hints:[{x1:0,x2:650,text:'A / D — идти   ·   Пробел — прыгать   ·   J — удар   ·   K — рывок'},
      {x1:650,x2:1950,text:'Над пропастью прыгайте с уступа на уступ. Маяк сохранит путь.'},
      {x1:1950,x2:99999,text:'Впереди старый дуб. Тени в траве — обманки, а настоящий кот там, откуда слышно сопение.'}],
    drawExtra(c,G){
      const t=G.time,A=BWC.Art,gy=20*T,f=G.flags,o=this.oak||{},tx=72*T+16;
      // старый дуб
      c.save();
      c.fillStyle='#3a2a1c'; c.fillRect(tx-14,gy-5*T,28,5*T);
      c.fillStyle='#4d3824'; c.fillRect(tx-18,gy-16,8,16); c.fillRect(tx+10,gy-16,8,16);
      c.fillStyle='#241a10'; c.beginPath(); c.ellipse(tx,gy-2.6*T,10,16,0,0,7); c.fill();
      c.fillStyle='#1d4a2c';
      for(const [dx,dy,r] of [[-64,-6*T-6,56],[-20,-7.2*T,64],[34,-6.8*T,58],[70,-6*T,44],[0,-5*T,48]]){c.beginPath();c.arc(tx+dx,gy+dy,r,0,7);c.fill();}
      c.fillStyle='#296640';
      for(const [dx,dy,r] of [[-58,-6.6*T,34],[-14,-7.6*T,40],[30,-7.2*T,34],[62,-6.4*T,24]]){c.beginPath();c.arc(tx+dx,gy+dy,r,0,7);c.fill();}
      c.restore();
      if(!f.ugolMet){
        // спящий Уголёк на ветке
        const sy=gy-5.6*T, glint=0.5+0.5*Math.sin(t*1.6);
        c.save(); c.fillStyle='#0d0d14';
        c.beginPath(); c.ellipse(tx+22,sy,17,11,0,0,7); c.fill();
        c.beginPath(); c.arc(tx+36,sy-7,8,0,7); c.fill();
        c.beginPath(); c.moveTo(tx+30,sy-12); c.lineTo(tx+32,sy-22); c.lineTo(tx+37,sy-13); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(tx+38,sy-13); c.lineTo(tx+42,sy-22); c.lineTo(tx+44,sy-11); c.closePath(); c.fill();
        if(glint>0.72){ c.fillStyle='#ffe08a'; c.fillRect(tx+35,sy-8,3,2); c.fillRect(tx+41,sy-8,3,2); A.drawGlow(c,'gold',tx+28,sy-16,22,0.35); }
        c.restore();
        const zt=(t*0.7)%1; c.save(); c.globalAlpha=(1-zt)*0.8; c.fillStyle='#cfe9d4'; c.font='bold '+(Math.round(11+zt*7))+'px "Segoe UI", Arial'; c.fillText('z',tx+46+zt*18,sy-24-zt*26); c.restore();
        // тени-обманки в траве
        for(const d of (o.decoy||[])) if(d.on){
          c.save(); c.globalAlpha=0.78; c.fillStyle='#070b12'; const b2=Math.sin(t*1.4+d.x)*1.5;
          c.beginPath(); c.ellipse(d.x,gy-16+b2,15,16,0,0,7); c.fill();
          c.beginPath(); c.moveTo(d.x-11,gy-30+b2); c.lineTo(d.x-8,gy-40+b2); c.lineTo(d.x-3,gy-31+b2); c.closePath(); c.fill();
          c.beginPath(); c.moveTo(d.x+3,gy-31+b2); c.lineTo(d.x+8,gy-40+b2); c.lineTo(d.x+11,gy-30+b2); c.closePath(); c.fill();
          c.restore();
        }
      }
    }
  });
  journey(10,'Дозорный перевал','forest',99,(b,{gap,step,marks,ledges})=>{
    step(15,6,3);step(21,6,6);gap(27,9);step(36,5,5);step(41,4,3);
    ledges([10,18,3],[28,13,3],[33,14,2],[55,17,4],[61,15,4],[68,14,4]);
    step(74,5,5);marks('x',8,51,66);marks('c',13,48,81);marks('B',5,49,84,91);marks('o',12,52,70);
    b.put(38,12,'f');b.put(63,12,'f');b.put(56,16,'h');b.rect(58,19,3,1,'^');
  },{
    barks:[{x1:220,x2:460,who:'snow',text:'Тише… Чудище слышит каждый шорох.'},{x1:1500,x2:1850,who:'mother',text:'Командир дозора — белый, как снег… Где же он прячется?'}],
    onLoad(G){ this.snowH={drifts:[{x:79.5*T+16,real:false},{x:86*T+16,real:true},{x:89*T+16,real:false}],meet:-1}; },
    actionAt(G,p){
      const h=this.snowH; if(!h||G.flags.snowMet)return null;
      for(const d of h.drifts){ const dd=Math.hypot(p.cx-d.x,p.cy-(20*T-22));
        if(dd<96&&(!d.real||dd>=62)) return {label:d.real?'Присмотреться к сугробу':'Потрогать сугроб',run:g=>{
          if(d.real) g.whisper('Из-под снега слышится ровное сопение. Над верхушкой вьётся парок!');
          else g.whisper('Снег как снег: холодный и мокрый. Даже не шевелится.');
          BWC.Audio.sfx('whisper');
        }};
      }
      return null;
    },
    tick(G,dt){
      const p=G.player,f=G.flags,h=this.snowH; if(!h||f.snowMet||G.scriptBusy())return;
      const real=h.drifts.find(d=>d.real);
      if(Math.hypot(p.cx-real.x,p.cy-(20*T-22))<62){
        BWC.Audio.sfx('whisper'); G.shake(4); BWC.FX.burst(real.x,20*T-20,'white',20,150,{r:8}); BWC.FX.ring(real.x,20*T-30,'#cfe4ff',10,90,.4,5);
        G.runScript(S.meetSnow());
      }
    },
    doorOpen:G=>!!G.flags.snowMet,objective:G=>G.flags.snowMet?exit:'Найдите командира дозора: он белый, как снег',
    hints:[{x1:0,x2:99999,text:'К стене + прыжок — взобраться. В воздухе можно сделать рывок.'},
      {x1:2330,x2:99999,text:'У перевала три сугроба. Один из них дышит.'}],
    drawExtra(c,G){
      const t=G.time,A=BWC.Art,gy=20*T,f=G.flags,h=this.snowH;
      if(f.snowMet){ actor(c,G,'snow',86,20); return; }
      for(const d of (h?h.drifts:[])){
        const bob=d.real?Math.sin(t*1.9)*2:0, w=d.real?34:30, ht=d.real?26:22;
        c.save(); c.fillStyle='#dfeaf7'; c.beginPath(); c.ellipse(d.x,gy-2+bob,w,ht,0,Math.PI,0); c.fill();
        c.fillStyle='#f6fbff'; c.beginPath(); c.ellipse(d.x-6,gy-8+bob,w*0.62,ht*0.72,0,Math.PI,0); c.fill();
        c.fillStyle='#a9c2e0'; c.beginPath(); c.ellipse(d.x+10,gy-1,w*0.5,8,0,Math.PI,0); c.fill();
        c.restore();
        if(d.real){
          // парок дыхания
          for(let i=0;i<4;i++){ const k=(t*0.55+i*0.25)%1; c.save(); c.globalAlpha=(1-k)*0.6; c.fillStyle='#eaf6ff'; c.beginPath(); c.arc(d.x+18+Math.sin(k*5+i)*10,gy-28-k*56-i*6,5+k*7,0,7); c.fill(); c.restore(); }
          A.drawGlow(c,'white',d.x-26,gy-36,26,0.22+0.1*Math.sin(t*2));
        }
      }
    }
  });
  journey(11,'Разбитый мост','canyon',106,(b,{gap,step,marks,ledges})=>{
    gap(13,16);gap(40,17);gap(71,16);step(30,6,3);step(63,5,3);
    ledges([14,18,3],[19,16,4],[25,17,3],[40,18,4],[46,16,3],[51,15,4],[56,17,2],
      [71,18,3],[76,17,4],[82,15,4],[88,17,3]);
    marks('c',10,38,69,93);marks('B',7,37,59,95);marks('x',8,60,98);
    for(const x of [26,52,83])b.put(x,12,'f');b.put(47,15,'h');
  },{
    onLoad(G){ this.br={lamps:[
      {key:'bridgeWest',x:32*T+16,gy:17*T,msg:'Угли вспыхнули! Сквозь туман видна вторая опора'},
      {key:'bridgeEast',x:65*T+16,gy:17*T,msg:'Угли вспыхнули! Слышишь ветер в шахте?'}],litT:0}; },
    actionAt(G,p){
      const f=G.flags,b=this.br; if(!b)return null;
      for(const L of b.lamps){ if(f[L.key])continue;
        if(Math.abs(p.cx-L.x)<92&&p.y+p.h>L.gy-110&&p.y+p.h<=L.gy+10) return {label:'Осмотреть жаровню',run:g=>{ g.whisper('Угли ещё тлеют. Лапой огонь не раздуть — нужен ветер. Рывок (K) рядом с жаровней — это порыв.'); BWC.Audio.sfx('whisper'); }};
      }
      return null;
    },
    tick(G,dt){
      const f=G.flags,p=G.player,b=this.br; if(!b)return;
      b.litT+=dt;
      for(const L of b.lamps){ if(f[L.key])continue;
        if(p.state==='dash'&&Math.hypot(p.cx-L.x,p.cy-(L.gy-30))<86){
          f[L.key]=true; G.saveSnapshot(); G.updateObjective();
          BWC.Audio.sfx('flash'); G.shake(7); G.punch(0.05);
          BWC.FX.ring(L.x,L.gy-30,'#ffb347',12,110,.5,6); BWC.FX.burst(L.x,L.gy-34,'gold',26,220,{r:9}); BWC.FX.burst(L.x,L.gy-34,'red',10,150,{r:7});
          G.whisper(L.msg);
        }
      }
      const lit=(f.bridgeWest?1:0)+(f.bridgeEast?1:0);
      this.hints=[{x1:0,x2:Infinity,text: lit===2?'Оба огня горят — мост откроется.':lit===0?'На опорах моста тлеют угли. Им не хватает ветра.':'Один огонь горит! Второй ещё тлеет — сделай рядом рывок (K).'}];
    },
    doorOpen:G=>G.flags.bridgeWest&&G.flags.bridgeEast,
    objective(G){return this.doorOpen(G)?exit:'Зажгите огни на опорах моста: '+count(G,['bridgeWest','bridgeEast'])+' — огонь раздувает ветер';},
    hints:[],
    drawExtra(c,G){
      const t=G.time,A=BWC.Art,f=G.flags,b=this.br; if(!b)return;
      for(const L of b.lamps){
        const on=!!f[L.key], gy=L.gy, x=L.x;
        // подставка-жаровня
        c.save(); c.fillStyle='#2c2018'; c.fillRect(x-4,gy-26,8,26); c.fillStyle='#4a3524'; c.fillRect(x-16,gy-22,32,5);
        c.fillStyle='#1e1712'; c.beginPath(); c.moveTo(x-22,gy-44); c.lineTo(x+22,gy-44); c.lineTo(x+15,gy-28); c.lineTo(x-15,gy-28); c.closePath(); c.fill();
        c.fillStyle=on?'#ff8a3a':'#6a2c1c'; c.fillRect(x-16,gy-45,32,4);
        c.restore();
        if(on){
          A.drawGlow(c,'gold',x-46,gy-92,44,0.5+0.14*Math.sin(t*6+x));
          const fl=Math.sin(t*11+x)*3;
          A.drawGlow(c,'red',x-20,gy-62,20,0.7);
          c.save(); c.fillStyle='#ffd76a'; c.beginPath(); c.moveTo(x-10,gy-46); c.quadraticCurveTo(x-14,gy-62+fl,x,gy-78+fl); c.quadraticCurveTo(x+14,gy-60-fl,x+10,gy-46); c.closePath(); c.fill();
          c.fillStyle='#fff6cf'; c.beginPath(); c.moveTo(x-5,gy-46); c.quadraticCurveTo(x-7,gy-56,x,gy-66); c.quadraticCurveTo(x+7,gy-55,x+5,gy-46); c.closePath(); c.fill(); c.restore();
          for(let i=0;i<6;i++){ const k=(t*0.9+i/6)%1; A.drawGlow(c,'gold',x+Math.sin(i*2.1+t*3)*16,gy-64-k*70,5,0.5*(1-k)); }
        }else{
          // тлеющие угли
          const em=0.4+0.35*Math.sin(t*2.4+x);
          A.drawGlow(c,'red',x-22,gy-64,16,0.16+0.14*em);
          for(let i=0;i<5;i++){ c.save(); c.globalAlpha=0.35+0.4*Math.abs(Math.sin(t*1.8+i*1.3)); c.fillStyle='#ff7a3a'; c.fillRect(x-13+i*6,gy-46,4,3); c.restore(); }
          for(let i=0;i<3;i++){ const k=(t*0.4+i/3)%1; c.save(); c.globalAlpha=(1-k)*0.35; c.fillStyle='#b9c7dd'; c.beginPath(); c.arc(x+Math.sin(i*2+k*4)*8,gy-54-k*44,4+k*5,0,7); c.fill(); c.restore(); }
        }
      }
    }
  });
  journey(12,'Сады утренней росы','temple',105,(b,{gap,step,marks,ledges})=>{
    gap(16,16);gap(50,13);gap(78,12);
    ledges([17,18,3,'H'],[22,16,4,'H'],[28,17,3],[39,18,4],[44,16,3],[49,15,4,'H'],
      [55,17,3,'H'],[60,18,3],[78,18,4],[83,16,4,'H'],[88,15,4,'H'],[92,17,3]);
    marks('c',13,35,71);marks('x',10,41,73,95);marks('B',7,38,70,94);b.put(30,13,'f');b.put(54,12,'f');marks('o',34,72);
  },{
    barks:[{x1:200,x2:520,who:'mother',text:'Утренняя роса… Капли как маленькие звёзды.'}],
    dew:[
      { key:'dew1', x:23*T+16, y:16*T, msg:'Капля дрожит на кончике уса' },
      { key:'dew2', x:50*T+16, y:15*T, msg:'В воде отражается храм' },
      { key:'dew3', x:89*T+16, y:15*T, msg:'Из храма доносится звон' }
    ],
    tick(G, dt) {
      const p = G.player, f = G.flags, lv = this;
      if (G.scriptBusy() || G.bossActive || !p.alive) return;
      for (const d of lv.dew) {
        if (f[d.key]) continue;
        // Роса видна и собирается только при включённом Изумрудном Зрении (V) — прикосновением, без E.
        if (G.vision && Math.hypot(p.cx - d.x, p.cy - (d.y - 16)) < 30) {
          f[d.key] = true; G.saveSnapshot(); G.updateObjective();
          BWC.Audio.sfx('checkpoint'); BWC.FX.ring(d.x, d.y - 14, '#bff7ff', 10, 90, .45, 5); BWC.FX.burst(d.x, d.y - 14, 'cyan', 22, 200, { r: 8 });
          G.whisper(d.msg);
        }
      }
      G.objective = lv.doorOpen(G) ? exit : 'Соберите росу на скрытых мостах со Зрением (V): ' + count(G, lv.dew.map(d => d.key));
    },
    doorOpen:G=>all(G,['dew1','dew2','dew3']),
    objective(G){return this.doorOpen(G)?exit:'Соберите росу на скрытых мостах со Зрением (V): '+count(G,['dew1','dew2','dew3']);},
    hints:guide('Роса невидима простому глазу. Включите Изумрудное Зрение (V или ◉): оно покажет и скрытые мосты, и капли на них.'),
    drawExtra(ctx, G){
      const t = G.time, A = BWC.Art, f = G.flags, lv = this;
      if (!G.vision) return;
      for (const d of (lv.dew || [])) {
        if (f[d.key]) continue;
        const bob = Math.sin(t * 2 + d.x) * 3;
        A.drawGlow(ctx, 'cyan', d.x - 34, d.y - 16 - 34 + bob, 28, 0.4 + 0.18 * Math.sin(t * 3));
        drawDrop(ctx, d.x, d.y - 16 + bob, 0.95, 'cyan');
        for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * 2.1; A.drawGlow(ctx, 'white', d.x + Math.cos(a) * 18 - 4, d.y - 16 + bob + Math.sin(a) * 12 - 4, 4, 0.45); }
      }
    }
  });

  // The three lessons share a dedicated sanctuary, not the crystal map.
  journey(13,'Алтарь Снежка','temple',98,(b,{step,marks,ledges})=>{
    step(50,4,4);ledges([9,18,5],[16,16,6],[23,18,4],[55,17,4],[66,16,3],[75,16,3]);
    marks('B',6,19,26,47,55,60,81,90);marks('c',29,45,57,87);marks('o',22,72);
  },{
    intro:S.L4_intro,runeCells:[[64,19],[73,19],[82,19]],
    barks:[{x1:700,x2:1000,who:'snow',text:'Смотри в оба. Зеркало любит подшутить.'}],
    actionAt(G,p){
      const f=G.flags;
      if(!f.t1&&Math.hypot(p.cx-(34*T+16),p.cy-(20*T-60))<120) return {label:'Вглядеться в зеркало',run:g=>{ g.whisper('Зеркало отражает тебя и словно ждёт удара. Может, задеть его когтями (J)?'); BWC.Audio.sfx('whisper'); }};
      if(!f.t1&&Math.hypot(p.cx-(52*T+16),p.cy-(16*T-24))<130) return {label:'Спросить Снежка',run:g=>{ g.whisper('Снежок качает головой: «Сначала победи своё отражение у зеркала».'); BWC.Audio.sfx('whisper'); }};
      if(!f.t2&&Math.hypot(p.cx-(61*T+16),p.cy-(20*T-30))<96) return {label:'Осмотреть руны',run:g=>{ g.whisper('Руны спят. Снежок говорил: сначала стрелы на помосте.'); BWC.Audio.sfx('whisper'); }};
      return null;
    },
    tick(G,dt){
      const p=G.player,f=G.flags; if(G.train||G.scriptBusy()||G.bossActive||!p.alive)return;
      const mx=34*T+16,my=20*T-92;
      // Зеркало: разбей/задень его когтями (J) — отражение ответит.
      if(!f.t1&&attackHits(p,{x:mx-34,y:my-6,w:68,h:20*T-my+6})){
        BWC.Audio.sfx('flash'); G.shake(7); G.flashScreen('#bff7e6',0.2);
        BWC.FX.ring(mx,my+40,'#bff7e6',12,120,.5,6); BWC.FX.burst(mx,my+40,'cyan',22,200,{r:8});
        G.runScript(S.L4_t1_start()); return;
      }
      // Снежок на помосте: подойди, когда т1 пройдена.
      if(f.t1&&!f.t2&&Math.hypot(p.cx-(52*T+16),p.cy-(16*T-24))<104){ G.runScript(S.L4_t2_start()); return; }
      // Круг рун за помостом: войди в него, когда т2 пройдена.
      if(f.t2&&!f.t3&&Math.hypot(p.cx-(61*T+16),p.cy-(20*T-24))<98){
        BWC.Audio.sfx('checkpoint'); BWC.FX.ring(61*T+16,20*T-30,'#ffd76a',10,110,.5,5); BWC.FX.burst(61*T+16,20*T-30,'gold',16,170,{r:8});
        G.runScript(S.L4_t3_start());
      }
    },
    actions:[],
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
    barks:[{x1:2380,x2:2560,who:'snow',text:'Здесь звёзды ближе всего. Сядешь рядом?'}],
    onLoad(G){ this.starR={star:null,next:1.2,caught:0}; },
    actionAt(G,p){
      if(G.flags.romance)return null;
      if(Math.hypot(p.cx-(81*T+16),p.cy-(20*T-24))<112) return {label:'Посмотреть на небо',run:g=>{ g.whisper('«Над утёсом то и дело падают звёзды… Поймай одну — и загадай желание».'); BWC.Audio.sfx('whisper'); }};
      return null;
    },
    tick(G,dt){
      const p=G.player,f=G.flags,st=this.starR; if(!st||f.romance||G.scriptBusy()||G.bossActive||!p.alive)return;
      if(!st.star){
        st.next-=dt;
        if(st.next<=0){
          const x=U.clamp(p.cx+U.rand(-360,360),2.5*T,91*T);
          st.star={x,y:Math.max(G.camera.y-30,-30),vy:255,spin:0};
          BWC.Audio.sfx('whisper');
        }
      }else{
        const s=st.star; s.y+=s.vy*dt; s.spin+=dt*6;
        if(Math.floor(s.y/18)!==Math.floor((s.y-s.vy*dt)/18)) BWC.FX.spawn({x:s.x+U.rand(-6,6),y:s.y-U.rand(6,22),life:0.4,r:5,color:'gold',type:'spark',drag:0.8});
        if(Math.hypot(p.cx-s.x,p.cy-s.y)<34){
          st.star=null; st.caught++;
          BWC.Audio.sfx('emerald'); G.shake(6); G.punch(0.05); G.flashScreen('#ffe9a0',0.2);
          BWC.FX.ring(s.x,s.y,'#ffe6a8',12,140,.5,6); BWC.FX.burst(s.x,s.y,'gold',30,240,{r:9});
          G.runScript(S.L4_romance());
        }else if(s.y>21*T){
          BWC.FX.burst(s.x,20*T-8,'gold',8,90,{r:5}); st.star=null; st.next=0.7;
        }
      }
    },
    doorOpen:G=>!!G.flags.romance,objective:G=>G.flags.romance?exit:'Найдите Снежка на дальнем краю утёса',
    hints:guide('Над утёсом падают звёзды. Может, одну можно поймать?'),
    drawExtra(c,G){
      const t=G.time,A=BWC.Art,st=this.starR;
      actor(c,G,'snow',81,20);
      if(st&&st.star&&!G.flags.romance){
        const s=st.star;
        for(let i=1;i<=4;i++) A.drawGlow(c,'gold',s.x-8,s.y-16-i*18-8,6-i,0.4-i*0.07);
        A.drawGlow(c,'gold',s.x-34,s.y-34,30,0.55+0.15*Math.sin(t*9));
        drawStar(c,s.x,s.y,12,1,'#fff2c2');
        drawStar(c,s.x,s.y,7,0.9,'#ffd76a');
      }
    }
  });
  journey(16,'Ледяной спуск','crystal',116,(b,{gap,step,marks,ledges})=>{
    step(12,7,4);gap(23,20);gap(72,18);
    ledges([22,17,4],[28,14,4],[34,15,3,'H'],[39,18,4],[72,17,4,'H'],[79,14,4],[85,16,4]);
    for(const x of [49,66,96])b.col(x,0,19,'S');
    marks('c',21,46,70,93);marks('m',47,64,94);marks('B',10,45,69,100);marks('x',8,56,104);marks('o',60);
    b.put(31,12,'f');b.put(86,11,'f');b.put(61,19,'t');
  },{barks:[{x1:200,x2:520,who:'mother',text:'Лёд любит тишину. Ступай мягче.'}],doorOpen:G=>!G.world.countChar('S'),objective:G=>G.world.countChar('S')?'Пробейте ледяные завалы Вспышкой (L) и спуститесь к залу':exit,
    hints:guide('Двойной прыжок и рывок помогут преодолеть провалы. Скрытые опоры (H) видны только Зрению (V), а трещины в ледяных завалах — Изумрудной Вспышке (L).'),
    drawExtra(ctx,G){
      const t=G.time,A=BWC.Art,f=G.flags;
      if(G.vision)return;
      // Без Зрения ледяные завалы выглядят монолитным льдом — трещины-печати не видны.
      for(const x of [49,66,96]){
        if(G.world.tileAt(x,10)!=='S')continue;
        ctx.save();
        const g=ctx.createLinearGradient(x*T,0,x*T+T,0);
        g.addColorStop(0,'rgba(205,236,255,0.9)'); g.addColorStop(0.5,'rgba(235,248,255,0.96)'); g.addColorStop(1,'rgba(170,214,240,0.9)');
        ctx.fillStyle=g; ctx.fillRect(x*T-2,0,T+4,20*T);
        ctx.strokeStyle='rgba(120,170,210,0.6)'; ctx.lineWidth=2;
        for(let i=0;i<6;i++){ const yy=60+i*94+Math.sin(t*1.3+i)*4; ctx.beginPath(); ctx.moveTo(x*T,yy); ctx.lineTo(x*T+T,yy+22); ctx.stroke(); }
        ctx.fillStyle='rgba(255,255,255,0.7)'; ctx.fillRect(x*T+4,0,4,20*T);
        ctx.restore();
      }
      for(const x of [49,66,96]) if(G.world.tileAt(x,10)==='S') A.drawGlow(ctx,'white',x*T-10,9*T-10,26,0.1+0.05*Math.sin(t*2+x));
    }});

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
    onLoad(G){ this.root={ping:1.5}; },
    actionAt(G,p){
      const f=G.flags; if(f.rootAdvice)return null;
      if(Math.hypot(p.cx-(96*T+16),p.cy-(20*T-24))<106) return {label:'Осмотреть пень',run:g=>{ g.whisper('Старый пень. На коре — следы когтей и пепельная шерсть. Она поднялась выше, туда, где корни тянутся к небу.'); BWC.Audio.sfx('whisper'); }};
      if(p.cx>40*T&&p.cx<58*T&&p.onGround&&p.y+p.h>19.5*T) return {label:'Посмотреть вверх',run:g=>{ g.whisper('Над уступом шумит Древний Корень. В его тени кто-то сидит неподвижно…'); BWC.Audio.sfx('whisper'); }};
      return null;
    },
    tick(G,dt){
      const p=G.player,f=G.flags,r=this.root; if(!r||f.rootAdvice)return;
      r.ping-=dt;
      if(r.ping<=0){ r.ping=2.3; if(Math.abs(p.cx-49*T)<460&&!G.scriptBusy()){ BWC.Audio.sfx('whisper'); BWC.FX.ring(49*T+16,12*T-30,'#cfe4ff',6,60,.5,4); } }
      if(!G.scriptBusy()&&!G.bossActive&&p.alive&&p.onGround&&p.y+p.h<=12*T+8&&Math.abs(p.cx-(49*T+16))<74){
        BWC.Audio.sfx('checkpoint'); G.shake(4); BWC.FX.ring(49*T+16,12*T-24,'#d8c7a8',10,110,.5,5); BWC.FX.burst(49*T+16,12*T-24,'white',14,140,{r:7});
        G.runScript(S.L6_intro(),()=>{G.flags.rootAdvice=true;G.updateObjective();});
      }
    },
    doorOpen:G=>!!G.flags.rootAdvice,objective:G=>G.flags.rootAdvice?exit:'Найдите Древний Корень и Шаманку',
    hints:guide('Шаманка слепа и слышит каждый шорох. Она ушла выше — туда, где корни ближе всего к небу.'),
    drawExtra(c,G){
      const t=G.time,A=BWC.Art,gy=20*T,f=G.flags;
      const bx=49.5*T, top=12*T;
      // Древний Корень на уступе
      c.save();
      c.fillStyle='#3b2c1e'; c.fillRect(bx-34,top-260,68,260);
      c.fillStyle='#4e3b28'; c.fillRect(bx-34,top-260,14,260);
      c.fillStyle='#2a1f15'; c.beginPath(); c.ellipse(bx+4,top-90,13,26,0,0,7); c.fill();
      // корни, обвивающие уступ
      c.strokeStyle='#3b2c1e'; c.lineWidth=12; c.lineCap='round';
      c.beginPath(); c.moveTo(bx-24,top-6); c.quadraticCurveTo(46*T-34,top+20,46*T-40,top+120); c.stroke();
      c.beginPath(); c.moveTo(bx+24,top-6); c.quadraticCurveTo(53*T+30,top+22,53*T+34,top+130); c.stroke();
      c.lineWidth=8; c.beginPath(); c.moveTo(bx-10,top); c.quadraticCurveTo(bx-120,top+38,46*T-18,top+150); c.stroke();
      c.beginPath(); c.moveTo(bx+10,top); c.quadraticCurveTo(bx+160,top+30,53*T+8,top+140); c.stroke();
      // крона
      c.fillStyle='#1f4a34';
      for(const [dx,dy,r] of [[-90,-300,70],[0,-330,86],[100,-296,72],[-40,-270,66],[60,-268,62]]){c.beginPath();c.arc(bx+dx,top+dy,r,0,7);c.fill();}
      c.fillStyle='#2c6a49';
      for(const [dx,dy,r] of [[-70,-320,40],[10,-350,50],[88,-312,38]]){c.beginPath();c.arc(bx+dx,top+dy,r,0,7);c.fill();}
      // светящиеся бусины-обереги на стволе
      for(let i=0;i<7;i++){const k=i/6;const px=bx-30+k*60,py=top-178-k*3;A.drawGlow(c,'gold',px-8,py-8,8,0.35+0.2*Math.sin(t*2+i));c.fillStyle='#ffe08a';c.beginPath();c.arc(px,py,3,0,7);c.fill();}
      c.restore();
      // Шаманка сидит в тени корня
      actor(c,G,'shaman',49,12);
      A.drawGlow(c,'white',bx-46,top-84,38,0.14+0.06*Math.sin(t*2));
      // пень-обманка там, где её ищут по старой тропе
      const stx=96*T+16, sty=gy-4;
      c.save(); c.fillStyle='#2e2218'; c.beginPath(); c.ellipse(stx,sty-8,26,16,0,0,7); c.fill(); c.fillRect(stx-24,sty-8,48,12);
      c.fillStyle='#5a4530'; c.beginPath(); c.ellipse(stx,sty-8,24,10,0,0,7); c.fill();
      c.strokeStyle='#3d2e20'; c.lineWidth=2; c.beginPath(); c.ellipse(stx,sty-8,15,6,0,0,7); c.stroke(); c.beginPath(); c.ellipse(stx,sty-8,8,3,0,0,7); c.stroke();
      if(!f.rootAdvice){ c.fillStyle='rgba(214,214,224,.8)'; for(let i=0;i<4;i++)c.fillRect(stx-14+i*8,sty-11,4,2); }
      c.restore();
    }
  });
  journey(19,'Одна в Техно-Коте','tech',112,(b,{gap,step,marks,ledges})=>{
    gap(27,12);gap(73,16);step(44,5,4);step(51,6,7);
    ledges([27,17,4],[34,16,3],[60,16,4],[74,17,4],[80,14,3],[86,17,4]);
    for(const x of [20,68,96])b.col(x,0,19,'K');
    marks('c',16,41,71,93);marks('B',5,24,66,99);marks('m',18,65,94);marks('x',42,101);
    b.put(36,12,'f');b.put(84,11,'f');
  },{
    player:'daughter',intro:S.L7_intro,
    onLoad(G){ this.tech={glitchT:0,ping:0}; },
    actionAt(G,p){
      const f=G.flags;
      if(!f.mentorMet && Math.hypot(p.cx-(10*T+16),p.cy-(20*T-40))<110) return {label:'Вглядеться в помехи',run:g=>{ g.whisper('Сквозь помехи угадывается знакомый силуэт в доспехах. Сеть глушит его. Взломай помеху взглядом (L)!'); BWC.Audio.sfx('whisper'); }};
      if(!f.linkReady && Math.hypot(p.cx-(103*T+16),p.cy-(20*T-40))<110) return {label:'Осмотреть ретранслятор',run:g=>{
        if(!f.mentorMet) g.whisper('Тарелка-ретранслятор. Сеть глушит сигнал — нужен код Уголька. Найди его.');
        else g.whisper('Ретранслятор мигает. Наведи на него взгляд (L) — и сигнал уйдёт маме.');
        BWC.Audio.sfx('whisper');
      }};
      return null;
    },
    tick(G,dt){
      const p=G.player,f=G.flags,tc=this.tech; if(!tc||!p.alive||G.scriptBusy()||G.bossActive)return;
      tc.glitchT+=dt;
      const casting=p.state==='cast'&&p.castKind==='gaze';
      if(casting&&!f.mentorMet&&Math.hypot(p.cx-(10*T+16),p.cy-(20*T-40))<180){
        BWC.Audio.sfx('hack'); G.shake(5); BWC.FX.ring(10*T+16,20*T-40,'#5ff2ff',10,120,.5,5); BWC.FX.burst(10*T+16,20*T-40,'cyan',22,190,{r:8});
        G.runScript(S.L7_mentorStart(),()=>{G.flags.mentorMet=true;G.updateObjective();});
        return;
      }
      if(casting&&!f.linkReady&&Math.hypot(p.cx-(103*T+16),p.cy-(20*T-40))<200){
        if(!f.mentorMet){ if(tc.ping<=0){tc.ping=1.2; G.whisper('Сигнал тонет в помехах. Нужен код Уголька.');} }
        else{
          f.linkReady=true; G.saveSnapshot(); G.updateObjective();
          BWC.Audio.sfx('hack'); G.shake(7); G.flashScreen('#5ff2ff',0.2); BWC.FX.ring(103*T+16,20*T-40,'#5ff2ff',12,140,.5,6); BWC.FX.burst(103*T+16,20*T-40,'cyan',26,220,{r:9});
          G.whisper('Портал ответил! Сигнал ушёл маме.');
        }
      }
      tc.ping=Math.max(0,tc.ping-dt);
    },
    doorOpen:G=>G.flags.mentorMet&&G.flags.linkReady,
    objective(G){const f=G.flags;return !f.mentorMet?'Найдите Уголька: сеть исказила его голограмму':f.linkReady?exit:'Взломайте шлюзы и отправьте сигнал с ретранслятора взглядом (L)';},
    hints:guide('Магия взгляда (L) взламывает коды-стены, разгоняет помехи и запускает технику.'),
    drawExtra(c,G){
      const t=G.time,A=BWC.Art,f=G.flags,gy=20*T;
      if(!f.mentorMet){
        // голограмма Уголька, искажённая помехами
        const gx=10*T+16, gy2=gy-46;
        const gl=0.5+0.5*Math.sin(t*13);
        A.drawGlow(c,'cyan',gx-40,gy2-40,42,0.25+0.15*gl);
        c.save(); c.globalAlpha=0.75+0.2*Math.sin(t*17);
        c.fillStyle='rgba(10,28,48,.85)'; c.fillRect(gx-30,gy2-46,60,92);
        c.strokeStyle='#3ff2ff'; c.lineWidth=2; c.strokeRect(gx-30,gy2-46,60,92);
        // разорванный силуэт кота
        c.fillStyle='#0d0d14'; const jx=(Math.sin(t*23)>0.4?3:0)-(Math.sin(t*31)>0.7?4:0);
        c.beginPath(); c.ellipse(gx+jx,gy2+8,16,24,0,0,7); c.fill();
        c.beginPath(); c.arc(gx+jx,gy2-22,11,0,7); c.fill();
        c.beginPath(); c.moveTo(gx+jx-9,gy2-28); c.lineTo(gx+jx-7,gy2-40); c.lineTo(gx+jx-1,gy2-31); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(gx+jx+1,gy2-31); c.lineTo(gx+jx+7,gy2-40); c.lineTo(gx+jx+9,gy2-28); c.closePath(); c.fill();
        // сканлайны
        for(let i=0;i<7;i++){ const yy=gy2-44+((i*17+Math.floor(t*30))%92); c.fillStyle='rgba(95,242,255,'+(0.25+0.25*Math.sin(t*9+i)).toFixed(2)+')'; c.fillRect(gx-30,yy,60,2); }
        c.restore();
        for(let i=0;i<4;i++){ const a=t*3+i*1.6; A.drawGlow(c,'cyan',gx+Math.cos(a)*34-5,gy2+Math.sin(a)*22-5,5,0.4); }
      }else actor(c,G,'ugol',10,20);
      // ретранслятор-тарелка у конца пути
      const rx=103*T+16, ry=gy;
      c.save();
      c.fillStyle='#1a2338'; c.fillRect(rx-4,ry-70,8,70); c.fillStyle='#2c3a58'; c.fillRect(rx-18,ry-74,36,7);
      c.fillStyle='#26324e'; c.beginPath(); c.ellipse(rx,ry-92,28,14,-0.5,0,7); c.fill();
      c.fillStyle='#3ff2ff'; c.globalAlpha=f.linkReady?0.9:0.35+0.25*Math.sin(t*4); c.beginPath(); c.ellipse(rx-2,ry-96,20,9,-0.5,0,7); c.fill(); c.globalAlpha=1;
      c.restore();
      A.drawGlow(c,f.linkReady?'green':'cyan',rx-56,ry-138,46,f.linkReady?0.55+0.15*Math.sin(t*5):0.22+0.1*Math.sin(t*2));
      if(f.linkReady){ for(let i=0;i<3;i++){ const k=(t*0.8+i/3)%1; c.save(); c.globalAlpha=1-k; c.strokeStyle='#7dffd0'; c.lineWidth=3; c.beginPath(); c.arc(rx,ry-92,20+k*100,0,7); c.stroke(); c.restore(); } }
      c.save(); c.font='11px "Segoe UI", Arial'; c.fillStyle='#8fe8ff'; c.fillText(f.linkReady?'СВЯЗЬ ЕСТЬ':'НЕТ СИГНАЛА',rx-34,ry-128); c.restore();
    }
  });

  // ============================================================
  // СЮЖЕТНЫЕ УРОВНИ-СЦЕНЫ: у каждого своя механика
  // ============================================================

  // --- 20. ПУСТОТА ДО МИРА (пролог: низкая гравитация и три хитрые искры) ---
  const P0_STAR = { x: 17 * T, y: 11 * T - 22 };
  const P0_VORTEX = { x: 38 * T, y: 300 };
  const P0_SEQ = ['emerald', 'lion', 'tech'];
  const P0_ORBS = [
    { key: 'tech', name: 'Техно-Кот', tone: 'cyan', col: '#4fe3ff', x: 64 * T + 8, y: 20 * T - 110 },
    { key: 'emerald', name: 'Изумруд', tone: 'green', col: '#7dffb0', x: 66 * T + 16, y: 20 * T - 200 },
    { key: 'lion', name: 'Владения Льва', tone: 'red', col: '#ff5a7a', x: 68 * T + 8, y: 20 * T - 110 }
  ];
  journey(20,'Пустота до мира','void',74,(b,{gap,skip,step,marks,ledges})=>{
    gap(12,10);gap(33,10);gap(55,9);
    ledges([13,17,3],[18,15,3],[16,11,2],[34,17,3],[39,15,3],[56,17,3],[60,15,3],[52,14,2]);
    b.put(52,13,'o');
    marks('c',9,29,49);marks('B',2,24,44,67);
  },{
    gravity:0.42,
    doorOpen:G=>!!G.flags.p0done,
    onLoad(G){
      this.pz={shadow:null,vh:0,orbOver:null,seq:[],fails:0,scares:0,calm:0,hintT:0,lastVHit:-9};
      if(G.flags.p0b&&!G.flags.p0l) this.pz.shadow={x:28*T,y:20*T-50};
      this.hints=[];
    },
    actionAt(G,p){
      const f=G.flags,pz=this.pz; if(!pz)return null;
      if(!f.p0b&&Math.hypot(p.cx-P0_STAR.x,p.cy-P0_STAR.y)<86)return {label:'Коснуться спящей звезды',run:g=>{g.whisper('Звезда спит. Её будит не лапа, а ветер…');BWC.Audio.sfx('whisper');}};
      if(f.p0b&&!f.p0l&&pz.shadow&&Math.hypot(p.cx-pz.shadow.x,p.cy-pz.shadow.y)<90)return {label:'Коснуться тёмной материи',run:g=>{
        pz.scares++;pz.shadow.x=U.clamp(pz.shadow.x>27*T?23.4*T:30.6*T,23*T,31*T);
        BWC.Audio.sfx('fail');BWC.FX.burst(pz.shadow.x,pz.shadow.y,'purple',10,150,{r:7});
        g.whisper(pz.scares>=2?'Тьма пуглива. Замри рядом — и она сама подплывёт.':'Она шарахнулась! Не гонись — замри.');}};
      if(f.p0b&&f.p0l&&!f.p0e&&Math.hypot(p.cx-P0_VORTEX.x,p.cy-P0_VORTEX.y)<100)return {label:'Коснуться точки расширения',run:g=>{g.whisper('Точка слишком мала для лапы. Дай ей импульс — ударь (J) в сердце воронки.');BWC.Audio.sfx('whisper');}};
      if(f.p0e&&!f.p0done&&Math.abs(p.cx-(66*T+16))<96&&p.y>20*T-150&&!P0_ORBS.some(o=>U.circRect(o.x,o.y,26,p)))return {label:'Осмотреть алтарь',run:g=>{g.whisper('Три звезды над алтарём мигают по очереди. Коснись рун в том же порядке.');BWC.Audio.sfx('whisper');}};
      return null;
    },
    tick(G,dt){
      const p=G.player,f=G.flags,pz=this.pz; if(!pz)return; const gy=20*T;
      pz.hintT-=dt;
      // 1. Спящая звезда Буси: её будит рывок (ветер)
      if(!f.p0b){
        if(p.state==='dash'&&Math.hypot(p.cx-P0_STAR.x,p.cy-P0_STAR.y)<44){
          BWC.Audio.sfx('flash');G.shake(8);G.punch(0.08);G.flashScreen('#9dffd0',0.25);
          BWC.FX.ring(P0_STAR.x,P0_STAR.y,'#9dffd0',10,150,.6,6);BWC.FX.burst(P0_STAR.x,P0_STAR.y,'green',30,260,{r:10});
          G.runScript(S.P0_busia());return;
        }
      }
      // 2. Пугливая тьма: бежит от резких движений, сама подплывает к замершему
      if(f.p0b&&!f.p0l){
        let sh=pz.shadow; if(!sh)sh=pz.shadow={x:28*T,y:gy-50};
        sh.y=gy-50+Math.sin(G.time*2.2)*7;
        const dx=p.cx-sh.x,dy=p.cy-sh.y,d=Math.hypot(dx,dy);
        const wild=Math.abs(p.vx)>34||p.state==='dash'||p.state==='attack';
        if(wild){
          pz.calm=0;
          if(d<160){const dir=dx>=0?-1:1;sh.x=U.clamp(sh.x+dir*170*dt,23.2*T,31*T);}
          if((p.state==='attack'||p.state==='dash')&&d<175&&pz.hintT<=0){
            pz.scares++;pz.hintT=1.1;sh.x=U.clamp(sh.x>27*T?23.4*T:30.6*T,23*T,31*T);
            BWC.Audio.sfx('fail');BWC.FX.burst(sh.x,sh.y,'purple',14,170,{r:8});
            G.whisper(pz.scares===1?'Тьма шарахнулась в сторону…':(pz.scares===2?'Она не любит резких движений. Может, замереть?':'Замри рядом — и тьма сама подплывёт.'));
          }
        }else{
          pz.calm+=dt;
          if(d<380){const sp=44+Math.min(46,pz.calm*16);sh.x=U.clamp(sh.x+Math.sign(dx)*Math.min(sp*dt,Math.abs(dx)),23*T,31*T);}
        }
        if(d<44){
          BWC.Audio.sfx('whisper');G.shake(5);BWC.FX.ring(sh.x,sh.y,'#b25cff',10,130,.5,6);BWC.FX.burst(sh.x,sh.y,'purple',24,220,{r:9});
          pz.shadow=null;G.runScript(S.P0_lion());return;
        }
      }
      // 3. Точка расширения: крошечная воронка, расширяется от трёх ударов
      if(f.p0b&&f.p0l&&!f.p0e&&p.state==='attack'){
        const c=p.cfg,bw=c.atkBox[0],bh=c.atkBox[1];
        const box={x:p.facing>0?p.x+p.w-6:p.x-bw+6,y:p.cy-bh/2,w:bw,h:bh};
        const r=26+pz.vh*12;
        if(U.aabb(box,{x:P0_VORTEX.x-r,y:P0_VORTEX.y-r,w:r*2,h:r*2})&&G.levelTime-pz.lastVHit>0.32){
          pz.lastVHit=G.levelTime;pz.vh++;
          BWC.Audio.sfx('seal');G.shake(5+pz.vh);BWC.FX.ring(P0_VORTEX.x,P0_VORTEX.y,'#bff7ff',8,60+pz.vh*34,.45,5);BWC.FX.burst(P0_VORTEX.x,P0_VORTEX.y,'cyan',14+pz.vh*6,200,{r:8});
          if(pz.vh>=3){G.runScript(S.P0_expand());return;}
          G.whisper(pz.vh===1?'Точка вздрогнула и стала больше…':'Ещё импульс — и она расширится!');
        }
      }
      // 4. Алтарь: три руны-вселенные в порядке, который мигает в созвездии
      if(f.p0e&&!f.p0done){
        let over=null;
        for(const o of P0_ORBS)if(U.circRect(o.x,o.y,26,p)){over=o;break;}
        if(over){
          if(pz.orbOver!==over.key){
            pz.orbOver=over.key;const seq=pz.seq;
            if(!seq.includes(over.key)){
              if(over.key===P0_SEQ[seq.length]){
                seq.push(over.key);BWC.Audio.sfx('checkpoint');G.shake(4);
                BWC.FX.ring(over.x,over.y,over.col,10,74,.5,5);BWC.FX.burst(over.x,over.y,over.tone,18,190,{r:8});
                if(seq.length===3){G.runScript(S.P0_create());return;}
                G.whisper(over.name+'…');
              }else{
                pz.seq=[];pz.fails++;BWC.Audio.sfx('fail');G.shake(6);
                BWC.FX.text(p.cx,p.y-16,'Не тот порядок','#ffb0bd',true);
                G.whisper(pz.fails>=2?'Сначала — дом, потом — тот, кто хотел всё разрушить, и лишь затем — мир машин.':'Не тот порядок. Смотри на звёзды над алтарём.');
              }
            }
          }
        }else pz.orbOver=null;
      }
      // подсказки-загадки
      const h=[];
      if(!f.p0b){h.push({x1:0,x2:26*T,text:'A/D — идти · Пробел — прыжок (держите дольше — выше) · K — рывок · J — удар'});h.push({x1:12*T,x2:26*T,text:'Звезда спит высоко над провалом. Её будит не лапа, а ветер…'});}
      else if(!f.p0l){h.push({x1:0,x2:34*T,text:'Тьма пуглива: бежит от резких движений. Она любопытна: замри — и подойдёт сама.'});}
      else if(!f.p0e){h.push({x1:30*T,x2:56*T,text:'Над вторым провалом дрожит звёздная пыль. Точка мала — дай ей импульс (J).'});}
      else if(!f.p0done){h.push({x1:0,x2:99999,text:'Три звезды над алтарём мигают по очереди. Повтори их порядок рунами.'});}
      this.hints=h;
    },
    objective(G){
      const f=G.flags;
      if(f.p0done)return exit;
      if(!f.p0b)return 'Найдите спящую искру Буси в пустоте';
      if(!f.p0l)return 'Найдите тёмную материю в пустоте';
      if(!f.p0e)return 'Найдите точку расширения над вторым провалом';
      return 'Создайте три вселенные у алтаря в верном порядке';
    },
    hints:[],
    drawExtra(ctx,G){
      const t=G.time,A=BWC.Art,gy=20*T,f=G.flags,pz=this.pz||{};
      // --- 1. Спящая звезда ---
      if(!f.p0b){
        A.drawGlow(ctx,'gold',P0_STAR.x-58,P0_STAR.y-58,52,0.25+0.12*Math.sin(t*1.6));
        ctx.save();ctx.fillStyle='#bdb7d9';ctx.beginPath();ctx.arc(P0_STAR.x,P0_STAR.y,9,0,7);ctx.fill();
        ctx.strokeStyle='rgba(255,214,120,'+(0.35+0.25*Math.sin(t*2)).toFixed(2)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(P0_STAR.x,P0_STAR.y,15+Math.sin(t*1.6)*2,0,7);ctx.stroke();ctx.restore();
        for(let i=0;i<10;i++){const k=i/9;const px=(4+k*13)*T,py=gy-40-k*k*250;A.drawGlow(ctx,'gold',px-12,py-12+Math.sin(t*2+i)*5,4,0.16+0.12*Math.sin(t*1.4+i));}
      }else{
        A.drawGlow(ctx,'green',P0_STAR.x-64,P0_STAR.y-64,56,0.5+0.15*Math.sin(t*3));
        drawStar(ctx,P0_STAR.x,P0_STAR.y,18,0.95,'#eaffee');
      }
      // --- 2. Тень ---
      if(f.p0b&&!f.p0l&&pz.shadow){
        const sh=pz.shadow;
        A.drawGlow(ctx,'purple',sh.x-60,sh.y-60,60,0.28+0.1*Math.sin(t*3));
        ctx.save();ctx.fillStyle='#08040f';ctx.beginPath();ctx.arc(sh.x,sh.y,22,0,7);ctx.fill();
        ctx.strokeStyle='rgba(178,92,255,'+(0.5+0.3*Math.sin(t*4)).toFixed(2)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sh.x,sh.y,26+Math.sin(t*3)*2,0,7);ctx.stroke();
        ctx.fillStyle='#c46bff';ctx.fillRect(sh.x-9,sh.y-4,4,4);ctx.fillRect(sh.x+5,sh.y-4,4,4);ctx.restore();
        for(let i=0;i<3;i++){const a=t*1.8+i*2.1;A.drawGlow(ctx,'purple',sh.x+Math.cos(a)*34-6,sh.y+Math.sin(a)*20-6,6,0.4);}
      }
      // --- 3. Воронка точки расширения ---
      if(f.p0b&&f.p0l&&!f.p0e){
        const vh=pz.vh||0,R=22+vh*16;
        for(let i=0;i<22;i++){const a=t*(1.3+i*0.02)+i*0.61;const rr=R*0.55+((i*29)%Math.max(1,R));const px=P0_VORTEX.x+Math.cos(a)*rr,py=P0_VORTEX.y+Math.sin(a)*rr*0.52;A.drawGlow(ctx,i%3?'cyan':'purple',px-10,py-10,4.5,0.25+0.2*Math.sin(t*3+i));}
        A.drawGlow(ctx,'cyan',P0_VORTEX.x-30,P0_VORTEX.y-30,30,0.4+0.2*Math.sin(t*4));
        ctx.save();ctx.fillStyle='#05030c';ctx.beginPath();ctx.arc(P0_VORTEX.x,P0_VORTEX.y,4+vh*2.2,0,7);ctx.fill();
        ctx.strokeStyle='rgba(190,240,255,'+(0.35+0.25*Math.sin(t*3)).toFixed(2)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(P0_VORTEX.x,P0_VORTEX.y,R,0,7);ctx.stroke();ctx.restore();
      }else if(f.p0e){
        A.drawGlow(ctx,'cyan',P0_VORTEX.x-80,P0_VORTEX.y-80,72,0.25+0.1*Math.sin(t*2));
        drawStar(ctx,P0_VORTEX.x,P0_VORTEX.y,16+2*Math.sin(t*2.5),0.9,'#dff9ff');
      }
      // --- 4. Алтарь и руны ---
      const ax=66*T+16;
      A.drawGlow(ctx,f.p0done?'green':'purple',ax-130,gy-150,140,0.28+0.1*Math.sin(t*2));
      ctx.save();
      ctx.strokeStyle=f.p0done?'#9dffd0':'#c9a8ff';ctx.lineWidth=3;ctx.globalAlpha=0.6+0.25*Math.sin(t*3);
      for(let i=0;i<3;i++)ctx.strokeRect(ax-52-i*10,gy-12-i*6,104+i*20,10+i*4);
      if(!f.p0done)for(let i=0;i<7;i++){const a=t*0.9+i*Math.PI*2/7;A.drawGlow(ctx,'green',ax+Math.cos(a)*46-8,gy-72+Math.sin(a)*16-8,10,0.55);}
      ctx.restore();
      if(f.p0e){
        const seq=pz.seq||[];
        for(const o of P0_ORBS){
          const lit=f.p0done||seq.includes(o.key);const oy=o.y+Math.sin(t*2+o.x)*4;
          A.drawGlow(ctx,lit?o.tone:'purple',o.x-40,oy-40,42,lit?0.6+0.15*Math.sin(t*4):0.22+0.08*Math.sin(t*2+o.x));
          ctx.save();ctx.fillStyle=lit?o.col:'#3a2c5e';ctx.beginPath();ctx.arc(o.x,oy,20,0,7);ctx.fill();
          ctx.strokeStyle=lit?'#fff9e0':'rgba(200,170,255,.5)';ctx.lineWidth=2;ctx.stroke();
          drawGlyph(ctx,o.key,o.x,oy,11,lit?'#0d1a2b':'#a996d6');ctx.restore();
        }
        // созвездие-подсказка над алтарём: ◆ → ♛ → ⚡
        const t0=t%3.6,act=Math.floor(t0/1.2);
        for(let i=0;i<3;i++){
          const gx=ax+(i-1)*56,gy2=gy-330+Math.sin(t*1.4+i)*4;
          const on=!f.p0done&&t0<3.4&&act===i;
          const col=i===0?'#7dffb0':i===1?'#ff5a7a':'#4fe3ff';
          A.drawGlow(ctx,on?'white':(i===0?'green':i===1?'red':'cyan'),gx-34,gy2-34,30,on?0.8:0.22+0.08*Math.sin(t*2+i));
          ctx.save();ctx.fillStyle=on?'#fff6d8':col;ctx.globalAlpha=on?1:0.6;
          ctx.beginPath();ctx.arc(gx,gy2,on?13:8,0,7);ctx.fill();
          drawGlyph(ctx,P0_SEQ[i],gx,gy2,on?9:6,on?'#1b1330':col);ctx.restore();
        }
      }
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
    actions:[],
    doorOpen:G=>!!G.flags.obvalDone,
    onLoad(G){this.chase={active:false,x:-9999,t:0,cool:0,sT:0};},
    tick(G,dt){
      const p=G.player,f=G.flags,ch=this.chase;
      if(f.obvalDone||!p.alive){if(ch)ch.active=false;return;}
      // Портал в конце зала: вырваться можно, только добежав до него (без E).
      if(p.cx>109*T){
        f.obvalDone=true; if(ch)ch.active=false; BWC.Audio.setIntensity(0); BWC.Audio.sfx('checkpoint');
        G.flashScreen('#ffffff',0.35); G.shake(10); BWC.FX.ring(p.cx,p.cy,'#ffffff',14,190,.6,6); BWC.FX.burst(p.cx,p.cy,'white',28,240,{r:9});
        G.whisper('Вырвались!'); G.updateObjective(); return;
      }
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
      const ch=this.chase,A=BWC.Art;
      // Светящийся портал в конце зала — ориентир для бега
      if(!G.flags.obvalDone){
        const px=109*T+16,py=20*T,tp2=G.time;
        A.drawGlow(ctx,'cyan',px-54,py-124,54,0.36+0.14*Math.sin(tp2*3));
        ctx.save(); ctx.strokeStyle='rgba(150,245,220,'+(0.55+0.3*Math.sin(tp2*4)).toFixed(2)+')'; ctx.lineWidth=4;
        ctx.beginPath(); ctx.ellipse(px,py-60,24,56+Math.sin(tp2*3)*4,0,0,7); ctx.stroke();
        ctx.strokeStyle='rgba(255,255,255,.5)'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.ellipse(px,py-60,14,36+Math.sin(tp2*3)*3,0,0,7); ctx.stroke(); ctx.restore();
      }
      if(!ch||!ch.active||G.flags.obvalDone)return;
      const W=G.world,t=G.time,x=ch.x,H=W.ph;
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
    onLoad(G){ this.cradleZ={cast:false}; },
    actionAt(G,p){
      const f=G.flags,z=this.cradleZ||{}; if(f.born)return null;
      const lamps=[[10,20,'lant1'],[24,18,'lant2'],[38,20,'lant3'],[44,17,'lant4']];
      for(const [tx,surf,key] of lamps) if(!f[key]&&Math.hypot(p.cx-(tx*T+16),p.cy-(surf*T-36))<100) return {label:'Осмотреть фонарь',run:g=>{ g.whisper('Фитиль цел, но тьма не отступает от лапы. Фонарь зажигает только свет — Изумрудная Вспышка (L) рядом с ним.'); BWC.Audio.sfx('whisper'); }};
      if(Math.abs(p.cx-(56*T+16))<110&&p.onGround){
        const n=(f.lant1?1:0)+(f.lant2?1:0)+(f.lant3?1:0)+(f.lant4?1:0);
        if(n<4) return {label:'Осмотреть колыбель',run:g=>{ g.whisper('Колыбель окутана тьмой. Круг света не замкнут: горят '+n+' из 4 фонарей.'); BWC.Audio.sfx('whisper'); }};
      }
      return null;
    },
    tick(G,dt){
      const f=G.flags,p=G.player,z=this.cradleZ; if(!z||!p.alive||G.scriptBusy()||G.bossActive)return;
      const lamps=[[10,20,'lant1',0],[24,18,'lant2',1],[38,20,'lant3',2],[44,17,'lant4',3]];
      const casting=p.state==='cast'&&p.castKind==='flash';
      if(casting&&!z.cast){
        z.cast=true;
        for(const [tx,surf,key,idx] of lamps){
          if(f[key])continue;
          const lx=tx*T+16, ly=surf*T-36;
          if(Math.hypot(p.cx-lx,p.cy-ly)<155){
            BWC.Audio.sfx('flash'); G.shake(5); BWC.FX.ring(lx,ly,'#ffd76a',12,130,.5,6); BWC.FX.burst(lx,ly,'gold',24,200,{r:8});
            G.runScript(S.birth_lantern(idx));
            return;
          }
        }
      }else if(!casting) z.cast=false;
      // Колыбель просыпается сама, когда круг света замкнут.
      if(f.lant1&&f.lant2&&f.lant3&&f.lant4&&!f.born&&p.onGround&&Math.abs(p.cx-(56*T+16))<84){
        BWC.Audio.sfx('checkpoint'); G.shake(5); G.flashScreen('#ffd76a',0.25);
        BWC.FX.ring(56*T+16,20*T-30,'#ffd76a',12,170,.6,6); BWC.FX.burst(56*T+16,20*T-30,'gold',30,240,{r:9});
        G.runScript(S.L5_intro());
      }
    },
    actions:[],
    doorOpen:G=>!!G.flags.born,
    objective(G){
      if(G.flags.born)return exit;
      const n=(G.flags.lant1?1:0)+(G.flags.lant2?1:0)+(G.flags.lant3?1:0)+(G.flags.lant4?1:0);
      return n<4?'Зажгите фонари у домов Изумрудной Вспышкой (L): '+n+' / 4':'Подойдите к колыбели у дома Шаманки';
    },
    hints:guide('Тьму разгоняет только свет: зажгите фонари Изумрудной Вспышкой (L), стоя рядом с ними. Когда вспыхнут все четыре — подойдите к колыбели.'),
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
