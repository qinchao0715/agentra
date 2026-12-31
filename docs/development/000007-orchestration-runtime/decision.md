# 000007 decisions

Status: current

## D-001: SQLite persistence

Decision: use `node:sqlite` DatabaseSync for task, dispatch and message tables.

Reason: orchestration state must survive app restart. SQLite is a single-file,
local-first persistence boundary.

## D-002: Minimal protocol

Decision: first protocol supports task, dispatch, heartbeat, inbox, ask,
worker_done and report.

Reason: DAG, keepalive, stale-base, decision gate reply and retries are separate
later behaviors.
