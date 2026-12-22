(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const Art = BWC.Art = {};

  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mulberry(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  class Pix {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
    set(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a === undefined ? 255 : a; }
    rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); }
    ell(cx, cy, rx, ry, c, a) {
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, c, a);
      }
    }
    line(x0, y0, x1, y1, c, th) {
      th = th || 1; const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.6));
      for (let i = 0; i <= n; i++) { const x = Math.round(x0 + dx * i / n), y = Math.round(y0 + dy * i / n); this.rect(x - ((th - 1) >> 1), y - ((th - 1) >> 1), th, th, c); }
    }
    tri(x1, y1, x2, y2, x3, y3, c, a) {
      const minx = Math.floor(Math.min(x1, x2, x3)), maxx = Math.ceil(Math.max(x1, x2, x3)), miny = Math.floor(Math.min(y1, y2, y3)), maxy = Math.ceil(Math.max(y1, y2, y3));
      const s = (ax, ay, bx, by, cx, cy) => (ax - cx) * (by - cy) - (bx - cx) * (ay - cy);
      for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
        const px = x + 0.5, py = y + 0.5;
        const d1 = s(px, py, x1, y1, x2, y2), d2 = s(px, py, x2, y2, x3, y3), d3 = s(px, py, x3, y3, x1, y1);
        const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0; if (!(neg && pos)) this.set(x, y, c, a);
      }
    }
    ring(cx, cy, r0, r1, c, a) {
      for (let y = Math.floor(cy - r1); y <= Math.ceil(cy + r1); y++) for (let x = Math.floor(cx - r1); x <= Math.ceil(cx + r1); x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d >= r0 && d <= r1) this.set(x, y, c, a);
      }
    }
    outline(c, a) {
      const cp = new Uint8ClampedArray(this.d), w = this.w, h = this.h;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4; if (cp[i + 3] > 0) continue;
        if ((x > 0 && cp[i - 4 + 3] > 0) || (x < w - 1 && cp[i + 7] > 0) || (y > 0 && cp[i - w * 4 + 3] > 0) || (y < h - 1 && cp[i + w * 4 + 3] > 0)) this.set(x, y, c, a);
      }
    }
    canvas() { const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h; cv.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return cv; }
  }
  Art.Pix = Pix; Art.rgb = rgb;

  function scaleCanvas(src, k) { const cv = document.createElement('canvas'); cv.width = src.width * k; cv.height = src.height * k; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(src, 0, 0, cv.width, cv.height); return cv; }
  Art.scaleCanvas = scaleCanvas;
  const whiteCache = new WeakMap();
  function whiteOf(cv) {
    let w = whiteCache.get(cv); if (w) return w;
    w = document.createElement('canvas'); w.width = cv.width; w.height = cv.height; const c = w.getContext('2d');
    c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, w.width, w.height);
    whiteCache.set(cv, w); return w;
  }
  Art.whiteOf = whiteOf;

  // ================= ПАЛИТРЫ КОТОВ =================
  function P(base, shade, light, iris, extra) {
    return Object.assign({
      base: rgb(base), shade: rgb(shade), light: rgb(light), outline: rgb('#1a1233'), earIn: rgb('#f2a7c3'),
      nose: rgb('#ff8fa8'), belly: rgb('#ffffff'), eyeW: rgb('#ffffff'), iris: rgb(iris), irisD: rgb('#1c4f9c'), pupil: rgb('#101018'),
      hi: rgb('#ffffff'), mouth: rgb('#3a2740'), whisk: rgb('#ffffff'), blush: rgb('#ff9fb8')
    }, extra || {});
  }
  const PAL = Art.PAL = {
    mother:  P('#fffaf4', '#bac4e8', '#ffffff', '#35e7b4', { irisD: rgb('#08747b'), outline: rgb('#241936'), earIn: rgb('#ff96a7') }),
    daughter:P('#e6edff', '#99aade', '#ffffff', '#69ddff', { irisD: rgb('#5645bd'), outline: rgb('#19183f'), earIn: rgb('#ffadd8') }),
    clone:   P('#4a3a78', '#2c2152', '#6c58a8', '#ff4d6a', { eyeW: rgb('#2a1630'), whisk: rgb('#8a78c0'), belly: rgb('#5a4890'), blush: rgb('#b04070') }),
    snow:    P('#f4f7ff', '#bfcdea', '#ffffff', '#3d8bff', { scarf: rgb('#2f7de0'), scarfD: rgb('#1d55a8') }),
    ugol:    P('#35304f', '#1f1b33', '#5a5480', '#ffb347', { belly: rgb('#4c466e'), irisD: rgb('#a85c10'), whisk: rgb('#b9b3d9'), earIn: rgb('#6e5f8f'), nose: rgb('#c98fa0'), mouth: rgb('#120e20') }),
    murz:    P('#8d99b8', '#5c6788', '#b9c4e0', '#5ff2ff', { belly: rgb('#c9d3ea'), irisD: rgb('#1a7f99'), earIn: rgb('#e2a0b8'), whisk: rgb('#e6ecff') }),
    michael: P('#a39bb5', '#6f6785', '#cfc8de', '#7ce7c0', { belly: rgb('#d9d3e6'), irisD: rgb('#2f8f6f'), earIn: rgb('#d9a0b5'), whisk: rgb('#eee9ff'), nose: rgb('#e09aa8') }),
    shaman:  P('#b7ad9f', '#7e7466', '#e2d8c6', '#f3ecd8', { belly: rgb('#d6ccba'), eyeW: rgb('#3a332c'), irisD: rgb('#b9ae97'), earIn: rgb('#caa79c'), whisk: rgb('#f5efe0'), nose: rgb('#d19a95') }),
    murka:   P('#2a1b45', '#150c28', '#4c3378', '#ff4dd2', { belly: rgb('#3a2960'), eyeW: rgb('#3a0f3a'), irisD: rgb('#a01a8a'), whisk: rgb('#7a5cae'), earIn: rgb('#7a3a8a'), blush: rgb('#7a2a6a') }),
    lion:    P('#3a2158', '#1b0e2e', '#6b47a0', '#ff3b3b', { belly: rgb('#4c2f70'), irisD: rgb('#9c1414'), whisk: rgb('#8f6cc0'), earIn: rgb('#5a2a6a'), nose: rgb('#b01f3a'), mouth: rgb('#0e0618') }),
    koto:    P('#fbfdff', '#bcd9f2', '#ffffff', '#3ff2b4', { belly: rgb('#eaf8ff'), irisD: rgb('#128a6c'), whisk: rgb('#ffffff'), nose: rgb('#ffb3c8') })
  };

  // ================= РИСОВАНИЕ КОТА 32x32 =================
  function catEyes(p, x1, x2, y, w, h, pal, style) {
    for (const x of [x1, x2]) {
      if (style === 'closed' || style === 'happy') {
        if (style === 'happy') { p.set(x, y + 1, pal.pupil); p.rect(x + 1, y, w - 2, 1, pal.pupil); p.set(x + w - 1, y + 1, pal.pupil); }
        else p.rect(x, y + 2, w, 1, pal.pupil);
        continue;
      }
      if (style === 'hurt') { p.set(x, y + 1, pal.pupil); p.set(x + w - 1, y + 2, pal.pupil); p.set(x, y + 3, pal.pupil); continue; }
      p.rect(x, y, w, h, pal.eyeW);
      p.rect(x, y + 1, w, h - 2, pal.iris);
      p.rect(x, y + h - 2, w, 1, pal.irisD);
      const cx = x + ((w - 1) >> 1);
      p.rect(cx, y + 1, 1, h - 2, pal.pupil);
      if (pal === PAL.mother || pal === PAL.daughter) {
        p.rect(x,y-1,w,1,pal.outline);p.set(x+w-1,y+2,pal.iris);p.set(x,y+3,pal.irisD);
        p.set(x+w-1,y,pal.irisD);p.set(x+1,y,pal.pupil);
      }
      p.set(x, y + 1, pal.hi);
      if (style === 'glow') { p.rect(x, y, w, h, pal.eyeW); p.rect(x, y + 1, w, h - 2, pal.hi); }
      if (style === 'angry') { p.set(x, y - 1, pal.outline); p.set(x + w - 1, y, pal.outline); p.set(x + (w >> 1), y - 1, pal.outline); }
    }
  }

  // Only the tail has been painted at this point. Keep it behind the runner.
  function turnTail(p) {
    const pixels = new Uint32Array(p.d.buffer);
    for (let y=0; y<p.h; y++) pixels.subarray(y*p.w,(y+1)*p.w).reverse();
  }

  // A narrow scarf, an enamel clasp and alternating paw positions. Draw
  // before outlining so the silhouette survives bright and dark backgrounds.
  function heroDetails(p, pal, pose, oy) {
    const small = pal === PAL.daughter, x = (small ? 12 : 16) + (pose.lean || 0);
    const y = (small ? 13 : 18) + oy, span = small ? 4 : 5;
    const dark = rgb(small ? '#493690' : '#006074'), mid = rgb(small ? '#a46af5' : '#00b48d');
    const shine = rgb(small ? '#f1c2ff' : '#72ffcf'), gold = rgb('#ffbf51');
    const phase = pose.phase || 0, running = pose.legs === 'run' || pose.legs === 'dash';
    const end = running ? 2 : x-span-4, tip = y+(running ? [-2,0,2,0][phase] : 4);
    p.line(x-span+1,y,end,tip,dark,2);
    p.line(x-span,y,end,tip,mid); p.set(end,tip,shine);
    p.rect(x-span,y,span*2,2,dark); p.rect(x-span+1,y,span*2-2,1,mid);
    p.rect(x-1,y+1,3,3,gold);p.set(x,y,shine);p.set(x,y+4,dark);
    p.set(x,y+1,pal.light);p.set(x,y+2,mid);p.set(x,y+3,dark);
    if (pose.stride !== undefined) {
      const arm=small?3:4;
      p.line(x+arm,y+2,x+arm+pose.stride,y+arm+1,pal.shade,2);
      p.rect(x+arm+pose.stride-1,y+arm+1,3,2,pal.light);
      p.line(x-arm,y+2,x-arm-pose.stride,y+arm,pal.base,2);
    }
    if (pose.climb !== undefined) {
      const hand = x+span+2, high = pose.climb ? y-2 : y+1;
      p.line(x+2,y+4,hand,high,pal.shade,2);p.rect(hand-1,high-1,3,3,pal.base);
      p.rect(hand+1,high-1,1,2,shine);p.rect(hand-2,y+5,3,2,pal.light);
      p.line(x+1,y+6,hand-2,y+6,pal.shade,2);
      p.rect(x-3,y+7,3,2,pal.base);
    } else if (pose.strike !== undefined) {
      const hand = p.w-4, high = y+[2,5,0][pose.strike];
      p.line(x+2,y+4,hand-2,high,pal.shade,3);p.line(x+2,y+3,hand-2,high,pal.light);
      p.rect(hand-2,high-1,3,3,pal.base);
      for(let i=-1;i<=1;i++) p.line(hand,high+i,hand+2,high+i*2,shine);
    } else if (pose.legs === 'stand') {
      for (const d of [-1,1]) {p.rect(x+d*span-1,y+3,2,small?3:5,pal.shade);p.rect(x+d*span-1,y+(small?5:7),2,2,pal.light);}
    }
    if (pose.legs==='jump' || pose.legs==='fall') {
      const spread=pose.legs==='jump'?1:3;
      for (const d of [-1,1]) {
        p.line(x+d*3,y+3,x+d*(span+spread),y+(spread===1?0:4),pal.base,2);
        p.set(x+d*(span+spread),y+(spread===1?0:4),pal.light);
      }
    }
    if (small) {
      p.line(10,4+oy,11,5+oy,pal.shade);p.line(14,4+oy,13,5+oy,pal.shade);
      p.set(12,4+oy,shine);
    } else {
      p.line(x-2,6+oy,x,4+oy,pal.light,2);p.set(x+1,6+oy,pal.shade);
      p.line(x-7,9+oy,x-6,8+oy,pal.light);
    }
  }
  function drawCat32(p, pal, pose, acc) {
    const legs = pose.legs || 'stand', bob = pose.bob || 0, tail = pose.tail || 0, eyes = pose.eyes || 'open', lean = pose.lean || 0;
    const oy = bob;
    // хвост
    const tw = Math.round(Math.sin(tail * 1.3) * 1.5);
    if (legs === 'run') { p.line(21, 24 + oy, 25, 23 + oy, pal.shade, 2); p.line(25, 23 + oy, 28, 21 + oy + tw, pal.base, 2); p.line(28, 21 + oy + tw, 30, 18 + oy, pal.light, 2); }
    else if (legs === 'jump') { p.line(21, 24 + oy, 24, 27 + oy, pal.base, 2); p.line(24, 27 + oy, 26, 30 + oy, pal.base, 2); p.set(25, 26 + oy, pal.light); }
    else if (legs === 'fall') { p.line(21, 24 + oy, 24, 22 + oy, pal.base, 2); p.line(24, 22 + oy, 26, 18 + oy, pal.base, 2); p.line(26, 18 + oy, 25, 15 + oy + tw, pal.light, 2); }
    else if (legs === 'dash') { p.line(20, 22, 24, 22, pal.base, 2); p.line(24, 22, 28, 21, pal.light, 2); p.line(28, 21, 31, 20 + tw, pal.shade, 2); }
    else if (legs === 'hurt') { p.line(21, 25, 25, 26, pal.base, 2); p.line(25, 26, 28, 29, pal.shade, 2); }
    else { p.line(21, 25 + oy, 24, 24 + oy, pal.shade, 2); p.line(24, 24 + oy, 26, 21 + oy, pal.base, 2); p.line(26, 21 + oy, 25 + tw, 17 + oy, pal.base, 2); p.set(25 + tw, 16 + oy, pal.light); }
    if (pal === PAL.mother) turnTail(p);
    // задние лапы
    if (legs === 'stand') { p.rect(11, 27 + oy, 3, 4, pal.shade); p.rect(18, 27 + oy, 3, 4, pal.shade); }
    else if (legs === 'sit') { p.ell(16, 26, 7, 4, pal.shade); p.rect(10, 29, 4, 2, pal.base); p.rect(18, 29, 4, 2, pal.base); }
    // тело
    if (legs === 'dash') {
      p.ell(14, 23, 7.5, 4.2, pal.base); p.ell(14.6, 24.2, 6.2, 3.2, pal.shade); p.ell(13, 22.2, 5, 2.4, pal.base); p.rect(9, 24, 8, 2, pal.belly);
    } else if (legs === 'jump' || legs === 'fall') {
      p.ell(16 + lean, 22 + oy, 5.4, 5.2, pal.base); p.ell(16.6 + lean, 23.2 + oy, 4.4, 4.2, pal.shade); p.ell(15.4 + lean, 21.6 + oy, 4, 3.6, pal.base); p.ell(14.6 + lean, 20.6 + oy, 2, 1.6, pal.light); p.ell(16 + lean, 24 + oy, 2.6, 2.4, pal.belly);
      // поджатые лапы
      p.rect(11 + lean, 26 + oy, 3, 3, pal.shade); p.rect(18 + lean, 26 + oy, 3, 3, pal.base);
    } else {
      p.ell(16 + lean, 22.5 + oy, 5.7, 5.3, pal.base); p.ell(16.6 + lean, 23.8 + oy, 4.8, 4.3, pal.shade); p.ell(15.4 + lean, 21.8 + oy, 4.3, 3.9, pal.base); p.ell(14.6 + lean, 20.6 + oy, 2.2, 1.7, pal.light); p.ell(16 + lean, 24.5 + oy, 2.7, 2.4, pal.belly);
    }
    // передние лапы
    if (legs === 'run') {
      const ph = pose.phase || 0; const f1 = pose.stride ?? [2,-1,-2,1][ph], f2 = -f1;
      p.line(12, 25 + oy, 12 + f1, 30 + oy - (pose.lift || 0), pal.shade, 2); p.line(19, 25 + oy, 19 + f2, 30 + oy, pal.base, 2);
      p.set(12 + f1, 31 + oy - (pose.lift || 0), pal.outline); p.set(19 + f2, 31 + oy, pal.outline);
    } else if (legs === 'stand' || legs === 'sit') {
      p.rect(12, 28 + oy, 3, 3, pal.base); p.rect(18, 28 + oy, 3, 3, pal.base); p.rect(12, 30 + oy, 3, 1, pal.shade); p.rect(18, 30 + oy, 3, 1, pal.shade);
    }
    // голова
    const hx = 16 + lean, hy = 11.5 + oy;
    p.tri(hx - 8, hy - 2.5, hx - 3.5, hy - 5.5, hx - 7.2, hy - 10.5, pal.base);
    p.tri(hx + 8, hy - 2.5, hx + 3.5, hy - 5.5, hx + 7.2, hy - 10.5, pal.base);
    p.tri(hx - 6.6, hy - 3.6, hx - 4.6, hy - 5.2, hx - 6.2, hy - 8.2, pal.earIn);
    p.tri(hx + 6.6, hy - 3.6, hx + 4.6, hy - 5.2, hx + 6.2, hy - 8.2, pal.earIn);
    p.ell(hx, hy, 7.4, 6.3, pal.base);
    p.ell(hx + 0.7, hy + 1.3, 6.2, 5.1, pal.shade);
    p.ell(hx - 0.6, hy - 0.6, 6.3, 5.2, pal.base);
    p.ell(hx - 2.4, hy - 2.6, 2.6, 1.7, pal.light);
    // пушистые щёчки
    p.tri(hx - 7, hy + 1, hx - 9.5, hy + 3, hx - 5.5, hy + 3.5, pal.base);
    p.tri(hx + 7, hy + 1, hx + 9.5, hy + 3, hx + 5.5, hy + 3.5, pal.base);
    if (acc) acc(p, pal, pose, oy);
    p.outline(pal.outline);
    // морда
    catEyes(p, Math.round(hx - 5.6), Math.round(hx + 2.6), Math.round(hy - 1.6), 3, 4, pal, eyes);
    if (eyes !== 'glow' && eyes !== 'closed' && eyes !== 'hurt') { p.set(Math.round(hx - 7.6), Math.round(hy + 2.4), pal.blush, 150); p.set(Math.round(hx + 6.6), Math.round(hy + 2.4), pal.blush, 150); }
    p.rect(Math.round(hx - 1), Math.round(hy + 1.9), 2, 1, pal.nose);
    p.set(Math.round(hx - 1), Math.round(hy + 2.9), pal.mouth); p.set(Math.round(hx), Math.round(hy + 2.9), pal.mouth);
    p.set(Math.round(hx - 2), Math.round(hy + 3.9), pal.mouth); p.set(Math.round(hx + 1), Math.round(hy + 3.9), pal.mouth);
    p.set(Math.round(hx - 10), Math.round(hy + 1.2), pal.whisk, 190); p.set(Math.round(hx - 9), Math.round(hy + 2.2), pal.whisk, 190);
    p.set(Math.round(hx + 9), Math.round(hy + 1.2), pal.whisk, 190); p.set(Math.round(hx + 8), Math.round(hy + 2.2), pal.whisk, 190);
  }

  // ================= КОТЁНОК 24x24 =================
  function drawKitten24(p, pal, pose, acc) {
    const legs = pose.legs || 'stand', oy = pose.bob || 0, tail = pose.tail || 0, eyes = pose.eyes || 'open';
    const tw = Math.round(Math.sin(tail * 1.4) * 1.2);
    if (legs === 'run') { p.line(16, 18 + oy, 19, 17 + oy, pal.base, 2); p.line(19, 17 + oy, 22, 15 + oy + tw, pal.light, 2); }
    else if (legs === 'jump') { p.line(16, 18 + oy, 19, 20 + oy, pal.base, 2); p.line(19, 20 + oy, 20, 22 + oy, pal.shade, 2); }
    else if (legs === 'fall') { p.line(16, 18 + oy, 19, 16 + oy, pal.base, 2); p.line(19, 16 + oy, 20, 13 + oy + tw, pal.light, 2); }
    else if (legs === 'dash') { p.line(15, 17, 19, 16, pal.base, 2); p.line(19, 16, 23, 15 + tw, pal.light, 2); }
    else { p.line(16, 19 + oy, 19, 18 + oy, pal.shade, 2); p.line(19, 18 + oy, 20 + tw, 15 + oy, pal.base, 2); p.set(20 + tw, 14 + oy, pal.light); }
    if (pal === PAL.daughter) turnTail(p);
    if (legs === 'stand' || legs === 'sit') { p.rect(9, 21 + oy, 2, 2, pal.shade); p.rect(13, 21 + oy, 2, 2, pal.shade); }
    if (legs === 'dash') { p.ell(10.5, 17.5, 5.6, 3.2, pal.base); p.ell(11, 18.4, 4.6, 2.4, pal.shade); p.rect(7, 18, 6, 2, pal.belly); }
    else { p.ell(12, 17 + oy, 4.4, 4.0, pal.base); p.ell(12.5, 18 + oy, 3.7, 3.3, pal.shade); p.ell(11.6, 16.4 + oy, 3.4, 2.9, pal.base); p.ell(12, 18.2 + oy, 2.2, 2.0, pal.belly); }
    if (legs === 'run') { const ph = pose.phase || 0, f1 = pose.stride ?? [2,-1,-2,1][ph], f2 = -f1; p.line(9, 19 + oy, 9 + f1, 22 + oy - (pose.lift || 0), pal.shade, 2); p.line(14, 19 + oy, 14 + f2, 22 + oy, pal.base, 2); }
    else if (legs === 'stand' || legs === 'sit') { p.rect(9, 21 + oy, 2, 2, pal.base); p.rect(13, 21 + oy, 2, 2, pal.base); }
    const hx = 12, hy = 8 + oy;
    p.tri(hx - 6.4, hy - 2, hx - 2.6, hy - 4.4, hx - 5.6, hy - 8.4, pal.base);
    p.tri(hx + 6.4, hy - 2, hx + 2.6, hy - 4.4, hx + 5.6, hy - 8.4, pal.base);
    p.tri(hx - 5.2, hy - 3, hx - 3.4, hy - 4.2, hx - 4.8, hy - 6.6, pal.earIn);
    p.tri(hx + 5.2, hy - 3, hx + 3.4, hy - 4.2, hx + 4.8, hy - 6.6, pal.earIn);
    p.ell(hx, hy, 6.0, 5.1, pal.base);
    p.ell(hx + 0.6, hy + 1.1, 5.0, 4.1, pal.shade);
    p.ell(hx - 0.6, hy - 0.5, 5.1, 4.2, pal.base);
    p.ell(hx - 1.9, hy - 2.2, 2.0, 1.4, pal.light);
    p.tri(hx - 5.6, hy + 1, hx - 7.8, hy + 2.6, hx - 4.4, hy + 3, pal.base);
    p.tri(hx + 5.6, hy + 1, hx + 7.8, hy + 2.6, hx + 4.4, hy + 3, pal.base);
    if (acc) acc(p, pal, pose, oy);
    p.outline(pal.outline);
    catEyes(p, Math.round(hx - 4.4), Math.round(hx + 1.6), Math.round(hy - 1.2), 3, 4, pal, eyes);
    p.set(hx - 1, hy + 2, pal.nose); p.set(hx, hy + 2, pal.nose);
    p.set(hx - 1, hy + 3, pal.mouth); p.set(hx, hy + 3, pal.mouth);
    p.set(hx - 8, hy + 1, pal.whisk, 190); p.set(hx + 7, hy + 1, pal.whisk, 190);
  }

  // ================= КОТОРОДИЦА 64x64 =================
  function wingPix(p, pal, dir, flap) {
    const s = dir, bx = 32 + 5 * s, by = 32;
    const white = rgb('#ffffff'), light = rgb('#e3f4ff'), mid = rgb('#bfe6ff'), deep = rgb('#93cff5'), edge = rgb('#6fb4ea');
    // веер из пяти длинных маховых перьев
    for (let i = 0; i < 5; i++) {
      const ang = (-86 + i * 23) * Math.PI / 180;
      const len = 34 - i * 4.0 + (i === 0 ? flap * 0.6 : flap * 0.3);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const tx = bx + s * ca * len, ty = by + 4 + sa * len + (i > 0 ? flap * 0.3 : 0);
      const w = 3.4;
      const ex = bx + s * ca * 11 - s * sa * w * 1.6, ey = by + 4 + sa * 11 + ca * w * 1.6;
      p.tri(bx, by + 5, tx, ty, ex, ey, i % 2 ? light : white);
      // тёмная кромка и прожилка пера
      p.line(bx + s * ca * 12, by + 4 + sa * 12, tx, ty, i < 2 ? mid : deep, 1);
      p.set(Math.round(tx), Math.round(ty), edge);
    }
    p.ell(bx + s * 6, by + 4, 8, 9, white); p.ell(bx + s * 7, by + 6, 6, 7, light);
    p.line(bx + s * 10, by + 2, bx + s * 14, by - 8 + flap * 0.4, mid, 2);
  }
  function drawKoto64(p, pal, pose) {
    const flap = pose.flap || 0, oy = pose.bob || 0, eyes = pose.eyes || 'open';
    // аура-нимб
    p.ring(32, 24 + oy, 19.5, 21.5, rgb('#ffd76a'), 255);
    p.ring(32, 24 + oy, 18.2, 19.3, rgb('#fff3c4'), 200);
    // крылья
    wingPix(p, pal, -1, flap); wingPix(p, pal, 1, flap);
    // хвост-шлейф
    p.line(37, 50 + oy, 46, 52 + oy, pal.base, 3); p.line(46, 52 + oy, 54, 46 + oy, pal.base, 3); p.line(54, 46 + oy, 58, 38 + oy, pal.shade, 2); p.set(58, 36 + oy, pal.light);
    // тело
    p.ell(32, 45 + oy, 8.5, 10.5, pal.base); p.ell(32.8, 46.5 + oy, 7.2, 9.2, pal.shade); p.ell(31.2, 44.2 + oy, 6.6, 8.6, pal.base); p.ell(32, 47 + oy, 4.6, 6, pal.belly);
    // лапы с золотыми браслетами
    p.ell(27, 57 + oy, 3, 2.4, pal.base); p.ell(37, 57 + oy, 3, 2.4, pal.base); p.rect(25, 55 + oy, 5, 1, rgb('#ffd76a')); p.rect(34, 55 + oy, 5, 1, rgb('#ffd76a'));
    // голова
    p.tri(21, 18 + oy, 27, 13 + oy, 21.5, 4 + oy, pal.base); p.tri(43, 18 + oy, 37, 13 + oy, 42.5, 4 + oy, pal.base);
    p.tri(21.5, 16 + oy, 25.5, 13.5 + oy, 22.5, 7.5 + oy, rgb('#ffd76a')); p.tri(42.5, 16 + oy, 38.5, 13.5 + oy, 41.5, 7.5 + oy, rgb('#ffd76a'));
    p.ell(32, 25 + oy, 11.5, 9.8, pal.base); p.ell(32.8, 26.4 + oy, 10, 8.2, pal.shade); p.ell(31.2, 24.2 + oy, 10, 8.4, pal.base); p.ell(28.5, 20.8 + oy, 4, 2.6, pal.light);
    // третья серьга-луна и ожерелье
    p.rect(20, 35 + oy, 24, 2, rgb('#ffd76a')); p.set(32, 36 + oy, rgb('#3ff2b4')); p.set(31, 36 + oy, rgb('#9dffd8')); p.set(33, 36 + oy, rgb('#9dffd8'));
    // третий глаз (ромб)
    p.rect(31, 15 + oy, 2, 7, rgb('#123a3a')); p.rect(31, 16 + oy, 2, 5, rgb('#3ff2b4')); p.rect(31, 17 + oy, 2, 3, rgb('#eaffe9')); p.set(30, 18 + oy, rgb('#3ff2b4')); p.set(33, 18 + oy, rgb('#3ff2b4')); p.set(30, 19 + oy, rgb('#3ff2b4')); p.set(33, 19 + oy, rgb('#3ff2b4'));
    p.outline(pal.outline);
    // глаза
    catEyes(p, 25, 36, 24 + oy, 4, 5, pal, eyes);
    p.set(31, 29 + oy, pal.nose); p.set(32, 29 + oy, pal.nose); p.set(31, 30 + oy, pal.mouth); p.set(32, 30 + oy, pal.mouth);
    p.set(21, 27 + oy, pal.whisk, 210); p.set(22, 29 + oy, pal.whisk, 210); p.set(42, 27 + oy, pal.whisk, 210); p.set(41, 29 + oy, pal.whisk, 210);
  }

  // ================= АКСЕССУАРЫ =================
  const ACC = {
    snow(p, pal) { p.rect(9, 17, 14, 3, pal.scarf); p.rect(9, 19, 14, 1, pal.scarfD); p.rect(21, 18, 4, 2, pal.scarf); p.rect(24, 19, 3, 2, pal.scarfD); },
    ugol(p, pal) { p.rect(9, 18, 14, 2, rgb('#7a2430')); p.rect(9, 19, 14, 1, rgb('#4a121c')); p.rect(24, 19, 4, 3, rgb('#7a2430')); p.set(8, 12, rgb('#ffd76a')); p.set(8, 13, rgb('#ffd76a')); },
    murz(p, pal) {
      p.rect(13, 27, 5, 4, rgb('#c9d3e6')); p.rect(13, 30, 5, 1, rgb('#6c7a99')); p.set(15, 28, rgb('#ff4d6a'));
      // голографический окуляр на левом глазу (смотрящего)
      p.rect(9, 9, 6, 5, rgb('#123a4a')); p.rect(10, 10, 4, 3, rgb('#5ff2ff')); p.rect(11, 11, 2, 1, rgb('#ffffff')); p.rect(14, 14, 2, 1, rgb('#3ff2ff'));
      p.rect(11, 1, 1, 4, rgb('#8d99b8')); p.set(10, 1, rgb('#5ff2ff')); p.set(12, 1, rgb('#5ff2ff')); p.set(11, 0, rgb('#ff4d6a'));
      // пояс с инструментами
      p.rect(9, 24, 14, 2, rgb('#3a4666')); p.set(16, 24, rgb('#5ff2ff'));
    },
    michael(p, pal) {
      // очки
      p.rect(10, 10, 5, 4, rgb('#1a1233')); p.rect(17, 10, 5, 4, rgb('#1a1233')); p.rect(15, 11, 2, 1, rgb('#1a1233'));
      p.rect(11, 11, 3, 2, rgb('#dff6ff')); p.rect(18, 11, 3, 2, rgb('#dff6ff')); p.set(12, 11, rgb('#ffffff')); p.set(19, 11, rgb('#ffffff'));
      // халат
      p.rect(8, 19, 16, 8, rgb('#e9e4f2')); p.rect(15, 19, 2, 8, rgb('#f7f4fd')); p.rect(8, 26, 16, 1, rgb('#b8b0cb')); p.set(12, 22, rgb('#8a7fa3')); p.set(13, 22, rgb('#8a7f9c'));
      // взъерошенный хохолок
      p.set(14, 0, pal.base); p.set(15, 0, pal.base); p.set(16, 1, pal.base); p.set(13, 1, pal.base); p.set(17, 2, pal.shade);
    },
    michaelPossessed(p, pal) {
      ACC.michael(p, pal); p.rect(10, 12, 5, 2, rgb('#ffffff')); p.rect(17, 12, 5, 2, rgb('#ffffff')); p.rect(11, 12, 3, 1, rgb('#ffffff')); p.rect(18, 12, 3, 1, rgb('#ffffff'));
      p.rect(9, 15, 1, 2, rgb('#ffffff')); p.rect(22, 15, 1, 2, rgb('#ffffff')); p.rect(10, 10, 5, 1, rgb('#ffffff')); p.rect(17, 10, 5, 1, rgb('#ffffff'));
    },
    shaman(p, pal) {
      // ожерелье из клыков
      p.rect(10, 18, 12, 1, rgb('#6b5a44')); for (let i = 0; i < 5; i++) { p.rect(11 + i * 2, 19, 1, 2, rgb('#f2ead8')); }
      p.rect(9, 19, 14, 2, rgb('#4a3f52')); p.rect(9, 21, 14, 1, rgb('#2e2638'));
      // слепые глаза: пелена
      p.rect(11, 11, 3, 2, rgb('#d9d2c0')); p.rect(18, 11, 3, 2, rgb('#d9d2c0'));
      // посох-перо за спиной
      p.line(6, 4, 8, 18, rgb('#8a7452'), 2); p.rect(4, 2, 3, 3, rgb('#9de0ff')); p.set(5, 3, rgb('#e9fbff'));
    },
    murka(p, pal) {
      // металлическая челюсть и шрамы
      p.rect(12, 15, 8, 2, rgb('#9aa6c4')); p.set(15, 15, rgb('#5a6588')); p.set(18, 15, rgb('#5a6588')); p.rect(11, 16, 1, 2, rgb('#9aa6c4')); p.rect(21, 15, 1, 2, rgb('#9aa6c4'));
      p.line(19, 5, 22, 8, rgb('#b25cff'), 1);
      p.rect(23, 22, 3, 3, rgb('#6c7a99')); p.set(24, 23, rgb('#ff4dd2'));
    }
  };

  function bakeCat(w, h, k, drawFn, pal, pose, acc) { const p = new Pix(w, h);
    if (!acc && (pal === PAL.mother || pal === PAL.daughter)) acc = heroDetails;
    drawFn(p, pal, pose, acc); return scaleCanvas(p.canvas(), k); }

  // ================= СБОРКА СПРАЙТОВ =================
  const SPR = Art.SPR = {};
  function buildCats() {
    const P32 = { idle: { legs: 'stand', tail: 0 }, blink: { legs: 'stand', tail: 1, eyes: 'closed' }, run0: { legs: 'run', phase: 0, bob: 0, tail: 2 }, run1: { legs: 'run', phase: 1, bob: -1, tail: 3 }, run2: { legs: 'run', phase: 2, bob: 0, tail: 4 }, run3: { legs: 'run', phase: 3, bob: -1, tail: 5 }, jump: { legs: 'jump', tail: 0 }, fall: { legs: 'fall', tail: 2 }, dash: { legs: 'dash', tail: 1, eyes: 'angry' }, atk0: { legs: 'stand', lean: 1, eyes: 'angry', tail: 2 }, atk1: { legs: 'run', phase: 0, lean: 1, eyes: 'angry', tail: 3 }, atk2: { legs: 'run', phase: 2, lean: 2, eyes: 'angry', tail: 4 }, cast: { legs: 'stand', lean: 0, tail: 1, eyes: 'glow' }, hurt: { legs: 'hurt', lean: -1, eyes: 'hurt', tail: 0 }, sit: { legs: 'sit', eyes: 'happy', tail: 0 } };
    const K24 = { idle: { legs: 'stand', tail: 0 }, blink: { legs: 'stand', tail: 1, eyes: 'closed' }, run0: { legs: 'run', phase: 0, tail: 2 }, run1: { legs: 'run', phase: 1, bob: -1, tail: 3 }, run2: { legs: 'run', phase: 2, bob: 0, tail: 4 }, run3: { legs: 'run', phase: 3, bob: -1, tail: 5 }, jump: { legs: 'jump' }, fall: { legs: 'fall' }, dash: { legs: 'dash', eyes: 'angry' }, atk0: { legs: 'stand', eyes: 'angry' }, atk1: { legs: 'run', phase: 1, eyes: 'angry' }, cast: { legs: 'stand', eyes: 'glow' }, hurt: { legs: 'hurt', eyes: 'hurt' }, sit: { legs: 'sit', eyes: 'happy' } };

    for (let i = 0; i < 3; i++) P32['atk'+i].strike = i;
    SPR.mother = {};
    for (const k in P32) SPR.mother[k] = [bakeCat(32, 32, 2, drawCat32, PAL.mother, P32[k])];
    SPR.mother.idle.push(bakeCat(32, 32, 2, drawCat32, PAL.mother, P32.blink));
    SPR.mother.atk = [P32.atk0, P32.atk1, P32.atk2].map(ps => bakeCat(32, 32, 2, drawCat32, PAL.mother, ps));

    K24.atk0.strike = 0; K24.atk1.strike = 1;
    SPR.daughter = {};
    for (const k in K24) SPR.daughter[k] = [bakeCat(24, 24, 2, drawKitten24, PAL.daughter, K24[k])];
    SPR.daughter.idle.push(bakeCat(24, 24, 2, drawKitten24, PAL.daughter, K24.blink));
    SPR.daughter.atk = [K24.atk0, K24.atk1].map(ps => bakeCat(24, 24, 2, drawKitten24, PAL.daughter, ps));

    SPR.clone = {};
    SPR.clone.idle = [bakeCat(32, 32, 2, drawCat32, PAL.clone, P32.idle), bakeCat(32, 32, 2, drawCat32, PAL.clone, P32.blink)];
    SPR.clone.run = [P32.run0, P32.run1, P32.run2, P32.run3].map(ps => bakeCat(32, 32, 2, drawCat32, PAL.clone, ps));
    SPR.clone.atk = [P32.atk0, P32.atk1, P32.atk2].map(ps => bakeCat(32, 32, 2, drawCat32, PAL.clone, ps));

    const npc = ['snow', 'ugol', 'murz', 'michael', 'shaman', 'murka'];
    for (const n of npc) {
      const acc = ACC[n] ? (p, pal, pose, oy) => ACC[n](p, pal, pose, oy) : null;
      const poses = { idle: { legs: 'stand', tail: 0 }, idle2: { legs: 'stand', tail: 2, eyes: 'closed' }, blink: { legs: 'stand', tail: 1, eyes: 'closed' } };
      SPR[n] = { idle: [bakeCat(32, 32, 2, drawCat32, PAL[n], poses.idle, acc), bakeCat(32, 32, 2, drawCat32, PAL[n], poses.idle2, acc)] };
    }
    SPR.michaelPos = { idle: [bakeCat(32, 32, 2, drawCat32, PAL.michael, { legs: 'stand', tail: 0, eyes: 'glow' }, ACC.michaelPossessed)] };

    for (const [sprites,size,draw,pal] of [[SPR.mother,32,drawCat32,PAL.mother],[SPR.daughter,24,drawKitten24,PAL.daughter]]) {
      sprites.run = Array.from({length:8},(_,i)=>bakeCat(size,size,2,draw,pal,{
        legs:'run',phase:i>>1,tail:i*.6,bob:[0,-1,-1,0,0,-1,-1,0][i],
        stride:[3,2,0,-2,-3,-2,0,2][i],lift:[0,0,0,1,2,2,1,0][i],lean:i%4===1?1:0
      }));
      sprites.climb = [0,1].map(i => bakeCat(size,size,2,draw,pal,{legs:'fall',climb:i,tail:i+1,bob:i,eyes:'open'}));
      sprites.land = [bakeCat(size,size,2,draw,pal,{legs:'sit',bob:1,tail:3})];
    }
    SPR.koto = {
      fly: [0, 2, 5, 7, 5, 2].map(flap => bakeCat(64, 64, 2, drawKoto64, PAL.koto, { flap, bob: -Math.round(flap / 4) })),
      cast: [bakeCat(64, 64, 2, drawKoto64, PAL.koto, { flap: 0, eyes: 'glow' })],
      hurt: [bakeCat(64, 64, 2, drawKoto64, PAL.koto, { flap: 6, eyes: 'hurt' })]
    };
  }

  // ================= ПОРТРЕТЫ 64x64 -> 128x128 =================
  function drawFace(p, pal, o) {
    // фон
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const t = y / 63; p.set(x, y, [Math.round(o.bg[0][0] + (o.bg[1][0] - o.bg[0][0]) * t), Math.round(o.bg[0][1] + (o.bg[1][1] - o.bg[0][1]) * t), Math.round(o.bg[0][2] + (o.bg[1][2] - o.bg[0][2]) * t)]); }
    for (let i = 0; i < 26; i++) { const sx = (i * 37 + 11) % 64, sy = (i * 53 + 7) % 40; p.set(sx, sy, [255, 235, 190], 70 + (i % 3) * 30); }
    const cx = o.cx || 32, cy = o.cy || 31, rx = o.rx || 17, ry = o.ry || 15;
    // плечи
    p.ell(cx, 66, rx + 10, 16, pal.base); p.ell(cx + 2, 68, rx + 8, 14, pal.shade); p.ell(cx - 2, 64, rx + 7, 13, pal.base); p.ell(cx, 68, rx - 2, 11, pal.belly);
    // уши
    p.tri(cx - rx + 1, cy - 4, cx - rx + 8, cy - ry + 2, cx - rx + 2, cy - ry - 11, pal.base);
    p.tri(cx + rx - 1, cy - 4, cx + rx - 8, cy - ry + 2, cx + rx - 2, cy - ry - 11, pal.base);
    p.tri(cx - rx + 4, cy - 6, cx - rx + 7.5, cy - ry + 1, cx - rx + 3.6, cy - ry - 7, pal.earIn);
    p.tri(cx + rx - 4, cy - 6, cx + rx - 7.5, cy - ry + 1, cx + rx - 3.6, cy - ry - 7, pal.earIn);
    // голова
    p.ell(cx, cy, rx, ry, pal.base); p.ell(cx + 1.6, cy + 2.2, rx - 2, ry - 2, pal.shade); p.ell(cx - 1, cy - 1.4, rx - 1, ry - 1.2, pal.base); p.ell(cx - 5, cy - 8, 6, 3.4, pal.light);
    p.tri(cx - rx + 1, cy + 4, cx - rx - 3, cy + 8, cx - rx + 4, cy + 9, pal.base);
    p.tri(cx + rx - 1, cy + 4, cx + rx + 3, cy + 8, cx + rx - 4, cy + 9, pal.base);
    if (o.accBefore) o.accBefore(p, pal, cx, cy);
    p.outline(pal.outline);
    // глаза крупные
    const ex = o.eyeDx || 7, ey = cy - 1, ew = o.ew || 6, eh = o.eh || 7;
    for (const s of [-1, 1]) {
      const x0 = Math.round(cx + s * ex - ew / 2), y0 = Math.round(ey - eh / 2);
      if (o.eyes === 'closed') { p.rect(x0, y0 + eh / 2, ew, 1, pal.outline); p.set(x0 - 1, y0 + eh / 2 + 1, pal.outline); p.set(x0 + ew, y0 + eh / 2 + 1, pal.outline); continue; }
      p.rect(x0, y0, ew, eh, pal.eyeW);
      p.rect(x0, y0 + 1, ew, eh - 2, pal.iris); p.rect(x0, y0 + eh - 2, ew, 1, pal.irisD);
      const px = x0 + Math.floor(ew / 3) + (o.look || 0); p.rect(px, y0 + 1, Math.max(1, ew - 2 * Math.floor(ew / 3)), eh - 2, pal.pupil);
      p.rect(x0, y0, 2, 2, pal.hi); p.set(x0 + ew - 1, y0 + eh - 2, pal.hi);
      if (o.eyes === 'glow') { p.rect(x0, y0, ew, eh, pal.eyeW); p.rect(x0 + 1, y0 + 1, ew - 2, eh - 2, pal.hi); }
      if (o.eyes === 'angry') { p.rect(x0 - (s < 0 ? 0 : 1), y0 - 2, ew + 1, 2, pal.outline); p.set(x0 + (s < 0 ? ew - 1 : 0), y0 - 3, pal.outline); }
      if (o.eyes === 'soft') { p.rect(x0, y0 - 1, ew, 1, pal.outline); p.set(x0 - 1, y0 + 1, pal.outline); p.set(x0 + ew, y0 + 1, pal.outline); }
    }
    // нос, рот, усы, румянец
    p.rect(cx - 2, cy + 4, 4, 2, pal.nose); p.rect(cx - 1, cy + 5, 2, 1, pal.shade);
    p.rect(cx - 1, cy + 7, 2, 1, pal.mouth); p.set(cx - 3, cy + 8, pal.mouth); p.set(cx - 4, cy + 7, pal.mouth); p.set(cx + 2, cy + 8, pal.mouth); p.set(cx + 3, cy + 7, pal.mouth);
    p.rect(cx - rx - 1, cy + 4, 5, 1, pal.whisk, 200); p.rect(cx - rx, cy + 6, 5, 1, pal.whisk, 200); p.rect(cx + rx - 4, cy + 4, 5, 1, pal.whisk, 200); p.rect(cx + rx - 5, cy + 6, 5, 1, pal.whisk, 200);
    p.rect(cx - ex - 5, cy + 4, 3, 2, pal.blush, 140); p.rect(cx + ex + 2, cy + 4, 3, 2, pal.blush, 140);
    if (o.accAfter) o.accAfter(p, pal, cx, cy);
  }

  function buildPortraits() {
    const PR = Art.portraits = {};
    const bgFor = c => [rgb(c[0]), rgb(c[1])];
    const mk = (who, pal, o) => { const p = new Pix(64, 64); drawFace(p, pal, o); PR[who] = scaleCanvas(p.canvas(), 2); };
    mk('mother', PAL.mother, { bg: bgFor(['#1d2a5e', '#3b2a78']) });
    mk('daughter', PAL.daughter, { bg: bgFor(['#25306b', '#51379a']), cy: 34, rx: 15, ry: 13.5, eyeDx: 6, ew: 6, eh: 7, look: 0 });
    mk('koto', PAL.koto, { bg: bgFor(['#0f3b3f', '#1b6a6a']),
      accAfter(p, pal, cx, cy) {
        p.rect(cx - 2, cy - 13, 4, 9, rgb('#123a3a')); p.rect(cx - 2, cy - 12, 4, 7, rgb('#3ff2b4')); p.rect(cx - 1, cy - 11, 2, 5, rgb('#eaffe9')); p.rect(cx - 4, cy - 9, 2, 2, rgb('#3ff2b4')); p.rect(cx + 2, cy - 9, 2, 2, rgb('#3ff2b4'));
        p.rect(cx - 22, cy - 18, 44, 2, rgb('#ffd76a'), 220);
        for (let i = 0; i < 10; i++) { p.set(cx - 24 + i * 5, 3 + (i % 2) * 2, rgb('#bff7ff'), 160); }
      } });
    mk('snow', PAL.snow, { bg: bgFor(['#16305e', '#2f5aa8']),
      accBefore(p, pal, cx, cy) { const p2 = p; p2.rect(cx - 18, cy + 14, 36, 6, pal.scarf); p2.rect(cx - 18, cy + 18, 36, 2, pal.scarfD); p2.rect(cx + 12, cy + 16, 10, 5, pal.scarfD); p2.line(cx - 22, cy - 18, cx - 12, cy - 8, rgb('#c9d3e6'), 2); },
      accAfter(p, pal, cx, cy) { p.set(cx - 26, 6, rgb('#ffffff'), 220); p.set(cx + 25, 10, rgb('#ffffff'), 180); } });
    mk('ugol', PAL.ugol, { bg: bgFor(['#2a1830', '#5a2a3a']),
      accBefore(p, pal, cx, cy) { p.rect(cx - 19, cy + 14, 38, 7, rgb('#7a2430')); p.rect(cx - 19, cy + 19, 38, 2, rgb('#4a121c')); p.set(cx + 19, cy + 4, rgb('#ffd76a')); p.set(cx + 19, cy + 5, rgb('#ffd76a')); },
      accAfter(p, pal) { p.set(8, 8, rgb('#ffb347'), 120); p.set(9, 9, rgb('#ffb347'), 90); p.set(55, 12, rgb('#ffb347'), 110); } });
    mk('murz', PAL.murz, { bg: bgFor(['#0e2a3e', '#1b5a6e']),
      accBefore(p, pal, cx, cy) { p.rect(cx - 20, cy - 8, 13, 11, rgb('#0e2a3e')); p.rect(cx - 19, cy - 7, 11, 9, rgb('#5ff2ff')); p.rect(cx - 17, cy - 5, 7, 5, rgb('#bff9ff')); p.rect(cx - 15, cy - 4, 3, 3, rgb('#0f6a7a')); p.rect(cx - 21, cy - 4, 3, 7, rgb('#3b496e')); p.rect(cx - 16, cy + 15, 30, 5, rgb('#3a4666')); p.rect(cx + 8, cy + 14, 6, 7, rgb('#c9d3e6')); p.set(cx + 10, cy + 16, rgb('#ff4d6a')); },
      accAfter(p, pal, cx, cy) { p.rect(cx - 1, 2, 2, 9, rgb('#8d99b8')); p.set(cx - 2, 1, rgb('#5ff2ff')); p.set(cx + 1, 1, rgb('#5ff2ff')); p.set(cx, 0, rgb('#ff4d6a')); } });
    mk('michael', PAL.michael, { bg: bgFor(['#1c1a3a', '#3d3a6e']),
      accBefore(p, pal, cx, cy) { p.rect(cx - 20, cy + 13, 40, 10, rgb('#e9e4f2')); p.rect(cx - 4, cy + 13, 8, 10, rgb('#f7f4fd')); p.rect(cx - 20, cy + 21, 40, 2, rgb('#b8b0cb')); p.rect(cx - 6, 2, 2, 4, pal.base); p.rect(cx - 4, 1, 3, 4, pal.base); p.rect(cx - 1, 3, 3, 3, pal.shade); },
      accAfter(p, pal, cx, cy) {
        // очки
        const ex = 7, ey = cy - 1;
        for (const s of [-1, 1]) { const x0 = cx + s * ex - 4, y0 = ey - 4; p.rect(x0, y0, 8, 1, rgb('#141226')); p.rect(x0, y0 + 7, 8, 1, rgb('#141226')); p.rect(x0, y0, 1, 8, rgb('#141226')); p.rect(x0 + 7, y0, 1, 8, rgb('#141226')); p.set(x0 + 1, y0 + 1, rgb('#ffffff'), 200); p.set(x0 + 2, y0 + 1, rgb('#ffffff'), 140); }
        p.rect(cx - 3, ey - 1, 6, 1, rgb('#141226'));
      } });
    mk('michaelPos', PAL.michael, { bg: bgFor(['#2a1030', '#5a2040']), eyes: 'glow',
      accBefore(p, pal, cx, cy) { p.rect(cx - 20, cy + 13, 40, 10, rgb('#3a2a4a')); p.rect(cx - 4, cy + 13, 8, 10, rgb('#4a3a5e')); p.rect(cx - 6, 2, 2, 4, rgb('#3a2a4a')); p.rect(cx - 4, 1, 3, 4, rgb('#3a2a4a')); p.rect(cx - 1, 3, 3, 3, rgb('#2a1a3a')); },
      accAfter(p, pal, cx, cy) { p.rect(cx - 18, cy + 12, 36, 3, rgb('#f2f2ff'), 90); p.rect(cx - 22, cy + 2, 4, 3, rgb('#e6e6ff'), 130); p.rect(cx + 18, cy - 4, 4, 2, rgb('#e6e6ff'), 110); } });
    mk('shaman', PAL.shaman, { bg: bgFor(['#241c3a', '#4a3a5e']), eyes: 'closed',
      accBefore(p, pal, cx, cy) { p.ell(cx, 66, 24, 16, rgb('#4a3f52')); p.ell(cx, 68, 20, 13, rgb('#2e2638')); for (let i = -3; i <= 3; i++) { p.rect(cx + i * 6 - 1, cy + 16, 3, 7, rgb('#f2ead8')); p.set(cx + i * 6, cy + 15, rgb('#6b5a44')); } p.line(cx - 26, 4, cx - 21, cy + 12, rgb('#8a7452'), 3); p.rect(cx - 30, 0, 6, 5, rgb('#9de0ff')); p.set(cx - 28, 2, rgb('#e9fbff')); p.rect(cx - 23, cy - 8, 32, 3, rgb('#6b5a44')); },
      accAfter(p, pal, cx, cy) { p.rect(cx - 10, cy - 2, 7, 2, rgb('#f6efdd')); p.rect(cx + 3, cy - 2, 7, 2, rgb('#f6efdd')); p.rect(cx - 9, cy - 3, 4, 1, rgb('#c9c0aa')); p.rect(cx + 5, cy - 3, 4, 1, rgb('#c9c0aa')); } });
    mk('murka', PAL.murka, { bg: bgFor(['#2a0f3a', '#6a1a6e']),
      accBefore(p, pal, cx, cy) { p.rect(cx - 12, cy + 8, 20, 4, rgb('#9aa6c4')); p.rect(cx - 12, cy + 11, 20, 1, rgb('#5a6588')); for (let i = -5; i <= 5; i += 5) p.set(cx + i, cy + 9, rgb('#3a4466')); p.line(cx + 8, cy - 16, cx + 15, cy - 10, rgb('#b25cff'), 2); p.line(cx + 15, cy - 10, cx + 12, cy - 5, rgb('#b25cff'), 1); p.rect(cx + 14, cy + 16, 8, 7, rgb('#6c7a99')); p.set(cx + 17, cy + 19, rgb('#ff4dd2')); p.set(cx + 18, cy + 20, rgb('#ff4dd2')); },
      accAfter(p, pal, cx, cy) { for (let i = 0; i < 4; i++) { p.set(cx - 20 + i * 2, cy - 14 - i, rgb('#c46bff'), 120); } } });
    mk('lion', PAL.lion, { bg: bgFor(['#2a0812', '#6e1220']), rx: 16, ry: 14, eyes: 'angry',
      accBefore(p, pal, cx, cy) {
        // тёмная грива
        for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r0 = 17, r1 = 25 + (i % 2) * 4; p.tri(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 - 2, cx + Math.cos(a + 0.16) * r0, cy + Math.sin(a + 0.16) * r0 - 2, cx + Math.cos(a + 0.08) * r1, cy + Math.sin(a + 0.08) * r1 - 2, i % 2 ? rgb('#241238') : rgb('#3d1f5c')); }
      },
      accAfter(p, pal, cx, cy) { p.tri(cx - 6, cy + 7, cx - 3, cy + 13, cx - 1, cy + 7, rgb('#fff3c4')); p.tri(cx + 6, cy + 7, cx + 3, cy + 13, cx + 1, cy + 7, rgb('#fff3c4')); p.rect(cx - 3, cy - 12, 6, 2, rgb('#ff3b3b')); p.rect(cx - 4, cy - 13, 8, 1, rgb('#7a1020')); } });
    mk('narr', PAL.mother, { bg: bgFor(['#12102a', '#2a2452']), eyes: 'closed', rx: 14, ry: 12, accBefore(p, pal, cx, cy) { p.ell(cx, cy, 12, 10, rgb('#9d92c2')); } });
  }
  // ================= ВРАГИ =================
  function drawCrawler(p, f) {
    const base = rgb('#58c05a'), shade = rgb('#2c7f40'), light = rgb('#a6f08e'), out = rgb('#123320'), belly = rgb('#d8f0a8'), eye = rgb('#ffe066'), red = rgb('#ff5a5a');
    const oy = f ? 0 : -1;
    p.rect(3, 10 + (f ? 1 : 0), 3, 2, shade); p.rect(10, 10 + (f ? 0 : 1), 3, 2, shade);
    p.ell(8, 6.5 + oy, 6, 4.6, base); p.ell(8.6, 7.6 + oy, 5, 3.6, shade); p.ell(7.2, 5.6 + oy, 4.7, 3.4, base); p.ell(6, 4 + oy, 2, 1.2, light); p.ell(8, 8.6 + oy, 3.2, 2, belly);
    p.tri(2, 5 + oy, 0, 1 + oy, 4, 3 + oy, base); p.tri(14, 5 + oy, 16, 1 + oy, 12, 3 + oy, base);
    p.line(9, 2 + oy, 11, 0 + oy, shade, 1); p.set(11, 0 + oy, red);
    p.outline(out);
    p.rect(5, 5 + oy, 2, 2, eye); p.rect(10, 5 + oy, 2, 2, eye); p.set(6, 6 + oy, out); p.set(11, 6 + oy, out);
    p.line(3,4+oy,6,5+oy,out);p.line(10,5+oy,13,4+oy,out);
    p.rect(7,2+oy,2,2,rgb('#dfff84'));p.set(8,2+oy,light);
    p.set(3,7+oy,light);p.set(12,7+oy,light);
    p.set(6, 8 + oy, out); p.set(7, 9 + oy, rgb('#ffffff')); p.set(8, 9 + oy, out); p.set(9, 9 + oy, rgb('#ffffff')); p.set(10, 8 + oy, out);
  }
  function drawFlyer(p, f) {
    const base = rgb('#6a4fd8'), shade = rgb('#3d2a8a'), light = rgb('#a892ff'), out = rgb('#170f36'), belly = rgb('#c4b6ff');
    const w = f ? -2 : 2;
    p.tri(8, 6, 2, 1 + w, 5, 8, rgb('#8f7df0')); p.tri(8, 6, 14, 0 + w, 12, 7, rgb('#8f7df0'));
    p.line(8, 6, 2, 1 + w, rgb('#d4c9ff'), 1); p.line(8, 6, 14, 0 + w, rgb('#d4c9ff'), 1);
    p.line(1, 9, 6, 8, base, 3); p.line(6, 8, 11, 8, base, 3); p.line(2, 10, 6, 9, belly, 1);
    p.ell(14, 7.5, 4.4, 3.8, base); p.ell(14.6, 8.4, 3.4, 2.8, shade); p.ell(13.6, 6.8, 3.2, 2.6, base);
    p.line(17, 8, 19, 10, rgb('#ff5a5a'), 1);
    p.outline(out);
    p.line(4,4+w,7,7,light);p.line(10,5,13,2+w,light);
    p.line(12,5,15,4,rgb('#dcc8ff'));p.rect(4,8,2,1,light);p.set(8,8,light);
    p.rect(14, 6, 2, 2, rgb('#ffe066')); p.set(15, 7, out);
    p.set(12, 10, rgb('#ffffff')); p.set(13, 11, rgb('#ffffff')); p.set(12, 11, out);
  }
  function drawTurret(p, f) {
    const d = rgb('#2c3654'), m = rgb('#56648e'), l = rgb('#8fa0cc'), out = rgb('#0c1122'), glow = f ? rgb('#ff5a8a') : rgb('#5ff2ff');
    p.rect(3, 14, 10, 5, d); p.rect(2, 17, 12, 2, rgb('#1a2138')); p.rect(4, 13, 8, 2, m); p.set(4, 17, l); p.set(11, 17, l); p.set(5, 15, glow);
    p.ell(8, 9, 5.4, 5.2, m); p.ell(8.6, 9.8, 4.4, 4.2, d); p.ell(7.4, 8.4, 4.4, 4.2, m); p.ell(6, 6.4, 1.8, 1.4, l);
    p.rect(6, 8, 4, 4, rgb('#101828')); p.ell(8, 10, 2.2, 2.2, glow); p.set(7, 9, rgb('#ffffff'));
    p.rect(12, 2, 4, 3, d); p.set(13, 3, glow);
    p.outline(out);
  }
  function drawShadowE(p, f) {
    const base = rgb('#251845'), shade = rgb('#120a26'), rim = rgb('#5a3aa0'), eye = rgb('#ffffff');
    const o = f ? 1 : 0;
    p.ell(10, 11, 7.4, 6, base); p.ell(10.8, 12, 6, 5, shade); p.ell(9, 10, 6.6, 5, base); p.ell(6.4, 8, 2.4, 1.6, rim);
    p.tri(4, 14, 2 + o, 19, 7, 16, base); p.tri(9, 15, 9 - o, 20, 12, 16, shade); p.tri(14, 14, 16 + o, 19, 12, 16, base);
    p.line(2, 10, 0 + o, 8, rim, 1); p.line(18, 10, 20 - o, 8, rim, 1);
    p.outline(shade);
    p.rect(5, 9, 3, 4, eye); p.rect(12, 9, 3, 4, eye); p.rect(6, 11, 2, 2, rgb('#3a1460')); p.rect(13, 11, 2, 2, rgb('#3a1460'));
  }
  function drawBeast(p, pose) {
    const base = rgb('#4fa845'), shade = rgb('#2a6a2c'), light = rgb('#93e072'), out = rgb('#102c16'), belly = rgb('#c6ea9e'), tooth = rgb('#fff3d0'), eye = rgb('#ff4d3a'), dark = rgb('#123018');
    const oy = pose === 'crouch' ? 5 : (pose === 'jump' ? -3 : 0), sq = pose === 'crouch' ? 3 : 0;
    // шипы на спине
    for (let i = 0; i < 4; i++) p.tri(44 + i * 5, 30 + oy - i * 2, 50 + i * 5, 14 + oy - i * 2, 54 + i * 5, 30 + oy - i * 3, rgb('#2f7a36'));
    // ноги
    p.rect(18, 48 + oy, 12, 16, shade); p.rect(36, 48 + oy, 12, 16, shade); p.rect(16, 58 + oy, 15, 6, base); p.rect(35, 58 + oy, 15, 6, base);
    p.set(19, 62 + oy, tooth); p.set(24, 62 + oy, tooth); p.set(40, 62 + oy, tooth); p.set(46, 62 + oy, tooth);
    // тело
    p.ell(33, 38 + oy, 20 - sq, 17 + sq * 0.4, base); p.ell(35, 40 + oy, 17, 14, shade); p.ell(31, 36 + oy, 17, 14, base); p.ell(26, 28 + oy, 8, 5, light); p.ell(32, 44 + oy, 11, 10, belly);
    // лапы-когти
    p.rect(8, 30 + oy, 9, 22, base); p.rect(9, 32 + oy, 5, 18, shade); p.ell(11, 54 + oy, 7, 5, base); p.tri(4, 57 + oy, 2, 63 + oy, 8, 59 + oy, tooth); p.tri(10, 58 + oy, 10, 64 + oy, 14, 58 + oy, tooth); p.tri(15, 57 + oy, 19, 63 + oy, 19, 56 + oy, tooth);
    p.rect(49, 32 + oy, 8, 20, shade); p.ell(54, 52 + oy, 6, 5, base);
    // голова
    p.tri(20, 18 + oy, 12, 8 + oy, 26, 12 + oy, base); p.tri(42, 16 + oy, 52, 6 + oy, 46, 20 + oy, base);
    p.ell(32, 19 + oy, 15, 12, base); p.ell(34, 21 + oy, 12, 10, shade); p.ell(31, 18 + oy, 13, 10, base); p.ell(27, 12 + oy, 5, 2.6, light);
    // пасть
    if (pose === 'crouch' || pose === 'jump') { p.ell(34, 26 + oy, 10, 6, dark); p.ell(34, 28 + oy, 6, 3, rgb('#a03040')); }
    else { p.rect(25, 25 + oy, 16, 4, dark); p.rect(27, 27 + oy, 12, 2, rgb('#7a2030')); }
    for (let i = 0; i < 4; i++) { p.tri(26 + i * 4, 24 + oy, 28 + i * 4, 29 + oy, 30 + i * 4, 24 + oy, tooth); if (pose === 'crouch' || pose === 'jump') p.tri(27 + i * 4, 31 + oy, 29 + i * 4, 26 + oy, 31 + i * 4, 31 + oy, tooth); }
    p.outline(out);
    // глаза
    p.rect(21, 14 + oy, 6, 4, eye); p.rect(36, 14 + oy, 6, 4, eye); p.rect(23, 15 + oy, 2, 2, out); p.rect(38, 15 + oy, 2, 2, out);
    for(let i=0;i<3;i++) {
      p.line(24+i,39+oy+i*4,32,41+oy+i*4,rgb('#84b756'));
      p.line(32,41+oy+i*4,40-i,39+oy+i*4,rgb('#84b756'));
    }
    for(const x of [9,50])for(let i=0;i<4;i++){
      p.rect(x+i%2*3,33+i*4+oy,4,2,light);p.rect(x+i%2*3,35+i*4+oy,3,1,dark);
    }
    p.rect(20, 12 + oy, 8, 2, dark); p.rect(35, 12 + oy, 8, 2, dark); p.set(21, 18 + oy, tooth); p.set(38, 18 + oy, tooth);
  }
  function drawEcho(p) {
    const base = rgb('#2a1848'), shade = rgb('#150b2a'), lite = rgb('#5b3a96'), claw = rgb('#c9a8ff'), out = rgb('#0a0516');
    // дым
    for (let i = 0; i < 16; i++) { const a = i * 0.9, r = 30 + (i % 4) * 5; p.ell(40 + Math.cos(a) * r * 0.7, 34 + Math.sin(a) * r * 0.5, 6, 5, rgb('#3a2166'), 120); }
    // предплечье
    p.line(68, 6, 44, 26, base, 18); p.line(70, 4, 47, 22, lite, 3); p.line(64, 12, 46, 32, shade, 4);
    // ладонь
    p.ell(34, 44, 22, 18, base); p.ell(36, 46, 19, 15, shade); p.ell(31, 42, 20, 16, base); p.ell(26, 36, 8, 5, lite);
    // пальцы с когтями
    const f = [[12, 34, 2, 56, 12, 66], [22, 50, 12, 66, 24, 70], [36, 54, 30, 70, 42, 68], [50, 46, 50, 62, 58, 60]];
    for (const a of f) { p.line(a[0], a[1], a[2], a[3], base, 8); p.line(a[2], a[3] - 2, a[4], a[5], claw, 3); p.set(a[4], a[5] + 1, rgb('#ffffff')); }
    for(const a of f){
      p.line(a[0]-2,a[1],a[2]-2,a[3]-2,lite,2);
      p.line(a[2],a[3],a[4],a[5],rgb('#fcf5ff'));
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;p.line(36+Math.cos(a)*10,40+Math.sin(a)*8,36+Math.cos(a)*14,40+Math.sin(a)*12,rgb('#c36df2'));
    }
    // глаз на ладони
    p.ell(36, 40, 8, 6, out); p.ell(36, 40, 6.4, 4.6, rgb('#fff3e0')); p.ell(36, 40, 3.6, 3.6, rgb('#ff3b3b')); p.rect(35, 38, 2, 4, out); p.set(33, 37, rgb('#ffffff'));
    p.outline(out);
  }
  function drawMurkaBoss(p, pose) {
    const base = rgb('#2a1b45'), shade = rgb('#150c28'), lite = rgb('#4c3378'), met = rgb('#9aa6c4'), metD = rgb('#4a5578'), out = rgb('#0a0614'), mag = rgb('#ff4dd2');
    const oy = pose === 'idle1' ? 1 : 0, atk = pose === 'atk';
    // механические лапы-паука
    const legs = atk ? [[24, 30, 6, 22, 4, 44], [24, 30, 42, 22, 44, 44], [24, 32, 8, 38, 2, 47], [24, 32, 40, 38, 46, 47]] : [[24, 30, 8, 24 + oy, 6, 44], [24, 30, 40, 24 + oy, 42, 44], [24, 32, 10, 36, 5, 46], [24, 32, 38, 36, 43, 46]];
    for (const l of legs) { p.line(l[0], l[1], l[2], l[3], met, 3); p.line(l[2], l[3], l[4], l[5], metD, 3); p.rect(l[2] - 2, l[3] - 2, 4, 4, rgb('#2c3654')); p.set(l[4], l[5], mag); }
    for(const l of legs){
      p.line(l[2],l[3],l[4],l[5]-2,mag);
      p.ell(l[2],l[3],3,3,metD);p.ell(l[2],l[3],2,2,mag);p.set(l[2]-1,l[3]-1,rgb('#fff6fa'));
    }
    // тело и голова
    p.ell(24, 31 + oy, 10, 10, base); p.ell(25, 32 + oy, 8, 8, shade); p.ell(23, 30 + oy, 8, 8, base);
    p.tri(15, 17 + oy, 19, 12 + oy, 15, 5 + oy, base); p.tri(33, 17 + oy, 29, 12 + oy, 33, 5 + oy, base);
    p.ell(24, 19 + oy, 10, 8.6, base); p.ell(25, 20 + oy, 8.4, 7, shade); p.ell(23, 18 + oy, 8.4, 7, base);
    // челюсть и коготь
    p.rect(16, 23 + oy, 16, 3, met); p.rect(16, 25 + oy, 16, 1, metD); for (let i = 0; i < 4; i++) p.set(18 + i * 4, 24 + oy, out);
    if (atk) { p.line(36, 26, 47, 20, met, 4); p.tri(44, 14, 48, 22, 41, 20, rgb('#ff9be6')); p.line(12, 26, 2, 20, met, 4); p.tri(5, 14, 1, 22, 8, 20, rgb('#ff9be6')); }
    p.outline(out);
    p.rect(18, 17 + oy, 4, 4, mag); p.rect(27, 17 + oy, 4, 4, mag); p.rect(19, 18 + oy, 2, 2, rgb('#ffffff')); p.rect(28, 18 + oy, 2, 2, rgb('#ffffff'));
    p.set(24, 22 + oy, rgb('#ff8fe6')); p.rect(20, 14 + oy, 8, 2, rgb('#7a3a8a'));
  }
  function drawLion(p, roar) {
    const mane = [rgb('#2a1345'), rgb('#3d1f5c'), rgb('#1a0c2c')], face = rgb('#4a2a6e'), faceL = rgb('#6b4790'), faceD = rgb('#33204f'), out = rgb('#0a0414'), tooth = rgb('#fff3d0'), red = rgb('#ff3b3b'), dark = rgb('#10061c');
    // A solid ruff behind two interlocking rows of flame-shaped locks.
    p.ell(64,66,48,47,mane[2]);
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2, r0 = 36, r1 = 58 + (i % 3) * 5 - (roar ? 4 : 0);
      p.tri(64 + Math.cos(a) * r0, 66 + Math.sin(a) * r0, 64 + Math.cos(a + 0.21) * r0, 66 + Math.sin(a + 0.21) * r0, 64 + Math.cos(a + 0.105) * r1, 66 + Math.sin(a + 0.105) * r1, mane[i % 3]);
    }
    for(let i=0;i<30;i++){
      const a=(i+.5)*Math.PI/15,dx=Math.cos(a),dy=Math.sin(a);
      const len=53+(i%3)*4;
      p.line(64+dx*38,66+dy*38,64+dx*len,66+dy*len,i%3?rgb('#78418d'):rgb('#e74378'),2);
      p.tri(64+dx*25,66+dy*25,64+dx*46,66+dy*46,64+dx*32-dy*8,66+dy*32+dx*8,mane[(i+1)%3]);
    }
    // уши
    p.ell(42, 34, 8, 8, face); p.ell(86, 34, 8, 8, face); p.ell(43, 35, 4, 4, rgb('#7a3a8a')); p.ell(85, 35, 4, 4, rgb('#7a3a8a'));
    // морда
    p.ell(64, 62, 32, 28, face); p.ell(66, 66, 28, 24, faceD); p.ell(62, 60, 29, 25, face); p.ell(52, 46, 12, 6, faceL);
    for(const d of [-1,1]){
      p.line(64,45,64+13*d,35,rgb('#f07e89'),2);
      p.line(64,39,64+7*d,34,rgb('#ffbc88'));
      p.line(64+d*19,62,64+d*30,57,rgb('#9a5ca9'),2);
      p.line(64+d*20,66,64+d*29,64,faceL,2);
    }
    p.tri(64,26,59,35,64,43,red);p.tri(64,26,69,35,64,43,rgb('#ffab76'));
    p.line(64,30,64,38,tooth);
    // брови
    p.tri(42, 46, 60, 52, 42, 54, mane[2]); p.tri(86, 46, 68, 52, 86, 54, mane[2]);
    // глаза
    p.ell(51, 55, 6.5, 5, dark); p.ell(77, 55, 6.5, 5, dark); p.ell(51, 55, 4.6, 3.6, red); p.ell(77, 55, 4.6, 3.6, red); p.ell(51, 55, 2.6, 2.2, rgb('#ffd0a0')); p.ell(77, 55, 2.6, 2.2, rgb('#ffd0a0')); p.rect(50, 50, 2, 10, out); p.rect(76, 50, 2, 10, out); p.set(49, 53, rgb('#ffffff')); p.set(75, 53, rgb('#ffffff'));
    // нос и морда
    p.ell(64, 74, 20, 13, faceL); p.ell(64, 78, 16, 9, rgb('#7a54a0')); p.tri(58, 70, 70, 70, 64, 77, rgb('#1a0c2c')); p.rect(63, 70, 2, 2, rgb('#ff8fa8'));
    if (roar) {
      p.ell(64, 88, 19, 11, dark); p.ell(64, 91, 13, 6, rgb('#8a1f3a')); p.ell(64, 94, 9, 3, rgb('#ff6b7a'));
      for (let i = 0; i < 5; i++) { p.tri(49 + i * 7, 81, 52 + i * 7, 90, 55 + i * 7, 81, tooth); p.tri(50 + i * 7, 97, 53 + i * 7, 89, 56 + i * 7, 97, tooth); }
    } else {
      p.line(48, 84, 64, 88, dark, 2); p.line(64, 88, 80, 84, dark, 2);
      p.tri(52, 86, 55, 95, 58, 87, tooth); p.tri(70, 87, 73, 95, 76, 86, tooth);
    }
    p.outline(out);
  }

  // ================= ПРЕДМЕТЫ И ОБЪЕКТЫ =================
  function drawEmerald(p, f) {
    const dark=rgb('#052637'),rim=rgb('#aaffdf'),spark=rgb('#ffffff');
    const x=6+[0,1,2,1,0][f];
    p.tri(2,6,5,2,11,2,rim);p.tri(2,6,11,2,14,6,rgb('#44efbe'));
    p.tri(2,6,8,15,14,6,rgb('#058e79'));
    p.tri(2,6,x,6,8,15,rgb('#21d694'));p.tri(x,6,x+3,6,8,15,rim);
    p.tri(x+3,6,14,6,8,15,rgb('#047262'));p.tri(5,2,x,6,x+3,6,rgb('#15b98b'));
    p.line(2,6,5,2,spark);p.line(5,2,11,2,rim);p.line(2,6,13,6,rim);
    p.line(2,6,8,14,rim);p.line(13,6,8,14,rgb('#53fbbc'));p.outline(dark);
    p.rect(x-2,3,1,5,spark);p.rect(x-4,5,5,1,spark);
  }
  function drawHeart(p, f) {
    const r = rgb('#ff4d6a'), l = rgb('#ffa3b5'), d = rgb('#b81f3f'), out = rgb('#3a0a18');
    p.ell(4, 4.5, 3.4, 3.2, r); p.ell(8, 4.5, 3.4, 3.2, r); p.tri(0.8, 5.5, 11.2, 5.5, 6, 11.5, r);
    p.ell(8.6, 5.2, 2.6, 2.4, d); p.ell(3.6, 3.6, 2.2, 2, r); p.ell(7.4, 3.6, 2.2, 2, r); p.tri(2, 5, 10, 5, 6, 10, r);
    p.rect(2, 3, 2, 2, l); if (f) p.set(5, 2, rgb('#ffffff'));
    p.outline(out);
  }
  function drawMana(p, f) {
    const b = rgb('#5fc8ff'), l = rgb('#c9f2ff'), d = rgb('#2a7de0'), out = rgb('#0a2450');
    p.tri(6, 0.5, 2, 5, 10, 5, l); p.tri(2, 5, 6, 11.5, 6, 5, b); p.tri(10, 5, 6, 11.5, 6, 5, d); p.line(6, 1, 6, 11, rgb('#eaf9ff'), 1);
    p.outline(out); p.set([2, 9, 10, 3][f % 4], [3, 2, 8, 9][f % 4], rgb('#ffffff'));
  }
  function drawCheckpoint(p,on) {
    const ink=rgb('#10122a'),base=rgb('#394264'),gold=rgb('#e6aa5b'),shine=rgb('#fff2bd');
    const core=rgb(on?'#3effb6':'#7ccaff'),shade=rgb(on?'#097869':'#47418d');
    p.rect(2,24,16,3,base);p.rect(4,21,12,4,base);p.rect(6,16,8,6,base);
    p.rect(2,24,16,1,gold);p.rect(4,21,12,1,shine);p.rect(9,17,2,4,core);
    for(const side of [-1,1]){
      const x=side<0?2:17;
      p.line(x,8,x,12,gold,2);p.line(x,12,10,18,gold,2);p.line(x,10,10,17,shine);
      p.line(x,10,x-side,6,shine);p.line(x,8,x-side*3,12,gold);
    }
    p.tri(10,1,5,8,14,8,core);p.tri(10,15,5,8,14,8,shade);
    p.tri(10,2,6,8,10,14,shine);p.line(10,3,10,13,core);
    p.outline(ink);p.rect(8,6,4,1,shine);p.rect(9,5,1,3,shine);
  }
  function drawPlate(p, on) {
    const st = rgb('#b9c2de'), stD = rgb('#5d6790'), stL = rgb('#eef2ff'), out = rgb('#10142a'), g = on ? rgb('#5ff2b4') : rgb('#ffc857'), gd = on ? rgb('#1f8a66') : rgb('#a86a12');
    p.rect(1, on ? 4 : 0, 14, 4, st); p.rect(1, (on ? 6 : 2), 14, 2, stD); p.rect(2, on ? 4 : 0, 12, 1, stL);
    p.rect(3, 8, 10, 2, stD); p.rect(5, 8, 2, 2, g); p.rect(9, 8, 2, 2, g);
    p.rect(4, on ? 5 : 1, 3, 1, gd); p.rect(6, on ? 5 : 1, 4, 1, g); p.rect(9, on ? 5 : 1, 3, 1, gd);
    p.outline(out);
  }
  function drawRune(p, on) {
    const c = on ? rgb('#5ff2b4') : rgb('#3d3a66'), d = on ? rgb('#eaffe9') : rgb('#5a568a');
    p.ring(8, 8, 5.5, 7, c); p.ring(8, 8, 1.6, 3, d); p.rect(7, 2, 2, 12, c); p.rect(2, 7, 12, 2, c); p.set(3, 3, d); p.set(13, 3, d); p.set(3, 13, d); p.set(13, 13, d);
  }
  function drawDoor(p, accent, open) {
    const st = rgb('#3a3358'), stD = rgb('#221d3c'), stL = rgb('#6e659c'), out = rgb('#0c0a1c');
    p.rect(2, 2, 28, 46, st); p.rect(2, 2, 28, 4, stL); p.rect(2, 6, 3, 42, stL); p.rect(27, 6, 3, 42, stD); p.rect(2, 44, 28, 4, stD);
    for (let i = 0; i < 6; i++) { p.set(4, 10 + i * 6, accent); p.set(27, 10 + i * 6, accent); }
    p.tri(8, 2, 24, 2, 16, 9, stL);
    if (open) {
      for (let y = 8; y < 44; y++) for (let x = 7; x < 25; x++) { const d = Math.hypot(x - 16, y - 26); const r = (d * 0.9 + Math.atan2(y - 26, x - 16) * 1.3); const t = (Math.sin(r * 2.2) + 1) / 2; const c = t > 0.66 ? [255, 255, 255] : (t > 0.33 ? accent : [Math.round(accent[0] * 0.35), Math.round(accent[1] * 0.35), Math.round(accent[2] * 0.35)]); p.set(x, y, c); }
      p.rect(14, 22, 4, 8, rgb('#ffffff')); p.rect(13, 24, 6, 4, rgb('#ffffff'));
    } else {
      p.rect(7, 8, 18, 36, rgb('#120e26')); p.rect(8, 9, 16, 34, rgb('#1c1638'));
      for (let i = 0; i < 5; i++) { p.line(8, 12 + i * 7, 24, 16 + i * 7, rgb('#2c254e'), 1); }
      p.ell(16, 26, 5, 5, accent); p.rect(14, 25, 4, 5, rgb('#120e26')); p.rect(15, 27, 2, 4, accent);
    }
    p.outline(out);
  }
  function drawMirror(p) {
    const fr = rgb('#c9a24a'), frD = rgb('#7a5a22'), gl = rgb('#bfe9ff'), glD = rgb('#7fb6ff'), out = rgb('#1a1230');
    p.ell(16, 18, 13, 15, fr); p.ell(17, 19, 12, 14, frD); p.ell(15, 17, 12, 14, fr); p.ell(16, 18, 9.5, 11.5, gl); p.ell(17.4, 19.6, 7.4, 9.4, glD); p.ell(15.6, 17.4, 7.4, 9.2, gl);
    p.line(11, 12, 20, 22, rgb('#ffffff'), 2); p.line(14, 10, 17, 14, rgb('#ffffff'), 1);
    p.rect(13, 33, 6, 10, frD); p.rect(14, 33, 3, 10, fr); p.rect(8, 43, 16, 4, fr); p.rect(8, 45, 16, 2, frD);
    p.set(6, 8, rgb('#ffd76a')); p.set(26, 10, rgb('#ffd76a')); p.set(26, 26, rgb('#ffd76a'));
    p.outline(out);
  }
  function drawBolt(p) { p.rect(0, 1, 9, 2, rgb('#c9f7ff')); p.rect(9, 0, 3, 4, rgb('#5ff2ff')); p.set(1, 1, rgb('#ffffff')); }
  function drawClot(p, f) { const b = rgb('#2a1345'), r = rgb('#ff3b6a'); p.ell(5, 5, 4.6, 4.6, b); p.ell(5.4, 5.4, 3.2, 3.2, rgb('#4c2478')); p.ell(5, 5, 1.8, 1.8, r); p.set(4 + (f ? 0 : 1), 4, rgb('#ffffff')); }
  function drawGaze(p, f) { p.ring(6, 6, 4, 5.6, rgb('#3ff2b4')); p.ell(6, 6, 3.6, 3.2, rgb('#eafff2')); p.ell(6, 6, 2, 2, rgb('#2fa877')); p.rect(5, 5, 2, 2, rgb('#0c3a2a')); p.set(4 + (f ? 1 : 0), 4, rgb('#ffffff')); }
  function drawRay(p) { p.rect(0, 2, 22, 2, rgb('#bff7ff')); p.rect(2, 1, 14, 4, rgb('#5ff2b4')); p.rect(6, 0, 8, 6, rgb('#eaffe9')); p.rect(0, 2, 5, 2, rgb('#ffffff')); }
  function drawShock(p, f) { const c = f ? rgb('#ffd76a') : rgb('#ff8b4a'); p.tri(2, 12, 8, 2, 8, 12, c); p.tri(8, 12, 14, 4, 14, 12, rgb('#c9521f')); p.rect(2, 10, 14, 2, rgb('#ffe9b0')); }
  function drawHerb(p) {
    const s = rgb('#7fe0b0'), p1 = rgb('#eaf6ff'), p2 = rgb('#9fd0ff'), c = rgb('#ffe38a');
    p.line(8, 8, 8, 15, s, 1); p.line(8, 12, 5, 10, s, 1); p.line(8, 13, 11, 11, s, 1);
    p.ell(8, 5.5, 3.4, 2.4, p2); p.ell(8, 3.6, 2.4, 2.6, p1); p.ell(8, 7.4, 2.2, 2.2, p2); p.ell(8, 5.5, 1.6, 1.4, c); p.set(7, 3, rgb('#ffffff'));
  }
  function drawStar(p) { p.rect(2, 0, 1, 5, rgb('#ffffff')); p.rect(0, 2, 5, 1, rgb('#ffffff')); p.set(1, 1, rgb('#ffffff'), 180); p.set(3, 1, rgb('#ffffff'), 180); p.set(1, 3, rgb('#ffffff'), 180); p.set(3, 3, rgb('#ffffff'), 180); }
  function drawSlash(p, f) {
    const r1 = 13 + f * 2, r2 = 9 + f * 2;
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x + 0.5 - 10, dy = y + 0.5 - 16; const d = Math.hypot(dx, dy); const a = Math.atan2(dy, dx);
      const span = 1.15 - f * 0.12;
      if (a > -span && a < span) {
        if (d <= r1 && d >= r1 - 3.2) p.set(x, y, f === 0 ? rgb('#bff7e6') : (f === 1 ? rgb('#ffffff') : rgb('#9ff0d0')), 235);
        else if (d <= r2 && d >= r2 - 1.6) p.set(x, y, rgb('#5ff2b4'), 170);
      }
    }
  }

  function buildEnemiesAndItems() {
    const g = k => (src) => scaleCanvas(src, 2);
    SPR.crawler = [0, 1].map(f => { const p = new Pix(16, 12); drawCrawler(p, f); return g()(p.canvas()); });
    SPR.flyer = [0, 1].map(f => { const p = new Pix(20, 14); drawFlyer(p, f); return g()(p.canvas()); });
    SPR.turret = [0, 1].map(f => { const p = new Pix(16, 20); drawTurret(p, f); return g()(p.canvas()); });
    SPR.shadowE = [0, 1].map(f => { const p = new Pix(20, 20); drawShadowE(p, f); return g()(p.canvas()); });
    SPR.beast = {}; ['idle', 'crouch', 'jump'].forEach(ps => { const p = new Pix(64, 64); drawBeast(p, ps); SPR.beast[ps] = scaleCanvas(p.canvas(), 2); });
    SPR.beast.crouch = SPR.beast.crouch;
    SPR.echo = (() => { const p = new Pix(72, 72); drawEcho(p); return scaleCanvas(p.canvas(), 2); })();
    SPR.murka = {}; ['idle0', 'idle1', 'atk'].forEach(ps => { const p = new Pix(48, 48); drawMurkaBoss(p, ps); SPR.murka[ps] = scaleCanvas(p.canvas(), 2); });
    SPR.lion = [false, true].map(r => { const p = new Pix(128, 128); drawLion(p, r); return scaleCanvas(p.canvas(), 2); });
    SPR.emerald = [0, 1, 2, 3, 4].map(f => { const p = new Pix(16, 16); drawEmerald(p, f); return scaleCanvas(p.canvas(), 2); });
    SPR.heart = [0, 1].map(f => { const p = new Pix(12, 12); drawHeart(p, f); return scaleCanvas(p.canvas(), 2); });
    SPR.mana = [0, 1, 2, 3].map(f => { const p = new Pix(12, 12); drawMana(p, f); return scaleCanvas(p.canvas(), 2); });
    SPR.cp = [false, true].map(on => { const p = new Pix(20, 28); drawCheckpoint(p, on); return scaleCanvas(p.canvas(), 2); });
    SPR.plate = [false, true].map(on => { const p = new Pix(16, 8); drawPlate(p, on); return scaleCanvas(p.canvas(), 2); });
    SPR.rune = [false, true].map(on => { const p = new Pix(16, 16); drawRune(p, on); return scaleCanvas(p.canvas(), 2); });
    SPR.mirror = (() => { const p = new Pix(32, 48); drawMirror(p); return scaleCanvas(p.canvas(), 2); })();
    SPR.herb = (() => { const p = new Pix(16, 16); drawHerb(p); return scaleCanvas(p.canvas(), 2); })();
    SPR.bolt = (() => { const p = new Pix(14, 6); drawBolt(p); return scaleCanvas(p.canvas(), 2); })();
    SPR.clot = [0, 1].map(f => { const p = new Pix(10, 10); drawClot(p, f); return scaleCanvas(p.canvas(), 2); });
    SPR.gazeOrb = [0, 1].map(f => { const p = new Pix(12, 12); drawGaze(p, f); return scaleCanvas(p.canvas(), 2); });
    SPR.rayBolt = (() => { const p = new Pix(24, 8); drawRay(p); return scaleCanvas(p.canvas(), 2); })();
    SPR.shock = [0, 1].map(f => { const p = new Pix(16, 14); drawShock(p, f); return scaleCanvas(p.canvas(), 2); });
    SPR.star = (() => { const p = new Pix(5, 5); drawStar(p); return scaleCanvas(p.canvas(), 3); })();
    SPR.slash = [0, 1, 2].map(f => { const p = new Pix(32, 32); drawSlash(p, f); return scaleCanvas(p.canvas(), 2); });
    const ACCENTS = { forest: rgb('#7df0b0'), canyon: rgb('#ffc857'), temple: rgb('#ffd966'), crystal: rgb('#c9a8ff'), night: rgb('#8fa8ff'), valley: rgb('#5fe0ff'), tech: rgb('#3ff2ff'), void: rgb('#ff5a7a') };
    SPR.door = {};
    for (const th in ACCENTS) SPR.door[th] = [false, true].map(open => { const p = new Pix(32, 48); drawDoor(p, ACCENTS[th], open); return scaleCanvas(p.canvas(), 2); });
  }

  // ================= СВЕЧЕНИЕ =================
  const GLOW_COLORS = { white: '255,255,255', gold: '255,214,110', green: '95,240,164', cyan: '95,230,255', red: '255,80,100', purple: '170,110,255', magenta: '255,77,210', blue: '90,150,255', orange: '255,150,70' };
  const glowCache = {};
  function glowCanvas(color) {
    if (glowCache[color]) return glowCache[color];
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const c = cv.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); const rgbv = GLOW_COLORS[color] || GLOW_COLORS.white;
    g.addColorStop(0, 'rgba(' + rgbv + ',1)'); g.addColorStop(0.35, 'rgba(' + rgbv + ',0.55)'); g.addColorStop(1, 'rgba(' + rgbv + ',0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128); glowCache[color] = cv; return cv;
  }
  Art.drawGlow = function (ctx, color, x, y, r, alpha) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.drawImage(glowCanvas(color), x - r, y - r, r * 2, r * 2); ctx.restore();
  };

  // ================= ТАЙЛЫ =================
  const TT = {
    forest: { style: 'bricks', base: rgb('#5a3d2b'), light: rgb('#7d583b'), dark: rgb('#3b2619'), deep: rgb('#261710'), cap: rgb('#3aa64a'), capLight: rgb('#8ae272'), capDark: rgb('#237336'), accent: rgb('#f7e26b'), plank: rgb('#8a6136'), plankD: rgb('#5a3c1e') },
    canyon: { style: 'strata', base: rgb('#9c4633'), light: rgb('#c96a45'), dark: rgb('#6c2c25'), deep: rgb('#451a16'), cap: rgb('#e39a58'), capLight: rgb('#ffd08f'), capDark: rgb('#ad6231'), accent: rgb('#ffd76a'), plank: rgb('#b0613a'), plankD: rgb('#74381f') },
    temple: { style: 'blocks', base: rgb('#b3863c'), light: rgb('#dab055'), dark: rgb('#7a5623'), deep: rgb('#513715'), cap: rgb('#f0c45a'), capLight: rgb('#fff2b0'), capDark: rgb('#b3862f'), accent: rgb('#2e9f98'), plank: rgb('#d9b25c'), plankD: rgb('#8f6a2a') },
    crystal: { style: 'crystal', base: rgb('#584795'), light: rgb('#8570c8'), dark: rgb('#382c66'), deep: rgb('#211944'), cap: rgb('#c9a8ff'), capLight: rgb('#f0e2ff'), capDark: rgb('#8665e0'), accent: rgb('#7ce8ff'), plank: rgb('#8f7be0'), plankD: rgb('#5846a8') },
    night: { style: 'wood', base: rgb('#363f6d'), light: rgb('#5560a0'), dark: rgb('#212850'), deep: rgb('#121736'), cap: rgb('#6c7bbf'), capLight: rgb('#a9b8f5'), capDark: rgb('#414c86'), accent: rgb('#ffc857'), plank: rgb('#7a5a3a'), plankD: rgb('#4a3320') },
    valley: { style: 'mush', base: rgb('#21424e'), light: rgb('#34636f'), dark: rgb('#132b35'), deep: rgb('#0a1a21'), cap: rgb('#38c8f5'), capLight: rgb('#b8f4ff'), capDark: rgb('#1c7aa2'), accent: rgb('#2bd6a0'), plank: rgb('#2f6f86'), plankD: rgb('#18404f') },
    tech: { style: 'panel', base: rgb('#232d48'), light: rgb('#3a4a70'), dark: rgb('#131a2e'), deep: rgb('#0a0f1e'), cap: rgb('#3ff2ff'), capLight: rgb('#d6fcff'), capDark: rgb('#1a8fa8'), accent: rgb('#ff4fd8'), plank: rgb('#4a5f8f'), plankD: rgb('#26324f') },
    void: { style: 'void', base: rgb('#211340'), light: rgb('#3a2368'), dark: rgb('#130a26'), deep: rgb('#080414'), cap: rgb('#ff4d6a'), capLight: rgb('#ffc2cd'), capDark: rgb('#8f1830'), accent: rgb('#c48bff'), plank: rgb('#5a3a8a'), plankD: rgb('#2e1c50') }
  };
  Art.TT = TT;

  function drawSolid(p, tp, mask, v) {
    p.rect(0, 0, 16, 16, tp.base);
    switch (tp.style) {
      case 'bricks': {
        // Broken basalt and roots beneath the canopy, not a repeating wall.
        p.rect(0,0,16,16,rgb('#1b2439'));
        for(let i=0;i<6;i++) {
          const x=(i*7+v*3)%17,y=(i*11+v*5)%16;
          p.ell(x,y,5,3,rgb('#30334b'));p.line(x-3,y-2,x+1,y-3,rgb('#534359'));
          p.rect(x+1,y+1,3,1,rgb('#232939'));
        }
        if(!(mask&1))for(let j=0;j<3;j++) {
          const x=j*6+v%3;
          p.line(x,2,x+2,8,rgb('#40333e'),2);p.line(x+2,8,x,10+j,rgb('#654452'));
        }
        break;
      }
      case 'strata':
        for (let i = 0; i < 3; i++) { const y = 3 + i * 4 + (v % 3); p.rect(0, y, 16, 1, tp.dark); p.rect(2 + (v * 3 + i * 5) % 9, y - 1, 3, 1, tp.light, 130); }
        p.set(3 + v % 5, 5 + v % 6, tp.accent, 200); p.set(4 + v % 5, 5 + v % 6, tp.accent, 200);
        break;
      case 'blocks':
        p.rect(0, 7, 16, 1, tp.dark); p.rect(v % 2 ? 4 : 10, 0, 1, 7, tp.dark); p.rect(v % 2 ? 11 : 5, 8, 1, 8, tp.dark); p.rect(2, 2, 4, 1, tp.light); p.rect(8, 10, 5, 1, tp.light, 140); p.rect(12, 3, 2, 2, tp.accent); p.set(13, 4, rgb('#bfe9e6'));
        break;
      case 'crystal':
        p.tri(0, 16, 16, 0, 16, 16, tp.dark); p.tri(2, 14, 10, 6, 12, 14, tp.base); p.line(3, 13, 11, 5, tp.light); p.line(8, 12, 13, 7, tp.light, 1); p.set(4 + v % 7, 11 - v % 5, rgb('#e9dcff')); p.set(10 - v % 4, 9 + v % 3, tp.accent, 200); p.set(6, 3 + v % 4, tp.light, 150);
        break;
      case 'wood':
        for (let i = 0; i < 3; i++) p.rect(i * 5 + 2, 0, 1, 16, tp.dark);
        p.rect(0, 5, 16, 1, tp.light, 80); p.rect(0, 11, 16, 1, tp.dark); p.set(3 + v % 9, 7 + v % 6, tp.accent, 180); p.set(4 + v % 9, 8 + v % 6, tp.accent, 110);
        break;
      case 'mush':
        p.ell(4 + v % 6, 5 + v % 5, 3, 2.4, tp.dark); p.ell(11 - v % 4, 11 - v % 3, 2.6, 2, tp.dark); p.set(5 + v % 6, 4 + v % 5, tp.accent, 200); p.rect(9, 3, 2, 1, tp.light, 140); p.set(3, 12 - v % 3, tp.accent, 170);
        break;
      case 'panel':
        p.rect(1, 1, 14, 1, tp.light, 110); p.rect(0, 15, 16, 1, tp.deep); p.rect(15, 0, 1, 16, tp.deep); p.rect(0, 0, 1, 16, tp.dark);
        p.rect(2, 4, 5, 1, tp.dark); p.rect(8, 4, 1, 5, tp.dark); p.rect(8, 9, 5, 1, tp.light, 150); p.rect(12, 9, 1, 3, tp.dark); p.set(12, 12, tp.accent); p.set(4, 11, v % 2 ? tp.accent : tp.dark); p.set(5, 11, tp.dark); p.set(13, 3, v % 3 ? tp.dark : tp.accent);
        break;
      default:
        p.ell(8, 8, 5, 1.5, tp.dark); p.ell(4 + v % 5, 4 + v % 6, 2.2, 2.2, tp.deep); p.set(6 + v % 6, 9 + v % 4, tp.accent, 220); p.set(11 - v % 5, 3 + v % 4, tp.light, 130);
    }
    if (!(mask & 8)) { p.rect(0, 0, 1, 16, tp.deep); p.rect(1, 0, 1, 16, tp.dark); }
    if (!(mask & 2)) { p.rect(15, 0, 1, 16, tp.deep); p.rect(14, 0, 1, 16, tp.dark, 190); }
    if (!(mask & 4)) { p.rect(0, 14, 16, 2, tp.deep); p.rect(0, 13, 16, 1, tp.dark); }
    if (!(mask & 1)) {
      p.rect(0, 0, 16, 1, tp.capLight); p.rect(0, 1, 16, 2, tp.cap); p.rect(0, 3, 16, 1, tp.cap);
      for (let x = 0; x < 16; x++) { const h = ((x * 73 + v * 37 + 19) % 11) / 11; if (h > 0.5) { p.set(x, 4, tp.capDark); if (h > 0.82) p.set(x, 5, tp.capDark); } }
      if (tp.style === 'panel' || tp.style === 'void' || tp.style === 'crystal') p.rect(0, 1, 16, 1, rgb('#ffffff'), 140);
      if (!(mask & 8)) p.set(0, 0, tp.capDark);
      if (!(mask & 2)) p.set(15, 0, tp.capDark);
    }
  }
  function drawOneWay(p,tp,v) {
    p.rect(0,0,16,6,tp.deep);p.rect(0,0,16,1,tp.capLight);p.rect(0,1,16,2,tp.cap);
    p.rect(1,3,14,2,tp.plank);p.rect(3+v,3,6,1,tp.light);
    for(const x of [1,12]){p.rect(x,1,2,5,tp.plankD);p.rect(x,1,2,2,tp.accent);p.set(x,1,tp.capLight);}
    p.line(2,5,5,7,tp.deep);p.line(13,5,10,7,tp.deep);
    if(tp.style==='bricks'||tp.style==='mush'){
      for(let i=0;i<4;i++){const x=i*4+v%2;p.rect(x,5,1,2+(i+v)%4,tp.capDark);p.rect(x,6,2,1,tp.cap);}
    }
  }
  function drawHiddenTile(p) {
    const g = rgb('#5ff2b4'), l = rgb('#d9fff0'), d = rgb('#1f8a66');
    p.rect(0, 3, 16, 1, l, 240); p.rect(0, 4, 16, 2, g, 225); p.rect(0, 6, 16, 1, d, 220); p.rect(0, 7, 16, 1, d, 130);
    for (let x = 1; x < 16; x += 4) p.set(x, 5, rgb('#ffffff'), 200);
    p.rect(2, 1, 2, 2, l, 180); p.rect(12, 2, 2, 1, l, 150); p.set(7, 0, g, 160);
  }
  function drawSpikeTile(p, down) {
    const l = rgb('#dfe6f5'), m = rgb('#9aa6c4'), d = rgb('#4c5676'), out = rgb('#14182c');
    const barY = down ? 0 : 13; p.rect(0, barY, 16, 3, d); p.rect(0, barY + (down ? 0 : 2), 16, 1, out);
    for (let k = 0; k < 4; k++) {
      const cx = k * 4 + 2;
      if (!down) { p.tri(cx - 2, 13, cx + 2, 13, cx, 3, m); p.tri(cx - 1.2, 12, cx + 0.2, 12, cx, 4, l); p.set(cx, 3, out); }
      else { p.tri(cx - 2, 3, cx + 2, 3, cx, 13, m); p.tri(cx - 1.2, 4, cx + 0.2, 4, cx, 12, l); p.set(cx, 12, out); }
    }
    for (let k = 0; k < 4; k++) { const cx = k * 4 + 2; p.set(cx - 2, down ? 3 : 12, out); p.set(cx + 2, down ? 3 : 12, out); }
  }
  function drawSealTile(p) {
    const base = rgb('#3b2f62'), dark = rgb('#1c1638'), lite = rgb('#5d4c94'), gold = rgb('#ffd45a'), out = rgb('#0c0a1c');
    p.rect(1, 1, 14, 14, base); p.rect(1, 14, 14, 1, dark); p.rect(14, 1, 1, 14, dark); p.rect(1, 1, 14, 1, lite); p.rect(1, 1, 1, 14, lite);
    p.ring(8, 8, 4, 5, gold); p.rect(7, 4, 2, 8, gold); p.rect(4, 7, 8, 2, gold); p.rect(7, 7, 2, 2, rgb('#fff3c4'));
    p.rect(0, 0, 1, 16, dark, 160); p.rect(15, 0, 1, 16, dark, 160); p.rect(0, 15, 16, 1, dark, 200);
    p.set(2, 2, gold); p.set(13, 2, gold); p.set(2, 13, gold); p.set(13, 13, gold);
  }
  function drawCodeTile(p) {
    const base = rgb('#0f1a30'), dark = rgb('#060b18'), cy = rgb('#3ff2ff'), mg = rgb('#ff4fd8'), lite = rgb('#28405f');
    p.rect(1, 1, 14, 14, base); p.rect(1, 1, 14, 1, lite); p.rect(1, 1, 1, 14, lite); p.rect(1, 14, 14, 1, dark); p.rect(14, 1, 1, 14, dark);
    for (let y = 3; y < 14; y += 3) p.rect(2, y, 12, 1, rgb('#16263f'));
    p.rect(5, 7, 6, 5, cy); p.rect(6, 8, 4, 3, base); p.rect(7, 9, 2, 1, cy); p.set(8, 10, cy);
    p.rect(6, 4, 4, 1, cy); p.rect(6, 5, 1, 2, cy); p.rect(9, 5, 1, 2, cy); p.rect(7, 5, 2, 1, cy, 140);
    p.set(2, 2, mg); p.set(13, 2, mg); p.set(2, 13, mg); p.set(13, 13, mg); p.set(3, 2, cy); p.set(12, 13, cy);
  }
  function drawWaterTile(p) { for (let y = 4; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, rgb(y < 6 ? '#6fd0ff' : '#2f7fd8'), y < 6 ? 170 : 140); p.rect(0, 4, 16, 1, rgb('#d9f4ff'), 200); }

  const tileCache = new Map();
  Art.tileCanvas = function (theme, ch, mask, tx, ty) {
    const v = (tx * 3 + ty * 5 + ((tx * ty) & 3)) % 4;
    const key = theme + '|' + ch + '|' + mask + '|' + v;
    let c = tileCache.get(key); if (c) return c;
    const tp = TT[theme] || TT.forest; const p = new Pix(16, 16);
    if (ch === '#') drawSolid(p, tp, mask, v);
    else if (ch === '-') drawOneWay(p, tp, v);
    else if (ch === 'H') drawHiddenTile(p);
    else if (ch === '^') drawSpikeTile(p, false);
    else if (ch === 'v') drawSpikeTile(p, true);
    else if (ch === 'S') drawSealTile(p);
    else if (ch === 'K') drawCodeTile(p);
    else if (ch === '~') drawWaterTile(p);
    c = scaleCanvas(p.canvas(), 2); tileCache.set(key, c); return c;
  };

  // ================= ФОНЫ (ПАРАЛЛАКС) =================
  Art.drawWeather = function (ctx, theme, t, camX, camY, W, H) {
    W = W || 1280; H = H || 720;
    const H1 = BWC.U.hash;
    if (theme === 'forest' || theme === 'night' || theme === 'temple' || theme === 'crystal' || theme === 'canyon') {
      const n = theme === 'canyon' ? 26 : 30, col = theme === 'canyon' ? 'orange' : (theme === 'temple' ? 'gold' : (theme === 'crystal' ? 'purple' : 'green'));
      for (let i = 0; i < n; i++) {
        const sx = H1(i, 1), sy = H1(i, 2), sp = 0.4 + H1(i, 3) * 0.8, ph = H1(i, 4) * 6.28;
        let x = (sx * (W+320) + Math.sin(t * sp + ph) * 60 - camX * (0.3 + sx * 0.4)) % (W + 80); if (x < 0) x += W + 80;
        let y = (sy * H + Math.cos(t * sp * 0.7 + ph) * 40 + (theme === 'temple' ? -t * 24 : 0) - (camY * sy * 0.3)) % H; if (y < 0) y += H;
        const a = 0.35 + 0.45 * Math.sin(t * (1.5 + sp) + ph);
        if (a > 0.12) Art.drawGlow(ctx, col, x, y, 14 + sx * 12, a * 0.8);
      }
    } else if (theme === 'valley') {
      for (let i = 0; i < 34; i++) {
        const sx = H1(i, 5), sy = H1(i, 6), sp = 14 + H1(i, 7) * 30, ph = H1(i, 8) * 6.28;
        let x = (sx * W + Math.sin(t * 0.6 + ph) * 30) % W; if (x < 0) x += W;
        let y = (sy * 760 - t * sp - (camY * 0.5) % 760) % 760; if (y < 0) y += 760;
        Art.drawGlow(ctx, i % 3 === 0 ? 'cyan' : 'blue', x, y, 10 + sx * 10, 0.3 + 0.3 * Math.sin(t * 2 + ph));
      }
    } else if (theme === 'tech') {
      ctx.save(); ctx.strokeStyle = 'rgba(95,230,255,.28)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < 46; i++) {
        const sx = H1(i, 9), sp = 520 + H1(i, 10) * 380;
        const x = sx * W, y = ((t * sp + H1(i, 11) * 720) % 760) - 20;
        ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 22 + H1(i, 12) * 16);
      }
      ctx.stroke(); ctx.restore();
    } else if (theme === 'void') {
      for (let i = 0; i < 26; i++) {
        const sx = H1(i, 13), sy = H1(i, 14), sp = 10 + H1(i, 15) * 24, ph = H1(i, 16) * 6.28;
        let x = (sx * W + Math.sin(t * 0.5 + ph) * 40) % W; if (x < 0) x += W;
        let y = (sy * 760 - t * sp) % 760; if (y < 0) y += 760;
        Art.drawGlow(ctx, i % 4 === 0 ? 'red' : 'purple', x, y, 12 + sx * 10, 0.25 + 0.25 * Math.sin(t * 1.7 + ph));
      }
    }
  };

  Art.init = function () {
    if (Art.ready) return;
    buildCats(); buildPortraits(); buildEnemiesAndItems();
    Art.ready = true;
  };
})();
