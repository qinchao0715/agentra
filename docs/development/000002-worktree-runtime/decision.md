# 000002 decisions

Status: current

## D-001: Minimal create behavior

Decision: first create a new branch from HEAD or an optional base.

Reason: branch reuse, stale-base guard and PR-history collision handling are
separate future behaviors. The first worktree flow must prove Git subprocess,
runtime, preload and UI integration.

## D-002: Worktree open sets workspace root

Decision: opening a worktree updates the runtime workspace root and renderer
root.

Reason: existing file APIs require a workspace root. This reuses the existing
path security boundary instead of adding a second file authorization system.

## D-003: Surface worktree errors in UI

Decision: show worktree list/create/open errors in the Worktrees card.

Reason: Git subprocess failures are actionable and must not be hidden as
unhandled promise rejections. A non-Git folder should still open as a normal
workspace, with a worktree error shown separately.
