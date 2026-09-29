import { AIProvider } from '../types/settings'

// Everything here works from the model ID alone, so it keeps working for model
// names released after this file was written. Metadata from a model scan, when
// the provider publishes it, overrides these guesses.

export type Tier = 'fast' | 'balanced' | 'best'
export const TIERS: readonly Tier[] = ['fast', 'balanced', 'best']

export interface ProviderMeta {
  label: string
  vendor: string
  keyPlaceholder: string
  keyUrl: string
  /** Shown before the first scan. A scan replaces this with what the key can actually use. */
  knownModels: string[]
}

export const PROVIDER_META: Record<AIProvider, ProviderMeta> = {
  claude: {
    label: 'Claude',
    vendor: 'Anthropic',
    keyPlaceholder: 'sk-ant-…',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    knownModels: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-4-5', 'claude-fable-5-1'],
  },
  openai: {
    label: 'GPT',
    vendor: 'OpenAI',
    keyPlaceholder: 'sk-…',
    keyUrl: 'https://platform.openai.com/api-keys',
    knownModels: ['gpt-5', 'gpt-5-mini', 'gpt-5-nano'],
  },
  gemini: {
    label: 'Gemini',
    vendor: 'Google',
    keyPlaceholder: 'AIza…',
    keyUrl: 'https://aistudio.google.com/apikey',
    knownModels: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'],
  },
}

export interface ModelInfo {
  id: string
  /** Heading the model is listed under, e.g. "Claude 5.5" or "GPT-5". */
  group: string
  /** Higher sorts first. Newer generations outrank older ones. */
  version: number
  tier?: Tier
  /** Spends thinking tokens before answering, which counts against the output budget. */
  reasoning: boolean
  /** A dated pin of a model that also has an undated alias, e.g. gpt-4o-2024-08-06. */
  snapshot: boolean
  /** The ID with any date suffix removed — snapshots share it with their alias. */
  base: string
}

// -20250514, -2024-08-06, -0613, -05-20, -09-2025, -001
const DATE_SUFFIX = /-(\d{8}|\d{4}-\d{2}-\d{2}|\d{2}-\d{4}|\d{2}-\d{2}|\d{4}|\d{3})$/

function stripDate(id: string): string {
  return id.replace(DATE_SUFFIX, '')
}

function describeClaude(id: string, base: string): Omit<ModelInfo, 'id' | 'snapshot' | 'base'> {
  // Current scheme: claude-opus-5-5, claude-sonnet-4. Before Claude 4: claude-3-5-sonnet.
  let family: string, major: number, minor: number
  const current = base.match(/^claude-(opus|sonnet|haiku|fable|mythos)-(\d+)(?:-(\d{1,2}))?$/)
  const legacy = base.match(/^claude-(\d+)(?:-(\d))?-(opus|sonnet|haiku)$/)
  if (current) {
    family = current[1]; major = Number(current[2]); minor = Number(current[3] ?? 0)
  } else if (legacy) {
    family = legacy[3]; major = Number(legacy[1]); minor = Number(legacy[2] ?? 0)
  } else {
    return { group: 'Claude', version: 0, reasoning: false }
  }

  const version = major + minor / 10
  const tier: Tier | undefined =
    family === 'opus' ? 'best' : family === 'sonnet' ? 'balanced' : family === 'haiku' ? 'fast' : undefined

  return {
    group: `Claude ${minor ? `${major}.${minor}` : major}`,
    version,
    tier,
    // Generation 5 runs adaptive thinking unless told otherwise (and Opus 5.5 / Fable cannot turn it off).
    reasoning: major >= 5 || id.includes('fable') || id.includes('mythos'),
  }
}

function describeOpenAI(id: string, base: string): Omit<ModelInfo, 'id' | 'snapshot' | 'base'> {
  const reasoning = usesReasoningTokensOpenAI(id)

  const gpt = base.match(/^(?:chatgpt-)?gpt-(\d+(?:\.\d+)?)(o)?(?:-(mini|nano))?/)
  if (gpt) {
    const version = Number(gpt[1]) + (gpt[2] ? 0.05 : 0)
    const size = gpt[3]
    const tier: Tier | undefined = base === `gpt-${gpt[1]}${gpt[2] ?? ''}` ? 'best' : size === 'mini' ? 'balanced' : size === 'nano' ? 'fast' : undefined
    return { group: `GPT-${gpt[1]}${gpt[2] ?? ''}`, version, tier, reasoning }
  }

  const o = base.match(/^o(\d+)/)
  if (o) return { group: `o${o[1]}`, version: Number(o[1]) - 100, reasoning: true }

  return { group: 'OpenAI', version: -1000, reasoning }
}

function describeGemini(base: string): Omit<ModelInfo, 'id' | 'snapshot' | 'base'> {
  const m = base.match(/^gemini-(\d+(?:\.\d+)?)-(pro|flash-lite|flash)/)
  if (!m) return { group: 'Gemini', version: 0, reasoning: false }

  const variant = m[2]
  const tier: Tier = variant === 'pro' ? 'best' : variant === 'flash' ? 'balanced' : 'fast'
  return {
    group: `Gemini ${m[1]}`,
    version: Number(m[1]),
    // Preview, experimental and -latest builds are listed but never picked for a tier.
    tier: base === `gemini-${m[1]}-${variant}` ? tier : undefined,
    reasoning: Number(m[1]) >= 2.5,
  }
}

export function describeModel(provider: AIProvider, id: string, reasoningHint?: boolean): ModelInfo {
  const base = stripDate(id)
  const details =
    provider === 'claude' ? describeClaude(id, base) :
    provider === 'openai' ? describeOpenAI(id, base) :
    describeGemini(base)
  return {
    id,
    base,
    snapshot: base !== id,
    ...details,
    reasoning: reasoningHint ?? details.reasoning,
  }
}

/**
 * GPT-5 series and o-series spend reasoning tokens against max_completion_tokens
 * and reject max_tokens. The adapter corrects a wrong guess and remembers it.
 */
export function usesReasoningTokensOpenAI(model: string): boolean {
  return /^(gpt-([5-9]|\d{2,})|o\d)/i.test(model)
}

/**
 * Models this extension cannot drive: they speak audio, images or embeddings,
 * or (OpenAI's -pro and codex models) only answer on the Responses API.
 */
export function isTextModel(provider: AIProvider, id: string): boolean {
  switch (provider) {
    case 'claude':
      return id.startsWith('claude-')
    case 'openai':
      return (
        /^(gpt-|chatgpt-|o\d)/.test(id) &&
        !/(audio|realtime|tts|transcribe|image|embedding|search|moderation|codex|deep-research|computer-use|instruct|-pro\b)/.test(id)
      )
    case 'gemini':
      return (
        id.startsWith('gemini-') &&
        !/(embedding|image|tts|live|native-audio|robotics|computer-use|aqa)/.test(id)
      )
  }
}

export interface ModelGroup {
  label: string
  models: ModelInfo[]
}

/**
 * Group newest generation first. Within a group the flagship leads. A dated
 * snapshot is folded away when its undated alias is also available, or when a
 * newer snapshot of the same model is.
 */
export function groupModels(provider: AIProvider, ids: string[], reasoningHints: Record<string, boolean> = {}): {
  groups: ModelGroup[]
  snapshots: ModelInfo[]
} {
  const infos = [...new Set(ids)].map((id) => describeModel(provider, id, reasoningHints[id]))
  const idSet = new Set(ids)

  const newestSnapshot = new Map<string, string>()
  for (const info of infos) {
    if (!info.snapshot || idSet.has(info.base)) continue
    const current = newestSnapshot.get(info.base)
    if (!current || info.id > current) newestSnapshot.set(info.base, info.id)
  }

  const primary: ModelInfo[] = []
  const snapshots: ModelInfo[] = []
  for (const info of infos) {
    const hidden = info.snapshot && newestSnapshot.get(info.base) !== info.id
    ;(hidden ? snapshots : primary).push(info)
  }

  const tierRank: Record<Tier, number> = { best: 0, balanced: 1, fast: 2 }
  const byRank = (a: ModelInfo, b: ModelInfo) =>
    b.version - a.version ||
    (a.tier ? tierRank[a.tier] : 3) - (b.tier ? tierRank[b.tier] : 3) ||
    a.id.localeCompare(b.id)

  primary.sort(byRank)
  snapshots.sort(byRank)

  const groups: ModelGroup[] = []
  for (const info of primary) {
    const last = groups[groups.length - 1]
    if (last?.label === info.group) last.models.push(info)
    else groups.push({ label: info.group, models: [info] })
  }
  return { groups, snapshots }
}

/** The newest available model in a tier, or undefined when the list has none. */
export function pickTierModel(provider: AIProvider, tier: Tier, ids: string[]): string | undefined {
  return groupModels(provider, ids).groups
    .flatMap((group) => group.models)
    .filter((info) => info.tier === tier)
    .sort((a, b) => b.version - a.version || a.id.length - b.id.length)[0]?.id
}
