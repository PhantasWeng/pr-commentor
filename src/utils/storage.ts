import { ExtensionSettings, DEFAULT_SETTINGS, AI_PROVIDERS, AIProvider, ProviderConfig } from '../types/settings'

const STORAGE_KEY = 'pr_commentor_settings'

/** Stored shape, including keys from older versions that are migrated on read. */
type StoredSettings = Omit<Partial<ExtensionSettings>, 'providers'> & {
  providers?: Partial<Record<AIProvider, Partial<ProviderConfig>>>
  /** v1.1.0 and earlier: a single custom-instruction field shared by both prompts. */
  prefixPrompt?: string
  /** v1.2.x and earlier: one key and model, belonging to whichever provider was selected. */
  aiApiKey?: string
  aiModel?: string
}

function migrate(stored: StoredSettings | undefined): ExtensionSettings {
  const settings: StoredSettings = { ...DEFAULT_SETTINGS, ...stored }

  if (stored?.prefixPrompt) {
    if (stored.titlePrompt === undefined) settings.titlePrompt = stored.prefixPrompt
    if (stored.summaryPrompt === undefined) settings.summaryPrompt = stored.prefixPrompt
  }
  delete settings.prefixPrompt

  const providers = {} as Record<AIProvider, ProviderConfig>
  for (const id of AI_PROVIDERS) {
    providers[id] = { ...DEFAULT_SETTINGS.providers[id], ...stored?.providers?.[id] }
  }
  if (!AI_PROVIDERS.includes(settings.aiProvider as AIProvider)) settings.aiProvider = DEFAULT_SETTINGS.aiProvider
  if (!stored?.providers && (stored?.aiApiKey || stored?.aiModel)) {
    const legacy = providers[settings.aiProvider!]
    if (stored.aiApiKey) legacy.apiKey = stored.aiApiKey
    if (stored.aiModel) legacy.model = stored.aiModel
  }
  settings.providers = providers
  delete settings.aiApiKey
  delete settings.aiModel

  return settings as ExtensionSettings
}

export async function getSettings(): Promise<ExtensionSettings> {
  return new Promise((resolve) => {
    chrome.storage.sync.get(STORAGE_KEY, (result) => {
      resolve(migrate(result[STORAGE_KEY] as StoredSettings | undefined))
    })
  })
}

export async function saveSettings(settings: ExtensionSettings): Promise<void> {
  // Settings sync across devices, and a device still on v1.2.x reads only the
  // single-provider fields — mirror the active provider into them.
  const active = settings.providers[settings.aiProvider]
  const stored: StoredSettings = { ...settings, aiApiKey: active.apiKey, aiModel: active.model }

  return new Promise((resolve, reject) => {
    chrome.storage.sync.set({ [STORAGE_KEY]: stored }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message))
      } else {
        resolve()
      }
    })
  })
}

/** Run `listener` when the settings change in any tab or on another device. Returns a function that stops it. */
export function onSettingsChanged(listener: () => void): () => void {
  const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area === 'sync' && STORAGE_KEY in changes) listener()
  }
  chrome.storage.onChanged.addListener(onChange)
  return () => chrome.storage.onChanged.removeListener(onChange)
}
