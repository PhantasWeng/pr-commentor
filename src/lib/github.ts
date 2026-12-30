import { GitHubCommit, GitHubFile, GitHubPR } from '../types/github'
import { PageTarget } from '../types/messages'

/** The changes a title or description is written from. */
export interface ChangeSource {
  /** Null on compare pages, where the PR does not exist yet. */
  pr: GitHubPR | null
  commits: GitHubCommit[]
  files: GitHubFile[]
  base: string
  head: string
}

const API = 'https://api.github.com'

function headersFor(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

async function getJson<T>(url: string, headers: HeadersInit): Promise<T> {
  const response = await throwIfNotOk(await fetch(url, { headers }))
  return (await response.json()) as T
}

export async function fetchChanges(target: PageTarget, token: string): Promise<ChangeSource> {
  if (!token) throw new Error('GitHub token not configured. Please open the extension settings.')

  const { owner, repo, pullNumber, head } = target
  const headers = headersFor(token)
  const repoUrl = `${API}/repos/${owner}/${repo}`

  if (pullNumber !== undefined) {
    const prUrl = `${repoUrl}/pulls/${pullNumber}`
    const [pr, commits, files] = await Promise.all([
      getJson<GitHubPR>(prUrl, headers),
      fetchAll<GitHubCommit>(`${prUrl}/commits`, headers),
      fetchAll<GitHubFile>(`${prUrl}/files`, headers),
    ])
    return { pr, commits, files, base: pr.base.ref, head: pr.head.ref }
  }

  if (head === undefined) throw new Error('Invalid payload: must provide pullNumber or head.')

  const base = target.base ?? (await getJson<{ default_branch: string }>(repoUrl, headers)).default_branch
  const data = await getJson<{ commits: GitHubCommit[]; files?: GitHubFile[] }>(
    `${repoUrl}/compare/${encodeURIComponent(base)}...${encodeURIComponent(head)}`,
    headers
  )
  return { pr: null, commits: data.commits, files: data.files ?? [], base, head }
}

async function fetchAll<T>(url: string, headers: HeadersInit): Promise<T[]> {
  const all: T[] = []
  const perPage = 25

  for (let page = 1; ; page++) {
    const batch = await getJson<T[]>(`${url}?per_page=${perPage}&page=${page}`, headers)
    all.push(...batch)
    if (batch.length < perPage) return all
  }
}

export interface GitHubAccount {
  login: string
  avatarUrl: string
  /** Null for fine-grained tokens, which do not report their permissions. */
  scopes: string[] | null
  /** Null when the token does not expire. */
  expiresAt: Date | null
}

/** Look up who a token belongs to and what it may do. */
export async function fetchAccount(token: string): Promise<GitHubAccount> {
  const response = await throwIfNotOk(await fetch(`${API}/user`, { headers: headersFor(token) }))
  const user = (await response.json()) as { login: string; avatar_url: string }
  const scopes = response.headers.get('x-oauth-scopes')
  // e.g. "2026-12-31 08:00:00 UTC"
  const expiry = response.headers.get('github-authentication-token-expiration')
  const expiresAt = expiry ? new Date(expiry.replace(' ', 'T').replace(' UTC', 'Z')) : null
  return {
    login: user.login,
    avatarUrl: user.avatar_url,
    scopes: scopes === null ? null : scopes.split(',').map((s) => s.trim()).filter(Boolean),
    expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
  }
}

async function throwIfNotOk(response: Response): Promise<Response> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { message?: string }
    const msg = body.message ?? ''

    switch (response.status) {
      case 401:
        throw new Error(
          'GitHub token is invalid or expired (401). Please update it in the extension settings.'
        )
      case 403:
        throw new Error(
          'GitHub API access denied (403). Your token may have hit the rate limit, or lacks required permissions.'
        )
      case 404:
        throw new Error(
          `GitHub API 404 on: ${response.url} — ` +
          `If this is a private repo, ensure your token has "repo" scope (classic) ` +
          `or "Pull requests: Read" + "Contents: Read" (fine-grained).`
        )
      default:
        throw new Error(`GitHub API error ${response.status}: ${msg}`)
    }
  }
  return response
}
