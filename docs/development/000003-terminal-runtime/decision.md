# 000003 decisions

Status: current

## D-001: System shell + node-pty

Decision: first terminal uses node-pty with COMSPEC/SHELL.

Reason: this proves PTY create/write/resize/close and xterm output. Detached
daemon, Rust PTY host and process hosting are separate later features.

## D-002: Runtime output sink

Decision: runtime session onData writes through an output sink to
`terminal:data`.

Reason: renderer must not access node-pty. Main owns PTY sessions and pushes
output through one typed event channel.

## D-003: Use winpty on Windows

Decision: set `useConpty: false` on Windows.

Reason: direct node-pty ConPTY testing produced `AttachConsole failed` in
`conpty_console_list_agent` after shell close. winpty fallback completed
create/write/resize/close without that error.
