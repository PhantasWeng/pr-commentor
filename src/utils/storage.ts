import { ExtensionSettings, DEFAULT_SETTINGS } from '../types/settings'

const STORAGE_KEY = 'pr_commentor_settings'

/** Stored shape, including keys from older versions that are migrated on read. */
type StoredSettings = Partial<ExtensionSettings> & {
  /** v1.1.0 and earlier: a single custom-instruction field shared by both prompts. */
  prefixPrompt?: string
}

function migrate(stored: StoredSettings | undefined): ExtensionSettings {
  const settings: StoredSettings = { ...DEFAULT_SETTINGS, ...stored }

  if (stored?.prefixPrompt) {
    if (stored.titlePrompt === undefined) settings.titlePrompt = stored.prefixPrompt
    if (stored.summaryPrompt === undefined) settings.summaryPrompt = stored.prefixPrompt
  }
  delete settings.prefixPrompt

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
  return new Promise((resolve, reject) => {
    chrome.storage.sync.set({ [STORAGE_KEY]: settings }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message))
      } else {
        resolve()
      }
    })
  })
}
