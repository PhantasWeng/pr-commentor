import { AIProvider } from '../types/settings'

// What a model turned out to accept, learned from API rejections and model
// scans. Kept in storage.local — it is a per-machine cache, not a setting.

const CAPS_KEY = 'pr_commentor_model_caps'

export interface ModelCaps {
  /** OpenAI: which output limit parameter the model accepts. */
  tokenParam?: 'max_tokens' | 'max_completion_tokens'
  /** OpenAI: whether `reasoning_effort` is accepted. */
  reasoningEffort?: boolean
  /** Claude: whether `output_config.effort` is accepted. */
  effort?: boolean
  /** Claude: whether server-side refusal fallbacks are accepted. */
  fallbacks?: boolean
  /** Output ceiling published by the provider, when known. */
  maxOutput?: number
  /** Spends thinking tokens before answering, as published by the provider. */
  reasoning?: boolean
}

type CapsStore = Record<string, ModelCaps>

const key = (provider: AIProvider, model: string) => `${provider}:${model}`

async function readStore(): Promise<CapsStore> {
  try {
    const result = await chrome.storage.local.get(CAPS_KEY)
    return (result[CAPS_KEY] as CapsStore | undefined) ?? {}
  } catch {
    // Outside the extension (a local build preview) there is no storage — learn nothing.
    return {}
  }
}

export async function getModelCaps(provider: AIProvider, model: string): Promise<ModelCaps> {
  return (await readStore())[key(provider, model)] ?? {}
}

export async function getProviderCaps(provider: AIProvider): Promise<Record<string, ModelCaps>> {
  const prefix = `${provider}:`
  const entries = Object.entries(await readStore())
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, v]) => [k.slice(prefix.length), v] as const)
  return Object.fromEntries(entries)
}

export async function learnModelCaps(provider: AIProvider, updates: Record<string, ModelCaps>): Promise<void> {
  try {
    const store = await readStore()
    for (const [model, patch] of Object.entries(updates)) {
      store[key(provider, model)] = { ...store[key(provider, model)], ...patch }
    }
    await chrome.storage.local.set({ [CAPS_KEY]: store })
  } catch {
    // Best effort: the next request just guesses again.
  }
}
