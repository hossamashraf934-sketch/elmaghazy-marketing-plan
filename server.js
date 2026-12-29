const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');
const { createDefaultPlan } = require('./data/default-plan');

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

// Optional permanent cloud persistence via Environment Variables
const FIREBASE_DB_URL = (process.env.FIREBASE_DB_URL || '').trim().replace(/\/+$/, '');
const FIREBASE_NODE = (process.env.FIREBASE_NODE || 'elmaghazy_marketing_plan').trim().replace(/^\/+|\/+$/g, '');
const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_KEY = (process.env.SUPABASE_KEY || '').trim();
const SUPABASE_TABLE = (process.env.SUPABASE_TABLE || 'marketing_plans').trim();

const STORAGE_MODE = FIREBASE_DB_URL
  ? 'firebase'
  : SUPABASE_URL && SUPABASE_KEY
    ? 'supabase'
    : 'file';

fs.mkdirSync(DATA_DIR, { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

// Connected SSE clients for instant multi-device real-time sync
const sseClients = new Set();

function loadDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initial = createDefaultPlan();
      writeDbAtomic(initial);
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.weeks)) {
      throw new Error('Invalid DB structure');
    }
    return parsed;
  } catch (err) {
    console.error('[DB] Failed to load database, initializing default:', err.message);
    const initial = createDefaultPlan();
    writeDbAtomic(initial);
    return initial;
  }
}

function writeDbAtomic(state) {
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

async function loadCloudDb() {
  if (STORAGE_MODE === 'firebase') {
    const res = await fetch(`${FIREBASE_DB_URL}/${FIREBASE_NODE}.json`);
    if (!res.ok) throw new Error(`Firebase GET ${res.status}`);
    const data = await res.json();
    return data && Array.isArray(data.weeks) ? data : null;
  }
  if (STORAGE_MODE === 'supabase') {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${encodeURIComponent(SUPABASE_TABLE)}?id=eq.elmaghazy_main&select=data`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });
    if (!res.ok) throw new Error(`Supabase GET ${res.status}`);
    const rows = await res.json();
    return rows?.[0]?.data?.weeks ? rows[0].data : null;
  }
  return null;
}

let cloudWriteChain = Promise.resolve();
function persistCloudDb(state) {
  if (STORAGE_MODE === 'file') return;
  const snapshot = JSON.parse(JSON.stringify(state));
  cloudWriteChain = cloudWriteChain
    .then(async () => {
      if (STORAGE_MODE === 'firebase') {
        const res = await fetch(`${FIREBASE_DB_URL}/${FIREBASE_NODE}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(snapshot)
        });
        if (!res.ok) throw new Error(`Firebase PUT ${res.status}`);
      } else if (STORAGE_MODE === 'supabase') {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/${encodeURIComponent(SUPABASE_TABLE)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            Prefer: 'resolution=merge-duplicates,return=minimal'
          },
          body: JSON.stringify({
            id: 'elmaghazy_main',
            data: snapshot,
            updated_at: snapshot.updatedAt
          })
        });
        if (!res.ok) throw new Error(`Supabase POST ${res.status}`);
      }
    })
    .catch((err) => {
      console.error(`[CLOUD SYNC:${STORAGE_MODE}]`, err.message);
    });
}

let dbState = loadDb();

function commitState(nextState, originClientId = null) {
  nextState.version = (Number(dbState.version) || 0) + 1;
  nextState.updatedAt = new Date().toISOString();
  writeDbAtomic(nextState);
  dbState = nextState;
  persistCloudDb(nextState);
  broadcastState(originClientId);
  return dbState;
}

function broadcastState(originClientId = null) {
  const payload = JSON.stringify({
    type: 'state_update',
    version: dbState.version,
    updatedAt: dbState.updatedAt,
    originClientId,
    connectedClients: sseClients.size,
    state: dbState
  });
  for (const res of sseClients) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

function broadcastPresence() {
  const payload = JSON.stringify({
    type: 'presence',
    connectedClients: sseClients.size,
    version: dbState.version,
    updatedAt: dbState.updatedAt
  });
  for (const res of sseClients) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

function sendJson(res, statusCode, body) {
  const json = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Client-Id'
  });
  res.end(json);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    const maxBytes = 2 * 1024 * 1024;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      data += chunk;
    });
    req.on('end', () => {
      if (!data.trim()) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeText(val, maxLen = 400) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cloneState() {
  return JSON.parse(JSON.stringify(dbState));
}

function findTaskLocation(state, taskId) {
  for (const week of state.weeks) {
    const idx = week.tasks.findIndex((t) => t.id === taskId);
    if (idx !== -1) {
      return { week, taskIndex: idx, task: week.tasks[idx] };
    }
  }
  return null;
}

const VALID_DAYS = new Set(['sat', 'sun', 'mon', 'tue', 'wed', 'thu']);
const VALID_CATEGORIES = new Set(['design', 'video', 'ad', 'reviews', 'offers', 'strategy', 'report', 'catalog']);
const VALID_BRANCHES = new Set(['all', 'new_store', 'sky', 'blaban', 'jordan']);

function serveStatic(req, res, pathname) {
  let reqPath = pathname === '/' ? '/index.html' : pathname;
  reqPath = decodeURIComponent(reqPath);
  const safePath = path.normalize(path.join(PUBLIC_DIR, reqPath));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let filePath = safePath;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // Fallback to index.html for SPA routes without extension
    if (!path.extname(reqPath)) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    } else {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = req.method || 'GET';
  const clientId = req.headers['x-client-id'] || null;

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Client-Id'
    });
    res.end();
    return;
  }

  try {
    // Health check
    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        service: 'elmaghazy-marketing-plan',
        storageMode: STORAGE_MODE,
        version: dbState.version,
        updatedAt: dbState.updatedAt,
        connectedClients: sseClients.size
      });
    }

    // Real-time Server-Sent Events stream
    if (method === 'GET' && pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
        'Access-Control-Allow-Origin': '*'
      });
      res.write(': connected\n\n');
      sseClients.add(res);
      broadcastPresence();

      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(keepAlive);
          sseClients.delete(res);
        }
      }, 20000);

      req.on('close', () => {
        clearInterval(keepAlive);
        sseClients.delete(res);
        broadcastPresence();
      });
      return;
    }

    // Fetch current state
    if (method === 'GET' && pathname === '/api/state') {
      return sendJson(res, 200, {
        ok: true,
        state: dbState,
        connectedClients: sseClients.size
      });
    }

    // Replace full state (import / cloud merge)
    if (method === 'PUT' && pathname === '/api/state') {
      const body = await readBody(req);
      const candidate = body.state || body;
      if (!candidate || !Array.isArray(candidate.weeks) || candidate.weeks.length === 0) {
        return sendJson(res, 400, { ok: false, error: 'صيغة البيانات غير صالحة' });
      }
      const next = {
        ...createDefaultPlan(),
        ...candidate,
        brand: candidate.brand || dbState.brand,
        days: Array.isArray(candidate.days) && candidate.days.length ? candidate.days : dbState.days,
        categories: Array.isArray(candidate.categories) && candidate.categories.length ? candidate.categories : dbState.categories,
        branches: Array.isArray(candidate.branches) && candidate.branches.length ? candidate.branches : dbState.branches,
        weeks: candidate.weeks.map((w, idx) => ({
          id: sanitizeText(w.id || `w${idx + 1}`, 40),
          number: Number(w.number) || idx + 1,
          title: sanitizeText(w.title || `الأسبوع ${idx + 1}`, 120),
          subtitle: sanitizeText(w.subtitle || '', 200),
          minBudget: Math.max(0, Number(w.minBudget) || 0),
          maxBudget: Math.max(0, Number(w.maxBudget) || 0),
          currency: sanitizeText(w.currency || 'ج.م', 20),
          focus: sanitizeText(w.focus || '', 500),
          tasks: Array.isArray(w.tasks)
            ? w.tasks.map((t) => ({
                id: sanitizeText(t.id || `t-${crypto.randomUUID().slice(0, 8)}`, 60),
                day: VALID_DAYS.has(t.day) ? t.day : 'sat',
                title: sanitizeText(t.title || 'مهمة بدون عنوان', 300),
                category: VALID_CATEGORIES.has(t.category) ? t.category : 'strategy',
                branch: VALID_BRANCHES.has(t.branch) ? t.branch : 'all',
                note: sanitizeText(t.note || '', 500),
                done: Boolean(t.done)
              }))
            : []
        }))
      };
      const saved = commitState(next, clientId);
      return sendJson(res, 200, { ok: true, state: saved, connectedClients: sseClients.size });
    }

    // Add task to a week
    const addTaskMatch = pathname.match(/^\/api\/weeks\/([^/]+)\/tasks$/);
    if (method === 'POST' && addTaskMatch) {
      const weekId = decodeURIComponent(addTaskMatch[1]);
      const body = await readBody(req);
      const title = sanitizeText(body.title, 300);
      if (!title) {
        return sendJson(res, 400, { ok: false, error: 'عنوان المهمة مطلوب' });
      }
      const next = cloneState();
      const week = next.weeks.find((w) => w.id === weekId);
      if (!week) {
        return sendJson(res, 404, { ok: false, error: 'الأسبوع غير موجود' });
      }
      const newTask = {
        id: `${weekId}-${crypto.randomUUID().slice(0, 8)}`,
        day: VALID_DAYS.has(body.day) ? body.day : 'sat',
        title,
        category: VALID_CATEGORIES.has(body.category) ? body.category : 'strategy',
        branch: VALID_BRANCHES.has(body.branch) ? body.branch : 'all',
        note: sanitizeText(body.note, 500),
        done: Boolean(body.done)
      };
      week.tasks.push(newTask);
      const saved = commitState(next, clientId);
      return sendJson(res, 201, { ok: true, task: newTask, state: saved });
    }

    // Update week metadata / budget
    const weekMatch = pathname.match(/^\/api\/weeks\/([^/]+)$/);
    if (method === 'PATCH' && weekMatch) {
      const weekId = decodeURIComponent(weekMatch[1]);
      const body = await readBody(req);
      const next = cloneState();
      const week = next.weeks.find((w) => w.id === weekId);
      if (!week) {
        return sendJson(res, 404, { ok: false, error: 'الأسبوع غير موجود' });
      }
      if (typeof body.title === 'string') week.title = sanitizeText(body.title, 120) || week.title;
      if (typeof body.subtitle === 'string') week.subtitle = sanitizeText(body.subtitle, 200);
      if (typeof body.focus === 'string') week.focus = sanitizeText(body.focus, 500);
      if (body.minBudget !== undefined && Number.isFinite(Number(body.minBudget))) {
        week.minBudget = Math.max(0, Number(body.minBudget));
      }
      if (body.maxBudget !== undefined && Number.isFinite(Number(body.maxBudget))) {
        week.maxBudget = Math.max(0, Number(body.maxBudget));
      }
      const saved = commitState(next, clientId);
      return sendJson(res, 200, { ok: true, week, state: saved });
    }

    // Update or move a task
    const taskMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
    if (method === 'PATCH' && taskMatch) {
      const taskId = decodeURIComponent(taskMatch[1]);
      const body = await readBody(req);
      const next = cloneState();
      const found = findTaskLocation(next, taskId);
      if (!found) {
        return sendJson(res, 404, { ok: false, error: 'المهمة غير موجودة' });
      }
      const { week: sourceWeek, taskIndex, task } = found;
      if (typeof body.done === 'boolean') task.done = body.done;
      if (typeof body.title === 'string') {
        const cleanTitle = sanitizeText(body.title, 300);
        if (cleanTitle) task.title = cleanTitle;
      }
      if (typeof body.note === 'string') task.note = sanitizeText(body.note, 500);
      if (VALID_DAYS.has(body.day)) task.day = body.day;
      if (VALID_CATEGORIES.has(body.category)) task.category = body.category;
      if (VALID_BRANCHES.has(body.branch)) task.branch = body.branch;

      if (body.weekId && body.weekId !== sourceWeek.id) {
        const targetWeek = next.weeks.find((w) => w.id === body.weekId);
        if (targetWeek) {
          sourceWeek.tasks.splice(taskIndex, 1);
          targetWeek.tasks.push(task);
        }
      }

      const saved = commitState(next, clientId);
      return sendJson(res, 200, { ok: true, task, state: saved });
    }

    // Delete a task
    if (method === 'DELETE' && taskMatch) {
      const taskId = decodeURIComponent(taskMatch[1]);
      const next = cloneState();
      const found = findTaskLocation(next, taskId);
      if (!found) {
        return sendJson(res, 404, { ok: false, error: 'المهمة غير موجودة' });
      }
      found.week.tasks.splice(found.taskIndex, 1);
      const saved = commitState(next, clientId);
      return sendJson(res, 200, { ok: true, deletedId: taskId, state: saved });
    }

    // Reset to default plan
    if (method === 'POST' && pathname === '/api/reset') {
      const saved = commitState(createDefaultPlan(), clientId);
      return sendJson(res, 200, { ok: true, state: saved });
    }

    // Unknown API path
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { ok: false, error: 'المسار غير موجود' });
    }

    // Static assets
    return serveStatic(req, res, pathname);
  } catch (err) {
    console.error('[SERVER ERROR]', err);
    return sendJson(res, 500, { ok: false, error: err.message || 'خطأ في السيرفر' });
  }
});

async function startServer() {
  if (STORAGE_MODE !== 'file') {
    try {
      const remote = await loadCloudDb();
      if (remote) {
        dbState = remote;
        writeDbAtomic(remote);
        console.log(`[DB] Loaded state from ${STORAGE_MODE} (v${dbState.version || 1})`);
      } else {
        console.log(`[DB] No remote state found in ${STORAGE_MODE}, seeding default plan`);
        persistCloudDb(dbState);
      }
    } catch (err) {
      console.error(`[DB] Failed initial ${STORAGE_MODE} load, using local fallback:`, err.message);
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Al-Maghazy Marketing Tracker running at http://localhost:${PORT}`);
    console.log(`Storage mode: ${STORAGE_MODE} | Local file: ${DB_FILE}`);
  });
}

startServer();
