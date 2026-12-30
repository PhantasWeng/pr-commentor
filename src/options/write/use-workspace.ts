import { useState } from 'react'
import { ChangeSource } from '../../lib/github'
import { Template, TemplateKind, TEMPLATE_KINDS } from '../../types/templates'
import { useTemplates } from '../use-templates'
import { useUnsavedWarning } from '../use-unsaved-warning'

/** What the editor has open: the shared rules, a template that is not saved yet, or a template by id. */
export type Selection = 'rules' | 'new' | (string & {})

export type Draft = Pick<Template, 'name' | 'body'>

export interface TryResult {
  text: string
  /** The prompt it came from, to tell when the result no longer matches the editor. */
  prompt: string
}

/**
 * State of the writing page that should survive a visit to another page: unsaved edits, and
 * results that cost an API call.
 */
export function useWorkspace() {
  const templates = useTemplates()
  const [selected, setSelected] = useState<Partial<Record<TemplateKind, Selection>>>({})
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [results, setResults] = useState<Partial<Record<TemplateKind, TryResult>>>({})
  const [ownPr, setOwnPr] = useState<{ url: string; source: ChangeSource } | null>(null)

  const setDraft = (key: string, draft: Draft | null) =>
    setDrafts((all) => {
      const { [key]: _, ...rest } = all
      return draft ? { ...rest, [key]: draft } : rest
    })

  useUnsavedWarning(Object.keys(drafts).length > 0)

  return {
    templates: templates.state,
    saveTemplate: templates.save,
    removeTemplate: templates.remove,
    restoreTemplate: templates.restore,
    setEnabled: templates.setEnabled,
    setActive: templates.setActive,
    selected,
    select: (kind: TemplateKind, selection: Selection) => setSelected((all) => ({ ...all, [kind]: selection })),
    drafts,
    setDraft,
    results,
    setResult: (kind: TemplateKind, result: TryResult) => setResults((all) => ({ ...all, [kind]: result })),
    ownPr,
    setOwnPr,
  }
}

export type Workspace = ReturnType<typeof useWorkspace>

export const rulesKey = (kind: TemplateKind) => `rules:${kind}`
export const newKey = (kind: TemplateKind) => `new:${kind}`

export function kindFromHash(): TemplateKind {
  return TEMPLATE_KINDS.find((kind) => location.hash === `#write-${kind}`) ?? 'description'
}
