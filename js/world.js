(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const T = 32, CH = 16, CS = CH * T;

  class World {
    constructor(def, game) {
      this.def = def; this.game = game; this.theme = def.theme;
      this.w = def.w; this.h = def.h;
      this.grid = [];
      for (let y = 0; y < def.h; y++) { const row = (def.map[y] || '').padEnd(def.w, ' ').slice(0, def.w).split(''); this.grid.push(row); }
      this.pw = this.w * T; this.ph = this.h * T;
      this.vision = false;
      this.chunks = new Map();
      this.specials = { P: [], c: [], x: [], f: [], t: [], s: [], h: [], m: [], E: [], p: [], D: [], B: [], o: [], r: [] };
      this.plates = []; this.doors = []; this.props = [];
      this.platesTotal = 0; this.platesPressed = 0; this.sealsTotal = 0; this.codesTotal = 0;
      this.state = {};
      this.parse();
      this.zones = null;
    }
    parse() {
      const S = this.specials;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const ch = this.grid[y][x];
        if (S[ch]) {
          if (ch === 'p') { this.plates.push({ tx: x, ty: y, x: x * T, y: y * T, pressed: false, id: this.plates.length }); this.platesTotal++; }
          else if (ch === 'D') { this.doors.push({ tx: x, ty: y, x: x * T, y: y * T }); }
          else if (ch === 'B') { this.props.push({ tx: x, ty: y, x: x * T, y: y * T, kind: 'brazier' }); }
          else S[ch].push({ tx: x, ty: y, x: x * T, y: y * T });
          if (ch !== 'z') this.grid[y][x] = ' ';
        } else if (ch === 'S') this.sealsTotal++;
        else if (ch === 'K') this.codesTotal++;
      }
    }
    // ===== ГЕОМЕТРИЯ =====
    tileAt(tx, ty) { if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return tx < 0 || tx >= this.w || ty < 0 ? '#' : ' '; return this.grid[ty][tx]; }
    solidChar(ch) { return ch === '#' || ch === 'S' || ch === 'K'; }
    solidAt(tx, ty, vision) {
      if (tx < 0 || tx >= this.w || ty < 0) return true;
      if (ty >= this.h) return false;
      const ch = this.grid[ty][tx];
      if (ch === '#' || ch === 'S' || ch === 'K') return true;
      if (ch === 'H' && vision) return true;
      return false;
    }
    oneWayAt(tx, ty) { if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return false; return this.grid[ty][tx] === '-'; }
    hiddenTileAt(tx, ty) { if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return false; return this.grid[ty][tx] === 'H'; }
    setTile(tx, ty, ch) {
      if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return;
      this.grid[ty][tx] = ch;
      const cx = Math.floor(tx / CH), cy = Math.floor(ty / CH);
      this.chunks.delete(cx + ',' + cy);
      // задеть соседние чанки, если тайл на границе
      if (tx % CH === 0) this.chunks.delete((cx - 1) + ',' + cy);
      if (tx % CH === CH - 1) this.chunks.delete((cx + 1) + ',' + cy);
      if (ty % CH === 0) this.chunks.delete(cx + ',' + (cy - 1));
      if (ty % CH === CH - 1) this.chunks.delete(cx + ',' + (cy + 1));
    }
    // ===== КОЛЛИЗИИ =====
    moveBody(b, dt, vision, opts) {
      opts = opts || {};
      b.onWallL = false; b.onWallR = false;
      let dx = b.vx * dt;
      if (dx !== 0) {
        b.x += dx;
        const y1 = Math.floor(b.y / T), y2 = Math.floor((b.y + b.h - 1) / T);
        if (dx > 0) { const tx = Math.floor((b.x + b.w - 1) / T); for (let ty = y1; ty <= y2; ty++) if (this.solidAt(tx, ty, vision)) { b.x = tx * T - b.w; b.vx = 0; b.onWallR = true; break; } }
        else { const tx = Math.floor(b.x / T); for (let ty = y1; ty <= y2; ty++) if (this.solidAt(tx, ty, vision)) { b.x = (tx + 1) * T; b.vx = 0; b.onWallL = true; break; } }
      }
      const prevBottom = b.y + b.h;
      let dy = b.vy * dt; b.onGround = false;
      if (dy !== 0) {
        b.y += dy;
        const x1 = Math.floor(b.x / T), x2 = Math.floor((b.x + b.w - 1) / T);
        if (dy > 0) {
          const ty = Math.floor((b.y + b.h - 1) / T);
          for (let tx = x1; tx <= x2; tx++) {
            const solid = this.solidAt(tx, ty, vision);
            const ow = !solid && this.oneWayAt(tx, ty) && prevBottom <= ty * T + 8;
            if (solid || ow) { b.y = ty * T - b.h; b.vy = 0; b.onGround = true; break; }
          }
        } else if (dy < 0) {
          const ty = Math.floor(b.y / T);
          for (let tx = x1; tx <= x2; tx++) if (this.solidAt(tx, ty, vision)) { b.y = (ty + 1) * T; b.vy = 0; break; }
        }
      }
      if (!b.onGround && b.vy >= 0) {
        const ph = b.y + b.h, ty = Math.floor((ph + 0.5) / T);
        if (ty >= 0 && ty < this.h) {
          const x1 = Math.floor(b.x / T), x2 = Math.floor((b.x + b.w - 1) / T);
          for (let tx = x1; tx <= x2; tx++) {
            const solid = this.solidAt(tx, ty, vision), ow = this.oneWayAt(tx, ty);
            if ((solid || ow) && Math.abs(ph - ty * T) < 1.5) { b.y = ty * T - b.h; b.vy = 0; b.onGround = true; break; }
          }
        }
      }
      if (!opts.noWallCheck && !b.onWallL && !b.onWallR) {
        const y1 = Math.floor((b.y + 2) / T), y2 = Math.floor((b.y + b.h - 3) / T);
        const txR = Math.floor((b.x + b.w + 0.5) / T); for (let ty = y1; ty <= y2; ty++) if (this.solidAt(txR, ty, vision)) { b.onWallR = true; break; }
        const txL = Math.floor((b.x - 0.5) / T); for (let ty = y1; ty <= y2; ty++) if (this.solidAt(txL, ty, vision)) { b.onWallL = true; break; }
      }
    }
    rectSolid(x, y, w, h, vision) {
      const x1 = Math.floor(x / T), x2 = Math.floor((x + w - 1) / T), y1 = Math.floor(y / T), y2 = Math.floor((y + h - 1) / T);
      for (let ty = y1; ty <= y2; ty++) for (let tx = x1; tx <= x2; tx++) if (this.solidAt(tx, ty, vision)) return true;
      return false;
    }
    checkHazard(rc) {
      const x1 = Math.floor(rc.x / T), x2 = Math.floor((rc.x + rc.w - 1) / T), y1 = Math.floor(rc.y / T), y2 = Math.floor((rc.y + rc.h - 1) / T);
      for (let ty = Math.max(0, y1); ty <= Math.min(this.h - 1, y2); ty++) for (let tx = Math.max(0, x1); tx <= Math.min(this.w - 1, x2); tx++) {
        const ch = this.grid[ty][tx];
        if (ch === '^') { if (rc.x < tx * T + T - 3 && rc.x + rc.w > tx * T + 3 && rc.y + rc.h > ty * T + 12 && rc.y < ty * T + T) return true; }
        else if (ch === 'v') { if (rc.x < tx * T + T - 3 && rc.x + rc.w > tx * T + 3 && rc.y < ty * T + T - 12 && rc.y + rc.h > ty * T) return true; }
        else if (ch === '~') { if (rc.x < tx * T + T && rc.x + rc.w > tx * T && rc.y + rc.h > ty * T + 10 && rc.y < ty * T + T) return true; }
      }
      return false;
    }
    countChar(ch) { let n = 0; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.grid[y][x] === ch) n++; return n; }
    hiddenAt(px, py) {
      const tx = Math.floor(px / T), ty = Math.floor(py / T);
      if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return false;
      return this.grid[ty][tx] === 'z';
    }
    // ===== ПЛИТЫ =====
    pressPlate(p) {
      if (p.pressed) return;
      p.pressed = true; this.platesPressed++;
      if (this.game) this.game.onPlatePressed(p);
    }
    allPlatesPressed() { return this.platesPressed >= this.platesTotal; }
    // ===== ОТРИСОВКА =====
    getChunk(cx, cy) {
      const key = cx + ',' + cy; let cv = this.chunks.get(key); if (cv) return cv;
      cv = document.createElement('canvas'); cv.width = CS; cv.height = CS; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      const x0 = cx * CH, y0 = cy * CH;
      for (let ty = y0; ty < y0 + CH; ty++) for (let tx = x0; tx < x0 + CH; tx++) {
        if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) continue;
        const ch = this.grid[ty][tx]; if (ch === ' ' || ch === 'z' || ch === 'H') continue;
        let mask = 0;
        if (this.solidChar(this.tileAt(tx, ty - 1)) && ty > 0) mask |= 1;
        if (this.solidChar(this.tileAt(tx + 1, ty)) && tx < this.w - 1) mask |= 2;
        if (this.solidChar(this.tileAt(tx, ty + 1)) && ty < this.h - 1) mask |= 4;
        if (this.solidChar(this.tileAt(tx - 1, ty)) && tx > 0) mask |= 8;
        const x = (tx - x0) * T, y = (ty - y0) * T;
        c.drawImage(BWC.Art.tileCanvas(this.theme, ch, mask, tx, ty), x, y);
        if (ch === '#') BWC.Light.surface(c, this.theme, x, y, mask, tx, ty);
      }
      this.chunks.set(key, cv); return cv;
    }
    drawStatic(ctx, camX, camY, time, vision, viewW, viewH) {
      const c0x = Math.floor(camX / CS), c1x = Math.floor((camX + viewW) / CS), c0y = Math.floor(camY / CS), c1y = Math.floor((camY + viewH) / CS);
      for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
        if (cx < 0 || cy < 0 || cx * CS >= this.pw || cy * CS >= this.ph) continue;
        ctx.drawImage(this.getChunk(cx, cy), cx * CS, cy * CS);
      }
      // скрытые платформы
      const tx0 = Math.max(0, Math.floor(camX / T) - 1), tx1 = Math.min(this.w - 1, Math.floor((camX + viewW) / T) + 1);
      const ty0 = Math.max(0, Math.floor(camY / T) - 1), ty1 = Math.min(this.h - 1, Math.floor((camY + viewH) / T) + 1);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        const ch = this.grid[ty][tx];
        if (ch === '#' && ty > 0 && this.def.map[ty-1][tx] === ' ') BWC.Light.verge(ctx,this.theme,tx,ty,time);
        if (ch !== 'H') continue;
        const hc = BWC.Art.tileCanvas(this.theme, 'H', 0, tx, ty);
        if (vision) { ctx.save(); ctx.globalAlpha = 0.88 + 0.12 * Math.sin(time * 5 + tx * 0.7); ctx.drawImage(hc, tx * T, ty * T); ctx.restore(); }
        else { ctx.save(); ctx.globalAlpha = 0.1 + 0.05 * Math.sin(time * 2.5 + tx); ctx.drawImage(hc, tx * T, ty * T); ctx.restore(); }
      }
      // зоны тени
      ctx.save(); ctx.fillStyle = 'rgba(8,6,26,.44)';
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (this.grid[ty][tx] === 'z') { this._rr(ctx, tx * T - 4, ty * T - 2, T + 8, T + 6, 10); ctx.fill(); }
      }
      ctx.restore();
    }
    _rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    drawProps(ctx, time, camX, camY, viewW, viewH) {
      const A = BWC.Art;
      for (const p of this.props) {
        if (p.x < camX - 80 || p.x > camX + viewW + 80 || p.y < camY - 80 || p.y > camY + viewH + 80) continue;
        const cx = p.x + 16, cy = p.y + 14, fl = Math.sin(time * 9 + p.tx * 1.7) * 2;
        // чаша-жаровня / фонарь
        const col = this.theme === 'night' ? '#ffc857' : (this.theme === 'tech' ? '#3ff2ff' : (this.theme === 'void' ? '#ff4d6a' : (this.theme === 'crystal' ? '#c9a8ff' : (this.theme === 'valley' ? '#5fe0ff' : '#ffb347'))));
        ctx.fillStyle = '#2c2548'; ctx.fillRect(cx - 9, cy + 6, 18, 5); ctx.fillRect(cx - 3, cy + 11, 6, 12); ctx.fillStyle = '#4a4070'; ctx.fillRect(cx - 10, cy + 4, 20, 3);
        A.drawGlow(ctx, this.theme === 'night' ? 'gold' : (this.theme === 'tech' ? 'cyan' : (this.theme === 'void' ? 'red' : (this.theme === 'valley' ? 'cyan' : 'orange'))), cx, cy, 70 + fl * 4, 0.5 + 0.1 * Math.sin(time * 7 + p.tx));
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - 6, cy + 5); ctx.quadraticCurveTo(cx - 5, cy - 6 - fl, cx, cy - 12 - fl); ctx.quadraticCurveTo(cx + 5, cy - 6 - fl, cx + 6, cy + 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.moveTo(cx - 3, cy + 4); ctx.quadraticCurveTo(cx - 1, cy - 3 - fl, cx, cy - 7 - fl); ctx.quadraticCurveTo(cx + 2, cy - 2 - fl, cx + 3, cy + 4); ctx.closePath(); ctx.fill();
      }
      for (const d of this.doors) {
        const open = this.game ? this.game.isDoorOpen(this, d) : true;
        ctx.drawImage(BWC.Art.SPR.door[this.theme][open ? 1 : 0], d.x - 16, d.y - 64);
        if (open) BWC.Art.drawGlow(ctx, 'green', d.x + 16, d.y - 16, 80, 0.3 + 0.12 * Math.sin(time * 4));
      }
      for (const pl of this.plates) {
        const vis = this.vision;
        ctx.drawImage(BWC.Art.SPR.plate[pl.pressed ? 1 : 0], pl.x, pl.y + 16);
        if (vis && !pl.pressed) BWC.Art.drawGlow(ctx, 'green', pl.x + 16, pl.y + 20, 42, 0.55 + 0.25 * Math.sin(time * 6 + pl.id));
      }
    }
  }
  BWC.World = World;
})();
