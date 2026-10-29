/* ─────────────────────────────────────────────
   Playwright Mastery Tracker — app.js v5
   Dual Tracker: Master Plan + Udemy Course
───────────────────────────────────────────── */

document.addEventListener('DOMContentLoaded', () => {

  /* ── Constants ── */
  const STORE_KEY       = 'pw_tracker_v3';
  const UDEMY_STORE_KEY = 'pw_udemy_tracker_v1';
  const CIRC = 2 * Math.PI * 47;   // r=47 → ≈295.31
  const prefersLight    = window.matchMedia('(prefers-color-scheme: light)');
  let   activeTab       = 'plan';   // 'plan' | 'udemy'

  /* ── State ── */
  const S = {
    completed:     new Set(),
    notes:         {},
    dates:         {},
    theme:         'dark',
    themeExplicit: false,   // true once the user picks a theme; until then follow the OS
    filter:        'all',
    query:         '',
    openModules:   new Set([0])
  };

  /* ── Persist ── */
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      if (Array.isArray(d.completed))   S.completed   = new Set(d.completed);
      if (isObj(d.notes))               S.notes        = d.notes;
      if (isObj(d.dates))               S.dates        = d.dates;
      if (Array.isArray(d.openModules)) S.openModules  = new Set(d.openModules);
      if (d.theme === 'light' || d.theme === 'dark') {
        S.theme = d.theme;
        S.themeExplicit = true;
      } else {
        S.theme = prefersLight.matches ? 'light' : 'dark';
      }
    } catch (_) { /* corrupt data — start fresh */ }
  }

  function save() {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      completed:   [...S.completed],
      notes:       S.notes,
      dates:       S.dates,
      theme:       S.themeExplicit ? S.theme : undefined,
      openModules: [...S.openModules]
    }));
  }

  /* Typing updates state instantly; the localStorage write is debounced.
     The unload safety net at the bottom flushes anything still pending. */
  const saveSoon = debounce(save, 400);

  /* ── DOM refs ── */
  const $  = id => document.getElementById(id);
  const ringVal    = $('ring-val');
  const ringPct    = $('ring-pct');
  const ringFrac   = $('ring-frac');
  const sDone      = $('s-done');
  const sMods      = $('s-mods');
  const sLeft      = $('s-left');
  const modulesEl  = $('modules');
  const searchEl   = $('search');
  const navAll     = $('nav-all');
  const navTodo    = $('nav-todo');
  const navDone    = $('nav-done');
  const themeBtn   = $('theme-btn');
  const themeLbl   = $('theme-lbl');
  const themeIcon  = $('theme-icon');
  const fabOpen    = $('fab-open');
  const drawer     = $('drawer');
  const drawerClose= $('drawer-close');
  const toastsEl   = $('toasts');

  /* ── Total topics ── */
  const totalDays = syllabusData.reduce((a, m) => a + m.days.length, 0);

  /* ──────────────────────────────────────────
     THEME
  ────────────────────────────────────────── */
  const SUN_PATH  = 'M12 3v1m0 16v1M4.22 4.22l.71.71m12.73 12.73.71.71M3 12h1m16 0h1M4.22 19.78l.71-.71m12.73-12.73.71-.71M12 7a5 5 0 100 10 5 5 0 000-10z';
  const MOON_PATH = 'M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z';

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', S.theme);
    const light = S.theme === 'light';
    themeLbl.textContent = light ? '🌙 Dark Mode' : '☀️ Light Mode';
    themeIcon.querySelector('path').setAttribute('d', light ? MOON_PATH : SUN_PATH);
  }

  themeBtn.addEventListener('click', () => {
    S.theme = S.theme === 'dark' ? 'light' : 'dark';
    S.themeExplicit = true;
    applyTheme();
    save();
    toast(`Switched to ${S.theme === 'light' ? '☀️ Light' : '🌙 Dark'} mode`);
  });

  /* Follow OS light/dark changes until the user picks a theme */
  prefersLight.addEventListener('change', e => {
    if (S.themeExplicit) return;
    S.theme = e.matches ? 'light' : 'dark';
    applyTheme();
  });

  /* ──────────────────────────────────────────
     METRICS
  ────────────────────────────────────────── */
  // updateMetrics() is defined below (tab-aware dual-tracker version)


  /* ──────────────────────────────────────────
     RENDER
  ────────────────────────────────────────── */
  function render() {
    modulesEl.innerHTML = '';
    let shown = 0;
    const q      = S.query.toLowerCase().trim();
    const dayNum = dayQuery(q);

    syllabusData.forEach((mod, idx) => {

      /* Filter days — "12" or "day 12" matches that exact day; other text matches content */
      const filteredDays = mod.days.filter(d => {
        const hit = !q || (dayNum !== null
          ? d.day === dayNum
          : d.topic.toLowerCase().includes(q)
            || d.details.toLowerCase().includes(q)
            || mod.moduleName.toLowerCase().includes(q));
        if (!hit) return false;
        if (S.filter === 'todo') return !S.completed.has(d.day);
        if (S.filter === 'done') return  S.completed.has(d.day);
        return true;
      });

      if (filteredDays.length === 0) return;
      shown += filteredDays.length;

      const total   = mod.days.length;
      const done    = mod.days.filter(d => S.completed.has(d.day)).length;
      const pct     = Math.round(done / total * 100);
      const allDone = done === total;
      const isOpen  = q ? true : S.openModules.has(idx);   // show search hits without extra clicks

      /* ── Module card ── */
      const card = document.createElement('div');
      card.className = `module-card${isOpen ? ' expanded' : ''}`;

      /* ── Header ── */
      const head = document.createElement('div');
      head.className = 'module-head';
      head.innerHTML = `
        <div class="module-num">M${mod.moduleNum}</div>
        <div class="module-info">
          <div class="module-name">${mod.moduleName}</div>
          <div class="module-meta">
            <div class="module-bar-bg">
              <div class="module-bar-fill" style="width:${pct}%"></div>
            </div>
            <span class="module-pct">${done}/${total} &middot; ${pct}%</span>
            ${allDone ? '<span class="module-done-badge">✓ Complete</span>' : ''}
          </div>
        </div>
        <svg class="chevron" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
      `;

      /* ── Body ── */
      const body      = document.createElement('div');
      body.className  = 'module-body';
      const inner     = document.createElement('div');
      inner.className = 'module-body-inner';

      /* ── Info panel (Key Coverage + Projects) ── */
      const panel = document.createElement('div');
      panel.className = 'mod-info-panel';
      panel.innerHTML = `
        <div class="mod-subtitle">${mod.subtitle}</div>
        <div class="mod-info-grid">
          <div class="mod-info-col">
            <div class="mod-info-col-title">Key Coverage</div>
            <ul class="mod-list">
              ${mod.keyCoverage.map(k => `
                <li>
                  <span class="bullet-key">›</span>
                  <span>${k}</span>
                </li>`).join('')}
            </ul>
          </div>
          <div class="mod-info-col">
            <div class="mod-info-col-title">Hands‑On Projects</div>
            <ul class="mod-list">
              ${mod.projects.map(p => `
                <li>
                  <span class="bullet-project">◆</span>
                  <span>${p}</span>
                </li>`).join('')}
            </ul>
          </div>
        </div>
        <hr class="mod-divider"/>
      `;
      inner.appendChild(panel);

      /* ── Day rows ── */
      filteredDays.forEach(day => {
        const isDone    = S.completed.has(day.day);
        const savedDate = S.dates[day.day]  || '';
        const savedNote = S.notes[day.day]  || '';

        const row = document.createElement('div');
        row.className = `day-row${isDone ? ' done' : ''}`;
        row.innerHTML = `
          <div>
            <input type="checkbox" id="cb-${day.day}" class="cb-input" ${isDone ? 'checked' : ''}>
            <label for="cb-${day.day}" class="cb-label">
              <svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>
            </label>
          </div>
          <div class="day-badge">Day ${day.day}</div>
          <div class="day-info">
            <div class="day-topic">${day.topic}</div>
            <div class="day-details">${day.details}</div>
          </div>
          <div class="day-inputs">
            <input type="text" class="field field-date"  placeholder="Start date…" value="${escHtml(savedDate)}" aria-label="Start Date">
            <input type="text" class="field field-notes" placeholder="Notes…"      value="${escHtml(savedNote)}" aria-label="Notes">
          </div>
        `;

        /* Checkbox handler */
        const cb = row.querySelector('.cb-input');
        cb.addEventListener('change', e => {
          if (e.target.checked) {
            S.completed.add(day.day);
            row.classList.add('done');
            toast(`Day ${day.day} — ${day.topic} marked complete ✅`);
          } else {
            S.completed.delete(day.day);
            row.classList.remove('done');
            toast(`Day ${day.day} moved back to remaining`);
          }
          save();
          updateMetrics();

          // Live-update module header bar (no full re-render)
          const newDone = mod.days.filter(d => S.completed.has(d.day)).length;
          const newPct  = Math.round(newDone / total * 100);
          head.querySelector('.module-bar-fill').style.width = newPct + '%';
          head.querySelector('.module-pct').innerHTML = `${newDone}/${total} &middot; ${newPct}%`;
          const badge = head.querySelector('.module-done-badge');
          if (newDone === total && !badge) {
            const b = document.createElement('span');
            b.className = 'module-done-badge';
            b.textContent = '✓ Complete';
            head.querySelector('.module-meta').appendChild(b);
          } else if (newDone < total && badge) {
            badge.remove();
          }
        });

        /* Date & notes fields — state updates on every keystroke so nothing is lost on refresh */
        const dateField  = row.querySelector('.field-date');
        const notesField = row.querySelector('.field-notes');
        dateField.addEventListener('input', () => { setOrDelete(S.dates, day.day, dateField.value); saveSoon(); });
        notesField.addEventListener('input', () => { setOrDelete(S.notes, day.day, notesField.value); saveSoon(); });
        dateField.addEventListener('blur', saveSoon.flush);
        notesField.addEventListener('blur', saveSoon.flush);

        inner.appendChild(row);
      });

      body.appendChild(inner);
      card.appendChild(head);
      card.appendChild(body);

      /* ── Accordion toggle ── */
      head.addEventListener('click', e => {
        if (e.target.closest('.cb-input') ||
            e.target.closest('.cb-label') ||
            e.target.closest('.day-inputs')) return;

        const opening = !card.classList.contains('expanded');
        card.classList.toggle('expanded', opening);

        if (opening) {
          S.openModules.add(idx);
          expandBody(body);
        } else {
          S.openModules.delete(idx);
          collapseBody(body);
        }
        save();
      });

      /* Open modules start fully open (no fixed height, so content can never be clipped) */
      if (isOpen) body.style.maxHeight = 'none';

      modulesEl.appendChild(card);
    });

    /* Empty state */
    if (shown === 0) {
      modulesEl.innerHTML = `
        <div class="empty">
          <h3>No topics found</h3>
          <p>Try a different search term or switch the filter above.</p>
        </div>`;
    }
  }

  /* ──────────────────────────────────────────
     FILTER NAV
  ────────────────────────────────────────── */
  function setFilter(f) {
    S.filter = f;
    [navAll, navTodo, navDone].forEach(b => b.classList.remove('active'));
    ({ all: navAll, todo: navTodo, done: navDone }[f]).classList.add('active');
    render();
    renderUdemy();
  }

  navAll.addEventListener('click',  () => setFilter('all'));
  navTodo.addEventListener('click', () => setFilter('todo'));
  navDone.addEventListener('click', () => setFilter('done'));

  /* ── Search (applies to both tabs) ── */
  searchEl.addEventListener('input', e => { S.query = e.target.value; render(); renderUdemy(); });

  /* ──────────────────────────────────────────
     CHEAT SHEET DRAWER
  ────────────────────────────────────────── */
  fabOpen.addEventListener('click', e => { e.stopPropagation(); drawer.classList.toggle('open'); });
  drawerClose.addEventListener('click', () => drawer.classList.remove('open'));
  document.addEventListener('click', e => {
    if (!drawer.contains(e.target) && !fabOpen.contains(e.target))
      drawer.classList.remove('open');
  });

  /* ──────────────────────────────────────────
     TOAST
  ────────────────────────────────────────── */
  function toast(msg, icon = '✓') {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<span class="toast-icon">${icon}</span><span>${msg}</span>`;
    toastsEl.appendChild(t);
    setTimeout(() => {
      t.style.transition = 'opacity .3s, transform .3s';
      t.style.opacity    = '0';
      t.style.transform  = 'translateY(8px)';
      setTimeout(() => t.remove(), 320);
    }, 2800);
  }

  /* ── Helper: escape HTML for input values ── */
  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ── Helper: debounce, with flush() to run a pending call right away ── */
  function debounce(fn, ms) {
    let t = null;
    const run = (...args) => {
      clearTimeout(t);
      t = setTimeout(() => { t = null; fn(...args); }, ms);
    };
    run.flush = () => {   // only runs if a call is pending, so it never writes stale state
      if (t === null) return;
      clearTimeout(t);
      t = null;
      fn();
    };
    return run;
  }

  /* ── Helper: local date as YYYY-MM-DD ── */
  function localDate(d = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /* ── Helper: store a trimmed value, or remove the key when empty ── */
  function setOrDelete(obj, key, value) {
    const v = value.trim();
    v ? (obj[key] = v) : delete obj[key];
  }

  /* ── Helper: plain-object check for data read from storage or a backup file ── */
  function isObj(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  /* ── Helper: "12" or "day 12" → 12, anything else → null ── */
  function dayQuery(q) {
    const m = q.match(/^(?:day\s*)?(\d+)$/);
    return m ? Number(m[1]) : null;
  }

  /* ── Helpers: accordion open/close ──
     Animate to the measured height, then remove the limit so content
     added later (code panels, wrapped text on resize) is never clipped. */
  function expandBody(body) {
    body.style.maxHeight = body.scrollHeight + 'px';
    setTimeout(() => {
      if (body.style.maxHeight !== '0px') body.style.maxHeight = 'none';
    }, 450);   // just after the .4s CSS transition
  }

  function collapseBody(body) {
    body.style.maxHeight = body.scrollHeight + 'px';   // start from the real height…
    void body.offsetHeight;                             // …force a reflow…
    body.style.maxHeight = '0px';                       // …then animate to 0
  }

  /* ──────────────────────────────────────────
     VIDEO ACCORDION
  ────────────────────────────────────────── */
  const videoCard   = $('video-card');
  const videoHeader = $('video-header');
  const videoBody   = $('video-body');

  if (videoCard.classList.contains('open')) videoBody.style.maxHeight = 'none';

  videoHeader.addEventListener('click', () => {
    const opening = !videoCard.classList.contains('open');
    videoCard.classList.toggle('open', opening);
    opening ? expandBody(videoBody) : collapseBody(videoBody);
  });

  /* ══════════════════════════════════════════
     UDEMY TRACKER
  ══════════════════════════════════════════ */

  /* ── Udemy State ── */
  const SU = {
    completed:   new Set(),
    notes:       {},   // topic notes
    codes:       {},   // topic code snippets
    openModules: new Set([0])
  };

  const udemyTotal = udemyData.reduce((a, m) => a + m.topics.length, 0);

  function loadUdemy() {
    try {
      const d = JSON.parse(localStorage.getItem(UDEMY_STORE_KEY) || '{}');
      if (Array.isArray(d.completed))   SU.completed   = new Set(d.completed);
      if (isObj(d.notes))               SU.notes        = d.notes;
      if (isObj(d.codes))               SU.codes        = d.codes;
      if (Array.isArray(d.openModules)) SU.openModules  = new Set(d.openModules);
    } catch (_) {}
  }

  function saveUdemy() {
    localStorage.setItem(UDEMY_STORE_KEY, JSON.stringify({
      completed:   [...SU.completed],
      notes:       SU.notes,
      codes:       SU.codes,
      openModules: [...SU.openModules]
    }));
  }

  const saveUdemySoon = debounce(saveUdemy, 400);

  /* ── Update sidebar metrics for active tab ── */
  function updateMetrics() {
    if (activeTab === 'plan') {
      const done  = S.completed.size;
      const pct   = totalDays > 0 ? Math.round(done / totalDays * 100) : 0;
      ringPct.textContent  = pct + '%';
      ringFrac.textContent = `${done}/${totalDays}`;
      ringVal.style.strokeDasharray  = `${CIRC}`;
      ringVal.style.strokeDashoffset = `${CIRC - (CIRC * pct / 100)}`;
      sDone.textContent = done;
      sLeft.textContent = totalDays - done;
      const modsDone = syllabusData.filter(m =>
        m.days.length > 0 && m.days.every(d => S.completed.has(d.day))
      ).length;
      sMods.textContent = modsDone;
    } else {
      const done  = SU.completed.size;
      const pct   = udemyTotal > 0 ? Math.round(done / udemyTotal * 100) : 0;
      ringPct.textContent  = pct + '%';
      ringFrac.textContent = `${done}/${udemyTotal}`;
      ringVal.style.strokeDasharray  = `${CIRC}`;
      ringVal.style.strokeDashoffset = `${CIRC - (CIRC * pct / 100)}`;
      sDone.textContent = done;
      sLeft.textContent = udemyTotal - done;
      const modsDone = udemyData.filter(m =>
        m.topics.length > 0 && m.topics.every(t => SU.completed.has(t.id))
      ).length;
      sMods.textContent = modsDone;
    }
  }

  /* ── Render Udemy Modules ── */
  function renderUdemy() {
    const container = $('udemy-modules');
    container.innerHTML = '';
    let shown = 0;
    const q = S.query.toLowerCase().trim();

    udemyData.forEach((mod, idx) => {

      /* Filter topics — same search box and All / Remaining / Completed filter as the plan */
      const filteredTopics = mod.topics.filter(t => {
        const hit = !q
          || t.topic.toLowerCase().includes(q)
          || t.details.toLowerCase().includes(q)
          || mod.moduleName.toLowerCase().includes(q);
        if (!hit) return false;
        if (S.filter === 'todo') return !SU.completed.has(t.id);
        if (S.filter === 'done') return  SU.completed.has(t.id);
        return true;
      });

      if (filteredTopics.length === 0) return;
      shown += filteredTopics.length;

      const total   = mod.topics.length;
      const done    = mod.topics.filter(t => SU.completed.has(t.id)).length;
      const pct     = Math.round(done / total * 100);
      const allDone = done === total;
      const isOpen  = q ? true : SU.openModules.has(idx);

      const card = document.createElement('div');
      card.className = `module-card${isOpen ? ' expanded' : ''}`;

      /* Header */
      const head = document.createElement('div');
      head.className = 'module-head';
      head.innerHTML = `
        <div class="module-num">M${mod.moduleNum}</div>
        <div class="module-info">
          <div class="module-name">${mod.moduleName}</div>
          <div class="module-meta">
            <div class="module-bar-bg">
              <div class="module-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,var(--purple),var(--cyan))"></div>
            </div>
            <span class="module-pct">${done}/${total} &middot; ${pct}%</span>
            ${allDone ? '<span class="module-done-badge">✓ Complete</span>' : ''}
          </div>
        </div>
        <svg class="chevron" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
      `;

      /* Body */
      const body  = document.createElement('div');
      body.className = 'module-body';
      const inner = document.createElement('div');
      inner.className = 'module-body-inner';

      /* Info panel */
      const panel = document.createElement('div');
      panel.className = 'mod-info-panel';
      panel.innerHTML = `
        <div class="mod-subtitle" style="color:var(--purple)">${mod.subtitle}</div>
        <div class="mod-info-col">
          <div class="mod-info-col-title">Key Coverage</div>
          <ul class="mod-list">
            ${mod.keyCoverage.map(k => `
              <li><span class="bullet-key" style="color:var(--purple)">›</span><span>${k}</span></li>
            `).join('')}
          </ul>
        </div>
        <hr class="mod-divider"/>
      `;
      inner.appendChild(panel);

      /* Topic rows */
      filteredTopics.forEach(topic => {
        const isDone     = SU.completed.has(topic.id);
        const savedNote  = SU.notes[topic.id]  || '';
        const savedCode  = SU.codes[topic.id]  || '';
        const hasCode    = savedCode.trim().length > 0;

        const row = document.createElement('div');
        row.className = `udemy-row${isDone ? ' done' : ''}`;

        row.innerHTML = `
          <div class="udemy-row-main">
            <div>
              <input type="checkbox" id="ucb-${topic.id}" class="cb-input" ${isDone ? 'checked' : ''}>
              <label for="ucb-${topic.id}" class="cb-label">
                <svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>
              </label>
            </div>
            <div class="udemy-info">
              <div class="udemy-topic">${topic.topic}</div>
              <div class="udemy-details">${topic.details}</div>
            </div>
            <div class="udemy-actions">
              <input type="text" class="field field-notes" placeholder="Notes…" value="${escHtml(savedNote)}" aria-label="Notes" style="width:160px;">
              <button class="code-toggle${hasCode ? ' has-code' : ''}" aria-label="Toggle code notes">
                <svg viewBox="0 0 24 24"><path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/></svg>
                ${hasCode ? 'Code ✓' : 'Code'}
              </button>
            </div>
          </div>
          <div class="code-panel">
            <div class="code-header">
              <span class="code-header-lbl">// Code Notes — ${topic.topic}</span>
              <button class="code-close" aria-label="Close">×</button>
            </div>
            <textarea class="code-textarea" placeholder="// Paste your code or notes here…\n// This saves automatically when you click away.">${escHtml(savedCode)}</textarea>
          </div>
        `;

        /* Checkbox */
        const cb = row.querySelector('.cb-input');
        cb.addEventListener('change', e => {
          if (e.target.checked) {
            SU.completed.add(topic.id);
            row.classList.add('done');
            toast(`✅ "${topic.topic}" marked complete`);
          } else {
            SU.completed.delete(topic.id);
            row.classList.remove('done');
            toast(`↩ "${topic.topic}" moved back to remaining`);
          }
          saveUdemy(); updateMetrics();
          const newDone = mod.topics.filter(t => SU.completed.has(t.id)).length;
          const newPct  = Math.round(newDone / total * 100);
          head.querySelector('.module-bar-fill').style.width = newPct + '%';
          head.querySelector('.module-pct').innerHTML = `${newDone}/${total} &middot; ${newPct}%`;
          const badge = head.querySelector('.module-done-badge');
          if (newDone === total && !badge) {
            const b = document.createElement('span'); b.className = 'module-done-badge'; b.textContent = '✓ Complete';
            head.querySelector('.module-meta').appendChild(b);
          } else if (newDone < total && badge) { badge.remove(); }
        });

        /* Notes field — state updates on every keystroke, storage write is debounced */
        const notesField = row.querySelector('.field-notes');
        notesField.addEventListener('input', () => { setOrDelete(SU.notes, topic.id, notesField.value); saveUdemySoon(); });
        notesField.addEventListener('blur', saveUdemySoon.flush);

        /* Code toggle & close */
        const codePanel  = row.querySelector('.code-panel');
        const codeToggle = row.querySelector('.code-toggle');
        const codeClose  = row.querySelector('.code-close');
        const codeArea   = row.querySelector('.code-textarea');

        codeToggle.addEventListener('click', () => {
          const opening = !codePanel.classList.contains('open');
          codePanel.classList.toggle('open', opening);
          if (opening) codeArea.focus();
        });

        codeClose.addEventListener('click', () => {
          codePanel.classList.remove('open');
        });

        /* Code textarea — state updates on every keystroke, storage write is debounced */
        function updateCode() {
          setOrDelete(SU.codes, topic.id, codeArea.value);
          const has = topic.id in SU.codes;
          if (codeToggle.classList.contains('has-code') !== has) {
            codeToggle.classList.toggle('has-code', has);
            codeToggle.innerHTML = `<svg viewBox="0 0 24 24"><path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/></svg>${has ? 'Code ✓' : 'Code'}`;
          }
        }
        codeArea.addEventListener('input', () => { updateCode(); saveUdemySoon(); });
        codeArea.addEventListener('blur', saveUdemySoon.flush);

        inner.appendChild(row);
      });

      body.appendChild(inner);
      card.appendChild(head);
      card.appendChild(body);

      /* Accordion */
      head.addEventListener('click', e => {
        if (e.target.closest('.cb-input') || e.target.closest('.cb-label') ||
            e.target.closest('.udemy-actions') || e.target.closest('.code-panel')) return;
        const opening = !card.classList.contains('expanded');
        card.classList.toggle('expanded', opening);
        opening ? expandBody(body) : collapseBody(body);
        opening ? SU.openModules.add(idx) : SU.openModules.delete(idx);
        saveUdemy();
      });

      /* Rendered while this tab may be hidden (height 0), so never use a measured height here */
      if (isOpen) body.style.maxHeight = 'none';

      container.appendChild(card);
    });

    /* Empty state */
    if (shown === 0) {
      container.innerHTML = `
        <div class="empty">
          <h3>No topics found</h3>
          <p>Try a different search term or switch the filter above.</p>
        </div>`;
    }
  }

  /* ──────────────────────────────────────────
     TAB SWITCHING
  ────────────────────────────────────────── */
  const tabPlan  = $('tab-plan');
  const tabUdemy = $('tab-udemy');
  const panelPlan  = $('panel-plan');
  const panelUdemy = $('panel-udemy');

  function switchTab(tab) {
    activeTab = tab;

    tabPlan.classList.toggle('active', tab === 'plan');
    tabUdemy.classList.toggle('active', tab === 'udemy');
    panelPlan.classList.toggle('active', tab === 'plan');
    panelUdemy.classList.toggle('active', tab === 'udemy');

    updateMetrics();
  }

  tabPlan.addEventListener('click',  () => switchTab('plan'));
  tabUdemy.addEventListener('click', () => switchTab('udemy'));

  /* ──────────────────────────────────────────
     BACKUP — export / import progress
     Progress lives in this browser's localStorage only; a backup file
     moves it to another browser or laptop.
  ────────────────────────────────────────── */
  const BACKUP_APP = 'playwright-mastery-tracker';
  const exportBtn  = $('export-btn');
  const importBtn  = $('import-btn');
  const importFile = $('import-file');

  exportBtn.addEventListener('click', () => {
    save();
    saveUdemy();
    const backup = {
      app:        BACKUP_APP,
      version:    1,
      exportedAt: new Date().toISOString(),
      plan:       JSON.parse(localStorage.getItem(STORE_KEY)       || '{}'),
      udemy:      JSON.parse(localStorage.getItem(UDEMY_STORE_KEY) || '{}')
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href     = URL.createObjectURL(blob);
    link.download = `playwright-tracker-backup-${localDate()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    toast('Progress exported — keep the file safe', '⬇');
  });

  importBtn.addEventListener('click', () => importFile.click());

  importFile.addEventListener('change', async () => {
    const file = importFile.files[0];
    importFile.value = '';   // allow importing the same file again later
    if (!file) return;

    let data;
    try {
      data = JSON.parse(await file.text());
    } catch (_) {
      data = null;
    }
    if (!isObj(data) || data.app !== BACKUP_APP || !isObj(data.plan) || !isObj(data.udemy)) {
      toast('Import failed — that file is not a tracker backup', '✕');
      return;
    }

    const exported = new Date(data.exportedAt);
    const when     = isNaN(exported) ? 'an unknown date' : localDate(exported);
    if (!confirm(`Replace your current progress with the backup from ${when}?`)) return;

    localStorage.setItem(STORE_KEY,       JSON.stringify(data.plan));
    localStorage.setItem(UDEMY_STORE_KEY, JSON.stringify(data.udemy));

    /* Reset in-memory state, then load the imported data */
    S.completed   = new Set();  S.notes  = {};  S.dates = {};  S.openModules  = new Set([0]);
    S.themeExplicit = false;
    SU.completed  = new Set();  SU.notes = {};  SU.codes = {}; SU.openModules = new Set([0]);
    load();
    loadUdemy();
    applyTheme();
    updateMetrics();
    render();
    renderUdemy();
    toast('Progress imported', '⬆');
  });

  /* ──────────────────────────────────────────
     BOOT
  ────────────────────────────────────────── */
  load();
  loadUdemy();
  applyTheme();
  updateMetrics();
  render();
  renderUdemy();

  /* Safety net: write any pending (unsaved) typing before the page goes away
     (refresh, tab close, browser exit, and mobile tab switches —
     iOS Safari often skips beforeunload, so pagehide/visibilitychange too).
     Only pending changes are written, so an older tab can't overwrite
     progress made in another tab. */
  function flushAll() {
    saveSoon.flush();
    saveUdemySoon.flush();
  }
  window.addEventListener('beforeunload', flushAll);
  window.addEventListener('pagehide',     flushAll);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAll();
  });
});

