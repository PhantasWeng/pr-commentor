import { CheckIcon, InfoIcon, LockIcon, TriangleAlertIcon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardAction } from '@/components/ui/card'
import { UI_LANGUAGE_OPTIONS } from '../../i18n/settings'
import { fetchAccount, GitHubAccount } from '../../lib/github'
import { AI_PROVIDERS } from '../../types/settings'
import { useApp } from '../context'
import { GitHubTokenField } from './github-field'
import { useDraftCheck } from '../use-connections'
import { CardActions } from './card-actions'
import { ProviderCard } from './provider-card'
import { StatusBadge } from './status-badge'

export function ConnectPage() {
  const { t } = useApp()
  return (
    <main className="overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">{t('nav-connect')}</h1>

        <GitHubCard />

        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold">{t('ai-section')}</h2>
            <p className="text-sm text-muted-foreground">{t('ai-intro')}</p>
          </div>
          <Alert role="note">
            <LockIcon />
            <AlertTitle>{t('storage-title')}</AlertTitle>
            <AlertDescription>{t('storage-body')}</AlertDescription>
          </Alert>
          {AI_PROVIDERS.map((id) => <ProviderCard key={id} id={id} />)}
        </section>
      </div>
    </main>
  )
}

/** Nothing takes effect until it is saved, so a slip in the field cannot break a working token. */
function GitHubCard() {
  const { t, settings, update, connections, connectionDrafts: { drafts, setGitHubDraft } } = useApp()
  const saved = settings.githubToken
  const token = drafts.github ?? saved
  const github = useDraftCheck(token, saved, connections.github, fetchAccount)

  return (
    <Card>
      <CardHeader>
        <CardTitle>GitHub</CardTitle>
        <CardDescription>{t('github-intro')}</CardDescription>
        <CardAction><StatusBadge status={github.status} /></CardAction>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            update((s) => ({ ...s, githubToken: token }))
            setGitHubDraft(undefined)
          }}
        >
          {github.status === 'ok' && <Account account={github.data} />}
          <GitHubTokenField value={token} check={github} onChange={(value) => setGitHubDraft(value === saved ? undefined : value)} />
          <CardActions dirty={drafts.github !== undefined} onDiscard={() => setGitHubDraft(undefined)} />
        </form>
      </CardContent>
    </Card>
  )
}

const WEEK = 7 * 24 * 60 * 60 * 1000

/** Who the token belongs to, what it can read and when it stops working. */
function Account({ account }: { account: GitHubAccount }) {
  const { t, settings } = useApp()
  const locale = UI_LANGUAGE_OPTIONS.find((item) => item.value === settings.uiLanguage)?.locale
  const { scopes, expiresAt } = account
  const fullAccess = scopes?.includes('repo')
  const date = expiresAt?.toLocaleDateString(locale, { dateStyle: 'medium' }) ?? ''
  const expiresSoon = !!expiresAt && expiresAt.getTime() - Date.now() < WEEK

  return (
    <div className="flex gap-3 rounded-lg border p-3.5">
      <Avatar>
        <AvatarImage src={account.avatarUrl} alt="" />
        <AvatarFallback>{account.login.slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate font-medium">@{account.login}</span>
          <a href="https://github.com/settings/tokens" target="_blank" rel="noopener" className="shrink-0 text-sm underline underline-offset-3">{t('github-manage')}</a>
        </div>
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground *:flex *:items-start *:gap-2 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
          {scopes === null ? (
            <li><InfoIcon />{t('github-fine-grained')}</li>
          ) : fullAccess ? (
            <li><CheckIcon className="text-success" />{t('github-can-private')}</li>
          ) : (
            <li><TriangleAlertIcon className="text-amber-600 dark:text-amber-400" />{t('github-no-private')}</li>
          )}
          <li>
            {expiresSoon ? <TriangleAlertIcon className="text-amber-600 dark:text-amber-400" /> : <CheckIcon className="text-success" />}
            {!expiresAt ? t('github-no-expiry') : t(expiresSoon ? 'github-expired-soon' : 'github-expires', { date })}
          </li>
          {fullAccess && <li><InfoIcon />{t('github-sso')}</li>}
        </ul>
      </div>
    </div>
  )
}
