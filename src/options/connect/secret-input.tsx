import { useState } from 'react'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { Hint } from '@/components/hint'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { useApp } from '../context'

interface Props {
  id: string
  value: string
  placeholder: string
  invalid?: boolean
  onChange: (value: string) => void
}

/** A key or token field, hidden unless the user asks to see it. */
export function SecretInput({ id, value, placeholder, invalid, onChange }: Props) {
  const { t } = useApp()
  const [visible, setVisible] = useState(false)

  return (
    <InputGroup>
      <InputGroupInput
        id={id}
        type={visible ? 'text' : 'password'}
        className="font-mono"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        aria-invalid={invalid}
        // Pasted keys often bring a line break or spaces along
        onChange={(e) => onChange(e.target.value.trim())}
      />
      <InputGroupAddon align="inline-end">
        <Hint text={t(visible ? 'key-hide' : 'key-show')}>
          <InputGroupButton size="icon-xs" aria-label={t(visible ? 'key-hide' : 'key-show')} onClick={() => setVisible(!visible)}>
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </InputGroupButton>
        </Hint>
      </InputGroupAddon>
    </InputGroup>
  )
}
