# 000001 change map

Status: current

| File | Change | Reason | Commit |
|---|---|---|---|
| `src/shared/rpc-contract.ts` | add shared runtime method contract | typed runtime boundary | pending commit |
| `src/main/runtime/orca-runtime.ts` | add runtime service | centralize existing behavior | pending commit |
| `src/main/index.ts` | replace direct handlers with runtime dispatch | one IPC transport | pending commit |
| `src/preload/index.ts` | replace direct invokes with runtime request | typed bridge | pending commit |
| `tsconfig.node.json` | include shared contract | node typecheck | pending commit |
| `tsconfig.web.json` | include shared contract | web/preload typecheck | pending commit |
| `docs/development/README.md` | add development ledger rules | traceability | pending commit |
| `docs/development/ROADMAP.md` | add numbered roadmap | feature sequencing | pending commit |
| `docs/development/000001-runtime-rpc/*` | add feature plan/decision/review/completion/change records | audit trail | pending commit |
