import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { useApp } from '../context'
import { Check } from '../use-connections'

export function StatusBadge({ status }: { status: Check<unknown>['status'] }) {
  const { t } = useApp()
  switch (status) {
    case 'ok':
      return <Badge variant="outline" className="text-success">{t('status-ok')}</Badge>
    case 'checking':
      return <Badge variant="secondary"><Spinner />{t('status-checking')}</Badge>
    case 'error':
      return <Badge variant="destructive">{t('status-error')}</Badge>
    case 'none':
      return null
  }
}

/** What went wrong, in the words of the service that rejected the key. */
export function CheckError({ check }: { check: Check<unknown> }) {
  if (check.status !== 'error') return null
  return <p role="alert" className="text-sm wrap-anywhere text-destructive">{check.message}</p>
}
