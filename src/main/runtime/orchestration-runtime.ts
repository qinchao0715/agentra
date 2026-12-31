import { DatabaseSync } from 'node:sqlite'
import type {
  OrchestrationDispatch,
  OrchestrationMessage,
  OrchestrationTask,
  TaskStatus
} from '../../shared/rpc-contract'

function now(): string {
  return new Date().toISOString()
}

export class OrchestrationRuntime {
  private db: DatabaseSync

  constructor(dbPath: string) {
    this.db = new DatabaseSync(dbPath)
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS dispatches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        worker_handle TEXT NOT NULL,
        status TEXT NOT NULL,
        last_heartbeat_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        thread TEXT NOT NULL,
        from_handle TEXT NOT NULL,
        to_handle TEXT NOT NULL,
        type TEXT NOT NULL,
        body TEXT NOT NULL,
        payload TEXT NOT NULL,
        read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS task_deps (
        task_id INTEGER NOT NULL,
        depends_on INTEGER NOT NULL,
        PRIMARY KEY (task_id, depends_on)
      );
    `)
  }

  taskCreate(title: string, description: string): OrchestrationTask {
    const timestamp = now()
    const result = this.db
      .prepare(
        'INSERT INTO tasks (title, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(title, description, 'pending', timestamp, timestamp)
    return this.taskGet(Number(result.lastInsertRowid))
  }

  taskList(): OrchestrationTask[] {
    return this.db
      .prepare('SELECT * FROM tasks ORDER BY id ASC')
      .all()
      .map((row) => this.mapTask(row))
  }

  taskUpdate(taskId: number, status: TaskStatus): void {
    if (status === 'ready') {
      const incomplete = this.db
        .prepare(
          `SELECT COUNT(*) AS count FROM task_deps d
           JOIN tasks t ON t.id = d.depends_on
           WHERE d.task_id = ? AND t.status != 'completed'`
        )
        .get(taskId) as { count: number }
      if (incomplete.count > 0) {
        throw new Error(`Task ${taskId} has incomplete dependencies`)
      }
    }
    this.db
      .prepare('UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, now(), taskId)
  }

  taskAddDependency(taskId: number, dependsOn: number): void {
    this.taskGet(taskId)
    this.taskGet(dependsOn)
    this.db
      .prepare(
        'INSERT OR IGNORE INTO task_deps (task_id, depends_on) VALUES (?, ?)'
      )
      .run(taskId, dependsOn)
  }

  dispatchCreate(taskId: number, workerHandle: string): OrchestrationDispatch {
    const task = this.taskGet(taskId)
    const timestamp = now()
    const result = this.db
      .prepare(
        'INSERT INTO dispatches (task_id, worker_handle, status, last_heartbeat_at, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(taskId, workerHandle, 'dispatched', null, timestamp)
    this.taskUpdate(taskId, 'dispatched')
    const dispatch = this.dispatchGet(Number(result.lastInsertRowid))
    if (!task) throw new Error(`Task not found: ${taskId}`)
    return dispatch
  }

  heartbeat(dispatchId: number): void {
    this.db
      .prepare(
        'UPDATE dispatches SET last_heartbeat_at = ? WHERE id = ?'
      )
      .run(now(), dispatchId)
  }

  inbox(handle: string): OrchestrationMessage[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM messages WHERE to_handle = ? AND read = 0 ORDER BY id ASC'
      )
      .all(handle)
    this.db
      .prepare(
        'UPDATE messages SET read = 1 WHERE to_handle = ? AND read = 0'
      )
      .run(handle)
    return rows.map((row) => this.mapMessage(row))
  }

  ask(
    thread: string,
    fromHandle: string,
    toHandle: string,
    body: string
  ): OrchestrationMessage {
    const timestamp = now()
    const result = this.db
      .prepare(
        'INSERT INTO messages (thread, from_handle, to_handle, type, body, payload, read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        thread,
        fromHandle,
        toHandle,
        'decision_gate',
        body,
        '{}',
        0,
        timestamp
      )
    return this.messageGet(Number(result.lastInsertRowid))
  }

  workerDone(
    dispatchId: number,
    reportPath: string,
    summary: string
  ): void {
    const dispatch = this.dispatchGet(dispatchId)
    const timestamp = now()
    this.db
      .prepare('UPDATE dispatches SET status = ? WHERE id = ?')
      .run('completed', dispatchId)
    this.taskUpdate(dispatch.taskId, 'completed')
    this.db
      .prepare(
        'INSERT INTO messages (thread, from_handle, to_handle, type, body, payload, read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        `task-${dispatch.taskId}`,
        dispatch.workerHandle,
        'coordinator',
        'worker_done',
        summary,
        JSON.stringify({ reportPath }),
        0,
        timestamp
      )
  }

  report(taskId: number): {
    task: OrchestrationTask
    dispatches: OrchestrationDispatch[]
    messages: OrchestrationMessage[]
  } {
    const task = this.taskGet(taskId)
    const dispatches = this.db
      .prepare('SELECT * FROM dispatches WHERE task_id = ? ORDER BY id ASC')
      .all(taskId)
      .map((row) => this.mapDispatch(row))
    const messages = this.db
      .prepare(
        'SELECT * FROM messages WHERE thread = ? ORDER BY id ASC'
      )
      .all(`task-${taskId}`)
      .map((row) => this.mapMessage(row))
    return { task, dispatches, messages }
  }

  close(): void {
    this.db.close()
  }

  private taskGet(taskId: number): OrchestrationTask {
    const row = this.db
      .prepare('SELECT * FROM tasks WHERE id = ?')
      .get(taskId)
    if (!row) throw new Error(`Task not found: ${taskId}`)
    return this.mapTask(row)
  }

  private dispatchGet(dispatchId: number): OrchestrationDispatch {
    const row = this.db
      .prepare('SELECT * FROM dispatches WHERE id = ?')
      .get(dispatchId)
    if (!row) throw new Error(`Dispatch not found: ${dispatchId}`)
    return this.mapDispatch(row)
  }

  private messageGet(messageId: number): OrchestrationMessage {
    const row = this.db
      .prepare('SELECT * FROM messages WHERE id = ?')
      .get(messageId)
    if (!row) throw new Error(`Message not found: ${messageId}`)
    return this.mapMessage(row)
  }

  private mapTask(row: unknown): OrchestrationTask {
    const value = row as Record<string, unknown>
    const taskId = Number(value.id)
    const dependencies = this.db
      .prepare('SELECT depends_on FROM task_deps WHERE task_id = ?')
      .all(taskId)
      .map((dep) => Number((dep as Record<string, unknown>).depends_on))
    return {
      id: taskId,
      title: String(value.title),
      description: String(value.description),
      status: String(value.status) as TaskStatus,
      createdAt: String(value.created_at),
      updatedAt: String(value.updated_at),
      dependencies
    }
  }

  private mapDispatch(row: unknown): OrchestrationDispatch {
    const value = row as Record<string, unknown>
    return {
      id: Number(value.id),
      taskId: Number(value.task_id),
      workerHandle: String(value.worker_handle),
      status: String(value.status),
      lastHeartbeatAt:
        value.last_heartbeat_at === null
          ? null
          : String(value.last_heartbeat_at),
      createdAt: String(value.created_at)
    }
  }

  private mapMessage(row: unknown): OrchestrationMessage {
    const value = row as Record<string, unknown>
    return {
      id: Number(value.id),
      thread: String(value.thread),
      fromHandle: String(value.from_handle),
      toHandle: String(value.to_handle),
      type: String(value.type),
      body: String(value.body),
      payload: String(value.payload),
      read: Number(value.read) === 1,
      createdAt: String(value.created_at)
    }
  }
}
