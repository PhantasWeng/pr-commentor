import { useRef, useState } from 'react'
import { ChevronDownIcon, SparklesIcon } from 'lucide-react'
import { PortalContainerContext } from '@/components/portal-container'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader } from '@/components/ui/popover'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { TEMPLATE_STRINGS } from '../i18n/templates'
import { MenuData } from '../types/messages'
import { TemplateKind } from '../types/templates'
import { pagePayload, send } from './messaging'
import { portalContainer } from './mount'
import { setInstruction, useInstruction } from './one-time'

// The button itself stays in English, like the GitHub page around it
const LABEL: Record<TemplateKind, string> = {
  title: 'Generate Title',
  description: 'Generate Description',
}

interface Props {
  kind: TemplateKind
  /** Puts the generated text into the page. Throws when it cannot. */
  write: (text: string) => void
}

/** The "Generate" button with its options menu. */
export function SplitButton({ kind, write }: Props) {
  const [loading, setLoading] = useState(false)
  const [menu, setMenu] = useState<MenuData | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const instruction = useInstruction(kind)
  const opensPanel = useRef(false)

  // Title buttons sit inside GitHub's input box, so they are a little smaller
  const compact = kind === 'title'
  const t = TEMPLATE_STRINGS[menu?.uiLanguage ?? 'english'] ?? TEMPLATE_STRINGS.english

  /** Run an action and show its error under the button, leaving the editor untouched. */
  const attempt = async (action: () => Promise<void>): Promise<void> => {
    setError('')
    try {
      await action()
    } catch (err) {
      setEditing(false)
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const generate = () => attempt(async () => {
    setEditing(false)
    setLoading(true)
    try {
      const payload = { ...pagePayload(), instruction: instruction || undefined }
      write(await send({ type: kind === 'title' ? 'GENERATE_TITLE' : 'GENERATE_SUMMARY', payload }))
    } finally {
      setLoading(false)
    }
  })

  // Read fresh every time, so templates edited in the settings show up without a reload
  const onMenuOpenChange = (open: boolean) => {
    if (!open) return setMenuOpen(false)
    void attempt(async () => {
      setEditing(false)
      setMenu(await send({ type: 'GET_MENU' }))
      setMenuOpen(true)
    })
  }

  const closePopover = () => {
    setEditing(false)
    setError('')
  }

  const activeTemplate = menu?.templates[kind].find((x) => x.id === menu.active[kind])

  return (
    <PortalContainerContext value={portalContainer()}>
      <Popover open={editing || !!error} onOpenChange={(open) => !open && closePopover()}>
        <PopoverAnchor asChild>
          <ButtonGroup aria-label={LABEL[kind]}>
            <Button type="button" variant="outline" size={compact ? 'xs' : 'sm'} disabled={loading} onClick={generate}>
              {loading ? <Spinner /> : <SparklesIcon />}
              {loading ? 'Generating…' : LABEL[kind]}
              {instruction && <span data-testid="one-time" className="size-1.5 rounded-full bg-ring" />}
            </Button>
            {/* Not modal: a modal menu would lock scrolling on the whole GitHub page */}
            <DropdownMenu open={menuOpen} onOpenChange={onMenuOpenChange} modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size={compact ? 'icon-xs' : 'icon-sm'} disabled={loading} aria-label={`${LABEL[kind]}: more options`}>
                  <ChevronDownIcon />
                </Button>
              </DropdownMenuTrigger>
              {menu && (
                <DropdownMenuContent
                  align="end"
                  className="w-60"
                  onCloseAutoFocus={(e) => {
                    if (opensPanel.current) e.preventDefault()
                    opensPanel.current = false
                  }}
                >
                  <DropdownMenuLabel>{t['tpl-section']}</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={menu.active[kind]}
                    onValueChange={(id) => void attempt(async () => {
                      await send({ type: 'SET_ACTIVE_TEMPLATE', payload: { kind, id } })
                    })}
                  >
                    {menu.templates[kind].map((template) => (
                      <DropdownMenuRadioItem key={template.id} value={template.id}>
                        <span className="truncate">{template.name}</span>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => {
                      opensPanel.current = true
                      setEditing(true)
                    }}
                  >
                    {t['tpl-one-time']}…
                    {instruction && <span className="ml-auto size-1.5 rounded-full bg-ring" />}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => void attempt(async () => {
                      await send({ type: 'OPEN_TEMPLATE_SETTINGS', payload: { kind } })
                    })}
                  >
                    {t['tpl-manage']}…
                  </DropdownMenuItem>
                </DropdownMenuContent>
              )}
            </DropdownMenu>
          </ButtonGroup>
        </PopoverAnchor>

        {error ? (
          <PopoverContent align="end" role="alert" className="w-80 wrap-anywhere text-destructive" onOpenAutoFocus={(e) => e.preventDefault()}>
            {error}
          </PopoverContent>
        ) : (
          // An outside click must not throw away what the user typed
          <PopoverContent align="end" className="w-90 gap-3 p-3.5" aria-label={t['tpl-one-time']} onInteractOutside={(e) => e.preventDefault()}>
            <InstructionForm
              initial={instruction}
              templateName={activeTemplate?.name ?? ''}
              t={t}
              onDone={(text) => {
                if (text !== undefined) setInstruction(kind, text)
                closePopover()
              }}
            />
          </PopoverContent>
        )}
      </Popover>
    </PortalContainerContext>
  )
}

interface FormProps {
  initial: string
  templateName: string
  t: (typeof TEMPLATE_STRINGS)['english']
  /** Without a text, nothing changes. */
  onDone: (text?: string) => void
}

function InstructionForm({ initial, templateName, t, onDone }: FormProps) {
  const [text, setText] = useState(initial)

  return (
    <>
      <PopoverHeader>
        <label htmlFor="pr-commentor-instruction" className="font-semibold">{t['tpl-one-time']}</label>
        <PopoverDescription className="text-xs">
          {t['tpl-one-time-hint'].replace('{name}', () => templateName)}
        </PopoverDescription>
      </PopoverHeader>
      <Textarea
        id="pr-commentor-instruction"
        autoFocus
        rows={4}
        className="max-h-60 min-h-24 text-sm"
        placeholder={t['tpl-one-time-placeholder']}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex gap-2">
        <Button type="button" variant="ghost" className="mr-auto" onClick={() => onDone('')}>{t['tpl-clear']}</Button>
        <Button type="button" variant="outline" onClick={() => onDone()}>{t['tpl-cancel']}</Button>
        <Button type="button" onClick={() => onDone(text.trim())}>{t['tpl-apply']}</Button>
      </div>
    </>
  )
}
