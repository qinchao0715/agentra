import { execFile } from 'child_process'
import { relative } from 'path'
import type {
  GitStatusEntry,
  GitStatusResult
} from '../../shared/rpc-contract'

function runGit(repoPath: string, args: string[]): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    execFile('git', args, { cwd: repoPath }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(stderr.trim() || error.message))
        return
      }
      resolvePromise(stdout)
    })
  })
}

export function parseGitStatus(output: string): GitStatusResult {
  let branch = 'HEAD'
  let ahead = 0
  let behind = 0
  const entries: GitStatusEntry[] = []
  for (const line of output.split(/\r?\n/)) {
    if (line.startsWith('# branch.head ')) {
      branch = line.slice('# branch.head '.length)
      continue
    }
    if (line.startsWith('# branch.ab ')) {
      const match = line.match(/\+(\d+) -(\d+)/)
      if (match) {
        ahead = Number(match[1])
        behind = Number(match[2])
      }
      continue
    }
    if (line.startsWith('? ')) {
      entries.push({
        path: line.slice(2),
        index: '?',
        worktree: '?',
        status: '??'
      })
      continue
    }
    if (line.startsWith('! ')) continue
    const separator = line.indexOf('\t')
    const path = separator === -1 ? '' : line.slice(separator + 1)
    let index = ' '
    let worktree = ' '
    if (line.startsWith('1 ') || line.startsWith('2 ')) {
      index = line[2]
      worktree = line[3]
    } else if (line.startsWith('u ')) {
      index = line[2]
      worktree = line[3]
    }
    if (!path) continue
    entries.push({
      path,
      index,
      worktree,
      status: `${index}${worktree}`
    })
  }
  return { branch, ahead, behind, entries }
}

export async function gitStatus(repoPath: string): Promise<GitStatusResult> {
  const output = await runGit(repoPath, ['status', '--porcelain=v2', '-b'])
  return parseGitStatus(output)
}

export async function gitDiff(
  repoPath: string,
  filePath?: string
): Promise<string> {
  const args = ['diff']
  if (filePath) args.push('--', filePath)
  const unstaged = await runGit(repoPath, args)
  const stagedArgs = ['diff', '--cached']
  if (filePath) stagedArgs.push('--', filePath)
  const staged = await runGit(repoPath, stagedArgs)
  return `${unstaged}${staged ? `\n--- staged ---\n${staged}` : ''}`
}

export async function gitStage(
  repoPath: string,
  paths: string[]
): Promise<void> {
  await runGit(repoPath, ['add', '--', ...paths])
}

export async function gitUnstage(
  repoPath: string,
  paths: string[]
): Promise<void> {
  await runGit(repoPath, ['reset', '--', ...paths])
}

export async function gitCommit(
  repoPath: string,
  message: string
): Promise<string> {
  return runGit(repoPath, ['commit', '-m', message])
}

export async function gitPush(repoPath: string): Promise<string> {
  return runGit(repoPath, ['push'])
}

export async function gitConflicts(repoPath: string): Promise<string[]> {
  const output = await runGit(repoPath, [
    'diff',
    '--name-only',
    '--diff-filter=U'
  ])
  return output.split(/\r?\n/).map((path) => path.trim()).filter(Boolean)
}

export async function gitOriginalFile(
  repoPath: string,
  filePath: string
): Promise<string> {
  const relativePath = relative(repoPath, filePath).replace(/\\/g, '/')
  return runGit(repoPath, ['show', `HEAD:${relativePath}`])
}

export async function gitResolveConflict(
  repoPath: string,
  filePath: string,
  side: 'ours' | 'theirs'
): Promise<void> {
  await runGit(repoPath, ['checkout', `--${side}`, '--', filePath])
  await runGit(repoPath, ['add', '--', filePath])
}
