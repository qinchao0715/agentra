import { execFile } from 'node:child_process'

export interface WorktreeInfo {
  path: string
  head: string
  branch: string | null
  bare: boolean
  detached: boolean
  prunable: boolean
}

export function listWorktrees(repoPath: string): Promise<WorktreeInfo[]> {
  return new Promise((resolvePromise, reject) => {
    execFile(
      'git',
      ['worktree', 'list', '--porcelain'],
      { cwd: repoPath },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr.trim() || error.message))
          return
        }
        resolvePromise(parseWorktreePorcelain(stdout))
      }
    )
  })
}

function parseWorktreePorcelain(output: string): WorktreeInfo[] {
  return output
    .split(/\n\n+/)
    .map((record) => record.trim())
    .filter(Boolean)
    .map((record) => {
      const values = new Map<string, string>()
      for (const line of record.split(/\r?\n/)) {
        const separator = line.indexOf(' ')
        const key = separator === -1 ? line : line.slice(0, separator)
        const value = separator === -1 ? '' : line.slice(separator + 1)
        values.set(key, value)
      }
      const branch = values.get('branch')
      return {
        path: values.get('worktree') ?? '',
        head: values.get('HEAD') ?? '',
        branch: branch ? branch.replace(/^refs\/heads\//, '') : null,
        bare: values.has('bare'),
        detached: values.has('detached'),
        prunable: values.has('prunable')
      }
    })
    .filter((entry) => entry.path.length > 0)
}
