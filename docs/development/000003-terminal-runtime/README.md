# 000003 - Terminal runtime

Status: completed

Goal: add terminal create/attach/write/resize/close lifecycle and a detached
terminal daemon boundary.

## Scope

- node-pty system shell
- runtime terminal create/write/resize/close
- preload terminal data event
- xterm React panel
- terminal output subscription
- terminal cwd

## Acceptance

- create terminal returns id/pid
- xterm receives shell output
- typing sends input to PTY
- resize updates PTY
- close kills PTY
- root change remounts terminal with new cwd
- typecheck/build pass
