#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const STUDIO_DIR = __dirname;
const STATUS_PATH = path.join(STUDIO_DIR, 'status.json');
const STATUS_TMP = path.join(STUDIO_DIR, 'status.json.tmp');
const SPRINT_PATH = path.join(STUDIO_DIR, 'SPRINT.md');
const WEB_INDEX = path.join(STUDIO_DIR, 'web', 'index.html');
const VERSION_JS_PATH = path.join(PROJECT_ROOT, 'js', 'version.js');

function readGameVersion() {
  try {
    const src = fs.readFileSync(VERSION_JS_PATH, 'utf8');
    const major = Number((src.match(/major:\s*(\d+)/) || [])[1] ?? 1);
    const minor = Number((src.match(/minor:\s*(\d+)/) || [])[1] ?? 0);
    const patch = Number((src.match(/patch:\s*(\d+)/) || [])[1] ?? 0);
    const channel = (src.match(/channel:\s*'([^']+)'/) || [])[1] || 'Stable Build';
    const codename = (src.match(/codename:\s*'([^']+)'/) || [])[1] || 'CLUB MANIA';
    return { full: `v${major}.${minor}.${patch}`, channel, codename };
  } catch {
    return { full: 'v1.0.0', channel: 'Dev', codename: 'CLUB MANIA' };
  }
}

const PORT = Number(process.env.STUDIO_PORT || 8090);
const GAME_PORT = Number(process.env.GAME_PORT || 8080);
const TMUX_SESSION = process.env.STUDIO_TMUX_SESSION || 'nc-studio';

const PANE_MAP = [
  { index: 0, id: 'planner', label: '1:PLANNER' },
  { index: 1, id: 'asset', label: '2:ASSET' },
  { index: 2, id: 'gameplay', label: '3:GAMEPLAY' },
  { index: 3, id: 'ui', label: '4:UI/UX' },
  { index: 4, id: 'qa', label: '5:QA' },
];

function classifyFileOwner(filePath) {
  const f = filePath.replace(/\\/g, '/');
  if (f.startsWith('agent-studio/docs/') || f === 'agent-studio/SPRINT.md') return 'planner';
  if (
    f === 'js/assets.js' ||
    f === 'js/particles.js' ||
    f === 'js/transforms.js' ||
    f.startsWith('assets/sprites/')
  ) return 'asset';
  if (f === 'index.html' || f === 'css/style.css' || f === 'js/wardrobe.js') return 'ui';
  if (f.startsWith('tests/') || f === 'agent-studio/docs/UPGRADE_STATUS.md') return 'qa';
  if (f.startsWith('js/')) return 'gameplay';
  return 'other';
}

async function getModifiedFiles() {
  const grouped = { planner: [], asset: [], gameplay: [], ui: [], qa: [], other: [] };
  try {
    const { stdout } = await execFileAsync('git', ['status', '--porcelain'], {
      cwd: PROJECT_ROOT,
      timeout: 3000,
    });
    const lines = stdout.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      const code = line.slice(0, 2).trim() || '?';
      let filePath = line.slice(3).trim();
      if (filePath.includes(' -> ')) {
        filePath = filePath.split(' -> ').pop().trim();
      }
      filePath = filePath.replace(/^"|"$/g, '');
      const owner = classifyFileOwner(filePath);
      grouped[owner].push({ status: code, path: filePath });
    }
  } catch {
    // Git unavailable or not initialized
  }
  return grouped;
}

async function getTmuxTerminals() {
  const terminals = [];
  let tmuxActive = false;
  try {
    await execFileAsync('tmux', ['has-session', '-t', TMUX_SESSION], { timeout: 1500 });
    tmuxActive = true;
  } catch {
    tmuxActive = false;
  }

  for (const pane of PANE_MAP) {
    if (!tmuxActive) {
      terminals.push({
        id: pane.id,
        label: pane.label,
        active: false,
        output: `Sesi tmux "${TMUX_SESSION}" belum aktif.\nJalankan: ./agent-studio/launch-studio.sh`,
      });
      continue;
    }
    try {
      const { stdout } = await execFileAsync(
        'tmux',
        ['capture-pane', '-pt', `${TMUX_SESSION}:0.${pane.index}`, '-S', '-15'],
        { timeout: 1500 }
      );
      terminals.push({
        id: pane.id,
        label: pane.label,
        active: true,
        output: stdout.trimEnd() || '(pane siap — belum ada output)',
      });
    } catch {
      terminals.push({
        id: pane.id,
        label: pane.label,
        active: false,
        output: `(pane ${pane.index} tidak ditemukan pada sesi ${TMUX_SESSION})`,
      });
    }
  }
  return { tmuxActive, terminals };
}

function checkGameServer() {
  return new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port: GAME_PORT, path: '/', timeout: 800 },
      (res) => {
        res.resume();
        resolve({ active: res.statusCode >= 200 && res.statusCode < 500, port: GAME_PORT, url: `http://localhost:${GAME_PORT}` });
      }
    );
    req.on('error', () => resolve({ active: false, port: GAME_PORT, url: `http://localhost:${GAME_PORT}` }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ active: false, port: GAME_PORT, url: `http://localhost:${GAME_PORT}` });
    });
  });
}

function listMarkdownDocs() {
  const items = [];
  const addFile = (relPath, group) => {
    const full = path.join(STUDIO_DIR, relPath);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      const st = fs.statSync(full);
      items.push({
        file: relPath.replace(/\\/g, '/'),
        name: path.basename(relPath),
        group,
        size: st.size,
        mtime: st.mtime.toISOString(),
      });
    }
  };

  addFile('SPRINT.md', 'sprint');

  for (const [sub, group] of [['roles', 'roles'], ['docs', 'docs']]) {
    const dir = path.join(STUDIO_DIR, sub);
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.md')).sort();
    for (const f of files) {
      addFile(path.join(sub, f), group);
    }
  }
  return items;
}

function readSafeDoc(relFile) {
  if (!relFile || typeof relFile !== 'string') return null;
  const resolved = path.resolve(STUDIO_DIR, relFile);
  const studioPrefix = STUDIO_DIR.endsWith(path.sep) ? STUDIO_DIR : STUDIO_DIR + path.sep;
  if (!resolved.startsWith(studioPrefix) || !resolved.toLowerCase().endsWith('.md')) {
    return null;
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    return null;
  }
  return fs.readFileSync(resolved, 'utf8');
}

function resetStatusFile() {
  const now = new Date().toISOString();
  const data = JSON.parse(fs.readFileSync(STATUS_PATH, 'utf8'));
  for (const ag of data.agents) {
    ag.status = 'idle';
    ag.progress = 0;
    ag.task = 'Menunggu tugas sprint...';
    ag.updatedAt = now;
  }
  data.updatedAt = now;
  data.logs = Array.isArray(data.logs) ? data.logs : [];
  data.logs.unshift({
    time: now,
    agentId: 'system',
    status: 'idle',
    progress: 0,
    message: 'Sprint status di-reset via Web Visualizer.',
  });
  data.logs = data.logs.slice(0, 30);
  fs.writeFileSync(STATUS_TMP, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(STATUS_TMP, STATUS_PATH);
  return data;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    try {
      const html = fs.readFileSync(WEB_INDEX, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
    } catch (err) {
      sendJson(res, 500, { error: 'Failed to load visualizer UI', detail: err.message });
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/state') {
    try {
      const status = JSON.parse(fs.readFileSync(STATUS_PATH, 'utf8'));
      const sprint = fs.existsSync(SPRINT_PATH) ? fs.readFileSync(SPRINT_PATH, 'utf8') : '';
      const [modifiedFiles, tmuxInfo, gameServer] = await Promise.all([
        getModifiedFiles(),
        getTmuxTerminals(),
        checkGameServer(),
      ]);
      sendJson(res, 200, {
        status,
        sprint,
        appVersion: readGameVersion(),
        modifiedFiles,
        tmuxActive: tmuxInfo.tmuxActive,
        terminals: tmuxInfo.terminals,
        gameServer,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      sendJson(res, 500, { error: 'Failed to gather studio state', detail: err.message });
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/docs') {
    sendJson(res, 200, { docs: listMarkdownDocs() });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/doc') {
    const rel = urlObj.searchParams.get('file') || '';
    const content = readSafeDoc(rel);
    if (content === null) {
      sendJson(res, 404, { error: 'Document not found or access denied' });
      return;
    }
    sendJson(res, 200, { file: rel, content });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/reset') {
    try {
      const status = resetStatusFile();
      sendJson(res, 200, { ok: true, status });
    } catch (err) {
      sendJson(res, 500, { error: 'Failed to reset sprint', detail: err.message });
    }
    return;
  }

  sendJson(res, 404, { error: 'Not Found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Nightclub Agent Studio] Monitor server running at http://localhost:${PORT}`);
});
