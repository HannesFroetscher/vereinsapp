/**
 * Darf der Nutzer die Mannschaft bearbeiten? Nur für die Oberfläche (Knöpfe ein-/ausblenden);
 * die eigentliche Durchsetzung passiert per RLS in der Datenbank (is_trainer_of).
 */
export function canEditTeam(teamId: string, myTeamIds: string[], isAdmin: boolean): boolean {
  return isAdmin || myTeamIds.includes(teamId)
}
