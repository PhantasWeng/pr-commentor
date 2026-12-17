import { ExtensionMessage, MessageResponse, GeneratePayload, MenuData } from '../types/messages'
import { GitHubPR, GitHubCommit, GitHubFile } from '../types/github'
import { ExtensionSettings, ResponseLanguage, DEFAULT_MODEL } from '../types/settings'
import { SUMMARY_TEMPLATE_ID, Template, TemplateKind } from '../types/templates'
import { getSettings } from '../utils/storage'
import { getActiveTemplate, getTemplateState, setActiveTemplate } from '../utils/templates'
import { generateText } from '../providers'
import { PROVIDER_META } from '../providers/catalog'

function buildCompareApiUrl(owner: string, repo: string, base: string, head: string): string {
  return `https://api.github.com/repos/${owner}/${repo}/compare/${encodeURIComponent(base)}...${encodeURIComponent(head)}`
}

async function resolveCompareBase(owner: string, repo: string, base: string | undefined, headers: HeadersInit): Promise<string> {
  if (base) return base
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers })
  await throwIfNotOk(response)
  const data = (await response.json()) as { default_branch: string }
  return data.default_branch
}

function activeProvider(settings: ExtensionSettings): { apiKey: string; model: string } {
  const { apiKey, model } = settings.providers[settings.aiProvider]
  if (!apiKey) {
    const { label } = PROVIDER_META[settings.aiProvider]
    throw new Error(`${label} API key not configured. Please open the extension settings.`)
  }
  return { apiKey, model: model || DEFAULT_MODEL[settings.aiProvider] }
}

function getLanguageInstruction(language: ResponseLanguage): string {
  switch (language) {
    case 'traditional-chinese':
      return 'Please write the output in Traditional Chinese (繁體中文).'
    case 'simplified-chinese':
      return 'Please write the output in Simplified Chinese (简体中文).'
    case 'japanese':
      return 'Please write the output in Japanese (日本語).'
    case 'korean':
      return 'Please write the output in Korean (한국어).'
    case 'spanish':
      return 'Please write the output in Spanish (Español).'
    case 'portuguese':
      return 'Please write the output in Portuguese (Português).'
    case 'french':
      return 'Please write the output in French (Français).'
    case 'german':
      return 'Please write the output in German (Deutsch).'
    case 'italian':
      return 'Please write the output in Italian (Italiano).'
    case 'russian':
      return 'Please write the output in Russian (Русский).'
    case 'thai':
      return 'Please write the output in Thai (ไทย).'
    case 'vietnamese':
      return 'Please write the output in Vietnamese (Tiếng Việt).'
    case 'indonesian':
      return 'Please write the output in Indonesian (Bahasa Indonesia).'
    case 'turkish':
      return 'Please write the output in Turkish (Türkçe).'
    case 'dutch':
      return 'Please write the output in Dutch (Nederlands).'
    case 'english':
    default:
      return 'Please write the output in English.'
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.runtime.openOptionsPage()
})

chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage()
})

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, sender, sendResponse: (response: MessageResponse) => void) => {
    const result = handleMessage(message, sender)
    if (!result) return false

    result
      .then((data) => sendResponse({ success: true, data }))
      .catch((err: Error) => sendResponse({ success: false, error: err.message }))
    return true // Keep async channel open
  }
)

function handleMessage(message: ExtensionMessage, sender: chrome.runtime.MessageSender): Promise<unknown> | null {
  switch (message.type) {
    case 'GENERATE_SUMMARY':
      return handleGenerateSummary(message.payload)
    case 'GENERATE_TITLE':
      return handleGenerateTitle(message.payload)
    case 'GET_MENU':
      return getMenuData()
    case 'SET_ACTIVE_TEMPLATE':
      return setActiveTemplate(message.payload.kind, message.payload.id).then(() => null)
    case 'OPEN_TEMPLATE_SETTINGS':
      return openTemplateSettings(message.payload.kind, sender.tab).then(() => null)
    default:
      return null
  }
}

async function getMenuData(): Promise<MenuData> {
  const [state, { uiLanguage }] = await Promise.all([getTemplateState(), getSettings()])
  return { ...state, uiLanguage }
}

/** Open the options page at its template section, next to the PR tab. */
async function openTemplateSettings(kind: TemplateKind, from?: chrome.tabs.Tab): Promise<void> {
  const page = chrome.runtime.getManifest().options_ui!.page!
  await chrome.tabs.create({
    url: chrome.runtime.getURL(`${page}#templates-${kind}`),
    index: from ? from.index + 1 : undefined,
  })
}

/** Added last so it wins over the template and the saved custom instructions. */
function oneTimeSection(instruction: string | undefined): string {
  if (!instruction) return ''
  return `\n\n## One-time Instructions\nIf these conflict with anything above, follow these.\n${instruction}`
}

async function handleGenerateSummary(payload: GeneratePayload): Promise<string> {
  const settings = await getSettings()

  if (!settings.githubToken) {
    throw new Error('GitHub token not configured. Please open the extension settings.')
  }
  const ai = activeProvider(settings)

  const { owner, repo, pullNumber, head } = payload
  let { base } = payload
  const headers = {
    Authorization: `Bearer ${settings.githubToken}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }

  let pr: GitHubPR | null
  let commits: GitHubCommit[]
  let files: GitHubFile[]

  if (pullNumber !== undefined) {
    const baseUrl = `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`
    console.log('[PR Commentor] Fetching PR:', baseUrl)
    ;[pr, commits, files] = await Promise.all([
      fetch(baseUrl, { headers }).then(throwIfNotOk).then((r) => r.json() as Promise<GitHubPR>),
      fetchAllCommits(baseUrl, headers),
      fetchAllFiles(baseUrl, headers),
    ])
  } else if (head !== undefined) {
    base = await resolveCompareBase(owner, repo, base, headers)
    const compareUrl = buildCompareApiUrl(owner, repo, base, head)
    console.log('[PR Commentor] Fetching compare:', compareUrl)
    const response = await fetch(compareUrl, { headers })
    await throwIfNotOk(response)
    const data = (await response.json()) as { commits: GitHubCommit[]; files?: GitHubFile[] }
    pr = null
    commits = data.commits
    files = data.files ?? []
  } else {
    throw new Error('Invalid payload: must provide pullNumber or head.')
  }

  const template = await getActiveTemplate('description')
  const prompt = buildPrompt(pr, commits, files, settings, template, payload.instruction, base && head ? { base, head } : undefined)

  return generateText(settings.aiProvider, { ...ai, prompt, maxTokens: 4096, purpose: 'description' })
}

async function fetchAllFiles(
  baseUrl: string,
  headers: Record<string, string>
): Promise<GitHubFile[]> {
  const all: GitHubFile[] = []
  let page = 1
  const perPage = 25

  while (true) {
    const response = await fetch(`${baseUrl}/files?per_page=${perPage}&page=${page}`, { headers })
    await throwIfNotOk(response)
    const batch = (await response.json()) as GitHubFile[]
    all.push(...batch)
    if (batch.length < perPage) break
    page++
  }

  return all
}

async function fetchAllCommits(
  baseUrl: string,
  headers: Record<string, string>
): Promise<GitHubCommit[]> {
  const all: GitHubCommit[] = []
  let page = 1
  const perPage = 25

  while (true) {
    const response = await fetch(`${baseUrl}/commits?per_page=${perPage}&page=${page}`, { headers })
    await throwIfNotOk(response)
    const batch = (await response.json()) as GitHubCommit[]
    all.push(...batch)
    if (batch.length < perPage) break  // Last page
    page++
  }

  return all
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

function buildPrompt(
  pr: GitHubPR | null,
  commits: GitHubCommit[],
  files: GitHubFile[],
  { responseLanguage, summaryPrompt }: ExtensionSettings,
  template: Template,
  instruction: string | undefined,
  branchInfo?: { base: string; head: string }
): string {
  const languageInstruction = getLanguageInstruction(responseLanguage)

  const customInstructions = summaryPrompt
    ? `## Custom Instructions\n${summaryPrompt}\n\n`
    : ''

  const prHeader = pr
    ? `## PR Information
- **Title**: ${pr.title}
- **Author**: ${pr.user.login}
- **Branch**: \`${pr.head.ref}\` → \`${pr.base.ref}\`
- **Changes**: +${pr.additions} / -${pr.deletions} across ${pr.changed_files} files
- **Description**: ${pr.body || '(no description provided)'}`
    : `## Branch Comparison
- **Branch**: \`${branchInfo?.head ?? 'head'}\` → \`${branchInfo?.base ?? 'base'}\``

  const fileList = files
    .slice(0, 30)
    .map((f) => {
      const diff = f.patch ? f.patch.slice(0, 500) : '(no diff available)'
      return `### ${f.filename} (+${f.additions}/-${f.deletions})\n\`\`\`diff\n${diff}\n\`\`\``
    })
    .join('\n\n')

  // The built-in summary only lists commits; other templates may need the full messages
  const commitSection = template.id === SUMMARY_TEMPLATE_ID
    ? commits.map((c) => `- ${c.commit.message.split('\n')[0]}`).join('\n')
    : commits
        .map((c, i) => {
          const [title, ...body] = c.commit.message.split('\n')
          const detail = body.filter(Boolean).join('\n').trim()
          return `### Commit ${i + 1}: ${title}${detail ? `\n${detail}` : ''}`
        })
        .join('\n\n')

  return `You are a helpful code reviewer.

${languageInstruction}

${customInstructions}${prHeader}

## Commits (${commits.length} total)
${commitSection}

## Changed Files (for context)
${fileList}

## Instructions
Write the PR description for the above changes in this format:

${template.body}${oneTimeSection(instruction)}`
}

async function handleGenerateTitle(payload: GeneratePayload): Promise<string> {
  const settings = await getSettings()

  if (!settings.githubToken) {
    throw new Error('GitHub token not configured. Please open the extension settings.')
  }
  const ai = activeProvider(settings)

  const { owner, repo, pullNumber, base, head } = payload
  const headers = {
    Authorization: `Bearer ${settings.githubToken}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }

  let commits: GitHubCommit[]
  let files: GitHubFile[]
  let headBranch: string

  if (pullNumber !== undefined) {
    const baseUrl = `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`
    const [pr, fetchedCommits, fetchedFiles] = await Promise.all([
      fetch(baseUrl, { headers }).then(throwIfNotOk).then((r) => r.json() as Promise<GitHubPR>),
      fetchAllCommits(baseUrl, headers),
      fetchAllFiles(baseUrl, headers),
    ])
    commits = fetchedCommits
    files = fetchedFiles
    headBranch = pr.head.ref
  } else if (head !== undefined) {
    const resolvedBase = await resolveCompareBase(owner, repo, base, headers)
    const compareUrl = buildCompareApiUrl(owner, repo, resolvedBase, head)
    const response = await fetch(compareUrl, { headers })
    await throwIfNotOk(response)
    const data = (await response.json()) as { commits: GitHubCommit[]; files?: GitHubFile[] }
    commits = data.commits
    files = data.files ?? []
    headBranch = head
  } else {
    throw new Error('Invalid payload: must provide pullNumber or head.')
  }

  const template = await getActiveTemplate('title')
  const prompt = buildTitlePrompt(commits, files, headBranch, settings, template, payload.instruction)

  return generateText(settings.aiProvider, { ...ai, prompt, maxTokens: 100, purpose: 'title' })
}

function buildTitlePrompt(
  commits: GitHubCommit[],
  files: GitHubFile[],
  headBranch: string,
  { responseLanguage, titlePrompt }: ExtensionSettings,
  template: Template,
  instruction: string | undefined
): string {
  const languageInstruction = getLanguageInstruction(responseLanguage)

  const customInstructions = titlePrompt
    ? `## Custom Instructions\n${titlePrompt}\n\n`
    : ''

  const commitList = commits
    .map((c) => `- ${c.commit.message.split('\n')[0]}`)
    .join('\n')

  const fileList = files
    .slice(0, 50)
    .map((f) => `- ${f.filename} (+${f.additions}/-${f.deletions})`)
    .join('\n')

  return `You are a helpful developer assistant.

${languageInstruction}

${customInstructions}## Branch: ${headBranch}

## Commits
${commitList}

## Changed Files
${fileList}

## Instructions
Generate a concise PR title for the above changes in this format:

${template.body}${oneTimeSection(instruction)}

Return ONLY the PR title with no explanation, no markdown formatting, and no quotes.`
}
