import { AIProvider } from '../types/settings'

/** What the output is for — lets an adapter trade depth for speed on short outputs. */
export type Purpose = 'title' | 'description'

export interface GenerateRequest {
  apiKey: string
  model: string
  prompt: string
  /** Budget for the visible output. Adapters add room for thinking tokens on models that spend them. */
  maxTokens: number
  purpose: Purpose
}

export interface ModelListEntry {
  id: string
  /** From the provider's model metadata, when it says so; otherwise inferred from the name. */
  reasoning?: boolean
}

export interface ProviderAdapter {
  generate(req: GenerateRequest): Promise<string>
  listModels(apiKey: string): Promise<ModelListEntry[]>
  /** Cheapest request that proves the key and model work. Throws with the API's message on failure. */
  ping(apiKey: string, model: string): Promise<void>
}

export type AdapterMap = Record<AIProvider, ProviderAdapter>

/** Pull the human-readable message out of a JSON error body, falling back to the raw text. */
export function apiErrorMessage(text: string, status: number): string {
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string } | string; message?: string }
    if (typeof parsed?.error === 'object' && parsed.error?.message) return parsed.error.message
    if (typeof parsed?.error === 'string') return parsed.error
    if (parsed?.message) return parsed.message
  } catch {
    // Not JSON — fall through.
  }
  return text || `HTTP ${status}`
}

/** A retired or mistyped model is the most common failure after a provider ships a new generation. */
export function modelNotFoundError(label: string, model: string): Error {
  return new Error(
    `${label} does not recognize model "${model}" — it may be retired or unavailable for this key. ` +
    'Open the extension settings and pick another model.'
  )
}
