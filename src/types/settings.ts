export type AIProvider = 'claude' | 'openai' | 'gemini'

export const AI_PROVIDERS: readonly AIProvider[] = ['claude', 'openai', 'gemini']
export type ResponseLanguage =
  | 'english'
  | 'traditional-chinese'
  | 'simplified-chinese'
  | 'japanese'
  | 'korean'
  | 'spanish'
  | 'portuguese'
  | 'french'
  | 'german'
  | 'italian'
  | 'russian'
  | 'thai'
  | 'vietnamese'
  | 'indonesian'
  | 'turkish'
  | 'dutch'
export type OutputStyle = 'summary' | 'per-commit'
export type UILanguage =
  | 'english'
  | 'traditional-chinese'
  | 'simplified-chinese'
  | 'japanese'
  | 'korean'
  | 'spanish'
  | 'portuguese'
  | 'french'
  | 'german'
  | 'italian'
  | 'russian'
  | 'thai'
  | 'vietnamese'
  | 'indonesian'
  | 'turkish'
  | 'dutch'

/** Each provider keeps its own key and model, so switching providers loses nothing. */
export interface ProviderConfig {
  apiKey: string
  model: string
}

export interface ExtensionSettings {
  githubToken: string
  /** The provider the GitHub buttons use. */
  aiProvider: AIProvider
  providers: Record<AIProvider, ProviderConfig>
  responseLanguage: ResponseLanguage
  /** v1.3.0 and earlier. Now only the default description template until one is picked. */
  outputStyle: OutputStyle
  titlePrompt: string
  summaryPrompt: string
  uiLanguage: UILanguage
}

export const DEFAULT_MODEL: Record<AIProvider, string> = {
  claude: 'claude-sonnet-5-5',
  openai: 'gpt-5-mini',
  gemini: 'gemini-2.5-flash',
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  githubToken: '',
  aiProvider: 'claude',
  providers: {
    claude: { apiKey: '', model: DEFAULT_MODEL.claude },
    openai: { apiKey: '', model: DEFAULT_MODEL.openai },
    gemini: { apiKey: '', model: DEFAULT_MODEL.gemini },
  },
  responseLanguage: 'english',
  outputStyle: 'summary',
  titlePrompt: '',
  summaryPrompt: '',
  uiLanguage: 'english',
}
