import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const DB_PATH = process.env.SQLITE_PATH
  ? path.resolve(process.env.SQLITE_PATH)
  : path.resolve(process.cwd(), 'data', 'focus-todo.db');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function initDatabase() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);

  db.exec(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'medium',
      due_date TEXT,
      is_pinned_top3 INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'todo',
      focus_minutes_spent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS focus_logs (
      id TEXT PRIMARY KEY,
      task_id TEXT,
      date TEXT NOT NULL,
      minutes INTEGER NOT NULL,
      completed_at TEXT NOT NULL
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS count FROM tasks').get();
  if (Number(countRow?.count ?? 0) === 0) {
    const todayKey = getLocalDateKey();
    const nowIso = new Date().toISOString();

    const insertTask = db.prepare(`
      INSERT INTO tasks (
        id, title, note, priority, due_date, is_pinned_top3,
        status, focus_minutes_spent, created_at, updated_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertTask.run(
      'seed-1',
      'Xác định 3 việc quan trọng nhất hôm nay',
      'Bấm biểu tượng ★ để ghim hoặc bấm ▶ để chạy Pomodoro 25 phút.',
      'high',
      todayKey,
      1,
      'todo',
      25,
      nowIso,
      nowIso,
      null,
    );
    insertTask.run(
      'seed-2',
      'Hoàn thành phiên tập trung đầu tiên',
      'Thử nghiệm bộ đếm Focus Timer và xem tiến độ trên Header.',
      'medium',
      todayKey,
      1,
      'todo',
      0,
      nowIso,
      nowIso,
      null,
    );
    insertTask.run(
      'seed-3',
      'Sao lưu dữ liệu mẫu ra JSON',
      'Mở nút Sao lưu JSON ở góc trên bên phải để xuất file backup.',
      'low',
      todayKey,
      0,
      'done',
      15,
      nowIso,
      nowIso,
      nowIso,
    );

    db.prepare(`
      INSERT INTO focus_logs (id, task_id, date, minutes, completed_at)
      VALUES (?, ?, ?, ?, ?)
    `).run('seed-log-1', 'seed-1', todayKey, 25, nowIso);

    db.prepare(`
      INSERT OR REPLACE INTO app_meta (key, value) VALUES ('lastActiveDate', ?)
    `).run(todayKey);
  }

  return db;
}

const db = initDatabase();

function readStateFromDb() {
  const metaRow = db
    .prepare("SELECT value FROM app_meta WHERE key = 'lastActiveDate'")
    .get();
  const lastActiveDate = metaRow?.value ?? getLocalDateKey();

  const tasks = db
    .prepare('SELECT * FROM tasks ORDER BY created_at DESC')
    .all()
    .map((row) => ({
      id: row.id,
      title: row.title,
      note: row.note,
      priority: row.priority,
      dueDate: row.due_date ?? null,
      isPinnedTop3: Boolean(row.is_pinned_top3),
      status: row.status,
      focusMinutesSpent: Number(row.focus_minutes_spent ?? 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      completedAt: row.completed_at ?? null,
    }));

  const focusLogs = db
    .prepare('SELECT * FROM focus_logs ORDER BY completed_at ASC')
    .all()
    .map((row) => ({
      id: row.id,
      taskId: row.task_id ?? null,
      date: row.date,
      minutes: Number(row.minutes),
      completedAt: row.completed_at,
    }));

  return {
    schemaVersion: 1,
    lastActiveDate,
    tasks,
    focusLogs,
  };
}

function writeStateToDb(payload) {
  const tasks = Array.isArray(payload.tasks) ? payload.tasks : [];
  const focusLogs = Array.isArray(payload.focusLogs) ? payload.focusLogs : [];
  const lastActiveDate =
    typeof payload.lastActiveDate === 'string'
      ? payload.lastActiveDate
      : getLocalDateKey();

  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM tasks');
    db.exec('DELETE FROM focus_logs');

    const insertTask = db.prepare(`
      INSERT INTO tasks (
        id, title, note, priority, due_date, is_pinned_top3,
        status, focus_minutes_spent, created_at, updated_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const t of tasks) {
      insertTask.run(
        String(t.id),
        String(t.title ?? ''),
        String(t.note ?? ''),
        String(t.priority ?? 'medium'),
        t.dueDate ?? null,
        t.isPinnedTop3 ? 1 : 0,
        t.status === 'done' ? 'done' : 'todo',
        Number(t.focusMinutesSpent ?? 0),
        String(t.createdAt ?? new Date().toISOString()),
        String(t.updatedAt ?? new Date().toISOString()),
        t.completedAt ?? null,
      );
    }

    const insertLog = db.prepare(`
      INSERT INTO focus_logs (id, task_id, date, minutes, completed_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const log of focusLogs) {
      insertLog.run(
        String(log.id),
        log.taskId ?? null,
        String(log.date),
        Number(log.minutes),
        String(log.completedAt ?? new Date().toISOString()),
      );
    }

    db.prepare(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('lastActiveDate', ?)",
    ).run(lastActiveDate);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res) {
  const urlPath = (req.url || '/').split('?')[0];
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    sendJson(res, 404, { error: 'Build not found. Run npm run build first.' });
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/health' && req.method === 'GET') {
    const row = db.prepare('SELECT COUNT(*) AS count FROM tasks').get();
    sendJson(res, 200, {
      ok: true,
      db: 'sqlite',
      tasksCount: Number(row?.count ?? 0),
    });
    return;
  }

  if (urlPath === '/api/state' && req.method === 'GET') {
    sendJson(res, 200, readStateFromDb());
    return;
  }

  if (urlPath === '/api/state' && req.method === 'PUT') {
    try {
      const body = await readJsonBody(req);
      writeStateToDb(body);
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendJson(res, 400, {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid payload',
      });
    }
    return;
  }

  serveStatic(req, res);
});

server.listen(PORT, HOST, () => {
  console.log(`Focus Todo server listening on http://${HOST}:${PORT}`);
});
