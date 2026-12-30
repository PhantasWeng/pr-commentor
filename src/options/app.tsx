import { useEffect, useMemo, useState } from 'react'
import { CircleAlertIcon } from 'lucide-react'
import { Hint } from '@/components/hint'
import { Spinner } from '@/components/ui/spinner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from 'cn'
import { StringKey, translator, UI_LANGUAGE_OPTIONS } from '../i18n/settings'
import { AI_PROVIDERS, ExtensionSettings } from '../types/settings'
import { AboutPage } from './about-page'
import { ConnectPage } from './connect/connect-page'
import { AppContext, useApp } from './context'
import { SetupPage } from './connect/setup-page'
import { useConnectionDrafts } from './use-connection-drafts'
import { Connections, useConnections } from './use-connections'
import { useSettings } from './use-settings'
import { useWorkspace } from './write/use-workspace'
import { WritePage } from './write/write-page'

const PAGES = ['write', 'connect', 'about'] as const
type Page = (typeof PAGES)[number]

const PAGE_LABEL: Record<Page, StringKey> = { write: 'nav-write', connect: 'nav-connect', about: 'nav-about' }

/** The page named in the URL. The PR page links to #write-title and #write-description. */
function usePage(): Page {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const onChange = () => setHash(location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return PAGES.find((page) => hash.slice(1).startsWith(page)) ?? 'write'
}

const needsSetup = (settings: ExtensionSettings) =>
  !settings.githubToken && AI_PROVIDERS.every((id) => !settings.providers[id].apiKey)

type Overall = 'ok' | 'checking' | 'incomplete' | 'error'

function overallStatus(settings: ExtensionSettings, { github, providers }: Connections): Overall {
  const checks = [github.status, providers[settings.aiProvider].status]
  if (checks.includes('none')) return 'incomplete'
  if (checks.includes('error')) return 'error'
  return checks.includes('checking') ? 'checking' : 'ok'
}

export function App() {
  const { settings, update, error, savedAt } = useSettings()
  const connections = useConnections(settings)
  const connectionDrafts = useConnectionDrafts()
  const workspace = useWorkspace()
  const page = usePage()
  // Decided once: saving the first key must not swap the page away
  const [setup, setSetup] = useState<boolean | null>(null)
  if (settings && setup === null) setSetup(needsSetup(settings))

  const t = useMemo(() => translator(settings?.uiLanguage ?? 'english'), [settings?.uiLanguage])
  const locale = UI_LANGUAGE_OPTIONS.find((item) => item.value === settings?.uiLanguage)?.locale ?? 'en'
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  if (!settings || !workspace.templates || setup === null) return null

  const leaveSetup = (next: Page) => {
    location.hash = next
    setSetup(false)
  }
  const overall = overallStatus(settings, connections)

  return (
    <AppContext value={{ t, settings, update, connections, connectionDrafts }}><TooltipProvider delayDuration={300} disableHoverableContent>
      {setup ? (
        <SetupPage onFinish={() => leaveSetup('write')} onSkip={() => leaveSetup('connect')} />
      ) : (
        <div className="grid h-dvh grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[13rem_minmax(0,1fr)] md:grid-rows-1">
          <nav aria-label={t('page-title')} className="flex flex-wrap items-center gap-0.5 border-b bg-muted/50 p-3 md:flex-col md:flex-nowrap md:items-stretch md:border-r md:border-b-0">
            <div className="mr-auto flex items-center gap-2.5 px-2 md:mr-0 md:pt-2 md:pb-5">
              <img src="/icons/icon48.png" alt="" className="size-7" />
              <span className="font-semibold">PR Commentor</span>
            </div>
            {PAGES.map((item) => (
              <a
                key={item}
                href={`#${item}`}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  'flex h-9 items-center gap-2 rounded-lg px-3 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
                  item === page && 'bg-background font-medium shadow-xs ring-1 ring-border hover:bg-background'
                )}
              >
                <span className="truncate">{t(PAGE_LABEL[item])}</span>
                {item === 'connect' && <StatusIcon status={overall} />}
              </a>
            ))}
            <SaveNote error={error} savedAt={savedAt} text={t('saved')} />
          </nav>

          {page === 'write' && <WritePage workspace={workspace} />}
          {page === 'connect' && <ConnectPage />}
          {page === 'about' && <AboutPage />}
        </div>
      )}
    </TooltipProvider></AppContext>
  )
}

/** An icon rather than text, which would not fit next to the label in every language. */
function StatusIcon({ status }: { status: Overall }) {
  const { t } = useApp()
  if (status === 'ok') return null
  const label = t(`status-${status}`)
  return (
    <Hint text={label} side="right">
      <span role="img" aria-label={label} className={cn('ml-auto shrink-0 [&_svg]:size-4', status === 'error' ? 'text-destructive' : 'text-muted-foreground')}>
        {status === 'checking' ? <Spinner /> : <CircleAlertIcon />}
      </span>
    </Hint>
  )
}

/** Confirms an automatic save for a moment; errors stay until a save succeeds. */
function SaveNote({ error, savedAt, text }: { error: string; savedAt: number; text: string }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!savedAt) return
    setVisible(true)
    const timer = setTimeout(() => setVisible(false), 1800)
    return () => clearTimeout(timer)
  }, [savedAt])

  return (
    <p role="status" className={cn('px-3 text-sm wrap-anywhere text-muted-foreground md:mt-auto md:min-h-5', error && 'text-destructive')}>
      {error || (visible && text)}
    </p>
  )
}
