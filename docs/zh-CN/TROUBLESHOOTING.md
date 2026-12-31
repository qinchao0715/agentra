# 排障指南

## 1. Worktree create no initial commit

错误：

```text
Cannot create worktree: repository has no initial commit
```

解决：先 commit 初始文件。

## 2. Git diff 看不到

检查：

- 当前 workspace 是否是 Git repo 根目录
- `.git` 是否在嵌套 folder
- Source control icon 是否切到 Source control
- Open Git folder 是否选择 nested repo 本身

## 3. ?? stage unstage

已修复：

- `??` untracked 只 stage
- `M ` staged 只 unstage
- ` M` unstaged 只 stage
- `MM` 两边
- `UU` ours/theirs

## 4. Terminal font too large

当前：

```text
fontSize 14
lineHeight 1.2
fontFamily Cascadia Mono/Cascadia Code/Consolas
```

## 5. node-pty AttachConsole failed

Windows current uses winpty fallback:

```ts
useConpty: false
```

## 6. service start module not found

先 build：

```bash
npm --prefix service run build
```

再 start。

## 7. app/mock port conflict

- app 7788
- mock 7789

可设置：

```bash
PORT=...
```

## 8. plugin not found

检查：

```text
plugins/<id>/plugin.json
plugins/<id>/<entry>
```

## 9. remote disconnected

检查：

- WebSocket URL
- server /ws
- firewall
- reconnect

## 10. 快捷键不触发

检查：

- Windows/Linux Ctrl
- macOS Cmd
- keybinding registry
- event.preventDefault
- Electron window shortcut
- terminal focus
- command handler

快捷键帮助：

- 顶部 keyboard icon
- command palette Keyboard shortcuts
