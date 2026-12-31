# 插件开发

## 1. 目录

```text
plugins/<id>/plugin.json
plugins/<id>/index.js
```

## 2. manifest

```json
{
  "id": "example",
  "name": "Example plugin",
  "version": "0.1.0",
  "entry": "index.js"
}
```

## 3. entry

```js
export function activate(context) {
  context.registerCommand('example.command', 'Example command')
  context.registerView('example.view', 'Example view')
  context.registerStatusBar('example.status', 'Example status')
}
```

## 4. context

```ts
interface PluginContext {
  registerCommand(id: string, label: string): void
  registerView(id: string, label: string): void
  registerStatusBar(id: string, label: string): void
}
```

## 5. activate

Workbench Plugins card：

- plugin list
- inactive
- Activate
- active

## 6. 当前边界

当前 plugin manager：

- dynamic import
- activate
- commands/views/status
- no deactivate
- no permission
- no sandbox
- no plugin UI rendering
