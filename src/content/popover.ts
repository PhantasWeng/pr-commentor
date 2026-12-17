let current: { el: HTMLElement; anchor: HTMLElement; onClose?: () => void } | null = null

/** The element whose popover is open, if any. */
export function popoverAnchor(): HTMLElement | null {
  return current?.anchor ?? null
}

export function closePopover(): void {
  const closing = current
  current = null
  // Removing the element also takes it out of the top layer, without a toggle event
  closing?.el.remove()
  closing?.onClose?.()
}

interface PopoverOptions {
  className: string
  role: string
  label?: string
  /** Close on an outside click. Off for panels holding text the user typed. */
  lightDismiss: boolean
  onClose?: () => void
}

/**
 * Open `content` under `anchor`, aligned to its right edge. One popover is open at a time.
 *
 * It lives in <body> and the top layer, so GitHub's toolbars cannot clip it, and its fields are
 * never taken for part of the PR form or editor.
 */
export function openPopover(anchor: HTMLElement, content: Node[], options: PopoverOptions): HTMLElement {
  closePopover()

  const el = document.createElement('div')
  el.className = `pr-commentor-pop ${options.className}`
  el.popover = options.lightDismiss ? 'auto' : 'manual'
  el.setAttribute('role', options.role)
  if (options.label) el.setAttribute('aria-label', options.label)
  el.append(...content)

  // Absolute page coordinates, so it scrolls along with the anchor
  if (anchor.isConnected) {
    const rect = anchor.getBoundingClientRect()
    el.style.top = `${rect.bottom + window.scrollY + 6}px`
    el.style.right = `${Math.max(8, document.documentElement.clientWidth - rect.right)}px`
  } else {
    // GitHub re-rendered the toolbar while a request was running
    el.style.top = `${window.scrollY + 16}px`
    el.style.right = '16px'
  }

  el.addEventListener('toggle', (e) => {
    // The browser closed it: an outside click, or another popover opening
    if ((e as ToggleEvent).newState === 'closed' && current?.el === el) closePopover()
  })
  // Keep typing here from reaching GitHub's keyboard shortcuts
  el.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (e.key !== 'Escape' || e.isComposing) return
    e.preventDefault()
    closePopover()
    anchor.focus()
  })

  document.body.appendChild(el)
  current = { el, anchor, onClose: options.onClose }
  el.showPopover()
  return el
}
