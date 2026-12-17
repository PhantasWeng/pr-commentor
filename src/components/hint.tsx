import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface Props {
  text: string
  /** A single element. Wrap it in a <span> when it is disabled or styles itself by data-state, which the trigger sets too. */
  children: React.ReactElement
  /** Pick a side where the hint does not cover another control. */
  side?: 'top' | 'right'
}

/** Shows `text` on hover and keyboard focus. */
export function Hint({ text, children, side = 'top' }: Props) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side}>{text}</TooltipContent>
    </Tooltip>
  )
}
