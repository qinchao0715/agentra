# 000003 completion

Status: completed

## Completed behavior

- node-pty system shell sessions
- runtime terminal create/write/resize/close
- terminal output sink to `terminal:data`
- preload typed terminal API/events
- xterm React panel with fit and web-links
- terminal cwd from current workspace
- root change remounts terminal
- Windows winpty fallback

## Verification

- `npm run typecheck` - passed
- `npm run build` - passed
- node-pty native load - passed
- direct Windows winpty create/write/resize/close - passed
- direct output contained `hello`
- ConPTY direct test had AttachConsole failure; winpty fallback avoided it

## Known gaps

- no detached daemon
- no Rust PTY host
- no split panes
- no scrollback persistence
- no terminal tab per worktree
- no GUI automated test
