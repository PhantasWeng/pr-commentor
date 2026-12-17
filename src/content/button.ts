import { parsePRUrl, parseCompareUrl } from '../utils/github-url'
import { EditorTarget, findEditor, setEditorText } from './editor'
import { GenerateSummaryMessage, MessageResponse } from '../types/messages'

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

function createButton(getEditor: () => EditorTarget | null): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'pr-commentor-btn'
  button.setAttribute('aria-label', 'Generate PR Description')
  button.textContent = 'Generate Description'
  button.addEventListener('click', () => handleClick(button, getEditor))
  return button
}

async function handleClick(button: HTMLButtonElement, getEditor: () => EditorTarget | null): Promise<void> {
  // Looked up on every write: the editor may be re-mounted while the request is running
  const write = (text: string): void => {
    const editor = getEditor()
    if (editor) setEditorText(editor, text)
    else console.warn('[PR Commentor] Editor not found; nothing was written.')
  }
  // Show errors inline in the editor so the user can see them
  const showError = (message: string): void => write(`<!-- Error: ${message} -->`)

  const prInfo = parsePRUrl(window.location.href)
  const compareInfo = parseCompareUrl(window.location.href)

  if (!prInfo && !compareInfo) {
    showError('Could not parse GitHub URL. Make sure you are on a PR or compare page.')
    return
  }

  // Extension context becomes invalid when the extension is reloaded without refreshing the page
  if (!chrome.runtime?.id) {
    showError('Extension was reloaded — please refresh the page and try again.')
    return
  }

  button.disabled = true
  button.textContent = 'Generating...'
  button.classList.add('pr-commentor-btn--loading')

  try {
    const payload = prInfo
      ? { owner: prInfo.owner, repo: prInfo.repo, pullNumber: prInfo.pullNumber }
      : { owner: compareInfo!.owner, repo: compareInfo!.repo, base: compareInfo!.base, head: compareInfo!.head }

    const message: GenerateSummaryMessage = {
      type: 'GENERATE_SUMMARY',
      payload,
    }

    const response: MessageResponse = await chrome.runtime.sendMessage(message)

    if (response.success) {
      write(response.data)
    } else {
      showError(response.error)
    }
  } catch (err) {
    const raw = err instanceof Error ? err.message : 'Unknown error occurred'
    const isInvalidated =
      raw.includes('Extension context invalidated') ||
      raw.includes('message port closed') ||
      raw.includes('Cannot read properties of undefined')
    showError(
      isInvalidated
        ? 'Extension was reloaded — please refresh the page and try again.'
        : raw
    )
  } finally {
    button.disabled = false
    button.textContent = 'Generate Description'
    button.classList.remove('pr-commentor-btn--loading')
  }
}
