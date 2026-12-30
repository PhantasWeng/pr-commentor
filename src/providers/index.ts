import { AIProvider } from '../types/settings'
import { AdapterMap, GenerateRequest, ModelListEntry, Purpose } from './types'
import { isTextModel } from './catalog'
import { claude } from './claude'
import { openai } from './openai'
import { gemini } from './gemini'

const ADAPTERS: AdapterMap = { claude, openai, gemini }

export const MAX_OUTPUT_TOKENS: Record<Purpose, number> = { title: 100, description: 4096 }

export function generateText(provider: AIProvider, req: GenerateRequest): Promise<string> {
  return ADAPTERS[provider].generate(req)
}

/** Models the key can use to generate text, sorted by ID. */
export async function listTextModels(provider: AIProvider, apiKey: string): Promise<ModelListEntry[]> {
  const models = await ADAPTERS[provider].listModels(apiKey)
  return models.filter((m) => isTextModel(provider, m.id)).sort((a, b) => a.id.localeCompare(b.id))
}

export function testConnection(provider: AIProvider, apiKey: string, model: string): Promise<void> {
  return ADAPTERS[provider].ping(apiKey, model)
}
