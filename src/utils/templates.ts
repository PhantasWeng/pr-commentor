import {
  BUILTIN_TEMPLATES, PER_COMMIT_TEMPLATE_ID, SUMMARY_TEMPLATE_ID,
  Template, TemplateKind, TemplateState, TEMPLATE_KINDS,
} from '../types/templates'
import { getSettings } from './storage'

// chrome.storage.sync caps each item at 8 KB, so every template is an item of its own,
// separate from the settings. The active ids are separate too: they change from the PR page.
const TEMPLATE_PREFIX = 'pr_commentor_template:'
const ACTIVE_PREFIX = 'pr_commentor_active_template:'

type StoredTemplate = Omit<Template, 'id' | 'builtin'> & { createdAt: number }

export class TemplateTooLongError extends Error {}

export async function getTemplateState(): Promise<TemplateState> {
  const [items, settings] = await Promise.all([chrome.storage.sync.get(null), getSettings()])

  const custom = Object.entries(items)
    .filter(([key]) => key.startsWith(TEMPLATE_PREFIX))
    .map(([key, value]) => ({ ...(value as StoredTemplate), id: key.slice(TEMPLATE_PREFIX.length) }))
    .sort((a, b) => a.createdAt - b.createdAt)

  const fallback: Record<TemplateKind, string> = {
    title: BUILTIN_TEMPLATES.title[0].id,
    // Until a template is picked, keep the Style chosen in v1.3.0 or earlier
    description: settings.outputStyle === 'per-commit' ? PER_COMMIT_TEMPLATE_ID : SUMMARY_TEMPLATE_ID,
  }

  const state = { templates: {}, active: {} } as TemplateState
  for (const kind of TEMPLATE_KINDS) {
    const list = [
      ...BUILTIN_TEMPLATES[kind],
      ...custom.filter((t) => t.kind === kind).map(({ id, name, body }) => ({ id, kind, name, body })),
    ]
    const stored = items[ACTIVE_PREFIX + kind] as string | undefined
    state.templates[kind] = list
    // The stored id may point to a template deleted on another device
    state.active[kind] = list.some((t) => t.id === stored) ? stored! : fallback[kind]
  }
  return state
}

export async function getActiveTemplate(kind: TemplateKind): Promise<Template> {
  const { templates, active } = await getTemplateState()
  return templates[kind].find((t) => t.id === active[kind])!
}

export async function setActiveTemplate(kind: TemplateKind, id: string): Promise<void> {
  await chrome.storage.sync.set({ [ACTIVE_PREFIX + kind]: id })
}

/** Create or update a custom template. */
export async function saveTemplate({ id, kind, name, body }: Template): Promise<void> {
  const key = TEMPLATE_PREFIX + id
  const existing = (await chrome.storage.sync.get(key))[key] as StoredTemplate | undefined
  const stored: StoredTemplate = { kind, name, body, createdAt: existing?.createdAt ?? Date.now() }

  // The quota counts the key plus the JSON-encoded value
  const bytes = new TextEncoder().encode(key + JSON.stringify(stored)).length
  if (bytes > chrome.storage.sync.QUOTA_BYTES_PER_ITEM) throw new TemplateTooLongError()

  await chrome.storage.sync.set({ [key]: stored })
}

export async function deleteTemplate(id: string): Promise<void> {
  await chrome.storage.sync.remove(TEMPLATE_PREFIX + id)
}

/** Whether a chrome.storage change touches the templates or which one is active. */
export function isTemplateChange(changes: Record<string, chrome.storage.StorageChange>): boolean {
  return Object.keys(changes).some((key) => key.startsWith(TEMPLATE_PREFIX) || key.startsWith(ACTIVE_PREFIX))
}
