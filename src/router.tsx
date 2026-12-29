import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { AdminPage } from './features/admin/AdminPage'
import { AttendancePage } from './features/attendance/AttendancePage'
import { AttendanceListsPage } from './features/attendance/AttendanceListsPage'
import { CalendarPage } from './features/calendar/CalendarPage'
import { EventListPage } from './features/attendance/EventListPage'
import { FeedbackPage } from './features/feedback/FeedbackPage'
import { YouthListPage } from './features/teams/YouthListPage'
import { ProfilePage } from './features/profile/ProfilePage'
import { ClubDocumentsPage } from './features/documents/ClubDocumentsPage'
import { PhilosophyPage } from './features/documents/PhilosophyPage'
import { TrainingPage } from './features/documents/TrainingPage'
import { CategoryPage } from './features/training/CategoryPage'
import { AjaxPage } from './features/ajax/AjaxPage'
import { FieldsPage } from './features/fields/FieldsPage'
import { WeekPrintPage } from './features/fields/WeekPrintPage'
import { BusesPage } from './features/buses/BusesPage'
import { PlanningPage } from './features/planning/PlanningPage'
import { ReportsPage } from './features/reports/ReportsPage'
import { TeamStatsPage } from './features/attendance/TeamStatsPage'
import { ActivityPage } from './features/activity/ActivityPage'
import { SeasonsAdmin } from './features/admin/SeasonsAdmin'
import { TeamsAdmin } from './features/admin/TeamsAdmin'
import { TrainersAdmin } from './features/admin/TrainersAdmin'
import { ImportPage } from './features/import/ImportPage'
import { RosterImportPage } from './features/import/RosterImportPage'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { LoginPage } from './features/auth/LoginPage'
import { RequireAuth } from './features/auth/RequireAuth'
import { SetPasswordPage } from './features/auth/SetPasswordPage'
import { HomePage } from './features/teams/HomePage'
import { PlayerPage } from './features/teams/PlayerPage'
import { TeamDetailPage } from './features/teams/TeamDetailPage'
import { TeamsPage } from './features/teams/TeamsPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { MorePage } from './pages/MorePage'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/passwort-vergessen', element: <ForgotPasswordPage /> },
  { path: '/passwort-setzen', element: <SetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [
      // Druckansicht ohne Navigation (eine A4-Seite)
      { path: 'felder/druck', element: <WeekPrintPage /> },
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'mannschaften', element: <TeamsPage /> },
          { path: 'mannschaften/jugendliste', element: <YouthListPage /> },
          { path: 'mannschaften/:teamId', element: <TeamDetailPage /> },
          { path: 'mannschaften/:teamId/spieler/:playerId', element: <PlayerPage /> },
          { path: 'anwesenheit', element: <AttendanceListsPage /> },
          { path: 'anwesenheit/termin/:eventId', element: <AttendancePage /> },
          { path: 'anwesenheit/:teamId', element: <EventListPage /> },
          { path: 'anwesenheit/:teamId/auswertung', element: <TeamStatsPage /> },
          { path: 'kalender', element: <CalendarPage /> },
          { path: 'felder', element: <FieldsPage /> },
          { path: 'spielberichte', element: <ReportsPage /> },
          { path: 'busse', element: <BusesPage /> },
          { path: 'training', element: <TrainingPage /> },
          { path: 'training/prinzipien', element: <PhilosophyPage /> },
          { path: 'training/philosophie', element: <Navigate to="/training/prinzipien" replace /> },
          { path: 'training/ajax-turnier', element: <AjaxPage /> },
          { path: 'training/:kategorie', element: <CategoryPage /> },
          { path: 'training/*', element: <ComingSoonPage title="Training" /> },
          { path: 'mehr', element: <MorePage /> },
          { path: 'dokumente', element: <ClubDocumentsPage /> },
          { path: 'profil', element: <ProfilePage /> },
          { path: 'feedback', element: <FeedbackPage /> },
          {
            element: <RequireAuth adminOnly />,
            children: [
              { path: 'admin', element: <AdminPage /> },
              { path: 'admin/trainer', element: <TrainersAdmin /> },
              { path: 'admin/trainer/:profileId', element: <ProfilePage /> },
              { path: 'admin/logbuch', element: <ActivityPage /> },
              { path: 'admin/mannschaften', element: <TeamsAdmin /> },
              { path: 'admin/saisonen', element: <SeasonsAdmin /> },
              { path: 'admin/import', element: <ImportPage /> },
              { path: 'admin/vereinsliste', element: <RosterImportPage /> },
              { path: 'planung', element: <PlanningPage /> },
            ],
          },
          { path: '*', element: <ComingSoonPage title="Seite nicht gefunden" /> },
        ],
      },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(routes)
}
