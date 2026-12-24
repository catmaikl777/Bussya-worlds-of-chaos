(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};

  BWC.CFG = {
    VIEW_W: 1280, VIEW_H: 720, TILE: 32, STEP: 1 / 60,
    SAVE_KEY: 'bousya_worlds_of_chaos_save_v1',
    GRAVITY: 1750, MAX_FALL: 820,
    COYOTE: 0.1, JUMP_BUFFER: 0.12, WALL_LOCK: 0.10,
    WALL_GRACE: 0.13, WALL_REPEAT: 0.29, WALL_RISE: 635, WALL_KICK: 104,
    PLAYER: {
      mother: {
        name: 'Буся', speed: 236, accel: 2300, airAccel: 1650, decel: 2600, airDecel: 700,
        jumpVel: -600, doubleJumpVel: -540, wallJumpX: 330, wallJumpY: -560, wallSlide: 130,
        dashSpeed: 470, dashTime: 0.12, dashCd: 0.9, eDashSpeed: 600, eDashTime: 0.17, eDashCd: 0.42, eDashCost: 18,
        hp: 6, mana: 100, regen: 7, spriteW: 64, spriteH: 64, hitW: 20, hitH: 34,
        atkDmg: [2, 2, 4], atkTime: 0.25, atkActive: [0.04, 0.15], atkCd: 0.07, comboReset: 0.55, atkBox: [48, 40], atkLunge: 110
      },
      daughter: {
        name: 'Буся-младшая', speed: 292, accel: 3100, airAccel: 2200, decel: 3200, airDecel: 900,
        jumpVel: -585, doubleJumpVel: -520, wallJumpX: 360, wallJumpY: -550, wallSlide: 120,
        dashSpeed: 520, dashTime: 0.13, dashCd: 0.7, eDashSpeed: 660, eDashTime: 0.16, eDashCd: 0.42, eDashCost: 16,
        hp: 4, mana: 100, regen: 7, spriteW: 48, spriteH: 48, hitW: 16, hitH: 26,
        atkDmg: [1, 1, 2], atkTime: 0.2, atkActive: [0.03, 0.12], atkCd: 0.06, comboReset: 0.45, atkBox: [42, 34], atkLunge: 130
      },
      koto: {
        name: 'Котородица', speed: 310, accel: 2400, airAccel: 2400, decel: 2400, airDecel: 900,
        jumpVel: -560, doubleJumpVel: -520, wallJumpX: 330, wallJumpY: -540, wallSlide: 130,
        dashSpeed: 620, dashTime: 0.16, dashCd: 0.5, eDashSpeed: 700, eDashTime: 0.18, eDashCd: 0.4, eDashCost: 14,
        hp: 8, mana: 140, regen: 20, spriteW: 128, spriteH: 128, hitW: 36, hitH: 50,
        atkDmg: [2, 2, 3], atkTime: 0.22, atkActive: [0.03, 0.13], atkCd: 0.08, comboReset: 0.5, atkBox: [54, 44], atkLunge: 80
      }
    },
    ABILITIES: {
      vision:      { name: 'Изумрудное Зрение', desc: 'Скрытые платформы и секреты становятся видимыми. Клавиша V / Q.' },
      doubleJump:  { name: 'Двойной прыжок', desc: 'Прыжок в воздухе ещё раз. Пробел / Z.' },
      flash:       { name: 'Изумрудная Вспышка', desc: 'Взрыв по площади за ману. Снимает печати. Клавиша L.' },
      emeraldDash: { name: 'Изумрудный Рывок', desc: 'Неуязвимый рывок сквозь врагов за ману. Наносит урон. Клавиша K / C.' },
      gaze:        { name: 'Магия взгляда', desc: 'Самонаводящийся снаряд. Взламывает коды. Клавиша L.' },
      swap:        { name: 'Смена персонажей', desc: 'Переключение между Бусей-матерью и дочерью. Клавиша Tab.' },
      flight:      { name: 'Полёт Котородицы', desc: 'Свободный полёт в восьми направлениях и лучи. Финал.' }
    },
    COSTS: { flash: 30, flashCd: 0.75, flashRadius: 170, gaze: 16, gazeCd: 0.55, ray: 10, rayCd: 0.4 },
    BOSSES: {
      beast:  { name: 'Зелёное Чудище', hp: 36, w: 58, h: 74 },
      echo:   { name: 'Эхо Льва666', hp: 46, w: 92, h: 92 },
      murka:  { name: 'Мурка-Тень', hp: 60, w: 40, h: 52 },
      lion:   { name: 'Лев666 — Ядро Пустоты', hp: 100, w: 150, h: 150 }
    },
    NAMES: {
      mother: 'Буся', daughter: 'Буся-младшая', koto: 'Котородица', snow: 'Снежок', ugol: 'Мастер Уголёк',
      murz: 'Мурз', michael: 'Майкл', shaman: 'Шаманка Лунных Котов', murka: 'Мурка-Тень', lion: 'Лев666',
      narr: '', voice: 'Голос', shard: 'Древний голос'
    },
    WHO_CLASS: { mother: 'mother', daughter: 'daughter', koto: 'koto', snow: 'snow', ugol: 'ugol', murz: 'murz', michael: 'michael', shaman: 'shaman', murka: 'murka', lion: 'lion', narr: 'narr', voice: 'narr', shard: 'narr' }
  };

  BWC.U = {
    clamp(v, a, b) { return v < a ? a : (v > b ? b : v); },
    lerp(a, b, t) { return a + (b - a) * t; },
    approach(v, t, d) { return v < t ? Math.min(v + d, t) : Math.max(v - d, t); },
    sign(v) { return v > 0 ? 1 : (v < 0 ? -1 : 0); },
    rand(a, b) { return a + Math.random() * (b - a); },
    irand(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    dist(x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); },
    aabb(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; },
    circRect(cx, cy, r, rc) { const nx = BWC.U.clamp(cx, rc.x, rc.x + rc.w), ny = BWC.U.clamp(cy, rc.y, rc.y + rc.h); const dx = cx - nx, dy = cy - ny; return dx * dx + dy * dy <= r * r; },
    rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; },
    hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
    fmtTime(s) { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  };
})();
