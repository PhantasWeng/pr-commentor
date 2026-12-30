import { createRoot, Root } from 'react-dom/client'
import { TemplateKind } from '../types/templates'
import { clearOnPageChange } from './one-time'
import { SplitButton } from './split-button'

const roots = new Map<HTMLElement, Root>()

export function mountSplitButton(host: HTMLElement, kind: TemplateKind, write: (text: string) => void): void {
  const root = createRoot(host)
  roots.set(host, root)
  root.render(<SplitButton kind={kind} write={write} />)
}

/** Call after each navigation. GitHub drops our elements without telling React. */
export function onNavigate(): void {
  clearOnPageChange()
  for (const [host, root] of roots) {
    if (host.isConnected) continue
    root.unmount()
    roots.delete(host)
  }
}

let portal: HTMLElement | null = null

/**
 * Menus and panels render here, outside GitHub's toolbars and forms: nothing can clip them, and
 * their fields are never taken for part of the PR form or editor.
 */
export function portalContainer(): HTMLElement {
  if (portal?.isConnected) return portal

  portal = document.createElement('div')
  portal.dataset.prc = ''
  portal.style.cssText = 'position: relative; z-index: 1000'
  // Keep typing here from reaching GitHub's keyboard shortcuts
  portal.addEventListener('keydown', (e) => e.stopPropagation())
  document.body.appendChild(portal)
  return portal
}
