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
  const near = (p, x, y, r) => Math.hypot(p.cx - x, p.cy - y) < (r || 64);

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
      id: 1, name: 'Лес Луттианы', chapter: 'Глава 2', theme: 'forest', music: 'forest',
      w: b.w, h: b.h, map: b.build(), player: 'mother', start: { x: 3 * T + 5, y: 18 * T },
      intro: () => S.L1_intro(), outro: () => S.L1_outro(),
      hints: [
        { x1: 0, x2: 1350, text: 'A/D — идти · Пробел — прыжок · J — атака · K — рывок' },
        { x1: 1350, x2: 1500, text: 'Зажми направление к стене и прыжок — Буся вскарабкается сама' },
        { x1: 1500, x2: 2250, text: 'Чтобы оттолкнуться, отпусти направление к стене и нажми прыжок' },
        { x1: 2250, x2: 3250, text: 'E — взаимодействие · V — Изумрудное Зрение · L — спецспособность' },
        { x1: 3250, x2: 4260, text: 'Зелёное Чудище уязвимо, когда оглушено после рывка или прыжка!' }
      ],
      battleMusic: 'forest',
      objective(G) { const f = G.flags, t = f.taken || []; if (!f.ugolMet) return 'Поговорите с Мастером Угольком (идите вправо)'; if (!f.beastDead) return 'Идите через лес к логову Зелёного Чудища'; if (!t.includes('E:138,15')) return 'Возьмите Изумруд за ареной'; return 'Войдите в дверь (E)'; },
      bossSpawn: { x: 118 * T, y: 18 * T }, bossArena: { x1: 104 * T, x2: 133 * T, y1: 8 * T, y2: 18 * T },
      doorOpen(G) { return !!G.flags.beastDead; },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (!f.ugolMet && !G.scriptBusy() && p.cx > 6 * T && p.cx < 9 * T) G.runScript(S.L1_ugol());
        if (!f.beastDead && !G.bossActive && !G.scriptBusy() && p.cx > 105.5 * T && p.cx < 133 * T && p.y > 8 * T) G.runScript(S.L1_bossIntro());
      },
      onBossDefeated(G, boss) { if (boss.type === 'beast' && !G.flags.beastDead) G.runScript(S.L1_bossAfter()); },
      onInteract(G) { return false; },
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
      onLoad(G) { this._em = false; },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (f.l2Sphere && !this._em && !(f.taken || []).includes('E:14,16')) {
          if (!G.ents.some(e => e.kind === 'pickup' && e.type === 'emerald' && !e.dead)) { this._em = true; const gem = new BWC.Ent.Pickup('emerald', 14 * T + 3, 16 * T + 3); gem.key = 'E:14,16'; G.ents.push(gem); }
        }
      },
      onInteract(G) {
        const p = G.player, f = G.flags; if (f.l2Sphere || G.scriptBusy()) return false;
        // сферы в верхней камере: золотая (6,15) и зелёная (12,15) — по центру между ними
        if (p.y < 18 * T && near(p, 6 * T + 16, 15 * T + 36, 56)) { G.runScript(S.L2_force()); return true; }
        if (p.y < 18 * T && near(p, 12 * T + 16, 15 * T + 36, 56)) { G.runScript(S.L2_vision()); return true; }
        return false;
      },
      drawExtra(ctx, G) {
        const t = G.time, f = G.flags;
        if (f.l2Sphere || G.player.y > 20 * T) return;
        // парящие сферы
        const sy = Math.sin(t * 2) * 5;
        // золотая — сила
        BWC.Art.drawGlow(ctx, 'gold', 6 * T - 16, 14 * T - 12 + sy, 56, 0.6 + 0.15 * Math.sin(t * 3));
        ctx.save(); ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(6 * T + 16, 15 * T + 16 + sy, 17, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.arc(6 * T + 11, 15 * T + 10 + sy, 6, 0, 7); ctx.fill(); ctx.restore();
        // зелёная — зрение (скромная)
        BWC.Art.drawGlow(ctx, 'green', 12 * T - 12, 15 * T - 8 + sy, 46, 0.5 + 0.2 * Math.sin(t * 2.4));
        ctx.save(); ctx.fillStyle = '#2fa877'; ctx.beginPath(); ctx.arc(12 * T + 16, 15 * T + 16 + sy, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#7df0b0'; ctx.beginPath(); ctx.arc(12 * T + 16, 15 * T + 16 + sy, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#d9ffe9'; ctx.beginPath(); ctx.arc(12 * T + 12, 15 * T + 12 + sy, 3, 0, 7); ctx.fill(); ctx.restore();
        // подписи
        const p2 = G.player;
        ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)';
        ctx.fillStyle = '#ffe6a8'; ctx.strokeText('СИЛА', 6 * T + 16, 15 * T - 8 + sy); ctx.fillText('СИЛА', 6 * T + 16, 15 * T - 8 + sy);
        ctx.fillStyle = '#a9ffd6'; ctx.strokeText('ЗРЕНИЕ', 12 * T + 16, 15 * T - 8 + sy); ctx.fillText('ЗРЕНИЕ', 12 * T + 16, 15 * T - 8 + sy);
        const tip = near(p2, 6 * T + 16, 15 * T + 36, 72) ? 'E — коснуться сферы СИЛЫ' : (near(p2, 12 * T + 16, 15 * T + 36, 72) ? 'E — коснуться сферы ЗРЕНИЯ' : 'E — коснуться сферы');
        ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif'; ctx.fillStyle = '#f0e9ff'; ctx.strokeText(tip, 9 * T + 16, 16 * T + 40); ctx.fillText(tip, 9 * T + 16, 16 * T + 40);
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
    b.plat(32, 16, 3, 'H'); b.plat(38, 15, 3, 'H'); b.plat(43, 16, 3, 'H');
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
        // алтарь
        if (!f.l3Altar && !G.scriptBusy() && near(p, 68 * T + 16, 19 * T + 8, 62)) {
          G.flags.altarTouched = true;
        }
      },
      objective(G) {
        const f = G.flags, W = G.world; if (!f.platesDone) return 'Активируйте три плиты-переключателя (' + W.platesPressed + ' / ' + W.platesTotal + ')';
        if (!f.l3Altar) return 'Подойдите к алтарю в глубине храма и нажмите E';
        if (W.countChar('S') > 0) return 'Снимите печати Изумрудной Вспышкой (L) и войдите в дверь';
        return 'Войдите в дверь храма (E)';
      },
      onPlatePressed(pl, G) { BWC.Audio.sfx('checkpoint'); BWC.FX.ring(pl.x + 16, pl.y + 20, '#5ff2b4', 8, 50, 0.35, 4); },
      onInteract(G) {
        const p = G.player, f = G.flags; if (G.scriptBusy()) return false;
        if (!f.l3Altar && near(p, 68 * T + 16, 19 * T + 8, 70)) { G.runScript(S.L3_altar()); return true; }
        return false;
      },
      drawExtra(ctx, G) {
        const t = G.time, f = G.flags;
        // алтарный пьедестал
        BWC.Art.drawGlow(ctx, 'gold', 68 * T - 14, 18 * T - 20, 60, 0.35 + 0.12 * Math.sin(t * 2.5));
        ctx.save(); ctx.fillStyle = '#7a5623'; ctx.fillRect(68 * T - 2, 19 * T + 6, 36, 26); ctx.fillStyle = '#dab055'; ctx.fillRect(68 * T - 4, 19 * T + 2, 40, 6); ctx.fillStyle = '#513715'; ctx.fillRect(68 * T - 2, 20 * T - 6, 36, 6);
        ctx.fillStyle = '#ffd966'; ctx.fillRect(68 * T + 8, 19 * T + 10, 16, 4); ctx.restore();
        // подсказка над алтарём
        if (!f.l3Altar && near(G.player, 68 * T + 16, 19 * T + 8, 100) && !G.scriptBusy()) {
          ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#ffe6a8';
          ctx.strokeText('E — коснуться алтаря', 68 * T + 16, 17 * T + 4 + Math.sin(t * 4) * 2); ctx.fillText('E — коснуться алтаря', 68 * T + 16, 17 * T + 4 + Math.sin(t * 4) * 2); ctx.restore();
        }
      }
    });
  })();

  // ============================================================
  // УРОВЕНЬ 4. ДОМ-КРЕПОСТЬ СНЕЖКА И ХРУСТАЛЬНЫЙ ЗАЛ
  // ============================================================
  (function () {
    const b = GB(150, 48);
    b.rect(0, 0, 1, 48, '#'); b.rect(149, 0, 1, 48, '#'); b.rect(0, 46, 150, 2, '#');
    b.rect(1, 20, 64, 28, '#');                  // плато-утёс
    b.rect(24, 20, 3, 18, ' ');                  // колодец вниз
    b.rect(24, 38, 23, 8, ' ');                  // подземный зал с рунами
    b.rect(50, 16, 4, 4, '#');                   // помост Снежка для стрельбы
    b.plat(66, 21, 3); b.plat(70, 23, 3); b.plat(74, 25, 3);
    b.rect(66, 28, 83, 6, '#');                  // крыша пещеры
    b.rect(79, 28, 4, 6, ' ');                   // лаз в крыше
    b.rect(65, 28, 2, 20, '#');                  // левая стена зала
    b.rect(148, 28, 1, 20, '#');                 // правая стена зала
    // маркеры: плато
    b.put(4, 19, 'P'); b.put(8, 19, 'c'); b.put(46, 19, 'c'); b.put(60, 19, 'c');
    b.put(6, 19, 'B'); b.put(18, 19, 'B'); b.put(29, 19, 'B'); b.put(49, 19, 'B');
    // маркеры: пещера
    b.put(76, 45, 'c'); b.put(85, 40, 'm'); b.put(90, 38, 'f'); b.put(100, 45, 'x'); b.put(112, 40, 'f'); b.put(121, 45, 't'); b.put(128, 38, 'h');
    b.put(73, 45, 'B'); b.put(140, 45, 'B'); b.put(146, 45, 'B');
    b.put(144, 45, 'D');
    const RUNE_CELLS = [[27, 45], [35, 45], [43, 45]];
    const CRYSTAL_X = 106 * T + 16, FLOOR_Y = 20 * T;
    LEVELS.push({
      id: 4, name: 'Хрустальный Зал', chapter: 'Глава 5–6', theme: 'crystal', music: 'crystal',
      w: b.w, h: b.h, map: b.build(), player: 'mother', start: { x: 4 * T + 5, y: FLOOR_Y },
      intro: () => S.L4_intro(), outro: () => S.L4_outro(), allowSwap: false,
      hints: [
        { x1: 0, x2: 24 * T, text: 'Дом-Крепость Снежка: у зеркала — бой с тенью, на площадке — ловля стрел, в колодце — зал с рунами' },
        { x1: 24 * T, x2: 30 * T, text: 'Колодец ведёт в подземный зал с рунами. E — взаимодействие' },
        { x1: 30 * T, x2: 58 * T, text: 'Тренировки: E у зеркала · E у помоста Снежка · E у круга рун в подземном зале' },
        { x1: 58 * T, x2: 64 * T, text: 'Край утёса: звёзды и разговор со Снежком' },
        { x1: 64 * T, x2: 99999, text: 'Спуск в Хрустальный Зал: спрыгните в лаз и найдите кристалл (E)' }
      ],
      bossSpawn: { x: 44 * T, y: 12 * T },
      bossArena: { x1: 27 * T, x2: 62 * T, y1: 8 * T, y2: FLOOR_Y },
      altarEmerald: { x: 106 * T, y: 44 * T - 20 }, runeCells: RUNE_CELLS,
      doorOpen(G) { return !!G.flags.crystalDone; },
      onLoad(G) {
        this._echoStarted = false; this._crystalWave = false; this._mirrorHintT = 0;
      },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (G.scriptBusy() || G.bossActive) return;
        if (f.t1 && f.t2 && f.t3 && !f.echoDead && !this._echoStarted) {
          if (p.cx > 36 * T && p.cx < 49 * T && Math.abs(p.cy - (FLOOR_Y - 20)) < 220) { this._echoStarted = true; G.runScript(S.L4_echo()); return; }
        }
        if (f.echoDead && !f.romance && p.cx > 59 * T && p.cx < 64.5 * T && Math.abs(p.cy - (FLOOR_Y - 20)) < 200) { G.runScript(S.L4_romance()); return; }
      },
      objective(G) {
        const f = G.flags; if (G.train) { if (G.train.type === 'clone') return 'Победите своё отражение в магическом зеркале!'; if (G.train.type === 'bolts') return 'Уклоняйтесь от арбалетных стрел Снежка!'; if (G.train.type === 'runes') return 'Зажгите три руны Изумрудной Вспышкой (L)!'; if (G.train.type === 'crystal') return 'Отбейте теней Техно-Кота!'; }
        if (G.boss) return 'Победите: ' + G.boss.name;
        if (f.crystalDone) return 'Войдите в дверь Хрустального Зала (E)';
        if (f.romance) return 'Спуститесь в пещеру и коснитесь сиреневого кристалла (E)';
        if (f.echoDead) return 'Отдохните на краю утёса (правый край плато)';
        if (f.t1 && f.t2 && f.t3) return 'Все тренировки пройдены — вернитесь во двор крепости';
        return 'Тренировки: ' + (f.t1 ? '✓' : '○') + ' бой с тенью (зеркало) · ' + (f.t2 ? '✓' : '○') + ' ловля стрел (помост) · ' + (f.t3 ? '✓' : '○') + ' тайная магия (подземный зал)';
      },
      onInteract(G) {
        const p = G.player, f = G.flags; if (G.scriptBusy() || G.bossActive || G.train) return false;
        // зеркало
        if (!f.t1 && near(p, 34 * T + 16, FLOOR_Y - 44, 76)) { G.runScript(S.L4_t1_start()); return true; }
        // помост Снежка (ловля стрел) — зона у подножия помоста
        if (!f.t2 && near(p, 50 * T, FLOOR_Y - 24, 118) && p.y > 16 * T) { G.runScript(S.L4_t2_start()); return true; }
        // круг рун в подземном зале
        if (!f.t3 && p.cy > 38 * T && p.cx > 24 * T && p.cx < 47 * T && near(p, 37 * T + 16, 46 * T - 20, 110)) { G.runScript(S.L4_t3_start()); return true; }
        // кристалл в Хрустальном Зале
        if (f.romance && !f.crystalDone && near(p, CRYSTAL_X, 46 * T - 44, 104)) {
          G.runScript(S.L4_crystal(), () => { if (!G.flags.crystalDone) G.runScript(S.L4_crystal_fight()); });
          return true;
        }
        return false;
      },
      onBossDefeated(G, boss) { if (boss.type === 'echo' && !G.flags.echoDead) G.runScript(S.L4_echo_done()); },
      drawExtra(ctx, G) {
        const t = G.time, f = G.flags, A = BWC.Art;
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
        if (!f.t1 && near(G.player, mx, FLOOR_Y - 40, 110) && !G.scriptBusy() && !G.bossActive) {
          ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#ffe6a8';
          ctx.strokeText(f.t1 ? 'Тренировка пройдена' : 'E — бой с тенью', mx, my - 14 + Math.sin(t * 4) * 2); ctx.fillText(f.t1 ? 'Тренировка пройдена' : 'E — бой с тенью', mx, my - 14 + Math.sin(t * 4) * 2); ctx.restore();
        }
        // ---------- СНЕЖОК НА ПОМОСТЕ ----------
        const snowX = 52 * T + 16, snowY = 16 * T;
        const isBolts = G.train && G.train.type === 'bolts';
        if (isBolts || f.t2) {
          const spr = A.SPR.snow.idle[Math.floor(t * 1.2) % 2];
          ctx.save(); ctx.translate(snowX, 0); ctx.scale(-1, 1); ctx.drawImage(spr, -32, snowY - 62, 64, 64); ctx.restore();
          if (!G.scriptBusy() && near(G.player, 50 * T, FLOOR_Y - 24, 118) && G.player.y > 16 * T && !f.t2) {
            ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#a9d8ff';
            ctx.strokeText('E — ловля стрел', snowX, snowY - 74 + Math.sin(t * 4) * 2); ctx.fillText('E — ловля стрел', snowX, snowY - 74 + Math.sin(t * 4) * 2); ctx.restore();
          }
        } else if (!f.t2 && near(G.player, 50 * T, FLOOR_Y - 24, 118) && G.player.y > 16 * T && !G.scriptBusy()) {
          ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#a9d8ff';
          ctx.strokeText('E — ловля стрел', snowX, FLOOR_Y - 150 + Math.sin(t * 4) * 2); ctx.fillText('E — ловля стрел', snowX, FLOOR_Y - 150 + Math.sin(t * 4) * 2); ctx.restore();
        }
        // ---------- КРУГ РУН В ПОДЗЕМНОМ ЗАЛЕ ----------
        if (!f.t3) {
          const rx = 37 * T, ry = 45 * T + 16;
          const hasSeals = G.world.grid[45][27] === 'S' || G.world.grid[45][35] === 'S' || G.world.grid[45][43] === 'S';
          ctx.drawImage(A.SPR.rune[hasSeals ? 1 : 0], rx, ry);
          A.drawGlow(ctx, hasSeals ? 'green' : 'gold', rx - 12, ry - 8, 40, 0.35 + 0.15 * Math.sin(t * 3));
          for (const c of RUNE_CELLS) if (G.world.grid[c[1]][c[0]] === 'S') A.drawGlow(ctx, 'green', c[0] * T - 8, c[1] * T - 2, 34, 0.5 + 0.2 * Math.sin(t * 5));
          if (near(G.player, rx + 16, ry + 8, 100) && !G.scriptBusy() && !G.train) {
            ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#ffe6a8';
            ctx.strokeText('E — тайная магия', rx + 16, ry - 16 + Math.sin(t * 4) * 2); ctx.fillText('E — тайная магия', rx + 16, ry - 16 + Math.sin(t * 4) * 2); ctx.restore();
          }
        }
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
        if (!f.crystalDone && f.romance && near(G.player, CRYSTAL_X, cy - 40, 120) && !G.scriptBusy() && !G.train) {
          ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#e3d0ff';
          ctx.strokeText('E — активировать кристалл', CRYSTAL_X, cy - 166 + Math.sin(t * 4) * 2); ctx.fillText('E — активировать кристалл', CRYSTAL_X, cy - 166 + Math.sin(t * 4) * 2); ctx.restore();
        }
      }
    });
  })();

  // ============================================================
  // УРОВЕНЬ 5. НОЧНАЯ ДЕРЕВНЯ
  // ============================================================
  (function () {
    const b = GB(150, 26);
    b.rect(0, 0, 1, 26, '#'); b.rect(149, 0, 1, 26, '#');
    b.ground(1, 148, 20);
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
    b.put(95, 19, 'c'); b.put(99, 18, 'm');
    b.put(133, 18, 'E'); b.put(142, 19, 'D');
    b.put(7, 19, 'B'); b.put(19, 19, 'B'); b.put(29, 19, 'B'); b.put(44, 19, 'B'); b.put(61, 19, 'B'); b.put(75, 19, 'B'); b.put(88, 19, 'B'); b.put(106, 19, 'B'); b.put(124, 19, 'B'); b.put(138, 19, 'B');
    const GATE = []; for (let y = 6; y <= 19; y++) GATE.push([94, y]);
    const HOUSE_X = 80 * T + 16;
    const WHISPERS = ['…Бу-у-уся…', '…он идёт за тобой…', '…она — твоё будущее…', '…не отпускай её…', '…Луттиана помнит…', '…дыра в мироздании…', '…семь изумрудов…', '…мама?..'];
    LEVELS.push({
      id: 5, name: 'Ночная Деревня', chapter: 'Глава 7', theme: 'night', music: 'night',
      w: b.w, h: b.h, map: b.build(), player: 'mother', start: { x: 3 * T + 5, y: 20 * T }, allowSwap: false, hasStealth: true,
      intro: (G) => [...S.L5_intro(), ...S.L5_intro_hint()], outro: () => S.L5_outro(),
      hints: [
        { x1: 0, x2: 99999, text: 'Прячьтесь в тенях (тёмные зоны): теневые враги не видят вас, пока вы в тени' }
      ],
      bossSpawn: { x: 114 * T, y: 20 * T }, bossArena: { x1: 97 * T, x2: 131 * T, y1: 8 * T, y2: 20 * T },
      doorOpen(G) { return !!G.flags.murkaDead; },
      onLoad(G) { this._gateOpen = !!G.flags.shamanMet; if (this._gateOpen) for (const c of GATE) G.world.setTile(c[0], c[1], ' '); },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (f.shamanMet && !this._gateOpen) { this._gateOpen = true; for (const c of GATE) G.world.setTile(c[0], c[1], ' '); BWC.Audio.sfx('seal'); BWC.FX.ring(94 * T + 16, 14 * T, '#8fa8ff', 20, 150, 0.5, 6); G.shake(8); }
        if (G.scriptBusy() || G.bossActive) return;
        if (!f.murkaWhisper && p.cx > 65 * T && p.cx < 70 * T) { G.runScript(S.L5_murka()); return; }
        if (f.shamanMet && !f.murkaDead && p.cx > 99 * T && p.cx < 131 * T && p.y > 10 * T) { G.runScript(S.L5_bossIntro()); return; }
        if (!f.murkaDead) G.objective = !f.murkaWhisper ? 'Проберитесь через деревню, прячась в тенях' : (!f.shamanMet ? 'Найдите дом Шаманки (E)' : 'Победите Мурку-Тень за воротами');
        else G.objective = 'Возьмите изумруд и войдите в дверь';
      },
      onInteract(G) {
        const p = G.player, f = G.flags; if (G.scriptBusy() || G.bossActive) return false;
        if (!f.shamanMet && near(p, HOUSE_X, 19 * T + 8, 80)) { G.runScript(S.L5_shaman()); return true; }
        return false;
      },
      onBossDefeated(G, boss) { if (boss.type === 'murka' && !G.flags.murkaDead) G.runScript(S.L5_bossAfter()); },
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
        house(2060, 150, 120, '#7a2a3a', true, 7); house(3050, 190, 160, '#4a2a7a', true, 8); house(3500, 150, 110, '#6a2a4a', true, 9);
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
        if (!G.flags.shamanMet && near(G.player, hx, gy - 24, 110) && !G.scriptBusy()) {
          ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#ffe6a8';
          ctx.strokeText('E — войти к Шаманке', hx, gy - 76 + Math.sin(t * 4) * 2); ctx.fillText('E — войти к Шаманке', hx, gy - 76 + Math.sin(t * 4) * 2); ctx.restore();
        }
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
      intro: () => S.L6_intro(), outro: () => S.L6_outro(),
      hints: [
        { x1: 0, x2: 99999, text: 'E — слушать шёпчущие камни · Ищите поляну Лунных Трав в глубине долины' }
      ],
      altarEmerald: { x: 122 * T, y: 23 * T - 22 },
      doorOpen(G) { return !!G.flags.farewell; },
      onLoad(G) { this._ambush = !!G.flags.ambushDone; this._whisperCd = 0; },
      tick(G, dt) {
        const p = G.player, f = G.flags;
        if (this._whisperCd > 0) this._whisperCd -= dt;
        if (G.scriptBusy()) return;
        if (!this._ambush && p.cx > 76 * T && p.cx < 84 * T) { this._ambush = true; G.flags.ambushDone = true; G.runScript(S.L6_ambush()); return; }
        if (!f.farewell) G.objective = 'Найдите Лунные Травы на поляне среди синих грибов';
        else G.objective = 'Возьмите изумруд и войдите в дверь';
      },
      onInteract(G) {
        const p = G.player, f = G.flags; if (G.scriptBusy()) return false;
        // шёпчущие камни
        for (let i = 0; i < G.world.specials.r.length; i++) {
          const r = G.world.specials.r[i];
          if (near(p, r.x + 16, r.y + 16, 58)) { if (this._whisperCd > 0) return true; this._whisperCd = 0.5; G.whisper(WHISPER_LINES[(i + Math.floor(G.time)) % WHISPER_LINES.length]); BWC.Audio.sfx('whisper'); return true; }
        }
        // поляна Лунных Трав
        if (!f.farewell && near(p, HERB.x, HERB.y - 24, 78)) {
          const steps = [...S.L6_echo(), ...S.L6_farewell(), H.act(G2 => G2.giveEmeraldAtAltar())];
          G.runScript(steps); return true;
        }
        return false;
      },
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
          if (near(G.player, HERB.x, HERB.y - 24, 110) && !G.scriptBusy()) {
            ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#cfe6ff';
            ctx.strokeText('E — сорвать Лунную Траву', HERB.x, HERB.y - 98 + Math.sin(t * 4) * 2); ctx.fillText('E — сорвать Лунную Траву', HERB.x, HERB.y - 98 + Math.sin(t * 4) * 2); ctx.restore();
          }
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
      intro: () => S.L7_intro(), outro: null,
      allowSwap: true, needMotherJoin: true,
      hints: [
        { x1: 0, x2: 11 * T, text: 'Дочь: магия взгляда (L) — самонаводящийся снаряд, взламывает коды Техно-Кота' },
        { x1: 11 * T, x2: 31 * T, text: 'Идите вперёд навстречу матери' },
        { x1: 31 * T, x2: 110 * T, text: 'Tab — смена персонажа: мать снимает печати Вспышкой (L), дочь взламывает коды взглядом (L)' },
        { x1: 110 * T, x2: 99999, text: 'E — войти в Святилище Лунных Котов' }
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
      onInteract(G) {
        const p = G.player, f = G.flags; if (G.scriptBusy()) return false;
        if (!f.awakened && near(p, ALTAR_X, FLOOR_Y - 30, 92)) { G.runScript([...S.L7_awake(), ...S.L7_fusion()]); return true; }
        return false;
      },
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
        if (!f.awakened && near(G.player, ALTAR_X, FLOOR_Y - 30, 130) && !G.scriptBusy()) {
          ctx.save(); ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.85)'; ctx.fillStyle = '#d6fcff';
          ctx.strokeText('E — войти в Святилище Лунных Котов', ALTAR_X, FLOOR_Y - 160 + Math.sin(t * 4) * 2); ctx.fillText('E — войти в Святилище Лунных Котов', ALTAR_X, FLOOR_Y - 160 + Math.sin(t * 4) * 2); ctx.restore();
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
      onInteract(G) { return false; },
      onBossDefeated(G, boss) { },
      drawExtra(ctx, G) {
        const t = G.time, A = BWC.Art, boss = G.bossByType && G.bossByType('lion');
        const ph = boss ? boss.phase : 1;
        A.drawGlow(ctx, ph === 3 ? 'red' : 'purple', 640, 250, 260, 0.22 + 0.07 * Math.sin(t * 1.8));
        A.drawGlow(ctx, 'red', 640, 250, 36 + 6 * Math.sin(t * 3), 0.5);
      }
    });
  })();

  BWC.Levels.byId = function (id) { return LEVELS.find(l => l.id === id) || null; };
})();
