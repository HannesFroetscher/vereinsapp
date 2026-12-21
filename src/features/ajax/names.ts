/** Kurzname für das Turnier: Vorname und Anfangsbuchstabe des Nachnamens („Max M.“). */
export function shortName(first: string, last: string) {
  const f = first.trim()
  const l = last.trim()
  return l ? `${f} ${l[0].toUpperCase()}.` : f
}

/**
 * Kurznamen für eine Auswahl; sind zwei gleich (z. B. zwei „Lukas M.“), bekommen diese den vollen
 * Nachnamen, damit man sie unterscheiden kann.
 */
export function shortNames(people: { first_name: string; last_name: string }[]) {
  const short = people.map((p) => shortName(p.first_name, p.last_name))
  return people.map((p, i) =>
    short.filter((s) => s === short[i]).length > 1
      ? `${p.first_name.trim()} ${p.last_name.trim()}`
      : short[i],
  )
}
