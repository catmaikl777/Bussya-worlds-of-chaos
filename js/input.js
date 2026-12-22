(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const I = BWC.Input = {};
  const down = {}, pressed = {};
  const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'special', 'vision', 'swap', 'interact', 'pause', 'mute', 'confirm', 'back'];
  ACTIONS.forEach(a => { down[a] = false; pressed[a] = false; });
  I.joy = { x: 0, y: 0, active: false };
  I.touchOpt = 'auto';

  const KEYMAP = {
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    Space: 'jump', KeyZ: 'jump', KeyJ: 'attack', KeyX: 'attack', KeyK: 'dash', KeyC: 'dash', KeyL: 'special',
    KeyV: 'vision', KeyQ: 'vision', Tab: 'swap', KeyE: 'interact', Escape: 'pause', KeyM: 'mute', Enter: 'confirm', NumpadEnter: 'confirm'
  };
  const PREVENT = { Space: 1, ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Tab: 1, Enter: 1, KeyE: 1 };

  function press(a) { if (!down[a]) pressed[a] = true; down[a] = true; }
  function release(a) { down[a] = false; }

  window.addEventListener('keydown', e => {
    if (e.code === 'Tab' && BWC.Game.state !== 'play') return;
    const a = KEYMAP[e.code]; if (!a) return;
    if (PREVENT[e.code]) e.preventDefault();
    if (BWC.Audio) BWC.Audio.unlock();
    if (e.repeat) return;
    if (a === 'mute') { if (BWC.Audio) { const m = BWC.Audio.toggleMute(); if (BWC.UI) BWC.UI.onMute(m); } return; }
    if (a === 'confirm') { press('confirm'); return; }
    press(a);
  });
  window.addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (!a || a === 'mute') return; release(a); });
  window.addEventListener('blur', () => { I.clearPressed(); ACTIONS.forEach(a => down[a] = false); I.joy.x = 0; I.joy.y = 0; I.joy.active = false; });

  // ===== ВИРТУАЛЬНЫЕ КНОПКИ =====
  I.virtual = function (a, isDown) { if (isDown) press(a); else release(a); };

  // ===== ГЕЙМПАД =====
  const padPrev = {};
  function pollGamepad() {
    if (!navigator.getGamepads) return;
    let gp = null; try { const pads = navigator.getGamepads(); for (const p of pads) if (p && p.connected) { gp = p; break; } } catch (e) { }
    if (!gp) {
      for (const a in padPrev) if (padPrev[a]) { release(a); padPrev[a] = false; }
      return;
    }
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, DZ = 0.35;
    const btn = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5);
    const map = { jump: [0], dash: [1], attack: [2], special: [3], vision: [4], interact: [5], swap: [8], pause: [9], up: [12], down: [13], left: [14], right: [15] };
    for (const a in map) {
      let v = map[a].some(btn);
      if (a === 'left' && ax < -DZ) v = true; if (a === 'right' && ax > DZ) v = true; if (a === 'up' && ay < -DZ) v = true; if (a === 'down' && ay > DZ) v = true;
      if (v && !padPrev[a]) { press(a); if (BWC.Audio) BWC.Audio.unlock(); }
      if (!v && padPrev[a]) release(a);
      padPrev[a] = v;
    }

  }

  I.update = function () { pollGamepad(); };
  I.down = function (a) { return !!down[a]; };
  I.pressed = function (a) { if (pressed[a]) { pressed[a] = false; return true; } return false; };
  I.clearPressed = function () { for (const a of ACTIONS) pressed[a] = false; };
  I.anyPressed = function () { return pressed.jump || pressed.attack || pressed.interact || pressed.confirm || pressed.pause; };
  I.confirm = function () { return I.pressed('confirm') || I.pressed('jump') || I.pressed('attack') || I.pressed('interact'); };
  I.moveX = function () { let x = (down.right ? 1 : 0) - (down.left ? 1 : 0); if (Math.abs(I.joy.x) > 0.22) x += I.joy.x; return Math.max(-1, Math.min(1, x)); };
  I.moveY = function () { let y = (down.down ? 1 : 0) - (down.up ? 1 : 0); if (Math.abs(I.joy.y) > 0.22) y += I.joy.y; return Math.max(-1, Math.min(1, y)); };

  // ===== СЕНСОРНОЕ УПРАВЛЕНИЕ =====
  I.isTouchDevice = function () { return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches); };
  I.setTouchVisible = function (on) {
    document.body.classList.toggle('touch-on', !!on);
    if (!on) { I.joy.x = 0; I.joy.y = 0; I.joy.active = false; const b = document.getElementById('joy-base'); if (b) b.classList.remove('active'); }
  };
  function setupTouch() {
    try { I.touchOpt = localStorage.getItem('bwc_touch_opt') || 'auto'; } catch (e) { I.touchOpt = 'auto'; }
    const apply = () => { if (I.touchOpt === 'on') I.setTouchVisible(true); else if (I.touchOpt === 'off') I.setTouchVisible(false); else I.setTouchVisible(I.isTouchDevice()); };
    apply(); I.applyTouchOpt = apply;
    const zone = document.getElementById('joy-zone'), base = document.getElementById('joy-base'), knob = document.getElementById('joy-knob');
    if (!zone) return;
    let joyId = null, ox = 0, oy = 0; const R = 44;
    const setJoy = (e) => {
      let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      const nx = dx / R, ny = dy / R; I.joy.x = Math.abs(nx) > 0.22 ? nx : 0; I.joy.y = Math.abs(ny) > 0.22 ? ny : 0; I.joy.active = true;
    };
    zone.addEventListener('pointerdown', e => {
      if (joyId !== null) return; e.preventDefault(); joyId = e.pointerId; ox = e.clientX; oy = e.clientY;
      base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('active'); try { zone.setPointerCapture(e.pointerId); } catch (err) { }
      if (I.touchOpt === 'auto') I.setTouchVisible(true); if (BWC.Audio) BWC.Audio.unlock(); setJoy(e);
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId !== joyId) return; e.preventDefault(); setJoy(e); });
    const endJoy = e => { if (e.pointerId !== joyId) return; joyId = null; I.joy.x = 0; I.joy.y = 0; I.joy.active = false; base.classList.remove('active'); knob.style.transform = 'translate(-50%, -50%)'; };
    zone.addEventListener('pointerup', endJoy); zone.addEventListener('pointercancel', endJoy); zone.addEventListener('lostpointercapture', endJoy);
    window.addEventListener('blur', () => { joyId = null; base.classList.remove('active'); });

    document.querySelectorAll('#touch-btns .tbtn').forEach(btn => {
      const act = btn.getAttribute('data-t');
      let pid = null;
      btn.addEventListener('pointerdown', e => { e.preventDefault(); pid = e.pointerId; try { btn.setPointerCapture(e.pointerId); } catch (err) { } btn.classList.add('on'); if (BWC.Audio) BWC.Audio.unlock(); if (I.touchOpt === 'auto') I.setTouchVisible(true); I.virtual(act, true); });
      const up = e => { if (pid !== null && e.pointerId !== pid) return; pid = null; btn.classList.remove('on'); I.virtual(act, false); };
      btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
    });
    // Первое касание экрана на тач-устройстве включает кнопки
    window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && I.touchOpt === 'auto') I.setTouchVisible(true); }, { passive: true });
    window.addEventListener('contextmenu', e => { if (I.touchOpt !== 'off') e.preventDefault(); });
  }
  I.init = function () { setupTouch(); };
  I.setInteractBtn = function (show) { const b = document.querySelector('#touch-btns [data-t="interact"]'); if (b) b.classList.toggle('hidden', !show); };
})();
