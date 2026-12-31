# 000006 decisions

Status: current

## D-001: Git subprocess in runtime

Decision: git commands run in main/runtime, never renderer.

Reason: subprocess, cwd, environment and errors belong in main. Renderer uses
typed runtime methods.

## D-002: Minimal status parser

Decision: first status parser uses `git status --porcelain=v1 -b`.

Reason: this proves branch/ahead/behind/index/worktree state. Porcelain v2
and rename/copy parsing are future work.
