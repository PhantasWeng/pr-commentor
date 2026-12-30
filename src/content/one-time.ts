import { useSyncExternalStore } from 'react'
import { TemplateKind } from '../types/templates'
import { parsePRUrl, parseCompareUrl } from '../utils/github-url'

// One-time instructions live in memory only, and only for the PR they were written on.
// A page can hold several description buttons; they all share the same instructions.

const instructions: Partial<Record<TemplateKind, string>> = {}
const listeners = new Set<() => void>()
let page = pageKey()

export function setInstruction(kind: TemplateKind, text: string): void {
  instructions[kind] = text
  listeners.forEach((notify) => notify())
}

export function useInstruction(kind: TemplateKind): string {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => instructions[kind] ?? ''
  )
}

/** Forget the instructions once the user has moved on to another PR. */
export function clearOnPageChange(): void {
  const next = pageKey()
  if (next === page) return
  page = next
  setInstruction('title', '')
  setInstruction('description', '')
}

function pageKey(): string | null {
  const pr = parsePRUrl(location.href)
  if (pr) return `${pr.owner}/${pr.repo}/${pr.pullNumber}`
  const compare = parseCompareUrl(location.href)
  return compare ? `${compare.owner}/${compare.repo}/compare` : null
}
