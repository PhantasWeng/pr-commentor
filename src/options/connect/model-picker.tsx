import { useState } from 'react'
import { ChevronsUpDownIcon } from 'lucide-react'
import { Hint } from '@/components/hint'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { describeModel, groupModels, isTextModel, ModelInfo, pickTierModel, PROVIDER_META, TIERS } from '../../providers/catalog'
import { ModelListEntry } from '../../providers/types'
import { AIProvider } from '../../types/settings'
import { useApp } from '../context'
import { Check } from '../use-connections'

interface PickerProps {
  id: AIProvider
  model: string
  /** The models the key can use, once it has been checked. */
  check: Check<ModelListEntry[]>
  onPick: (model: string) => void
}

/** Pick by tier, or choose an exact model. */
export function ModelPicker({ id, model, check, onPick }: PickerProps) {
  const { t } = useApp()

  // A checked key tells which models it can use; before that, offer the well-known ones
  const listed = check.status === 'ok' ? check.data : null
  const ids = listed?.map((m) => m.id) ?? PROVIDER_META[id].knownModels
  const reasoning = Object.fromEntries((listed ?? []).flatMap((m) => (m.reasoning === undefined ? [] : [[m.id, m.reasoning]])))

  const tierModels = Object.fromEntries(TIERS.map((tier) => [tier, pickTierModel(id, tier, ids)]))
  const tier = TIERS.find((x) => tierModels[x] === model) ?? ''

  // An alias counts as listed when only its dated snapshot is, and vice versa
  const base = describeModel(id, model).base
  const isListed = !listed || ids.some((x) => x === model || describeModel(id, x).base === base)
  const warning = !isTextModel(id, model) ? t('model-warn-unsupported') : !isListed ? t('model-warn-unlisted') : ''

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`model-${id}`}>{t('model-label')}</Label>
      <div className="flex flex-wrap gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={0}
          value={tier}
          aria-label={t('model-label')}
          onValueChange={(next) => {
            const target = tierModels[next]
            if (target) onPick(target)
          }}
        >
          {TIERS.map((x) => (
            <ToggleGroupItem key={x} value={x} disabled={!tierModels[x]} className="px-0!">
              <Hint text={tierModels[x] ?? ''}>
                <span className="flex h-full items-center px-3">{t(`tier-${x}`)}</span>
              </Hint>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ModelCombobox id={id} model={model} ids={ids} reasoning={reasoning} onPick={onPick} />
      </div>
      {warning && <p className="text-sm text-amber-700 dark:text-amber-400">{warning}</p>}
    </div>
  )
}

interface ComboboxProps {
  id: AIProvider
  model: string
  ids: string[]
  reasoning: Record<string, boolean>
  onPick: (model: string) => void
}

function ModelCombobox({ id, model, ids, reasoning, onPick }: ComboboxProps) {
  const { t } = useApp()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  /** Dated snapshots stay folded until asked for; typing searches them regardless. */
  const [showSnapshots, setShowSnapshots] = useState(false)

  const { groups, snapshots } = groupModels(id, ids, reasoning)
  const custom = query.trim()

  const pick = (next: string) => {
    onPick(next)
    setOpen(false)
  }

  const item = (info: ModelInfo) => (
    <CommandItem key={info.id} value={info.id} data-checked={info.id === model} onSelect={() => pick(info.id)}>
      <span className="truncate font-mono text-xs">{info.id}</span>
      {info.reasoning && <Badge variant="secondary">{t('badge-reasoning')}</Badge>}
    </CommandItem>
  )

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setQuery('')
        setShowSnapshots(false)
      }}
    >
      <PopoverTrigger asChild>
        <Button type="button" id={`model-${id}`} variant="outline" role="combobox" aria-expanded={open} aria-label={`${t('model-choose')}: ${model}`} className="min-w-0 flex-[1_1_14rem] justify-between font-mono text-xs font-normal">
          <span className="truncate">{model}</span>
          <ChevronsUpDownIcon className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-90 p-0">
        <Command>
          <CommandInput placeholder={t('model-search')} value={query} onValueChange={setQuery} />
          <CommandList>
            {groups.map((group) => <CommandGroup key={group.label} heading={group.label}>{group.models.map(item)}</CommandGroup>)}
            {snapshots.length > 0 && (showSnapshots || custom) && (
              <CommandGroup heading={t('snapshots-group')}>{snapshots.map(item)}</CommandGroup>
            )}
            {snapshots.length > 0 && !showSnapshots && !custom && (
              <CommandGroup>
                <CommandItem onSelect={() => setShowSnapshots(true)}>{t('snapshots-show', { n: String(snapshots.length) })}</CommandItem>
              </CommandGroup>
            )}
            {custom && !ids.includes(custom) && (
              <CommandGroup forceMount>
                <CommandItem forceMount value={`custom:${custom}`} onSelect={() => pick(custom)}>{t('model-use-custom', { name: custom })}</CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
