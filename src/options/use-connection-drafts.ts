import { useState } from 'react'
import { AIProvider, ProviderConfig } from '../types/settings'
import { useUnsavedWarning } from './use-unsaved-warning'

/** Unsaved edits of the connections page. Kept here so they survive a visit to another page. */
export interface ConnectionDrafts {
  github?: string
  providers: Partial<Record<AIProvider, ProviderConfig>>
}

export function useConnectionDrafts() {
  const [drafts, setDrafts] = useState<ConnectionDrafts>({ providers: {} })
  useUnsavedWarning(drafts.github !== undefined || Object.values(drafts.providers).some(Boolean))

  return {
    drafts,
    /** Pass undefined to discard. */
    setGitHubDraft: (github: string | undefined) => setDrafts((all) => ({ ...all, github })),
    setProviderDraft: (id: AIProvider, draft: ProviderConfig | undefined) =>
      setDrafts((all) => ({ ...all, providers: { ...all.providers, [id]: draft } })),
  }
}
