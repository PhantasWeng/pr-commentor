import { TEMPLATE_STRINGS } from '../i18n/templates'
import { UILanguage } from '../types/settings'
import { Template, TemplateKind, TemplateState, TEMPLATE_KINDS } from '../types/templates'
import {
  deleteTemplate, getTemplateState, isTemplateChange, saveTemplate, setActiveTemplate, TemplateTooLongError,
} from '../utils/templates'

// Templates save on their own, apart from the settings form: which one is in use also
// changes from the PR page, so it has to take effect right away.

type Draft = Pick<Template, 'name' | 'body'>

const section = document.getElementById('templates') as HTMLElement
const kindGroup = document.getElementById('tpl-kinds') as HTMLDivElement
const list = document.getElementById('tpl-list') as HTMLDivElement
const nameInput = document.getElementById('tpl-name') as HTMLInputElement
const bodyInput = document.getElementById('tpl-body') as HTMLTextAreaElement
const titleNote = document.getElementById('tpl-title-note') as HTMLParagraphElement
const saveBtn = document.getElementById('tpl-save') as HTMLButtonElement
const useBtn = document.getElementById('tpl-use') as HTMLButtonElement
const duplicateBtn = document.getElementById('tpl-duplicate') as HTMLButtonElement
const deleteBtn = document.getElementById('tpl-delete') as HTMLButtonElement
const errorText = document.getElementById('tpl-error') as HTMLParagraphElement

let t = TEMPLATE_STRINGS.english as Record<keyof typeof TEMPLATE_STRINGS.english, string>
let state: TemplateState | null = null
let kind: TemplateKind = 'description'
/** The template open in the editor; falls back to the one in use. */
const selected: Partial<Record<TemplateKind, string>> = {}
/** Unsaved edits by template id, kept while switching between templates. */
const drafts = new Map<string, Draft>()
let confirmingDelete = false

function current(): Template {
  const templates = state!.templates[kind]
  return templates.find((x) => x.id === selected[kind])
    ?? templates.find((x) => x.id === state!.active[kind])!
}

function isDirty(template: Template): boolean {
  const draft = drafts.get(template.id)
  return !!draft && (draft.name !== template.name || draft.body !== template.body)
}

function badge(text: string): HTMLSpanElement {
  const el = document.createElement('span')
  el.className = 'active-badge active-badge--sm'
  el.textContent = text
  return el
}

function renderList(): void {
  const open = current()
  const items = state!.templates[kind].map((template) => {
    const item = document.createElement('button')
    item.type = 'button'
    item.className = 'provider-item'
    item.classList.toggle('provider-item--selected', template.id === open.id)
    item.setAttribute('aria-pressed', String(template.id === open.id))

    const top = document.createElement('span')
    top.className = 'provider-item-top'
    const name = document.createElement('span')
    name.className = 'provider-name'
    name.textContent = (drafts.get(template.id) ?? template).name || t['tpl-untitled']
    top.append(name)
    if (template.id === state!.active[kind]) top.append(badge(t['tpl-in-use']))
    item.append(top)

    const note = template.builtin ? t['tpl-builtin'] : isDirty(template) ? t['tpl-unsaved'] : ''
    if (note) {
      const sub = document.createElement('span')
      sub.className = 'provider-sub'
      sub.textContent = note
      item.append(sub)
    }

    item.addEventListener('click', () => {
      selected[kind] = template.id
      render()
    })
    return item
  })

  const add = document.createElement('button')
  add.type = 'button'
  add.className = 'btn-secondary template-add'
  add.textContent = t['tpl-add']
  add.addEventListener('click', () => void create(t['tpl-untitled'], t['tpl-starter']))

  list.replaceChildren(...items, add)
}

function updateActions(): void {
  const template = current()
  const custom = !template.builtin
  saveBtn.hidden = deleteBtn.hidden = !custom
  saveBtn.disabled = !isDirty(template) || !nameInput.value.trim() || !bodyInput.value.trim()
  useBtn.disabled = template.id === state!.active[kind]
  deleteBtn.textContent = confirmingDelete ? t['tpl-confirm-delete'] : t['tpl-delete']
}

/** Redraw everything, including the editor fields. */
function render(): void {
  if (!state) return
  confirmingDelete = false
  errorText.textContent = ''

  kindGroup.querySelectorAll<HTMLButtonElement>('.tier-chip').forEach((chip) => {
    const active = chip.dataset.kind === kind
    chip.classList.toggle('tier-chip--active', active)
    chip.setAttribute('aria-pressed', String(active))
  })

  const template = current()
  const { name, body } = drafts.get(template.id) ?? template
  // Assigning an unchanged value would still move the caret
  if (nameInput.value !== name) nameInput.value = name
  if (bodyInput.value !== body) bodyInput.value = body
  nameInput.readOnly = bodyInput.readOnly = !!template.builtin
  titleNote.hidden = kind !== 'title'

  renderList()
  updateActions()
}

async function reload(): Promise<void> {
  state = await getTemplateState()
  render()
}

/** Run a storage write, then show its result or its error. */
async function commit(write: () => Promise<void>): Promise<void> {
  try {
    await write()
    await reload()
  } catch (err) {
    errorText.textContent = err instanceof TemplateTooLongError
      ? t['tpl-too-long']
      : err instanceof Error ? err.message : String(err)
  }
}

function create(name: string, body: string): Promise<void> {
  const template: Template = { id: crypto.randomUUID(), kind, name: name.slice(0, nameInput.maxLength), body }
  return commit(async () => {
    await saveTemplate(template)
    selected[template.kind] = template.id
  }).then(() => {
    if (current().id !== template.id) return
    nameInput.focus()
    nameInput.select()
  })
}

function save(): Promise<void> {
  const template = { ...current(), name: nameInput.value.trim(), body: bodyInput.value.trim() }
  return commit(async () => {
    await saveTemplate(template)
    drafts.delete(template.id)
  })
}

/** Open the section named in the URL — the PR page's "Manage templates" links here. */
function openFromHash(): void {
  const target = TEMPLATE_KINDS.find((k) => location.hash === `#templates-${k}`)
  if (!target) return
  kind = target
  render()
  section.scrollIntoView({ block: 'start' })
}

export function setTemplateLanguage(lang: UILanguage): void {
  t = TEMPLATE_STRINGS[lang] ?? TEMPLATE_STRINGS.english
  render()
}

export async function initTemplates(): Promise<void> {
  kindGroup.addEventListener('click', (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('.tier-chip')
    if (!chip) return
    kind = chip.dataset.kind as TemplateKind
    render()
  })

  for (const input of [nameInput, bodyInput]) {
    input.addEventListener('input', () => {
      drafts.set(current().id, { name: nameInput.value, body: bodyInput.value })
      renderList()
      updateActions()
    })
  }
  // Enter would otherwise submit the settings form around this section
  nameInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return
    e.preventDefault()
    if (!saveBtn.hidden && !saveBtn.disabled) void save()
  })

  saveBtn.addEventListener('click', () => void save())
  useBtn.addEventListener('click', () => {
    const { id } = current()
    void commit(() => setActiveTemplate(kind, id))
  })
  duplicateBtn.addEventListener('click', () => {
    void create(t['tpl-copy-name'].replace('{name}', () => nameInput.value), bodyInput.value)
  })
  deleteBtn.addEventListener('click', () => {
    if (!confirmingDelete) {
      confirmingDelete = true
      updateActions()
      return
    }
    const { id } = current()
    void commit(async () => {
      await deleteTemplate(id)
      drafts.delete(id)
      delete selected[kind]
    })
  })

  // The PR page and other devices can change templates while this page is open
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && isTemplateChange(changes)) void reload()
  })
  window.addEventListener('hashchange', openFromHash)
  window.addEventListener('beforeunload', (e) => {
    const dirty = state && TEMPLATE_KINDS.some((k) => state!.templates[k].some(isDirty))
    if (dirty) e.preventDefault()
  })

  await reload()
  openFromHash()
}
