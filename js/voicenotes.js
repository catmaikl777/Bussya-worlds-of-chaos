(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  // Панель голосовых заметок для живой сессии: говоришь правку — она сохраняется
  // с уровнем, клеткой и координатами, чтобы её можно было прочитать снаружи (BWC.VoiceNotes.list()).
  const V = BWC.VoiceNotes = { notes: [], listening: false, supported: false, diag: [], open: false };
  const KEY = 'bwc_voice_notes_v1', T = 32;
  const el = {};
  let rec = null, finalText = '', lastErr = '', active = false, pausedByPanel = false, clearArmT = 0, hintT = 0;

  function G() { return BWC.Game || null; }
  function load() { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); V.notes = Array.isArray(a) ? a : []; } catch (e) { V.notes = []; } }
  function saveNotes() { try { localStorage.setItem(KEY, JSON.stringify(V.notes)); } catch (e) { } }
  function nowTime() { const d = new Date(), p = n => String(n).padStart(2, '0'); return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }
  function where() {
    const g = G(); const o = { state: g ? g.state : '', level: null, levelName: '', chapter: '', tx: null, ty: null, px: null, py: null };
    if (g && g.levelDef) { o.level = g.levelId; o.levelName = g.levelDef.name; o.chapter = g.levelDef.chapter || ''; }
    const p = g && g.player;
    if (p && g.world) { o.tx = Math.floor((p.x + p.w / 2) / T); o.ty = Math.floor((p.y + p.h / 2) / T); o.px = Math.round(p.x); o.py = Math.round(p.y); }
    return o;
  }
  const STATE_RU = { title: 'меню', pause: 'пауза', story: 'сюжет', journal: 'дневник', controls: 'управление', gameover: 'экран смерти', exit: 'выход', replace: 'подтверждение' };
  function whereText(w) {
    const parts = [];
    if (w && w.levelName) parts.push((w.chapter ? w.chapter + ' · ' : '') + w.levelName);
    else parts.push(STATE_RU[w && w.state] || (w && w.state) || '—');
    if (w && w.tx !== null && w.tx !== undefined) parts.push('клетка (' + w.tx + ',' + w.ty + ')');
    if (w && w.px !== null && w.px !== undefined) parts.push('x=' + w.px + ' y=' + w.py);
    return parts.join(' · ');
  }
  V.whereText = whereText;

  function setStatus(text, isErr) { if (!el.status) return; el.status.textContent = text || ''; el.status.classList.toggle('err', !!isErr); }
  function setTalkBtn() { if (!el.talk) return; el.talk.textContent = V.listening ? '■ Стоп' : '● Говорить'; el.talk.classList.toggle('rec', V.listening); }
  function updateCount() { if (!el.count) return; el.count.textContent = V.notes.length ? V.notes.length + ' шт.' : ''; }
  function updateWhere() { if (el.where) el.where.textContent = 'Место: ' + whereText(where()); }

  function addNote(text) {
    text = String(text || '').trim(); if (!text) return null;
    const w = where();
    const note = { id: Date.now(), time: nowTime(), ts: new Date().toISOString(), text, state: w.state, level: w.level, levelName: w.levelName, chapter: w.chapter, tx: w.tx, ty: w.ty, px: w.px, py: w.py };
    V.notes.push(note); saveNotes(); renderList(); updateCount();
    return note;
  }
  V.addNote = addNote;
  V.list = () => V.notes.slice();
  V.summary = () => V.notes.map((n, i) => (i + 1) + '. [' + n.time + '] ' + whereText(n) + ': ' + n.text).join('\n');
  V.isOpen = () => active;

  function renderList() {
    if (!el.list) return;
    el.list.innerHTML = '';
    V.notes.forEach((n, i) => {
      const d = document.createElement('div'); d.className = 'vn-note';
      const h = document.createElement('div'); h.className = 'vh';
      const b = document.createElement('b'); b.textContent = '№' + (i + 1); h.appendChild(b);
      const sp = document.createElement('span'); sp.textContent = n.time + ' · ' + whereText(n); h.appendChild(sp);
      const del = document.createElement('button'); del.className = 'vn-del'; del.title = 'Удалить'; del.textContent = '✕';
      del.addEventListener('click', () => { V.notes.splice(i, 1); saveNotes(); renderList(); updateCount(); });
      h.appendChild(del);
      const t = document.createElement('div'); t.className = 'vt'; t.textContent = n.text;
      d.appendChild(h); d.appendChild(t); el.list.appendChild(d);
    });
    el.list.scrollTop = el.list.scrollHeight;
  }

  // ===== РАСПОЗНАВАНИЕ РЕЧИ (Web Speech API Chrome) =====
  function startListening() {
    if (!V.supported) { setStatus('Распознавание речи не поддерживается этим браузером — напечатайте заметку в поле ниже.', true); return; }
    if (V.listening) return;
    finalText = ''; lastErr = '';
    try {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      rec = new SR();
      rec.lang = 'ru-RU'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      rec.onstart = () => { V.listening = true; V.diag.push({ t: nowTime(), ev: 'start' }); setTalkBtn(); };
      rec.onresult = ev => {
        let fin = '', itm = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i]; const txt = r[0] ? r[0].transcript : '';
          if (r.isFinal) fin += txt; else itm += txt;
        }
        if (fin) finalText = (finalText + ' ' + fin).trim();
        if (el.interim) el.interim.textContent = [finalText, itm].filter(Boolean).join(' ');
        V.diag.push({ t: nowTime(), ev: 'result', final: fin, interim: itm });
      };
      rec.onerror = ev => { lastErr = (ev && ev.error) || 'error'; V.diag.push({ t: nowTime(), ev: 'error', code: lastErr }); };
      rec.onend = () => {
        V.listening = false; setTalkBtn(); V.diag.push({ t: nowTime(), ev: 'end', lastErr, finalText });
        const text = (finalText || '').trim();
        if (el.interim) el.interim.textContent = '';
        if (text) { addNote(text); setStatus('Заметка добавлена ✓'); return; }
        if (lastErr === 'network') setStatus('Сервис распознавания Google недоступен (сеть/блокировка). Напечатайте заметку в поле ниже.', true);
        else if (lastErr === 'not-allowed' || lastErr === 'service-not-allowed') setStatus('Нет доступа к микрофону — разрешите его в браузере.', true);
        else if (lastErr === 'audio-capture') setStatus('Микрофон не найден.', true);
        else if (lastErr === 'no-speech') setStatus('Тишина… Нажмите «Говорить» и скажите ещё раз.', true);
        else if (lastErr && lastErr !== 'aborted') setStatus('Ошибка распознавания: ' + lastErr, true);
        else setStatus('Ничего не расслышал — нажмите «Говорить» ещё раз.');
      };
      rec.start();
      setStatus('Готовлю микрофон…'); if (el.status) el.status.classList.remove('err');
    } catch (e) {
      lastErr = String((e && e.message) || e); V.diag.push({ t: nowTime(), ev: 'throw', message: lastErr });
      setStatus('Не удалось запустить распознавание: ' + lastErr, true);
    }
  }
  function stopListening() { try { if (rec) rec.stop(); } catch (e) { } }

  // Диагностика: запустить распознавание на ms и вернуть журнал событий (для проверки из live.mjs).
  V.probe = function (ms) {
    return new Promise(res => {
      if (!V.supported) { res({ supported: false }); return; }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const r = new SR(); const log = []; let done = false;
      r.lang = 'ru-RU'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
      r.onstart = () => log.push('start');
      r.onresult = e => log.push('result:' + (e.results[e.results.length - 1][0].transcript || '').slice(0, 60));
      r.onerror = e => log.push('error:' + e.error);
      r.onend = () => { log.push('end'); finish(); };
      const finish = () => { if (done) return; done = true; setTimeout(() => res({ supported: true, log }), 40); };
      try { r.start(); } catch (e) { log.push('throw:' + e.message); finish(); return; }
      setTimeout(() => { try { r.stop(); } catch (e) { } setTimeout(finish, 500); }, ms || 2500);
    });
  };

  // ===== ПАНЕЛЬ =====
  function openPanel() {
    if (active) return;
    active = true; V.open = true;
    el.panel.classList.remove('hidden');
    pausedByPanel = false;
    const g = G();
    if (g && g.state === 'play' && !g.scriptBusy() && g.pauseGame) { g.pauseGame(); pausedByPanel = (g.state === 'pause'); }
    if (BWC.Input) { BWC.Input.blocked = true; if (BWC.Input.releaseAll) BWC.Input.releaseAll(); }
    updateWhere(); renderList(); updateCount(); setTalkBtn();
    if (V.supported) { startListening(); setStatus('Слушаю… скажите правку. N или Esc — закрыть.'); }
    else setStatus('Распознавание речи не поддерживается этим браузером — напечатайте заметку в поле ниже.', true);
    // Снять фокус с кнопок паузы, чтобы Space/Enter не нажали «Продолжить».
    hintT = setTimeout(() => { try { const a = document.activeElement; if (a && a !== el.input && a.blur) a.blur(); } catch (e) { } }, 30);
  }
  function closePanel() {
    if (!active) return;
    stopListening();
    active = false; V.open = false;
    clearTimeout(hintT);
    el.panel.classList.add('hidden');
    if (el.interim) el.interim.textContent = '';
    try { el.input.blur(); } catch (e) { }
    if (BWC.Input) { BWC.Input.blocked = false; BWC.Input.clearPressed(); }
    const g = G();
    if (pausedByPanel && g && g.state === 'pause' && g.resumeGame) { try { g.resumeGame(); } catch (e) { } }
    pausedByPanel = false;
  }
  V.open = () => openPanel();
  V.close = () => closePanel();

  function manualAdd() {
    const t = el.input.value.trim(); if (!t) return;
    addNote(t); el.input.value = ''; setStatus('Заметка добавлена ✓');
  }
  function copyAll() {
    const txt = V.summary(); if (!txt) { setStatus('Заметок пока нет.'); return; }
    const done = () => setStatus('Скопировано в буфер: ' + V.notes.length + ' заметок ✓');
    const fail = () => setStatus('Не удалось скопировать — нажмите «Скачать .txt» или выделите текст в списке.', true);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fail); else fail();
  }
  function download() {
    const txt = V.summary(); if (!txt) { setStatus('Заметок пока нет.'); return; }
    const blob = new Blob([txt + '\n'], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'voice-notes-' + Date.now() + '.txt';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    setStatus('Файл заметок сохранён в Загрузки.');
  }
  function clearAll() {
    if (!V.notes.length) { setStatus('Заметок пока нет.'); return; }
    if (!clearArmT) {
      el.clear.textContent = 'Точно очистить?';
      clearArmT = setTimeout(() => { clearArmT = 0; el.clear.textContent = 'Очистить'; }, 2500);
      return;
    }
    clearTimeout(clearArmT); clearArmT = 0; el.clear.textContent = 'Очистить';
    V.notes = []; saveNotes(); renderList(); updateCount(); setStatus('Список заметок очищен.');
  }

  function onKey(e) {
    if (e.code === 'KeyN' || e.code === 'F2') {
      const inInput = e.target === el.input || document.activeElement === el.input;
      if (active && inInput) return; // пользователь печатает заметку — не мешаем
      if (!active && e.target && e.target.matches && e.target.matches('input,textarea,select')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      if (active) closePanel(); else openPanel();
      return;
    }
    if (!active) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (V.listening) stopListening(); else closePanel(); }
  }

  function init() {
    el.panel = document.getElementById('voice-panel'); if (!el.panel) return;
    ['count', 'close', 'where', 'status', 'interim', 'talk', 'copy', 'dl', 'clear', 'input', 'add', 'list'].forEach(k => { el[k] = document.getElementById('vn-' + k); });
    load(); V.supported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    el.close.addEventListener('click', closePanel);
    el.talk.addEventListener('click', () => { if (V.listening) stopListening(); else startListening(); });
    el.copy.addEventListener('click', copyAll);
    el.dl.addEventListener('click', download);
    el.clear.addEventListener('click', clearAll);
    el.add.addEventListener('click', manualAdd);
    el.input.addEventListener('keydown', e => {
      if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); e.stopPropagation(); manualAdd(); }
    });
    window.addEventListener('keydown', onKey, true);
    // клик по кнопкам панели не должен доходить до игры
    el.panel.addEventListener('pointerdown', e => e.stopPropagation());
    renderList(); updateCount(); updateWhere(); setTalkBtn();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
