import type { AgentProvider, AgentStatus } from '../../shared/rpc-contract'

export interface AgentProviderAdapter {
  parseStatus(output: string): AgentStatus | null
}

const claudeAdapter: AgentProviderAdapter = {
  parseStatus(output) {
    const lower = output.toLowerCase()
    if (
      lower.includes('permission') ||
      lower.includes('approve') ||
      lower.includes('allow')
    ) {
      return 'waiting'
    }
    if (
      lower.includes('ready') ||
      lower.includes('done') ||
      lower.includes('completed')
    ) {
      return 'done'
    }
    return output.trim().length > 0 ? 'working' : null
  }
}

const codexAdapter: AgentProviderAdapter = {
  parseStatus(output) {
    const lower = output.toLowerCase()
    if (
      lower.includes('approval') ||
      lower.includes('permission') ||
      lower.includes('confirm')
    ) {
      return 'waiting'
    }
    if (
      lower.includes('complete') ||
      lower.includes('done') ||
      lower.includes('ready')
    ) {
      return 'done'
    }
    return output.trim().length > 0 ? 'working' : null
  }
}

export const agentProviderAdapters: Record<
  AgentProvider,
  AgentProviderAdapter
> = {
  claude: claudeAdapter,
  codex: codexAdapter
}
