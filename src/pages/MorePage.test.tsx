import { screen } from '@testing-library/react'
import { renderRoutes } from '../test/renderWithAuth'
import { MorePage } from './MorePage'

const routes = [{ path: '/mehr', element: <MorePage /> }]

describe('MorePage', () => {
  it('zeigt Trainern keinen Link zur Verwaltung', () => {
    renderRoutes(routes, 'trainer', '/mehr')
    expect(screen.queryByRole('link', { name: 'Verwaltung' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abmelden' })).toBeInTheDocument()
  })
  it('zeigt Admins den Link zur Verwaltung', () => {
    renderRoutes(routes, 'admin', '/mehr')
    expect(screen.getByRole('link', { name: 'Verwaltung' })).toHaveAttribute('href', '/admin')
  })
})
