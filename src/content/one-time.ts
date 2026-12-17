import { TemplateKind } from '../types/templates'
import { parsePRUrl, parseCompareUrl } from '../utils/github-url'

/** One-time instructions live in memory only, and only for the PR they were written on. */
const instructions: Partial<Record<TemplateKind, string>> = {}
let page: string | null = null

export function getInstruction(kind: TemplateKind): string {
  return instructions[kind] ?? ''
}

export function setInstruction(kind: TemplateKind, text: string): void {
  instructions[kind] = text
  syncMarkers()
}

/** Forget the instructions once the user has moved on to another PR. */
export function clearOnPageChange(): void {
  const pr = parsePRUrl(location.href)
  const compare = parseCompareUrl(location.href)
  const next = pr ? `${pr.owner}/${pr.repo}/${pr.pullNumber}` : compare ? `${compare.owner}/${compare.repo}/compare` : null
  if (next === page) return

  page = next
  delete instructions.title
  delete instructions.description
  syncMarkers()
}

/** A page can hold several description buttons; they all share the same instructions. */
function syncMarkers(): void {
  document.querySelectorAll<HTMLElement>('.pr-commentor-group').forEach((group) => {
    group.classList.toggle('pr-commentor-group--one-time', !!getInstruction(group.dataset.kind as TemplateKind))
  })
}
