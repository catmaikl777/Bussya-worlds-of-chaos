(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const S = BWC.Save = {};
  const KEY = (BWC.CFG && BWC.CFG.SAVE_KEY) || 'bousya_save_v1';
  S.KEY = KEY;

  S.defaults = function () {
    return {
      v: 1, progressRevision: 2, started: false, level: BWC.Levels[0].id, flags: {},
      cp: { x: 0, y: 0, idx: 0 },
      abilities: { vision: false, doubleJump: false, flash: false, emeraldDash: false, gaze: false, swap: false, flight: false },
      emeralds: 0, deaths: 0, completed: false, transformed: false, best: {}, playTime: 0, unlockedChapters: [],
      goodEnd: false, badEnd: false, perfects: 0, perfectRuns: 0
    };
  };

  S.migrate = function (s) {
    const d = S.defaults(); if (!s || typeof s !== 'object') return d;
    const out = Object.assign(d, s);
    out.v = 1;
    for (const k of ['elapsed','playTime']) if (!Number.isFinite(out[k]) || out[k] < 0) out[k] = 0;
    delete out.mode;
    out.abilities = Object.assign(S.defaults().abilities, s.abilities || {});
    out.flags = (s.flags && typeof s.flags === 'object') ? s.flags : {};
    out.cp = Object.assign({ x: 0, y: 0, idx: 0 }, s.cp || {});
    const id = Number(s.level);
    out.level = BWC.Levels.byId(id) ? id : BWC.Levels[0].id;
    out.emeralds = Math.max(0, Math.min(7, parseInt(out.emeralds, 10) || 0));
    out.deaths = parseInt(out.deaths, 10) || 0;
    out.best = (s.best && typeof s.best === 'object') ? s.best : {};
    out.unlockedChapters = Array.isArray(s.unlockedChapters) ? s.unlockedChapters : [];
    // Старые версии использовали общие номера чекпоинтов и не выдавали часть камней.
    const f = out.flags;
    if (!Array.isArray(f.taken)) f.taken = [];
    f.taken = [...new Set(f.taken.filter(k => typeof k === 'string' && k !== 'E:undefined,undefined'))];
    if (!s.progressRevision) {
      const gems = ['E:138,15','E:14,16','E:altar3','E:altar4','E:133,18','E:altar6','E:altar7'];
      const earned = [false, false, f.l3Altar, f.crystalDone, false, f.farewell, f.awakened];
      gems.forEach((key,i) => { if ((out.level > i+1 || earned[i]) && !f.taken.includes(key)) f.taken.push(key); });
      f.cps = out.cp.idx >= 0 && out.cp.x ? [out.level + ':' + out.cp.idx] : [];
      if (Array.isArray(f.broken)) f.broken = f.broken.map(k => out.level + ',' + k);
    }
    if (!(s.progressRevision >= 2)) {
      // Old maps 4 and 5 were split. Never spawn inside their former terrain.
      const old=out.level;
      if(old===1 && !f.ugolMet && !f.beastDead) out.level=9;
      if(old===1 && f.ugolMet && !f.beastDead && out.cp.idx<0) out.level=10;
      if(old===4) {
        out.level=f.crystalDone || f.romance ? 4 : f.echoDead ? 15 : f.t1&&f.t2&&f.t3 ? 14 : 13;
      }
      if(old===5 && !f.shamanMet && !f.murkaDead)out.level=17;
      if(old!==out.level || old===4 || old===5){
        out.cp={x:0,y:0,idx:-1};out.elapsed=0;
        f.cps=(Array.isArray(f.cps)?f.cps:[]).filter(k=>!String(k).startsWith(old+':'));
        f.broken=(Array.isArray(f.broken)?f.broken:[]).filter(k=>!String(k).startsWith(old+','));
      }
    }
    out.progressRevision = 2;
    out.emeralds = Math.min(7, f.taken.filter(k => k.startsWith('E:')).length);
    out.completed = !!out.completed; out.transformed = !!out.transformed; out.started = !!out.started;
    out.goodEnd = !!out.goodEnd; out.badEnd = !!out.badEnd;
    out.perfects = Math.max(0, parseInt(out.perfects, 10) || 0);
    out.perfectRuns = Math.max(0, parseInt(out.perfectRuns, 10) || 0);
    return out;
  };

  let temporary = null;
  S.load = function () {
    if (temporary) return S.migrate(JSON.parse(temporary));
    try { const raw = localStorage.getItem(KEY); if (!raw) return null; return S.migrate(JSON.parse(raw)); } catch (e) { return null; }
  };
  S.save = function (s) {
    try { s.v = 1; localStorage.setItem(KEY, JSON.stringify(s)); temporary = null; }
    catch (e) { temporary = JSON.stringify(s); }
    document.getElementById('storage-warning').hidden = !temporary;
    return !temporary;
  };
  S.clear = function () { temporary = null; try { localStorage.removeItem(KEY); } catch (e) { } };
  S.has = function () { const s = S.load(); return !!(s && s.started); };
  S.newGame = function () {
    const s = S.defaults(); s.started = true; S.save(s); return s;
  };
})();
