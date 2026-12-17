import { TEMPLATE_STRINGS, TemplateStringKey } from '../i18n/templates'
import { MenuData } from '../types/messages'
import { TemplateKind } from '../types/templates'
import { pagePayload, send } from './messaging'
import { getInstruction, setInstruction } from './one-time'
import { closePopover, openPopover, popoverAnchor } from './popover'

const svg = (paths: string, size: number): string =>
  `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`

const SPARKLE = svg('<path d="M7 2l1.4 3.6L12 7l-3.6 1.4L7 12l-1.4-3.6L2 7l3.6-1.4z"/><path d="M12.5 10.5v3M11 12h3"/>', 14)
const CHEVRON = svg('<path d="M4 6l4 4 4-4"/>', 12)
const CHECK = svg('<path d="M3.5 8.5l3 3 6-7"/>', 14)
const CROSS = svg('<path d="M4 4l8 8M12 4l-8 8"/>', 14)

const BUTTON_LABEL: Record<TemplateKind, string> = {
  title: 'Generate Title',
  description: 'Generate Description',
}

/**
 * The "Generate" button with its options menu.
 * `write` puts the generated text into the page and throws when it cannot.
 */
export function createSplitButton(kind: TemplateKind, write: (text: string) => void): HTMLElement {
  const group = document.createElement('div')
  group.className = `pr-commentor-group pr-commentor-group--${kind}`
  group.classList.toggle('pr-commentor-group--one-time', !!getInstruction(kind))
  group.dataset.kind = kind
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', BUTTON_LABEL[kind])

  const main = button('pr-commentor-main', '')
  main.innerHTML = `${SPARKLE}<span class="pr-commentor-label"></span><span class="pr-commentor-dot"></span>`
  const label = main.querySelector('.pr-commentor-label')!
  label.textContent = BUTTON_LABEL[kind]

  const more = button('pr-commentor-more', '')
  more.innerHTML = CHEVRON
  more.setAttribute('aria-label', `${BUTTON_LABEL[kind]}: more options`)
  more.setAttribute('aria-haspopup', 'menu')
  more.setAttribute('aria-expanded', 'false')

  main.addEventListener('click', async () => {
    closePopover()
    main.disabled = more.disabled = true
    group.classList.add('pr-commentor-group--loading')
    label.textContent = 'Generating…'
    try {
      const payload = { ...pagePayload(), instruction: getInstruction(kind) || undefined }
      write(await send({ type: kind === 'title' ? 'GENERATE_TITLE' : 'GENERATE_SUMMARY', payload }))
    } catch (err) {
      showError(group, err)
    } finally {
      main.disabled = more.disabled = false
      group.classList.remove('pr-commentor-group--loading')
      label.textContent = BUTTON_LABEL[kind]
    }
  })

  // An outside click closes the menu before this button's click fires; without this check
  // the click would open it right back.
  let wasOpen = false
  more.addEventListener('pointerdown', () => { wasOpen = popoverAnchor() === more })
  more.addEventListener('click', async () => {
    const close = wasOpen || popoverAnchor() === more
    wasOpen = false
    if (close) {
      closePopover()
      return
    }
    try {
      openMenu(kind, more, await send({ type: 'GET_MENU' }))
    } catch (err) {
      showError(group, err)
    }
  })

  group.append(main, more)
  return group
}

function openMenu(kind: TemplateKind, anchor: HTMLElement, menu: MenuData): void {
  const t = TEMPLATE_STRINGS[menu.uiLanguage] ?? TEMPLATE_STRINGS.english

  const caption = document.createElement('div')
  caption.className = 'pr-commentor-caption'
  caption.textContent = t['tpl-section']

  const templates = menu.templates[kind].map((template) => {
    const active = template.id === menu.active[kind]
    const item = menuItem(template.name, active ? CHECK : '', () => {
      closePopover()
      anchor.focus()
      send({ type: 'SET_ACTIVE_TEMPLATE', payload: { kind, id: template.id } }).catch((err) => showError(anchor, err))
    })
    item.setAttribute('role', 'menuitemradio')
    item.setAttribute('aria-checked', String(active))
    return item
  })

  const separator = document.createElement('div')
  separator.className = 'pr-commentor-separator'
  separator.setAttribute('role', 'separator')

  const activeName = menu.templates[kind].find((x) => x.id === menu.active[kind])!.name
  const oneTime = menuItem(
    `${t['tpl-one-time']}…`,
    getInstruction(kind) ? '<span class="pr-commentor-dot"></span>' : '',
    () => openInstructionPanel(kind, anchor, t, activeName)
  )
  const manage = menuItem(`${t['tpl-manage']}…`, '', () => {
    closePopover()
    send({ type: 'OPEN_TEMPLATE_SETTINGS', payload: { kind } }).catch((err) => showError(anchor, err))
  })

  const items = [...templates, oneTime, manage]
  anchor.setAttribute('aria-expanded', 'true')
  const el = openPopover(anchor, [caption, ...templates, separator, oneTime, manage], {
    className: 'pr-commentor-menu',
    role: 'menu',
    label: t['tpl-more'],
    lightDismiss: true,
    onClose: () => anchor.setAttribute('aria-expanded', 'false'),
  })

  el.addEventListener('keydown', (e) => {
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    items[(next + items.length) % items.length].focus()
  })
  items[0].focus()
}

function openInstructionPanel(
  kind: TemplateKind,
  anchor: HTMLElement,
  t: Record<TemplateStringKey, string>,
  templateName: string
): void {
  const head = document.createElement('div')
  head.className = 'pr-commentor-panel-head'
  const title = document.createElement('label')
  title.htmlFor = 'pr-commentor-instruction'
  title.textContent = t['tpl-one-time']
  const cross = button('pr-commentor-icon', '')
  cross.innerHTML = CROSS
  cross.setAttribute('aria-label', t['tpl-close'])
  head.append(title, cross)

  const hint = document.createElement('p')
  hint.textContent = t['tpl-one-time-hint'].replace('{name}', () => templateName)

  const input = document.createElement('textarea')
  input.id = 'pr-commentor-instruction'
  input.rows = 4
  input.placeholder = t['tpl-one-time-placeholder']
  input.value = getInstruction(kind)

  const clear = button('pr-commentor-btn pr-commentor-btn--quiet', t['tpl-clear'])
  const cancel = button('pr-commentor-btn', t['tpl-cancel'])
  const apply = button('pr-commentor-btn pr-commentor-btn--solid', t['tpl-apply'])
  const foot = document.createElement('div')
  foot.className = 'pr-commentor-panel-foot'
  foot.append(clear, cancel, apply)

  const finish = (text?: string): void => {
    if (text !== undefined) setInstruction(kind, text)
    closePopover()
    anchor.focus()
  }
  cross.addEventListener('click', () => finish())
  cancel.addEventListener('click', () => finish())
  clear.addEventListener('click', () => finish(''))
  apply.addEventListener('click', () => finish(input.value.trim()))

  openPopover(anchor, [head, hint, input, foot], {
    className: 'pr-commentor-panel',
    role: 'dialog',
    label: t['tpl-one-time'],
    lightDismiss: false,
  })
  input.focus()
}

/** Shown under the button, so whatever is already in the editor stays untouched. */
function showError(anchor: HTMLElement, err: unknown): void {
  const text = document.createElement('span')
  text.textContent = err instanceof Error ? err.message : String(err)
  const cross = button('pr-commentor-icon', '')
  cross.innerHTML = CROSS
  cross.setAttribute('aria-label', 'Close')
  cross.addEventListener('click', closePopover)
  openPopover(anchor, [text, cross], { className: 'pr-commentor-error', role: 'alert', lightDismiss: true })
}

function button(className: string, text: string): HTMLButtonElement {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = className
  el.textContent = text
  return el
}

function menuItem(text: string, mark: string, onClick: () => void): HTMLButtonElement {
  const el = button('pr-commentor-item', '')
  el.setAttribute('role', 'menuitem')
  el.innerHTML = `<span class="pr-commentor-mark">${mark}</span><span class="pr-commentor-item-text"></span>`
  el.lastElementChild!.textContent = text
  el.addEventListener('click', onClick)
  return el
}
