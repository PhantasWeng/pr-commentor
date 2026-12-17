import { Button } from '@/components/ui/button'
import { useApp } from '../context'

interface Props {
  dirty: boolean
  onDiscard: () => void
  /** Shown on the left, such as a test result. */
  status?: React.ReactNode
  /** More buttons, before Save. */
  children?: React.ReactNode
}

/** The bottom row of a connection card. Save submits the surrounding form. */
export function CardActions({ dirty, onDiscard, status, children }: Props) {
  const { t } = useApp()
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <p role="status" className="min-w-0 flex-[1_1_10rem] text-sm wrap-anywhere text-muted-foreground">
        {status || (dirty && t('unsaved-changes'))}
      </p>
      {dirty && <Button type="button" variant="ghost" onClick={onDiscard}>{t('discard')}</Button>}
      {children}
      <Button type="submit" disabled={!dirty}>{t('save')}</Button>
    </div>
  )
}
