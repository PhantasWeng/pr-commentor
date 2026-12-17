import { useCallback, useEffect, useRef, useState } from 'react'
import { ExtensionSettings } from '../types/settings'
import { getSettings, onSettingsChanged, saveSettings } from '../utils/storage'

/** Typing in a key field should not write to storage on every keystroke; sync storage is rate-limited. */
const SAVE_DELAY = 400

/** The settings, saved automatically shortly after each change. */
export function useSettings() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null)
  const [error, setError] = useState('')
  /** Bumped after each successful save, for the "Saved" note. */
  const [savedAt, setSavedAt] = useState(0)
  const latest = useRef<ExtensionSettings | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const flush = useCallback(async () => {
    if (timer.current === undefined) return
    clearTimeout(timer.current)
    timer.current = undefined
    try {
      await saveSettings(latest.current!)
      setError('')
      setSavedAt(Date.now())
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  const update = useCallback((change: (settings: ExtensionSettings) => ExtensionSettings) => {
    latest.current = change(latest.current!)
    setSettings(latest.current)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void flush(), SAVE_DELAY)
  }, [flush])

  useEffect(() => {
    const load = async () => {
      const stored = await getSettings()
      // A pending edit here is newer than what is stored
      if (timer.current !== undefined) return
      latest.current = stored
      setSettings(stored)
    }
    void load()
    const stopListening = onSettingsChanged(() => void load())
    const onHide = () => void flush()
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      stopListening()
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [flush])

  return { settings, update, error, savedAt }
}
