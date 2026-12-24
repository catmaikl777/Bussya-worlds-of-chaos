(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const U = BWC.U, T = 32, A = () => BWC.Art;
  let BID = 9000;

  class Boss {
    constructor(type, x, y) {
      const cfg = BWC.CFG.BOSSES[type];
      this.id = ++BID; this.type = type; this.kind = 'boss'; this.isBoss = true; this.isEnemy = true; this.name = cfg.name;
      this.maxHp = cfg.hp; this.hp = cfg.hp; this.w = cfg.w; this.h = cfg.h;
      this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.facing = -1;
      this.dead = false; this.flashT = 0; this.iframeT = 0; this.t = 0; this.state = 'intro'; this.stateT = 0; this.phase = 1; this.invuln = true; this.contactDmg = 0;
      this.arena = null; this.alpha = 1; this.fxColor = 'red'; this.onGround = false; this.hitKnock = 0; this.hpFlashT = 0;
    }
    get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
    get active() { return !this.dead; }
    tick(dt) { this.t += dt; this.stateT += dt; if (this.flashT > 0) this.flashT -= dt; if (this.iframeT > 0) this.iframeT -= dt; if (this.hpFlashT > 0) this.hpFlashT -= dt; }
    setState(s) { this.state = s; this.stateT = 0; }
    applyDamage(dmg, dir, G) {
      if (this.dead || this.invuln || this.iframeT > 0) return false;
      this.hp -= dmg; this.iframeT = 0.04; this.flashT = 0.12; this.hpFlashT = 0.24;
      BWC.FX.text(this.cx + U.rand(-20, 20), this.y + 10, String(dmg), dmg >= 5 ? '#ffd76a' : '#ffffff');
      BWC.Audio.sfx('bossHit');
      if (this.hp <= 0) { this.hp = 0; this.startDeath(G); } else this.onHpChange(G);
      return true;
    }
    // Keep the last facing when centres overlap. Only call between attacks.
    face(p) {
      const dx = p.cx - this.cx;
      if (Math.abs(dx) > 10) this.facing = Math.sign(dx);
    }
    onHpChange(G) { }
    startDeath(G) {
      if (this.state === 'dying') return; this.setState('dying'); this.invuln = true; this.contactDmg = 0; this.vx = 0;
      BWC.Audio.sfx('bossDown'); G.shake(16); G.hitStop(0.14);
      // Slow-motion finish: the world holds its breath for a beat.
      if (G.slowmo) G.slowmo(0.55, 0.32);
      if (G.flashScreen) G.flashScreen('#ffffff', 0.5);
      G.zoomPunch = Math.max(G.zoomPunch || 0, 0.16);
      BWC.FX.ring(this.cx, this.cy, '#ffffff', 24, 320, 0.7, 10); BWC.FX.ring(this.cx, this.cy, '#ffe6a8', 12, 200, 0.5, 6);
    }
    die(G) { if (this.dead) return; this.dead = true; BWC.FX.burst(this.cx, this.cy, this.fxColor, 46, 380, { r: 11, life: 0.85 }); BWC.FX.burst(this.cx, this.cy, 'white', 22, 260, { r: 9, life: 0.7 }); BWC.FX.ring(this.cx, this.cy, '#ffffff', 20, 300, 0.7, 9); G.shake(20); G.onBossDefeated(this); }
    clampArena(m) { if (!this.arena) return; this.x = U.clamp(this.x, this.arena.x1 + m, this.arena.x2 - this.w - m); }
    drawFlashCtx(ctx, spr, dx, dy, flip) { if (this.flashT > 0) { ctx.save(); ctx.globalAlpha = 0.85; if (flip) { ctx.translate(dx + spr.width, dy); ctx.scale(-1, 1); ctx.drawImage(BWC.Art.whiteOf(spr), 0, 0); } else ctx.drawImage(BWC.Art.whiteOf(spr), dx, dy); ctx.restore(); } }
  }

  // ================= 1. ЗЕЛЁНОЕ ЧУДИЩЕ =================
  class BeastBoss extends Boss {
    constructor(x, feetY) { super('beast', x - 29, feetY - 74); this.dir = this.facing; this.targetX = x; this.tele = 0; this.teleType = ''; this.attackCount = 0; this.fxColor = 'green'; }
    enraged() { return this.hp <= this.maxHp * 0.5; }
    update(dt, G) {
      this.tick(dt); const p = G.player, W = G.world, A_ = this.arena;
      if (this.state === 'intro') { this.invuln = false; if (this.stateT > 0.9) { this.setState('idle'); this.stateT = 0.2; } return; }
      if (this.state === 'dying') {
        if (Math.random() < 0.4) BWC.FX.burst(this.cx + U.rand(-30, 30), this.cy + U.rand(-30, 30), 'green', 5, 160, { r: 9 });
        if (this.stateT > 1.3) { this.die(G); } return;
      }
      this.contactDmg = 0;
      if (this.state === 'idle') {
        // Commit to the direction shown by the warning, even when hit mid-charge.
        this.face(p);
        this.dir = this.facing;
        this.vx = U.approach(this.vx, 0, 1400 * dt); this.vy = Math.min(820, this.vy + 1750 * dt); W.moveBody(this, dt, false, { noWallCheck: true }); this.clampArena(10);
        if (this.stateT > (this.enraged() ? 0.42 : 0.68)) {
          this.attackCount++;
          const dist = Math.abs(p.cx - this.cx);
          if (dist < 120 && this.attackCount % 3 === 0) this.beginTele('swipe', 0.32);
          else if (this.attackCount % 2 === 1) {
            this.targetX = U.clamp(p.cx, A_.x1 + 70, A_.x2 - 70);
            this.beginTele('jump', 0.36);
          }
          else this.beginTele('charge', this.enraged() ? 0.42 : 0.55);
        }
      } else if (this.state === 'tele') {
        this.vx = 0; this.vy = Math.min(820, this.vy + 1750 * dt); W.moveBody(this, dt, false, { noWallCheck: true });
        if (this.stateT >= this.tele) this.launch();
      } else if (this.state === 'charge') {
        this.contactDmg = 1; this.vx = this.dir * (this.enraged() ? 420 : 350); this.vy = Math.min(820, this.vy + 1750 * dt);
        W.moveBody(this, dt, false, { noWallCheck: true });
        if (this.stateT > 0.05 && Math.random() < 0.5) BWC.FX.spawn({ x: this.cx - this.dir * 20, y: this.y + this.h - 4, life: 0.3, r: 10, color: 'green', type: 'spark' });
        const hitWall = (this.dir < 0 && this.x <= A_.x1 + 6) || (this.dir > 0 && this.x + this.w >= A_.x2 - 6);
        if (hitWall || this.onWallL || this.onWallR) { G.shake(12); G.hitStop(0.05); BWC.Audio.sfx('shock'); BWC.FX.burst(this.cx + this.dir * 30, this.cy, 'green', 14, 220); this.vx = 0; this.contactDmg = 0; this.setState('stun'); }
      } else if (this.state === 'jump') {
        this.contactDmg = 0; this.vy = Math.min(900, this.vy + 1900 * dt); W.moveBody(this, dt, false, { noWallCheck: true }); this.clampArena(6);
        if (this.onGround && this.stateT > 0.1) {
          this.vx = 0; G.shake(15); G.hitStop(0.06); BWC.Audio.sfx('shock');
          BWC.FX.ring(this.cx, this.y + this.h, '#ffd76a', 20, 150, 0.4, 6); BWC.FX.burst(this.cx, this.y + this.h, 'orange', 20, 280, { r: 9 });
          G.ents.push(new BWC.Ent.Shock(this.cx - 15, this.y + this.h - 26, -1, G));
          G.ents.push(new BWC.Ent.Shock(this.cx - 15, this.y + this.h - 26, 1, G));
          this.setState('stun');
        }
      } else if (this.state === 'swipe') {
        this.vx = 0; this.vy = Math.min(820, this.vy + 1750 * dt); W.moveBody(this, dt, false, { noWallCheck: true });
        if (this.stateT >= 0.26 && !this.didHit) {
          this.didHit = true; const box = { x: this.dir > 0 ? this.x + this.w - 10 : this.x - 86, y: this.y + 4, w: 96, h: 70 };
          BWC.Audio.sfx('attack'); BWC.FX.ring(this.cx + this.dir * 40, this.cy, '#ffffff', 10, 70, 0.22, 4);
          if (U.aabb(box, p) && p.alive) p.hurt(1, this.cx);
        }
        if (this.stateT >= 0.5) { this.didHit = false; this.setState('idle'); }
      } else if (this.state === 'stun') {
        this.vx = 0; this.vy = Math.min(820, this.vy + 1750 * dt); W.moveBody(this, dt, false, { noWallCheck: true });
        if (Math.random() < 0.15) BWC.FX.spawn({ x: this.cx + U.rand(-20, 20), y: this.y + 12, vy: -40, life: 0.5, r: 5, color: 'gold', type: 'spark' });
        if (this.stateT > (this.enraged() ? 0.7 : 0.95)) this.setState('idle');
      }
    }
    beginTele(type, time) { this.teleType = type; this.tele = time; this.setState('tele'); this.didHit = false; }
    launch() {
      if (this.teleType === 'jump') {
        this.setState('jump'); const g = 1900, tFly = 0.72; this.vy = -g * tFly / 2; this.vx = (this.targetX - this.cx) / tFly;
      } else if (this.teleType === 'charge') { this.setState('charge'); this.vx = this.dir * 350; }
      else { this.setState('swipe'); }
    }
    draw(ctx, G) {
      const S = A().SPR.beast; let spr = S.idle; const air = this.state === 'jump';
      if (this.state === 'tele' || this.state === 'stun' || this.state === 'swipe') spr = S.crouch; else if (air) spr = S.jump;
      if (this.state === 'dying') ctx.globalAlpha = Math.max(0, 1 - this.stateT / 1.3);
      const dx = Math.round(this.cx - 64), dy = Math.round(this.y + this.h - 128 + 2);
      A().drawGlow(ctx, this.enraged() ? 'red' : 'green', this.cx - 80, this.cy - 70, 90, 0.25 + 0.1 * Math.sin(this.t * 5));
      ctx.save(); if (this.dir < 0) { ctx.translate(Math.round(this.cx), 0); ctx.scale(-1, 1); ctx.drawImage(spr, -64, dy, 128, 128); if (this.flashT > 0) ctx.drawImage(A().whiteOf(spr), -64, dy, 128, 128); }
      else { ctx.drawImage(spr, dx, dy, 128, 128); if (this.flashT > 0) ctx.drawImage(A().whiteOf(spr), dx, dy, 128, 128); } ctx.restore();
      ctx.globalAlpha = 1;
      // телеграфы
      if (this.state === 'tele') {
        const k = Math.min(1, this.stateT / this.tele), bl = 0.45 + 0.35 * Math.sin(this.t * 26);
        ctx.save();
        if (this.teleType === 'charge') { const x0 = this.dir > 0 ? this.x + this.w : this.arena.x1, x1 = this.dir > 0 ? this.arena.x2 : this.x; ctx.globalAlpha = (0.14 + 0.22 * k) * bl; ctx.fillStyle = '#ff3b5a'; ctx.fillRect(x0, this.y + this.h - 58, x1 - x0, 58); ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ffb0bd'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, this.y + this.h - 57, x1 - x0 - 2, 56); }
        else if (this.teleType === 'jump') { ctx.globalAlpha = 0.25 + 0.35 * k * bl; ctx.strokeStyle = '#ffb0bd'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(this.targetX, this.y + this.h - 2, 64 * k + 14, 14, 0, 0, 7); ctx.stroke(); ctx.fillStyle = '#ff3b5a'; ctx.globalAlpha = 0.16 * bl; ctx.fill(); }
        else { const box = { x: this.dir > 0 ? this.x + this.w - 10 : this.x - 86, y: this.y + 4, w: 96, h: 70 }; ctx.globalAlpha = (0.16 + 0.24 * k) * bl; ctx.fillStyle = '#ff3b5a'; ctx.fillRect(box.x, box.y, box.w, box.h); }
        ctx.restore();
      }
      if (this.state === 'stun') { const cx = this.cx, cy = this.y - 6; ctx.save(); ctx.font = 'bold 20px Consolas, monospace'; ctx.fillStyle = '#ffe066'; ctx.textAlign = 'center'; ctx.fillText('★', cx - 14 + Math.sin(this.t * 9) * 8, cy + Math.cos(this.t * 9) * 3); ctx.fillText('★', cx + 14 + Math.cos(this.t * 9) * 8, cy + Math.sin(this.t * 9) * 3); ctx.restore(); }
    }
  }

  // ================= 2. ЭХО ЛЬВА666 =================
  class EchoBoss extends Boss {
    constructor(cx, cy) { super('echo', cx - 46, cy - 46); this.vx = 0; this.vy = 0; this.fade = 0; this.cdFan = 1.5; this.cdSlam = 0.6; this.pattern = 0; this.slamX = 0; this.fxColor = 'purple'; }
    enraged() { return this.hp <= this.maxHp * 0.5; }
    update(dt, G) {
      this.tick(dt); const p = G.player, A_ = this.arena; if (!A_) return;
      const groundY = A_.y2, hoverY = A_.y1 + 86 + Math.sin(this.t * 1.6) * 14;
      if (this.state === 'intro') { this.fade = Math.min(1, this.stateT / 0.8); this.invuln = this.stateT < 0.7; this.x = this.cx - this.w / 2; if (this.stateT > 1.0) { this.invuln = false; this.setState('hover'); } return; }
      if (this.state === 'dying') {
        this.fade = Math.max(0, 1 - this.stateT / 1.3); this.y += 30 * dt;
        if (Math.random() < 0.5) BWC.FX.burst(this.cx + U.rand(-40, 40), this.cy + U.rand(-40, 40), 'purple', 4, 170, { r: 10 });
        if (this.stateT > 1.3) this.die(G); return;
      }
      this.cdFan -= dt; this.cdSlam -= dt;
      if (this.state === 'hover') {
        const tx = U.clamp(p.cx, A_.x1 + 80, A_.x2 - 80);
        this.x = U.approach(this.x, tx - this.w / 2, (this.enraged() ? 110 : 78) * dt);
        this.y = U.approach(this.y, hoverY - this.h / 2, 200 * dt); this.fade = Math.min(1, this.fade + dt * 4);
        if (this.stateT > (this.enraged() ? 1.05 : 1.45)) {
          this.pattern++;
          if (this.cdSlam <= 0 && (this.pattern % 2 === 1 || this.cdFan > 0)) this.beginSlam(G, p); else if (this.cdFan <= 0) this.fireFan(G, p); else this.beginSlam(G, p);
        }
      } else if (this.state === 'telegraph') {
        this.x = U.approach(this.x, this.slamX - this.w / 2, 520 * dt); this.y = U.approach(this.y, (A_.y1 + 60) - this.h / 2, 300 * dt);
        if (this.stateT >= 0.56) {
          // удар
          const ax = this.slamX, bottom = groundY - 4; this.x = ax - this.w / 2; this.y = bottom - this.h;
          G.shake(15); G.hitStop(0.05); BWC.Audio.sfx('shock');
          BWC.FX.ring(ax, bottom - 10, '#c9a8ff', 20, 190, 0.45, 7); BWC.FX.burst(ax, bottom - 10, 'purple', 26, 320, { r: 10 });
          const hb = { x: ax - 62, y: bottom - 170, w: 124, h: 176 }; if (p.alive && U.aabb(hb, p)) p.hurt(1, ax);
          if (this.enraged()) { const side = p.cx >= ax ? 1 : -1; for (const s of [-1, 1]) { const zx = U.clamp(ax + s * 150 * side, A_.x1 + 60, A_.x2 - 60); G.spawnZone({ x: zx - 52, y: A_.y1, w: 104, h: groundY - A_.y1, delay: 0.5, dur: 0.2, dmg: 1, color: 'purple', onStrike: (z, GG) => { GG.shake(11); BWC.FX.burst(z.cx, groundY - 20, 'purple', 16, 260, { r: 9 }); } }); } }
          this.setState('exposed'); this.cdFan = Math.min(this.cdFan, 1.0);
        }
      } else if (this.state === 'exposed') {
        this.y = U.approach(this.y, groundY - this.h, 900 * dt);
        if (this.stateT > (this.enraged() ? 0.85 : 1.15)) { this.cdSlam = this.enraged() ? 1.3 : 2.1; this.setState('hover'); }
      } else if (this.state === 'charge') {
        if (this.stateT > 0.42) { this.fireFan(G, p); this.setState('hover'); }
      }
      if (this.state !== 'exposed' && this.state !== 'telegraph') this.y = U.approach(this.y, hoverY - this.h / 2, 220 * dt);
      if (this.state === 'hover' || this.state === 'charge') this.fade = Math.min(1, this.fade + dt * 3);
    }
    beginSlam(G, p) {
      const A_ = this.arena; this.slamX = U.clamp(p.cx, A_.x1 + 64, A_.x2 - 64); this.setState('telegraph');
      G.spawnZone({ x: this.slamX - 52, y: A_.y1, w: 104, h: A_.y2 - A_.y1, delay: 0.56, dur: 0.2, dmg: 1, color: 'purple', onStrike: null });
      BWC.Audio.sfx('teleport');
    }
    fireFan(G, p) {
      this.setState('charge'); this.cdFan = this.enraged() ? 2.4 : 3.0; BWC.Audio.sfx('shoot');
      const base = Math.atan2(p.cy - this.cy, p.cx - this.cx), n = this.enraged() ? 7 : 5, spread = 0.5, sp = 255;
      for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * (spread * 2 / (n - 1)); BWC.Ent.spawnProjectile(G, { x: this.cx, y: this.cy + 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 9, dmg: 1, owner: 'enemy', type: 'clot', color: 'purple', life: 4 }); }
      BWC.FX.burst(this.cx, this.cy + 20, 'purple', 10, 150, { r: 8 });
    }
    draw(ctx, G) {
      const A_ = A(), spr = A_.SPR.echo, dx = Math.round(this.cx - 72), dy = Math.round(this.cy - 72 + Math.sin(this.t * 2.2) * 3);
      ctx.save(); ctx.globalAlpha = 0.35; A_.drawGlow(ctx, 'purple', this.cx - 110, this.cy - 110, 110, 0.5 + (this.state === 'charge' ? 0.3 : 0) + 0.1 * Math.sin(this.t * 5)); ctx.restore();
      ctx.save(); ctx.globalAlpha = this.fade; if (this.state === 'charge') A_.drawGlow(ctx, 'red', this.cx - 60, this.cy - 40, 60, 0.5);
      ctx.drawImage(spr, dx, dy, 144, 144);
      if (this.flashT > 0) ctx.drawImage(A_.whiteOf(spr), dx, dy, 144, 144);
      ctx.restore();
      A_.drawGlow(ctx, 'red', this.cx - 12, this.cy + 6, 16, 0.6 + 0.2 * Math.sin(this.t * 8));
      // ореол глаза
      const gx = this.cx + 10, gy = this.cy + 10; A_.drawGlow(ctx, 'red', gx - 18, gy - 18, 18, 0.5 * this.fade + 0.15 * Math.sin(this.t * 6));
    }
  }

  // ================= 3. МУРКА-ТЕНЬ =================
  // Охота в три шага: тень тает -> портал отмечает новое место -> удар.
  // У каждой атаки свой читаемый телеграф, а после неё — окно, чтобы ответить.
  class MurkaBoss extends Boss {
    constructor(x, groundY) {
      super('murka', x - 20, groundY - 52);
      this.groundY = groundY; this.fade = 0; this.cd = 0; this.seq = 0; this.attack = 'claw';
      this.teleported = false; this.didHit = false; this.ringLeft = 0; this.ringT = 0;
      this.ringGap = 0; this.ringGap2 = 0; this.trapT = 0; this.stalkX = x; this.stalkDur = 0.36;
      this.slashes = []; this.phaseNames = { 2: 'Тень сгущается', 3: 'Лунная охота' }; this.fxColor = 'magenta';
    }
    get enrage() { return this.phase; }
    tele() { return this.phase >= 3 ? 0.44 : (this.phase === 2 ? 0.5 : 0.56); }
    recoverTime() { return this.phase >= 3 ? 0.85 : (this.phase === 2 ? 1.0 : 1.15); }
    update(dt, G) {
      this.tick(dt); const p = G.player, A_ = this.arena; if (!A_) return; this.groundY = A_.y2;
      for (let i = this.slashes.length - 1; i >= 0; i--) { this.slashes[i].t += dt; if (this.slashes[i].t > 0.34) this.slashes.splice(i, 1); }
      if (this.state === 'intro') {
        this.fade = Math.min(1, this.stateT / 0.7); this.invuln = this.stateT < 0.95;
        if (Math.random() < 0.6) BWC.FX.spawn({ x: this.cx + U.rand(-28, 28), y: this.cy + U.rand(-24, 20), vy: -U.rand(30, 90), life: 0.5, r: 8, color: 'magenta', type: 'spark' });
        if (this.stateT > 1.05) { this.invuln = false; this.beginStalk(G); }
        return;
      }
      if (this.state === 'dying') {
        this.fade = Math.max(0, 1 - this.stateT / 1.4);
        if (Math.random() < 0.6) BWC.FX.burst(this.cx + U.rand(-30, 30), this.cy + U.rand(-30, 30), 'magenta', 6, 190, { r: 9 });
        if (Math.random() < 0.35) BWC.FX.spawn({ x: this.cx + U.rand(-24, 24), y: this.y + this.h, vy: -U.rand(70, 170), life: 0.7, r: 8, color: 'white', type: 'spark' });
        if (this.stateT > 1.4) this.die(G);
        return;
      }
      if (this.state === 'phase') {
        this.fade = 1; this.invuln = true; this.contactDmg = 0;
        if (Math.random() < 0.6) BWC.FX.burst(this.cx + U.rand(-40, 40), this.cy + U.rand(-34, 34), 'magenta', 5, 240, { r: 9 });
        if (this.stateT > 0.95) { this.invuln = false; this.beginStalk(G); }
        return;
      }
      // отложенное кольцо фазы 3
      if (this.ringLeft > 0) { this.ringT -= dt; if (this.ringT <= 0) { this.ringLeft--; this.ringT = 0.5; this.fireRing(G, 14, this.ringGap2); } }
      if (this.state === 'stalk') {
        this.fade = Math.max(0, 1 - this.stateT / Math.max(0.12, this.stalkDur * 0.6));
        if (this.stateT >= this.stalkDur) { this.teleported = false; this.setState('appear'); }
      } else if (this.state === 'appear') {
        if (!this.teleported) { this.teleported = true; this.teleportTo(G); this.fade = 0; }
        this.fade = Math.min(1, this.fade + dt * 6); this.face(p);
        if (this.stateT >= 0.26) { this.chooseAttack(); this.didHit = false; this.setState('cast'); }
      } else if (this.state === 'cast') {
        const tele = this.tele();
        if (this.stateT >= tele && !this.didHit) {
          this.didHit = true;
          // В упор дальние заклинания превращаются в удар когтями: от залпа в лицо не уйти.
          if ((this.attack === 'fan' || this.attack === 'ring') && Math.abs(p.cx - this.cx) < 124) this.attack = 'claw';
          this.execute(G, p);
        }
        if (this.stateT >= tele + 0.14) { this.didHit = false; this.cd = this.recoverTime(); this.setState('recover'); }
      } else if (this.state === 'recover') {
        this.cd -= dt;
        if (this.phase >= 2) { this.trapT -= dt; if (this.trapT <= 0) { this.trapT = this.phase >= 3 ? 1.15 : 1.55; this.spawnTrap(G, p); } }
        if (this.cd <= 0) this.beginStalk(G);
      }
    }
    chooseAttack() {
      const seq = this.phase === 1 ? ['claw', 'fan', 'claw', 'fan']
        : this.phase === 2 ? ['claw', 'fan', 'ring', 'claw', 'fan', 'claw']
          : ['claw', 'fan', 'ring', 'claw', 'ring', 'fan'];
      this.attack = seq[this.seq % seq.length]; this.seq++;
    }
    beginStalk(G) {
      const A_ = this.arena, p = G.player; let nx = p.cx, best = -1;
      for (let i = 0; i < 10; i++) {
        const x = U.rand(A_.x1 + 80, A_.x2 - 80), d = Math.abs(x - p.cx);
        if (d > 200 && d < 560) { nx = x; best = 0; break; }
        if (d > best) { best = d; nx = x; }
      }
      this.stalkX = U.clamp(nx, A_.x1 + 70, A_.x2 - 70); this.stalkDur = this.phase >= 3 ? 0.3 : 0.36;
      this.setState('stalk'); this.invuln = true; this.contactDmg = 0;
      BWC.Audio.sfx('teleport'); BWC.FX.burst(this.cx, this.cy, 'magenta', 14, 210, { r: 9 }); BWC.FX.ring(this.cx, this.cy, '#ff4dd2', 10, 86, 0.32, 5);
    }
    teleportTo(G) {
      const A_ = this.arena;
      this.x = U.clamp(this.stalkX, A_.x1 + 40, A_.x2 - 40) - this.w / 2; this.y = this.groundY - this.h; this.vx = 0; this.vy = 0;
      this.invuln = false; this.fade = 0; this.contactDmg = 0;
      BWC.FX.ring(this.cx, this.cy, '#ff4dd2', 10, 96, 0.36, 5); BWC.FX.burst(this.cx, this.cy, 'magenta', 12, 180, { r: 8 });
    }
    execute(G, p) {
      if (this.attack === 'claw') this.doClaw(G, p);
      else if (this.attack === 'fan') this.doFan(G, p);
      else this.doRing(G, p);
    }
    doClaw(G, p) {
      const A_ = this.arena; BWC.Audio.sfx('attack');
      const n = this.phase >= 3 ? 3 : (this.phase === 2 ? 2 : 1), side = p.cx < (A_.x1 + A_.x2) / 2 ? 1 : -1;
      const xs = [p.cx]; if (n >= 2) xs.push(p.cx + side * 168); if (n >= 3) xs.push(p.cx - side * 168);
      const delay = this.phase >= 3 ? 0.5 : 0.56;
      for (const x0 of xs) {
        const zx = U.clamp(x0, A_.x1 + 46, A_.x2 - 46);
        G.spawnZone({ x: zx - 44, y: this.groundY - 138, w: 88, h: 138, delay, dur: 0.18, dmg: 1, color: 'red', onStrike: (z, GG) => { GG.shake(7); BWC.FX.burst(z.cx, z.y + z.h - 16, 'magenta', 16, 270, { r: 9 }); BWC.FX.ring(z.cx, z.y + z.h - 18, '#ff9be6', 8, 66, 0.3, 5); } });
        this.slashes.push({ x: zx, t: 0, dir: Math.sign(this.cx - zx) || 1 });
      }
    }
    doFan(G, p) {
      BWC.Audio.sfx('shoot'); const base = Math.atan2(p.cy - this.cy, p.cx - this.cx);
      const volleys = this.phase >= 2 ? 2 : 1, n = 5, sp = 232;
      for (let v = 0; v < volleys; v++) {
        const off = v === 0 ? 0 : 0.2;
        for (let i = 0; i < n; i++) {
          const a = base + off + (i - (n - 1) / 2) * 0.15;
          BWC.Ent.spawnProjectile(G, { x: this.cx + Math.cos(a) * 30, y: this.cy - 4 + Math.sin(a) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, dmg: 1, owner: 'enemy', type: 'clot', color: 'magenta', life: 4 });
        }
      }
      BWC.FX.burst(this.cx, this.cy - 4, 'magenta', 12, 170, { r: 8 });
    }
    doRing(G, p) {
      // разрыв кольца смотрит в сторону игрока: там всегда есть безопасный сектор.
      const ang = Math.atan2(p.cy - this.cy, p.cx - this.cx);
      this.ringGap = ang; this.ringGap2 = ang + 0.72;
      this.fireRing(G, this.phase >= 3 ? 14 : 12, this.ringGap);
      if (this.phase >= 3) { this.ringLeft = 1; this.ringT = 0.55; }
    }
    fireRing(G, n, gapC) {
      BWC.Audio.sfx('shoot'); const gapHalf = 0.46;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2; let d = a - gapC; d = Math.atan2(Math.sin(d), Math.cos(d));
        if (Math.abs(d) < gapHalf) continue;
        BWC.Ent.spawnProjectile(G, { x: this.cx + Math.cos(a) * 28, y: this.cy - 4 + Math.sin(a) * 28, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 8, dmg: 1, owner: 'enemy', type: 'clot', color: 'magenta', life: 4 });
      }
      BWC.FX.ring(this.cx, this.cy - 4, '#ff4dd2', 10, 70, 0.3, 5); BWC.FX.burst(this.cx, this.cy - 4, 'magenta', 10, 150, { r: 8 });
    }
    spawnTrap(G, p) {
      const A_ = this.arena; let x0 = U.rand(A_.x1 + 60, A_.x2 - 60);
      for (let i = 0; i < 6 && Math.abs(x0 - p.cx) < 92; i++) x0 = U.rand(A_.x1 + 60, A_.x2 - 60);
      const w = 74;
      G.spawnZone({ x: x0 - w / 2, y: this.groundY - 58, w, h: 58, delay: 0.95, dur: 0.2, dmg: 1, color: 'red', onStrike: (z, GG) => { BWC.Audio.sfx('seal'); BWC.FX.burst(z.cx, z.y + z.h - 12, 'magenta', 12, 220, { r: 8 }); } });
    }
    onHpChange(G) {
      const f = this.hp / this.maxHp; const np = f <= 0.33 ? 3 : (f <= 0.66 ? 2 : 1);
      if (np > this.phase) {
        this.phase = np; this.invuln = true; this.contactDmg = 0; this.ringLeft = 0; this.teleported = true; this.setState('phase');
        BWC.Audio.sfx('roar'); G.shake(18); G.hitStop(0.08);
        if (G.slowmo) G.slowmo(0.5, 0.4);
        if (G.flashScreen) G.flashScreen('#ff5ad2', 0.34);
        G.zoomPunch = Math.max(G.zoomPunch || 0, 0.1);
        BWC.FX.ring(this.cx, this.cy, '#ff4dd2', 14, 340, 0.6, 9); BWC.FX.ring(this.cx, this.cy, '#ffffff', 8, 190, 0.42, 5); BWC.FX.burst(this.cx, this.cy, 'magenta', 34, 340, { r: 10 });
        const p = G.player; if (p && p.alive) { const d = Math.sign(p.cx - this.cx) || 1; p.vx = d * 250; if (!p.onGround) p.vy = Math.min(p.vy, -140); }
        G.onBossPhase(this, np);
      }
    }
    drawAtmosphere(ctx, G) {
      const A_ = A(), a = this.arena; if (!a) return; const t = this.t;
      ctx.save();
      const g = ctx.createLinearGradient(0, a.y1, 0, a.y2);
      g.addColorStop(0, 'rgba(26,6,44,0.04)'); g.addColorStop(1, 'rgba(20,4,38,' + (0.24 + 0.08 * Math.sin(t * 2)).toFixed(3) + ')');
      ctx.fillStyle = g; ctx.fillRect(a.x1 - 60, a.y1, a.x2 - a.x1 + 120, a.y2 - a.y1 + 30);
      for (let i = 0; i < 10; i++) {
        const span = a.x2 - a.x1, x = a.x1 + ((i * 137 + t * 22 * (i % 2 ? 1 : -1)) % span + span) % span;
        const y = a.y2 - 30 - (i * 37) % 190 + Math.sin(t * 1.7 + i) * 14;
        A_.drawGlow(ctx, 'magenta', x - 22, y - 22, 24, 0.12 + 0.08 * Math.sin(t * 3 + i));
      }
      ctx.restore();
    }
    drawTelegraph(ctx, G, p) {
      if (!p) return;
      const tele = this.tele(), k = Math.min(1, this.stateT / tele), blink = 0.5 + 0.5 * Math.sin(this.t * 30);
      const near = Math.abs(p.cx - this.cx) < 124;
      ctx.save();
      if (this.attack === 'fan' && !near) {
        const base = Math.atan2(p.cy - this.cy, p.cx - this.cx), volleys = this.phase >= 2 ? 2 : 1, n = 5;
        ctx.lineCap = 'round'; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -this.stateT * 120;
        for (let v = 0; v < volleys; v++) {
          const off = v === 0 ? 0 : 0.2;
          for (let i = 0; i < n; i++) {
            const a = base + off + (i - (n - 1) / 2) * 0.15;
            ctx.globalAlpha = 0.16 + 0.42 * k * (0.6 + 0.4 * blink); ctx.strokeStyle = '#ff7fe0'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(this.cx + Math.cos(a) * 30, this.cy - 4 + Math.sin(a) * 30); ctx.lineTo(this.cx + Math.cos(a) * 330, this.cy - 4 + Math.sin(a) * 330); ctx.stroke();
          }
        }
        ctx.setLineDash([]);
      } else if (this.attack === 'ring' && !near) {
        const ang = Math.atan2(p.cy - this.cy, p.cx - this.cx), gapC = ang, gapHalf = 0.46, n = this.phase >= 3 ? 14 : 12, R = 92;
        ctx.globalAlpha = 0.24 + 0.46 * k * (0.6 + 0.4 * blink);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2; let d = a - gapC; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < gapHalf) continue;
          ctx.fillStyle = '#ff7fe0'; ctx.beginPath(); ctx.arc(this.cx + Math.cos(a) * R, this.cy - 4 + Math.sin(a) * R, 4 + 3 * k, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 0.34 + 0.26 * Math.sin(this.t * 16); ctx.strokeStyle = '#8fffd0'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(this.cx, this.cy - 4, R, gapC - gapHalf, gapC + gapHalf); ctx.stroke();
      } else {
        // ближний удар: клинки-когти у Мурки
        ctx.globalAlpha = 0.22 + 0.42 * k * blink; ctx.strokeStyle = '#ff9be6'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const yy = this.y + 12 + i * 12; ctx.beginPath(); ctx.moveTo(this.cx - 28, yy); ctx.lineTo(this.cx + 28, yy + 7); ctx.stroke(); }
      }
      ctx.restore();
    }
    draw(ctx, G) {
      const A_ = A(), t = this.t, p = G.player;
      // портал, отмечающий место появления
      if (this.state === 'stalk') {
        const gx = this.stalkX, gy = this.groundY, k = Math.min(1, this.stateT / this.stalkDur);
        ctx.save();
        BWC.Art.drawGlow(ctx, 'magenta', gx - 46, gy - 74, 52, 0.4 + 0.25 * k);
        ctx.fillStyle = 'rgba(20,4,36,.62)'; ctx.beginPath(); ctx.ellipse(gx, gy - 26, 20 + 8 * k, 26 + 10 * k, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 22); ctx.strokeStyle = '#ff4dd2'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(gx, gy - 26, 26 + 10 * k, 30 + 12 * k, 0, 0, 7); ctx.stroke();
        ctx.fillStyle = '#ff9be6'; ctx.beginPath(); ctx.arc(gx - 8, gy - 30, 3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(gx + 8, gy - 30, 3, 0, 7); ctx.fill();
        ctx.restore();
      }
      // следы когтей
      for (const s of this.slashes) {
        const k = s.t / 0.34, a = 1 - k; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ff9be6'; ctx.lineWidth = 5 + 3 * (1 - k); ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(s.x + i * 22 - s.dir * 18, this.groundY - 130 - i * 10 + k * 22); ctx.lineTo(s.x + i * 22 + s.dir * 16, this.groundY - 18 + i * 6 + k * 20); ctx.stroke(); }
        ctx.restore();
      }
      if (this.state === 'phase') { const k = this.stateT; A_.drawGlow(ctx, 'magenta', this.cx - 120 - k * 60, this.cy - 120 - k * 60, 120 + k * 80, Math.max(0, 0.6 - k * 0.5)); }
      const atk = this.state === 'cast', pose = atk ? 'atk' : (Math.floor(t * 2) % 2 ? 'idle1' : 'idle0'), spr = A_.SPR.murka[pose];
      const dx = Math.round(this.cx - 48), dy = Math.round(this.y + this.h - 96 + 2);
      if (this.fade > 0.02) {
        A_.drawGlow(ctx, 'magenta', this.cx - 60, this.cy - 50, 66, 0.28 + (atk ? 0.3 : 0.05) * Math.sin(t * 8));
        ctx.save(); ctx.globalAlpha = this.fade;
        if (this.facing > 0) { ctx.translate(Math.round(this.cx), 0); ctx.scale(-1, 1); ctx.drawImage(spr, -48, dy, 96, 96); if (this.flashT > 0) ctx.drawImage(A_.whiteOf(spr), -48, dy, 96, 96); }
        else { ctx.drawImage(spr, dx, dy, 96, 96); if (this.flashT > 0) ctx.drawImage(A_.whiteOf(spr), dx, dy, 96, 96); }
        ctx.restore();
      }
      if (atk) this.drawTelegraph(ctx, G, p);
    }
  }

  // ================= 4. ЛЕВ666 — ЯДРО ПУСТОТЫ =================
  class LionBoss extends Boss {
    constructor(cx, cy) {
      super('lion', cx - 75, cy - 75); this.homeX = cx; this.homeY = cy; this.roarT = 0; this.atkT = 1.2; this.pattern = 0; this.cd = 1.4;
      this.illusion = null; this.illusionRespawn = 0; this.phase3Started = false; this.aimY = cy; this.lasersLeft = 0; this.illHits = 0; this.torgAsked = false; this.torgT = 0; this.fxColor = 'red'; this.phaseNames = { 1: 'Отрицание', 2: 'Гнев', 3: 'Торг' };
    }
    get pct() { return this.hp / this.maxHp; }
    update(dt, G) {
      this.tick(dt); const p = G.player, A_ = this.arena; if (!A_) return;
      this.roarT = Math.max(0, this.roarT - dt);
      // парение
      const tx = this.homeX + Math.sin(this.t * 0.5) * 190, ty = this.homeY + Math.sin(this.t * 0.9) * 22;
      if (this.state !== 'dying') { this.x = U.approach(this.x, tx - this.w / 2, 90 * dt); this.y = U.approach(this.y, ty - this.h / 2, 70 * dt); }
      if (this.state === 'intro') { this.invuln = this.stateT < 1.2; if (this.stateT > 1.6) { this.invuln = false; this.setState('idle'); } return; }
      if (this.state === 'dying') {
        if (Math.random() < 0.5) BWC.FX.burst(this.cx + U.rand(-70, 70), this.cy + U.rand(-70, 70), Math.random() < 0.5 ? 'red' : 'purple', 5, 240, { r: 11 });
        if (this.stateT > 1.4) this.die(G); return;
      }
      if (this.phase === 2 && this.invuln && this.roarT <= 0) this.invuln = false;
      if (this.phase === 3) { this.updatePhase3(dt, G, p); return; }
      this.cd -= dt;
      if (this.cd <= 0) { this.pattern++; this.doAttack(G, p); }
    }
    doAttack(G, p) {
      const ph = this.phase;
      if (ph === 1) {
        if (this.pattern % 3 === 2) this.arcFan(G, p); else this.aimFan(G, p, 7, 0.62, 250);
        this.cd = 1.55; this.roarT = 0.4;
      } else {
        const m = this.pattern % 3;
        if (m === 0) this.laserColumns(G, p);
        else if (m === 1) { this.paws(G, p); this.aimFan(G, p, 7, 0.6, 262); }
        else { this.aimFan(G, p, 9, 0.7, 270); }
        this.cd = 1.35; this.roarT = 0.45;
      }
    }
    aimFan(G, p, n, spread, sp) {
      BWC.Audio.sfx('shoot'); const base = Math.atan2(p.cy - this.cy, p.cx - this.cx);
      for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * (spread * 2 / (n - 1)); BWC.Ent.spawnProjectile(G, { x: this.cx, y: this.cy + 40, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 11, dmg: 1, owner: 'enemy', type: 'clot', color: 'purple', life: 5 }); }
      BWC.FX.burst(this.cx, this.cy + 40, 'purple', 16, 200, { r: 9 });
    }
    arcFan(G, p) {
      BWC.Audio.sfx('shoot'); const n = 11;
      for (let i = 0; i < n; i++) { const a = Math.PI * 0.18 + i / (n - 1) * Math.PI * 0.64 + (Math.sin(this.t) * 0.1); BWC.Ent.spawnProjectile(G, { x: this.cx, y: this.cy + 30, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, r: 10, dmg: 1, owner: 'enemy', type: 'clot', color: 'red', life: 5 }); }
    }
    laserColumns(G, p) {
      BWC.Audio.sfx('teleport'); const A_ = this.arena; const xs = [p.cx];
      let tries = 0; while (xs.length < 3 && tries++ < 20) { const x = U.rand(A_.x1 + 60, A_.x2 - 60); if (xs.every(v => Math.abs(v - x) > 110)) xs.push(x); }
      for (const x of xs) G.spawnZone({ x: U.clamp(x - 24, A_.x1, A_.x2 - 48), y: A_.y1, w: 48, h: A_.y2 - A_.y1, delay: 0.78, dur: 0.3, dmg: 1, color: 'red', onStrike: (z, GG) => { GG.shake(9); BWC.FX.burst(z.cx, z.cy, 'red', 10, 200, { r: 9 }); } });
    }
    paws(G, p) {
      BWC.Audio.sfx('teleport'); const A_ = this.arena; const y = U.clamp(p.cy - 36, A_.y1 + 40, A_.y2 - 110);
      G.spawnZone({ x: A_.x1, y, w: 250, h: 72, delay: 0.6, dur: 0.22, dmg: 1, color: 'red' });
      G.spawnZone({ x: A_.x2 - 250, y: y + (p.cy < A_.y1 + 180 ? 90 : -70), w: 250, h: 72, delay: 0.78, dur: 0.22, dmg: 1, color: 'red' });
    }
    // ---- Фаза 3: Торг ----
    startPhase3(G) {
      this.phase = 3; this.phase3Started = true; this.invuln = true; this.roarT = 0.8; this.cd = 1.4; this.lasersLeft = 0; this.illusion = null; this.illusionRespawn = 1.0;
      this.illHits = 0; this.torgAsked = false; this.torgT = 0;
      // Каждая попытка Торга начинается с чистого листа: выбор можно сделать заново.
      if (G.flags) { delete G.flags.c_final; delete G.flags.badEnded; }
      BWC.Audio.sfx('roar'); G.shake(16);
    }
    spawnIllusion(G) {
      const p = G.player; this.illusion = { cx: 640 + U.rand(-160, 160), cy: 110, t: 0, alpha: 0, alive: true, size: 68, cdHit: 0 };
    }
    updatePhase3(dt, G, p) {
      // Финальный выбор «Торг»: один раз за попытку, до появления иллюзии.
      this.torgT += dt;
      if (!this.torgAsked && !G.scriptBusy() && this.torgT > 0.55 && !G.flags.badEnded) {
        this.torgAsked = true;
        G.runScript(BWC.Story.L8_torg(), () => { if (G.flags.c_final === 'strike') G.playBadEnding(); });
        return;
      }
      this.cd -= dt; const A_ = this.arena;
      if (this.cd <= 0) { this.cd = 2.5; this.aimFan(G, p, 5, 0.5, 215); this.roarT = 0.35; }
      if (!this.illusion && this.illusionRespawn > 0) { this.illusionRespawn -= dt; if (this.illusionRespawn <= 0) { this.spawnIllusion(G); G.onLionIllusion(true); } }
      const il = this.illusion;
      if (il) {
        il.t += dt; il.alpha = Math.min(1, il.alpha + dt * 2.2);
        const dx = p.cx - il.cx, dy = p.cy - il.cy, d = Math.hypot(dx, dy) || 1;
        if (d > 78) { il.cx += dx / d * 46 * dt; il.cy += dy / d * 46 * dt; }
        // проверка попаданий игрока по иллюзии
        if (il.alive) {
          let hit = false;
          for (const e of G.ents) { if (e.kind === 'projectile' && e.owner === 'player' && !e.dead && Math.hypot(e.cx - il.cx, e.cy - il.cy) < 52) { hit = true; e.dead = true; break; } }
          if (p.state === 'attack' && p.attackT >= p.cfg.atkActive[0] && p.attackT <= p.cfg.atkActive[1]) { if (Math.hypot(p.cx + p.facing * 30 - il.cx, p.cy - il.cy) < 78) hit = true; }
          if (hit) {
            this.illHits++;
            BWC.Audio.sfx('fail'); BWC.FX.burst(il.cx, il.cy, 'white', 24, 220, { r: 9 }); BWC.FX.ring(il.cx, il.cy, '#ffffff', 10, 90, 0.35, 5);
            if (this.illHits >= 3) { G.playBadEnding(); return; }
            G.onLionIllusion(false); this.illusion = null; this.illusionRespawn = 1.5;
          }
        }
      }
    }
    canHug(p) {
      const il=this.illusion;
      return this.phase===3 && il && il.alive && Math.hypot(p.cx-il.cx,p.cy-il.cy)<=100;
    }
    tryHug(G) {
      const il = this.illusion; if (this.phase !== 3 || !il || !il.alive) return false;
      if (this.canHug(G.player)) {
        il.alive = false; this.illusion = null; this.invuln = true; G.onLionHug(); return true;
      }
      return false;
    }
    applyDamage(dmg, dir, G) {
      if (this.phase === 3) { if (this.iframeT <= 0) { this.iframeT = 0.4; BWC.FX.text(this.cx, this.cy, 'Его не победить силой…', '#ffd76a'); } return false; }
      return super.applyDamage(dmg, dir, G);
    }
    onHpChange(G) {
      const f = this.pct;
      if (this.phase === 1 && f <= 0.66) { this.phase = 2; this.invuln = true; this.setState('idle'); this.cd = 1.5; this.roarT = 1.1; BWC.Audio.sfx('roar'); G.shake(18); G.hitStop(0.1); BWC.FX.ring(this.cx, this.cy, '#ff3355', 20, 420, 0.6, 10); G.onBossPhase(this, 2); }
      else if (this.phase === 2 && f <= 0.33) { this.startPhase3(G); G.onBossPhase(this, 3); }
    }
    draw(ctx, G) {
      const A_ = A(); const roar = this.roarT > 0 || this.phase === 3; const spr = A_.SPR.lion[roar ? 1 : 0];
      const dx = Math.round(this.cx - 128), dy = Math.round(this.cy - 128 + Math.sin(this.t * 1.3) * 6);
      A_.drawGlow(ctx, this.phase === 3 ? 'red' : 'purple', this.cx - 190, this.cy - 180, 190, 0.32 + 0.08 * Math.sin(this.t * 3));
      if (this.phase === 2) { for (let i = 0; i < 3; i++) { const a = this.t * 1.4 + i * 2.1, ox = this.cx + Math.cos(a) * 150, oy = this.cy + Math.sin(a) * 90; A_.drawGlow(ctx, 'red', ox - 20, oy - 20, 20, 0.75); ctx.fillStyle = '#ffb0bd'; ctx.beginPath(); ctx.arc(ox, oy, 5, 0, 7); ctx.fill(); } }
      ctx.save(); ctx.globalAlpha = this.state === 'dying' ? Math.max(0, 1 - this.stateT / 1.4) : 1;
      ctx.drawImage(spr, dx, dy, 256, 256); if (this.flashT > 0) ctx.drawImage(A_.whiteOf(spr), dx, dy, 256, 256);
      ctx.restore();
      // иллюзия дочери
      const il = this.illusion;
      if (il) {
        const A2 = A(); ctx.save(); ctx.globalAlpha = il.alpha;
        A2.drawGlow(ctx, 'cyan', il.cx - 70, il.cy - 70, 74, 0.45 + 0.15 * Math.sin(il.t * 5));
        const arr = A2.SPR.daughter.idle; const s = arr[Math.floor(il.t * 1.5) % 2];
        ctx.drawImage(s, Math.round(il.cx - 34), Math.round(il.cy - 34 + Math.sin(il.t * 2.4) * 5), 68, 68);
        ctx.restore();
        const near = this.canHug(G.player);
        ctx.save(); ctx.textAlign = 'center'; ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,20,.9)'; ctx.fillStyle = near ? '#9dffd0' : '#f3ecff';
        const msg = near ? 'E — обнять' : 'Это она…'; ctx.strokeText(msg, il.cx, il.cy - 46); ctx.fillText(msg, il.cx, il.cy - 46); ctx.restore();
      }
    }
  }

  BWC.Bosses = {
    create(type, G, opts) {
      opts = opts || {};
      if (type === 'beast') return new BeastBoss(opts.x, opts.y);
      if (type === 'echo') return new EchoBoss(opts.x, opts.y);
      if (type === 'murka') return new MurkaBoss(opts.x, opts.y);
      if (type === 'lion') return new LionBoss(opts.x, opts.y);
      return null;
    },
    Boss, BeastBoss, EchoBoss, MurkaBoss, LionBoss
  };
})();
