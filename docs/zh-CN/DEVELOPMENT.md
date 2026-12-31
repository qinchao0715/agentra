# 开发流程

## 1. 环境准备

要求：

- Windows 10/11 或 macOS/Linux
- Node.js 20+
- npm
- Git
- GitHub CLI `gh`
- Windows 需要 Visual C++ Build Tools（node-pty）

安装：

```bash
cd C:\workspace\vscode\dear-electron
npm install
npm --prefix service install
cd mobile
npm install
```

## 2. 分支策略

当前公开 repo：

```text
https://github.com/qinchao0715/agentra
```

公开分支：

```text
public
```

推荐：

- `public`：公开稳定分支
- `dev`：开发分支
- `feat/<name>`：功能分支
- `fix/<name>`：修复分支

## 3. 开发顺序

1. 先写共享类型
2. 再写 main/runtime
3. 再写 preload/window.api
4. 再写 renderer UI
5. 写文档/决策/变更映射
6. build/typecheck
7. 手工验证
8. commit/push

## 4. 新功能开发

### 4.1 共享类型

修改：

```text
src/shared/rpc-contract.ts
```

新增：

- interface
- RuntimeMethodMap method
- params
- result

### 4.2 Runtime

修改：

```text
src/main/runtime/orca-runtime.ts
```

新增 switch case，调用具体 helper/service。

### 4.3 Preload

修改：

```text
src/preload/index.ts
src/preload/index.d.ts
```

`window.api` 保持 typed bridge。

### 4.4 Renderer

修改：

```text
src/renderer/src/App.tsx
src/renderer/src/components/*
```

Renderer 不直接访问 Node/Electron。

## 5. 运行

桌面：

```bash
npm run dev
```

构建：

```bash
npm run build
```

服务：

```bash
npm --prefix service run build
npm --prefix service run start:app
npm --prefix service run start:mock
```

Mobile：

```bash
cd mobile
npm start
```

## 5.1 快捷键开发

快捷键集中在：

```text
src/renderer/src/keybindings/keybindings.ts
src/renderer/src/keybindings/useKeybindings.ts
```

新增快捷键：

1. KeybindingCommand 增加 command
2. KEYBINDINGS 增加 label/keys/macKeys
3. useKeybindings handlers 增加 command handler
4. KeyboardShortcutsDialog 自动显示
5. 冲突检测检查重复

平台映射：

- Windows/Linux Ctrl
- macOS Cmd

## 6. 测试

最小验证：

```bash
npm run typecheck
npm run build
npm --prefix service run build
cd mobile
npx tsc --noEmit -p tsconfig.json
```

手工验证：

- open folder
- worktree list/create/open
- terminal create/write/resize/close
- agent launch/status
- editor open/save
- Git status/diff/stage/unstage/commit
- orchestration task/dispatch/heartbeat/inbox/worker_done
- remote connect/ping
- app/mock health/rpc
- plugin activate

## 7. 文档

每个功能模块应记录：

- scope
- acceptance
- decision
- review
- completion
- changes

当前编号：

```text
docs/development/000001-runtime-rpc
...
docs/development/000010-bots-external-conversations
```

## 8. Commit

```bash
git add -A
git commit -m "feat: add <feature>" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

## 9. Push

```bash
git push -u origin public
```

## 10. Public repo

公开 repo：

```text
https://github.com/qinchao0715/agentra
```

公开 branch：

```text
public
```
