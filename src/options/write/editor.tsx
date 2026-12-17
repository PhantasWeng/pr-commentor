import { useState } from 'react'
import { CopyIcon, RotateCcwIcon, Trash2Icon } from 'lucide-react'
import { Hint } from '@/components/hint'
import { Button } from '@/components/ui/button'
import { TemplateTooLongError } from '../../utils/templates'
import { useApp } from '../context'
import { ConfirmDialog } from './confirm-dialog'
import { Draft } from './use-workspace'

interface EditorProps {
  name: string
  help: string
  saved: Draft
  draft?: Draft
  placeholder?: string
  /** Null once the text matches what is saved. */
  onDraft: (draft: Draft | null) => void
  onSave: (draft: Draft) => Promise<void>
  /** Runs after the edits are thrown away. */
  onDiscard?: () => void
  /** Actions for a template. Absent for the shared rules, which have no name and cannot be deleted. */
  template?: {
    /** Not saved yet, so there is nothing to use, copy or delete. */
    isNew?: boolean
    active?: boolean
    /** Absent while the template is disabled. */
    onUse?: () => Promise<void>
    onDuplicate?: () => Promise<void>
    /** Only for a built-in template that was changed. */
    onRestore?: () => Promise<void>
    /** Absent for built-in templates. */
    onDelete?: () => Promise<void>
  }
}

/** Edits one text: a template or the shared rules. Nothing is stored until it is saved. */
export function Editor({ name, help, saved, draft, placeholder, onDraft, onSave, onDiscard, template }: EditorProps) {
  const { t } = useApp()
  const [error, setError] = useState('')
  const value = draft ?? saved
  const complete = !template || (!!value.name.trim() && !!value.body.trim())

  const attempt = async (action: () => Promise<void>) => {
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err instanceof TemplateTooLongError ? t('tpl-too-long') : err instanceof Error ? err.message : String(err))
    }
  }

  const edit = (change: Partial<Draft>) => {
    const next = { name: value.name, body: value.body, ...change }
    onDraft(next.name === saved.name && next.body === saved.body ? null : next)
  }

  const save = () => attempt(async () => {
    if (!draft || !complete) return
    await onSave({ name: draft.name.trim(), body: draft.body.trim() })
    onDraft(null)
  })

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 's') return
    e.preventDefault()
    void save()
  }

  return (
    <section aria-label={name} onKeyDown={onKeyDown} className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-1.5 px-5 pt-4">
        {template ? (
          <input
            aria-label={t('tpl-name')}
            autoFocus={template.isNew}
            maxLength={60}
            value={value.name}
            placeholder={t('tpl-untitled')}
            onChange={(e) => edit({ name: e.target.value })}
            className="-ml-2 h-9 min-w-0 flex-[1_1_10rem] rounded-lg bg-transparent px-2 text-xl font-semibold outline-none placeholder:text-muted-foreground hover:bg-muted/60 focus-visible:bg-transparent focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        ) : (
          <h1 className="flex-[1_1_10rem] text-xl leading-9 font-semibold">{name}</h1>
        )}
        {template?.onUse && !template.active && (
          <Button variant="outline" onClick={() => void attempt(template.onUse!)}>{t('tpl-set-default')}</Button>
        )}
        {template?.onRestore && (
          <ConfirmButton
            label={t('restore')}
            title={t('restore-confirm-title', { name: value.name })}
            body={t('restore-confirm-body')}
            onConfirm={() => void attempt(template.onRestore!)}
          >
            <RotateCcwIcon />
          </ConfirmButton>
        )}
        {template?.onDuplicate && (
          <Hint text={t('tpl-duplicate')}>
            <Button variant="ghost" size="icon" aria-label={t('tpl-duplicate')} onClick={() => void attempt(template.onDuplicate!)}>
              <CopyIcon />
            </Button>
          </Hint>
        )}
        {template?.onDelete && (
          <ConfirmButton
            label={t('tpl-delete')}
            title={t('delete-confirm-title', { name: value.name })}
            body={t('delete-confirm-body')}
            onConfirm={() => void attempt(template.onDelete!)}
          >
            <Trash2Icon />
          </ConfirmButton>
        )}
      </div>
      <p className="px-5 pt-1 pb-3 text-sm text-muted-foreground">{help}</p>
      <textarea
        aria-label={template ? t('tpl-body') : name}
        placeholder={placeholder}
        value={value.body}
        onChange={(e) => edit({ body: e.target.value })}
        className="min-h-60 flex-1 resize-none bg-transparent px-5 pt-1 pb-5 font-mono text-[0.8125rem] leading-6 outline-none placeholder:text-muted-foreground"
      />
      {error && <p role="alert" className="px-5 pb-3 text-sm wrap-anywhere text-destructive">{error}</p>}
      {draft && (
        <div className="flex items-center gap-2 border-t bg-muted/50 px-5 py-2.5 text-sm">
          <span className="mr-auto">{t('unsaved-changes')}</span>
          <Button variant="ghost" onClick={() => { onDraft(null); onDiscard?.() }}>{t('discard')}</Button>
          <Button disabled={!complete} onClick={() => void save()}>{t('save')}</Button>
        </div>
      )}
    </section>
  )
}

interface ConfirmButtonProps {
  label: string
  title: string
  body: string
  onConfirm: () => void
  /** The icon. */
  children: React.ReactNode
}

/** An icon button for something that cannot be undone. */
function ConfirmButton({ label, title, body, onConfirm, children }: ConfirmButtonProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Hint text={label}>
        <Button variant="ghost" size="icon" aria-label={label} onClick={() => setOpen(true)}>{children}</Button>
      </Hint>
      <ConfirmDialog open={open} onOpenChange={setOpen} title={title} body={body} action={label} onConfirm={onConfirm} />
    </>
  )
}
