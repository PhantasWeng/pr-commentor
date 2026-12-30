import { useState } from 'react'
import { cn } from 'cn'
import Markdown from 'react-markdown'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { fetchChanges } from '../../lib/github'
import { buildPromptParts, joinParts, PromptPart } from '../../lib/prompt'
import { SAMPLE_PR } from '../../lib/sample-pr'
import { generateText, MAX_OUTPUT_TOKENS } from '../../providers'
import { PROVIDER_META } from '../../providers/catalog'
import { DEFAULT_MODEL } from '../../types/settings'
import { TemplateKind } from '../../types/templates'
import { parsePRUrl } from '../../utils/github-url'
import { useApp } from '../context'
import { Draft, Workspace } from './use-workspace'

const URL_KEY = 'try-pr-url'
const SOURCE_KEY = 'try-source'

interface Props {
  kind: TemplateKind
  /** The template as it stands in the editor, saved or not. */
  template: Draft
  rules: string
  workspace: Workspace
}

/** Runs the template in the editor against the sample PR, or one of the user's own. */
export function TryPanel({ kind, template, rules, workspace }: Props) {
  const { t, settings } = useApp()
  const [source, setSource] = useState(() => (localStorage.getItem(SOURCE_KEY) === 'own' ? 'own' : 'sample'))
  const [url, setUrl] = useState(() => localStorage.getItem(URL_KEY) ?? '')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('result')

  const own = source === 'own'
  const target = parsePRUrl(url)
  const provider = settings.providers[settings.aiProvider]
  const result = workspace.results[kind]

  const partsFor = (changes: typeof SAMPLE_PR) =>
    buildPromptParts(kind, changes, { language: settings.responseLanguage, template: template.body.trim(), rules })

  // Own PRs are only known after loading them once
  const loaded = own ? (workspace.ownPr?.url === url ? workspace.ownPr.source : null) : SAMPLE_PR
  const parts = loaded && partsFor(loaded)

  const run = async () => {
    setRunning(true)
    setError('')
    setTab('result')
    try {
      let changes = SAMPLE_PR
      if (own) {
        // Always fetched again, as the PR may have new commits
        changes = await fetchChanges(target!, settings.githubToken)
        workspace.setOwnPr({ url, source: changes })
        localStorage.setItem(URL_KEY, url)
      }
      const prompt = joinParts(partsFor(changes))
      const text = await generateText(settings.aiProvider, {
        apiKey: provider.apiKey,
        model: provider.model || DEFAULT_MODEL[settings.aiProvider],
        prompt,
        maxTokens: MAX_OUTPUT_TOKENS[kind],
        purpose: kind,
      })
      workspace.setResult(kind, { text: text.trim(), prompt })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setRunning(false)
    }
  }

  const missing = !provider.apiKey ? t('try-need-key') : own && !settings.githubToken ? t('try-need-token') : ''

  return (
    <section aria-label={t('try-heading')} className="flex flex-col">
      <form
        className="flex flex-col gap-2.5 border-b px-4.5 py-4"
        onSubmit={(e) => {
          e.preventDefault()
          void run()
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-semibold">{t('try-heading')}</h2>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={0}
            value={source}
            onValueChange={(next) => {
              if (!next) return
              setSource(next)
              localStorage.setItem(SOURCE_KEY, next)
            }}
          >
            <ToggleGroupItem value="sample">{t('try-source-sample')}</ToggleGroupItem>
            <ToggleGroupItem value="own">{t('try-source-own')}</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="flex gap-2">
          {own && (
            <Input
              type="text"
              aria-label={t('try-url-placeholder')}
              placeholder={t('try-url-placeholder')}
              value={url}
              aria-invalid={!!url && !target}
              onChange={(e) => setUrl(e.target.value.trim())}
            />
          )}
          <Button type="submit" className={own ? '' : 'flex-1'} disabled={running || !!missing || (own && !target) || !template.body.trim()}>
            {running && <Spinner />}
            {running ? t('try-running') : t('try-run')}
          </Button>
        </div>
        {missing ? (
          <p className="text-sm text-muted-foreground">
            {missing} <a href="#connect" className="text-foreground underline underline-offset-3">{t('open-connections')}</a>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {own && url && !target ? t('try-bad-url') : t('try-note', { provider: PROVIDER_META[settings.aiProvider].label })}
          </p>
        )}
      </form>

      <Tabs value={tab} onValueChange={setTab} className="px-4.5 py-4">
        <TabsList>
          <TabsTrigger value="result" className="px-3">{t('tab-result')}</TabsTrigger>
          <TabsTrigger value="prompt" className="px-3">{t('tab-prompt')}</TabsTrigger>
        </TabsList>

        <TabsContent value="result" aria-live="polite" className="pt-2">
          {running ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-5 w-2/5" /><Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-3/5" />
            </div>
          ) : error ? (
            <p role="alert" className="wrap-anywhere text-destructive">{error}</p>
          ) : result ? (
            <>
              {(!parts || joinParts(parts) !== result.prompt) && <p className="mb-3 text-xs text-muted-foreground">{t('try-stale')}</p>}
              {kind === 'title' ? (
                <p className="text-lg font-semibold wrap-anywhere">{result.text}</p>
              ) : (
                <div className="markdown"><Markdown>{result.text}</Markdown></div>
              )}
            </>
          ) : (
            <p className="text-muted-foreground">{t('try-empty')}</p>
          )}
        </TabsContent>

        <TabsContent value="prompt" className="pt-2">
          {parts ? (
            <PromptView parts={parts} />
          ) : (
            <p className="text-muted-foreground">{t('prompt-own-hint')}</p>
          )}
        </TabsContent>
      </Tabs>
    </section>
  )
}

/** The exact prompt. Text the extension adds is dimmed, so the template and shared rules stand out. */
function PromptView({ parts }: { parts: PromptPart[] }) {
  return (
    <pre className="font-mono text-xs leading-5 wrap-anywhere whitespace-pre-wrap">
      {parts.map(({ from, heading, text }, i) => (
        <span key={i} className={cn(from === 'fixed' && 'text-muted-foreground')}>
          {heading && <span className="text-muted-foreground">{heading}</span>}
          {text}
        </span>
      ))}
    </pre>
  )
}
