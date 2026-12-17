/** A place the generated description can be written to. */
export type EditorTarget = HTMLTextAreaElement | HTMLElement

const EDITOR_SELECTOR = 'textarea, .cm-content[contenteditable="true"]'

/**
 * Find the editor a React toolbar belongs to. Call this when the text is about to be written,
 * not at injection time: GitHub lazy-loads the hybrid editor and swaps elements on mode changes.
 */
export function findEditor(toolbar: Element): EditorTarget | null {
  const fieldset = toolbar.closest('fieldset')
  if (fieldset) return fieldset.querySelector<HTMLElement>(EDITOR_SELECTOR)

  for (let el = toolbar.parentElement; el && el !== document.body; el = el.parentElement) {
    const editor = el.querySelector<HTMLElement>(EDITOR_SELECTOR)
    if (editor) return editor
  }
  return null
}

/** Replace the whole content of the editor. */
export function setEditorText(editor: EditorTarget, text: string): void {
  if (editor instanceof HTMLTextAreaElement) {
    editor.value = text
    // Dispatch events so GitHub's Stimulus controllers / React update their state
    editor.dispatchEvent(new Event('input', { bubbles: true }))
    editor.dispatchEvent(new Event('change', { bubbles: true }))
    editor.focus()
    return
  }
  setCodeMirrorText(editor, text)
}

// CodeMirror keeps its own document, and its EditorView is out of reach from the content script's
// isolated world. Drive it through the events it handles itself: select all, then paste.
// CodeMirror's own select-all also covers lines that are not rendered in long documents.
function setCodeMirrorText(content: HTMLElement, text: string): void {
  content.focus()

  const isMac = /Mac/.test(navigator.platform)
  const selectAll = new KeyboardEvent('keydown', {
    key: 'a',
    code: 'KeyA',
    keyCode: 65,
    metaKey: isMac,
    ctrlKey: !isMac,
    bubbles: true,
    cancelable: true,
  })
  content.dispatchEvent(selectAll)
  if (!selectAll.defaultPrevented) document.execCommand('selectAll')

  const clipboardData = new DataTransfer()
  clipboardData.setData('text/plain', text)
  content.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
}
