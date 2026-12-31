export const mockWorktrees = [
  {
    path: 'C:/mock/worktree/main',
    head: '0123456789abcdef',
    branch: 'main',
    bare: false,
    detached: false,
    prunable: false
  },
  {
    path: 'C:/mock/worktree/feature',
    head: 'fedcba9876543210',
    branch: 'feature/mock',
    bare: false,
    detached: false,
    prunable: false
  }
]

export const mockTasks = [
  {
    id: 1,
    title: 'Mock task',
    description: 'Mock orchestration task',
    status: 'ready',
    createdAt: '2027-01-01T00:00:00Z',
    updatedAt: '2027-01-01T00:00:00Z',
    dependencies: []
  }
]

export const mockConversations = [
  {
    id: 1,
    provider: 'github',
    externalId: 'owner/repo#42',
    project: 'owner/repo',
    status: 'received',
    createdAt: '2027-01-01T00:00:00Z',
    updatedAt: '2027-01-01T00:00:00Z'
  }
]
