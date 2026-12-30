import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { testConnection } from '../../providers'
import { PROVIDER_META } from '../../providers/catalog'
import { AIProvider, DEFAULT_MODEL, ExtensionSettings, ProviderConfig } from '../../types/settings'
import { useApp } from '../context'
import { useDraftCheck, checkProvider } from '../use-connections'
import { CardActions } from './card-actions'
import { ModelPicker } from './model-picker'
import { SecretInput } from './secret-input'
import { CheckError, StatusBadge } from './status-badge'

/** Update one provider. The first key to be saved also becomes the one in use. */
export function withProvider(settings: ExtensionSettings, id: AIProvider, config: ProviderConfig): ExtensionSettings {
  const providers = { ...settings.providers, [id]: config }
  const aiProvider = providers[settings.aiProvider].apiKey || !config.apiKey ? settings.aiProvider : id
  return { ...settings, providers, aiProvider }
}

type Test = { status: 'idle' | 'running' | 'ok' } | { status: 'error'; message: string }

/** One provider's key and model. Nothing takes effect until it is saved. */
export function ProviderCard({ id }: { id: AIProvider }) {
  const { t, settings, update, connections, connectionDrafts: { drafts, setProviderDraft } } = useApp()
  const meta = PROVIDER_META[id]
  const saved = { ...settings.providers[id], model: settings.providers[id].model || DEFAULT_MODEL[id] }
  const draft = drafts.providers[id]
  const { apiKey, model } = draft ?? saved

  const check = useDraftCheck(apiKey, saved.apiKey, connections.providers[id], (key) => checkProvider(id, key))
  const [test, setTest] = useState<Test>({ status: 'idle' })
  const active = !!saved.apiKey && settings.aiProvider === id

  const edit = (change: Partial<ProviderConfig>) => {
    const next = { apiKey, model, ...change }
    setProviderDraft(id, next.apiKey === saved.apiKey && next.model === saved.model ? undefined : next)
    setTest({ status: 'idle' })
  }

  // The automatic check only proves the key is valid. A tiny request to the chosen model also
  // finds an empty balance, or a model the key cannot use.
  const runTest = async () => {
    setTest({ status: 'running' })
    if (apiKey === saved.apiKey) connections.recheck(id)
    try {
      await testConnection(id, apiKey, model)
      setTest({ status: 'ok' })
    } catch (err) {
      setTest({ status: 'error', message: err instanceof Error ? err.message : String(err) })
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {meta.label}
          {active && <Badge>{t('provider-active')}</Badge>}
        </CardTitle>
        <CardDescription>{meta.vendor}</CardDescription>
        <CardAction className="flex items-center gap-2">
          <StatusBadge status={check.status} />
          {saved.apiKey && !active && (
            <Button variant="outline" size="sm" onClick={() => update((s) => ({ ...s, aiProvider: id }))}>{t('provider-set-active')}</Button>
          )}
        </CardAction>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!draft) return
            update((s) => withProvider(s, id, draft))
            setProviderDraft(id, undefined)
          }}
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor={`key-${id}`}>{t('api-key-label')}</Label>
              <a href={meta.keyUrl} target="_blank" rel="noopener" className="shrink-0 text-sm underline underline-offset-3">{t('get-key-link')}</a>
            </div>
            <SecretInput
              id={`key-${id}`}
              placeholder={meta.keyPlaceholder}
              value={apiKey}
              invalid={check.status === 'error'}
              onChange={(value) => edit({ apiKey: value })}
            />
            <CheckError check={check} />
          </div>
          <ModelPicker id={id} model={model} check={check} onPick={(value) => edit({ model: value })} />
          <CardActions
            dirty={!!draft}
            onDiscard={() => {
              setProviderDraft(id, undefined)
              setTest({ status: 'idle' })
            }}
            status={
              test.status === 'ok' ? <span className="text-success">{t('test-conn-success')}</span> :
              test.status === 'error' ? <span className="text-destructive">{test.message}</span> : null
            }
          >
            <Button type="button" variant="outline" disabled={!apiKey || test.status === 'running'} onClick={() => void runTest()}>
              {test.status === 'running' && <Spinner />}
              {t(test.status === 'running' ? 'test-conn-testing' : 'test-conn-btn')}
            </Button>
          </CardActions>
        </form>
      </CardContent>
    </Card>
  )
}
