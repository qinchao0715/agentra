import { execFile } from 'child_process'
import { isAbsolute, join, relative, resolve, sep } from 'path'
import { readFile } from 'fs/promises'
import { parse } from 'yaml'
import type { WorktreeInfo } from '../../shared/rpc-contract'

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

function runGitOptional(
  repoPath: string,
  args: string[]
): Promise<{ ok: boolean; stdout: string }> {
  return new Promise((resolvePromise) => {
    execFile('git', args, { cwd: repoPath }, (error, stdout) => {
      resolvePromise({ ok: !error, stdout })
    })
  })
}

function runGhOptional(
  repoPath: string,
  args: string[]
): Promise<{ ok: boolean; stdout: string }> {
  return new Promise((resolvePromise) => {
    execFile('gh', args, { cwd: repoPath }, (error, stdout) => {
      resolvePromise({ ok: !error, stdout })
    })
  })
}

function parseGitHubRepoSlug(remoteUrl: string): string | null {
  const https = remoteUrl.match(/github\.com[/:]([^/]+)\/([^/.]+)(?:\.git)?/)
  if (https) return `${https[1]}/${https[2]}`
  return null
}

async function assertNoPrHistory(
  repoPath: string,
  branch: string
): Promise<void> {
  const remote = await runGitOptional(repoPath, [
    'remote',
    'get-url',
    'origin'
  ])
  if (!remote.ok) return
  const slug = parseGitHubRepoSlug(remote.stdout.trim())
  if (!slug) return
  const prs = await runGhOptional(repoPath, [
    'pr',
    'list',
    '--repo',
    slug,
    '--state',
    'all',
    '--json',
    'headRefName'
  ])
  if (!prs.ok) return
  try {
    const entries = JSON.parse(prs.stdout) as Array<{ headRefName?: string }>
    if (entries.some((entry) => entry.headRefName === branch)) {
      throw new Error(`PR history already uses branch: ${branch}`)
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith('PR history already uses branch')
    ) {
      throw error
    }
  }
}

function runSetupHook(repoPath: string, targetPath: string): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    void readFile(join(repoPath, 'orca.yaml'), 'utf8')
      .then((content) => {
        const config = parse(content) as {
          setup?: string | { command?: string }
        }
        const command =
          typeof config.setup === 'string'
            ? config.setup
            : config.setup?.command
        if (!command) {
          resolvePromise()
          return
        }
        const shell =
          process.platform === 'win32' ? 'cmd.exe' : '/bin/bash'
        const args =
          process.platform === 'win32'
            ? ['/d', '/s', '/c', command]
            : ['-lc', command]
        execFile(shell, args, { cwd: targetPath }, (error, _stdout, stderr) => {
          if (error) {
            reject(new Error(stderr.trim() || error.message))
            return
          }
          resolvePromise()
        })
      })
      .catch((error) => {
        if (
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === 'ENOENT'
        ) {
          resolvePromise()
          return
        }
        reject(error)
      })
  })
}

export function parseWorktreePorcelain(output: string): WorktreeInfo[] {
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

export async function listWorktrees(repoPath: string): Promise<WorktreeInfo[]> {
  const output = await runGit(repoPath, ['worktree', 'list', '--porcelain'])
  return parseWorktreePorcelain(output)
}

export async function createWorktree(
  repoPath: string,
  path: string,
  branch: string,
  base?: string,
  reuseExisting?: boolean,
  allowStaleBase?: boolean,
  runSetup?: boolean
): Promise<WorktreeInfo> {
  const targetPath = resolve(repoPath, path)
  const head = await runGitOptional(repoPath, [
    'rev-parse',
    '--verify',
    'HEAD'
  ])
  if (!head.ok) {
    throw new Error(
      'Cannot create worktree: repository has no initial commit. Create an initial commit first.'
    )
  }
  const repoParent = resolve(repoPath, '..')
  const relativeTarget = relative(repoParent, targetPath)
  if (
    relativeTarget === '..' ||
    relativeTarget.startsWith(`..${sep}`) ||
    isAbsolute(relativeTarget)
  ) {
    throw new Error('Worktree path must remain under the repository parent')
  }
  let args: string[]
  if (reuseExisting) {
    const localBranch = await runGitOptional(repoPath, [
      'show-ref',
      '--verify',
      '--quiet',
      `refs/heads/${branch}`
    ])
    if (!localBranch.ok) {
      throw new Error(`Existing local branch not found: ${branch}`)
    }
    args = ['worktree', 'add', targetPath, branch]
  } else {
    const localBranch = await runGitOptional(repoPath, [
      'show-ref',
      '--verify',
      '--quiet',
      `refs/heads/${branch}`
    ])
    if (localBranch.ok) {
      throw new Error(`Local branch already exists: ${branch}`)
    }
    const remoteBranch = await runGitOptional(repoPath, [
      'ls-remote',
      '--heads',
      'origin',
      `refs/heads/${branch}`
    ])
    if (remoteBranch.ok && remoteBranch.stdout.trim()) {
      throw new Error(`Remote branch already exists: ${branch}`)
    }
    await assertNoPrHistory(repoPath, branch)
    if (base && !allowStaleBase) {
      await runGitOptional(repoPath, ['fetch', 'origin'])
      const drift = await runGitOptional(repoPath, [
        'rev-list',
        '--left-right',
        '--count',
        `${base}...HEAD`
      ])
      if (drift.ok) {
        const [left] = drift.stdout.trim().split(/\s+/).map(Number)
        if (left > 20) {
          throw new Error(
            `Stale base: ${base} is ${left} commits ahead of HEAD`
          )
        }
      }
    }
    args = ['worktree', 'add', '-b', branch, targetPath]
    if (base) args.push(base)
  }
  await runGit(repoPath, args)
  const worktrees = await listWorktrees(repoPath)
  const created = worktrees.find(
    (entry) => resolve(entry.path) === targetPath
  )
  if (!created) {
    throw new Error(`Git worktree was created but could not be listed: ${targetPath}`)
  }
  if (runSetup) await runSetupHook(repoPath, targetPath)
  return created
}

export async function removeWorktree(
  repoPath: string,
  path: string
): Promise<void> {
  const targetPath = resolve(repoPath, path)
  await runGit(repoPath, ['worktree', 'remove', '--force', targetPath])
}
