import { ProviderAdapter, GenerateRequest, ModelListEntry, apiErrorMessage, modelNotFoundError } from './types'
import { usesReasoningTokensOpenAI } from './catalog'
import { ModelCaps, getModelCaps, learnModelCaps } from './caps'

const API = 'https://api.openai.com/v1'

// Reasoning tokens are billed against max_completion_tokens before any visible
// content is produced, so reasoning-capable models need spare budget or the
// response comes back empty with finish_reason "length".
const REASONING_HEADROOM = 8192

interface ChatOptions {
  apiKey: string
  model: string
  prompt: string
  maxTokens: number
  tokenParam: 'max_tokens' | 'max_completion_tokens'
  reasoningEffort?: 'low'
}

async function postChat(opts: ChatOptions): Promise<{ ok: boolean; status: number; text: string }> {
  const body: Record<string, unknown> = {
    model: opts.model,
    messages: [{ role: 'user', content: opts.prompt }],
    [opts.tokenParam]: opts.maxTokens,
  }
  if (opts.reasoningEffort) body.reasoning_effort = opts.reasoningEffort

  const response = await fetch(`${API}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${opts.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { ok: response.ok, status: response.status, text: await response.text().catch(() => '') }
}

const isTokenParamRejected = (message: string) => /Unsupported parameter: '(max_tokens|max_completion_tokens)'/i.test(message)
const isEffortRejected = (message: string) => /reasoning_effort/i.test(message)

/**
 * Send a chat completion, correcting parameters the model rejects. New model
 * names appear faster than we can list them, so the name-based guess is only a
 * starting point — what the API accepts is remembered for the next request.
 */
async function chat(req: { apiKey: string; model: string; prompt: string; maxTokens: number; lowEffort: boolean; headroom: boolean }) {
  const caps: ModelCaps = { ...(await getModelCaps('openai', req.model)) }
  const guessReasoning = usesReasoningTokensOpenAI(req.model)
  let tokenParam = caps.tokenParam ?? (guessReasoning ? 'max_completion_tokens' : 'max_tokens')
  let effortAllowed = caps.reasoningEffort ?? guessReasoning
  const learned: ModelCaps = {}

  for (let attempt = 0; attempt < 3; attempt++) {
    const reasoning = tokenParam === 'max_completion_tokens'
    const result = await postChat({
      apiKey: req.apiKey,
      model: req.model,
      prompt: req.prompt,
      maxTokens: reasoning && req.headroom ? req.maxTokens + REASONING_HEADROOM : req.maxTokens,
      tokenParam,
      reasoningEffort: req.lowEffort && effortAllowed ? 'low' : undefined,
    })

    if (result.ok) {
      if (attempt > 0 || caps.tokenParam === undefined) {
        learned.tokenParam = tokenParam
        await learnModelCaps('openai', { [req.model]: learned })
      }
      return result
    }
    if (result.status === 404) throw modelNotFoundError('OpenAI', req.model)

    const message = apiErrorMessage(result.text, result.status)
    if (result.status === 400 && isTokenParamRejected(message)) {
      tokenParam = tokenParam === 'max_tokens' ? 'max_completion_tokens' : 'max_tokens'
      continue
    }
    if (result.status === 400 && effortAllowed && req.lowEffort && isEffortRejected(message)) {
      effortAllowed = false
      learned.reasoningEffort = false
      continue
    }
    throw new Error(`OpenAI API error ${result.status}: ${message}`)
  }
  throw new Error('OpenAI API kept rejecting the request parameters.')
}

async function generate(req: GenerateRequest): Promise<string> {
  const { text } = await chat({ ...req, lowEffort: req.purpose === 'title', headroom: true })
  const data = JSON.parse(text) as {
    choices: Array<{ message: { content: string | null; refusal?: string | null }; finish_reason?: string }>
  }

  const choice = data.choices[0]
  const content = choice?.message?.content
  if (!content) {
    if (choice?.message?.refusal) throw new Error(`OpenAI declined this request: ${choice.message.refusal}`)
    if (choice?.finish_reason === 'length') {
      throw new Error(`Model ${req.model} hit the token limit before producing any output. Try a different model.`)
    }
    throw new Error('No content in OpenAI response')
  }
  return content
}

async function listModels(apiKey: string): Promise<ModelListEntry[]> {
  const res = await fetch(`${API}/models`, { headers: { Authorization: `Bearer ${apiKey}` } })
  const text = await res.text().catch(() => '')
  if (!res.ok) throw new Error(apiErrorMessage(text, res.status))
  const data = JSON.parse(text) as { data: { id: string }[] }
  return data.data.map((m) => ({ id: m.id }))
}

async function ping(apiKey: string, model: string): Promise<void> {
  // The output is discarded, so skip the reasoning budget.
  await chat({ apiKey, model, prompt: 'hi', maxTokens: 16, lowEffort: true, headroom: false })
}

export const openai: ProviderAdapter = { generate, listModels, ping }
