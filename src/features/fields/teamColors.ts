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

/** Farben aus der Excel-Vorlage des Vereins als Vorschläge. */
export const SUGGESTED_COLORS = [
  '#FFFF00',
  '#FF0000',
  '#00B0F0',
  '#FFC000',
  '#00B050',
  '#C00000',
  '#002060',
  '#7030A0',
  '#92D050',
  '#F4B183',
]
