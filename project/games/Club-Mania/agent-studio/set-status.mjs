#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STATUS_PATH = path.join(__dirname, 'status.json');
const TMP_PATH = path.join(__dirname, 'status.json.tmp');

const VALID_STATUSES = new Set(['idle', 'working', 'done', 'blocked']);
const MAX_LOGS = 30;

function readStatus() {
  const raw = fs.readFileSync(STATUS_PATH, 'utf8');
  return JSON.parse(raw);
}

function writeStatusAtomic(data) {
  fs.writeFileSync(TMP_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(TMP_PATH, STATUS_PATH);
}

function usage() {
  console.error('Usage:');
  console.error('  node agent-studio/set-status.mjs <agentId> <idle|working|done|blocked> "<task>" [progress 0-100]');
  console.error('  node agent-studio/set-status.mjs --reset');
  process.exit(1);
}

const args = process.argv.slice(2);
if (args.length === 0) usage();

const now = new Date().toISOString();

if (args[0] === '--reset') {
  const data = readStatus();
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
    message: 'Sprint status reset to idle.',
  });
  data.logs = data.logs.slice(0, MAX_LOGS);
  writeStatusAtomic(data);
  console.log('OK: All agents reset to idle.');
  process.exit(0);
}

const [agentId, nextStatus, taskText = '', progressArg] = args;
if (!agentId || !VALID_STATUSES.has(nextStatus)) usage();

const data = readStatus();
const agent = data.agents.find((a) => a.id === agentId);
if (!agent) {
  console.error(`Unknown agentId "${agentId}". Valid IDs: ${data.agents.map((a) => a.id).join(', ')}`);
  process.exit(1);
}

const parsedProgress = progressArg !== undefined
  ? Math.max(0, Math.min(100, Math.round(Number(progressArg) || 0)))
  : (nextStatus === 'done' ? 100 : nextStatus === 'idle' ? 0 : agent.progress);

agent.status = nextStatus;
agent.task = taskText || (nextStatus === 'idle' ? 'Menunggu tugas sprint...' : agent.task);
agent.progress = parsedProgress;
agent.updatedAt = now;
data.updatedAt = now;

data.logs = Array.isArray(data.logs) ? data.logs : [];
data.logs.unshift({
  time: now,
  agentId: agent.id,
  agentName: agent.name,
  status: nextStatus,
  progress: parsedProgress,
  message: agent.task,
});
data.logs = data.logs.slice(0, MAX_LOGS);

writeStatusAtomic(data);
console.log(`OK: [${agent.id}] -> ${nextStatus} (${parsedProgress}%) — ${agent.task}`);
