import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import QuantityInput from '../src/components/QuantityInput'

function Picker({ start, max }: { start: number; max: number }) {
  const [value, setValue] = useState(start)
  return (
    <>
      <QuantityInput value={value} max={max} onChange={setValue} label="Quantity" testId="quantity" />
      <output data-testid="value">{value}</output>
    </>
  )
}

const input = () => screen.getByTestId('quantity') as HTMLInputElement

afterEach(cleanup)

describe('QuantityInput', () => {
  it('limits a typed quantity to the stock', () => {
    render(<Picker start={1} max={3} />)

    fireEvent.change(input(), { target: { value: '9' } })

    expect(screen.getByTestId('value').textContent).toBe('3')
    expect(input().value).toBe('3')
  })

  it('shows the limit at once when the quantity is already at the stock', () => {
    render(<Picker start={3} max={3} />)

    fireEvent.change(input(), { target: { value: '9' } })

    expect(screen.getByTestId('value').textContent).toBe('3')
    expect(input().value).toBe('3')
  })

  it('never goes below 1 and the buttons stop at the limits', () => {
    render(<Picker start={1} max={2} />)

    fireEvent.change(input(), { target: { value: '0' } })
    expect(input().value).toBe('1')
    expect((screen.getByRole('button', { name: 'Decrease quantity' }) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }))
    expect(screen.getByTestId('value').textContent).toBe('2')
    expect((screen.getByRole('button', { name: 'Increase quantity' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('lets the field be empty while typing and restores the value on blur', () => {
    render(<Picker start={2} max={5} />)

    fireEvent.change(input(), { target: { value: '' } })
    expect(input().value).toBe('')
    fireEvent.blur(input())

    expect(input().value).toBe('2')
  })
})
