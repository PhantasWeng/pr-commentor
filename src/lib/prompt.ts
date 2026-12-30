import { ResponseLanguage } from '../types/settings'
import { BUILTIN_TEMPLATES, SUMMARY_TEMPLATE_ID, TemplateKind } from '../types/templates'
import { ChangeSource } from './github'

export interface PromptOptions {
  language: ResponseLanguage
  /** The template's format instructions. */
  template: string
  /** The shared rules, which apply to every template. */
  rules: string
  /** One-time instructions from the PR page. */
  instruction?: string
}

/** A piece of the prompt and who wrote it. `fixed` text is added by the extension. */
export interface PromptPart {
  from: 'fixed' | 'rules' | 'template' | 'instruction'
  /** Added by the extension to introduce the text. */
  heading?: string
  text: string
}

/** The prompt in pieces, so the options page can show where each one comes from. */
export function buildPromptParts(kind: TemplateKind, source: ChangeSource, options: PromptOptions): PromptPart[] {
  const parts = kind === 'title' ? titleParts(source, options) : descriptionParts(source, options)
  return parts.filter((part) => part.text)
}

/** The exact text sent to the AI. */
export function buildPrompt(kind: TemplateKind, source: ChangeSource, options: PromptOptions): string {
  return joinParts(buildPromptParts(kind, source, options))
}

export function joinParts(parts: PromptPart[]): string {
  return parts.map(({ heading = '', text }) => heading + text).join('')
}

const SUMMARY_BODY = BUILTIN_TEMPLATES.description.find((t) => t.id === SUMMARY_TEMPLATE_ID)!.body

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

// After the template, because shared rules often adjust its format ("add a ticket line on top")
const RULES_HEADING = '\n\n## Shared Rules\nAlso follow these, whichever format is used above.\n\n'

// Last, so it wins over the template and the shared rules
const ONE_TIME_HEADING = '\n\n## One-time Instructions\nIf these conflict with anything above, follow these.\n\n'

function descriptionParts({ pr, commits, files, base, head }: ChangeSource, { language, template, rules, instruction }: PromptOptions): PromptPart[] {
  const languageInstruction = getLanguageInstruction(language)

  const prHeader = pr
    ? `## PR Information
- **Title**: ${pr.title}
- **Author**: ${pr.user.login}
- **Branch**: \`${pr.head.ref}\` → \`${pr.base.ref}\`
- **Changes**: +${pr.additions} / -${pr.deletions} across ${pr.changed_files} files
- **Description**: ${pr.body || '(no description provided)'}`
    : `## Branch Comparison
- **Branch**: \`${head}\` → \`${base}\``

  const fileList = files
    .slice(0, 30)
    .map((f) => {
      const diff = f.patch ? f.patch.slice(0, 500) : '(no diff available)'
      return `### ${f.filename} (+${f.additions}/-${f.deletions})\n\`\`\`diff\n${diff}\n\`\`\``
    })
    .join('\n\n')

  // The built-in summary only lists commits; other templates may need the full messages
  const commitSection = template === SUMMARY_BODY
    ? commits.map((c) => `- ${c.commit.message.split('\n')[0]}`).join('\n')
    : commits
        .map((c, i) => {
          const [title, ...body] = c.commit.message.split('\n')
          const detail = body.filter(Boolean).join('\n').trim()
          return `### Commit ${i + 1}: ${title}${detail ? `\n${detail}` : ''}`
        })
        .join('\n\n')

  return [
    { from: 'fixed', text: `You are a helpful code reviewer.

${languageInstruction}

${prHeader}

## Commits (${commits.length} total)
${commitSection}

## Changed Files (for context)
${fileList}

` },
    { from: 'template', heading: '## Output Format\nWrite the PR description in this format:\n\n', text: template },
    { from: 'rules', heading: RULES_HEADING, text: rules },
    { from: 'instruction', heading: ONE_TIME_HEADING, text: instruction ?? '' },
  ]
}

function titleParts({ commits, files, head }: ChangeSource, { language, template, rules, instruction }: PromptOptions): PromptPart[] {
  const languageInstruction = getLanguageInstruction(language)

  const commitList = commits
    .map((c) => `- ${c.commit.message.split('\n')[0]}`)
    .join('\n')

  const fileList = files
    .slice(0, 50)
    .map((f) => `- ${f.filename} (+${f.additions}/-${f.deletions})`)
    .join('\n')

  return [
    { from: 'fixed', text: `You are a helpful developer assistant.

${languageInstruction}

## Branch: ${head}

## Commits
${commitList}

## Changed Files
${fileList}

` },
    { from: 'template', heading: '## Output Format\nWrite a concise PR title in this format:\n\n', text: template },
    { from: 'rules', heading: RULES_HEADING, text: rules },
    { from: 'instruction', heading: ONE_TIME_HEADING, text: instruction ?? '' },
    { from: 'fixed', text: `

Return ONLY the PR title with no explanation, no markdown formatting, and no quotes.` },
  ]
}
