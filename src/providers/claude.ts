import { ProviderAdapter, GenerateRequest, ModelListEntry, apiErrorMessage, modelNotFoundError } from './types'
import { describeModel } from './catalog'
import { ModelCaps, getModelCaps, learnModelCaps } from './caps'

const API = 'https://api.anthropic.com/v1'

/** Thinking tokens count against max_tokens, so models that think by default need spare budget. */
const THINKING_HEADROOM = 8192

/** Models that accept `fallbacks: "default"`, which retries a safety decline on another model server-side. */
const FALLBACK_MODELS = /^claude-(opus-5(-5)?|sonnet-5-5|fable-5(-1)?)$/

function headers(apiKey: string, betas: string[] = []): Record<string, string> {
  const h: Record<string, string> = {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json',
  }
  if (betas.length) h['anthropic-beta'] = betas.join(',')
  return h
}

/** Opus 4.5 and every 4.6+ model take `effort`; Sonnet 4.5, Haiku 4.5 and older reject it. */
function guessEffortSupport(model: string): boolean {
  const { version } = describeModel('claude', model)
  return version >= 4.6 || (model.includes('opus') && version >= 4.5)
}

interface ClaudeResponse {
  content: Array<{ type: string; text?: string }>
  stop_reason?: string
  stop_details?: { category?: string | null } | null
}

function buildBody(req: GenerateRequest, caps: ModelCaps) {
  const info = describeModel('claude', req.model)
  let maxTokens = info.reasoning ? req.maxTokens + THINKING_HEADROOM : req.maxTokens
  if (caps.maxOutput) maxTokens = Math.min(maxTokens, caps.maxOutput)

  const body: Record<string, unknown> = {
    model: req.model,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: req.prompt }],
  }
  const betas: string[] = []

  // A title needs no deliberation — low effort keeps thinking models fast.
  const sendsEffort = req.purpose === 'title' && (caps.effort ?? guessEffortSupport(req.model))
  if (sendsEffort) body.output_config = { effort: 'low' }

  const sendsFallbacks = caps.fallbacks !== false && FALLBACK_MODELS.test(req.model)
  if (sendsFallbacks) {
    body.fallbacks = 'default'
    betas.push('server-side-fallback-2026-07-01')
  }

  return { body, betas, sendsEffort, sendsFallbacks }
}

async function generate(req: GenerateRequest): Promise<string> {
  const caps = { ...(await getModelCaps('claude', req.model)) }

  // Each rejected optional parameter is dropped, remembered, and the request retried.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { body, betas, sendsEffort, sendsFallbacks } = buildBody(req, caps)
    const response = await fetch(`${API}/messages`, {
      method: 'POST',
      headers: headers(req.apiKey, betas),
      body: JSON.stringify(body),
    })
    const text = await response.text().catch(() => '')

    if (response.status === 404) throw modelNotFoundError('Claude', req.model)
    if (!response.ok) {
      const message = apiErrorMessage(text, response.status)
      if (response.status === 400 && sendsEffort && /effort|output_config/i.test(message)) {
        caps.effort = false
        await learnModelCaps('claude', { [req.model]: { effort: false } })
        continue
      }
      if (response.status === 400 && sendsFallbacks && /fallback/i.test(message)) {
        caps.fallbacks = false
        await learnModelCaps('claude', { [req.model]: { fallbacks: false } })
        continue
      }
      throw new Error(`Claude API error ${response.status}: ${message}`)
    }

    return readText(JSON.parse(text) as ClaudeResponse, req.model)
  }
  throw new Error('Claude API kept rejecting the request parameters.')
}

function readText(data: ClaudeResponse, model: string): string {
  if (data.stop_reason === 'refusal') {
    const category = data.stop_details?.category
    throw new Error(`Claude declined this request${category ? ` (${category})` : ''}. Try a different model.`)
  }

  // After a server-side fallback, only the blocks following the last switch point belong to the answer.
  const lastSwitch = data.content.map((b) => b.type).lastIndexOf('fallback')
  const text = data.content
    .slice(lastSwitch + 1)
    .filter((b) => b.type === 'text' && b.text)
    .map((b) => b.text)
    .join('')

  if (!text) {
    if (data.stop_reason === 'max_tokens') {
      throw new Error(`Model ${model} hit the token limit before producing any output. Try a different model.`)
    }
    throw new Error('No text content in Claude response')
  }
  return text
}

interface ClaudeModelPage {
  data: Array<{
    id: string
    max_tokens?: number
    capabilities?: { effort?: { supported?: boolean } }
  }>
  has_more?: boolean
  last_id?: string
}

async function listModels(apiKey: string): Promise<ModelListEntry[]> {
  const models: ClaudeModelPage['data'] = []
  let afterId: string | undefined

  do {
    const url = `${API}/models?limit=1000${afterId ? `&after_id=${encodeURIComponent(afterId)}` : ''}`
    const res = await fetch(url, { headers: headers(apiKey) })
    const text = await res.text().catch(() => '')
    if (!res.ok) throw new Error(apiErrorMessage(text, res.status))
    const page = JSON.parse(text) as ClaudeModelPage
    models.push(...page.data)
    afterId = page.has_more ? page.last_id : undefined
  } while (afterId)

  // The models API publishes capabilities, which beat guessing from the name.
  const learned: Record<string, ModelCaps> = {}
  for (const m of models) {
    const caps: ModelCaps = {}
    if (typeof m.capabilities?.effort?.supported === 'boolean') caps.effort = m.capabilities.effort.supported
    if (m.max_tokens) caps.maxOutput = m.max_tokens
    if (Object.keys(caps).length) learned[m.id] = caps
  }
  await learnModelCaps('claude', learned)

  return models.map((m) => ({ id: m.id }))
}

async function ping(apiKey: string, model: string): Promise<void> {
  const res = await fetch(`${API}/messages`, {
    method: 'POST',
    headers: headers(apiKey),
    body: JSON.stringify({ model, max_tokens: 16, messages: [{ role: 'user', content: 'hi' }] }),
  })
  if (res.status === 404) throw modelNotFoundError('Claude', model)
  if (!res.ok) throw new Error(apiErrorMessage(await res.text().catch(() => ''), res.status))
}

export const claude: ProviderAdapter = { generate, listModels, ping }
