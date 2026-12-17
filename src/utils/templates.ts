import {
  BUILTIN_TEMPLATES, PER_COMMIT_TEMPLATE_ID, SUMMARY_TEMPLATE_ID,
  StoredTemplate, Template, TemplateKind, TemplateState, TEMPLATE_KINDS,
} from '../types/templates'
import { getSettings } from './storage'

// chrome.storage.sync caps each item at 8 KB, so every template is an item of its own,
// separate from the settings. The active ids are separate too: they change from the PR page.
const TEMPLATE_PREFIX = 'pr_commentor_template:'
const ACTIVE_PREFIX = 'pr_commentor_active_template:'
const DISABLED_PREFIX = 'pr_commentor_disabled_template:'

/** An edited built-in template is stored the same way, under its built-in id. */
type TemplateItem = Omit<Template, 'id' | 'builtin'> & { createdAt: number }

export class TemplateTooLongError extends Error {}

export async function getTemplateState(): Promise<TemplateState> {
  const [items, settings] = await Promise.all([chrome.storage.sync.get(null), getSettings()])

  const item = (id: string) => items[TEMPLATE_PREFIX + id] as TemplateItem | undefined
  const enabled = (id: string) => !(DISABLED_PREFIX + id in items)

  const builtinIds = new Set(TEMPLATE_KINDS.flatMap((kind) => BUILTIN_TEMPLATES[kind].map((t) => t.id)))
  const custom = Object.keys(items)
    .filter((key) => key.startsWith(TEMPLATE_PREFIX))
    .map((key) => key.slice(TEMPLATE_PREFIX.length))
    .filter((id) => !builtinIds.has(id))
    .sort((a, b) => item(a)!.createdAt - item(b)!.createdAt)

  const fallback: Record<TemplateKind, string> = {
    title: BUILTIN_TEMPLATES.title[0].id,
    // Until a template is picked, keep the Style chosen in v1.3.0 or earlier
    description: settings.outputStyle === 'per-commit' ? PER_COMMIT_TEMPLATE_ID : SUMMARY_TEMPLATE_ID,
  }

  const state = { templates: {}, active: {} } as TemplateState
  for (const kind of TEMPLATE_KINDS) {
    const list: StoredTemplate[] = [
      ...BUILTIN_TEMPLATES[kind].map((original) => {
        const { name, body } = item(original.id) ?? original
        const modified = name !== original.name || body !== original.body
        return { ...original, name, body, modified, enabled: enabled(original.id) }
      }),
      ...custom
        .filter((id) => item(id)!.kind === kind)
        .map((id) => ({ id, kind, name: item(id)!.name, body: item(id)!.body, modified: false, enabled: enabled(id) })),
    ]
    state.templates[kind] = list

    // The picked template may have been disabled, or deleted on another device
    const candidates = [items[ACTIVE_PREFIX + kind], fallback[kind]]
    const usable = list.filter((t) => t.enabled)
    state.active[kind] = candidates.find((id) => usable.some((t) => t.id === id)) ?? usable[0]?.id ?? fallback[kind]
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

/** Create a template, or update one. */
export async function saveTemplate({ id, kind, name, body }: Template): Promise<void> {
  const key = TEMPLATE_PREFIX + id
  const existing = (await chrome.storage.sync.get(key))[key] as TemplateItem | undefined
  const stored: TemplateItem = { kind, name, body, createdAt: existing?.createdAt ?? Date.now() }

  // The quota counts the key plus the JSON-encoded value
  const bytes = new TextEncoder().encode(key + JSON.stringify(stored)).length
  if (bytes > chrome.storage.sync.QUOTA_BYTES_PER_ITEM) throw new TemplateTooLongError()

  await chrome.storage.sync.set({ [key]: stored })
}

export async function deleteTemplate(id: string): Promise<void> {
  await chrome.storage.sync.remove([TEMPLATE_PREFIX + id, DISABLED_PREFIX + id])
}

/** Give a built-in template its original text back. */
export async function restoreTemplate(id: string): Promise<void> {
  await chrome.storage.sync.remove(TEMPLATE_PREFIX + id)
}

export async function setTemplateEnabled(id: string, enabled: boolean): Promise<void> {
  if (enabled) await chrome.storage.sync.remove(DISABLED_PREFIX + id)
  else await chrome.storage.sync.set({ [DISABLED_PREFIX + id]: true })
}

/** Whether a chrome.storage change affects getTemplateState(). */
export function isTemplateChange(changes: Record<string, chrome.storage.StorageChange>): boolean {
  return Object.keys(changes).some((key) =>
    [TEMPLATE_PREFIX, ACTIVE_PREFIX, DISABLED_PREFIX].some((prefix) => key.startsWith(prefix))
  )
}
