(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const H = BWC.U.hash, U = BWC.U;
  let ctxArg = null;

  function spr(name, frame, x, y, w, h, flip, alpha) {
    const S = BWC.Art.SPR; let arr = S[name]; if (!arr) return;
    if (arr instanceof HTMLCanvasElement) arr = [arr];
    else if (!Array.isArray(arr)) { if (arr.idle) arr = arr.idle; else arr = arr[Object.keys(arr)[0]]; }
    const f = arr[Math.floor(Math.abs(frame)) % arr.length]; if (!f) return;
    const A = BWC.Art;
    if (this.ctx === undefined || this.ctx === null) this.ctx = ctxArg;
    this.ctx.save(); this.ctx.globalAlpha *= alpha === undefined ? 1 : alpha;
    const sw = w || f.width, sh = h || f.height, dx = Math.round(x - sw / 2), dy = Math.round(y - sh);
    if (flip) { this.ctx.translate(dx + sw, 0); this.ctx.scale(-1, 1); this.ctx.drawImage(f, 0, dy, sw, sh); } else this.ctx.drawImage(f, dx, dy, sw, sh);
    this.ctx.restore();
  }
  function ground(c, y, top, bot, seed) {
    c.fillStyle = top; c.fillRect(0, y, 1280, 720 - y);
    for (let i = 0; i < 60; i++) { const x = (H(i, seed || 1) * 1280) | 0, yy = y + 6 + ((H(i, (seed || 1) + 1) * (720 - y - 10)) | 0); c.fillStyle = i % 2 ? bot : top; c.fillRect(x, yy, 4 + (i % 5) * 3, 3); }
    c.fillStyle = bot; c.fillRect(0, y - 5, 1280, 6);
  }
  function starsBG(c, t, col) {
    c.fillStyle = '#05030e'; c.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 150; i++) { const x = H(i, 1) * 1280, y = H(i, 2) * 720, tw = 0.5 + 0.5 * Math.sin(t * (1 + H(i, 3) * 3) + i); c.fillStyle = col || '#cfe0ff'; c.globalAlpha = 0.25 + 0.65 * (1 - tw); const s = H(i, 4) > 0.88 ? 3 : 2; c.fillRect(x | 0, y | 0, s, s); }
    c.globalAlpha = 1;
  }
  function nebula(c, t) {
    BWC.Art.drawGlow(c, 'purple', 240 - 300, 200 - 300, 320 + Math.sin(t * 0.4) * 20, 0.3);
    BWC.Art.drawGlow(c, 'blue', 980 - 300, 460 - 300, 320 + Math.cos(t * 0.5) * 20, 0.26);
    BWC.Art.drawGlow(c, 'green', 600 - 220, 620 - 220, 220, 0.16);
  }
  function txt(c, s, x, y, size, color, align, font) { c.save(); c.font = (font || 'bold ' + size + 'px Georgia, "Times New Roman", serif'); c.textAlign = align || 'center'; c.lineWidth = Math.max(3, size / 7); c.strokeStyle = 'rgba(8,4,20,.9)'; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y); c.restore(); }

  const SC = BWC.Scenes = {
    // ---------- КОСМОС / ПРОЛОГ ----------
    cosmos(ctx, t) {
      starsBG(ctx, t); nebula(ctx, t);
      const k = Math.min(1, t / 12);
      // расширяющаяся точка
      for (let i = 0; i < 5; i++) { const r = 30 + k * 400 + i * 14 + Math.sin(t * 2 + i) * 6; ctx.strokeStyle = 'rgba(170,140,255,' + (0.18 - i * 0.03) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(640, 300, r, 0, 7); ctx.stroke(); }
      BWC.Art.drawGlow(ctx, 'white', 640 - 70, 300 - 70, 70 + k * 40, 0.9);
      BWC.Art.drawGlow(ctx, 'purple', 640 - 180, 300 - 180, 180, 0.35);
      // Буся — светлая материя (слева)
      const bx = 400 + Math.sin(t * 0.8) * 20, by = 280 + Math.cos(t * 0.7) * 16;
      BWC.Art.drawGlow(ctx, 'green', bx - 150, by - 150, 150, 0.5);
      const ecols = ['#d9ffe9', '#5ff0a0', '#2fa877', '#176b4a'];
      for (let i = 0; i < 7; i++) { const a = t * 0.9 + i * Math.PI * 2 / 7; const ex = bx + Math.cos(a) * 96, ey = by + Math.sin(a) * 60; const sr = 12 + (i % 2); ctx.save(); ctx.fillStyle = ecols[i % 4]; ctx.beginPath(); ctx.moveTo(ex, ey - sr); ctx.lineTo(ex + sr * 0.8, ey); ctx.lineTo(ex, ey + sr); ctx.lineTo(ex - sr * 0.8, ey); ctx.closePath(); ctx.fill(); ctx.restore(); }
      spr.call(this, 'mother', t * 2, bx, by + 40, 96, 96, false, 0.95);
      // Лев666 — тёмная материя (справа)
      const lx = 900 + Math.sin(t * 0.6 + 1) * 20, ly = 290 + Math.cos(t * 0.9) * 16;
      BWC.Art.drawGlow(ctx, 'purple', lx - 170, ly - 170, 170, 0.55); BWC.Art.drawGlow(ctx, 'red', lx - 60, ly - 20, 60, 0.55 + 0.2 * Math.sin(t * 3));
      for (let i = 0; i < 12; i++) { const a = i * 0.9 + t * 0.4, r = 90 + (i % 3) * 24; ctx.fillStyle = i % 2 ? '#2a1345' : '#3d1f5c'; ctx.beginPath(); ctx.ellipse(lx + Math.cos(a) * r, ly + Math.sin(a) * r * 0.7, 26, 20, a, 0, 7); ctx.fill(); }
      spr.call(this, 'lion', 0, lx, ly + 70, 210, 210, false, 1);
      // встречная стрела конфликта
      if (Math.sin(t * 1.4) > -0.2) { ctx.strokeStyle = 'rgba(255,220,120,.5)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(bx + 110, by); ctx.lineTo(lx - 110, ly); ctx.stroke(); ctx.setLineDash([]); }
      txt(ctx, 'Буся', bx, by + 150, 24, '#a9ffd6'); txt(ctx, 'Лев666', lx, ly + 170, 24, '#ff8fa0');
    },
    // ---------- ВИДЕНИЕ БУДУЩЕГО ----------
    vision1(ctx, t) {
      const p = t * 0.5; starsBG(ctx, t, '#d8c8ff'); nebula(ctx, t);
      ctx.fillStyle = 'rgba(30,10,40,.55)'; ctx.fillRect(0, 520, 1280, 200); ground(ctx, 560, '#2a1838', '#1a0f28', 3);
      // Котородица-мать
      BWC.Art.drawGlow(ctx, 'green', 360 - 190, 250 - 190, 190, 0.5 + 0.08 * Math.sin(t * 2)); spr.call(this, 'koto', t * 4, 360, 400, 260, 260, false, 1);
      // дочь с семью изумрудами
      BWC.Art.drawGlow(ctx, 'cyan', 640 - 70, 500 - 70, 70, 0.45 + 0.1 * Math.sin(t * 3)); spr.call(this, 'daughter', t * 6, 640, 580, 110, 110, false, 1);
      for (let i = 0; i < 7; i++) { const a = p * 2 + i * Math.PI * 2 / 7, ex = 640 + Math.cos(a) * 62, ey = 512 + Math.sin(a) * 22; BWC.Art.drawGlow(ctx, 'green', ex - 12, ey - 12, 14, 0.8); ctx.drawImage(BWC.Art.SPR.emerald[i % 5], ex - 12, ey - 12, 24, 24); }
      // Уголёк в доспехах генерала с мечом из света
      ctx.save(); ctx.fillStyle = '#4a3a7a'; ctx.fillRect(850, 470, 60, 62); ctx.fillStyle = '#8a7ac0'; ctx.fillRect(850, 470, 60, 10); ctx.fillStyle = '#ffd76a'; ctx.fillRect(872, 482, 16, 14); ctx.fillStyle = '#3ff2b4'; ctx.fillRect(877, 486, 6, 6);
      spr.call(this, 'ugol', t * 3, 880, 528, 116, 116, false, 1);
      BWC.Art.drawGlow(ctx, 'gold', 950 - 26, 400 - 26, 30, 0.8 + 0.15 * Math.sin(t * 4)); ctx.save(); ctx.translate(950, 420); ctx.rotate(0.32 + Math.sin(t * 2) * 0.03); ctx.fillStyle = '#fff6cf'; ctx.fillRect(-4, -96, 8, 116); ctx.fillStyle = '#ffd76a'; ctx.fillRect(-13, 16, 26, 6); ctx.fillStyle = '#c9a24a'; ctx.fillRect(-3, 22, 6, 14); ctx.restore();
      for (let i = 0; i < 5; i++) { const a = t * 2.2 + i * 1.26; BWC.Art.drawGlow(ctx, 'gold', 950 + Math.cos(a) * 26 - 10, 380 + Math.sin(a) * 16 - 10, 12, 0.5); }
      ctx.restore();
      // Лев на фоне + Мурка-киборг
      ctx.save(); ctx.globalAlpha = 0.92; spr.call(this, 'lion', 0, 1070, 470, 360, 360, false, 0.9); ctx.restore();
      spr.call(this, 'murka', t * 3, 890, 520, 86, 86, true, 1);
      ctx.fillStyle = 'rgba(5,3,14,' + (0.25 + 0.12 * Math.sin(t * 5)) + ')'; ctx.fillRect(0, 0, 1280, 720);
    },
    // ---------- ХРУСТАЛЬНЫЙ ЗАЛ ----------
    crystal(ctx, t) {
      c_bg(ctx); nebula(ctx, t);
      ground(ctx, 590, '#3d2f78', '#2a1f56', 5);
      for (let i = 0; i < 9; i++) { const x = 70 + i * 150, h = 140 + (i % 3) * 60; ctx.fillStyle = '#4b36a0'; ctx.beginPath(); ctx.moveTo(x, 590); ctx.lineTo(x + 30, 590 - h); ctx.lineTo(x + 60, 590); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#6a4fd0'; ctx.beginPath(); ctx.moveTo(x + 30, 590 - h); ctx.lineTo(x + 60, 590); ctx.lineTo(x + 42, 590); ctx.closePath(); ctx.fill(); }
      // кристалл на пьедестале
      const cx = 640, cy = 470, pulse = 0.5 + 0.3 * Math.sin(t * 3);
      BWC.Art.drawGlow(ctx, 'purple', cx - 160, cy - 200, 160 + pulse * 30, 0.6);
      ctx.fillStyle = '#2a1f52'; ctx.fillRect(cx - 80, 560, 160, 30); ctx.fillStyle = '#584795'; ctx.fillRect(cx - 66, 548, 132, 12);
      ctx.fillStyle = '#8a5cff'; ctx.beginPath(); ctx.moveTo(cx, 330); ctx.lineTo(cx + 52, 450); ctx.lineTo(cx + 28, 548); ctx.lineTo(cx - 28, 548); ctx.lineTo(cx - 52, 450); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9a8ff'; ctx.beginPath(); ctx.moveTo(cx, 330); ctx.lineTo(cx + 52, 450); ctx.lineTo(cx + 6, 470); ctx.closePath(); ctx.fill();
      // Бусся и Снежок
      spr.call(this, 'mother', t * 2, 330, 590, 128, 128, false, 1); spr.call(this, 'snow', t * 2, 880, 592, 112, 112, true, 1);
      // голограммы
      if (t > 1.5) { const a = Math.min(1, (t - 1.5) * 1.5) * (0.75 + 0.15 * Math.sin(t * 8)); ctx.save(); ctx.globalAlpha = a; BWC.Art.drawGlow(ctx, 'cyan', 470 - 70, 330 - 70, 70, 0.4); BWC.Art.drawGlow(ctx, 'cyan', 810 - 70, 330 - 70, 70, 0.4); spr.call(this, 'murz', t * 3, 470, 380, 96, 96, false, 1); spr.call(this, 'michael', t * 3, 810, 380, 96, 96, true, 1); ctx.restore(); }
    },
    // ---------- ПЕРВАЯ ТРАНСФОРМАЦИЯ ----------
    transform(ctx, t) {
      starsBG(ctx, t, '#d8f8ff'); nebula(ctx, t);
      ground(ctx, 600, '#2a1f56', '#1c1440', 7);
      const cx = 640, cy = 380;
      // три вспышки
      const flashes = [0.5, 2.0, 3.5], cols = ['white', 'cyan', 'green'];
      let k = 0; for (const f of flashes) if (t > f) k++;
      let fl = 0; for (let i = 0; i < 3; i++) { const d = t - flashes[i]; if (d > 0 && d < 0.9) fl = Math.max(fl, 1 - d / 0.9); }
      BWC.Art.drawGlow(ctx, 'green', cx - 200, cy - 200, 200, 0.3 + k * 0.1);
      if (k >= 1) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t, r = 150 + Math.sin(t * 4 + i) * 20; BWC.Art.drawGlow(ctx, 'white', cx + Math.cos(a) * r - 24, cy + Math.sin(a) * r * 0.8 - 24, 26, 0.45); }
      if (k >= 2) { BWC.Art.drawGlow(ctx, 'cyan', cx - 240, cy - 150, 220, 0.32); for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, x = cx + s * (90 + i * 11), y = cy - 40 - i * 12 + Math.sin(t * 5 + i) * 6; ctx.fillStyle = 'rgba(220,245,255,.65)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 40, y + 16); ctx.lineTo(x + s * 8, y + 22); ctx.closePath(); ctx.fill(); } }
      const frame = Math.floor(t * 5) % 2;
      spr.call(this, 'koto', frame, cx, cy + 200, k >= 3 ? 330 : 270, k >= 3 ? 330 : 270, false, 1);
      if (k >= 3) { BWC.Art.drawGlow(ctx, 'green', cx - 30, cy - 100, 40 + 10 * Math.sin(t * 6), 0.9); }
      if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (fl * 0.75) + ')'; ctx.fillRect(0, 0, 1280, 720); }
      if (t < 0.5) { ctx.fillStyle = 'rgba(5,3,14,' + Math.max(0, 1 - t * 2) + ')'; ctx.fillRect(0, 0, 1280, 720); }
    },
    // ---------- РОЖДЕНИЕ ----------
    birth(ctx, t) {
      // ночь и тройное затмение
      ctx.fillStyle = '#060a20'; ctx.fillRect(0, 0, 1280, 720);
      for (let i = 0; i < 110; i++) { const x = H(i, 1) * 1280, y = H(i, 2) * 480; ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * (1 + H(i, 3) * 2) + i)); ctx.fillStyle = i % 4 ? '#cfe0ff' : '#ffe9b0'; ctx.fillRect(x | 0, y | 0, 2, 2); }
      ctx.globalAlpha = 1;
      // три луны-затмения
      for (let i = 0; i < 3; i++) { const x = 420 + i * 220, y = 150 - (i === 1 ? 40 : 0), r = i === 1 ? 78 : 58; BWC.Art.drawGlow(ctx, 'white', x - r * 2.2, y - r * 2.2, r * 2.4, 0.3); ctx.fillStyle = '#e9ecff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#1a1f44'; ctx.beginPath(); ctx.arc(x + r * 0.22, y - r * 0.08, r * 0.92, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,215,106,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 7); ctx.stroke(); }
      ground(ctx, 580, '#1b2450', '#121a3c', 9);
      // домик-треугольная крыша на фоне
      ctx.fillStyle = '#232e63'; ctx.fillRect(200, 430, 220, 150); ctx.fillStyle = '#7a2a3a'; ctx.beginPath(); ctx.moveTo(180, 430); ctx.lineTo(310, 340); ctx.lineTo(440, 430); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffc857'; ctx.fillRect(280, 470, 34, 40); BWC.Art.drawGlow(ctx, 'gold', 260, 440, 70, 0.3 + 0.1 * Math.sin(t * 4));
      // изумруды кружат над котёнком
      const cx = 700, cy = 532;
      for (let i = 0; i < 7; i++) { const a = t * 1.2 + i * Math.PI * 2 / 7, ex = cx + Math.cos(a) * 110, ey = 400 + Math.sin(a) * 34; BWC.Art.drawGlow(ctx, 'green', ex - 24, ey - 24, 28, 0.7 + 0.2 * Math.sin(t * 4 + i)); ctx.drawImage(BWC.Art.SPR.emerald[Math.floor(t * 6 + i) % 5], ex - 20, ey - 20, 40, 40); }
      // проекция взрослого облика с крыльями
      if (t > 2.2) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3); spr.call(this, 'koto', t * 4, cx, 400, 260, 260, false, 1); ctx.restore(); BWC.Art.drawGlow(ctx, 'white', cx - 150, 300 - 150, 160, 0.25); }
      // котёнок в колыбели
      ctx.fillStyle = '#5a3c22'; ctx.fillRect(cx - 70, 546, 140, 16); ctx.fillStyle = '#8a6136'; ctx.fillRect(cx - 70, 546, 140, 5); ctx.fillStyle = '#e9e3f5'; ctx.fillRect(cx - 56, 538, 112, 10);
      spr.call(this, 'daughter', t * 2, cx, 546, 86, 86, false, 1);
      BWC.Art.drawGlow(ctx, 'cyan', cx - 40, 480, 44, 0.4 + 0.15 * Math.sin(t * 3));
      // угли-имя
      ctx.save(); ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center'; for (let i = 0; i < 4; i++) { const ch = 'БУСЯ'[i]; const ox = 900 + i * 30, oy = 600; ctx.shadowColor = '#ff8b3a'; ctx.shadowBlur = 18; ctx.fillStyle = '#ffb347'; ctx.fillText(ch, ox, oy + Math.sin(t * 3 + i) * 2); } ctx.restore();
      for (let i = 0; i < 16; i++) { const x = 880 + H(i, 5) * 130, y = 600 + H(i, 6) * 16; BWC.Art.drawGlow(ctx, 'orange', x - 10, y - 24, 12 + 6 * Math.sin(t * 6 + i), 0.6); }
      // Снежок и мать
      spr.call(this, 'snow', t * 2, 240, 580, 112, 112, false, 1); spr.call(this, 'mother', t * 2, 1120, 580, 128, 128, true, 0.85);
      BWC.Art.drawGlow(ctx, 'white', 1300 - 70, 500 - 60, 70, 0.25 + 0.1 * Math.sin(t * 2));
    },
    // ---------- ШЁПОТ МУРКИ ----------
    murka_whisper(ctx, t) {
      ctx.fillStyle = '#0c1030'; ctx.fillRect(0, 0, 1280, 720);
      // дома деревни
      const house = (x, w, h, lit) => { ctx.fillStyle = '#182250'; ctx.fillRect(x, 600 - h, w, h); ctx.fillStyle = '#2a1a3a'; ctx.beginPath(); ctx.moveTo(x - 12, 600 - h); ctx.lineTo(x + w / 2, 600 - h - 50); ctx.lineTo(x + w + 12, 600 - h); ctx.closePath(); ctx.fill(); ctx.fillStyle = lit ? '#ffc857' : '#26305c'; ctx.fillRect(x + 20, 600 - h + 26, 22, 26); ctx.fillRect(x + w - 44, 600 - h + 26, 22, 26); if (lit) { BWC.Art.drawGlow(ctx, 'gold', x + 16, 600 - h + 12, 46, 0.3); BWC.Art.drawGlow(ctx, 'gold', x + w - 48, 600 - h + 12, 46, 0.3); } };
      house(90, 200, 170, true); house(420, 180, 140, true); house(860, 210, 180, true); ground(ctx, 620, '#141c44', '#0d1330', 11);
      // луна
      BWC.Art.drawGlow(ctx, 'white', 1060 - 100, 120 - 100, 110, 0.35); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(1060, 120, 56, 0, 7); ctx.fill();
      // тьма с боков
      const g1 = ctx.createLinearGradient(0, 0, 420, 0); g1.addColorStop(0, 'rgba(10,4,26,.92)'); g1.addColorStop(1, 'rgba(10,4,26,0)'); ctx.fillStyle = g1; ctx.fillRect(0, 0, 420, 720);
      // Мурка-тень слева
      const fx = Math.sin(t * 1.6) * 6;
      BWC.Art.drawGlow(ctx, 'magenta', 200 - 150, 380 - 150, 150, 0.35 + 0.12 * Math.sin(t * 4)); spr.call(this, 'murka', t * 3, 210 + fx, 560, 230, 230, false, 0.95);
      // Буся-мать справа
      spr.call(this, 'mother', t * 2, 1020, 620, 150, 150, true, 0.82); BWC.Art.drawGlow(ctx, 'white', 1020 - 80, 500 - 80, 84, 0.28 + 0.08 * Math.sin(t * 2));
      // шёпот
      ctx.save(); ctx.font = 'italic 26px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,120,220,' + (0.55 + 0.35 * Math.sin(t * 1.8)) + ')';
      for (let i = 0; i < 4; i++) { const x = 300 + i * 170, y = 140 + Math.sin(t * 1.2 + i) * 14 + i * 18; ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 2 + i * 1.3); ctx.fillText('ш-ш-ш…', x, y); } ctx.restore();
    },
    // ---------- ЭХО В ПУСТОТЕ ----------
    echo_void(ctx, t) {
      ctx.fillStyle = '#07051a'; ctx.fillRect(0, 0, 1280, 720);
      for (let i = 0; i < 70; i++) { const x = H(i, 1) * 1280, y = (H(i, 2) * 720 + t * (20 + H(i, 3) * 40)) % 720; ctx.fillStyle = 'rgba(160,150,255,.35)'; ctx.fillRect(x | 0, y | 0, 2, 2); }
      BWC.Art.drawGlow(ctx, 'purple', 640 - 300, 360 - 300, 320, 0.25 + 0.08 * Math.sin(t * 1.5));
      // зеркальные отражения
      for (let i = 0; i < 4; i++) { ctx.save(); ctx.globalAlpha = 0.12 + i * 0.04; const s = 1 - i * 0.12; spr.call(this, 'mother', t * 2, 640 - 70 - i * 64, 390, 128 * s, 128 * s, true, 1); spr.call(this, 'mother', t * 2, 640 + 70 + i * 64, 390, 128 * s, 128 * s, false, 1); ctx.restore(); }
      // две Буси лицом к лицу
      const bob = Math.sin(t * 2) * 6;
      spr.call(this, 'mother', t * 2, 560, 440 + bob, 160, 160, false, 0.95); BWC.Art.drawGlow(ctx, 'green', 560 - 80, 360 - 80, 84, 0.22 + 0.1 * Math.sin(t * 3));
      spr.call(this, 'mother', t * 2, 720, 440 - bob, 160, 160, true, 0.9); BWC.Art.drawGlow(ctx, 'purple', 720 - 80, 360 - 80, 84, 0.3 + 0.1 * Math.sin(t * 3));
      // тёмные трещины на фоне
      ctx.strokeStyle = 'rgba(120,80,200,.3)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = 80 + i * 100; ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 1.3 + t * 0.3) * 14); ctx.stroke(); }
    },
    // ---------- РАЗЛУКА ----------
    farewell(ctx, t) {
      starsBG(ctx, t, '#cfe0ff'); nebula(ctx, t);
      // портал
      const px = 880, py = 380, r = 120 + 10 * Math.sin(t * 3);
      BWC.Art.drawGlow(ctx, 'cyan', px - 200, py - 200, 200, 0.45 + 0.1 * Math.sin(t * 3));
      ctx.save(); ctx.translate(px, py); for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? '#3ff2b4' : '#8fdcff'; ctx.lineWidth = 5 - i; ctx.globalAlpha = 0.8 - i * 0.15; ctx.beginPath(); ctx.ellipse(0, 0, r - i * 16, (r - i * 16) * 1.25, 0, t * (1.5 + i * 0.4), t * (1.5 + i * 0.4) + 4.6); ctx.stroke(); } ctx.fillStyle = 'rgba(120,240,255,.22)'; ctx.beginPath(); ctx.ellipse(0, 0, r - 30, (r - 30) * 1.25, 0, 0, 7); ctx.fill(); ctx.restore();
      ground(ctx, 600, '#2a1f56', '#1c1440', 13);
      // Снежок слева, мать-Котородица парит, дочь, Уголёк и Мурз у портала
      spr.call(this, 'snow', t * 2, 180, 606, 122, 122, false, 1);
      spr.call(this, 'koto', t * 4, 380, 430 + Math.sin(t * 2) * 8, 230, 230, false, 0.95);
      spr.call(this, 'daughter', t * 2, 580, 600, 88, 88, false, 1);
      spr.call(this, 'ugol', t * 2, 660, 600, 96, 96, false, 1); spr.call(this, 'murz', t * 2, 726, 600, 96, 96, false, 1);
      BWC.Art.drawGlow(ctx, 'white', 380 - 90, 310 - 90, 96, 0.25 + 0.1 * Math.sin(t * 2));
      // световая нить между матерью и дочерью
      ctx.save(); ctx.strokeStyle = 'rgba(160,240,255,' + (0.45 + 0.2 * Math.sin(t * 5)) + ')'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(430, 390); ctx.quadraticCurveTo(520, 470, 580, 545); ctx.stroke(); ctx.restore();
      // звёздочки портала
      for (let i = 0; i < 18; i++) { const a = t + i * 0.8, rr = 70 + (i % 4) * 22; BWC.Art.drawGlow(ctx, 'cyan', px + Math.cos(a) * rr - 8, py + Math.sin(a) * rr * 1.2 - 8, 9, 0.5); }
    },
    // ---------- СВЯТИЛИЩЕ ПЕРВОГО КОДА (техно-кат-сцены) ----------
    tech(ctx, t) {
      ctx.fillStyle = '#050a18'; ctx.fillRect(0, 0, 1280, 720);
      // сетка и дождь данных
      ctx.strokeStyle = 'rgba(63,242,255,.08)'; ctx.lineWidth = 1; for (let x = 0; x <= 1280; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 720); ctx.stroke(); } for (let y = 0; y <= 720; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
      for (let i = 0; i < 40; i++) { const x = H(i, 1) * 1280, y = (H(i, 2) * 720 + t * (90 + H(i, 3) * 120)) % 720; ctx.fillStyle = i % 3 ? 'rgba(63,242,255,.35)' : 'rgba(255,79,216,.4)'; ctx.fillRect(x | 0, y | 0, 2, 14 + H(i, 4) * 20); }
      ground(ctx, 610, '#131a2e', '#0b1120', 17);
      // голограмма-консоль
      BWC.Art.drawGlow(ctx, 'cyan', 640 - 220, 330 - 220, 220, 0.28 + 0.06 * Math.sin(t * 2));
      ctx.strokeStyle = '#3ff2ff'; ctx.lineWidth = 4; ctx.globalAlpha = 0.8; for (let i = 0; i < 4; i++) { const r = 120 + i * 34 + Math.sin(t * 3 + i) * 6; ctx.beginPath(); ctx.ellipse(640, 330, r, r * 0.34, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
      // семирки изумрудов голограммой
      for (let i = 0; i < 7; i++) { const a = t * 1.1 + i * Math.PI * 2 / 7, ex = 640 + Math.cos(a) * 150, ey = 330 + Math.sin(a) * 50; BWC.Art.drawGlow(ctx, 'green', ex - 20, ey - 20, 22, 0.8); ctx.drawImage(BWC.Art.SPR.emerald[i % 5], ex - 16, ey - 16, 32, 32); }
      // дочь в капсуле (в центре)
      ctx.fillStyle = 'rgba(63,242,255,.12)'; ctx.beginPath(); ctx.ellipse(640, 520, 70, 110, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(63,242,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(640, 520, 70, 110, 0, 0, 7); ctx.stroke();
      spr.call(this, 'daughter', t * 1.5, 640, 590, 92, 92, false, 1);
      // Уголёк-наставник и Мурз-голограмма
      spr.call(this, 'ugol', t * 2, 250, 620, 132, 132, false, 1);
      ctx.save(); ctx.globalAlpha = 0.75 + 0.1 * Math.sin(t * 9); BWC.Art.drawGlow(ctx, 'cyan', 1020 - 70, 500 - 70, 74, 0.45); spr.call(this, 'murz', t * 3, 1020, 620, 124, 124, true, 1); ctx.restore();
    },
    // ---------- АТАКА МАЙКЛА ----------
    michael_attack(ctx, t) {
      ctx.fillStyle = '#0a0a1e'; ctx.fillRect(0, 0, 1280, 720);
      ctx.strokeStyle = 'rgba(255,79,216,.15)'; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(0, i * 72); ctx.lineTo(1280, i * 72); ctx.stroke(); }
      ground(ctx, 610, '#131a2e', '#0b1120', 19);
      const shake = Math.sin(t * 60) * Math.min(1, Math.max(0, (t - 2.2) * 2)) * 4;
      // Мурз на коленях
      spr.call(this, 'murz', t * 2, 760, 600, 130, 130, false, 1);
      BWC.Art.drawGlow(ctx, 'cyan', 760 - 70, 520 - 70, 76, 0.3 + 0.12 * Math.sin(t * 6));
      // Майкл с белыми глазами и когтем
      ctx.save(); ctx.translate(shake, 0);
      BWC.Art.drawGlow(ctx, 'purple', 520 - 160, 380 - 160, 160, 0.4 + 0.15 * Math.sin(t * 3));
      ctx.fillStyle = 'rgba(160,160,190,.55)'; ctx.beginPath(); ctx.moveTo(420, 300); ctx.quadraticCurveTo(470, 330, 430, 380); ctx.quadraticCurveTo(400, 350, 420, 300); ctx.fill(); // белый дым
      spr.call(this, 'michaelPos', t * 4, 520, 600, 170, 170, false, 1);
      // коготь к Мурзу
      const ext = Math.min(1, Math.max(0, (t - 2.0) / 0.4)); if (ext > 0) { ctx.strokeStyle = '#1a0c2c'; ctx.lineWidth = 12 * ext; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(570, 450); ctx.lineTo(570 + 150 * ext, 470); ctx.stroke(); ctx.strokeStyle = '#8a5cff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(570 + 150 * ext, 470); ctx.lineTo(570 + 180 * ext, 452); ctx.moveTo(570 + 150 * ext, 470); ctx.lineTo(570 + 186 * ext, 476); ctx.moveTo(570 + 150 * ext, 470); ctx.lineTo(570 + 178 * ext, 500); ctx.stroke(); }
      // тень-лев за спиной Майкла
      ctx.save(); ctx.globalAlpha = 0.3 + 0.12 * Math.sin(t * 2.5); spr.call(this, 'lion', 0, 520, 440, 280, 280, false, 1); ctx.restore();
      ctx.restore();
      if (t > 2.3 && t < 2.6) { ctx.fillStyle = 'rgba(255,80,100,' + (1 - (t - 2.3) / 0.3) * 0.6 + ')'; ctx.fillRect(0, 0, 1280, 720); }
    },
    // ---------- ПРОБУЖДЕНИЕ ДОЧЕРИ ----------
    awake(ctx, t) {
      ctx.fillStyle = '#08061c'; ctx.fillRect(0, 0, 1280, 720);
      BWC.Art.drawGlow(ctx, 'purple', 640 - 320, 360 - 320, 340, 0.3 + 0.1 * Math.sin(t * 2));
      // гигантская морда Льва из тьмы
      ctx.save(); ctx.globalAlpha = 0.45 + 0.15 * Math.sin(t * 1.6); spr.call(this, 'lion', 0, 640, 430, 520, 520, false, 1); ctx.restore();
      ground(ctx, 620, '#141030', '#0c0920', 21);
      // семь изумрудов вокруг дочери
      for (let i = 0; i < 7; i++) { const a = t * 1.4 + i * Math.PI * 2 / 7, ex = 640 + Math.cos(a) * 120, ey = 440 + Math.sin(a) * 40; BWC.Art.drawGlow(ctx, 'green', ex - 26, ey - 26, 30, 0.8 + 0.2 * Math.sin(t * 5 + i)); ctx.drawImage(BWC.Art.SPR.emerald[Math.floor(t * 7 + i) % 5], ex - 20, ey - 20, 40, 40); }
      // дочь с третьим глазом: белое свечение
      BWC.Art.drawGlow(ctx, 'white', 640 - 140, 470 - 140, 150, 0.4 + 0.15 * Math.sin(t * 3));
      spr.call(this, 'daughter', t * 3, 640, 610, 150, 150, false, 1);
      BWC.Art.drawGlow(ctx, 'green', 640 - 18, 512 - 18, 20 + 6 * Math.sin(t * 8), 0.95);
      // мать и Уголёк
      spr.call(this, 'mother', t * 2, 330, 620, 140, 140, false, 0.85); spr.call(this, 'ugol', t * 2, 950, 620, 130, 130, true, 1);
      for (let i = 0; i < 24; i++) { const a = i * 0.9, r = (t * 80 + i * 30) % 300; BWC.Art.drawGlow(ctx, 'green', 640 + Math.cos(a) * r - 8, 500 + Math.sin(a) * r * 0.5 - 8, 10, 0.4 * (1 - r / 300)); }
    },
    // ---------- СЛИЯНИЕ ----------
    fusion(ctx, t) {
      starsBG(ctx, t, '#ffe9b0'); nebula(ctx, t);
      ground(ctx, 620, '#241a50', '#170f38', 23);
      const cx = 640, cy = 460;
      // изумруды: 7 -> 14 -> 21 -> бесконечность
      let n = 7; if (t > 2) n = 14; if (t > 3.2) n = 21; if (t > 4.4) n = 42;
      const R = 130 + Math.min(160, Math.max(0, t - 4.4) * 90) + Math.sin(t * 3) * 8;
      for (let i = 0; i < n; i++) { const a = t * 1.3 + i * Math.PI * 2 / n, ex = cx + Math.cos(a) * R, ey = cy + 30 + Math.sin(a) * R * 0.42; BWC.Art.drawGlow(ctx, i % 3 ? 'green' : 'white', ex - 16, ey - 16, 18, 0.7); ctx.drawImage(BWC.Art.SPR.emerald[Math.floor(t * 7 + i) % 5], ex - 14, ey - 14, 28, 28); }
      // мать и дочь касаются лбами
      const k = Math.min(1, t / 2); const off = 80 * (1 - k * 0.55);
      if (t < 5.5) { spr.call(this, 'mother', t * 2, cx - off, 600, 170, 170, false, 0.95); spr.call(this, 'daughter', t * 3, cx + off * 0.8, 610, 120, 120, true, 1); }
      const glow = Math.min(1, Math.max(0, (t - 1.2) / 3));
      BWC.Art.drawGlow(ctx, 'white', cx - 60, 470 - 60, 60 + glow * 260, 0.35 + glow * 0.55);
      // Лев врывается
      if (t > 3.6 && t < 6.6) { const lx = 1280 - Math.min(1, (t - 3.6) / 1.2) * 420; ctx.save(); ctx.globalAlpha = 0.9; spr.call(this, 'lion', 1, lx, 520, 340, 340, true, 1); ctx.restore(); BWC.Art.drawGlow(ctx, 'red', lx - 60, 430 - 60, 70, 0.6); }
      // вспышка и Котородица
      if (t > 5.2) { const w = Math.min(1, (t - 5.2) / 0.5); ctx.fillStyle = 'rgba(255,255,255,' + w + ')'; ctx.fillRect(0, 0, 1280, 720); }
      if (t > 5.7) { const a = Math.min(1, (t - 5.7) / 0.6); ctx.save(); ctx.globalAlpha = a; spr.call(this, 'koto', t * 5, cx, 600, 300, 300, false, 1); ctx.restore(); BWC.Art.drawGlow(ctx, 'green', cx - 180, 380 - 180, 190, 0.4 * a); }
    },
    // ---------- ОБЪЯТИЕ ЛАПЫ ----------
    hug_paw(ctx, t) {
      starsBG(ctx, t, '#ffd8e0'); nebula(ctx, t);
      const cx = 640; BWC.Art.drawGlow(ctx, 'green', cx - 260, 380 - 260, 260, 0.4);
      // лапа Мурза с душой Майкла
      ctx.save(); ctx.translate(cx, 470 + Math.sin(t * 1.5) * 8); ctx.rotate(Math.sin(t * 1.2) * 0.06);
      ctx.fillStyle = '#56648e'; ctx.fillRect(-40, -150, 80, 120); ctx.fillStyle = '#8fa0cc'; ctx.fillRect(-40, -150, 80, 14); ctx.fillStyle = '#2c3654'; ctx.fillRect(-48, -50, 96, 60); ctx.fillStyle = '#c9d3e6'; for (let i = 0; i < 4; i++) ctx.fillRect(-44 + i * 24, -44, 16, 34); ctx.fillStyle = '#56648e'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-30 + i * 30, 26, 11, 16, 0, 0, 7); ctx.fill(); }
      BWC.Art.drawGlow(ctx, 'cyan', -34, -100, 34, 0.6 + 0.2 * Math.sin(t * 5)); ctx.fillStyle = '#eaffff'; ctx.beginPath(); ctx.arc(0, -110, 10, 0, 7); ctx.fill();
      ctx.restore();
      // Котородица обнимает
      spr.call(this, 'koto', t * 4, cx - 150, 560, 280, 280, false, 1);
      BWC.Art.drawGlow(ctx, 'gold', cx - 60, 380 - 60, 60 + 10 * Math.sin(t * 4), 0.35 + 0.15 * Math.sin(t * 3));
      // звёзды: две новые
      const k = Math.min(1, Math.max(0, (t - 3) / 4));
      for (let i = 0; i < 2; i++) { const sx = cx - 120 + i * 240, sy = 120 + (i ? -30 : 20) - k * 60; BWC.Art.drawGlow(ctx, 'white', sx - 40, sy - 40, 30 + 30 * k, 0.3 + 0.6 * k); BWC.Art.drawGlow(ctx, i ? 'cyan' : 'gold', sx - 60, sy - 60, 30 + 30 * k, 0.4 + 0.4 * k); ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 20 * k, sy - 3, 40 * k, 6); ctx.fillRect(sx - 3, sy - 20 * k, 6, 40 * k); ctx.restore(); }
      // пыль от лапы
      if (t > 1.5) for (let i = 0; i < 26; i++) { const a = i * 0.7, r = (t * 40 + i * 9); BWC.Art.drawGlow(ctx, 'cyan', cx + Math.cos(a) * r - 6, 520 + Math.sin(a) * r * 0.6 - 6, 8, Math.max(0, 0.5 - r / 500)); }
    },
    // ---------- ЭПИЛОГ ----------
    epilogue(ctx, t) {
      ctx.fillStyle = '#16285a'; ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#3a2f7a'; ctx.fillRect(0, 430, 1280, 290);
      for (let i = 0; i < 120; i++) { const x = H(i, 1) * 1280, y = 470 + H(i, 2) * 250; const sw = Math.sin(t * 2 + i) * 3; ctx.fillStyle = '#7d75c8'; ctx.fillRect(x + sw, y, 4, 14); ctx.fillStyle = '#e9ecff'; ctx.fillRect(x + sw - 2, y - 4, 8, 7); BWC.Art.drawGlow(ctx, 'blue', x - 14, y - 18, 16, 0.28 + 0.1 * Math.sin(t * 3 + i)); }
      // звёзды
      for (let i = 0; i < 90; i++) { const x = H(i, 3) * 1280, y = H(i, 4) * 400; ctx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * (1 + H(i, 5) * 2) + i)); ctx.fillStyle = '#cfe0ff'; ctx.fillRect(x | 0, y | 0, 2, 2); }
      ctx.globalAlpha = 1;
      // луна
      BWC.Art.drawGlow(ctx, 'gold', 150 - 90, 120 - 90, 96, 0.3); ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(150, 120, 50, 0, 7); ctx.fill();
      // две звезды рядом
      for (let i = 0; i < 2; i++) { const sx = 960 + i * 90, sy = 140 - i * 26; BWC.Art.drawGlow(ctx, i ? 'cyan' : 'gold', sx - 30, sy - 30, 30 + 6 * Math.sin(t * 3 + i), 0.85); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 14, sy - 2, 28, 4); ctx.fillRect(sx - 2, sy - 14, 4, 28); }
      // две белые кошки играют
      const hop1 = Math.abs(Math.sin(t * 2.2)) * 26, hop2 = Math.abs(Math.sin(t * 2.2 + 0.8)) * 16;
      spr.call(this, 'mother', t * 5, 600, 600 - hop1, 150, 150, false, 1); spr.call(this, 'daughter', t * 7, 740 + Math.sin(t * 2.2) * 30, 610 - hop2, 94, 94, true, 1);
      // Снежок с серебряным мечом
      spr.call(this, 'snow', t * 2, 980, 612, 140, 140, true, 1);
      ctx.save(); ctx.translate(930, 530); ctx.rotate(-0.5); ctx.fillStyle = '#e6edf7'; ctx.fillRect(-3, -70, 6, 70); ctx.fillStyle = '#8a8fa8'; ctx.fillRect(-10, 0, 20, 5); BWC.Art.drawGlow(ctx, 'white', -24, -96, 24, 0.5 + 0.2 * Math.sin(t * 4)); ctx.restore();
      // корзинка с печеньем
      ctx.fillStyle = '#8a6136'; ctx.fillRect(360, 588, 56, 26); ctx.fillStyle = '#c79a5a'; ctx.fillRect(360, 586, 56, 5); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#e0b070'; ctx.beginPath(); ctx.ellipse(372 + i * 16, 580, 9, 6, 0, 0, 7); ctx.fill(); }
    },
    // ---------- СЕКРЕТНАЯ СЦЕНА ----------
    secret(ctx, t) {
      ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, 1280, 720);
      for (let i = 0; i < 80; i++) { const x = H(i, 1) * 1280, y = H(i, 2) * 720; ctx.globalAlpha = 0.2 + 0.4 * Math.abs(Math.sin(t * 1.5 + i)); ctx.fillStyle = i % 3 ? '#8fa8e8' : '#c48bff'; ctx.fillRect(x | 0, y | 0, 2, 2); }
      ctx.globalAlpha = 1;
      if (t < 3.2) {
        // Лев666, бледная тень, на коленях
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 2.2) / 1.0); BWC.Art.drawGlow(ctx, 'purple', 640 - 220, 420 - 220, 220, 0.22); spr.call(this, 'lion', 0, 640, 590, 420, 420, false, 0.8);
        // чёрные песчинки
        const d = Math.max(0, t - 2.2); if (d > 0) for (let i = 0; i < 46; i++) { const a = H(i, 3) * 6.28, r = d * (80 + H(i, 4) * 220); ctx.fillStyle = 'rgba(20,10,30,' + Math.max(0, 1 - d * 0.6) + ')'; ctx.fillRect(640 + Math.cos(a) * r, 460 + Math.sin(a) * r * 0.7, 5, 5); }
        ctx.restore();
        // торжествующие глаза
        if (t > 2.0) { BWC.Art.drawGlow(ctx, 'red', 640 - 70, 380 - 50, 60, Math.min(1, (t - 2) * 2) * (0.6 + 0.3 * Math.sin(t * 9))); }
      } else if (t < 4.2) {
        const k = (t - 3.2) / 1.0; const cols = ['#ffffff', '#c48bff', '#3ff2ff', '#ff4fd8'];
        for (let i = 0; i < 40; i++) { const a = H(i, 5) * 6.28, r = k * (200 + H(i, 6) * 300); ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 1 - k; ctx.fillRect(640 + Math.cos(a) * r, 360 + Math.sin(a) * r, 6, 6); }
        ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,255,255,' + Math.sin(k * Math.PI) * 0.9 + ')'; ctx.fillRect(0, 0, 1280, 720);
      } else {
        // кот, похожий на Майкла, с синими глазами -> белыми зрачками
        const k = Math.min(1, (t - 4.2) / 1.4), sp = Math.min(1, (t - 4.2) / 2.5);
        BWC.Art.drawGlow(ctx, 'blue', 640 - 200, 360 - 200, 220, 0.28 + 0.1 * Math.sin(t * 2));
        spr.call(this, 'michael', t * 2, 640, 600 - sp * 0, 300, 300, false, 1);
        // синие глаза -> белый свет
        for (const s of [-1, 1]) { const ex = 640 + s * 36, ey = 470; const w = k; const col = w > 0.85 ? '#ffffff' : '#3d6bff'; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ex, ey, 22, 0, 7); ctx.fill(); ctx.fillStyle = '#0a0a1a'; ctx.beginPath(); ctx.arc(ex, ey, 8 + w * 10, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = w; ctx.beginPath(); ctx.arc(ex, ey, 8 + w * 10, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        BWC.Art.drawGlow(ctx, k > 0.8 ? 'white' : 'blue', 640 - 110, 470 - 110, 60 + k * 60, 0.5 + 0.3 * k);
        if (t > 6.2) { ctx.save(); ctx.globalAlpha = Math.min(1, (t - 6.2) / 1); ctx.fillStyle = 'rgba(4,3,10,.75)'; ctx.fillRect(0, 0, 1280, 720); BWC.Art.drawGlow(ctx, 'blue', 640 - 260, 360 - 120, 260, 0.35 + 0.1 * Math.sin(t * 3)); txt(ctx, 'КОНЕЦ… ИЛИ НАЧАЛО?', 640, 390, 58, '#fff3c4'); ctx.restore(); }
      }
    },
    // ---------- ПЛОХАЯ КОНЦОВКА ----------
    bad_end(ctx, t) {
      ctx.fillStyle = '#06030c'; ctx.fillRect(0, 0, 1280, 720);
      const g = ctx.createRadialGradient(640, 400, 40, 640, 400, 760); g.addColorStop(0, 'rgba(120,16,40,0.55)'); g.addColorStop(0.5, 'rgba(50,8,34,0.4)'); g.addColorStop(1, 'rgba(4,2,10,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
      for (let i = 0; i < 80; i++) { const x = H(i, 1) * 1280, y = H(i, 2) * 720, blink = Math.sin(t * (1.2 + H(i, 3)) + i * 2); if (blink > -0.4) { ctx.globalAlpha = 0.15 + 0.35 * Math.max(0, blink); ctx.fillStyle = i % 4 ? '#8a6a9a' : '#d06a7a'; ctx.fillRect(x | 0, y | 0, 2, 2); } }
      ctx.globalAlpha = 1;
      // тень Льва поднимается из тьмы
      const rise = Math.min(1, t / 2.4);
      ctx.save(); ctx.globalAlpha = 0.85; BWC.Art.drawGlow(ctx, 'red', 640 - 300, 250 - 300, 320, 0.35 + 0.12 * Math.sin(t * 2)); spr.call(this, 'lion', 1, 640, 480 + (1 - rise) * 120, 560, 560, false, 0.95); ctx.restore();
      // изумруды втягиваются во тьму
      for (let i = 0; i < 7; i++) { const a = t * 0.9 + i * Math.PI * 2 / 7, r = 300 - ((t * 60 + i * 24) % 300); if (r > 46) { const ex = 640 + Math.cos(a) * r, ey = 330 + Math.sin(a) * r * 0.6; BWC.Art.drawGlow(ctx, 'green', ex - 14, ey - 14, 18, 0.8); ctx.drawImage(BWC.Art.SPR.emerald[i % 5], ex - 14, ey - 14, 28, 28); } }
      // одна белая кошка внизу
      ctx.save(); ctx.globalAlpha = 0.9; spr.call(this, 'mother', t * 1.8, 640, 664, 120, 120, false, 1); ctx.restore();
      BWC.Art.drawGlow(ctx, 'white', 640 - 70, 610 - 50, 50, 0.25 + 0.1 * Math.sin(t * 3));
      // тьма, поднимающаяся снизу
      const k = Math.min(1, Math.max(0, (t - 2.2) / 4));
      if (k > 0) { ctx.fillStyle = 'rgba(4,2,10,' + (k * 0.9).toFixed(3) + ')'; ctx.fillRect(0, 720 - 260 * k, 1280, 260 * k); }
      if (t > 4.5) { ctx.save(); ctx.globalAlpha = Math.min(1, (t - 4.5) / 1.2); ctx.fillStyle = 'rgba(4,2,10,.6)'; ctx.fillRect(0, 0, 1280, 720); txt(ctx, 'КОНЕЦ… НЕ ТОТ', 640, 380, 60, '#ff8a98'); ctx.restore(); }
    },
    // ---------- ТЕХНО-ФОН ДЛЯ ИНТРО (для уровня 7) и прочее ----------
    void(ctx, t) { starsBG(ctx, t, '#ffd8e0'); nebula(ctx, t); }
  };
  function c_bg(ctx) { ctx.fillStyle = '#0f0a2c'; ctx.fillRect(0, 0, 1280, 720); for (let y = 0; y < 720; y += 24) for (let x = 0; x < 1280; x += 24) { if ((x / 24 + y / 24) % 4 === 0) { ctx.fillStyle = (H(x, y) > 0.8) ? '#3a2a7a' : '#1f1650'; ctx.fillRect(x, y, 24, 24); } } }
  // ---------- ДОПОЛНИТЕЛЬНЫЕ ФОНЫ-КАРТИНЫ ----------
  SC.ambient = function (ctx, t) { starsBG(ctx, t); nebula(ctx, t); for (let i = 0; i < 6; i++) BWC.Art.drawGlow(ctx, 'green', (H(i, 7) * 1200 + Math.sin(t * 0.4 + i) * 40) | 0, 120 + H(i, 8) * 420, 16, 0.25 + 0.2 * Math.sin(t + i)); };
  SC.credits = function (ctx, t) { ctx.fillStyle = '#05030c'; ctx.fillRect(0, 0, 1280, 720); for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.15 + 0.35 * Math.abs(Math.sin(t * 0.8 + i)); ctx.fillStyle = i % 5 ? '#8fa8e8' : '#ffd76a'; ctx.fillRect((H(i, 1) * 1280) | 0, (H(i, 2) * 720) | 0, 2, 2); } ctx.globalAlpha = 1; BWC.Art.drawGlow(ctx, 'green', 640 - 260, 360 - 260, 260, 0.12 + 0.04 * Math.sin(t)); };

  SC.title = function (ctx, t) { BWC.Light.title(ctx, t); };
  SC.forest = function (ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#63c6f2'); g.addColorStop(0.5, '#a6e6e0'); g.addColorStop(1, '#e4f2b6'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    BWC.Art.drawGlow(ctx, 'gold', 200 - 200, 80 - 200, 210, 0.8);
    ctx.fillStyle = '#8fd39a'; ctx.beginPath(); ctx.moveTo(0, 520); for (let x = 0; x <= 1280; x += 30) ctx.lineTo(x, 470 - Math.sin(x * 0.008 + 1) * 50); ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4f9e58'; for (let i = 0; i < 12; i++) { const x = i * 118 + 20, h = 130 + (i % 3) * 50; ctx.fillRect(x, 720 - h, 18, h); ctx.beginPath(); ctx.ellipse(x + 9, 720 - h, 56, 44, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#2c6a46'; ctx.fillRect(40, 0, 46, 720); ctx.beginPath(); ctx.ellipse(64, 40, 130, 90, 0, 0, 7); ctx.fill(); ctx.fillRect(1190, 0, 50, 720); ctx.beginPath(); ctx.ellipse(1215, 50, 140, 96, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.08; ctx.fillStyle = '#fff8c0'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(380 + i * 200, 0); ctx.lineTo(470 + i * 200, 0); ctx.lineTo(240 + i * 200, 720); ctx.lineTo(120 + i * 200, 720); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1;
    for (let i = 0; i < 14; i++) { const x = (H(i, 1) * 1280 + Math.sin(t * 0.6 + i) * 30), y = 200 + H(i, 2) * 420 + Math.sin(t * 0.9 + i * 2) * 20; BWC.Art.drawGlow(ctx, i % 2 ? 'green' : 'gold', x - 16, y - 16, 12, 0.35 + 0.3 * Math.sin(t * 2 + i)); }
  };
  SC.canyon = function (ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#1e0f36'); g.addColorStop(0.35, '#62264c'); g.addColorStop(0.62, '#c24e42'); g.addColorStop(0.85, '#ff954e'); g.addColorStop(1, '#ffd27a'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    BWC.Art.drawGlow(ctx, 'gold', 930 - 230, 470 - 230, 240, 0.75); ctx.fillStyle = '#ffe6a8'; ctx.beginPath(); ctx.arc(930, 470, 92, 0, 7); ctx.fill();
    ctx.fillStyle = '#4c1f44'; for (let i = 0; i < 7; i++) { const x = i * 210 - 40, h = 110 + (i % 3) * 70; ctx.fillRect(x, 560 - h, 150 + (i % 2) * 50, h + 200); ctx.fillRect(x + 20, 560 - h - 22, 90, 22); }
    ctx.fillStyle = '#7c2f3d'; for (let i = 0; i < 6; i++) { const x = 120 + i * 230 + (i % 2) * 60, top = 380 + (i % 3) * 50; ctx.beginPath(); ctx.moveTo(x, 720); ctx.lineTo(x + 34, top); ctx.lineTo(x + 84, top - 26); ctx.lineTo(x + 124, top + 8); ctx.lineTo(x + 150, 720); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#2e1126'; ctx.beginPath(); ctx.moveTo(0, 720); ctx.lineTo(0, 300); ctx.lineTo(90, 380); ctx.lineTo(130, 520); ctx.lineTo(200, 720); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(1280, 720); ctx.lineTo(1280, 280); ctx.lineTo(1190, 360); ctx.lineTo(1150, 520); ctx.lineTo(1080, 720); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 12; i++) { const x = (H(i, 1) * 1280 + t * (8 + i)) % 1280, y = 500 + H(i, 2) * 180 + Math.sin(t + i) * 14; BWC.Art.drawGlow(ctx, 'orange', x - 14, y - 14, 12, 0.3); }
  };
  SC.temple = function (ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#f6e0ac'); g.addColorStop(0.5, '#ecbf76'); g.addColorStop(1, '#c98f4e'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    BWC.Art.drawGlow(ctx, 'gold', 640 - 300, 110 - 300, 320, 0.7);
    ctx.fillStyle = '#c19152'; ctx.beginPath(); ctx.moveTo(400, 520); ctx.lineTo(640, 230); ctx.lineTo(880, 520); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#a8783e'; ctx.beginPath(); ctx.moveTo(640, 230); ctx.lineTo(880, 520); ctx.lineTo(730, 520); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d5a55e'; ctx.fillRect(900, 420, 60, 140); ctx.beginPath(); ctx.moveTo(892, 420); ctx.lineTo(930, 370); ctx.lineTo(968, 420); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8f6632'; ctx.fillRect(0, 490, 1280, 22); for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#8a6330' : '#a0723c'; ctx.fillRect(40 + i * 110, 512, 40, 208); ctx.fillStyle = '#c1914e'; ctx.fillRect(40 + i * 110, 512, 8, 208); }
    ctx.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse((i * 260 + t * 12) % 1400, 360 + (i % 3) * 60, 250, 24, 0, 0, 7); ctx.fill(); }
    for (let i = 0; i < 16; i++) { const x = (H(i, 1) * 1280 + Math.sin(t * 0.5 + i) * 30), y = (H(i, 2) * 600 - t * 18 + 600) % 600; BWC.Art.drawGlow(ctx, 'gold', x - 14, y - 14, 12, 0.35 + 0.2 * Math.sin(t * 2 + i)); }
  };
  SC.night = function (ctx, t) {
    ctx.fillStyle = '#0a1030'; ctx.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 120; i++) { const x = H(i, 1) * 1280, y = H(i, 2) * 460; ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * (1 + H(i, 3) * 2) + i)); ctx.fillStyle = '#cfe0ff'; ctx.fillRect(x | 0, y | 0, 2, 2); }
    ctx.globalAlpha = 1; BWC.Art.drawGlow(ctx, 'white', 1000 - 130, 140 - 130, 140, 0.3); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(1000, 140, 64, 0, 7); ctx.fill();
    const house = (x, w, h, roof, lit, seed) => { ctx.fillStyle = '#1b2450'; ctx.fillRect(x, 610 - h, w, h); ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 14, 610 - h); ctx.lineTo(x + w / 2, 610 - h - h * 0.42); ctx.lineTo(x + w + 14, 610 - h); ctx.closePath(); ctx.fill(); for (let i = 0; i < 3; i++) { const wx = x + 18 + i * (w - 52) / 2.4, wy = 610 - h + 34, on = lit && ((Math.floor(t * 0.7) + i + seed) % 6 !== 0); ctx.fillStyle = on ? '#ffc857' : '#28325e'; ctx.fillRect(wx, wy, 22, 26); if (on) BWC.Art.drawGlow(ctx, 'gold', wx - 16, wy - 12, 44, 0.28 + 0.05 * Math.sin(t * 3 + i)); } };
    house(100, 150, 120, '#7a2a3a', true, 1); house(340, 170, 140, '#5a2a6a', true, 2); house(600, 140, 110, '#7a3a2a', true, 3); house(840, 180, 150, '#3a2a7a', true, 4); house(1090, 150, 120, '#6a2a4a', true, 5);
    ground(ctx, 610, '#141c44', '#0d1330', 11);
    for (const lx of [70, 300, 560, 800, 1050, 1240]) { ctx.fillStyle = '#070c20'; ctx.fillRect(lx - 4, 470, 8, 140); ctx.fillStyle = '#ffc857'; ctx.fillRect(lx - 8, 458, 16, 18); BWC.Art.drawGlow(ctx, 'gold', lx - 80, 466 - 80, 84, 0.32 + 0.05 * Math.sin(t * 4 + lx)); }
  };
  SC.night_after = function (ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#2a2460'); g.addColorStop(0.55, '#7a4a8a'); g.addColorStop(0.85, '#e89a6a'); g.addColorStop(1, '#ffd08a'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * 0.12), ex = 640 + Math.cos(a) * 420, ey = 520 + Math.sin(a) * 260; BWC.Art.drawGlow(ctx, 'green', ex - 22, ey - 22, 26 + 6 * Math.sin(t * 3 + i), 0.75); ctx.drawImage(BWC.Art.SPR.emerald[Math.floor(t * 6 + i) % 5], ex - 16, ey - 16, 32, 32); }
    ctx.fillStyle = '#3a2a5a'; for (let i = 0; i < 8; i++) { const x = i * 180 - 30, w = 110 + (i % 2) * 40, h = 80 + (i % 3) * 30; ctx.fillRect(x, 620 - h, w, h); ctx.beginPath(); ctx.moveTo(x - 12, 620 - h); ctx.lineTo(x + w / 2, 620 - h - 40); ctx.lineTo(x + w + 12, 620 - h); ctx.closePath(); ctx.fill(); }
    ground(ctx, 620, '#241c44', '#171230', 27);
    spr.call(this, 'shaman', Math.floor(t * 1.5) % 2, 220, 620, 110, 110, false, 1); spr.call(this, 'snow', Math.floor(t * 1.5) % 2, 1060, 624, 120, 120, true, 1); spr.call(this, 'mother', Math.floor(t * 1.5) % 2, 560, 624, 118, 118, false, 0.86); spr.call(this, 'daughter', Math.floor(t * 2) % 2, 680, 628, 78, 78, false, 1);
  };
  SC.valley = function (ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#030e1a'); g.addColorStop(0.5, '#08202f'); g.addColorStop(1, '#124457'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 70; i++) { const x = H(i, 1) * 1280, y = H(i, 2) * 420; ctx.globalAlpha = 0.2 + 0.4 * Math.abs(Math.sin(t * 1.2 + i)); ctx.fillStyle = '#bfe6ff'; ctx.fillRect(x | 0, y | 0, 2, 2); }
    ctx.globalAlpha = 1;
    const shroom = (x, base, w, h, cap, capL, stem) => { ctx.fillStyle = stem; ctx.beginPath(); ctx.moveTo(x - w * 0.1, base); ctx.lineTo(x - w * 0.06, base - h * 0.6); ctx.lineTo(x + w * 0.06, base - h * 0.6); ctx.lineTo(x + w * 0.12, base); ctx.closePath(); ctx.fill(); ctx.fillStyle = cap; ctx.beginPath(); ctx.ellipse(x, base - h * 0.6, w * 0.5, h * 0.3, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = capL; ctx.beginPath(); ctx.ellipse(x - w * 0.12, base - h * 0.66, w * 0.26, h * 0.1, -0.3, Math.PI, 0); ctx.closePath(); ctx.fill(); BWC.Art.drawGlow(ctx, 'cyan', x - w * 0.4, base - h * 0.9, w * 0.45, 0.3 + 0.08 * Math.sin(t * 1.5 + x)); ctx.fillStyle = '#8fefff'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x - w * 0.28 + k * w * 0.19, base - h * 0.69 - (k % 2) * h * 0.05, w * 0.035, 0, 7); ctx.fill(); } };
    shroom(160, 700, 250, 360, '#123a55', '#1f6b96', '#0c2a3c'); shroom(1080, 700, 300, 420, '#123a55', '#1f6b96', '#0c2a3c'); shroom(640, 700, 200, 260, '#17506f', '#2a8cc0', '#0e3148'); shroom(860, 700, 150, 200, '#17506f', '#2a8cc0', '#0e3148');
    ground(ctx, 660, '#082430', '#04141d', 29);
    for (let i = 0; i < 30; i++) { const x = H(i, 3) * 1280, y = (H(i, 4) * 720 - t * (14 + H(i, 5) * 26) + 1440) % 720; BWC.Art.drawGlow(ctx, i % 3 ? 'cyan' : 'blue', x - 14, y - 14, 11, 0.3 + 0.2 * Math.sin(t * 2 + i)); }
  };
  SC.cliff_dusk = function (ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#241238'); g.addColorStop(0.45, '#6a2a52'); g.addColorStop(0.8, '#d85a44'); g.addColorStop(1, '#ffb064'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    BWC.Art.drawGlow(ctx, 'orange', 300 - 160, 420 - 160, 170, 0.6);
    // чёрный вихрь в форме лапы
    ctx.save(); ctx.translate(520, 330); for (let i = 0; i < 4; i++) { ctx.strokeStyle = 'rgba(30,10,50,' + (0.6 - i * 0.1) + ')'; ctx.lineWidth = 26 - i * 5; ctx.beginPath(); ctx.arc(0, 0, 150 - i * 26, t * (0.8 + i * 0.3), t * (0.8 + i * 0.3) + 4.2); ctx.stroke(); } BWC.Art.drawGlow(ctx, 'purple', -110, -110, 120, 0.5); ctx.restore();
    spr.call(this, 'echo', Math.floor(t * 2) % 2, 520, 470, 190, 190, false, 0.95);
    // утёс и Снежок
    ctx.fillStyle = '#2e1126'; ctx.beginPath(); ctx.moveTo(1280, 720); ctx.lineTo(820, 720); ctx.lineTo(880, 640); ctx.lineTo(1080, 600); ctx.lineTo(1280, 590); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#3d1730'; ctx.fillRect(1080, 592, 200, 10);
    spr.call(this, 'snow', Math.floor(t * 2) % 2, 1140, 600, 120, 120, true, 1);
    spr.call(this, 'mother', Math.floor(t * 2) % 2, 1010, 606, 110, 110, false, 1);
  };
  SC.cliff_night = function (ctx, t) {
    ctx.fillStyle = '#060a22'; ctx.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 160; i++) { const x = H(i, 1) * 1280, y = H(i, 2) * 560, tw = 0.5 + 0.5 * Math.sin(t * (1 + H(i, 3) * 2.5) + i); ctx.globalAlpha = 0.25 + 0.65 * (1 - tw); ctx.fillStyle = H(i, 4) > 0.85 ? '#ffe9b0' : '#cfe0ff'; ctx.fillRect(x | 0, y | 0, H(i, 5) > 0.92 ? 3 : 2, H(i, 5) > 0.92 ? 3 : 2); }
    ctx.globalAlpha = 1; BWC.Art.drawGlow(ctx, 'white', 1020 - 150, 170 - 150, 160, 0.3); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(1020, 170, 70, 0, 7); ctx.fill();
    // падающая звезда
    const st = (t * 0.22) % 1; if (st < 0.22) { const k = st / 0.22, sx = 260 + k * 300, sy = 90 + k * 130; ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 70, sy - 30); ctx.stroke(); BWC.Art.drawGlow(ctx, 'white', sx - 14, sy - 14, 14, 1 - k); }
    // утёс
    ctx.fillStyle = '#0b1030'; ctx.beginPath(); ctx.moveTo(0, 720); ctx.lineTo(0, 520); ctx.lineTo(520, 520); ctx.lineTo(640, 560); ctx.lineTo(760, 660); ctx.lineTo(860, 720); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#141c46'; ctx.fillRect(0, 516, 522, 8);
    // двое на краю
    spr.call(this, 'mother', 0, 330, 560, 118, 118, false, 0.97); spr.call(this, 'snow', Math.floor(t * 1.2) % 2, 440, 562, 112, 112, true, 0.97);
    BWC.Art.drawGlow(ctx, 'gold', 380 - 60, 470 - 60, 60, 0.25 + 0.08 * Math.sin(t * 2));
    for (let i = 0; i < 14; i++) { const x = H(i, 6) * 900, y = 560 + H(i, 7) * 140 + Math.sin(t + i) * 12; BWC.Art.drawGlow(ctx, 'green', x - 16, y - 16, 11, 0.3 + 0.25 * Math.sin(t * 2 + i)); }
  };
  SC.vision2 = function (ctx, t) {
    vision2impl.call(this, ctx, t);
  };
  function vision2impl(ctx, t) {
    starsBG(ctx, t, '#fff0c8');
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, 'rgba(60,30,90,.45)'); g.addColorStop(1, 'rgba(20,10,40,.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    BWC.Art.drawGlow(ctx, 'gold', 640 - 200, 180 - 200, 220, 0.4 + 0.08 * Math.sin(t * 2));
    // руины храма
    ctx.fillStyle = '#3a2a5a'; for (let i = 0; i < 7; i++) { const x = 60 + i * 180, h = 120 + (i % 3) * 60; ctx.fillRect(x, 600 - h, 36, h); ctx.fillRect(x - 8, 600 - h - 14, 52, 14); if (i % 2 === 0) { ctx.beginPath(); ctx.moveTo(x - 8, 600 - h - 14); ctx.lineTo(x + 18, 600 - h - 44); ctx.lineTo(x + 44, 600 - h - 14); ctx.closePath(); ctx.fill(); } }
    ground(ctx, 600, '#241838', '#150e26', 31);
      // армии кошек и чудовищ на фоне
      for (let i = 0; i < 7; i++) { spr.call(this, 'snow', 0, 120 + i * 150, 610, 58, 58, i % 2 === 0, 0.42); }
      for (let i = 0; i < 5; i++) { const ex = 240 + i * 170 + Math.sin(t * 2 + i) * 10; BWC.Art.drawGlow(ctx, 'purple', ex - 22, 586 - 22, 24, 0.45); ctx.fillStyle = '#2a1345'; ctx.beginPath(); ctx.ellipse(ex, 590, 20, 13, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ff4d6a'; ctx.fillRect(ex - 7, 586, 4, 3); ctx.fillRect(ex + 3, 586, 4, 3); }
      // Котородица
      BWC.Art.drawGlow(ctx, 'green', 360 - 190, 250 - 190, 190, 0.5); spr.call(this, 'koto', t * 4, 360, 420, 270, 270, false, 1);
      // дочь
      BWC.Art.drawGlow(ctx, 'cyan', 640 - 70, 520 - 70, 70, 0.45 + 0.1 * Math.sin(t * 3)); spr.call(this, 'daughter', t * 6, 640, 596, 118, 118, false, 1);
      for (let i = 0; i < 7; i++) { const a = t + i * Math.PI * 2 / 7, ex = 640 + Math.cos(a) * 66, ey = 506 + Math.sin(a) * 22; BWC.Art.drawGlow(ctx, 'green', ex - 14, ey - 14, 16, 0.8); ctx.drawImage(BWC.Art.SPR.emerald[i % 5], ex - 14, ey - 14, 28, 28); }
      // Уголёк-генерал в доспехах с мечом из света
      ctx.save(); ctx.fillStyle = '#4a3a7a'; ctx.fillRect(852, 486, 58, 60); ctx.fillStyle = '#8a7ac0'; ctx.fillRect(852, 486, 58, 10); ctx.fillStyle = '#ffd76a'; ctx.fillRect(873, 498, 16, 14); ctx.fillStyle = '#3ff2b4'; ctx.fillRect(878, 502, 6, 6);
      spr.call(this, 'ugol', t * 3, 880, 548, 112, 112, false, 1);
      BWC.Art.drawGlow(ctx, 'gold', 950 - 26, 410 - 26, 30, 0.8 + 0.15 * Math.sin(t * 4)); ctx.save(); ctx.translate(950, 430); ctx.rotate(0.32 + Math.sin(t * 2) * 0.03); ctx.fillStyle = '#fff6cf'; ctx.fillRect(-4, -96, 8, 116); ctx.fillStyle = '#ffd76a'; ctx.fillRect(-13, 16, 26, 6); ctx.restore(); ctx.restore();
      // Лев, шагающий по руинам, и Мурка-киборг
      ctx.save(); ctx.globalAlpha = 0.94; spr.call(this, 'lion', Math.floor(t * 2) % 2, 1070, 520, 360, 360, true, 1); ctx.restore(); spr.call(this, 'murka', t * 3, 890, 560, 96, 96, true, 1);
    ctx.fillStyle = 'rgba(5,3,14,' + (0.22 + 0.1 * Math.sin(t * 5)) + ')'; ctx.fillRect(0, 0, 1280, 720);
  }

  // Story art is choreographed in a 1280x720 safe frame. Continue its edge
  // colours outwards without cropping characters or duplicating the scene.
  let edgeStrip;
  function extendScene(ctx, margin) {
    if (!edgeStrip) {
      edgeStrip=document.createElement('canvas');edgeStrip.width=1;edgeStrip.height=48;
    }
    const brush=edgeStrip.getContext('2d');
    ctx.save();ctx.imageSmoothingEnabled=true;
    for (const right of [false,true]) {
      const x=right?margin+1280:0;
      brush.drawImage(ctx.canvas,margin+(right?1256:0),0,24,720,0,0,1,48);
      ctx.drawImage(edgeStrip,x,0,margin,720);
      const shade=ctx.createLinearGradient(right?x:x+margin,0,right?x+margin:x,0);
      shade.addColorStop(0,'#0d142900');shade.addColorStop(1,'#0d142977');
      ctx.fillStyle=shade;ctx.fillRect(x,0,margin,720);
    }
    ctx.restore();
  }
  SC.draw = function (ctx, name, t, p, G) {
    SC.ctx = ctx; ctxArg = ctx;
    let fn = SC[name] || SC.ambient;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    const margin=name==='title'?0:(ctx.canvas.width-1280)/2;
    if(margin>0) ctx.translate(margin,0);
    try { fn.call(SC, ctx, t || 0, p || {}, G); } catch (e) { console.error(name, e); ctx.fillStyle = '#0a0716'; ctx.fillRect(0, 0, 1280, 720); }
    ctx.restore();
    if(margin>0) extendScene(ctx,margin);
  };

  SC.none = function (ctx) { ctx.fillStyle = '#0a0716'; ctx.fillRect(0, 0, 1280, 720); };
})();
