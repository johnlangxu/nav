/* ==========================================================================
   极简苹果风格 · 起始页交互引擎
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'apple_startpage_v1';
  const D = window.NAV_DEFAULTS;

  /* ---------- Utilities ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  function extractHost(url) {
    try {
      return new URL(normalizeUrl(url)).hostname.replace(/^www\./, '');
    } catch {
      return url || '';
    }
  }

  function looksLikeUrl(str) {
    const s = str.trim();
    if (!s || /\s/.test(s)) return false;
    return /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/.test(s);
  }

  function todayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /* Safe recursive-descent math parser (no eval) */
  function safeEvalMath(rawInput) {
    let expr = rawInput.trim();
    const explicit = expr.startsWith('=');
    if (explicit) expr = expr.slice(1).trim();
    if (!expr) return null;

    expr = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/（/g, '(').replace(/）/g, ')');
    if (!/^[0-9+\-*/%^().\s]+$/.test(expr)) return null;
    if (!explicit && !/[+\-*/%^]/.test(expr)) return null;

    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let num = '';
        let dots = 0;
        while (i < expr.length && /[0-9.]/.test(expr[i])) {
          if (expr[i] === '.') dots++;
          if (dots > 1) return null;
          num += expr[i++];
        }
        const val = Number(num);
        if (!Number.isFinite(val)) return null;
        tokens.push({ type: 'num', value: val });
      } else if ('+-*/%^()'.includes(ch)) {
        tokens.push({ type: 'op', value: ch });
        i++;
      } else {
        return null;
      }
    }

    if (!tokens.length) return null;
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpr() {
      let left = parseTerm();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
        const op = consume().value;
        const right = parsePower();
        if (op === '*') left *= right;
        else if (op === '/') {
          if (right === 0) throw new Error('div0');
          left /= right;
        } else {
          if (right === 0) throw new Error('mod0');
          left %= right;
        }
      }
      return left;
    }

    function parsePower() {
      let base = parseUnary();
      if (peek() && peek().type === 'op' && peek().value === '^') {
        consume();
        base = Math.pow(base, parsePower());
      }
      return base;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('eof');
      if (tok.type === 'num') { consume(); return tok.value; }
      if (tok.type === 'op' && tok.value === '(') {
        consume();
        const val = parseExpr();
        if (!peek() || peek().value !== ')') throw new Error('paren');
        consume();
        return val;
      }
      throw new Error('unexpected');
    }

    try {
      const result = parseExpr();
      if (pos !== tokens.length || !Number.isFinite(result)) return null;
      const rounded = Math.round(result * 1e10) / 1e10;
      return { expr, value: String(rounded) };
    } catch {
      return null;
    }
  }

  /* ---------- State ---------- */
  function createDefaultState() {
    return {
      settings: clone(D.DEFAULT_SETTINGS),
      categories: clone(D.DEFAULT_CATEGORIES),
      bookmarks: clone(D.DEFAULT_BOOKMARKS),
      todos: clone(D.DEFAULT_TODOS),
      memo: '',
      countdown: clone(D.DEFAULT_COUNTDOWN),
      pomoStats: { date: todayKey(), count: 0 },
    };
  }

  function loadState() {
    const base = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      const theme = parsed.settings?.theme === 'dark' ? 'dark' : 'light';
      return {
        settings: { ...base.settings, ...(parsed.settings || {}), theme },
        categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : base.categories,
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : base.bookmarks,
        todos: Array.isArray(parsed.todos) ? parsed.todos : base.todos,
        memo: typeof parsed.memo === 'string' ? parsed.memo : '',
        countdown: parsed.countdown?.date ? parsed.countdown : base.countdown,
        pomoStats: parsed.pomoStats?.date === todayKey()
          ? parsed.pomoStats
          : { date: todayKey(), count: 0 },
      };
    } catch {
      return base;
    }
  }

  let state = loadState();
  let activeCategory = 'all';
  let quoteIndex = 0;
  let selectedBookmarkColor = D.ACCENT_COLORS[0];
  let contextTargetId = null;
  let draggedBookmarkId = null;
  let searchActiveIndex = -1;
  let searchDropdownItems = [];
  let cmdActiveIndex = 0;
  let cmdItems = [];

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast('本地存储空间不足，更改未能保存');
    }
  }

  /* ---------- Toast & Clipboard ---------- */
  function showToast(message, undoHandler = null) {
    const container = $('#toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';

    const span = document.createElement('span');
    span.textContent = message;
    toast.appendChild(span);

    if (typeof undoHandler === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-undo';
      btn.textContent = '撤销';
      btn.addEventListener('click', () => {
        undoHandler();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    container.appendChild(toast);
    const duration = undoHandler ? 5000 : 2400;
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => toast.remove(), 200);
    }, duration);
  }

  async function copyText(text, label = '已复制到剪贴板') {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(label);
    } catch {
      showToast('复制失败，请手动复制');
    }
  }

  /* ---------- Clock, Greeting & Chinese Lunar Date ---------- */
  function getLunarDateString(date) {
    try {
      const fmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
        month: 'long',
        day: 'numeric',
      });
      const parts = fmt.formatToParts(date);
      const monthPart = parts.find((p) => p.type === 'month')?.value || '';
      const dayPart = parts.find((p) => p.type === 'day')?.value || '';
      if (!monthPart || !dayPart) return '';
      const dayNum = parseInt(dayPart, 10);
      const lunarDays = [
        '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
        '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
        '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
      ];
      const dayText = Number.isFinite(dayNum) && lunarDays[dayNum] ? lunarDays[dayNum] : dayPart;
      return `农历${monthPart}${dayText}`;
    } catch {
      return '';
    }
  }

  function updateClockAndDate() {
    const now = new Date();
    const h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');

    $('#clockHM').textContent = `${String(h).padStart(2, '0')}:${m}`;
    const secEl = $('#clockSec');
    secEl.textContent = s;
    secEl.hidden = !state.settings.showSeconds;

    let greet = '晚上好';
    if (h < 6) greet = '夜深了';
    else if (h < 11) greet = '早上好';
    else if (h < 14) greet = '中午好';
    else if (h < 18) greet = '下午好';

    const nick = (state.settings.nickname || '').trim();
    $('#greetingText').textContent = nick ? `${greet}，${nick}` : greet;

    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const solar = `${now.getMonth() + 1}月${now.getDate()}日 ${weekdays[now.getDay()]}`;
    const lunar = getLunarDateString(now);
    $('#dateInfo').textContent = lunar ? `${solar} · ${lunar}` : solar;
  }

  function updateTimeProgressAndCountdown() {
    const now = new Date();

    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayPct = Math.min(100, Math.max(0, ((now - startOfDay) / 86400000) * 100));

    const dow = (now.getDay() + 6) % 7;
    const weekPct = Math.min(100, Math.max(0, ((dow * 86400000 + (now - startOfDay)) / (7 * 86400000)) * 100));

    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const startOfNextYear = new Date(now.getFullYear() + 1, 0, 1);
    const yearPct = Math.min(100, Math.max(0, ((now - startOfYear) / (startOfNextYear - startOfYear)) * 100));

    $('#barDay').style.width = `${dayPct.toFixed(1)}%`;
    $('#pctDay').textContent = `${Math.round(dayPct)}%`;
    $('#barWeek').style.width = `${weekPct.toFixed(1)}%`;
    $('#pctWeek').textContent = `${Math.round(weekPct)}%`;
    $('#barYear').style.width = `${yearPct.toFixed(1)}%`;
    $('#pctYear').textContent = `${Math.round(yearPct)}%`;

    const cd = state.countdown;
    $('#countdownLabel').textContent = cd.title || '倒数日';
    $('#countdownTargetDate').textContent = cd.date || '';

    if (cd.date) {
      const [y, m, d] = cd.date.split('-').map(Number);
      const target = new Date(y, (m || 1) - 1, d || 1);
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = Math.round((target - today) / 86400000);
      const unitEl = $('#countdownDays').parentElement.querySelector('span');
      if (diffDays > 0) {
        $('#countdownDays').textContent = String(diffDays);
        unitEl.textContent = '天';
      } else if (diffDays === 0) {
        $('#countdownDays').textContent = '今天';
        unitEl.textContent = '';
      } else {
        $('#countdownDays').textContent = String(Math.abs(diffDays));
        unitEl.textContent = '天前';
      }
    }
  }

  function renderQuote() {
    $('#quoteText').textContent = D.QUOTES[quoteIndex % D.QUOTES.length];
  }

  /* ---------- Settings & Light/Dark Theme ---------- */
  function setTheme(theme, silent = false) {
    const next = theme === 'dark' ? 'dark' : 'light';
    state.settings.theme = next;
    saveState();
    applySettings();
    if (!silent) showToast(next === 'dark' ? '已切换至深色外观' : '已切换至浅色外观');
  }

  function syncSortControl() {
    const mode = state.settings.sortMode || 'custom';
    $$('#sortSegmented .seg-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.sort === mode);
    });
  }

  function syncSettingsUI() {
    const s = state.settings;
    $$('[data-theme-choice]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeChoice === s.theme);
    });
    $$('#densitySegmented .seg-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.densityOpt === (s.density || 'comfortable'));
    });

    $('#nicknameInput').value = s.nickname || '';
    $('#customBgInput').value = s.customBg || '';
    $('#toggleWidgets').checked = Boolean(s.showWidgets);
    $('#toggleSeconds').checked = Boolean(s.showSeconds);
    $('#toggleNewTab').checked = Boolean(s.openInNewTab);
  }

  function applySettings() {
    const s = state.settings;
    document.body.dataset.theme = s.theme === 'dark' ? 'dark' : 'light';
    document.body.dataset.density = s.density || 'comfortable';
    document.body.dataset.zen = s.zenMode ? 'true' : 'false';

    $('#widgetsStrip').hidden = !s.showWidgets;
    $('#zenBar').hidden = !s.zenMode;
    $('#zenModeBtn').setAttribute('aria-pressed', String(Boolean(s.zenMode)));

    const wp = $('#wallpaperLayer');
    if (s.customBg && s.customBg.trim()) {
      wp.style.backgroundImage = `url("${s.customBg.trim().replace(/"/g, '%22')}")`;
      document.body.classList.add('has-wallpaper');
    } else {
      wp.style.backgroundImage = '';
      document.body.classList.remove('has-wallpaper');
    }

    syncSortControl();
    syncSettingsUI();
    $('#pomoSoundBtn').classList.toggle('active', Boolean(s.pomoSound));
    $('#pomoSoundBtn').title = `提示音：${s.pomoSound ? '开' : '关'}`;
    updateClockAndDate();
  }

  /* ---------- Search Engines & Instant Omnibox ---------- */
  function getActiveEngine() {
    return D.SEARCH_ENGINES.find((e) => e.id === state.settings.engine) || D.SEARCH_ENGINES[0];
  }

  function renderSearchEngines() {
    const current = getActiveEngine();
    $('#engineTabs').innerHTML = D.SEARCH_ENGINES.map((eng) => `
      <button type="button"
        class="seg-item ${eng.id === current.id ? 'active' : ''}"
        data-engine="${eng.id}"
        role="tab"
        aria-selected="${eng.id === current.id}">
        ${escapeHtml(eng.name)}
      </button>
    `).join('');
    $('#searchInput').placeholder = current.placeholder;
  }

  function setSearchEngine(engineId) {
    state.settings.engine = engineId;
    saveState();
    renderSearchEngines();
    updateSearchDropdown($('#searchInput').value);
  }

  function cycleSearchEngine() {
    const idx = D.SEARCH_ENGINES.findIndex((e) => e.id === state.settings.engine);
    const next = D.SEARCH_ENGINES[(idx + 1) % D.SEARCH_ENGINES.length];
    setSearchEngine(next.id);
    showToast(`搜索源：${next.name}`);
  }

  function getFaviconCandidates(bm) {
    const host = (bm.iconHost || extractHost(bm.url) || '').trim();
    if (!host || !host.includes('.')) return [];
    const encoded = encodeURIComponent(host);
    const list = [
      `https://favicon.im/${encoded}?larger=true`,
      `https://api.iowen.cn/favicon/${encoded}.png`,
      `https://icon.horse/icon/${encoded}`,
    ];
    try {
      const origin = new URL(normalizeUrl(bm.url)).origin;
      list.push(`${origin}/favicon.ico`);
    } catch {
      // ignore invalid URL
    }
    return list;
  }

  function renderMiniIconHtml(bm) {
    if (bm.emoji && bm.emoji.trim()) return escapeHtml(bm.emoji.trim());
    const candidates = getFaviconCandidates(bm);
    if (candidates.length) {
      return `<img class="mini-favicon" src="${escapeHtml(candidates[0])}" alt="" loading="lazy" referrerpolicy="no-referrer" />`;
    }
    const ch = (bm.title || extractHost(bm.url) || 'W').trim().charAt(0).toUpperCase();
    return escapeHtml(ch);
  }

  function updateSearchDropdown(rawValue) {
    const q = rawValue.trim();
    const dropdown = $('#searchDropdown');
    $('#searchClearBtn').hidden = !q;

    if (!q) {
      hideSearchDropdown();
      return;
    }

    const items = [];
    let html = '';

    const calc = safeEvalMath(q);
    if (calc) {
      const idx = items.length;
      items.push({ type: 'calc', value: calc.value });
      html += `
        <div class="drop-group-title">计算结果</div>
        <button type="button" class="drop-row" data-drop-idx="${idx}">
          <span class="drop-icon subtle-icon">=</span>
          <span class="drop-body">
            <div class="drop-title calc-highlight">${escapeHtml(calc.value)}</div>
            <div class="drop-sub">${escapeHtml(calc.expr)} · 点击复制结果</div>
          </span>
          <span class="drop-right">复制</span>
        </button>
      `;
    }

    if (looksLikeUrl(q)) {
      const fullUrl = normalizeUrl(q);
      const idx = items.length;
      items.push({ type: 'url', url: fullUrl });
      html += `
        <div class="drop-group-title">直达网址</div>
        <button type="button" class="drop-row" data-drop-idx="${idx}">
          <span class="drop-icon subtle-icon">↗</span>
          <span class="drop-body">
            <div class="drop-title">${escapeHtml(fullUrl)}</div>
            <div class="drop-sub">打开网页</div>
          </span>
          <span class="drop-right">打开</span>
        </button>
      `;
    }

    const lower = q.toLowerCase();
    const matched = state.bookmarks
      .filter((b) =>
        b.title.toLowerCase().includes(lower) ||
        (b.desc && b.desc.toLowerCase().includes(lower)) ||
        b.url.toLowerCase().includes(lower)
      )
      .slice(0, 5);

    if (matched.length) {
      html += `<div class="drop-group-title">你的书签</div>`;
      matched.forEach((bm) => {
        const idx = items.length;
        items.push({ type: 'bookmark', bookmark: bm });
        const hasReal = !(bm.emoji && bm.emoji.trim()) && getFaviconCandidates(bm).length > 0;
        const iconClass = hasReal ? 'drop-icon app-icon-tile' : 'drop-icon';
        const iconBg = hasReal ? '' : `style="background:${bm.color || '#0071E3'}"`;
        html += `
          <button type="button" class="drop-row" data-drop-idx="${idx}">
            <span class="${iconClass}" ${iconBg}>${renderMiniIconHtml(bm)}</span>
            <span class="drop-body">
              <div class="drop-title">${escapeHtml(bm.title)}</div>
              <div class="drop-sub">${escapeHtml(bm.desc || extractHost(bm.url))}</div>
            </span>
            <span class="drop-right">直达</span>
          </button>
        `;
      });
    }

    const engine = getActiveEngine();
    const idx = items.length;
    items.push({ type: 'search', query: q, engine });
    html += `
      <div class="drop-group-title">网页搜索</div>
      <button type="button" class="drop-row" data-drop-idx="${idx}">
        <span class="drop-icon subtle-icon">⌕</span>
        <span class="drop-body">
          <div class="drop-title">在 ${escapeHtml(engine.name)} 中搜索 “${escapeHtml(q)}”</div>
          <div class="drop-sub">按 Enter 立即搜索</div>
        </span>
        <span class="drop-right">↵</span>
      </button>
    `;

    searchDropdownItems = items;
    searchActiveIndex = -1;
    dropdown.innerHTML = html;
    dropdown.hidden = false;
  }

  function hideSearchDropdown() {
    $('#searchDropdown').hidden = true;
    searchDropdownItems = [];
    searchActiveIndex = -1;
  }

  function highlightDropdownItem() {
    $$('#searchDropdown .drop-row').forEach((el, idx) => {
      el.classList.toggle('active', idx === searchActiveIndex);
      if (idx === searchActiveIndex) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function executeSearchItem(item) {
    if (!item) return;
    if (item.type === 'calc') {
      copyText(item.value, `计算结果 ${item.value} 已复制`);
      hideSearchDropdown();
    } else if (item.type === 'url') {
      openExternalUrl(item.url);
      hideSearchDropdown();
    } else if (item.type === 'bookmark') {
      openBookmark(item.bookmark);
      hideSearchDropdown();
    } else if (item.type === 'search') {
      openExternalUrl(item.engine.url + encodeURIComponent(item.query));
      hideSearchDropdown();
    }
  }

  /* ---------- Bookmark Icon Renderer (Real Official App/Site Icons) ---------- */
  function populateIconBadge(el, bm) {
    el.classList.remove('is-favicon');
    el.style.setProperty('--icon-bg', bm.color || '#0071E3');

    if (bm.emoji && bm.emoji.trim()) {
      el.textContent = bm.emoji.trim();
      return;
    }

    // Immediate clean letter fallback while the real app icon loads
    const ch = (bm.title || extractHost(bm.url) || 'W').trim().charAt(0).toUpperCase();
    el.textContent = ch;

    const candidates = getFaviconCandidates(bm);
    if (!candidates.length) return;

    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    let idx = 0;

    function tryNext() {
      if (idx >= candidates.length) return;
      img.src = candidates[idx++];
    }

    img.onload = () => {
      if (img.naturalWidth >= 16 && img.naturalHeight >= 16 && el.isConnected) {
        el.textContent = '';
        el.classList.add('is-favicon');
        el.appendChild(img);
      } else {
        tryNext();
      }
    };
    img.onerror = () => tryNext();

    tryNext();
  }

  /* ---------- Bookmarks Grid & Tags ---------- */
  function renderCategoryTabs() {
    const pinnedCount = state.bookmarks.filter((b) => b.pinned).length;
    const tabs = [
      { id: 'all', name: '全部', count: state.bookmarks.length },
      { id: 'pinned', name: '常用', count: pinnedCount },
      ...state.categories.map((c) => ({
        id: c.id,
        name: c.name,
        count: state.bookmarks.filter((b) => b.category === c.id).length,
      })),
    ];

    if (!tabs.some((t) => t.id === activeCategory)) activeCategory = 'all';

    $('#categoryTabs').innerHTML = tabs.map((t) => `
      <button type="button"
        class="tag-pill ${t.id === activeCategory ? 'active' : ''}"
        data-cat="${escapeHtml(t.id)}"
        role="tab"
        aria-selected="${t.id === activeCategory}">
        <span>${escapeHtml(t.name)}</span>
        <span class="tag-count">${t.count}</span>
      </button>
    `).join('');
  }

  function getVisibleBookmarks() {
    let list = [...state.bookmarks];
    if (activeCategory === 'pinned') {
      list = list.filter((b) => b.pinned);
    } else if (activeCategory !== 'all') {
      list = list.filter((b) => b.category === activeCategory);
    }

    const mode = state.settings.sortMode || 'custom';
    if (mode === 'frequent') {
      list.sort((a, b) => (b.clicks || 0) - (a.clicks || 0));
    } else if (mode === 'name') {
      list.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
    }
    return list;
  }

  function renderBookmarks() {
    renderCategoryTabs();
    const grid = $('#bookmarkGrid');
    const emptyState = $('#emptyState');
    const list = getVisibleBookmarks();

    grid.innerHTML = '';

    if (!list.length) {
      emptyState.hidden = false;
      $('#emptyTitle').textContent = activeCategory === 'pinned'
        ? '还没有加入「常用」的书签'
        : '该标签下还没有书签';
      $('#emptyDesc').textContent = activeCategory === 'pinned'
        ? '悬停在任意书签卡片右上角点击星标，或右键即可加入常用。'
        : '点击下方按钮添加你常用的网站。';
      $('#emptyResetFilterBtn').hidden = activeCategory === 'all';
      return;
    }

    emptyState.hidden = true;
    const frag = document.createDocumentFragment();

    list.forEach((bm) => {
      const card = document.createElement('a');
      card.className = 'bookmark-card';
      card.href = normalizeUrl(bm.url);
      if (state.settings.openInNewTab) {
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      }
      card.draggable = true;
      card.dataset.bmId = bm.id;

      const iconEl = document.createElement('div');
      iconEl.className = 'bm-icon-badge';
      populateIconBadge(iconEl, bm);

      const textEl = document.createElement('div');
      textEl.className = 'bm-text';

      const nameRow = document.createElement('div');
      nameRow.className = 'bm-name-row';

      const nameEl = document.createElement('span');
      nameEl.className = 'bm-name';
      nameEl.textContent = bm.title;
      nameRow.appendChild(nameEl);

      if (bm.pinned) {
        const dot = document.createElement('span');
        dot.className = 'bm-fav-dot';
        dot.title = '已加入常用';
        nameRow.appendChild(dot);
      }

      const subEl = document.createElement('div');
      subEl.className = 'bm-sub';
      subEl.textContent = bm.desc || extractHost(bm.url);

      textEl.appendChild(nameRow);
      textEl.appendChild(subEl);

      const pill = document.createElement('div');
      pill.className = 'bm-actions-pill';
      pill.innerHTML = `
        <button type="button" class="bm-act-btn ${bm.pinned ? 'is-pinned' : ''}" data-bm-action="pin" title="${bm.pinned ? '移出常用' : '加入常用'}">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="${bm.pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        </button>
        <button type="button" class="bm-act-btn" data-bm-action="copy" title="复制链接">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
        <button type="button" class="bm-act-btn" data-bm-action="edit" title="编辑">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
        </button>
      `;

      card.appendChild(iconEl);
      card.appendChild(textEl);
      card.appendChild(pill);

      card.addEventListener('click', (e) => {
        const actBtn = e.target.closest('[data-bm-action]');
        if (actBtn) {
          e.preventDefault();
          e.stopPropagation();
          const act = actBtn.dataset.bmAction;
          if (act === 'pin') togglePinBookmark(bm.id);
          else if (act === 'copy') copyText(normalizeUrl(bm.url), `已复制「${bm.title}」的链接`);
          else if (act === 'edit') openBookmarkModal(bm.id);
          return;
        }
        bm.clicks = (bm.clicks || 0) + 1;
        saveState();
      });

      card.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openContextMenu(e.clientX, e.clientY, bm.id);
      });

      // Drag and drop reordering
      card.addEventListener('dragstart', (e) => {
        draggedBookmarkId = bm.id;
        card.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', bm.id);
      });

      card.addEventListener('dragend', () => {
        draggedBookmarkId = null;
        card.classList.remove('is-dragging');
        $$('.bookmark-card.drag-over').forEach((el) => el.classList.remove('drag-over'));
      });

      card.addEventListener('dragover', (e) => {
        if (!draggedBookmarkId || draggedBookmarkId === bm.id) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        card.classList.add('drag-over');
      });

      card.addEventListener('dragleave', () => card.classList.remove('drag-over'));

      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.classList.remove('drag-over');
        if (!draggedBookmarkId || draggedBookmarkId === bm.id) return;
        reorderBookmarks(draggedBookmarkId, bm.id);
      });

      frag.appendChild(card);
    });

    // Subtle Apple-style quick-add tile at the end of grid
    const addTile = document.createElement('button');
    addTile.type = 'button';
    addTile.className = 'bookmark-add-tile';
    addTile.innerHTML = `
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      <span>添加书签</span>
    `;
    addTile.addEventListener('click', () => openBookmarkModal());
    frag.appendChild(addTile);

    grid.appendChild(frag);
  }

  function openExternalUrl(url) {
    const clean = normalizeUrl(url);
    if (!clean) return;
    if (state.settings.openInNewTab) {
      window.open(clean, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = clean;
    }
  }

  function openBookmark(bm) {
    bm.clicks = (bm.clicks || 0) + 1;
    saveState();
    openExternalUrl(bm.url);
  }

  function reorderBookmarks(fromId, toId) {
    const fromIdx = state.bookmarks.findIndex((b) => b.id === fromId);
    const toIdx = state.bookmarks.findIndex((b) => b.id === toId);
    if (fromIdx < 0 || toIdx < 0) return;

    const [moved] = state.bookmarks.splice(fromIdx, 1);
    state.bookmarks.splice(toIdx, 0, moved);
    if (state.settings.sortMode !== 'custom') {
      state.settings.sortMode = 'custom';
      syncSortControl();
    }
    saveState();
    renderBookmarks();
    showToast('已更新排序');
  }

  function togglePinBookmark(id) {
    const bm = state.bookmarks.find((b) => b.id === id);
    if (!bm) return;
    bm.pinned = !bm.pinned;
    saveState();
    renderBookmarks();
    showToast(bm.pinned ? `已将「${bm.title}」加入常用` : `已将「${bm.title}」移出常用`);
  }

  function deleteBookmark(id) {
    const idx = state.bookmarks.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const removed = state.bookmarks.splice(idx, 1)[0];
    saveState();
    renderBookmarks();

    showToast(`已删除「${removed.title}」`, () => {
      state.bookmarks.splice(Math.min(idx, state.bookmarks.length), 0, removed);
      saveState();
      renderBookmarks();
      showToast(`已恢复「${removed.title}」`);
    });
  }

  /* ---------- Context Menu ---------- */
  function openContextMenu(x, y, bmId) {
    const bm = state.bookmarks.find((b) => b.id === bmId);
    if (!bm) return;
    contextTargetId = bmId;
    const menu = $('#contextMenu');
    $('#ctxPinItem').textContent = bm.pinned ? '移出常用' : '设为常用';
    menu.hidden = false;

    const rect = menu.getBoundingClientRect();
    const left = Math.min(x, window.innerWidth - rect.width - 10);
    const top = Math.min(y, window.innerHeight - rect.height - 10);
    menu.style.left = `${Math.max(8, left)}px`;
    menu.style.top = `${Math.max(8, top)}px`;
  }

  function closeContextMenu() {
    $('#contextMenu').hidden = true;
    contextTargetId = null;
  }

  /* ---------- Bookmark Sheet (Add / Edit) ---------- */
  function renderColorSwatches() {
    $('#bmColorSwatches').innerHTML = D.ACCENT_COLORS.map((color) => `
      <button type="button"
        class="swatch-dot ${color === selectedBookmarkColor ? 'active' : ''}"
        style="background:${color}"
        data-swatch-color="${color}"
        aria-label="选择颜色 ${color}">
      </button>
    `).join('');
  }

  function updateBookmarkPreview() {
    const title = $('#bmTitle').value.trim() || '示例网站';
    const desc = $('#bmDesc').value.trim() || extractHost($('#bmUrl').value) || '简短说明会显示在这里';
    const emoji = $('#bmEmoji').value.trim();
    const id = $('#bmId').value;
    const existing = id ? state.bookmarks.find((b) => b.id === id) : null;

    $('#bmPreviewTitle').textContent = title;
    $('#bmPreviewDesc').textContent = desc;

    const iconEl = $('#bmPreviewIcon');
    iconEl.innerHTML = '';
    populateIconBadge(iconEl, {
      title,
      url: $('#bmUrl').value.trim(),
      emoji,
      svgIcon: emoji ? '' : (existing?.svgIcon || ''),
      color: selectedBookmarkColor,
    });
  }

  function renderModalTagPicker(selectedId) {
    $('#bmCategory').value = selectedId;
    $('#bmTagPicker').innerHTML = state.categories.map((c) => `
      <button type="button"
        class="modal-tag-opt ${c.id === selectedId ? 'active' : ''}"
        data-pick-cat="${escapeHtml(c.id)}"
        role="radio"
        aria-checked="${c.id === selectedId}">
        ${escapeHtml(c.name)}
      </button>
    `).join('');
  }

  function openBookmarkModal(editId = null) {
    const bm = editId ? state.bookmarks.find((b) => b.id === editId) : null;
    $('#bookmarkModalTitle').textContent = bm ? '编辑书签' : '添加书签';
    $('#bmId').value = bm ? bm.id : '';
    $('#bmUrl').value = bm ? bm.url : '';
    $('#bmTitle').value = bm ? bm.title : '';
    $('#bmDesc').value = bm ? (bm.desc || '') : '';
    $('#bmEmoji').value = bm ? (bm.emoji || '') : '';
    $('#bmPinned').checked = bm ? Boolean(bm.pinned) : false;

    const defaultCat = activeCategory !== 'all' && activeCategory !== 'pinned'
      ? activeCategory
      : state.categories[0]?.id;
    renderModalTagPicker(bm ? bm.category : defaultCat);

    selectedBookmarkColor = bm?.color || D.ACCENT_COLORS[0];
    renderColorSwatches();
    updateBookmarkPreview();
    openModal('#bookmarkModal');
    setTimeout(() => $('#bmUrl').focus(), 50);
  }

  /* ---------- Tag Manager Sheet ---------- */
  function renderCategoryManageList() {
    $('#catManageList').innerHTML = state.categories.map((c) => {
      const count = state.bookmarks.filter((b) => b.category === c.id).length;
      const canDelete = state.categories.length > 1;
      return `
        <li class="tag-manage-row">
          <div class="tag-manage-info">
            <strong>${escapeHtml(c.name)}</strong>
            <span class="widget-caption">${count} 个书签</span>
          </div>
          ${canDelete
            ? `<button type="button" class="apple-btn apple-btn-danger apple-btn-sm" data-del-cat="${escapeHtml(c.id)}">删除</button>`
            : `<span class="widget-caption">默认保留</span>`}
        </li>
      `;
    }).join('');
  }

  function deleteCategory(catId) {
    if (state.categories.length <= 1) return;
    const cat = state.categories.find((c) => c.id === catId);
    state.categories = state.categories.filter((c) => c.id !== catId);
    const fallback = state.categories[0];
    state.bookmarks.forEach((b) => {
      if (b.category === catId) b.category = fallback.id;
    });
    if (activeCategory === catId) activeCategory = 'all';
    saveState();
    renderCategoryManageList();
    renderBookmarks();
    showToast(`已删除标签「${cat?.name || ''}」`);
  }

  /* ---------- Reminders & Notes Widget ---------- */
  function renderTodos() {
    const list = $('#todoList');
    const done = state.todos.filter((t) => t.done).length;
    $('#todoCounter').textContent = `${done} / ${state.todos.length}`;

    if (!state.todos.length) {
      list.innerHTML = `<li class="subtle-empty">暂无提醒事项</li>`;
      return;
    }

    list.innerHTML = state.todos.map((t) => `
      <li class="reminder-item ${t.done ? 'done' : ''}">
        <button type="button" class="reminder-circle" data-todo-toggle="${escapeHtml(t.id)}" aria-label="完成">${t.done ? '✓' : ''}</button>
        <span class="reminder-label" title="${escapeHtml(t.text)}">${escapeHtml(t.text)}</span>
        <button type="button" class="reminder-del" data-todo-del="${escapeHtml(t.id)}" aria-label="删除">&times;</button>
      </li>
    `).join('');
  }

  function initMemo() {
    const area = $('#scratchpadInput');
    area.value = state.memo || '';
    updateMemoStatus();
    area.addEventListener('input', () => {
      state.memo = area.value;
      saveState();
      updateMemoStatus();
    });
  }

  function updateMemoStatus() {
    const len = (state.memo || '').length;
    $('#memoStatus').textContent = len ? `已自动保存 · ${len} 字` : '已自动保存';
  }

  /* ---------- Focus Timer Widget ---------- */
  const POMO_MODES = {
    focus: { label: '专注中', idle: '准备开始', duration: 25 * 60, colorVar: 'var(--apple-blue)' },
    short: { label: '短休中', idle: '短暂休息', duration: 5 * 60, colorVar: 'var(--apple-green)' },
    long: { label: '长休中', idle: '充分放松', duration: 15 * 60, colorVar: 'var(--apple-orange)' },
  };
  const RING_CIRC = 2 * Math.PI * 42;

  const pomo = {
    mode: 'focus',
    running: false,
    remaining: POMO_MODES.focus.duration,
    endAt: 0,
    timerId: null,
  };

  function playGentleChime() {
    if (!state.settings.pomoSound) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + idx * 0.15;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.11, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.9);
      });
    } catch {
      // Audio blocked
    }
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function renderPomodoro() {
    const cfg = POMO_MODES[pomo.mode];
    const timeStr = formatMMSS(pomo.remaining);
    $('#pomoTime').textContent = timeStr;
    $('#pomoStateLabel').textContent = pomo.running ? cfg.label : cfg.idle;
    $('#pomoToggleBtn').textContent = pomo.running ? '暂停' : (pomo.remaining < cfg.duration ? '继续' : '开始专注');

    const progress = 1 - pomo.remaining / cfg.duration;
    const ring = $('#pomoRingProgress');
    ring.style.stroke = cfg.colorVar;
    ring.style.strokeDashoffset = String(RING_CIRC * Math.min(1, Math.max(0, progress)));

    $('#zenPomoDisplay').textContent = timeStr;
    $('#zenPomoToggleBtn').textContent = pomo.running ? '暂停' : '开始专注';
    $('#zenDot').classList.toggle('running', pomo.running);

    if (state.pomoStats.date !== todayKey()) {
      state.pomoStats = { date: todayKey(), count: 0 };
      saveState();
    }
    $('#pomoSessionCount').textContent = `今日 ${state.pomoStats.count} 次`;

    $$('#pomoModeTabs .seg-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.pomoMode === pomo.mode);
    });

    document.title = pomo.running ? `${timeStr} · ${cfg.label}` : '起始页 · 专属书签导航';
  }

  function togglePomodoro() {
    if (pomo.running) {
      clearInterval(pomo.timerId);
      pomo.running = false;
      pomo.remaining = Math.max(0, (pomo.endAt - Date.now()) / 1000);
      renderPomodoro();
      return;
    }

    if (pomo.remaining <= 0) pomo.remaining = POMO_MODES[pomo.mode].duration;
    pomo.running = true;
    pomo.endAt = Date.now() + pomo.remaining * 1000;
    renderPomodoro();

    pomo.timerId = setInterval(() => {
      const left = (pomo.endAt - Date.now()) / 1000;
      if (left <= 0) {
        clearInterval(pomo.timerId);
        pomo.running = false;
        playGentleChime();
        if (pomo.mode === 'focus') {
          if (state.pomoStats.date !== todayKey()) state.pomoStats = { date: todayKey(), count: 0 };
          state.pomoStats.count += 1;
          saveState();
          showToast('专注完成，稍微休息片刻吧');
        } else {
          showToast('休息结束，可以继续下一轮专注了');
        }
        pomo.remaining = POMO_MODES[pomo.mode].duration;
        renderPomodoro();
      } else {
        pomo.remaining = left;
        renderPomodoro();
      }
    }, 250);
  }

  function switchPomodoroMode(mode) {
    if (!POMO_MODES[mode]) return;
    clearInterval(pomo.timerId);
    pomo.running = false;
    pomo.mode = mode;
    pomo.remaining = POMO_MODES[mode].duration;
    renderPomodoro();
  }

  function resetPomodoro() {
    clearInterval(pomo.timerId);
    pomo.running = false;
    pomo.remaining = POMO_MODES[pomo.mode].duration;
    renderPomodoro();
  }

  /* ---------- Spotlight Search (Ctrl+K) ---------- */
  function buildSpotlightItems(query) {
    const q = query.trim();
    const lower = q.toLowerCase();
    const results = [];

    if (q) {
      const calc = safeEvalMath(q);
      if (calc) {
        results.push({
          group: '计算器',
          iconText: '=',
          subtle: true,
          title: calc.value,
          sub: `${calc.expr} · 回车复制结果`,
          right: '复制',
          isCalc: true,
          run: () => copyText(calc.value, `计算结果 ${calc.value} 已复制`),
        });
      }
    }

    const actions = [
      {
        group: '快捷操作',
        iconText: '＋',
        subtle: true,
        title: '添加新书签',
        sub: '收藏常用网站到起始页',
        right: 'N',
        run: () => openBookmarkModal(),
      },
      {
        group: '快捷操作',
        iconText: state.settings.theme === 'dark' ? '☀' : '☾',
        subtle: true,
        title: state.settings.theme === 'dark' ? '切换为浅色（白色）主题' : '切换为深色（黑色）主题',
        sub: '即时切换黑白双外观',
        right: 'D',
        run: () => setTheme(state.settings.theme === 'dark' ? 'light' : 'dark'),
      },
      {
        group: '快捷操作',
        iconText: '◎',
        subtle: true,
        title: state.settings.zenMode ? '退出专注模式' : '开启沉浸专注模式',
        sub: '隐藏其他模块，只留时钟与搜索',
        right: 'Z',
        run: () => toggleZenMode(),
      },
      {
        group: '快捷操作',
        iconText: '⏱',
        subtle: true,
        title: pomo.running ? '暂停番茄钟' : '开始 25 分钟番茄专注',
        sub: `当前计时：${formatMMSS(pomo.remaining)}`,
        right: '计时',
        run: () => togglePomodoro(),
      },
      {
        group: '快捷操作',
        iconText: '⚙',
        subtle: true,
        title: '打开偏好设置与书签导入',
        sub: '外观、导入 Chrome/Edge 书签、备份与快捷键',
        right: ',',
        run: () => openSettingsModal('general'),
      },
    ];

    const bmItems = state.bookmarks.map((bm) => {
      const hasReal = !(bm.emoji && bm.emoji.trim()) && getFaviconCandidates(bm).length > 0;
      return {
        group: '书签',
        iconHtml: renderMiniIconHtml(bm),
        iconColor: bm.color || '#0071E3',
        appIconTile: hasReal,
        title: bm.title,
        sub: bm.desc || extractHost(bm.url),
        right: extractHost(bm.url),
        blob: `${bm.title} ${bm.desc || ''} ${bm.url}`.toLowerCase(),
        run: () => openBookmark(bm),
      };
    });

    if (lower) {
      results.push(...bmItems.filter((b) => b.blob.includes(lower)).slice(0, 7));
      results.push(...actions.filter((a) => `${a.title} ${a.sub}`.toLowerCase().includes(lower)));
    } else {
      results.push(...actions);
      results.push(...bmItems.slice(0, 5));
    }

    return results;
  }

  function renderSpotlight(query = '') {
    cmdItems = buildSpotlightItems(query);
    cmdActiveIndex = 0;
    const listEl = $('#cmdList');

    if (!cmdItems.length) {
      listEl.innerHTML = `<div class="subtle-empty">没有匹配到相关书签或操作</div>`;
      return;
    }

    let prevGroup = '';
    listEl.innerHTML = cmdItems.map((item, idx) => {
      let header = '';
      if (item.group !== prevGroup) {
        prevGroup = item.group;
        header = `<div class="drop-group-title">${escapeHtml(item.group)}</div>`;
      }
      const iconCls = item.subtle
        ? 'drop-icon subtle-icon'
        : item.appIconTile
          ? 'drop-icon app-icon-tile'
          : 'drop-icon';
      const iconStyle = (item.subtle || item.appIconTile) ? '' : `style="background:${item.iconColor}"`;
      const iconInner = item.iconHtml ? item.iconHtml : escapeHtml(item.iconText || '✦');

      return `
        ${header}
        <button type="button" class="drop-row ${idx === 0 ? 'active' : ''}" data-cmd-idx="${idx}" role="option">
          <span class="${iconCls}" ${iconStyle}>${iconInner}</span>
          <span class="drop-body">
            <div class="drop-title ${item.isCalc ? 'calc-highlight' : ''}">${escapeHtml(item.title)}</div>
            <div class="drop-sub">${escapeHtml(item.sub)}</div>
          </span>
          <span class="drop-right">${escapeHtml(item.right || '')}</span>
        </button>
      `;
    }).join('');
  }

  function highlightSpotlightItem() {
    $$('#cmdList .drop-row').forEach((el, idx) => {
      el.classList.toggle('active', idx === cmdActiveIndex);
      if (idx === cmdActiveIndex) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function openSpotlight() {
    closeAllModals();
    openModal('#cmdPaletteModal');
    const input = $('#cmdInput');
    input.value = '';
    renderSpotlight('');
    setTimeout(() => input.focus(), 35);
  }

  /* ---------- Settings Sheet Tabs ---------- */
  function openSettingsModal(tab = 'general') {
    syncSettingsUI();
    switchSettingsTab(tab);
    openModal('#settingsModal');
  }

  function switchSettingsTab(tab) {
    $$('#settingsTabBar .seg-item').forEach((b) => {
      const act = b.dataset.settingsTab === tab;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', String(act));
    });
    $('#paneGeneral').hidden = tab !== 'general';
    $('#paneData').hidden = tab !== 'data';
    $('#paneShortcuts').hidden = tab !== 'shortcuts';
  }

  /* ---------- Backup & Browser HTML Import ---------- */
  function exportJsonBackup() {
    const payload = {
      app: 'apple-startpage',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `startpage-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出 JSON 备份文件');
  }

  function importJsonBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const data = parsed.data?.bookmarks ? parsed.data : parsed;
        if (!Array.isArray(data.bookmarks)) throw new Error('invalid');

        const base = createDefaultState();
        const theme = data.settings?.theme === 'dark' ? 'dark' : 'light';
        state = {
          settings: { ...base.settings, ...(data.settings || {}), theme },
          categories: Array.isArray(data.categories) && data.categories.length ? data.categories : base.categories,
          bookmarks: data.bookmarks,
          todos: Array.isArray(data.todos) ? data.todos : [],
          memo: typeof data.memo === 'string' ? data.memo : '',
          countdown: data.countdown?.date ? data.countdown : base.countdown,
          pomoStats: data.pomoStats || { date: todayKey(), count: 0 },
        };
        saveState();
        renderAll();
        closeAllModals();
        showToast(`已恢复 ${state.bookmarks.length} 个书签`);
      } catch {
        showToast('备份文件格式无效');
      }
    };
    reader.readAsText(file);
  }

  function importBrowserHtmlBookmarks(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const doc = new DOMParser().parseFromString(String(reader.result || ''), 'text/html');
        const links = Array.from(doc.querySelectorAll('a[href]'));
        if (!links.length) {
          showToast('未在文件中检测到有效书签');
          return;
        }

        let importCat = state.categories.find((c) => c.id === 'imported');
        if (!importCat) {
          importCat = { id: 'imported', name: '导入书签' };
          state.categories.push(importCat);
        }

        const existing = new Set(state.bookmarks.map((b) => normalizeUrl(b.url).toLowerCase()));
        let added = 0;

        links.forEach((a) => {
          const href = (a.getAttribute('href') || '').trim();
          if (!/^https?:\/\//i.test(href)) return;
          const norm = normalizeUrl(href).toLowerCase();
          if (existing.has(norm)) return;
          existing.add(norm);

          const title = (a.textContent || extractHost(href)).trim().slice(0, 32);
          state.bookmarks.push({
            id: uid('bm'),
            title: title || extractHost(href),
            url: href,
            desc: extractHost(href),
            category: importCat.id,
            color: D.ACCENT_COLORS[added % D.ACCENT_COLORS.length],
            pinned: false,
            clicks: 0,
          });
          added++;
        });

        saveState();
        if (added > 0) activeCategory = importCat.id;
        renderBookmarks();
        closeAllModals();
        showToast(added > 0 ? `成功导入 ${added} 个书签（已去重）` : '这些书签都已存在');
      } catch {
        showToast('解析书签文件失败');
      }
    };
    reader.readAsText(file);
  }

  /* ---------- Modal & Zen Helpers ---------- */
  function openModal(selector) {
    closeContextMenu();
    const el = $(selector);
    if (el) el.hidden = false;
  }

  function closeAllModals() {
    $$('.sheet-backdrop').forEach((m) => { m.hidden = true; });
  }

  function hasOpenModal() {
    return $$('.sheet-backdrop').some((m) => !m.hidden);
  }

  function toggleZenMode() {
    state.settings.zenMode = !state.settings.zenMode;
    saveState();
    applySettings();
    showToast(state.settings.zenMode ? '已进入专注模式（按 Z 退出）' : '已退出专注模式');
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    // Navbar controls
    $('#spotlightBtn').addEventListener('click', openSpotlight);
    $('#zenModeBtn').addEventListener('click', toggleZenMode);
    $('#zenExitBtn').addEventListener('click', toggleZenMode);
    $('#settingsBtn').addEventListener('click', () => openSettingsModal('general'));
    $('#greetingBtn').addEventListener('click', () => {
      openSettingsModal('general');
      setTimeout(() => $('#nicknameInput').focus(), 60);
    });

    // Theme switches (both navbar & settings)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-theme-choice]');
      if (!btn) return;
      if (btn.dataset.themeChoice !== state.settings.theme) {
        setTheme(btn.dataset.themeChoice);
      }
    });

    // Clock & Quote
    $('#clockDisplay').addEventListener('click', () => {
      state.settings.showSeconds = !state.settings.showSeconds;
      saveState();
      applySettings();
      showToast(state.settings.showSeconds ? '已显示秒数' : '已隐藏秒数');
    });

    $('#quoteRefreshBtn').addEventListener('click', () => {
      quoteIndex = (quoteIndex + 1) % D.QUOTES.length;
      renderQuote();
    });

    // Search Engines & Omnibox
    $('#engineTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-engine]');
      if (!tab) return;
      setSearchEngine(tab.dataset.engine);
      $('#searchInput').focus();
    });

    const searchInput = $('#searchInput');
    searchInput.addEventListener('input', () => updateSearchDropdown(searchInput.value));
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim()) updateSearchDropdown(searchInput.value);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        cycleSearchEngine();
        return;
      }
      if ($('#searchDropdown').hidden) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        searchActiveIndex = (searchActiveIndex + 1) % searchDropdownItems.length;
        highlightDropdownItem();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        searchActiveIndex = searchActiveIndex <= 0 ? searchDropdownItems.length - 1 : searchActiveIndex - 1;
        highlightDropdownItem();
      } else if (e.key === 'Escape') {
        hideSearchDropdown();
      }
    });

    $('#searchClearBtn').addEventListener('click', () => {
      searchInput.value = '';
      $('#searchClearBtn').hidden = true;
      hideSearchDropdown();
      searchInput.focus();
    });

    $('#searchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (searchActiveIndex >= 0 && searchDropdownItems[searchActiveIndex]) {
        executeSearchItem(searchDropdownItems[searchActiveIndex]);
        return;
      }
      const q = searchInput.value.trim();
      if (!q) return;

      const calc = safeEvalMath(q);
      if (calc && q.startsWith('=')) {
        copyText(calc.value, `计算结果 ${calc.value} 已复制`);
        return;
      }

      if (looksLikeUrl(q)) {
        openExternalUrl(q);
        hideSearchDropdown();
        return;
      }

      openExternalUrl(getActiveEngine().url + encodeURIComponent(q));
      hideSearchDropdown();
    });

    $('#searchDropdown').addEventListener('click', (e) => {
      const row = e.target.closest('[data-drop-idx]');
      if (row) executeSearchItem(searchDropdownItems[Number(row.dataset.dropIdx)]);
    });

    // Outside click dismiss
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#searchContainer')) hideSearchDropdown();
      if (!e.target.closest('#contextMenu')) closeContextMenu();
    });

    // Context Menu
    $('#contextMenu').addEventListener('click', (e) => {
      const item = e.target.closest('[data-ctx]');
      if (!item || !contextTargetId) return;
      const bm = state.bookmarks.find((b) => b.id === contextTargetId);
      const act = item.dataset.ctx;
      closeContextMenu();
      if (!bm) return;

      if (act === 'open') openBookmark(bm);
      else if (act === 'copy') copyText(normalizeUrl(bm.url), `已复制「${bm.title}」的链接`);
      else if (act === 'pin') togglePinBookmark(bm.id);
      else if (act === 'edit') openBookmarkModal(bm.id);
      else if (act === 'delete') deleteBookmark(bm.id);
    });

    // Bookmarks Toolbar
    $('#categoryTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      renderBookmarks();
    });

    $('#sortSegmented').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sort]');
      if (!btn) return;
      state.settings.sortMode = btn.dataset.sort;
      saveState();
      syncSortControl();
      renderBookmarks();
    });

    $('#addBookmarkBtn').addEventListener('click', () => openBookmarkModal());
    $('#emptyAddBtn').addEventListener('click', () => openBookmarkModal());
    $('#emptyResetFilterBtn').addEventListener('click', () => {
      activeCategory = 'all';
      renderBookmarks();
    });

    // Bookmark Sheet
    ['#bmUrl', '#bmTitle', '#bmDesc', '#bmEmoji'].forEach((sel) => {
      $(sel).addEventListener('input', updateBookmarkPreview);
    });

    $('#bmUrl').addEventListener('blur', () => {
      const raw = $('#bmUrl').value.trim();
      if (raw && !$('#bmTitle').value.trim()) {
        const host = extractHost(raw);
        if (host) {
          const name = host.split('.')[0];
          $('#bmTitle').value = name.charAt(0).toUpperCase() + name.slice(1);
          updateBookmarkPreview();
        }
      }
    });

    $('#bmTagPicker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-cat]');
      if (btn) renderModalTagPicker(btn.dataset.pickCat);
    });

    $('#bmColorSwatches').addEventListener('click', (e) => {
      const sw = e.target.closest('[data-swatch-color]');
      if (!sw) return;
      selectedBookmarkColor = sw.dataset.swatchColor;
      renderColorSwatches();
      updateBookmarkPreview();
    });

    $('#bookmarkForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('#bmId').value;
      const url = normalizeUrl($('#bmUrl').value);
      const title = $('#bmTitle').value.trim();
      if (!url || !title) return;

      const payload = {
        title,
        url,
        desc: $('#bmDesc').value.trim(),
        category: $('#bmCategory').value || state.categories[0].id,
        emoji: $('#bmEmoji').value.trim(),
        color: selectedBookmarkColor,
        pinned: $('#bmPinned').checked,
      };

      if (id) {
        const existing = state.bookmarks.find((b) => b.id === id);
        if (existing) {
          Object.assign(existing, payload);
          if (payload.emoji) existing.svgIcon = '';
        }
        showToast(`已更新「${title}」`);
      } else {
        state.bookmarks.unshift({ id: uid('bm'), ...payload, svgIcon: '', clicks: 0 });
        showToast(`已添加「${title}」`);
      }

      saveState();
      renderBookmarks();
      closeAllModals();
    });

    // Tag Manager Sheet
    $('#manageCategoriesBtn').addEventListener('click', () => {
      renderCategoryManageList();
      openModal('#categoryModal');
      setTimeout(() => $('#newCatName').focus(), 50);
    });

    $('#addCategoryForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#newCatName').value.trim();
      if (!name) return;
      state.categories.push({ id: uid('cat'), name });
      $('#newCatName').value = '';
      saveState();
      renderCategoryManageList();
      renderBookmarks();
      showToast(`已新增标签「${name}」`);
    });

    $('#catManageList').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-cat]');
      if (del) deleteCategory(del.dataset.delCat);
    });

    // Reminders & Notes Widget
    $$('[data-note-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.noteTab;
        $$('[data-note-tab]').forEach((b) => {
          const isAct = b.dataset.noteTab === target;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-selected', String(isAct));
        });
        $('#todoPane').hidden = target !== 'todo';
        $('#memoPane').hidden = target !== 'memo';
      });
    });

    $('#todoForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#todoInput');
      const text = input.value.trim();
      if (!text) return;
      state.todos.unshift({ id: uid('td'), text, done: false });
      input.value = '';
      saveState();
      renderTodos();
    });

    $('#todoList').addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('[data-todo-toggle]');
      if (toggleBtn) {
        const t = state.todos.find((item) => item.id === toggleBtn.dataset.todoToggle);
        if (t) {
          t.done = !t.done;
          saveState();
          renderTodos();
        }
        return;
      }
      const delBtn = e.target.closest('[data-todo-del]');
      if (delBtn) {
        const idx = state.todos.findIndex((item) => item.id === delBtn.dataset.todoDel);
        if (idx >= 0) {
          const removed = state.todos.splice(idx, 1)[0];
          saveState();
          renderTodos();
          showToast('已删除提醒', () => {
            state.todos.splice(Math.min(idx, state.todos.length), 0, removed);
            saveState();
            renderTodos();
          });
        }
      }
    });

    $('#copyMemoBtn').addEventListener('click', () => {
      if (!state.memo.trim()) { showToast('备忘录还是空的'); return; }
      copyText(state.memo, '备忘录内容已复制');
    });

    // Pomodoro Controls
    $('#pomoModeTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pomo-mode]');
      if (btn) switchPomodoroMode(btn.dataset.pomoMode);
    });
    $('#pomoToggleBtn').addEventListener('click', togglePomodoro);
    $('#zenPomoToggleBtn').addEventListener('click', togglePomodoro);
    $('#pomoResetBtn').addEventListener('click', resetPomodoro);
    $('#pomoSoundBtn').addEventListener('click', () => {
      state.settings.pomoSound = !state.settings.pomoSound;
      saveState();
      applySettings();
      showToast(state.settings.pomoSound ? '已开启提示音' : '已关闭提示音');
    });

    // Countdown Sheet
    function openCountdownEditor() {
      $('#cdTitleInput').value = state.countdown.title || '';
      $('#cdDateInput').value = state.countdown.date || '';
      openModal('#countdownModal');
      setTimeout(() => $('#cdTitleInput').focus(), 50);
    }
    $('#editCountdownBtn').addEventListener('click', openCountdownEditor);
    $('#countdownBanner').addEventListener('click', openCountdownEditor);

    $('#countdownForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.countdown = {
        title: $('#cdTitleInput').value.trim() || '目标倒数日',
        date: $('#cdDateInput').value,
      };
      saveState();
      updateTimeProgressAndCountdown();
      closeAllModals();
      showToast('倒数日已更新');
    });

    // Settings Sheet Controls
    $('#settingsTabBar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-settings-tab]');
      if (btn) switchSettingsTab(btn.dataset.settingsTab);
    });

    $('#densitySegmented').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-density-opt]');
      if (!btn) return;
      state.settings.density = btn.dataset.densityOpt;
      saveState();
      applySettings();
    });

    $('#nicknameInput').addEventListener('input', (e) => {
      state.settings.nickname = e.target.value.trim();
      saveState();
      updateClockAndDate();
    });

    $('#customBgInput').addEventListener('change', (e) => {
      state.settings.customBg = e.target.value.trim();
      saveState();
      applySettings();
      if (state.settings.customBg) showToast('已应用自定义壁纸');
    });

    $('#clearBgBtn').addEventListener('click', () => {
      state.settings.customBg = '';
      $('#customBgInput').value = '';
      saveState();
      applySettings();
      showToast('已恢复默认背景');
    });

    $('#toggleWidgets').addEventListener('change', (e) => {
      state.settings.showWidgets = e.target.checked;
      saveState();
      applySettings();
    });

    $('#toggleSeconds').addEventListener('change', (e) => {
      state.settings.showSeconds = e.target.checked;
      saveState();
      applySettings();
    });

    $('#toggleNewTab').addEventListener('change', (e) => {
      state.settings.openInNewTab = e.target.checked;
      saveState();
      renderBookmarks();
    });

    // Backup & Import
    $('#exportJsonBtn').addEventListener('click', exportJsonBackup);
    $('#importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) importJsonBackup(file);
      e.target.value = '';
    });
    $('#importHtmlInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) importBrowserHtmlBookmarks(file);
      e.target.value = '';
    });
    $('#resetDataBtn').addEventListener('click', () => {
      if (!window.confirm('确定恢复为初始默认书签和设置吗？')) return;
      state = createDefaultState();
      activeCategory = 'all';
      saveState();
      renderAll();
      closeAllModals();
      showToast('已恢复初始默认设置');
    });

    // Spotlight Events
    const cmdInput = $('#cmdInput');
    cmdInput.addEventListener('input', () => renderSpotlight(cmdInput.value));
    cmdInput.addEventListener('keydown', (e) => {
      if (!cmdItems.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        cmdActiveIndex = (cmdActiveIndex + 1) % cmdItems.length;
        highlightSpotlightItem();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        cmdActiveIndex = cmdActiveIndex <= 0 ? cmdItems.length - 1 : cmdActiveIndex - 1;
        highlightSpotlightItem();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const picked = cmdItems[cmdActiveIndex];
        closeAllModals();
        picked?.run();
      }
    });

    $('#cmdList').addEventListener('click', (e) => {
      const row = e.target.closest('[data-cmd-idx]');
      if (!row) return;
      const picked = cmdItems[Number(row.dataset.cmdIdx)];
      closeAllModals();
      picked?.run();
    });

    // Sheet Dismiss
    $$('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeAllModals));
    $$('.sheet-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeAllModals();
      });
    });

    // Pointer-tracking Liquid Glass specular shimmer on interactive buttons & pills
    const GLASS_SELECTOR = '.nav-btn, .apple-btn, .tag-pill, .tag-add-btn, .seg-item, .search-go-btn, .modal-tag-opt, .circle-add-btn, .sheet-close, .bookmark-add-tile';
    document.addEventListener('pointermove', (e) => {
      const target = e.target.closest(GLASS_SELECTOR);
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      target.style.setProperty('--gx', `${x.toFixed(1)}%`);
      target.style.setProperty('--gy', `${y.toFixed(1)}%`);
    }, { passive: true });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if ($('#cmdPaletteModal').hidden) openSpotlight();
        else closeAllModals();
        return;
      }

      if (e.key === 'Escape') {
        closeContextMenu();
        if (hasOpenModal()) closeAllModals();
        else if (!$('#searchDropdown').hidden) hideSearchDropdown();
        else if (state.settings.zenMode) toggleZenMode();
        return;
      }

      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable;
      if (isTyping || hasOpenModal() || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        $('#searchInput').focus();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openBookmarkModal();
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setTheme(state.settings.theme === 'dark' ? 'light' : 'dark');
      } else if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        toggleZenMode();
      } else if (e.key === ',') {
        e.preventDefault();
        openSettingsModal('general');
      } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        openSettingsModal('shortcuts');
      } else if (/^[1-9]$/.test(e.key)) {
        const tabs = $$('#categoryTabs .tag-pill');
        const target = tabs[Number(e.key) - 1];
        if (target) {
          activeCategory = target.dataset.cat;
          renderBookmarks();
        }
      }
    });
  }

  /* ---------- Boot ---------- */
  function renderAll() {
    applySettings();
    renderSearchEngines();
    renderQuote();
    renderTodos();
    initMemo();
    renderPomodoro();
    updateTimeProgressAndCountdown();
    renderBookmarks();
  }

  function init() {
    bindEvents();
    renderAll();
    setInterval(updateClockAndDate, 1000);
    setInterval(updateTimeProgressAndCountdown, 60000);
  }

  init();
})();
