import { TemplateKind } from '../types/templates'

/**
 * Create the place for a Generate button and render it once the UI has loaded. React only loads
 * here, on PR and compare pages, not on the rest of GitHub.
 */
export function createButtonHost(kind: TemplateKind, write: (text: string) => void): HTMLElement {
  const host = document.createElement('span')
  host.dataset.prc = kind
  host.style.cssText = 'display: inline-flex; flex: none; align-self: center; margin-inline: 4px'
  void import('./mount').then(({ mountSplitButton }) => mountSplitButton(host, kind, write))
  return host
}
