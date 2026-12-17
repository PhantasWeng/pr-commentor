import { EditorTarget, findEditor, setEditorText } from './editor'
import { createSplitButton } from './split-button'

const INJECTED_ATTR = 'data-pr-commentor-injected'

// Legacy editors: a visible <markdown-toolbar for="textarea-id">
const LEGACY_TOOLBAR = 'markdown-toolbar'
// React editors (textarea and CodeMirror): Primer's ActionBar
const REACT_TOOLBAR = '[role="toolbar"][aria-label="Formatting tools"]'

/** Inject into every editor toolbar at or below `root`. */
export function processToolbars(root: Document | Element): void {
  forEachMatch(root, LEGACY_TOOLBAR, injectLegacyButton)
  forEachMatch(root, REACT_TOOLBAR, injectReactButton)
}

function forEachMatch(root: Document | Element, selector: string, fn: (el: HTMLElement) => void): void {
  if (root instanceof HTMLElement && root.matches(selector)) fn(root)
  root.querySelectorAll<HTMLElement>(selector).forEach(fn)
}

function injectLegacyButton(toolbar: HTMLElement): void {
  if (toolbar.hasAttribute(INJECTED_ATTR)) return
  // React editors keep a display:none <markdown-toolbar> as a helper; the toolbar users see
  // is the ActionBar, handled by injectReactButton.
  if (toolbar.style.display === 'none') return

  const textareaId = toolbar.getAttribute('for')
  if (!textareaId) return

  const textarea = document.getElementById(textareaId) as HTMLTextAreaElement | null
  if (!textarea) return

  toolbar.setAttribute(INJECTED_ATTR, 'true')
  toolbar.appendChild(createButton(() => textarea))
}

function injectReactButton(toolbar: HTMLElement): void {
  if (toolbar.hasAttribute(INJECTED_ATTR)) return

  // Sit next to the ActionBar, not inside it: it moves overflowing children into a menu
  const actionBar = toolbar.closest('[data-component="ActionBar"]') ?? toolbar
  toolbar.setAttribute(INJECTED_ATTR, 'true')
  actionBar.parentElement?.appendChild(createButton(() => findEditor(toolbar)))
}

/** `getEditor` runs on every write: the editor may be re-mounted while the request is running. */
function createButton(getEditor: () => EditorTarget | null): HTMLElement {
  return createSplitButton('description', (text) => {
    const editor = getEditor()
    if (!editor) throw new Error('Could not find the description editor. Nothing was written.')
    setEditorText(editor, text)
  })
}
