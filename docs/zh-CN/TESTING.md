# 测试验证

## 1. Desktop

```bash
npm run typecheck
npm run build
```

## 2. Service

```bash
npm --prefix service run build
```

## 3. Mobile

```bash
cd mobile
npx tsc --noEmit -p tsconfig.json
```

## 4. Manual regression

### Code

- open folder
- file tree
- Monaco open/save
- quick open
- terminal create/write/resize/close
- file path link
- theme

### Workbench

- left/right resize
- worktree list/open
- agent status
- source control
- orchestration
- remote
- bots
- plugins

### Keybindings

- Ctrl/Cmd+Shift+P command palette
- Ctrl/Cmd+P quick open
- Ctrl/Cmd+S save
- Ctrl/Cmd+O open folder
- Ctrl/Cmd+1/2 Code/Workbench
- Ctrl/Cmd+Shift+G source control
- Ctrl/Cmd+Shift+W worktrees
- Ctrl/Cmd+Shift+A agent
- Ctrl/Cmd+Shift+R remote
- Ctrl/Cmd+Shift+O orchestration
- Ctrl/Cmd+Shift+B bots
- Ctrl/Cmd+` terminal focus
- Ctrl/Cmd+W close tab
- Ctrl/Cmd+PageDown/Up tab
- Ctrl/Cmd+B sidebar
- Ctrl/Cmd+K shortcut dialog
- visible keyboard icon

### Git

- status
- diff
- stage
- unstage
- commit
- push
- conflict ours/theirs

### Service

- app health
- mock health
- runtime.status
- worktree.list
- HTTP/RPC
- WebSocket

## 5. Known gaps

- no automated GUI test
- no full plugin sandbox
- no full remote server
- no full bot automation
