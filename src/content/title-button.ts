import { createSplitButton } from './split-button'

const TITLE_INJECTED_ATTR = 'data-pr-commentor-title-injected'

export const TITLE_SELECTORS = [
  'input[data-component="input"][type="text"]',  // GitHub React UI (PR edit & compare)
  'input#pull_request_title',                    // Legacy
  'input[name="pull_request[title]"]',           // Legacy
  'input[name="issue[title]"]',                  // Legacy
  'input.js-issue-title',                        // Legacy
]

export function processTitleInputs(): void {
  for (const sel of TITLE_SELECTORS) {
    document.querySelectorAll<HTMLInputElement>(sel).forEach(injectTitleButton)
  }
}

export function injectTitleButton(input: HTMLInputElement): void {
  if (input.hasAttribute(TITLE_INJECTED_ATTR)) return
  input.setAttribute(TITLE_INJECTED_ATTR, 'true')

  input.insertAdjacentElement('afterend', createSplitButton('title', (text) => {
    input.value = text.trim()
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
    input.focus()
  }))
}
