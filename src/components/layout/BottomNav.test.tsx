import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { BottomNav } from './BottomNav'

describe('BottomNav', () => {
  it('zeigt sechs Bereiche mit den richtigen Zielen', () => {
    render(
      <MemoryRouter initialEntries={['/felder']}>
        <BottomNav />
      </MemoryRouter>,
    )
    const links = within(screen.getByRole('navigation')).getAllByRole('link')
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/',
      '/kalender',
      '/anwesenheit',
      '/felder',
      '/training',
      '/mehr',
    ])
    expect(screen.getByRole('link', { name: 'Anwesenheitslisten' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Feldeinteilung' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
