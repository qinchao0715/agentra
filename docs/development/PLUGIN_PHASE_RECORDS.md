# Plugin phase records

## P-01 Manifest

Status: implemented

- `plugin.json`
- id/name/version/entry
- plugin directory scan
- plugin list

Acceptance: main process scans plugins and returns typed plugin info.

## P-02 Activate context

Status: implemented

- `activate(context)`
- registerCommand
- registerView
- registerStatusBar
- example plugin

Acceptance: plugin can activate and contribute command/view/status.

## P-03 Renderer contributions

Status: pending

- command palette
- view panel
- status bar
- plugin view React component
- plugin command execute

Acceptance: plugin contributions appear and execute in renderer.

## P-04 Permission

Status: pending

- plugin permission manifest
- filesystem permission
- network permission
- RPC permission
- secret permission
- user approval

Acceptance: plugin cannot access uncontrolled main/server APIs.

## P-05 Sandbox

Status: pending

- isolated plugin process
- MessagePort
- limited preload
- CSP
- resource limits
- crash isolation

Acceptance: plugin crash cannot crash Electron main or renderer.

## P-06 Install/update

Status: pending

- install from folder
- install from registry
- update
- disable/uninstall
- signature verification
- version compatibility

Acceptance: plugin lifecycle is safe and reversible.

## P-07 Server plugins

Status: pending

- server plugin manifest
- server plugin entry
- RPC contribution
- webhook contribution
- bot contribution
- cloud plugin

Acceptance: server plugins can contribute RPC/webhook/bot without changing
core server.
