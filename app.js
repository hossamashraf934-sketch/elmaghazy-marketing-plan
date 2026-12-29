/* ==========================================================================
   المغازي — لوحة متابعة خطة التسويق (٤ أسابيع)
   Vanilla JS Client with Real-Time Online DB Sync & 3D iPhone Flip Transition
   ========================================================================== */

(function () {
  'use strict';
  const FIREBASE_URL = 'https://elmoghazy-84b8e-default-rtdb.europe-west1.firebasedatabase.app';

  const STORAGE_KEY_CACHE = 'elmaghazy_plan_cache_v1';
  const STORAGE_KEY_SYNC = 'elmaghazy_sync_config_v1';
  const STORAGE_KEY_THEME = 'elmaghazy_theme';
  const CLIENT_ID = `cli-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;

  const CATEGORY_LABELS = {
    design: 'تصميم',
    video: 'فيديو',
    ad: 'إعلان ممول',
    reviews: 'آراء عملاء',
    offers: 'عروض ومبيعات',
    strategy: 'تطوير وإدارة',
    catalog: 'كتالوج',
    report: 'تقرير'
  };

  const BRANCH_LABELS = {
    all: 'عام / كل الفروع',
    new_store: 'المحل الجديد',
    sky: 'فرع سكاي',
    blaban: 'فرع بلبن',
    jordan: 'فرع الأردنية'
  };

  const DAY_LABELS = {
    sat: 'السبت',
    sun: 'الأحد',
    mon: 'الإثنين',
    tue: 'الثلاثاء',
    wed: 'الأربعاء',
    thu: 'الخميس'
  };

  const DAY_ORDER = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu'];

  // Application State
  const app = {
    state: null,
    activeTab: 'overview',
    editMode: false,
    statusFilter: 'all', // all | pending | done
    branchFilter: 'all_filter',
    searchQuery: '',
    connectedClients: 1,
    syncStatus: 'connecting', // connecting | synced | saving | offline
    syncConfig: loadSyncConfig(),
    sseSource: null,
    pollTimer: null,
    isTransitioning: false,
    confirmCallback: null
  };

  // DOM References
  const el = {
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    syncBtn: document.getElementById('syncBtn'),
    syncDot: document.getElementById('syncDot'),
    syncText: document.getElementById('syncText'),
    toggleEditModeBtn: document.getElementById('toggleEditModeBtn'),
    editModeLabel: document.getElementById('editModeLabel'),
    editBanner: document.getElementById('editBanner'),
    bannerAddTaskBtn: document.getElementById('bannerAddTaskBtn'),
    exitEditModeBtn: document.getElementById('exitEditModeBtn'),
    tabsBar: document.getElementById('tabsBar'),
    viewContainer: document.getElementById('viewContainer'),
    lastUpdatedLabel: document.getElementById('lastUpdatedLabel'),
    devicesCountLabel: document.getElementById('devicesCountLabel'),
    // 3D Phone Transition
    phoneOverlay: document.getElementById('phoneOverlay'),
    phone3d: document.getElementById('phone3d'),
    phoneTargetTitle: document.getElementById('phoneTargetTitle'),
    phoneTargetSub: document.getElementById('phoneTargetSub'),
    phoneTargetPct: document.getElementById('phoneTargetPct'),
    phoneTargetBudget: document.getElementById('phoneTargetBudget'),
    phoneRingFill: document.getElementById('phoneRingFill'),
    phoneCaption: document.getElementById('phoneCaption'),
    // Task Modal
    taskModal: document.getElementById('taskModal'),
    taskModalTitle: document.getElementById('taskModalTitle'),
    taskForm: document.getElementById('taskForm'),
    taskIdInput: document.getElementById('taskIdInput'),
    taskTitleInput: document.getElementById('taskTitleInput'),
    taskWeekInput: document.getElementById('taskWeekInput'),
    taskDayInput: document.getElementById('taskDayInput'),
    taskCategoryInput: document.getElementById('taskCategoryInput'),
    taskBranchInput: document.getElementById('taskBranchInput'),
    taskNoteInput: document.getElementById('taskNoteInput'),
    // Week Modal
    weekModal: document.getElementById('weekModal'),
    weekForm: document.getElementById('weekForm'),
    weekIdInput: document.getElementById('weekIdInput'),
    weekSubtitleInput: document.getElementById('weekSubtitleInput'),
    weekMinBudgetInput: document.getElementById('weekMinBudgetInput'),
    weekMaxBudgetInput: document.getElementById('weekMaxBudgetInput'),
    weekFocusInput: document.getElementById('weekFocusInput'),
    // Sync Modal
    syncModal: document.getElementById('syncModal'),
    modalSyncStatus: document.getElementById('modalSyncStatus'),
    modalSyncMode: document.getElementById('modalSyncMode'),
    modalSyncVersion: document.getElementById('modalSyncVersion'),
    modalSyncTime: document.getElementById('modalSyncTime'),
    modalSyncDevices: document.getElementById('modalSyncDevices'),
    forceSyncBtn: document.getElementById('forceSyncBtn'),
    syncProviderSelect: document.getElementById('syncProviderSelect'),
    firebaseConfigPanel: document.getElementById('firebaseConfigPanel'),
    firebaseUrlInput: document.getElementById('firebaseUrlInput'),
    firebaseNodeInput: document.getElementById('firebaseNodeInput'),
    supabaseConfigPanel: document.getElementById('supabaseConfigPanel'),
    supabaseUrlInput: document.getElementById('supabaseUrlInput'),
    supabaseKeyInput: document.getElementById('supabaseKeyInput'),
    supabaseTableInput: document.getElementById('supabaseTableInput'),
    copySqlBtn: document.getElementById('copySqlBtn'),
    saveSyncSettingsBtn: document.getElementById('saveSyncSettingsBtn'),
    exportJsonBtn: document.getElementById('exportJsonBtn'),
    importJsonInput: document.getElementById('importJsonInput'),
    resetPlanBtn: document.getElementById('resetPlanBtn'),
    // Confirm Modal
    confirmModal: document.getElementById('confirmModal'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    confirmOkBtn: document.getElementById('confirmOkBtn'),
    confirmCancelBtn: document.getElementById('confirmCancelBtn'),
    // Toasts
    toastContainer: document.getElementById('toastContainer')
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  // ضع رابط Firebase Realtime Database هنا بين علامتي التنصيص

  function loadSyncConfig() {
    // الإعدادات ثابتة في الكود عشان كل الأجهزة تستخدم نفس قاعدة البيانات
    return {
      provider: 'firebase',
      firebaseUrl: FIREBASE_URL,
      firebaseNode: 'elmaghazy_marketing_plan',
      supabaseUrl: '',
      supabaseKey: '',
      supabaseTable: 'marketing_plans'
    };
  }

  function saveSyncConfig() {
    try {
      localStorage.setItem(STORAGE_KEY_SYNC, JSON.stringify(app.syncConfig));
    } catch {}
  }

  function cacheStateLocally(state) {
    try {
      localStorage.setItem(STORAGE_KEY_CACHE, JSON.stringify(state));
    } catch {}
  }

  function loadCachedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CACHE);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function formatBudget(week) {
    const min = formatNumber(week.minBudget);
    const max = formatNumber(week.maxBudget);
    const cur = week.currency || 'ج.م';
    return min === max ? `${min} ${cur}` : `${min} - ${max} ${cur}`;
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      return d.toLocaleString('ar-EG', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '—';
    }
  }

  function getWeekStats(week) {
    const total = week.tasks.length;
    const done = week.tasks.filter((t) => t.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, remaining: total - done, pct };
  }

  function getMonthStats(state) {
    if (!state || !Array.isArray(state.weeks)) {
      return { total: 0, done: 0, remaining: 0, pct: 0, minBudget: 0, maxBudget: 0 };
    }
    let total = 0;
    let done = 0;
    let minBudget = 0;
    let maxBudget = 0;
    for (const w of state.weeks) {
      total += w.tasks.length;
      done += w.tasks.filter((t) => t.done).length;
      minBudget += Number(w.minBudget) || 0;
      maxBudget += Number(w.maxBudget) || 0;
    }
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, remaining: total - done, pct, minBudget, maxBudget };
  }

  function findTaskById(taskId) {
    for (const w of app.state.weeks) {
      const idx = w.tasks.findIndex((t) => t.id === taskId);
      if (idx !== -1) return { week: w, task: w.tasks[idx], index: idx };
    }
    return null;
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  function setSyncStatus(status, customLabel) {
    app.syncStatus = status;
    el.syncBtn.classList.remove('synced', 'saving', 'offline');
    if (status === 'synced') {
      el.syncBtn.classList.add('synced');
      el.syncText.textContent = customLabel || 'متصل ومُزامَن';
    } else if (status === 'saving') {
      el.syncBtn.classList.add('saving');
      el.syncText.textContent = customLabel || 'جاري الحفظ...';
    } else if (status === 'offline') {
      el.syncBtn.classList.add('offline');
      el.syncText.textContent = customLabel || 'محفوظ محلياً';
    } else {
      el.syncText.textContent = customLabel || 'جاري الاتصال...';
    }
    updateSyncModalInfo();
  }

  function updateSyncModalInfo() {
    const modeNames = {
      server: 'السيرفر الأونلاين المدمج (SSE لحظي)',
      firebase: 'Firebase Realtime Database',
      supabase: 'Supabase PostgreSQL'
    };
    const statusLabels = {
      synced: 'متصل بقاعدة البيانات الأونلاين ✓',
      saving: 'جاري رفع التغييرات...',
      offline: 'غير متصل — التغييرات محفوظة مؤقتاً على الجهاز',
      connecting: 'جاري الاتصال بقاعدة البيانات...'
    };
    if (el.modalSyncStatus) el.modalSyncStatus.textContent = statusLabels[app.syncStatus] || '—';
    if (el.modalSyncMode) el.modalSyncMode.textContent = modeNames[app.syncConfig.provider] || 'السيرفر المدمج';
    if (el.modalSyncVersion) el.modalSyncVersion.textContent = app.state ? `v${app.state.version || 1}` : '—';
    if (el.modalSyncTime) el.modalSyncTime.textContent = app.state ? formatDateTime(app.state.updatedAt) : '—';
    if (el.modalSyncDevices) el.modalSyncDevices.textContent = formatNumber(Math.max(1, app.connectedClients));
    if (el.lastUpdatedLabel) el.lastUpdatedLabel.textContent = `آخر تحديث: ${app.state ? formatDateTime(app.state.updatedAt) : '—'}`;
    if (el.devicesCountLabel) el.devicesCountLabel.textContent = `الأجهزة المتصلة: ${formatNumber(Math.max(1, app.connectedClients))}`;
  }

  /* ------------------------------------------------------------------------
     Online Database Providers (Built-in Server / Firebase / Supabase)
     ------------------------------------------------------------------------ */
  function getFirebaseEndpoint() {
    const base = (app.syncConfig.firebaseUrl || '').trim().replace(/\/+$/, '');
    const node = (app.syncConfig.firebaseNode || 'elmaghazy_marketing_plan').trim().replace(/^\/+|\/+$/g, '');
    return `${base}/${node}.json`;
  }

  function getSupabaseHeaders() {
    const key = (app.syncConfig.supabaseKey || '').trim();
    return {
      'Content-Type': 'application/json',
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: 'resolution=merge-duplicates,return=representation'
    };
  }

  function getSupabaseEndpoint() {
    const base = (app.syncConfig.supabaseUrl || '').trim().replace(/\/+$/, '');
    const table = (app.syncConfig.supabaseTable || 'marketing_plans').trim();
    return `${base}/rest/v1/${encodeURIComponent(table)}`;
  }

  async function fetchRemoteState() {
    const provider = app.syncConfig.provider;
    if (provider === 'firebase') {
      if (!app.syncConfig.firebaseUrl) throw new Error('يرجى إدخال رابط Firebase');
      const res = await fetchWithTimeout(getFirebaseEndpoint(), { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.weeks)) return null;
      // Firebase بيحذف القوائم الفاضية، فنرجّعها عشان الأسبوع الفاضي مايعملش خطأ
      data.weeks.forEach((w) => { w.tasks = w.tasks || []; });
      return data;
    }

    if (provider === 'supabase') {
      if (!app.syncConfig.supabaseUrl || !app.syncConfig.supabaseKey) {
        throw new Error('يرجى إدخال بيانات Supabase');
      }
      const res = await fetch(`${getSupabaseEndpoint()}?id=eq.elmaghazy_main&select=data`, {
        headers: getSupabaseHeaders(),
        cache: 'no-store'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      return rows?.[0]?.data?.weeks ? rows[0].data : null;
    }

    // Default: Built-in Server API
    const res = await fetch('/api/state', {
      cache: 'no-store',
      headers: { 'X-Client-Id': CLIENT_ID }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    if (typeof payload.connectedClients === 'number') {
      app.connectedClients = payload.connectedClients;
    }
    return payload.state;
  }

  async function pushFullState(state) {
    const provider = app.syncConfig.provider;
    state.updatedAt = new Date().toISOString();
    state.version = (Number(state.version) || 0) + 1;
    cacheStateLocally(state);

    if (provider === 'firebase') {
      const res = await fetch(getFirebaseEndpoint(), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return state;
    }

    if (provider === 'supabase') {
      const res = await fetch(getSupabaseEndpoint(), {
        method: 'POST',
        headers: getSupabaseHeaders(),
        body: JSON.stringify({
          id: 'elmaghazy_main',
          data: state,
          updated_at: state.updatedAt
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return state;
    }

    // Default: Built-in Server API
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Id': CLIENT_ID
      },
      body: JSON.stringify({ state })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    return payload.state || state;
  }

  async function apiRequest(path, method, body) {
    if (app.syncConfig.provider !== 'server') {
      // نحفظ التعديل في طابور، ونطبقه على أحدث نسخة أونلاين
      saveQueue([...loadQueue(), { path, method, body }]);
      return flushQueue();
    }
    const res = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Id': CLIENT_ID
      },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    if (payload.state) {
      app.state = payload.state;
      cacheStateLocally(app.state);
    }
    return payload;
  }

  function disconnectRealtime() {
    if (app.sseSource) {
      app.sseSource.close();
      app.sseSource = null;
    }
    if (app.pollTimer) {
      clearInterval(app.pollTimer);
      app.pollTimer = null;
    }
  }

  function connectRealtime() {
    disconnectRealtime();
    if (app.syncConfig.provider === 'server' && typeof EventSource !== 'undefined') {
      try {
        const es = new EventSource('/api/events');
        app.sseSource = es;

        es.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (typeof msg.connectedClients === 'number') {
              app.connectedClients = msg.connectedClients;
            }
            if (msg.type === 'state_update' && msg.state) {
              if (msg.originClientId === CLIENT_ID) {
                updateSyncModalInfo();
                return;
              }
              app.state = msg.state;
              cacheStateLocally(app.state);
              setSyncStatus('synced');
              renderAll();
              showToast('تم تحديث البيانات من جهاز آخر');
            } else if (msg.type === 'presence') {
              updateSyncModalInfo();
            }
          } catch {}
        };

        es.onopen = () => {
          setSyncStatus('synced');
        };

        es.onerror = () => {
          // Will auto-reconnect; mark softly
          setSyncStatus('offline', 'إعادة الاتصال...');
        };
      } catch {}
    } else {
      // Cloud DB polling every 4 seconds for Firebase / Supabase live sync
      app.pollTimer = setInterval(async () => {
        if (app.syncStatus === 'saving' || document.hidden) return;
        try {
          const remote = await fetchRemoteState();
          if (remote && Number(remote.version) > Number(app.state?.version || 0)) {
            app.state = remote;
            cacheStateLocally(remote);
            setSyncStatus('synced');
            renderAll();
            showToast('تمت مزامنة تحديث جديد من جهاز آخر');
          }
        } catch {}
      }, 4000);
    }
  }

  const QUEUE_KEY = 'elmaghazy_pending_ops';
  let memoryQueue = [];
  let syncChain = Promise.resolve();
  let pulling = false;

  function loadQueue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY)) || []; } catch { return memoryQueue; }
  }

  function saveQueue(queue) {
    memoryQueue = queue;
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(queue)); } catch {}
  }

  function fetchWithTimeout(url, options = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(timer));
  }

  function normalizeState(data) {
    if (!data || !Array.isArray(data.weeks)) return null;
    data.weeks.forEach((w) => { w.tasks = w.tasks || []; });
    return data;
  }

  function applyOp(state, { path, method, body }) {
    const [, , kind, rawId] = path.split('/');
    const id = decodeURIComponent(rawId || '');
    if (kind === 'weeks') {
      const week = state.weeks.find((w) => w.id === id);
      if (!week) return;
      if (method === 'PATCH') Object.assign(week, body);
      else if (!week.tasks.some((t) => t.id === body.id)) {
        const { weekId, ...task } = body;
        week.tasks.push({ ...task, done: false });
      }
      return;
    }
    const source = state.weeks.find((w) => w.tasks.some((t) => t.id === id));
    if (!source) return;
    const index = source.tasks.findIndex((t) => t.id === id);
    if (method === 'DELETE') { source.tasks.splice(index, 1); return; }
    const { weekId, id: ignored, ...changes } = body;
    const task = Object.assign(source.tasks[index], changes);
    const target = weekId && state.weeks.find((w) => w.id === weekId);
    if (target && target !== source) {
      source.tasks.splice(index, 1);
      target.tasks.push(task);
    }
  }

  function flushQueue() {
    syncChain = syncChain.catch(() => {}).then(async () => {
      for (let attempt = 0; attempt < 5; attempt++) {
        const ops = loadQueue();
        if (!ops.length) return;
        const res = await fetchWithTimeout(getFirebaseEndpoint(), {
          cache: 'no-store',
          headers: { 'X-Firebase-ETag': 'true' }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const etag = res.headers.get('ETag');
        const state = normalizeState(await res.json()) || JSON.parse(JSON.stringify(app.state));
        ops.forEach((op) => applyOp(state, op));
        state.version = (Number(state.version) || 0) + 1;
        state.updatedAt = new Date().toISOString();
        const headers = { 'Content-Type': 'application/json' };
        if (etag) headers['if-match'] = etag;
        const put = await fetchWithTimeout(getFirebaseEndpoint(), {
          method: 'PUT', headers, body: JSON.stringify(state)
        });
        if (put.status === 412) continue; // جهاز تاني حفظ في نفس اللحظة
        if (!put.ok) throw new Error(`HTTP ${put.status}`);
        saveQueue(loadQueue().slice(ops.length));
        loadQueue().forEach((op) => applyOp(state, op));
        app.state = state;
        cacheStateLocally(state);
        renderAll();
      }
      if (loadQueue().length) throw new Error('conflict');
    });
    return syncChain;
  }

  async function pullState() {
    if (pulling) return;
    pulling = true;
    try {
      if (loadQueue().length) await flushQueue();
      const remote = await fetchRemoteState();
      if (loadQueue().length) return;
      if (!remote) {
        // القاعدة فاضية فعلاً (مش خطأ اتصال)
        await pushFullState(app.state);
      } else if (JSON.stringify(remote) !== JSON.stringify(app.state)) {
        app.state = remote;
        cacheStateLocally(remote);
        renderAll();
      }
      setSyncStatus('synced');
    } catch (err) {
      console.warn('[Sync]', err);
      setSyncStatus('offline', 'غير متصل — بنحاول تاني');
    } finally {
      pulling = false;
    }
  }

  async function initialSync() {
    setSyncStatus('connecting');
    app.state = loadCachedState();
    if (!app.state) {
      // للعرض فقط لحد ما البيانات الأونلاين توصل
      try {
        const res = await fetchWithTimeout('./default-plan.json', { cache: 'no-store' });
        if (res.ok) app.state = await res.json();
      } catch {}
    }
    if (app.state) renderAll();
    disconnectRealtime();
    app.pollTimer = setInterval(() => { if (!document.hidden) pullState(); }, 3000);
    await pullState();
  }

  ['focus', 'online', 'pageshow'].forEach((name) => window.addEventListener(name, () => pullState()));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pullState(); });

  /* ------------------------------------------------------------------------
     3D iPhone 360° Flip Transition
     ------------------------------------------------------------------------ */
  function getTransitionMeta(tabId) {
    if (tabId === 'overview') {
      const ms = getMonthStats(app.state);
      return {
        title: 'نظرة عامة',
        sub: 'ملخص خطة ٤ أسابيع كاملة',
        pct: ms.pct,
        budget: `${formatNumber(ms.minBudget)} - ${formatNumber(ms.maxBudget)} ج.م`,
        caption: 'عرض ملخص الشهر بالكامل'
      };
    }
    const week = app.state?.weeks.find((w) => w.id === tabId);
    if (!week) {
      return { title: 'المغازي', sub: '', pct: 0, budget: '', caption: '' };
    }
    const ws = getWeekStats(week);
    return {
      title: week.title,
      sub: week.subtitle || '',
      pct: ws.pct,
      budget: `الميزانية: ${formatBudget(week)}`,
      caption: `فتح خطة ${week.title} (السبت إلى الخميس)`
    };
  }

  function switchTabWithPhoneFlip(tabId, skipAnimation = false) {
    if (!app.state) return;
    if (tabId === app.activeTab && !skipAnimation) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (skipAnimation || prefersReduced || app.isTransitioning) {
      app.activeTab = tabId;
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    app.isTransitioning = true;
    const meta = getTransitionMeta(tabId);

    el.phoneTargetTitle.textContent = meta.title;
    el.phoneTargetSub.textContent = meta.sub;
    el.phoneTargetPct.textContent = `${meta.pct}%`;
    el.phoneTargetBudget.textContent = meta.budget;
    el.phoneCaption.textContent = meta.caption;

    const circumference = 2 * Math.PI * 50;
    el.phoneRingFill.style.strokeDashoffset = String(circumference * (1 - meta.pct / 100));

    // Restart CSS keyframe cleanly
    el.phoneOverlay.classList.remove('animating');
    el.phoneOverlay.classList.add('active');
    el.phoneOverlay.setAttribute('aria-hidden', 'false');
    void el.phone3d.offsetWidth;
    el.phoneOverlay.classList.add('animating');

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      app.activeTab = tabId;
      renderAll();
      el.phoneOverlay.classList.remove('animating', 'active');
      el.phoneOverlay.setAttribute('aria-hidden', 'true');
      app.isTransitioning = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Switch DOM content at the back-face peak so it feels seamless on reveal
    const swapTimer = setTimeout(() => {
      app.activeTab = tabId;
      renderAll();
    }, 640);

    const endTimer = setTimeout(finish, 1180);

    // Click overlay to skip immediately
    const skipHandler = () => {
      clearTimeout(swapTimer);
      clearTimeout(endTimer);
      el.phoneOverlay.removeEventListener('click', skipHandler);
      finish();
    };
    el.phoneOverlay.addEventListener('click', skipHandler, { once: true });
  }

  /* ------------------------------------------------------------------------
     Rendering Functions
     ------------------------------------------------------------------------ */
  function renderTabs() {
    if (!app.state) return;
    const monthStats = getMonthStats(app.state);
    const pctMap = { overview: monthStats.pct };
    for (const w of app.state.weeks) {
      pctMap[w.id] = getWeekStats(w).pct;
    }

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const id = btn.dataset.tab;
      const isActive = id === app.activeTab;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
      const pctEl = document.getElementById(`tabPct-${id}`);
      if (pctEl) pctEl.textContent = `${pctMap[id] ?? 0}%`;
    });

    // Keep active tab centered on mobile horizontal strip
    const activeBtn = document.querySelector('.tab-btn.active');
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  function renderEditModeUI() {
    el.toggleEditModeBtn.classList.toggle('active', app.editMode);
    el.toggleEditModeBtn.setAttribute('aria-pressed', String(app.editMode));
    el.editModeLabel.textContent = app.editMode ? 'إنهاء التعديل' : 'تعديل المهام';
    el.editBanner.hidden = !app.editMode;
  }

  function renderOverview() {
    const ms = getMonthStats(app.state);
    const r = 74;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - ms.pct / 100);
    const maxWeekBudget = Math.max(...app.state.weeks.map((w) => Number(w.maxBudget) || 0), 1);

    // Category aggregation across all 4 weeks
    const catTotals = {};
    for (const w of app.state.weeks) {
      for (const t of w.tasks) {
        if (!catTotals[t.category]) catTotals[t.category] = { total: 0, done: 0 };
        catTotals[t.category].total += 1;
        if (t.done) catTotals[t.category].done += 1;
      }
    }

    const weekCardsHtml = app.state.weeks
      .map((week) => {
        const ws = getWeekStats(week);
        return `
          <button type="button" class="week-card" data-open-week="${escapeHtml(week.id)}">
            <div class="week-card-top">
              <span class="week-num-pill">${escapeHtml(week.title)}</span>
              <span class="week-pct-big">${ws.pct}%</span>
            </div>
            <h3 class="week-card-title">${escapeHtml(week.subtitle)}</h3>
            <p class="week-card-sub">${escapeHtml(week.focus)}</p>
            <div class="progress-bar">
              <div class="progress-bar-fill" style="width:${ws.pct}%"></div>
            </div>
            <div class="week-card-meta">
              <span>${ws.done} / ${ws.total} مهمة</span>
              <span class="budget-chip">${escapeHtml(formatBudget(week))}</span>
            </div>
          </button>
        `;
      })
      .join('');

    const budgetRowsHtml = app.state.weeks
      .map((week) => {
        const pctWidth = Math.round(((Number(week.maxBudget) || 0) / maxWeekBudget) * 100);
        return `
          <div class="budget-row">
            <span class="budget-row-label">${escapeHtml(week.title)}</span>
            <div class="budget-row-track">
              <div class="budget-row-fill" style="width:${pctWidth}%"></div>
            </div>
            <span class="budget-row-val">${escapeHtml(formatBudget(week))}</span>
          </div>
        `;
      })
      .join('');

    const catCardsHtml = Object.keys(CATEGORY_LABELS)
      .filter((cat) => catTotals[cat])
      .map((cat) => {
        const c = catTotals[cat];
        const cp = c.total ? Math.round((c.done / c.total) * 100) : 0;
        return `
          <div class="cat-stat">
            <div class="cat-stat-head">
              <span>${CATEGORY_LABELS[cat]}</span>
              <span class="cat-stat-count">${c.done}/${c.total}</span>
            </div>
            <div class="progress-bar" style="height:6px;">
              <div class="progress-bar-fill" style="width:${cp}%"></div>
            </div>
          </div>
        `;
      })
      .join('');

    el.viewContainer.innerHTML = `
      <div class="hero-card">
        <div>
          <div class="hero-kicker">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>
            <span>${escapeHtml(app.state.brand?.name || 'المغازي')} • ${escapeHtml(app.state.brand?.planTitle || 'خطة التسويق — ٤ أسابيع')}</span>
          </div>
          <h1 class="hero-title">لوحة متابعة خطة التسويق الشهرية</h1>
          <p class="hero-desc">تابع تنفيذ المهام اليومية من السبت للخميس عبر الفروع (المحل الجديد، سكاي، بلبن، الأردنية)، مع حفظ ومزامنة فورية أونلاين تظهر على كل الأجهزة.</p>
          <div class="hero-stats">
            <div class="hero-stat">
              <div class="hero-stat-label">إجمالي الميزانية الشهرية</div>
              <div class="hero-stat-value yellow">${formatNumber(ms.minBudget)} - ${formatNumber(ms.maxBudget)} ج.م</div>
            </div>
            <div class="hero-stat">
              <div class="hero-stat-label">المهام المكتملة</div>
              <div class="hero-stat-value">${ms.done} من ${ms.total}</div>
            </div>
            <div class="hero-stat">
              <div class="hero-stat-label">المهام المتبقية</div>
              <div class="hero-stat-value">${ms.remaining} مهمة</div>
            </div>
          </div>
        </div>

        <div class="gauge-box" aria-label="نسبة إنجاز الشهر ${ms.pct}%">
          <svg viewBox="0 0 180 180" class="gauge-svg">
            <circle cx="90" cy="90" r="${r}" class="gauge-track"/>
            <circle cx="90" cy="90" r="${r}" class="gauge-fill" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"/>
          </svg>
          <div class="gauge-center">
            <div class="gauge-pct">${ms.pct}%</div>
            <div class="gauge-label">إنجاز الشهر</div>
            <div class="gauge-sub">${ms.done} / ${ms.total}</div>
          </div>
        </div>
      </div>

      <div class="section-heading">
        <div>
          <h2>تفاصيل الأسابيع الأربعة</h2>
          <p>اضغط على أي أسبوع للدخول إلى جدول الأيام والمهام</p>
        </div>
      </div>

      <div class="weeks-grid">${weekCardsHtml}</div>

      <div class="analytics-grid">
        <div class="panel-card">
          <h3>توزيع الميزانية على الأسابيع</h3>
          <p class="panel-sub">مقارنة الحد الأعلى لميزانية الإعلانات والمحتوى في كل أسبوع</p>
          <div class="budget-bars">${budgetRowsHtml}</div>
        </div>

        <div class="panel-card">
          <h3>التقدم حسب نوع النشاط</h3>
          <p class="panel-sub">متابعة نسبة تنفيذ التصميمات، الفيديوهات، الحملات، والتقارير</p>
          <div class="cat-summary-grid">${catCardsHtml}</div>
        </div>
      </div>
    `;

    el.viewContainer.querySelectorAll('[data-open-week]').forEach((card) => {
      card.addEventListener('click', () => switchTabWithPhoneFlip(card.dataset.openWeek));
    });
  }

  function renderWeekView(weekId) {
    const week = app.state.weeks.find((w) => w.id === weekId);
    if (!week) {
      app.activeTab = 'overview';
      return renderOverview();
    }

    const ws = getWeekStats(week);
    const q = app.searchQuery.trim().toLowerCase();

    const matchesFilters = (task) => {
      if (app.statusFilter === 'pending' && task.done) return false;
      if (app.statusFilter === 'done' && !task.done) return false;
      if (app.branchFilter !== 'all_filter' && task.branch !== app.branchFilter) return false;
      if (q) {
        const hay = `${task.title} ${task.note || ''} ${CATEGORY_LABELS[task.category] || ''} ${BRANCH_LABELS[task.branch] || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };

    const daysHtml = DAY_ORDER.map((dayId) => {
      const allDayTasks = week.tasks.filter((t) => t.day === dayId);
      const visibleTasks = allDayTasks.filter(matchesFilters);
      const dayDone = allDayTasks.filter((t) => t.done).length;
      const dayComplete = allDayTasks.length > 0 && dayDone === allDayTasks.length;

      const tasksHtml = visibleTasks.length
        ? visibleTasks
            .map((t) => {
              const catLabel = CATEGORY_LABELS[t.category] || 'مهمة';
              const branchBadge =
                t.branch && t.branch !== 'all'
                  ? `<span class="tag tag-branch">${escapeHtml(BRANCH_LABELS[t.branch] || '')}</span>`
                  : '';
              const actionsHtml = app.editMode
                ? `
                  <div class="task-actions">
                    <button type="button" class="task-action-btn" data-edit-task="${escapeHtml(t.id)}" title="تعديل المهمة" aria-label="تعديل المهمة">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                    </button>
                    <button type="button" class="task-action-btn delete" data-delete-task="${escapeHtml(t.id)}" title="حذف المهمة" aria-label="حذف المهمة">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                  </div>
                `
                : '';

              return `
                <article class="task-item ${t.done ? 'done' : ''}" data-task-id="${escapeHtml(t.id)}">
                  <button type="button" class="task-check" data-toggle-task="${escapeHtml(t.id)}" aria-label="${t.done ? 'إلغاء تحديد كمكتملة' : 'تحديد كمكتملة'}" aria-pressed="${Boolean(t.done)}">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>
                  </button>
                  <div class="task-content" data-toggle-task="${escapeHtml(t.id)}">
                    <div class="task-title">${escapeHtml(t.title)}</div>
                    ${t.note ? `<div class="task-note">${escapeHtml(t.note)}</div>` : ''}
                    <div class="task-tags">
                      <span class="tag tag-cat">${escapeHtml(catLabel)}</span>
                      ${branchBadge}
                    </div>
                  </div>
                  ${actionsHtml}
                </article>
              `;
            })
            .join('')
        : `<div class="empty-day">${allDayTasks.length ? 'لا توجد مهام مطابقة للفلتر في هذا اليوم' : 'لا توجد مهام مضافة لهذا اليوم بعد'}</div>`;

      return `
        <section class="day-card ${dayComplete ? 'day-complete' : ''}">
          <div class="day-header">
            <div class="day-title-wrap">
              <span class="day-dot"></span>
              <h3 class="day-name">${DAY_LABELS[dayId]}</h3>
              <span class="day-count">${dayDone} / ${allDayTasks.length}</span>
            </div>
            ${
              app.editMode
                ? `<button type="button" class="day-add-btn" data-add-day="${dayId}">+ إضافة</button>`
                : ''
            }
          </div>
          <div class="tasks-list">${tasksHtml}</div>
        </section>
      `;
    }).join('');

    el.viewContainer.innerHTML = `
      <div class="week-hero">
        <div class="week-hero-top">
          <div>
            <div class="week-hero-title-row">
              <h1>${escapeHtml(week.title)}</h1>
              <span class="week-budget-badge">الميزانية: ${escapeHtml(formatBudget(week))}</span>
              ${
                app.editMode
                  ? `<button type="button" class="btn btn-secondary btn-sm" id="editWeekMetaBtn">تعديل الميزانية</button>`
                  : ''
              }
            </div>
            <p class="week-hero-sub">${escapeHtml(week.subtitle)}</p>
            <p class="week-hero-focus">${escapeHtml(week.focus)}</p>
          </div>
          <div class="week-hero-pct-box">
            <div class="week-hero-pct">${ws.pct}%</div>
            <div class="week-hero-counts">${ws.done} مكتملة • ${ws.remaining} متبقية</div>
          </div>
        </div>
        <div class="week-progress-wrap">
          <div class="progress-bar" style="flex:1;">
            <div class="progress-bar-fill" style="width:${ws.pct}%"></div>
          </div>
        </div>
      </div>

      <div class="toolbar">
        <div class="filter-pills" role="group" aria-label="تصفية المهام">
          <button type="button" class="filter-pill ${app.statusFilter === 'all' ? 'active' : ''}" data-filter-status="all">الكل (${ws.total})</button>
          <button type="button" class="filter-pill ${app.statusFilter === 'pending' ? 'active' : ''}" data-filter-status="pending">المتبقية (${ws.remaining})</button>
          <button type="button" class="filter-pill ${app.statusFilter === 'done' ? 'active' : ''}" data-filter-status="done">المكتملة (${ws.done})</button>
        </div>
        <div class="toolbar-right">
          <select class="search-input" id="branchFilterSelect" style="min-width:160px;" aria-label="تصفية حسب الفرع">
            <option value="all_filter" ${app.branchFilter === 'all_filter' ? 'selected' : ''}>كل الفروع</option>
            <option value="new_store" ${app.branchFilter === 'new_store' ? 'selected' : ''}>المحل الجديد</option>
            <option value="sky" ${app.branchFilter === 'sky' ? 'selected' : ''}>فرع سكاي</option>
            <option value="blaban" ${app.branchFilter === 'blaban' ? 'selected' : ''}>فرع بلبن</option>
            <option value="jordan" ${app.branchFilter === 'jordan' ? 'selected' : ''}>فرع الأردنية</option>
            <option value="all" ${app.branchFilter === 'all' ? 'selected' : ''}>مهام عامة</option>
          </select>
          <input type="search" class="search-input" id="weekSearchInput" value="${escapeHtml(app.searchQuery)}" placeholder="ابحث داخل مهام الأسبوع..." />
          ${
            app.editMode
              ? `<button type="button" class="btn btn-primary btn-sm" id="weekAddTaskBtn">+ مهمة جديدة</button>`
              : ''
          }
        </div>
      </div>

      <div class="days-grid">${daysHtml}</div>
    `;

    // Wire week view events
    el.viewContainer.querySelectorAll('[data-toggle-task]').forEach((node) => {
      node.addEventListener('click', () => toggleTaskDone(node.dataset.toggleTask));
    });

    el.viewContainer.querySelectorAll('[data-edit-task]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openTaskModal({ taskId: btn.dataset.editTask });
      });
    });

    el.viewContainer.querySelectorAll('[data-delete-task]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        confirmDeleteTask(btn.dataset.deleteTask);
      });
    });

    el.viewContainer.querySelectorAll('[data-add-day]').forEach((btn) => {
      btn.addEventListener('click', () => openTaskModal({ weekId: week.id, day: btn.dataset.addDay }));
    });

    el.viewContainer.querySelectorAll('[data-filter-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.statusFilter = btn.dataset.filterStatus;
        renderWeekView(week.id);
      });
    });

    document.getElementById('branchFilterSelect')?.addEventListener('change', (e) => {
      app.branchFilter = e.target.value;
      renderWeekView(week.id);
    });

    const searchInput = document.getElementById('weekSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        app.searchQuery = e.target.value;
        renderWeekView(week.id);
        const restored = document.getElementById('weekSearchInput');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(pos, pos);
        }
      });
    }

    document.getElementById('editWeekMetaBtn')?.addEventListener('click', () => openWeekModal(week.id));
    document.getElementById('weekAddTaskBtn')?.addEventListener('click', () => openTaskModal({ weekId: week.id }));
  }

  function renderAll() {
    if (!app.state) return;
    renderEditModeUI();
    renderTabs();
    updateSyncModalInfo();

    if (app.activeTab === 'overview') {
      renderOverview();
    } else {
      renderWeekView(app.activeTab);
    }
  }

  /* ------------------------------------------------------------------------
     Mutations (Optimistic UI + Instant Online DB Save)
     ------------------------------------------------------------------------ */
  async function toggleTaskDone(taskId) {
    const found = findTaskById(taskId);
    if (!found) return;
    const prev = found.task.done;
    found.task.done = !prev;
    cacheStateLocally(app.state);
    renderAll();
    setSyncStatus('saving');

    try {
      await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, 'PATCH', {
        done: found.task.done
      });
      setSyncStatus('synced');
      renderTabs();
      updateSyncModalInfo();
    } catch {
      setSyncStatus('offline');
      showToast('تم الحفظ محلياً — سيتم التزامن عند عودة الاتصال', 'error');
    }
  }

  function openTaskModal({ taskId = null, weekId = null, day = 'sat' } = {}) {
    if (taskId) {
      const found = findTaskById(taskId);
      if (!found) return;
      el.taskModalTitle.textContent = 'تعديل المهمة';
      el.taskIdInput.value = found.task.id;
      el.taskTitleInput.value = found.task.title;
      el.taskWeekInput.value = found.week.id;
      el.taskDayInput.value = found.task.day;
      el.taskCategoryInput.value = found.task.category || 'strategy';
      el.taskBranchInput.value = found.task.branch || 'all';
      el.taskNoteInput.value = found.task.note || '';
    } else {
      el.taskModalTitle.textContent = 'إضافة مهمة جديدة';
      el.taskIdInput.value = '';
      el.taskTitleInput.value = '';
      el.taskWeekInput.value = weekId || (app.activeTab !== 'overview' ? app.activeTab : 'w1');
      el.taskDayInput.value = day || 'sat';
      el.taskCategoryInput.value = 'video';
      el.taskBranchInput.value = 'all';
      el.taskNoteInput.value = '';
    }
    el.taskModal.hidden = false;
    setTimeout(() => el.taskTitleInput.focus(), 60);
  }

  async function handleTaskFormSubmit(e) {
    e.preventDefault();
    const id = el.taskIdInput.value.trim();
    const title = el.taskTitleInput.value.trim();
    if (!title) return;

    const payload = {
      title,
      weekId: el.taskWeekInput.value,
      day: el.taskDayInput.value,
      category: el.taskCategoryInput.value,
      branch: el.taskBranchInput.value,
      note: el.taskNoteInput.value.trim()
    };

    closeModal('taskModal');
    setSyncStatus('saving');

    try {
      if (id) {
        const found = findTaskById(id);
        if (!found) return;
        const { week: sourceWeek, task, index } = found;
        task.title = payload.title;
        task.day = payload.day;
        task.category = payload.category;
        task.branch = payload.branch;
        task.note = payload.note;

        if (payload.weekId !== sourceWeek.id) {
          const targetWeek = app.state.weeks.find((w) => w.id === payload.weekId);
          if (targetWeek) {
            sourceWeek.tasks.splice(index, 1);
            targetWeek.tasks.push(task);
          }
        }
        cacheStateLocally(app.state);
        renderAll();
        await apiRequest(`/api/tasks/${encodeURIComponent(id)}`, 'PATCH', payload);
        showToast('تم تعديل المهمة وحفظها أونلاين');
      } else {
        const targetWeek = app.state.weeks.find((w) => w.id === payload.weekId);
        if (!targetWeek) return;
        const tempId = `${payload.weekId}-${Date.now().toString(36)}`;
        targetWeek.tasks.push({
          id: tempId,
          day: payload.day,
          title: payload.title,
          category: payload.category,
          branch: payload.branch,
          note: payload.note,
          done: false
        });
        cacheStateLocally(app.state);
        renderAll();
        await apiRequest(`/api/weeks/${encodeURIComponent(payload.weekId)}/tasks`, 'POST', { ...payload, id: tempId });
        showToast('تمت إضافة المهمة وحفظها أونلاين');
      }
      setSyncStatus('synced');
      renderAll();
    } catch {
      setSyncStatus('offline');
      showToast('تم الحفظ محلياً مؤقتاً', 'error');
    }
  }

  function confirmDeleteTask(taskId) {
    const found = findTaskById(taskId);
    if (!found) return;
    openConfirm(
      'حذف المهمة',
      `هل تريد حذف المهمة: "${found.task.title}"؟ سيتم حذفها من جميع الأجهزة المتصلة.`,
      async () => {
        found.week.tasks.splice(found.index, 1);
        cacheStateLocally(app.state);
        renderAll();
        setSyncStatus('saving');
        try {
          await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, 'DELETE');
          setSyncStatus('synced');
          showToast('تم حذف المهمة بنجاح');
          renderAll();
        } catch {
          setSyncStatus('offline');
          showToast('تعذر المزامنة الآن — محفوظة محلياً', 'error');
        }
      }
    );
  }

  function openWeekModal(weekId) {
    const week = app.state.weeks.find((w) => w.id === weekId);
    if (!week) return;
    el.weekIdInput.value = week.id;
    el.weekSubtitleInput.value = week.subtitle || '';
    el.weekMinBudgetInput.value = week.minBudget ?? 0;
    el.weekMaxBudgetInput.value = week.maxBudget ?? 0;
    el.weekFocusInput.value = week.focus || '';
    el.weekModal.hidden = false;
  }

  async function handleWeekFormSubmit(e) {
    e.preventDefault();
    const weekId = el.weekIdInput.value;
    const week = app.state.weeks.find((w) => w.id === weekId);
    if (!week) return;

    const minB = Math.max(0, Number(el.weekMinBudgetInput.value) || 0);
    const maxB = Math.max(minB, Number(el.weekMaxBudgetInput.value) || minB);

    const payload = {
      subtitle: el.weekSubtitleInput.value.trim(),
      minBudget: minB,
      maxBudget: maxB,
      focus: el.weekFocusInput.value.trim()
    };

    Object.assign(week, payload);
    closeModal('weekModal');
    cacheStateLocally(app.state);
    renderAll();
    setSyncStatus('saving');

    try {
      await apiRequest(`/api/weeks/${encodeURIComponent(weekId)}`, 'PATCH', payload);
      setSyncStatus('synced');
      showToast('تم تحديث بيانات وميزانية الأسبوع');
      renderAll();
    } catch {
      setSyncStatus('offline');
      showToast('تم الحفظ محلياً مؤقتاً', 'error');
    }
  }

  /* ------------------------------------------------------------------------
     Modals, Theme, Export/Import & Sync Settings
     ------------------------------------------------------------------------ */
  function closeModal(modalId) {
    const m = document.getElementById(modalId);
    if (m) m.hidden = true;
  }

  function openConfirm(title, message, onConfirm) {
    el.confirmTitle.textContent = title;
    el.confirmMessage.textContent = message;
    app.confirmCallback = onConfirm;
    el.confirmModal.hidden = false;
  }

  function toggleTheme() {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, next);
    } catch {}
  }

  function syncProviderPanels() {
    const p = el.syncProviderSelect.value;
    el.firebaseConfigPanel.hidden = p !== 'firebase';
    el.supabaseConfigPanel.hidden = p !== 'supabase';
  }

  function openSyncModal() {
    el.syncProviderSelect.value = app.syncConfig.provider || 'server';
    el.firebaseUrlInput.value = app.syncConfig.firebaseUrl || '';
    el.firebaseNodeInput.value = app.syncConfig.firebaseNode || 'elmaghazy_marketing_plan';
    el.supabaseUrlInput.value = app.syncConfig.supabaseUrl || '';
    el.supabaseKeyInput.value = app.syncConfig.supabaseKey || '';
    el.supabaseTableInput.value = app.syncConfig.supabaseTable || 'marketing_plans';
    syncProviderPanels();
    updateSyncModalInfo();
    el.syncModal.hidden = false;
  }

  async function saveSyncSettings() {
    app.syncConfig = {
      provider: el.syncProviderSelect.value,
      firebaseUrl: el.firebaseUrlInput.value.trim(),
      firebaseNode: el.firebaseNodeInput.value.trim() || 'elmaghazy_marketing_plan',
      supabaseUrl: el.supabaseUrlInput.value.trim(),
      supabaseKey: el.supabaseKeyInput.value.trim(),
      supabaseTable: el.supabaseTableInput.value.trim() || 'marketing_plans'
    };
    saveSyncConfig();
    closeModal('syncModal');
    showToast('تم حفظ إعدادات المزامنة — جاري الاتصال...');
    await initialSync();
  }

  function exportJson() {
    if (!app.state) return;
    const blob = new Blob([JSON.stringify(app.state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elmaghazy-marketing-plan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تصدير النسخة الاحتياطية JSON');
  }

  async function importJsonFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.weeks)) {
        throw new Error('ملف JSON غير صالح');
      }
      setSyncStatus('saving');
      app.state = await pushFullState(parsed);
      setSyncStatus('synced');
      renderAll();
      showToast('تم استيراد الخطة ومزامنتها أونلاين');
    } catch {
      showToast('تعذر قراءة ملف JSON — تأكد من صحة الملف', 'error');
    }
  }

  function resetPlanToDefault() {
    openConfirm(
      'إعادة ضبط الخطة الأصلية',
      'هل أنت متأكد؟ سيتم استرجاع مهام خطة المغازي الأساسية الأربعة أسابيع وإلغاء علامات الإنجاز والتعديلات الحالية.',
      async () => {
        setSyncStatus('saving');
        try {
          if (app.syncConfig.provider === 'server') {
            await apiRequest('/api/reset', 'POST');
          } else {
            const fallbackRes = await fetch('./default-plan.json', { cache: 'no-store' });
            if (fallbackRes.ok) {
              const seed = await fallbackRes.json();
              app.state = await pushFullState(seed);
            }
          }
          setSyncStatus('synced');
          renderAll();
          closeModal('syncModal');
          showToast('تمت إعادة ضبط الخطة بنجاح');
        } catch {
          setSyncStatus('offline');
          showToast('تعذر إعادة الضبط الآن', 'error');
        }
      }
    );
  }

  /* ------------------------------------------------------------------------
     Event Binding
     ------------------------------------------------------------------------ */
  function bindEvents() {
    el.themeToggleBtn.addEventListener('click', toggleTheme);
    el.brandHomeBtn.addEventListener('click', () => switchTabWithPhoneFlip('overview'));
    el.syncBtn.addEventListener('click', openSyncModal);

    el.toggleEditModeBtn.addEventListener('click', () => {
      app.editMode = !app.editMode;
      renderAll();
    });
    el.exitEditModeBtn.addEventListener('click', () => {
      app.editMode = false;
      renderAll();
    });
    el.bannerAddTaskBtn.addEventListener('click', () => openTaskModal());

    // Tabs navigation with 3D iPhone 360° flip
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTabWithPhoneFlip(btn.dataset.tab);
      });
    });

    // Modals close buttons & backdrop clicks
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });

    el.taskForm.addEventListener('submit', handleTaskFormSubmit);
    el.weekForm.addEventListener('submit', handleWeekFormSubmit);

    el.confirmCancelBtn.addEventListener('click', () => {
      app.confirmCallback = null;
      closeModal('confirmModal');
    });
    el.confirmOkBtn.addEventListener('click', () => {
      const fn = app.confirmCallback;
      app.confirmCallback = null;
      closeModal('confirmModal');
      if (typeof fn === 'function') fn();
    });

    // Sync modal actions
    el.syncProviderSelect.addEventListener('change', syncProviderPanels);
    el.saveSyncSettingsBtn.addEventListener('click', saveSyncSettings);
    el.forceSyncBtn.addEventListener('click', async () => {
      setSyncStatus('connecting', 'جاري المزامنة...');
      try {
        const remote = await fetchRemoteState();
        if (remote) {
          app.state = remote;
          cacheStateLocally(remote);
          renderAll();
        }
        setSyncStatus('synced');
        showToast('تمت المزامنة مع قاعدة البيانات الأونلاين');
      } catch {
        setSyncStatus('offline');
        showToast('تعذر الاتصال بقاعدة البيانات', 'error');
      }
    });

    el.exportJsonBtn.addEventListener('click', exportJson);
    el.importJsonInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      importJsonFile(file);
      e.target.value = '';
    });
    el.resetPlanBtn.addEventListener('click', resetPlanToDefault);

    el.copySqlBtn.addEventListener('click', async () => {
      const sql = `create table if not exists marketing_plans (\n  id text primary key,\n  data jsonb not null,\n  updated_at timestamptz default now()\n);`;
      try {
        await navigator.clipboard.writeText(sql);
        showToast('تم نسخ كود SQL');
      } catch {
        showToast('تعذر النسخ التلقائي', 'error');
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['taskModal', 'weekModal', 'syncModal', 'confirmModal'].forEach(closeModal);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  bindEvents();
  initialSync();
})();
