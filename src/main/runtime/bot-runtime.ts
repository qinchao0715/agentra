import { DatabaseSync } from 'node:sqlite'
import { createServer, type IncomingMessage, type ServerResponse } from 'http'
import { createHmac, timingSafeEqual } from 'crypto'
import { execFile } from 'child_process'
import type { ExternalConversation } from '../../shared/rpc-contract'

function now(): string {
  return new Date().toISOString()
}

export class BotRuntime {
  private db: DatabaseSync
  private server: ReturnType<typeof createServer> | null = null
  private webhookSecret: string | null = null

  constructor(dbPath: string) {
    this.db = new DatabaseSync(dbPath)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS external_conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        provider TEXT NOT NULL,
        external_id TEXT NOT NULL,
        project TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)
  }

  createConversation(
    provider: string,
    externalId: string,
    project: string
  ): ExternalConversation {
    const timestamp = now()
    const result = this.db
      .prepare(
        'INSERT INTO external_conversations (provider, external_id, project, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(provider, externalId, project, 'received', timestamp, timestamp)
    return this.getConversation(Number(result.lastInsertRowid))
  }

  listConversations(): ExternalConversation[] {
    return this.db
      .prepare('SELECT * FROM external_conversations ORDER BY id ASC')
      .all()
      .map((row) => this.mapConversation(row))
  }

  updateStatus(conversationId: number, status: string): void {
    this.db
      .prepare(
        'UPDATE external_conversations SET status = ?, updated_at = ? WHERE id = ?'
      )
      .run(status, now(), conversationId)
  }

  async startWebhook(port: number, secret?: string): Promise<number> {
    if (this.server) throw new Error('Webhook server already running')
    this.server = createServer((request, response) => {
      void this.handleRequest(request, response)
    })
    this.webhookSecret = secret ?? null
    await new Promise<void>((resolve, reject) => {
      this.server?.once('error', reject)
      this.server?.listen(port, '127.0.0.1', () => resolve())
    })
    const address = this.server.address()
    if (!address || typeof address === 'string') {
      throw new Error('Webhook server has no port')
    }
    return address.port
  }

  close(): void {
    this.server?.close()
    this.server = null
    this.db.close()
  }

  createPr(
    repoPath: string,
    branch: string,
    title: string,
    body: string
  ): Promise<string> {
    return this.runGh(repoPath, [
      'pr',
      'create',
      '--head',
      branch,
      '--title',
      title,
      '--body',
      body
    ])
  }

  prChecks(repoPath: string, prUrl: string): Promise<string> {
    return this.runGh(repoPath, ['pr', 'checks', prUrl])
  }

  reply(repoPath: string, prUrl: string, comment: string): Promise<void> {
    return this.runGh(repoPath, [
      'pr',
      'comment',
      prUrl,
      '--body',
      comment
    ]).then(() => undefined)
  }

  private async handleRequest(
    request: IncomingMessage,
    response: ServerResponse
  ): Promise<void> {
    if (request.method === 'GET' && request.url === '/health') {
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ ok: true }))
      return
    }
    if (
      request.method !== 'POST' ||
      !['/github', '/slack', '/linear'].includes(request.url ?? '')
    ) {
      response.writeHead(404)
      response.end()
      return
    }
    try {
      const body = await this.readBody(request)
      if (this.webhookSecret) {
        const signature = request.headers['x-hub-signature-256']
        if (typeof signature !== 'string') {
          response.writeHead(401)
          response.end('Missing GitHub signature')
          return
        }
        const expected = `sha256=${createHmac('sha256', this.webhookSecret)
          .update(body)
          .digest('hex')}`
        const actualBuffer = Buffer.from(signature)
        const expectedBuffer = Buffer.from(expected)
        if (
          actualBuffer.length !== expectedBuffer.length ||
          !timingSafeEqual(actualBuffer, expectedBuffer)
        ) {
          response.writeHead(401)
          response.end('Invalid GitHub signature')
          return
        }
      }
      const payload = JSON.parse(body) as {
        issue?: { number?: number }
        repository?: { full_name?: string }
      }
      if (request.url === '/slack') {
        const event = (
          payload as {
            event?: { channel?: string; ts?: string; user?: string }
          }
        ).event
        if (!event?.channel || !event?.ts) {
          response.writeHead(400)
          response.end('Missing Slack event')
          return
        }
        this.createConversation(
          'slack',
          `${event.channel}:${event.ts}`,
          `slack:${event.channel}`
        )
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end(JSON.stringify({ ok: true }))
        return
      }
      if (request.url === '/linear') {
        const linear = payload as {
          data?: { id?: string; team?: { key?: string }; identifier?: string }
        }
        const externalId =
          linear.data?.identifier || linear.data?.id
        if (!externalId) {
          response.writeHead(400)
          response.end('Missing Linear issue')
          return
        }
        this.createConversation(
          'linear',
          externalId,
          `linear:${linear.data?.team?.key || 'unknown'}`
        )
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end(JSON.stringify({ ok: true }))
        return
      }
      const issueNumber = payload.issue?.number
      const repository = payload.repository?.full_name
      if (!issueNumber || !repository) {
        response.writeHead(400)
        response.end('Missing issue/repository')
        return
      }
      this.createConversation(
        'github',
        `${repository}#${issueNumber}`,
        repository
      )
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ ok: true }))
    } catch (error) {
      response.writeHead(400)
      response.end(String(error))
    }
  }

  private readBody(request: IncomingMessage): Promise<string> {
    return new Promise((resolve, reject) => {
      let body = ''
      request.on('data', (chunk) => {
        body += String(chunk)
      })
      request.on('end', () => resolve(body))
      request.on('error', reject)
    })
  }

  private getConversation(conversationId: number): ExternalConversation {
    const row = this.db
      .prepare('SELECT * FROM external_conversations WHERE id = ?')
      .get(conversationId)
    if (!row) throw new Error(`Conversation not found: ${conversationId}`)
    return this.mapConversation(row)
  }

  private mapConversation(row: unknown): ExternalConversation {
    const value = row as Record<string, unknown>
    return {
      id: Number(value.id),
      provider: String(value.provider),
      externalId: String(value.external_id),
      project: String(value.project),
      status: String(value.status),
      createdAt: String(value.created_at),
      updatedAt: String(value.updated_at)
    }
  }

  private runGh(repoPath: string, args: string[]): Promise<string> {
      return new Promise((resolvePromise, reject) => {
        execFile('gh', args, { cwd: repoPath }, (error, stdout, stderr) => {
          if (error) {
            reject(new Error(stderr.trim() || error.message))
            return
          }
          resolvePromise(stdout.trim())
        })
      })
    }
}
