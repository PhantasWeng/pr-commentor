import { ProviderAdapter, GenerateRequest, ModelListEntry, apiErrorMessage, modelNotFoundError } from './types'
import { describeModel } from './catalog'
import { getModelCaps, learnModelCaps, ModelCaps } from './caps'

// Google's API answers CORS for any origin, so no host permission is needed —
// adding one would make Chrome disable the extension on update until re-approved.
const API = 'https://generativelanguage.googleapis.com/v1beta'

/** Gemini 2.5+ thinks by default, and thinking tokens count against maxOutputTokens. */
const THINKING_HEADROOM = 8192

function headers(apiKey: string): Record<string, string> {
  return { 'x-goog-api-key': apiKey, 'content-type': 'application/json' }
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; thought?: boolean }> }
    finishReason?: string
  }>
  promptFeedback?: { blockReason?: string }
}

async function post(apiKey: string, model: string, prompt: string, maxOutputTokens: number): Promise<GeminiResponse> {
  const res = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: headers(apiKey),
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens },
    }),
  })
  const text = await res.text().catch(() => '')
  if (res.status === 404) throw modelNotFoundError('Gemini', model)
  if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${apiErrorMessage(text, res.status)}`)
  return JSON.parse(text) as GeminiResponse
}

async function generate(req: GenerateRequest): Promise<string> {
  const caps = await getModelCaps('gemini', req.model)
  const reasoning = caps.reasoning ?? describeModel('gemini', req.model).reasoning
  let maxOutputTokens = reasoning ? req.maxTokens + THINKING_HEADROOM : req.maxTokens
  if (caps.maxOutput) maxOutputTokens = Math.min(maxOutputTokens, caps.maxOutput)

  const data = await post(req.apiKey, req.model, req.prompt, maxOutputTokens)

  if (data.promptFeedback?.blockReason) {
    throw new Error(`Gemini blocked this request (${data.promptFeedback.blockReason}). Try a different model.`)
  }
  const candidate = data.candidates?.[0]
  const text = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought && p.text)
    .map((p) => p.text)
    .join('')

  if (!text) {
    if (candidate?.finishReason === 'MAX_TOKENS') {
      throw new Error(`Model ${req.model} hit the token limit before producing any output. Try a different model.`)
    }
    if (candidate?.finishReason && candidate.finishReason !== 'STOP') {
      throw new Error(`Gemini stopped without output (${candidate.finishReason}). Try a different model.`)
    }
    throw new Error('No text content in Gemini response')
  }
  return text
}

interface GeminiModelPage {
  models?: Array<{
    name: string
    supportedGenerationMethods?: string[]
    outputTokenLimit?: number
    thinking?: boolean
  }>
  nextPageToken?: string
}

async function listModels(apiKey: string): Promise<ModelListEntry[]> {
  const models: NonNullable<GeminiModelPage['models']> = []
  let pageToken: string | undefined

  do {
    const url = `${API}/models?pageSize=1000${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`
    const res = await fetch(url, { headers: headers(apiKey) })
    const text = await res.text().catch(() => '')
    if (!res.ok) throw new Error(apiErrorMessage(text, res.status))
    const page = JSON.parse(text) as GeminiModelPage
    models.push(...(page.models ?? []))
    pageToken = page.nextPageToken
  } while (pageToken)

  const usable = models.filter((m) => m.supportedGenerationMethods?.includes('generateContent') ?? true)
  const learned: Record<string, ModelCaps> = {}
  const entries = usable.map((m) => {
    const id = m.name.replace(/^models\//, '')
    const caps: ModelCaps = {}
    if (m.outputTokenLimit) caps.maxOutput = m.outputTokenLimit
    if (typeof m.thinking === 'boolean') caps.reasoning = m.thinking
    if (Object.keys(caps).length) learned[id] = caps
    return { id, reasoning: m.thinking }
  })
  await learnModelCaps('gemini', learned)
  return entries
}

async function ping(apiKey: string, model: string): Promise<void> {
  // Too small a budget can leave a thinking model nothing to answer with; the output is discarded either way.
  await post(apiKey, model, 'hi', describeModel('gemini', model).reasoning ? 1024 : 16)
}

export const gemini: ProviderAdapter = { generate, listModels, ping }
