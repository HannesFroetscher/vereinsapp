import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Field } from './form'
import { TimeInput } from './TimeInput'

function Harness({ initial, required }: { initial: string; required?: boolean }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <Field label="Beginn">
        <TimeInput label="Beginn" value={value} onChange={setValue} required={required} />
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

  it('behält Minuten außerhalb des 5-Minuten-Rasters', async () => {
    touch(true)
    render(<Harness initial="10:32" />)
    expect(minute()).toHaveValue('32')
    await userEvent.selectOptions(hour(), '11')
    expect(shown()).toBe('11:32')
  })
})
