/** Fallback-Farbe, wenn eine Mannschaft keine eigene Farbe hat. */
export const DEFAULT_TEAM_COLOR = '#94A3B8'

/** Schwarz oder Weiß – je nachdem, was auf der Hintergrundfarbe besser lesbar ist. */
export function textOn(hex: string | null | undefined) {
  const h = (hex ?? DEFAULT_TEAM_COLOR).replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  return L > 0.4 ? '#0f172a' : '#ffffff'
}

/** Farben aus der Papiervorlage des Vereins als Vorschläge (Trainer- und Admin-Auswahl). */
export const SUGGESTED_COLORS = [
  '#4ED25A',
  '#45B3E1',
  '#FFFF00',
  '#FF0000',
  '#FF7C80',
  '#00B0F0',
  '#92D050',
  '#C6EFCE',
  '#FFC000',
  '#FF66CC',
  '#00B050',
  '#C00000',
  '#7030A0',
  '#002060',
  '#62CCF6',
  '#8DDA74',
  '#F4C7AA',
  '#8064A2',
  '#F79646',
  '#A6A6A6',
]
