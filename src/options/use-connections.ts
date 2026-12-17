import { useEffect, useRef, useState } from 'react'
import { fetchAccount, GitHubAccount } from '../lib/github'
import { listTextModels } from '../providers'
import { ModelListEntry } from '../providers/types'
import { AIProvider, AI_PROVIDERS, ExtensionSettings } from '../types/settings'

export type Check<T> =
  | { status: 'none' }
  | { status: 'checking' }
  | { status: 'ok'; data: T }
  | { status: 'error'; message: string }

export interface Connections {
  github: Check<GitHubAccount>
  /** A working key returns the models it can use. */
  providers: Record<AIProvider, Check<ModelListEntry[]>>
  /** Check a provider's key again, for when something changed on their side. */
  recheck: (id: AIProvider) => void
}

/** Wait for typing to stop before checking a key. */
const CHECK_DELAY = 600

/** Check `secret` whenever it or `round` changes. A late answer for an older value is ignored. */
export function useCheck<T>(secret: string, run: (secret: string) => Promise<T>, round = 0): Check<T> {
  const [check, setCheck] = useState<Check<T>>({ status: 'none' })
  const checked = useRef('')
  const runRef = useRef(run)
  runRef.current = run

  useEffect(() => {
    if (!secret) {
      setCheck({ status: 'none' })
      return
    }
    let current = true
    setCheck({ status: 'checking' })
    const timer = setTimeout(() => {
      runRef.current(secret).then(
        (data) => current && setCheck({ status: 'ok', data }),
        (err) => current && setCheck({ status: 'error', message: err instanceof Error ? err.message : String(err) })
      )
    }, !checked.current || checked.current === secret ? 0 : CHECK_DELAY)
    checked.current = secret
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [secret, round])

  return check
}

export const checkProvider = (id: AIProvider, key: string) => listTextModels(id, key)

/** Check an edited key before it is saved. An unchanged key reuses the result for the saved one. */
export function useDraftCheck<T>(value: string, saved: string, savedCheck: Check<T>, run: (secret: string) => Promise<T>): Check<T> {
  const changed = value !== saved
  const check = useCheck(changed ? value : '', run)
  return changed ? check : savedCheck
}

/** Live status of every saved key, so there is nothing to test by hand. */
export function useConnections(settings: ExtensionSettings | null): Connections {
  const [rounds, setRounds] = useState<Partial<Record<AIProvider, number>>>({})
  const github = useCheck(settings?.githubToken ?? '', fetchAccount)
  const checks = AI_PROVIDERS.map((id) =>
    // The list of providers never changes, so the hook order is stable
    useCheck(settings?.providers[id].apiKey ?? '', (key) => checkProvider(id, key), rounds[id])
  )
  return {
    github,
    providers: Object.fromEntries(AI_PROVIDERS.map((id, i) => [id, checks[i]])) as Connections['providers'],
    recheck: (id) => setRounds((all) => ({ ...all, [id]: (all[id] ?? 0) + 1 })),
  }
}
