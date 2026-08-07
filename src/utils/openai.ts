const CHAT_COMPLETIONS_URL = 'https://api.openai.com/v1/chat/completions'

// Reasoning tokens are billed against max_completion_tokens before any visible
// content is produced, so reasoning-capable models need spare budget or the
// response comes back empty with finish_reason "length".
const REASONING_HEADROOM = 8192

export interface ChatRequest {
  apiKey: string
  model: string
  prompt: string
  maxTokens: number
  /** Skip the reasoning budget — useful for connectivity pings that discard the output. */
  reasoningHeadroom?: boolean
}

export interface ChatResult {
  ok: boolean
  status: number
  text: string
}

/**
 * GPT-5 series and o-series models reject `max_tokens` and require
 * `max_completion_tokens` instead. New model names appear faster than we can
 * hardcode them, so this is only a first guess — postOpenAIChat retries with
 * the other parameter when the API rejects it.
 */
export function usesMaxCompletionTokens(model: string): boolean {
  return /^(gpt-[5-9]|o\d)/i.test(model)
}

function isTokenParamRejected(text: string): boolean {
  return /Unsupported parameter: '(max_tokens|max_completion_tokens)'/i.test(text)
}

async function postChat(req: ChatRequest, useCompletionTokens: boolean): Promise<ChatResult> {
  const body: Record<string, unknown> = {
    model: req.model,
    messages: [{ role: 'user', content: req.prompt }],
  }

  if (useCompletionTokens) {
    body.max_completion_tokens =
      req.reasoningHeadroom === false ? req.maxTokens : req.maxTokens + REASONING_HEADROOM
  } else {
    body.max_tokens = req.maxTokens
  }

  const response = await fetch(CHAT_COMPLETIONS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${req.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  return {
    ok: response.ok,
    status: response.status,
    text: await response.text().catch(() => ''),
  }
}

/** POST to chat/completions, retrying once if the token limit parameter was the wrong one. */
export async function postOpenAIChat(req: ChatRequest): Promise<ChatResult> {
  const useCompletionTokens = usesMaxCompletionTokens(req.model)
  const result = await postChat(req, useCompletionTokens)
  if (result.ok || !isTokenParamRejected(result.text)) return result
  return postChat(req, !useCompletionTokens)
}

/** Pull the human-readable message out of an OpenAI error body, falling back to the raw text. */
export function openAIErrorMessage(text: string, status: number): string {
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string } }
    if (parsed?.error?.message) return parsed.error.message
  } catch {
    // Not JSON — fall through.
  }
  return text || `HTTP ${status}`
}
