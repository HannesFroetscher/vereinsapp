/** Rückfrage vor dem Löschen eines Kontos (Benutzerliste und Profilseite). */
export function confirmDeleteUser(name: string): boolean {
  return window.confirm(
    `Profil „${name || 'Ohne Namen'}“ endgültig löschen? Das Konto, die Trainerdaten und die Mannschaftszuordnung werden entfernt. Eingetragene Präsenzen und Termine bleiben.`,
  )
}
