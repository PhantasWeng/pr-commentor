import { Label } from '@/components/ui/label'
import { GitHubAccount } from '../../lib/github'
import { useApp } from '../context'
import { Check } from '../use-connections'
import { SecretInput } from './secret-input'
import { CheckError } from './status-badge'

const NEW_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo&description=PR+Commentor'

interface Props {
  value: string
  check: Check<GitHubAccount>
  onChange: (value: string) => void
}

export function GitHubTokenField({ value, check, onChange }: Props) {
  const { t } = useApp()
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor="github-token">{t('github-token-label')}</Label>
        <a href={NEW_TOKEN_URL} target="_blank" rel="noopener" className="shrink-0 text-sm underline underline-offset-3">{t('create-token-link')}</a>
      </div>
      <SecretInput id="github-token" placeholder="ghp_…" value={value} invalid={check.status === 'error'} onChange={onChange} />
      <CheckError check={check} />
      <p className="text-sm text-muted-foreground">{t('github-token-help')}</p>
    </div>
  )
}
