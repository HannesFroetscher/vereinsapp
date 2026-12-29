import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Field } from './form'
import { TimeInput } from './TimeInput'

function Harness({
  initial,
  ...props
}: {
  initial: string
  required?: boolean
  stepMinutes?: number
}) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <Field label="Beginn">
        <TimeInput label="Beginn" value={value} onChange={setValue} {...props} />
      </Field>
      <output>{value || 'leer'}</output>
    </>
  )
}

const touch = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }))
const hour = () => screen.getByRole('combobox', { name: 'Beginn: Stunde' })
const minute = () => screen.getByRole('combobox', { name: 'Beginn: Minute' })
const shown = () => screen.getByRole('status').textContent

afterEach(() => vi.unstubAllGlobals())

describe('TimeInput', () => {
  it('bleibt ohne Touch das normale Uhrzeit-Feld', () => {
    touch(false)
    render(<Harness initial="17:00" />)
    expect(screen.getByLabelText('Beginn')).toHaveAttribute('type', 'time')
  })

  it('übernimmt Stunde und Minute auf Touch-Geräten sofort', async () => {
    touch(true)
    render(<Harness initial="17:00" required />)
    await userEvent.selectOptions(hour(), '18')
    await userEvent.selectOptions(minute(), '15')
    expect(shown()).toBe('18:15')
    expect(hour()).not.toHaveTextContent('–')
  })

  it('kann eine optionale Uhrzeit leeren und wieder setzen', async () => {
    touch(true)
    render(<Harness initial="18:30" />)
    await userEvent.selectOptions(hour(), '')
    expect(shown()).toBe('leer')
    expect(minute()).toBeDisabled()
    await userEvent.selectOptions(hour(), '09')
    expect(shown()).toBe('09:00')
  })

  it('behält gespeicherte Minuten außerhalb der Schritte, bis die Zeit geändert wird', async () => {
    touch(true)
    render(<Harness initial="10:32" stepMinutes={15} />)
    expect(minute()).toHaveValue('32')
    await userEvent.selectOptions(hour(), '11')
    expect(shown()).toBe('11:30')
  })

  it('bietet mit stepMinutes=15 nur Viertelstunden an', () => {
    touch(true)
    render(<Harness initial="17:00" stepMinutes={15} />)
    expect([...minute().querySelectorAll('option')].map((o) => o.textContent)).toEqual([
      '00',
      '15',
      '30',
      '45',
    ])
  })

  it('lässt am PC nur Viertelstunden zu, die gespeicherte Zeit aber stehen', () => {
    touch(false)
    render(<Harness initial="10:32" stepMinutes={15} />)
    const input = screen.getByLabelText<HTMLInputElement>('Beginn')
    expect(input).toBeValid()
    fireEvent.change(input, { target: { value: '10:40' } })
    expect(input).toBeInvalid()
    fireEvent.change(input, { target: { value: '10:45' } })
    expect(input).toBeValid()
  })
})
