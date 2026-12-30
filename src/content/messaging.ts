import { ExtensionMessage, GeneratePayload, MessageResponse, ResponseData } from '../types/messages'
import { parsePRUrl, parseCompareUrl } from '../utils/github-url'

const RELOADED = 'Extension was reloaded — please refresh the page and try again.'

/** Send a message to the background. Throws with a message that can be shown to the user. */
export async function send<M extends ExtensionMessage>(message: M): Promise<ResponseData[M['type']]> {
  // Extension context becomes invalid when the extension is reloaded without refreshing the page
  if (!chrome.runtime?.id) throw new Error(RELOADED)

  let response: MessageResponse<ResponseData[M['type']]>
  try {
    response = await chrome.runtime.sendMessage(message)
  } catch (err) {
    const raw = err instanceof Error ? err.message : 'Unknown error occurred'
    const isInvalidated =
      raw.includes('Extension context invalidated') ||
      raw.includes('message port closed') ||
      raw.includes('Cannot read properties of undefined')
    throw new Error(isInvalidated ? RELOADED : raw)
  }
  if (!response.success) throw new Error(response.error)
  return response.data
}

/** The PR or comparison the current page is about. */
export function pagePayload(): GeneratePayload {
  const payload = parsePRUrl(window.location.href) ?? parseCompareUrl(window.location.href)
  if (!payload) throw new Error('Could not parse GitHub URL. Make sure you are on a PR or compare page.')
  return payload
}
