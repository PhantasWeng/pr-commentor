import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { fetchAccount } from '../../lib/github'
import { PROVIDER_META } from '../../providers/catalog'
import { AIProvider } from '../../types/settings'
import { useApp } from '../context'
import { GitHubTokenField } from './github-field'
import { checkProvider, useCheck } from '../use-connections'
import { withProvider } from './provider-card'
import { SecretInput } from './secret-input'
import { CheckError, StatusBadge } from './status-badge'

function detectProvider(key: string): AIProvider | null {
  if (key.startsWith('sk-ant-')) return 'claude'
  if (key.startsWith('sk-')) return 'openai'
  if (/^(AIza|AQ\.)/.test(key)) return 'gemini'
  return null
}

/** First run: the two things nothing works without. */
export function SetupPage({ onFinish, onSkip }: { onFinish: () => void; onSkip: () => void }) {
  const { t, settings, update } = useApp()
  const [token, setToken] = useState('')
  const [key, setKey] = useState('')
  const provider = detectProvider(key)
  const github = useCheck(token, fetchAccount)
  const check = useCheck(provider ? key : '', (value) => checkProvider(detectProvider(value)!, value))

  /** Keep what works, whether or not both are done. */
  const save = () => update((s) => {
    const next = github.status === 'ok' ? { ...s, githubToken: token } : s
    return provider && check.status === 'ok'
      ? withProvider(next, provider, { ...settings.providers[provider], apiKey: key })
      : next
  })

  return (
    <main className="grid min-h-dvh place-items-center bg-muted/50 px-5 py-10">
      <div className="flex w-full max-w-lg flex-col gap-6">
        <div>
          <img src="/icons/icon128.png" alt="" className="mb-4 size-12" />
          <h1 className="text-2xl font-semibold tracking-tight">{t('setup-title')}</h1>
          <p className="text-muted-foreground">{t('setup-intro')}</p>
        </div>
        <Card>
          <CardContent className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">GitHub</h2>
                <StatusBadge status={github.status} />
              </div>
              <GitHubTokenField value={token} check={github} onChange={setToken} />
            </div>
            <div className="flex flex-col gap-3 border-t pt-6">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">AI</h2>
                <StatusBadge status={check.status} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="setup-key">{provider ? t('setup-ai-found', { provider: PROVIDER_META[provider].label }) : t('setup-ai-label')}</Label>
                <SecretInput id="setup-key" placeholder="sk-ant-… / sk-… / AIza…" value={key} invalid={check.status === 'error'} onChange={setKey} />
                <CheckError check={check} />
                <p className="text-sm text-muted-foreground">{t(key.length > 8 && !provider ? 'setup-ai-unknown' : 'setup-ai-help')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <div className="flex items-center gap-2">
          <Button size="lg" className="px-5" disabled={github.status !== 'ok' || check.status !== 'ok'} onClick={() => { save(); onFinish() }}>{t('setup-start')}</Button>
          <Button size="lg" variant="ghost" onClick={() => { save(); onSkip() }}>{t('setup-later')}</Button>
        </div>
      </div>
    </main>
  )
}
