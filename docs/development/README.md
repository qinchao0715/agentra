# Dear Electron development ledger

This directory is the traceable development ledger for the Orca-inspired
desktop editor roadmap.

## Numbering

Each feature module has a stable six-digit sequence:

- `000001` - Minimal Runtime/RPC boundary
- `000002` - Worktree runtime
- `000003` - Terminal runtime
- `000004` - Agent runtime
- `000005` - Editor runtime
- `000006` - Git runtime
- `000007` - Orchestration runtime
- `000008` - Remote runtime
- `000009` - Mobile companion
- `000010` - Bots and external conversations

Numbers never change. A later feature receives the next number.

## Required records

Each feature directory contains:

- `README.md` - scope, acceptance criteria, implementation plan
- `decision.md` - important architecture/design decisions
- `review.md` - review checklist and findings
- `completion.md` - completed behavior, verification, known gaps
- `changes.md` - file/commit mapping and traceability

For a feature that is not complete, `review.md` and `completion.md` contain
`Status: pending`.

## Traceability rule

Every code change for a feature must map to:

1. feature number
2. file path
3. reason
4. commit hash when committed

The `changes.md` file is the source of truth for this mapping.

## Current baseline

The current `dear-electron` repository has no commits. Its current branch is
`master`, and all project files are untracked. Therefore the initial
traceability baseline is the current file set, not a Git commit hash.

## Roadmap

See [ROADMAP.md](./ROADMAP.md) for module dependencies and first deliverables.
