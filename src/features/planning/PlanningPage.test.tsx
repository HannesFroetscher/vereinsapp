import { fireEvent, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { renderRoutes } from '../../test/renderWithAuth'
import { PlanningPage } from './PlanningPage'

vi.mock('./AvailabilityTab', () => ({
  AvailabilityTab: ({ monday }: { monday: string }) => <p>Plätze {monday}</p>,
}))
vi.mock('./GamesTab', () => ({
  GamesTab: ({ monday }: { monday: string }) => <p>Spiele {monday}</p>,
}))
vi.mock('./TrainingsTab', () => ({
  TrainingsTab: ({ monday }: { monday: string }) => <p>Trainings {monday}</p>,
}))

const routes = [{ path: '/planung', element: <PlanningPage /> }]

it('rechnet jedes Datum auf den Montag um und wechselt Wochen und Schritte', () => {
  const { router } = renderRoutes(routes, 'admin', '/planung?woche=2030-09-05')
  expect(screen.getByText('Plätze 2030-09-02')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Nächste Woche' }))
  expect(screen.getByText('Plätze 2030-09-09')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab', { name: /Trainings/ }))
  expect(screen.getByText('Trainings 2030-09-09')).toBeInTheDocument()
  expect(router.state.location.search).toBe('?woche=2030-09-09&tab=trainings')
  fireEvent.click(screen.getByRole('tab', { name: /Spiele/ }))
  expect(screen.getByText('Spiele 2030-09-09')).toBeInTheDocument()
})
