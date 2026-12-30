import { useCallback, useEffect, useState } from 'react'
import { Template, TemplateKind, TemplateState } from '../types/templates'
import {
  deleteTemplate, getTemplateState, isTemplateChange, restoreTemplate, saveTemplate, setActiveTemplate, setTemplateEnabled,
} from '../utils/templates'

/** The stored templates, kept current when the PR page or another device changes them. */
export function useTemplates() {
  const [state, setState] = useState<TemplateState | null>(null)

  const reload = useCallback(async () => setState(await getTemplateState()), [])

  useEffect(() => {
    void reload()
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'sync' && isTemplateChange(changes)) void reload()
    }
    chrome.storage.onChanged.addListener(onChange)
    return () => chrome.storage.onChanged.removeListener(onChange)
  }, [reload])

  return {
    state,
    save: async (template: Template) => {
      await saveTemplate(template)
      await reload()
    },
    remove: async (id: string) => {
      await deleteTemplate(id)
      await reload()
    },
    restore: async (id: string) => {
      await restoreTemplate(id)
      await reload()
    },
    setEnabled: async (id: string, enabled: boolean) => {
      await setTemplateEnabled(id, enabled)
      await reload()
    },
    setActive: async (kind: TemplateKind, id: string) => {
      await setActiveTemplate(kind, id)
      await reload()
    },
  }
}
