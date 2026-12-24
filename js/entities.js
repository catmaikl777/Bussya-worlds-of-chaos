(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const U = BWC.U, T = 32;

  // ================= ЧАСТИЦЫ И ЭФФЕКТЫ =================
  const FX = BWC.FX = {
    list: [],
    reset() { this.list.length = 0; },
    spawn(o) { if (this.list.length > 460) this.list.splice(0, 60); const p = Object.assign({ t: 0, life: 0.5, vx: 0, vy: 0, g: 0, drag: 0, r: 6, color: 'white', type: 'spark', text: '', size: 4, max: null, add: true, rot: 0, vr: 0 }, o); p.max = p.max || p.life; this.list.push(p); return p; },
    burst(x, y, color, n, spd, opts) {
      opts = opts || {};
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = spd * (0.35 + Math.random() * 0.75); this.spawn(Object.assign({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (opts.up || 0), life: (opts.life || 0.45) * (0.6 + Math.random() * 0.7), r: (opts.r || 7) * (0.6 + Math.random() * 0.8), color, type: opts.type || 'spark', g: opts.g || 0, drag: opts.drag || 2.2 }, opts.extra || {})); }
    },
    ring(x, y, color, r0, r1, life, width) { this.spawn({ x, y, color, type: 'ring', r: r0, r1, life: life || 0.35, width: width || 4 }); },
    text(x, y, str, color, big) { this.spawn({ x, y, vy: -56, life: 0.75, type: 'text', text: str, color: color || 'white', drag: 1.5, big: !!big }); },
    update(dt) {
      const L = this.list;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i]; p.t += dt;
        if (p.t >= p.life) { L.splice(i, 1); continue; }
        if (p.type !== 'ring' && p.type !== 'text') { p.x += p.vx * dt; p.y += p.vy * dt; if (p.drag) { p.vx *= Math.max(0, 1 - p.drag * dt); p.vy *= Math.max(0, 1 - p.drag * dt); } if (p.g) p.vy += p.g * dt; }
        else if (p.type === 'text') { p.y += p.vy * dt; p.vy *= Math.max(0, 1 - (p.drag || 1.2) * dt); }
        if (p.vr) p.rot += p.vr * dt;
      }
    },
    draw(ctx) {
      const A = BWC.Art, L = this.list;
      for (const p of L) {
        const k = p.t / p.life, a = 1 - k;
        if (p.type === 'spark') { A.drawGlow(ctx, p.color, p.x - p.r, p.y - p.r, p.r, a * 0.95); }
        else if (p.type === 'dot') { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = p.color === 'white' ? '#fff' : p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); ctx.restore(); }
        else if (p.type === 'shard') { ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color === 'white' ? '#fff' : p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); }
        else if (p.type === 'star') { ctx.save(); ctx.globalAlpha = a; const s = p.size * (0.7 + 0.3 * Math.sin(p.t * 20)); ctx.drawImage(A.SPR.star, p.x - s * 1.5, p.y - s * 1.5, s * 3, s * 3); ctx.restore(); }
        else if (p.type === 'ring') { ctx.save(); ctx.globalAlpha = a * a; ctx.strokeStyle = p.color === 'white' ? '#fff' : p.color; ctx.lineWidth = p.width * (1 - k * 0.6); ctx.beginPath(); ctx.arc(p.x, p.y, p.r + (p.r1 - p.r) * Math.sqrt(k), 0, 7); ctx.stroke(); ctx.restore(); }
        else if (p.type === 'text') { ctx.save(); ctx.globalAlpha = Math.min(1, a * 2); ctx.font = (p.big ? 'bold 22px ' : 'bold 16px ') + 'Consolas, "Courier New", monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,24,.9)'; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.color === 'white' ? '#fff' : p.color; ctx.fillText(p.text, p.x, p.y); ctx.restore(); }
      }
    }
  };

  // ================= БАЗОВЫЕ СУЩНОСТИ =================
  let UID = 1;
  class Ent {
    constructor(kind, x, y, w, h) { this.id = UID++; this.kind = kind; this.x = x; this.y = y; this.w = w; this.h = h; this.dead = false; this.t = Math.random() * 6; }
    get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
    update(dt, G) { } draw(ctx, G) { } onRemove(G) { }
  }
  class Enemy extends Ent {
    constructor(kind, x, y, w, h, hp) { super('enemy', x, y, w, h); this.hp = hp; this.maxHp = hp; this.vx = 0; this.vy = 0; this.hurtT = 0; this.flashT = 0; this.iframeT = 0; this.contactDmg = 1; this.isBoss = false; this.isEnemy = true; this.gravity = true; this.onGround = false; this.onWallL = false; this.onWallR = false; this.hitKnock = 0; }
    applyDamage(dmg, dir, G, silent) {
      if (this.dead || this.iframeT > 0 || this.invuln) return false;
      this.hp -= dmg; this.iframeT = 0.05; this.flashT = 0.13; this.hurtT = 0.2;
      if (!silent) { FX.text(this.cx + U.rand(-8, 8), this.y - 6, String(dmg), dmg >= 4 ? '#ffd76a' : '#ffffff'); BWC.Audio.sfx(this.isBoss ? 'bossHit' : 'hit'); }
      if (this.onHurt) this.onHurt(dmg, dir, G);
      if (this.hp <= 0) { this.hp = 0; this.die(G); }
      return true;
    }
    die(G) { if (this.dead) return; this.dead = true; FX.burst(this.cx, this.cy, this.fxColor || 'purple', 18, 220, { r: 8 }); FX.ring(this.cx, this.cy, '#ffffff', 8, 60, 0.3, 4); if (this.onDeath) this.onDeath(G); }
    tickTimers(dt) { this.t += dt; if (this.iframeT > 0) this.iframeT -= dt; if (this.flashT > 0) this.flashT -= dt; if (this.hurtT > 0) this.hurtT -= dt; }
    drawSprite(ctx, spr, cx, bottom, flip, w, h) {
      const sw = w || spr.width, sh = h || spr.height; const dx = Math.round(cx - sw / 2), dy = Math.round(bottom - sh);
      ctx.save(); if (flip) { ctx.translate(dx + sw, dy); ctx.scale(-1, 1); }
      if (this.flashT > 0) ctx.drawImage(BWC.Art.whiteOf(spr), flip ? 0 : dx, flip ? 0 : dy, sw, sh);
      if (flip) ctx.drawImage(spr, 0, 0, sw, sh); else ctx.drawImage(spr, dx, dy, sw, sh);
      ctx.restore();
    }
  }

  // ================= ВРАГИ =================
  class Crawler extends Enemy {
    constructor(x, y) { super('enemy', x, y, 26, 20, 3); this.dir = Math.random() < 0.5 ? -1 : 1; this.speed = 44; this.fxColor = 'green'; }
    update(dt, G) {
      this.tickTimers(dt); const W = G.world;
      this.vx = (this.hurtT > 0 && this.hitKnock) ? this.vx * 0.9 : this.dir * this.speed;
      if (this.hurtT <= 0) this.vy = Math.min(800, this.vy + 1700 * dt);
      W.moveBody(this, dt, G.visionOn(), { noWallCheck: true });
      if (this.onGround) {
        const aheadX = this.dir > 0 ? this.x + this.w + 4 : this.x - 4; const tx = Math.floor(aheadX / T), ty = Math.floor((this.y + this.h + 4) / T);
        if (!W.solidAt(tx, ty, G.visionOn()) && !W.oneWayAt(tx, ty)) this.dir *= -1;
      }
      if (this.onWallL) this.dir = 1; if (this.onWallR) this.dir = -1;
      if (this.y > W.ph + 100) this.dead = true;
    }
    draw(ctx) { const s = BWC.Art.SPR.crawler[Math.floor(this.t * 8) % 2]; this.drawSprite(ctx, s, this.cx, this.y + this.h + 2, this.dir < 0); }
  }
  class Flyer extends Enemy {
    constructor(x, y) { super('enemy', x, y, 26, 18, 2); this.gravity = false; this.hx = x; this.hy = y; this.dir = 1; this.chase = false; this.fxColor = 'purple'; }
    update(dt, G) {
      this.tickTimers(dt); const p = G.player; this.vy = 0;
      const d = Math.hypot(p.cx - this.cx, p.cy - this.cy);
      if (p.alive && d < 280 && Math.abs(p.cy - this.cy) < 220) this.chase = true; else if (d > 380 || !p.alive) this.chase = false;
      if (this.chase) {
        const dx = p.cx - this.cx, dy = p.cy - this.cy, m = Math.hypot(dx, dy) || 1; this.vx = U.approach(this.vx, dx / m * 96, 420 * dt); this.vy = U.approach(this.vy, dy / m * 96, 420 * dt);
      } else {
        const tx = this.hx + Math.sin(this.t * 0.9) * 54, ty = this.hy + Math.sin(this.t * 1.7) * 18;
        this.vx = U.approach(this.vx, (tx - this.x) * 2.2, 300 * dt); this.vy = U.approach(this.vy, (ty - this.y) * 2.2, 300 * dt);
      }
      if (Math.abs(this.vx) > 8) this.dir = this.vx > 0 ? 1 : -1;
      this.x += this.vx * dt; this.y += this.vy * dt;
    }
    draw(ctx) { const s = BWC.Art.SPR.flyer[Math.floor(this.t * 10) % 2]; this.drawSprite(ctx, s, this.cx, this.y + this.h + 8, this.dir < 0); }
  }
  class Turret extends Enemy {
    constructor(x, y) { super('enemy', x, y, 26, 34, 4); this.gravity = false; this.cd = 1 + Math.random(); this.shootT = 0; this.fxColor = 'cyan'; this.contactDmg = 1; }
    update(dt, G) {
      this.tickTimers(dt); const p = G.player; this.cd -= dt;
      if (p.alive && Math.hypot(p.cx - this.cx, p.cy - this.cy) < 460) {
        if (this.cd <= 0) {
          this.cd = 2.1; this.shootT = 0.22; BWC.Audio.sfx('shoot');
          const a = Math.atan2(p.cy - this.cy, p.cx - this.cx), sp = 235;
          G.spawnProjectile({ x: this.cx, y: this.y + 12, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, dmg: 1, owner: 'enemy', type: 'orb', color: 'cyan', life: 4 });
        }
      }
      if (this.shootT > 0) this.shootT -= dt;
    }
    draw(ctx) { const s = BWC.Art.SPR.turret[this.cd < 0.4 || this.shootT > 0 ? 1 : 0]; this.drawSprite(ctx, s, this.cx, this.y + this.h + 2, false); BWC.Art.drawGlow(ctx, 'cyan', this.cx, this.y + 12, 22, 0.35 + 0.25 * Math.sin(this.t * 5)); }
  }
  class Shadow extends Enemy {
    constructor(x, y) { super('enemy', x, y, 30, 30, 3); this.gravity = false; this.hx = x; this.hy = y; this.dir = 1; this.mode = 'patrol'; this.fxColor = 'purple'; this.alert = 0; }
    update(dt, G) {
      this.tickTimers(dt); const p = G.player; this.vy = 0;
      const seen = p.alive && !p.hidden && Math.hypot(p.cx - this.cx, p.cy - this.cy) < 250;
      if (seen) { this.mode = 'chase'; this.alert = 0.5; } else if (this.mode === 'chase' && (!p.alive || Math.hypot(p.cx - this.cx, p.cy - this.cy) > 420 || p.hidden)) { this.mode = 'return'; }
      if (this.alert > 0) this.alert -= dt;
      if (this.mode === 'chase') { const dx = p.cx - this.cx, dy = p.cy - this.cy, m = Math.hypot(dx, dy) || 1; this.vx = U.approach(this.vx, dx / m * 128, 500 * dt); this.vy = U.approach(this.vy, dy / m * 128, 500 * dt); }
      else if (this.mode === 'return') { const dx = this.hx - this.x, dy = this.hy - this.y, m = Math.hypot(dx, dy) || 1; if (m < 12) this.mode = 'patrol'; this.vx = U.approach(this.vx, dx / m * 80, 400 * dt); this.vy = U.approach(this.vy, dy / m * 80, 400 * dt); }
      else { const tx = this.hx + Math.sin(this.t * 0.7) * 90; this.vx = U.approach(this.vx, (tx - this.x) * 1.6, 260 * dt); this.vy = U.approach(this.vy, (this.hy - this.y) * 2, 260 * dt); }
      if (Math.abs(this.vx) > 6) this.dir = this.vx > 0 ? 1 : -1;
      this.x += this.vx * dt; this.y += this.vy * dt;
    }
    draw(ctx) {
      const A = BWC.Art; const s = A.SPR.shadowE[Math.floor(this.t * 6) % 2]; this.drawSprite(ctx, s, this.cx, this.y + this.h + 6, this.dir < 0);
      A.drawGlow(ctx, 'purple', this.cx, this.cy, 34, 0.3 + 0.1 * Math.sin(this.t * 4));
      if (this.alert > 0 || this.mode === 'chase') { ctx.save(); ctx.font = 'bold 22px Consolas, monospace'; ctx.fillStyle = '#ff5a7a'; ctx.textAlign = 'center'; ctx.fillText('!', this.cx, this.y - 8 - (this.alert > 0 ? Math.sin(this.t * 20) * 2 : 0)); ctx.restore(); }
    }
  }
  class Clone extends Enemy {
    constructor(x, y) { super('enemy', x, y, 20, 34, 10); this.dir = -1; this.lungeT = 0; this.lungeCd = 1.4; this.anim = 0; this.fxColor = 'purple'; }
    update(dt, G) {
      this.tickTimers(dt); const W = G.world, p = G.player; this.anim += dt;
      this.vx = U.approach(this.vx, 0, 900 * dt); this.vy = Math.min(820, this.vy + 1750 * dt);
      if (this.lungeT > 0) { this.lungeT -= dt; this.vx = this.dir * 280; }
      else {
        this.lungeCd -= dt;
        if (p.alive) {
          const dx = p.cx - this.cx, dy = p.y + p.h - (this.y + this.h);
          if (Math.abs(dx) > 10) this.dir = Math.sign(dx);
          if (Math.abs(dx) > 70) this.vx = U.approach(this.vx, this.dir * 118, 700 * dt);
          if (this.lungeCd <= 0 && Math.abs(dx) < 170 && Math.abs(dy) < 60) { this.lungeCd = Math.max(0.9, 1.5 - (this.maxHp - this.hp) * 0.05); this.lungeT = 0.28; BWC.Audio.sfx('dash'); }
        }
      }
      W.moveBody(this, dt, false, { noWallCheck: true });
      if (this.y > W.ph + 120) { this.x = p.x; this.y = p.y - 20; this.vy = 0; }
    }
    draw(ctx) {
      const A = BWC.Art; const frames = Math.abs(this.vx) > 30 ? A.SPR.clone.run : A.SPR.clone.idle; const spr = frames[Math.floor(this.anim * 10) % frames.length];
      this.drawSprite(ctx, spr, this.cx, this.y + this.h + 6, this.dir > 0);
      A.drawGlow(ctx, 'purple', this.cx, this.cy, 40, this.lungeT > 0 ? 0.5 : 0.22);
    }
  }

  // ================= ПРЕДМЕТЫ =================
  class Pickup extends Ent {
    constructor(type, x, y) {
      const sz = type === 'emerald' ? 26 : (type === 'shard' ? 18 : 20); super('pickup', x, y, sz, sz); this.type = type; this.by = y; this.taken = false;
    }
    update(dt, G) {
      this.t += dt; this.y = this.by + Math.sin(this.t * 2.6) * 4;
      const p = G.player; if (!p.alive || this.taken) return;
      const mrg = this.type === 'emerald' ? 12 : (this.type === 'shard' ? 10 : 4);
      if (!U.aabb({ x: this.x - mrg, y: this.y - mrg, w: this.w + mrg * 2, h: this.h + mrg * 2 }, p)) return;
      if (this.type === 'heart') { if (p.hp >= p.maxHp) return; p.hp = Math.min(p.maxHp, p.hp + 2); BWC.Audio.sfx('pickup'); FX.text(this.cx, this.y - 6, '+2 HP', '#ff8fa8'); this.taken = true; this.dead = true; FX.burst(this.cx, this.cy, 'red', 10, 130); if (G.flags && this.tx !== undefined) { (G.flags.taken = G.flags.taken || []).push('h:' + G.levelId + ':' + this.tx + ',' + this.ty); } }
      else if (this.type === 'mana') {
        if (p.mana >= p.maxMana) return; p.mana = Math.min(p.maxMana, p.mana + 45); BWC.Audio.sfx('mana'); FX.text(this.cx, this.y - 6, '+45 маны', '#8fdcff'); this.taken = true; this.dead = true; FX.burst(this.cx, this.cy, 'blue', 10, 130); if (G.flags && this.tx !== undefined) { (G.flags.taken = G.flags.taken || []).push('m:' + G.levelId + ':' + this.tx + ',' + this.ty); }
      } else if (this.type === 'emerald') { this.taken = true; this.dead = true; G.collectEmerald(this); }
      else if (this.type === 'shard') { this.taken = true; this.dead = true; G.collectShard(this); }
    }
    draw(ctx, G) {
      const A = BWC.Art, bob = Math.sin(this.t * 2.6);
      if (this.type === 'emerald') {
        A.drawGlow(ctx, 'green', this.cx, this.cy, 46 + bob * 4, 0.55); ctx.drawImage(A.SPR.emerald[Math.floor(this.t * 7) % 5], this.cx - 16, this.y - 3 + bob * 2);
      } else if (this.type === 'heart') { A.drawGlow(ctx, 'red', this.cx, this.cy, 26, 0.35); ctx.drawImage(A.SPR.heart[Math.floor(this.t * 3) % 2], this.cx - 12, this.y - 2); }
      else if (this.type === 'shard') { A.drawGlow(ctx, 'cyan', this.cx - 22, this.cy - 22, 24, 0.4 + 0.2 * Math.sin(this.t * 4)); ctx.save(); ctx.globalAlpha = 0.8 + 0.2 * Math.sin(this.t * 5); ctx.drawImage(A.SPR.star, this.cx - 11, this.cy - 11, 22, 22); ctx.restore(); }
      else { A.drawGlow(ctx, 'blue', this.cx, this.cy, 26, 0.35); ctx.drawImage(A.SPR.mana[Math.floor(this.t * 6) % 4], this.cx - 12, this.y - 2); }
    }
  }
  class CheckpointEnt extends Ent {
    constructor(x, y, idx, active) { super('checkpoint', x, y, 40, 56); this.idx = idx; this.active = !!active; this.baseY = y; }
    update(dt, G) {
      this.t += dt; if (this.active) return; const p = G.player;
      if (p.alive && U.aabb({ x: this.x + 4, y: this.y + 8, w: this.w - 8, h: this.h - 8 }, p)) { this.active = true; G.activateCheckpoint(this); }
    }
    draw(ctx) {
      const A = BWC.Art; ctx.drawImage(A.SPR.cp[this.active ? 1 : 0], this.x, this.baseY + Math.sin(this.t * 2) * 0.5);
      if (this.active) A.drawGlow(ctx, 'green', this.cx, this.y + 10, 44, 0.45 + 0.15 * Math.sin(this.t * 4));
      else A.drawGlow(ctx, 'cyan', this.cx, this.y + 12, 28, 0.16 + 0.08 * Math.sin(this.t * 2));
    }
  }

  // ================= СНАРЯДЫ =================
  class Projectile extends Ent {
    constructor(o) {
      const r = o.r || 8;
      super('projectile', o.x - r, o.y - r, r * 2, r * 2);
      Object.defineProperty(this, 'cx', { value: o.x, writable: true, enumerable: true, configurable: true });
      Object.defineProperty(this, 'cy', { value: o.y, writable: true, enumerable: true, configurable: true });
      this.r = r; this.vx = o.vx || 0; this.vy = o.vy || 0; this.dmg = o.dmg || 1; this.owner = o.owner || 'enemy'; this.type = o.type || 'orb';
      this.color = o.color || 'purple'; this.life = o.life || 3; this.pierce = !!o.pierce; this.ignoreWalls = !!o.ignoreWalls; this.homing = o.homing || null; this.turn = o.turn || 0; this.speed = o.speed || Math.hypot(this.vx, this.vy); this.hitIds = new Set(); this.gravityOff = true; this.hackTarget = o.hackTarget || null; this.onExpire = o.onExpire || null; this.trail = o.trail !== false;
    }
    update(dt, G) {
      this.t += dt; this.life -= dt; if (this.life <= 0) { this.expire(G); return; }
      const ht = this.homing, halive = ht && (ht.alive !== undefined ? ht.alive : (ht.dead === undefined || !ht.dead));
      if (ht && halive && this.type === 'gaze') {
        if (ht.dead) { this.homing = null; }
      }
      if (ht && halive && this.type === 'gaze' && !ht.dead) {
        const tx = ht.cx !== undefined ? ht.cx : ht.x, ty = ht.cy !== undefined ? ht.cy : ht.y;
        const want = Math.atan2(ty - this.cy, tx - this.cx), cur = Math.atan2(this.vy, this.vx); let d = want - cur;
        while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        const na = cur + U.clamp(d, -this.turn * dt, this.turn * dt); this.vx = Math.cos(na) * this.speed; this.vy = Math.sin(na) * this.speed;
        if (Math.hypot(tx - this.cx, ty - this.cy) < this.r + 18) { this.hitHomingTarget(G); return; }
      }
      this.cx += this.vx * dt; this.cy += this.vy * dt;
      this.x = this.cx - this.r; this.y = this.cy - this.r;
      if (this.trail && Math.random() < 0.6) FX.spawn({ x: this.cx + U.rand(-3, 3), y: this.cy + U.rand(-3, 3), life: 0.25, r: this.r * 1.1, color: this.color, type: 'spark' });
      const W = G.world;
      if (!this.ignoreWalls && W.rectSolid(this.cx - 2, this.cy - 2, 4, 4, false)) { this.expire(G); return; }
      if (this.owner === 'enemy') {
        const p = G.player;
        if (p.alive && U.circRect(this.cx, this.cy, this.r * 0.8, p)) {
          // Рывок сквозь снаряд в последний миг — идеальное уклонение.
          if (p.state === 'dash' && G.onPerfectDodge) { G.onPerfectDodge(p); this.expire(G); return; }
          if (p.hurt(this.dmg, this.cx)) { this.expire(G); return; }
        }
      } else {
        for (const e of G.ents) {
          if (e.dead || !e.isEnemy || e.invuln || this.hitIds.has(e.id)) continue;
          if (U.circRect(this.cx, this.cy, this.r + 2, e)) {
            const ok = e.applyDamage(this.dmg, Math.sign(this.vx) || 1, G); this.hitIds.add(e.id);
            FX.burst(this.cx, this.cy, this.color, 5, 120, { r: 6 });
            if (!this.pierce) { this.expire(G); return; }
          }
        }
      }
    }
    hitHomingTarget(G) {
      const tgt = this.homing; const W = G.world;
      if (this.hackTarget) {
        // цель — кодовый замок
        const tx = this.hackTarget.tx, ty = this.hackTarget.ty;
        this.dead = true; FX.burst(tx * T + 16, ty * T + 16, 'cyan', 12, 150); G.breakCode(tx, ty);
        return;
      }
      if (tgt && tgt.applyDamage) { tgt.applyDamage(this.dmg, Math.sign(this.vx) || 1, G); FX.burst(this.cx, this.cy, 'green', 8, 150); }
      this.dead = true;
    }
    expire(G) { if (this.dead) return; this.dead = true; FX.burst(this.cx, this.cy, this.color, 5, 110, { r: 6, life: 0.3 }); if (this.onExpire) this.onExpire(G); }
    draw(ctx) {
      const A = BWC.Art;
      if (this.type === 'ray') { ctx.save(); ctx.translate(this.cx, this.cy); ctx.rotate(Math.atan2(this.vy, this.vx)); A.drawGlow(ctx, 'green', -28, -20, 34, 0.7); ctx.drawImage(A.SPR.rayBolt, -24, -8); ctx.restore(); return; }
      if (this.type === 'bolt') { ctx.save(); ctx.translate(this.cx, this.cy); ctx.rotate(Math.atan2(this.vy, this.vx)); A.drawGlow(ctx, 'cyan', -16, -16, 20, 0.55); ctx.drawImage(A.SPR.bolt, -14, -6); ctx.restore(); return; }
      if (this.type === 'clot') { A.drawGlow(ctx, 'purple', this.cx - 24, this.cy - 24, 26, 0.6); ctx.drawImage(A.SPR.clot[Math.floor(this.t * 10) % 2], this.cx - 10, this.cy - 10); return; }
      if (this.type === 'gaze') { A.drawGlow(ctx, 'green', this.cx - 26, this.cy - 26, 26, 0.7); ctx.drawImage(A.SPR.gazeOrb[Math.floor(this.t * 12) % 2], this.cx - 12, this.cy - 12); return; }
      A.drawGlow(ctx, this.color, this.cx - this.r * 2.2, this.cy - this.r * 2.2, this.r * 2.2, 0.75);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(this.cx, this.cy, this.r * 0.42, 0, 7); ctx.fill();
      ctx.fillStyle = this.color === 'white' ? '#fff' : '#8fe9ff'; ctx.beginPath(); ctx.arc(this.cx, this.cy, this.r * 0.24, 0, 7); ctx.fill();
    }
  }

  // ================= ЗОНЫ УРОНА =================
  class Zone extends Ent {
    constructor(o) { super('zone', o.x, o.y, o.w, o.h); this.t = 0; this.delay = o.delay || 0.5; this.dur = o.dur || 0.22; this.dmg = o.dmg || 1; this.color = o.color || 'red'; this.struck = false; this.onStrike = o.onStrike || null; this.follow = o.follow || null; this.srcX = o.srcX !== undefined ? o.srcX : this.cx; this.knock = o.knock !== undefined ? o.knock : 1; }
    update(dt, G) {
      this.t += dt; if (this.follow && this.follow.alive) { this.x = this.follow.cx - this.w / 2; }
      if (!this.struck && this.t >= this.delay) {
        this.struck = true; BWC.Audio.sfx('shock'); G.shake(7);
        FX.ring(this.cx, this.cy, this.color === 'gold' ? '#ffd76a' : '#ff5a7a', 10, Math.max(this.w, this.h) * 0.7, 0.35, 5);
        FX.burst(this.cx, this.cy, 'orange', 16, 240, { r: 8 }); FX.burst(this.cx, this.cy, 'red', 10, 160, { r: 8 });
        const p = G.player;
        if (p.alive && U.aabb(this, p)) { if (p.state === 'dash' && G.onPerfectDodge) G.onPerfectDodge(p); else p.hurt(this.dmg, this.cx); }
        if (this.onStrike) this.onStrike(this, G);
      }
      if (this.t >= this.delay + this.dur) this.dead = true;
    }
    draw(ctx) {
      const A = BWC.Art;
      if (!this.struck) {
        const k = Math.min(1, this.t / this.delay), blink = 0.35 + 0.3 * Math.sin(this.t * 26);
        ctx.save(); ctx.globalAlpha = (0.18 + 0.3 * k) * (0.7 + 0.3 * blink); ctx.fillStyle = this.color === 'gold' ? '#ffd76a' : '#ff3b5a'; ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.globalAlpha = 0.9; ctx.strokeStyle = this.color === 'gold' ? '#ffe9b0' : '#ffb0bd'; ctx.lineWidth = 2; ctx.strokeRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2);
        ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; ctx.fillRect(this.x, this.y + this.h * (1 - k), this.w, 3); ctx.restore();
      } else if (this.t < this.delay + this.dur) {
        const a = 1 - (this.t - this.delay) / this.dur; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = this.color === 'gold' ? '#fff3c4' : '#ffd0d8'; ctx.fillRect(this.x, this.y, this.w, this.h); ctx.restore();
        A.drawGlow(ctx, this.color === 'gold' ? 'gold' : 'red', this.cx - this.w * 0.5, this.cy - this.h * 0.5, Math.max(this.w, this.h) * 0.8, a * 0.7);
      }
    }
  }
  class Shock extends Ent {
    constructor(x, y, dir, G) { super('shock', x, y, 30, 26); this.dir = dir; this.vx = dir * 250; this.dmg = 1; this.life = 1.15; this.t = 0; }
    update(dt, G) {
      this.t += dt; this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
      this.x += this.vx * dt; const W = G.world;
      if (W.rectSolid(this.x + (this.dir > 0 ? this.w - 4 : 2), this.y + this.h - 6, 3, 6, false)) { this.dead = true; FX.burst(this.cx, this.cy, 'orange', 8, 120); return; }
      if (Math.random() < 0.5) FX.spawn({ x: this.cx, y: this.y + this.h, life: 0.3, r: 10, color: 'orange', type: 'spark' });
      const p = G.player; if (p.alive && U.aabb({ x: this.x + 4, y: this.y + 6, w: this.w - 8, h: this.h - 6 }, p)) p.hurt(this.dmg, this.cx);
    }
    draw(ctx) { const A = BWC.Art; const s = A.SPR.shock[Math.floor(this.t * 10) % 2]; A.drawGlow(ctx, 'orange', this.cx - 30, this.cy - 24, 30, 0.5); ctx.save(); if (this.dir < 0) { ctx.translate(this.cx, 0); ctx.scale(-1, 1); ctx.drawImage(s, -16, this.y + this.h - 28); } else ctx.drawImage(s, this.x, this.y + this.h - 28); ctx.restore(); }
  }

  // ================= ФАБРИКА =================
  const Ent2 = BWC.Ent = {
    Crawler, Flyer, Turret, Shadow, Clone, Pickup, CheckpointEnt, Projectile, Zone, Shock,
    spawnProjectile(G, o) {
      if (o.type === 'gaze') {
        const t = G.findGazeTarget(o.x, o.y);
        if (t) {
          if (t.isCode) { o.hackTarget = { tx: t.tx, ty: t.ty }; o.homing = { x: t.x, y: t.y, alive: true }; o.homingCode = true; } else o.homing = t.ref;
          o.speed = 560; o.turn = 16; const a = Math.atan2(t.y - o.y, t.x - o.x); o.vx = Math.cos(a) * o.speed; o.vy = Math.sin(a) * o.speed;
        } else { o.life = 0.45; o.vx = (o.vx >= 0 ? 1 : -1) * 260; o.vy = 0; }
      }
      const pr = new Projectile(o); G.ents.push(pr); return pr;
    },
    fromWorld(G, W) {
      const S = W.specials, flags = G.flags;
      const taken = flags.taken || (flags.taken = []);
      // чекпоинты
      for (let i = 0; i < S.c.length; i++) {
        const c = S.c[i]; G.ents.push(new CheckpointEnt(c.x - 4, c.y - 24, i, (flags.cps || []).indexOf(G.levelId + ':' + i) >= 0));
      }
      for (const s of S.x) G.ents.push(new Crawler(s.x + 3, s.y + 12));
      for (const s of S.f) G.ents.push(new Flyer(s.x + 3, s.y + 6));
      for (const s of S.t) G.ents.push(new Turret(s.x + 3, s.y - 2));
      for (const s of S.s) G.ents.push(new Shadow(s.x + 1, s.y + 2));
      for (const s of S.h) if (taken.indexOf('h:' + G.levelId + ':' + s.tx + ',' + s.ty) < 0) { const pk = new Pickup('heart', s.x + 6, s.y + 6); pk.tx = s.tx; pk.ty = s.ty; G.ents.push(pk); }
      for (const s of S.m) if (taken.indexOf('m:' + G.levelId + ':' + s.tx + ',' + s.ty) < 0) { const pk = new Pickup('mana', s.x + 6, s.y + 6); pk.tx = s.tx; pk.ty = s.ty; G.ents.push(pk); }
      for (const s of S.E) if (taken.indexOf('E:' + s.tx + ',' + s.ty) < 0) { const pk = new Pickup('emerald', s.x + 3, s.y + 3); pk.tx = s.tx; pk.ty = s.ty; G.ents.push(pk); }
      for (const s of S.o || []) if (!Array.isArray(flags.shardKeys) || !flags.shardKeys.includes('o:' + G.levelId + ':' + s.tx + ',' + s.ty)) { const pk = new Pickup('shard', s.x + 7, s.y + 7); pk.tx = s.tx; pk.ty = s.ty; G.ents.push(pk); }
      // восстановление нажатых плит
      if (flags.plates) for (const key of flags.plates) { const p = key.split(','); const pl = W.plates.find(q => q.tx === +p[0] && q.ty === +p[1]); if (pl && !pl.pressed) { pl.pressed = true; W.platesPressed++; } }
    }
  };
})();
