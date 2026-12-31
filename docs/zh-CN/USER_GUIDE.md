# Agentra 使用教程

## 1. 启动

```bash
cd C:\workspace\vscode\dear-electron
npm run dev
```

## 2. Code 页面

Code 页面负责：

- 文件树
- Monaco 编辑器
- terminal
- source control
- agent

### 2.1 打开工作区

点击顶部 folder icon，选择文件夹。

无 workspace 时，主区域显示 Open folder 卡片。

### 2.2 文件编辑

- 文件树点击文件打开
- Monaco 编辑
- Ctrl/Cmd+S 保存
- dirty 状态显示 ●
- tabs 可关闭

### 2.3 Terminal

Terminal 使用 node-pty + xterm。

- 输入命令
- resize
- file path link
- OSC 8 web link
- Cascadia Mono font

### 2.4 Agent

Agent section：

- Claude
- Codex
- launch command
- status working/done/waiting
- unread
- mark read

Agent launch 写入当前 terminal。

## 3. Workbench 页面

Workbench 页面是三栏工作台：

- 左栏：workspace/worktree/agent
- 中栏：project overview/source control/orchestration/remote/bots
- 右栏：active details/plugins

左右 divider 可拖拽。

### 3.1 Worktree

Worktree section：

- list
- create
- open
- remove
- reuse existing branch
- stale base
- setup hook

### 3.2 Source control

Source control section：

- current workspace
- Open Git folder
- branch/ahead/behind
- staged changes
- changes
- merge changes
- Diff
- Commit
- Push

Git diff 需要当前 workspace 是 Git repo 根目录。

如果 `.git` 在嵌套 folder（例如 agentworld），使用 Open Git folder 选择该 folder 本身。

### 3.3 Orchestration

- task create/list/update
- dependency
- dispatch
- heartbeat
- inbox
- ask
- worker_done
- report

### 3.4 Remote

- connect WebSocket
- status
- request
- disconnect

### 3.5 Bots

- create conversation
- list/update status
- GitHub webhook
- Slack/Linear webhook
- signature
- start workflow
- create PR/checks/reply

### 3.6 Plugins

- plugin list
- activate
- commands/views/status

## 4. Service

app service：

```bash
npm --prefix service run start:app
```

mock service：

```bash
npm --prefix service run start:mock
```

端口：

- app 7788
- mock 7789

## 5. Mobile

```bash
cd mobile
npm start
```

当前 mobile：

- pairing URL
- pairing token
- WebSocket connect
- ping
- status/result/error
