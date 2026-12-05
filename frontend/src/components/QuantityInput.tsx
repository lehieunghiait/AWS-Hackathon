import { useEffect, useState } from 'react'

interface Props {
  value: number
  max: number
  min?: number
  onChange: (value: number) => void
  label: string
  testId: string
  disabled?: boolean
}

/** Minus, number, plus; keeps the value between min and max while still letting the customer type. */
export default function QuantityInput({ value, max, min = 1, onChange, label, testId, disabled = false }: Props) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const clampValue = (next: number) => Math.min(Math.max(next, min), Math.max(max, min))
  const commit = (next: number) => onChange(clampValue(next))
  const what = label.charAt(0).toLowerCase() + label.slice(1)

  return (
    <div className="quantity-input">
      <button type="button" aria-label={`Decrease ${what}`} onClick={() => commit(value - 1)} disabled={disabled || value <= min}>
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        aria-label={label}
        data-testid={testId}
        disabled={disabled}
        onChange={(event) => {
          const raw = event.target.value
          const next = Number(raw)
          if (raw === '' || !Number.isInteger(next)) {
            setDraft(raw)
            return
          }
          // Show the limited value at once, also when it equals the current value (typing 9 with 3 in stock shows 3).
          const limited = clampValue(next)
          setDraft(String(limited))
          onChange(limited)
        }}
        onBlur={() => setDraft(String(value))}
      />
      <button type="button" aria-label={`Increase ${what}`} onClick={() => commit(value + 1)} disabled={disabled || value >= max}>
        +
      </button>
    </div>
  )
}
