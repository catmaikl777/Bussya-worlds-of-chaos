(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const U = BWC.U, T = 32, FX = BWC.FX;

  class Player {
    constructor(G, char, x, y) {
      this.G = G; this.char = char || 'mother'; this.cfg = BWC.CFG.PLAYER[this.char];
      this.w = this.cfg.hitW; this.h = this.cfg.hitH;
      this.x = x; this.y = y - this.h;
      this.vx = 0; this.vy = 0; this.facing = 1;
      this.onGround = false; this.onWallL = false; this.onWallR = false; this.wallDir = 0;
      this.wallRepeatT = 0; this.wallBoostT = 0; this.climbStep = 0;
      this.maxHp = this.cfg.hp; this.hp = this.maxHp; this.maxMana = this.cfg.mana; this.mana = this.maxMana;
      this.state = 'idle'; this.stateT = 0; this.attackT = 0; this.attackIndex = 0; this.attackHitIds = new Set(); this.atkCdT = 0; this.comboT = 0; this.attackAnim = 0;
      this.castT = 0; this.castKind = '';
      this.dashT = 0; this.dashCdT = 0; this.dashDx = 1; this.dashDy = 0; this.dashKind = 'basic'; this.dashHit = new Set(); this.dashTrailT = 0;
      this.invulnT = 0; this.coyoteT = 0; this.jumpBufT = 0; this.jumpsUsed = 0; this.wallCoyoteT = 0; this.wallLockT = 0;
      this.specialCdT = 0; this.animT = 0; this.deadT = 0; this.hidden = false; this.hurtT = 0; this.facingLockT = 0; this.landT = 0; this.wallSliding = false;
      this._perf = false;
    }
    get alive() { return this.state !== 'dead'; }
    get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
    ab(name) { return !!this.G.abilities()[name]; }
    hasVision() { return this.ab('vision'); }
    hasFlash() { return this.char === 'mother' && this.ab('flash'); }
    canDouble() { return this.char === 'daughter' || this.char === 'koto' ? true : this.ab('doubleJump'); }
    hasGaze() { return this.char === 'daughter'; }
    hasEDash() { return this.ab('emeraldDash'); }
    setChar(char) {
      const oldCx = this.cx, oldBottom = this.y + this.h;
      this.char = char; this.cfg = BWC.CFG.PLAYER[char];
      const ratio = this.hp / this.maxHp;
      this.w = this.cfg.hitW; this.h = this.cfg.hitH;
      this.maxHp = this.cfg.hp; this.maxMana = this.cfg.mana;
      this.hp = Math.max(1, Math.round(this.maxHp * Math.max(0.35, ratio)));
      this.x = oldCx - this.w / 2; this.y = oldBottom - this.h;
      this.state = 'idle'; this.vx = 0; this.vy = 0; this.dashT = 0; this.attackT = 0;
      this.mana = Math.min(this.maxMana, this.mana);
    }
    restore(hp, mana) { this.maxHp = this.cfg.hp; this.hp = hp !== undefined ? Math.min(this.maxHp, hp) : this.maxHp; this.maxMana = this.cfg.mana; this.mana = mana !== undefined ? Math.min(this.maxMana, mana) : this.maxMana; }

    update(dt, I) {
      const G = this.G, W = G.world, c = this.cfg, fly = this.char === 'koto';
      this.animT += dt;
      this.wallRepeatT = Math.max(0, this.wallRepeatT - dt);
      this.wallBoostT = Math.max(0, this.wallBoostT - dt);
      this.wallSliding = false;
      if (this.state === 'dead') { this.deadT += dt; if (!fly) { this.vy = Math.min(700, this.vy + 1700 * dt); W.moveBody(this, dt, false, { noWallCheck: true }); } return; }
      if (this.invulnT > 0) this.invulnT -= dt;
      if (this.dashCdT > 0) this.dashCdT -= dt;
      if (this.atkCdT > 0) this.atkCdT -= dt;
      if (this.specialCdT > 0) this.specialCdT -= dt;
      if (this.facingLockT > 0) this.facingLockT -= dt;
      if (this.state === 'hurt' && (this.hurtT -= dt) <= 0) this.state = 'idle';
      if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.comboCount = 0; }
      if (this.landT > 0) this.landT -= dt;
      this.mana = Math.min(this.maxMana, this.mana + c.regen * dt * (BWC.options.assist ? 1.6 : 1));

      const mx = I.moveX(), my = I.moveY();
      const jumpDown = I.down('jump'), jumpP = I.pressed('jump');

      // ===== СПЕЦСПОСОБНОСТИ И ПЕРЕКЛЮЧАТЕЛИ =====
      if (I.pressed('vision') && this.hasVision()) G.toggleVision();
      if (I.pressed('swap') && G.canSwap()) G.swapCharacter();
      if (I.pressed('special') && this.state !== 'hurt') this.trySpecial(fly);
      // Accept a tap just before reaching an action. Never carry a tap into a new map.
      if (I.pressed('interact')) G.interactBuffer = .14;
      if (G.interactBuffer > 0) {
        G.interactBuffer = Math.max(0, G.interactBuffer-dt);
        if (G.actionAt(this) || !G.interactBuffer) {
          G.interactBuffer=0;
          G.tryInteract(this);
          if (G.player !== this || G.state !== 'play' || G.scriptBusy()) return;
        }
      }

      // ===== РЫВОК =====
      if (I.pressed('dash') && this.dashCdT <= 0 && this.state !== 'hurt' && this.state !== 'dash') {
        let kind = 'basic', ok = true;
        if (fly) { kind = 'basic'; this.mana = Math.max(0, this.mana - 0); this.dashCdT = this.cfg.dashCd * 0.7; }
        else if (this.hasEDash()) {
          if (this.mana >= c.eDashCost) { this.mana -= c.eDashCost; kind = 'emerald'; this.dashCdT = c.eDashCd; }
          else { kind = 'basic'; this.dashCdT = c.dashCd * 1.6; FX.text(this.cx, this.y - 10, 'Мало маны', '#8fdcff'); BWC.Audio.sfx('nomana'); ok = false; }
        } else { kind = 'basic'; this.dashCdT = c.dashCd; }
        if (ok) {
          let dx = mx !== 0 ? Math.sign(mx) : this.facing, dy = 0;
          if (fly && (my !== 0 || mx !== 0)) { const m = Math.hypot(mx, my) || 1; dx = mx / m; dy = my / m; if (mx === 0 && my === 0) { dx = this.facing; dy = 0; } }
          else if (!fly && my < -0.5 && !this.onGround && mx === 0) { dx = this.facing; }
          const m = Math.hypot(dx, dy) || 1; this.dashDx = dx / m; this.dashDy = dy / m;
          this.dashKind = kind; this.dashT = kind === 'emerald' ? c.eDashTime : c.dashTime; this.state = 'dash'; this.stateT = 0; this.dashHit.clear(); this._perf = false;
          this.facing = this.dashDx !== 0 ? Math.sign(this.dashDx) : this.facing;
          this.vy = 0; this.vx = 0;
          this.invulnT = Math.max(this.invulnT, this.dashT + (kind === 'emerald' ? 0.06 : 0.07));
          BWC.Audio.sfx(kind === 'emerald' ? 'edash' : 'dash');
          FX.burst(this.cx, this.cy, kind === 'emerald' ? 'green' : 'cyan', 8, 120, { r: 7, life: 0.3 });
          if (kind === 'emerald') FX.ring(this.cx, this.cy, '#5ff2b4', 6, 44, 0.25, 4);
        }
      }

      // ===== РЫВОК В ПРОЦЕССЕ =====
      if (this.state === 'dash') {
        this.dashT -= dt; this.stateT += dt;
        const sp = this.dashKind === 'emerald' ? c.eDashSpeed : c.dashSpeed;
        this.vx = this.dashDx * sp; this.vy = this.dashDy * sp;
        W.moveBody(this, dt, G.visionOn(), { noWallCheck: true });
        this.onGround = false;
        this.dashTrailT -= dt;
        if (this.dashTrailT <= 0) { this.dashTrailT = 0.03; FX.spawn({ x: this.cx, y: this.cy, life: 0.22, r: 14, color: this.dashKind === 'emerald' ? 'green' : 'cyan', type: 'spark' }); }
        if (this.dashKind === 'emerald') {
          for (const e of G.ents) {
            if (e.dead || !e.isEnemy || e.invuln || this.dashHit.has(e.id)) continue;
            if (U.aabb(this, { x: e.x - 4, y: e.y - 4, w: e.w + 8, h: e.h + 8 })) { this.dashHit.add(e.id); e.applyDamage(3, Math.sign(this.dashDx) || 1, G); FX.burst(this.cx, this.cy, 'green', 8, 160); }
          }
          // взлом кодов и снятие печатей рывком
          for (const [tx, ty] of this._cellsOver()) { const ch = W.tileAt(tx, ty); if (ch === 'S' || ch === 'K') { /* только взгляд/вспышка */ } }
        }
        if (this.dashT <= 0 || this.onWallL || this.onWallR) {
          this.state = 'idle'; this.vx = this.dashDx * c.speed * 0.55; this.vy = this.dashDy !== 0 ? this.dashDy * 120 : 0;
        }
        if (this.hiddenCheck()) this.hidden = true;
        return;
      }

      // ===== АТАКА =====
      if (I.pressed('attack')) this.attackBuffer = 0.14;
      if (this.attackBuffer > 0) {
        this.attackBuffer -= dt;
        if (this.atkCdT <= 0 && this.state === 'idle') { this.attackBuffer = 0; this.startAttack(); }
      }
      if (this.state === 'attack') {
        this.attackT += dt; this.attackAnim += dt;
        const act = c.atkActive;
        if (this.attackT >= act[0] && this.attackT <= act[1]) {
          const dmg = c.atkDmg[this.attackIndex]; const bw = c.atkBox[0], bh = c.atkBox[1];
          const box = { x: this.facing > 0 ? this.x + this.w - 6 : this.x - bw + 6, y: this.cy - bh / 2 + (this.attackIndex === 2 ? 2 : 0), w: bw, h: bh };
          G.applyPlayerMelee(this, box, dmg, this.attackIndex);
          if (!this._slashFx && this.attackT > act[0] + 0.01) { this._slashFx = true; FX.spawn({ x: box.x + (this.facing > 0 ? 6 : bw - 6), y: box.y + bh / 2, vx: this.facing * 30, vy: 0, life: 0.16, r: 22, color: this.attackIndex === 2 ? 'gold' : 'green', type: 'spark' }); }
        }
        if (this.attackT >= c.atkTime) { this.state = 'idle'; this.atkCdT = c.atkCd; this._slashFx = false; }
      }

      // ===== КАСТ =====
      if (this.state === 'cast') { this.castT -= dt; if (this.castT <= 0) this.state = 'idle'; }

      // ===== ДВИЖЕНИЕ =====
      const locked = this.state === 'hurt' || this.wallLockT > 0;
      if (fly) {
        const tx = (locked ? 0 : mx) * c.speed, ty = (locked ? 0 : my) * c.speed;
        this.vx = U.approach(this.vx, tx, c.accel * dt); this.vy = U.approach(this.vy, ty, c.accel * dt);
        if (mx !== 0 && this.facingLockT <= 0) this.facing = mx > 0 ? 1 : -1;
        W.moveBody(this, dt, G.visionOn(), { noWallCheck: true });
        this.onGround = false;
        this._postMove(dt, I, fly);
        return;
      }
      if (this.wallLockT > 0) this.wallLockT -= dt;
      const canControl = !locked && this.wallLockT <= 0 && this.state !== 'hurt';
      const target = (canControl ? mx : 0) * c.speed;
      let accel;
      if (this.onGround) accel = (canControl && mx !== 0) ? c.accel : c.decel;
      else accel = (canControl && mx !== 0) ? c.airAccel : c.airDecel;
      if (this.state === 'attack' || this.state === 'cast') accel *= 0.5;
      if (this.wallLockT <= 0) this.vx = U.approach(this.vx, target, accel * dt);
      if (mx !== 0 && this.facingLockT <= 0 && this.state !== 'attack' && this.state !== 'cast') this.facing = mx > 0 ? 1 : -1;

      // ===== ПРЫЖОК =====
      if (jumpP) this.jumpBufT = BWC.CFG.JUMP_BUFFER;
      if (this.onGround) { this.coyoteT = BWC.CFG.COYOTE; this.jumpsUsed = 0; } else if (this.coyoteT > 0) this.coyoteT -= dt;
      // Probe the current position, not the previous horizontal collision:
      // the latter can still be set for one frame above a ledge.
      const side = this.wallSide(W, mx);
      const pressing = side && side * mx > 0.2;
      if (this.onGround) this.wallCoyoteT = 0;
      else if (side && this.wallLockT <= 0 && this.wallRepeatT <= 0) {
        this.wallDir = side;
        this.wallCoyoteT = BWC.CFG.WALL_GRACE;
      } else this.wallCoyoteT = Math.max(0, this.wallCoyoteT - dt);
      if (side && !this.onGround && this.state === 'idle' && this.wallLockT <= 0 && side * mx >= -0.2) {
        this.wallSliding = this.vy >= -140;
        if (this.wallSliding) {
          this.facing = side;
          this.vy = Math.min(this.vy, pressing ? 72 : c.wallSlide);
        }
      }
      // Holding toward the wall chains short kicks. Releasing the direction
      // leaves a normal outward jump available, even just after detaching.
      const repeat = pressing && jumpDown && this.wallRepeatT <= 0 && this.vy >= -165 && this.state === 'idle';
      if ((this.jumpBufT > 0 || repeat) && this.state !== 'hurt') {
        if (this.onGround || this.coyoteT > 0) {
          this.vy = c.jumpVel; this.onGround = false; this.coyoteT = 0; this.jumpBufT = 0; this.jumpsUsed = 1; BWC.Audio.sfx('jump');
          FX.burst(this.cx, this.y + this.h, 'white', 5, 70, { r: 5, life: 0.25 });
        } else if (this.wallCoyoteT > 0 && !this.wallRepeatT) {
          const wd = this.wallDir, climbing = wd * mx > 0.2;
          this.vx = -wd * (climbing ? BWC.CFG.WALL_KICK : c.wallJumpX);
          this.vy = climbing ? -BWC.CFG.WALL_RISE : c.wallJumpY;
          this.facing = climbing ? wd : -wd;
          this.wallLockT = climbing ? 0.035 : BWC.CFG.WALL_LOCK;
          this.wallRepeatT = BWC.CFG.WALL_REPEAT;
          this.wallBoostT = 0.21;
          this.wallSliding = false; this.climbStep ^= 1;
          this.jumpBufT = 0; this.jumpsUsed = 1; this.wallCoyoteT = 0;
          BWC.Audio.sfx('walljump');
          FX.burst(this.cx + wd * this.w / 2, this.cy, 'white', 7, 110, { r: 6, life: 0.3 });
        } else if (!side && this.canDouble() && this.jumpsUsed < 2) {
          this.vy = c.doubleJumpVel; this.jumpsUsed = 2; this.jumpBufT = 0; BWC.Audio.sfx('djump');
          FX.ring(this.cx, this.y + this.h - 4, '#bff7e6', 6, 40, 0.28, 4); FX.burst(this.cx, this.y + this.h, 'green', 8, 110, { r: 6, life: 0.3 });
        }
      }
      // переменная высота прыжка
      if (!jumpDown && this.vy < -230 && this.wallBoostT <= 0) this.vy = U.approach(this.vy, -230, 4200 * dt);

      const gravScale = (G.levelDef && G.levelDef.gravity) || 1;
      this.vy = Math.min(BWC.CFG.MAX_FALL, this.vy + BWC.CFG.GRAVITY * gravScale * dt);
      const prevVy = this.vy, wasGround = this.onGround;
      W.moveBody(this, dt, G.visionOn(), {});
      if (this.onGround && !wasGround && prevVy > 420) { BWC.Audio.sfx('land'); FX.burst(this.cx, this.y + this.h, 'white', 6, 90, { r: 5, life: 0.22 }); this.landT = 0.12; }
      this._postMove(dt, I, fly);
    }
    wallSide(W, mx) {
      const first = Math.floor((this.y + 2) / T), last = Math.floor((this.y + this.h - 2) / T);
      const touches = dir => {
        const x = Math.floor((this.cx + dir * (this.w / 2 + 1)) / T);
        if (x < 0 || x >= W.w) return false;
        for (let y = Math.max(0, first); y <= last && y < W.h; y++) {
          // Magic locks must still be opened with the matching ability.
          if (W.tileAt(x, y) === '#') return true;
        }
        return false;
      };
      const dir = Math.sign(mx) || this.facing;
      return touches(dir) ? dir : touches(-dir) ? -dir : 0;
    }
    _postMove(dt, I, fly) {
      const G = this.G, W = G.world;
      this.hidden = this.hiddenCheck();
      // опасные тайлы
      if (this.invulnT <= 0 && this.state !== 'hurt') {
        const rc = { x: this.x + 4, y: this.y + 4, w: this.w - 8, h: this.h - 6 };
        if (W.checkHazard(rc)) { const dir = this.vx >= 0 ? -1 : 1; if (this.hurt(1, this.cx + dir * 30)) { this.vy = -360; } }
      }
      if (this.y > W.ph + 90) this.instantDeath('fall');
    }
    _cellsOver() { const r = []; const x1 = Math.floor((this.x - 6) / T), x2 = Math.floor((this.x + this.w + 6) / T), y1 = Math.floor((this.y - 6) / T), y2 = Math.floor((this.y + this.h + 6) / T); for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) r.push([tx, ty]); return r; }
    hiddenCheck() { const W = this.G.world; return W.hiddenAt(this.cx, this.cy) && W.hiddenAt(this.cx, this.y + this.h - 4); }

    startAttack() {
      const c = this.cfg;
      if (this.comboT > 0) this.attackIndex = (this.attackIndex + 1) % 3; else this.attackIndex = 0;
      this.comboT = c.comboReset; this.state = 'attack'; this.attackT = 0; this.attackAnim = 0; this.attackHitIds.clear(); this._slashFx = false;
      this.vx += this.facing * c.atkLunge; if (!this.onGround) this.vy = Math.min(this.vy, -40);
      if (this.facingLockT <= 0) { /* лицом к цели */ }
      BWC.Audio.sfx('attack');
    }
    trySpecial(fly) {
      const G = this.G, c = this.cfg, C = BWC.CFG.COSTS;
      if (fly) {
        if (this.specialCdT > 0) return;
        if (this.mana < C.ray) { this.noMana(); return; }
        this.mana -= C.ray; this.specialCdT = C.rayCd; this.state = 'cast'; this.castT = 0.12; this.castKind = 'ray';
        let ax = this.facing, ay = 0; const my = BWC.Input.moveY(); if (my < -0.4) { ax = 0; ay = -1; } else if (my > 0.4) { ax = 0; ay = 1; } else if (Math.abs(BWC.Input.moveX()) > 0.4) ax = Math.sign(BWC.Input.moveX());
        const sp = 900; BWC.Audio.sfx('ray');
        BWC.Ent.spawnProjectile(G, { x: this.cx + ax * 30, y: this.cy + ay * 20, vx: ax * sp, vy: ay * sp, r: 14, dmg: 7, owner: 'player', type: 'ray', color: 'green', life: 0.95, pierce: true, ignoreWalls: false });
        FX.burst(this.cx + ax * 30, this.cy + ay * 20, 'green', 8, 160);
      } else if (this.hasFlash()) {
        if (this.specialCdT > 0) return;
        if (this.mana < C.flash) { this.noMana(); return; }
        this.mana -= C.flash; this.specialCdT = C.flashCd; this.state = 'cast'; this.castT = 0.22; this.castKind = 'flash';
        G.playerFlash(this); BWC.Audio.sfx('flash');
      } else if (this.hasGaze()) {
        if (this.specialCdT > 0) return;
        if (this.mana < C.gaze) { this.noMana(); return; }
        this.mana -= C.gaze; this.specialCdT = C.gazeCd; this.state = 'cast'; this.castT = 0.14; this.castKind = 'gaze';
        BWC.Audio.sfx('gaze');
        const dirx = BWC.Input.moveX(); const ax = Math.abs(dirx) > 0.3 ? Math.sign(dirx) : this.facing; if (ax !== this.facing) this.facing = ax;
        BWC.Ent.spawnProjectile(G, { x: this.cx + ax * 8, y: this.cy - 2, vx: ax * 520, vy: 0, r: 9, dmg: 4, owner: 'player', type: 'gaze', color: 'green', life: 0.75, trail: true, ignoreWalls: true });
        FX.burst(this.cx + ax * 14, this.cy - 2, 'green', 6, 120);
      }
    }
    noMana() { BWC.Audio.sfx('nomana'); FX.text(this.cx, this.y - 8, 'Мало маны', '#8fdcff'); }

    hurt(dmg, srcX) {
      const G = this.G;
      if (this.state === 'dead' || this.invulnT > 0) return false;
      this.hp -= dmg; this.invulnT = BWC.options.assist ? 2.1 : 1.15; this.state = 'hurt'; this.hurtT = 0.26; this.wallBoostT = this.wallCoyoteT = this.wallLockT = 0; this.dashT = 0; this.castT = 0;
      const dir = this.cx < srcX ? -1 : 1; this.vx = dir * 250; if (this.char !== 'koto') this.vy = -270; else this.vy = dir * 60;
      G.onPlayerHurt(dmg);
      BWC.FX.text(this.cx, this.y - 4, '-' + dmg, '#ff7a8a', true);
      if (this.hp <= 0) { this.hp = 0; this.die('damage'); }
      return true;
    }
    die(cause) { if (this.state === 'dead') return; this.state = 'dead'; this.deadT = 0; this.vx = 0; if (this.char !== 'koto') this.vy = Math.min(this.vy, -260); BWC.Audio.sfx('death'); this.G.onPlayerDeath(cause); }
    instantDeath(cause) { if (this.state === 'dead') return; this.hp = 0; this.die(cause); }
    healFull() { this.hp = this.maxHp; this.mana = this.maxMana; }

    animState() {
      if (this.state === 'dash') return 'dash';
      if (this.state === 'attack') return 'atk';
      if (this.state === 'cast') return 'cast';
      if (this.state === 'hurt') return 'hurt';
      if (this.char === 'koto') return 'fly';
      if (!this.onGround && (this.wallSliding || (this.wallRepeatT > 0 && this.facing === this.wallDir && this.wallSide(this.G.world, this.facing) === this.facing))) return 'climb';
      if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
      if (this.landT > 0) return 'land';
      if (Math.abs(this.vx) > 26) return 'run';
      return 'idle';
    }
    draw(ctx) {
      const A = BWC.Art, G = this.G; if (!G.world || (!BWC.options.calm && this.invulnT > 0 && this.animT * 22 % 2 < 1 && this.state !== 'dead')) return;
      const st = this.animState(); let spr, sw, sh, dyOff = 2;
      if (this.char === 'koto') {
        const S = A.SPR.koto; const arr = st === 'hurt' ? S.hurt : (st === 'cast' ? S.cast : S.fly); spr = arr[Math.floor(this.animT * 11) % arr.length]; sw = 128; sh = 128; dyOff = 6;
      } else {
        const S = A.SPR[this.char]; sw = this.cfg.spriteW; sh = this.cfg.spriteH;
        const frames = S[st] || S.idle;
        let frame = 0;
        if (st === 'run') frame = Math.floor(this.animT * (this.char === 'daughter' ? 23 : 20)) % frames.length;
        if (st === 'atk') frame = this.char === 'daughter' ? +(this.attackT >= 0.08) : this.attackIndex;
        if (st === 'idle') frame = +(this.animT % 3.8 > 3.67);
        if (st === 'climb') frame = this.climbStep;
        spr = frames[frame];
      }
      const cx = Math.round(this.cx), bottom = Math.round(this.y + this.h);
      let alpha = 1;
      if (G.save.transformed && this.char !== 'koto') A.drawGlow(ctx, 'green', cx, bottom - sh/2, sh*.83, .18);
      if (this.state === 'dead') alpha = Math.max(0, 1 - this.deadT * 1.4);
      // аура
      if (this.char === 'koto') A.drawGlow(ctx, 'green', cx, bottom - 58, 74, 0.32 + 0.08 * Math.sin(this.animT * 4));
      else if (this.dashKind === 'emerald' && this.state === 'dash') A.drawGlow(ctx, 'green', cx, bottom - 26, 42, 0.6);
      // слэш атаки
      if (this.state === 'attack' && this.attackT >= this.cfg.atkActive[0] - 0.02 && this.attackT <= this.cfg.atkActive[1] + 0.06) {
        const f = Math.min(2, Math.floor((this.attackT - this.cfg.atkActive[0] + 0.02) / 0.07));
        ctx.save(); ctx.translate(Math.round(this.cx + this.facing * 22), Math.round(this.cy - 4 + (this.attackIndex === 2 ? 4 : 0))); ctx.scale(this.facing * (1.2 + this.attackIndex * 0.18), 1.2 + this.attackIndex * 0.18);
        ctx.drawImage(A.SPR.slash[Math.max(0, f)], -30, -40, 64, 64);
        if (this.attackIndex === 2) A.drawGlow(ctx, 'green', -32, -32, 40, 0.5);
        ctx.restore();
      }
      ctx.save(); ctx.globalAlpha = alpha;
      const gripOffset = st === 'climb' ? (this.char === 'mother' ? 8 : 7) * this.facing : 0;
      ctx.translate(cx - gripOffset, 0); if (this.facing < 0) ctx.scale(-1, 1);
      const bob = st === 'idle' ? Math.round(Math.sin(this.animT * 2.4) * 1) : 0;
      const py = Math.round(bottom - sh + dyOff + bob);
      if (st === 'dash' && !BWC.options.calm) {
        for (let i=3;i>0;i--) {
          ctx.globalAlpha=alpha*(.36-.08*i);
          ctx.drawImage(spr,-sw/2-i*13,py-Math.round(this.dashDy*i*11),sw,sh);
        }
        ctx.globalAlpha=alpha;
      }
      ctx.drawImage(spr, -sw/2, py, sw, sh);
      ctx.restore();
      // блик/искра у дочери
      if (this.char === 'daughter' && Math.sin(this.animT * 3) > 0.92) A.drawGlow(ctx, 'cyan', cx - 12, bottom - 44, 8, 0.6);
    }
  }
  BWC.Player = Player;
})();
