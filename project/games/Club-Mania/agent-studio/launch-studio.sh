#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SESSION_NAME="nc-studio"
STUDIO_PORT="${STUDIO_PORT:-8090}"
GAME_PORT="${GAME_PORT:-8080}"

cd "$PROJECT_DIR"

port_is_open() {
  node -e "
    const net = require('node:net');
    const s = net.connect({ host: '127.0.0.1', port: Number(process.argv[1]) });
    s.on('connect', () => { s.destroy(); process.exit(0); });
    s.on('error', () => process.exit(1));
    setTimeout(() => process.exit(1), 600);
  " "$1" 2>/dev/null
}

if ! port_is_open "$STUDIO_PORT"; then
  nohup node "$PROJECT_DIR/agent-studio/monitor-server.mjs" > "${TMPDIR:-/data/data/com.termux/files/usr/tmp}/nc-studio-monitor.log" 2>&1 &
  sleep 0.5
fi

if ! port_is_open "$GAME_PORT"; then
  if [ -x "$PROJECT_DIR/start.sh" ]; then
    nohup "$PROJECT_DIR/start.sh" > "${TMPDIR:-/data/data/com.termux/files/usr/tmp}/nc-studio-game.log" 2>&1 &
  else
    nohup python -m http.server "$GAME_PORT" --bind 0.0.0.0 > "${TMPDIR:-/data/data/com.termux/files/usr/tmp}/nc-studio-game.log" 2>&1 &
  fi
  sleep 0.5
fi

echo "=================================================="
echo " NIGHTCLUB MULTI-AGENT STUDIO READY"
echo "--------------------------------------------------"
echo " Visual Agent Studio : http://localhost:${STUDIO_PORT}"
echo " Game Nightclub City : http://localhost:${GAME_PORT}"
echo " tmux Session        : ${SESSION_NAME} (5 panes)"
echo "=================================================="

if ! command -v tmux >/dev/null 2>&1; then
  echo "[WARN] tmux tidak terpasang. Jalankan: pkg install -y tmux"
  exit 0
fi

if ! tmux has-session -t "$SESSION_NAME" 2>/dev/null; then
  tmux new-session -d -s "$SESSION_NAME" -c "$PROJECT_DIR"
  tmux set-option -t "$SESSION_NAME" pane-border-status top
  tmux set-option -t "$SESSION_NAME" pane-border-format " #{pane_index}: #{pane_title} "

  tmux split-window -h -t "$SESSION_NAME:0" -c "$PROJECT_DIR"
  tmux split-window -v -t "$SESSION_NAME:0.0" -c "$PROJECT_DIR"
  tmux split-window -v -t "$SESSION_NAME:0.1" -c "$PROJECT_DIR"
  tmux split-window -v -t "$SESSION_NAME:0.2" -c "$PROJECT_DIR"
  tmux select-layout -t "$SESSION_NAME:0" tiled

  tmux select-pane -t "$SESSION_NAME:0.0" -T "1:PLANNER"
  tmux select-pane -t "$SESSION_NAME:0.1" -T "2:ASSET"
  tmux select-pane -t "$SESSION_NAME:0.2" -T "3:GAMEPLAY"
  tmux select-pane -t "$SESSION_NAME:0.3" -T "4:UI/UX"
  tmux select-pane -t "$SESSION_NAME:0.4" -T "5:QA"
fi

if [ -t 1 ]; then
  exec tmux attach-session -t "$SESSION_NAME"
fi
