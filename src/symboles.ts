// Les six symboles de céramique, dessinés dans une grille de 24. Servent au HTML et au canvas.
import { NOMS_SYMBOLES, type Symbole } from './contenu/portes'

const rayons = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4
  const p = (r: number, d: number) => `${(12 + r * Math.cos(a + d)).toFixed(1)} ${(12 + r * Math.sin(a + d)).toFixed(1)}`
  return `M${p(6.6, -0.28)}L${p(11.4, 0)}L${p(6.6, 0.28)}Z`
}).join('')
const branches = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4.6 : 11
  return `${(12 + r * Math.cos(a)).toFixed(1)} ${(12.6 + r * Math.sin(a)).toFixed(1)}`
}).join('L')

export const TRACES: Record<Symbole, [string, string][]> = {
  soleil: [[`${rayons}M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z`, '#D98E04']],
  orange: [['M3.5 14a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0Z', '#E8641B'], ['M12 6.5C12 2.5 15.5 1 20 1.5C19.5 5.5 16.5 7.5 12 6.5Z', '#2F7D3B']],
  cheval: [['M9 1.5L11.5 4C16.5 4.5 20.5 9 20.5 15.5V22.5H9.5C9.5 18.5 13 17.5 12.5 13.5C10.5 14 9 14.3 7.8 16C6.8 17.3 4.6 17 3.8 15.6C3.2 14.5 3.4 13.6 4 12.6L7.2 7.2C7.6 5.6 7.8 3.4 9 1.5Z', '#7A3E1D']],
  tour: [['M11.4 0.5H12.6V3L15 6H9L11.4 3ZM8.5 7H15.5V10H8.5ZM6.5 11H17.5V23H14V18.5A2 2 0 0 0 10 18.5V23H6.5Z', '#17386B']],
  vague: [['M1 11C4 5 8 5 11 9C13 11.8 16 11.8 18 9C19.5 7 21.5 6.5 23 7V11.5C21 11 20 12 18.5 13.5C15.5 16.5 12 16 9.5 13C7 10 4.5 10.5 1 15ZM1 18.5C4 14.5 7 14.5 10 17.5C13 20.5 16 20 18.5 17.5C20 16 21.5 15.5 23 16V20C21 19.8 20 21 18 22.3C15 24 11.5 23.5 9 21.5C6 19 4 19.5 1 22.5Z', '#1C7C9C']],
  etoile: [[`M${branches}Z`, '#B3202A']],
}

export const svg = (s: Symbole) =>
  `<svg viewBox="0 0 24 24" role="img" aria-label="${NOMS_SYMBOLES[s]}">${TRACES[s].map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join('')}</svg>`
