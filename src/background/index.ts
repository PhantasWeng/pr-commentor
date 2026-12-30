import { ExtensionMessage, MessageResponse, GeneratePayload, MenuData } from '../types/messages'
import { ExtensionSettings, DEFAULT_MODEL } from '../types/settings'
import { TemplateKind } from '../types/templates'
import { getSettings } from '../utils/storage'
import { getActiveTemplate, getTemplateState, setActiveTemplate } from '../utils/templates'
import { fetchChanges } from '../lib/github'
import { buildPrompt } from '../lib/prompt'
import { generateText, MAX_OUTPUT_TOKENS } from '../providers'
import { PROVIDER_META } from '../providers/catalog'

function activeProvider(settings: ExtensionSettings): { apiKey: string; model: string } {
  const { apiKey, model } = settings.providers[settings.aiProvider]
  if (!apiKey) {
    const { label } = PROVIDER_META[settings.aiProvider]
    throw new Error(`${label} API key not configured. Please open the extension settings.`)
  }
  return { apiKey, model: model || DEFAULT_MODEL[settings.aiProvider] }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.runtime.openOptionsPage()
})

chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage()
})

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, sender, sendResponse: (response: MessageResponse) => void) => {
    const result = handleMessage(message, sender)
    if (!result) return false

    result
      .then((data) => sendResponse({ success: true, data }))
      .catch((err: Error) => sendResponse({ success: false, error: err.message }))
    return true // Keep async channel open
  }
)

function handleMessage(message: ExtensionMessage, sender: chrome.runtime.MessageSender): Promise<unknown> | null {
  switch (message.type) {
    case 'GENERATE_SUMMARY':
      return generate('description', message.payload)
    case 'GENERATE_TITLE':
      return generate('title', message.payload)
    case 'GET_MENU':
      return getMenuData()
    case 'SET_ACTIVE_TEMPLATE':
      return setActiveTemplate(message.payload.kind, message.payload.id).then(() => null)
    case 'OPEN_TEMPLATE_SETTINGS':
      return openTemplateSettings(message.payload.kind, sender.tab).then(() => null)
    default:
      return null
  }
}

async function getMenuData(): Promise<MenuData> {
  const [state, { uiLanguage }] = await Promise.all([getTemplateState(), getSettings()])
  const enabled = (kind: TemplateKind) => state.templates[kind].filter((t) => t.enabled)
  return { ...state, templates: { title: enabled('title'), description: enabled('description') }, uiLanguage }
}

/** Open the options page at the templates, next to the PR tab. */
async function openTemplateSettings(kind: TemplateKind, from?: chrome.tabs.Tab): Promise<void> {
  const page = chrome.runtime.getManifest().options_ui!.page!
  await chrome.tabs.create({
    url: chrome.runtime.getURL(`${page}#write-${kind}`),
    index: from ? from.index + 1 : undefined,
  })
}

async function generate(kind: TemplateKind, payload: GeneratePayload): Promise<string> {
  const settings = await getSettings()
  const ai = activeProvider(settings)
  const [source, template] = await Promise.all([
    fetchChanges(payload, settings.githubToken),
    getActiveTemplate(kind),
  ])

  const prompt = buildPrompt(kind, source, {
    language: settings.responseLanguage,
    template: template.body,
    rules: kind === 'title' ? settings.titlePrompt : settings.summaryPrompt,
    instruction: payload.instruction,
  })
  return generateText(settings.aiProvider, { ...ai, prompt, maxTokens: MAX_OUTPUT_TOKENS[kind], purpose: kind })
}
