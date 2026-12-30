import { createContext, useContext } from 'react'
import { Translate } from '../i18n/settings'
import { ExtensionSettings } from '../types/settings'
import type { useConnectionDrafts } from './use-connection-drafts'
import { Connections } from './use-connections'

export interface AppContext {
  t: Translate
  settings: ExtensionSettings
  /** Change settings. Saved automatically. */
  update: (change: (settings: ExtensionSettings) => ExtensionSettings) => void
  connections: Connections
  connectionDrafts: ReturnType<typeof useConnectionDrafts>
}

export const AppContext = createContext<AppContext | null>(null)

export function useApp(): AppContext {
  const app = useContext(AppContext)
  if (!app) throw new Error('useApp must be used inside <App>')
  return app
}
