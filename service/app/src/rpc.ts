import type { RpcHandler } from '../../shared/rpc.js'
import { listWorktrees } from './git.js'

export const appRpcHandler: RpcHandler = async (method, params) => {
  if (method === 'ping') return 'pong'
  if (method === 'runtime.status') {
    return {
      name: 'agentra-app-service',
      version: '0.1.0',
      mode: 'actual'
    }
  }
  if (method === 'worktree.list') {
    const value = params as { repoPath?: string }
    if (!value.repoPath) throw new Error('repoPath is required')
    return listWorktrees(value.repoPath)
  }
  if (method === 'task.list') return []
  if (method === 'bot.listConversations') return []
  throw new Error(`Unknown app RPC method: ${method}`)
}
