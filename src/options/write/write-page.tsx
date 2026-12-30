import { useEffect, useState } from 'react'
import { useDefaultLayout } from 'react-resizable-panels'
import { CopyIcon, EyeIcon, EyeOffIcon, PlusIcon, StarIcon, Trash2Icon } from 'lucide-react'
import { cn } from 'cn'
import { Hint } from '@/components/hint'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { Label } from '@/components/ui/label'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { UI_LANGUAGE_OPTIONS } from '../../i18n/settings'
import { ResponseLanguage } from '../../types/settings'
import { StoredTemplate, Template, TemplateKind } from '../../types/templates'
import { useApp } from '../context'
import { useMediaQuery } from '../use-media-query'
import { ConfirmDialog } from './confirm-dialog'
import { Editor } from './editor'
import { TryPanel } from './try-panel'
import { Draft, kindFromHash, newKey, rulesKey, Workspace } from './use-workspace'

const EMPTY: Draft = { name: '', body: '' }

const RULES_FIELD = { title: 'titlePrompt', description: 'summaryPrompt' } as const

export function WritePage({ workspace }: { workspace: Workspace }) {
  const { t, settings, update } = useApp()
  const [kind, setKind] = useState<TemplateKind>(kindFromHash)
  useEffect(() => {
    const onChange = () => setKind(kindFromHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const { templates: state, drafts, setDraft } = workspace
  const list = state!.templates[kind]
  const activeId = state!.active[kind]
  const active = list.find((x) => x.id === activeId)!
  const selection = workspace.selected[kind] ?? activeId
  const onRules = selection === 'rules'
  const onNew = selection === 'new'
  const newDraft = drafts[newKey(kind)]
  const template = list.find((x) => x.id === selection) ?? active

  const savedRules = settings[RULES_FIELD[kind]]
  const rules = drafts[rulesKey(kind)]?.body ?? savedRules
  const edited = (x: Template): Draft => drafts[x.id] ?? x

  const create = async (name: string, body: string) => {
    const created: Template = { id: crypto.randomUUID(), kind, name, body }
    await workspace.saveTemplate(created)
    workspace.select(kind, created.id)
  }

  const templateHelp = kind === 'title' ? 'template-help-title' : 'template-help-description'

  /** Use a template. A hidden one has to be in the menu again for that. */
  const activate = async (x: StoredTemplate) => {
    if (!x.enabled) await workspace.setEnabled(x.id, true)
    if (x.id !== activeId) await workspace.setActive(kind, x.id)
  }

  const duplicate = (x: StoredTemplate) => create(t('tpl-copy-name', { name: edited(x).name }), edited(x).body)

  /** If it was open, the editor falls back to the default template. */
  const remove = async (x: StoredTemplate) => {
    await workspace.removeTemplate(x.id)
    setDraft(x.id, null)
  }

  // Kept apart from the open state, so the name stays while the dialog fades out
  const [deleting, setDeleting] = useState<{ open: boolean; template?: StoredTemplate }>({ open: false })

  const editor = onRules ? (
    <Editor
      key={rulesKey(kind)}
      name={t('rules')}
      help={t('rules-help')}
      saved={{ name: t('rules'), body: savedRules }}
      draft={drafts[rulesKey(kind)]}
      placeholder={t(kind === 'title' ? 'custom-instructions-title-placeholder' : 'custom-instructions-summary-placeholder')}
      onDraft={(draft) => setDraft(rulesKey(kind), draft)}
      onSave={async ({ body }) => update((s) => ({ ...s, [RULES_FIELD[kind]]: body.trim() }))}
    />
  ) : onNew ? (
    <Editor
      key={newKey(kind)}
      name={t('tpl-add')}
      help={t(templateHelp)}
      saved={EMPTY}
      draft={newDraft}
      placeholder={t('tpl-starter')}
      onDraft={(draft) => setDraft(newKey(kind), draft)}
      onDiscard={() => workspace.select(kind, activeId)}
      // Only listed from here on
      onSave={({ name, body }) => create(name, body)}
      template={{ isNew: true }}
    />
  ) : (
    <Editor
      key={template.id}
      name={template.name}
      help={t(templateHelp)}
      saved={template}
      draft={drafts[template.id]}
      placeholder={t('tpl-starter')}
      onDraft={(draft) => setDraft(template.id, draft)}
      onSave={(draft) => workspace.saveTemplate({ ...template, ...draft })}
      template={{
        active: template.id === activeId,
        onUse: template.enabled ? () => workspace.setActive(kind, template.id) : undefined,
        onDuplicate: () => duplicate(template),
        onRestore: template.modified ? async () => {
          await workspace.restoreTemplate(template.id)
          setDraft(template.id, null)
        } : undefined,
        onDelete: template.builtin ? undefined : () => remove(template),
      }}
    />
  )

  // Editing the rules has no template of its own, so try them with the one in use
  const tried = onNew ? newDraft ?? EMPTY : edited(onRules ? active : template)
  const tryPanel = <TryPanel key={kind} kind={kind} template={tried} rules={rules.trim()} workspace={workspace} />

  return (
    <main className="flex min-h-0 min-w-0 flex-col">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-5 py-3">
        <Tabs value={kind} onValueChange={(next) => { location.hash = `write-${next}` }}>
          <TabsList>
            <TabsTrigger value="description" className="px-3">{t('kind-description')}</TabsTrigger>
            <TabsTrigger value="title" className="px-3">{t('kind-title')}</TabsTrigger>
          </TabsList>
        </Tabs>
        <Label htmlFor="language" className="ml-auto font-normal text-muted-foreground">{t('response-language-label')}</Label>
        <Select
          value={settings.responseLanguage}
          onValueChange={(value) => update((s) => ({ ...s, responseLanguage: value as ResponseLanguage }))}
        >
          <SelectTrigger id="language" className="min-w-36"><SelectValue /></SelectTrigger>
          <SelectContent align="end">
            {UI_LANGUAGE_OPTIONS.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row lg:overflow-hidden">
        <aside className="flex shrink-0 flex-col gap-0.5 border-b p-2.5 md:w-64 md:overflow-y-auto md:border-r md:border-b-0">
          <ListItem selected={onRules} unsaved={rulesKey(kind) in drafts} onClick={() => workspace.select(kind, 'rules')}>
            {t('rules')}
            <span className="block truncate text-xs font-normal text-muted-foreground">{t(rules.trim() ? 'rules-hint' : 'rules-empty')}</span>
          </ListItem>
          <div className="flex items-center justify-between pt-4 pb-1 pl-3">
            <h2 className="text-xs font-medium text-muted-foreground">{t('tpl-section')}</h2>
            <Hint text={t('tpl-add')}>
              <Button variant="ghost" size="icon-sm" aria-label={t('tpl-add')} aria-pressed={onNew} className="relative aria-pressed:bg-muted" onClick={() => workspace.select(kind, 'new')}>
                <PlusIcon />
                {/* An unfinished new template is not in the list, so this is the way back to it */}
                {newDraft && <span className="absolute top-1 right-1 size-1.5 rounded-full bg-amber-500" />}
              </Button>
            </Hint>
          </div>
          {list.map((x) => {
            // The PR page needs at least one to choose from
            const locked = x.enabled && list.filter((y) => y.enabled).length === 1
            const toggleHidden = () => void workspace.setEnabled(x.id, !x.enabled)
            return (
              <ContextMenu key={x.id}>
                <ContextMenuTrigger asChild>
                  <ListItem
                    selected={!onRules && !onNew && x.id === template.id}
                    unsaved={x.id in drafts}
                    active={x.enabled && x.id === activeId}
                    onClick={() => workspace.select(kind, x.id)}
                    onDoubleClick={() => void activate(x)}
                    visibility={{ hidden: !x.enabled, locked, onToggle: toggleHidden }}
                  >
                    {edited(x).name || t('tpl-untitled')}
                  </ListItem>
                </ContextMenuTrigger>
                <ContextMenuContent className="w-48">
                  <ContextMenuItem disabled={x.enabled && x.id === activeId} onSelect={() => void activate(x)}>
                    <StarIcon />{t('tpl-set-default')}
                  </ContextMenuItem>
                  <ContextMenuItem disabled={locked} onSelect={toggleHidden}>
                    {x.enabled ? <EyeOffIcon /> : <EyeIcon />}{t(x.enabled ? 'hide' : 'template-unhide')}
                  </ContextMenuItem>
                  <ContextMenuItem onSelect={() => void duplicate(x)}>
                    <CopyIcon />{t('tpl-duplicate')}
                  </ContextMenuItem>
                  {!x.builtin && (
                    <>
                      <ContextMenuSeparator />
                      <ContextMenuItem variant="destructive" onSelect={() => setDeleting({ open: true, template: x })}>
                        <Trash2Icon />{t('tpl-delete')}
                      </ContextMenuItem>
                    </>
                  )}
                </ContextMenuContent>
              </ContextMenu>
            )
          })}
          <ConfirmDialog
            open={deleting.open}
            onOpenChange={(open) => setDeleting((current) => ({ ...current, open }))}
            title={t('delete-confirm-title', { name: deleting.template ? edited(deleting.template).name : '' })}
            body={t('delete-confirm-body')}
            action={t('tpl-delete')}
            onConfirm={() => deleting.template && void remove(deleting.template)}
          />
        </aside>
        <EditorAndPreview editor={editor} preview={tryPanel} />
      </div>
    </main>
  )
}

/** Side by side with a draggable divider when there is room, stacked otherwise. */
function EditorAndPreview({ editor, preview }: { editor: React.ReactNode; preview: React.ReactNode }) {
  const wide = useMediaQuery('(min-width: 64rem)')
  const layout = useDefaultLayout({ id: 'write', storage: localStorage })

  if (!wide) {
    return (
      <div className="flex min-w-0 flex-1 flex-col md:overflow-y-auto">
        <div className="flex min-h-96 flex-col border-b">{editor}</div>
        <div className="bg-muted/30">{preview}</div>
      </div>
    )
  }
  return (
    <ResizablePanelGroup orientation="horizontal" defaultLayout={layout.defaultLayout} onLayoutChanged={layout.onLayoutChanged}>
      <ResizablePanel id="editor" minSize={320} className="flex flex-col">{editor}</ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel id="preview" defaultSize={400} minSize={300} className="overflow-y-auto bg-muted/30">{preview}</ResizablePanel>
    </ResizablePanelGroup>
  )
}

interface ListItemProps extends Omit<React.ComponentProps<'div'>, 'onClick' | 'onDoubleClick'> {
  selected: boolean
  unsaved: boolean
  active?: boolean
  onClick: () => void
  onDoubleClick?: () => void
  /** Whether it is left out of the menu on the PR page. */
  visibility?: { hidden: boolean; locked: boolean; onToggle: () => void }
  children: React.ReactNode
}

function ListItem({ selected, unsaved, active, onClick, onDoubleClick, visibility, children, ...props }: ListItemProps) {
  const { t } = useApp()
  const visibilityLabel = t(visibility?.hidden ? 'template-unhide' : 'template-hide')
  return (
    <div
      // The context menu passes its event handlers and state
      {...props}
      className={cn('flex items-center rounded-lg hover:bg-muted/60 data-[state=open]:bg-muted/60', selected && 'bg-muted hover:bg-muted')}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        className={cn(
          'flex min-h-9 min-w-0 select-none flex-1 items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
          selected && 'font-medium',
          visibility?.hidden && 'text-muted-foreground'
        )}
      >
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {unsaved && (
          <Hint text={t('tpl-unsaved')}>
            <span role="img" aria-label={t('tpl-unsaved')} className="size-2 shrink-0 rounded-full bg-amber-500" />
          </Hint>
        )}
        {active && <Badge variant="outline" className="text-success">{t('tpl-default')}</Badge>}
      </button>
      {visibility && (
        <Hint side="right" text={visibility.locked ? t('template-hide-last') : visibilityLabel}>
          {/* A disabled button gets no pointer events, so the span carries the hint */}
          <span className={cn('mr-1.5 inline-flex', visibility.locked && 'cursor-not-allowed')}>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              aria-label={visibilityLabel}
              disabled={visibility.locked}
              onClick={visibility.onToggle}
            >
              {visibility.hidden ? <EyeOffIcon /> : <EyeIcon />}
            </Button>
          </span>
        </Hint>
      )}
    </div>
  )
}
