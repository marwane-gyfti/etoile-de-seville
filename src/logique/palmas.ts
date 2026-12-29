// Les Palmas : une aiguille fait le tour d'un cadran de 12 temps, on frappe quand elle passe sur une orange.
import { tirer, type Hasard } from './hasard'

export interface Palmas {
  hasard: Hasard; niveau: number; a: number // position de l'aiguille, en temps depuis le début
  marques: (0 | 1 | 2)[] // 0 rien, 1 orange à frapper, 2 carreau bleu à laisser passer
  faites: boolean[]
  score: number; serie: number; meilleure: number; parfaites: number; justes: number; fautes: number; total: number
}
export const TOURS = 13
export const tempsParSeconde = (n: number) => 12 / (4.7 - n * 0.17)
export const FENETRE = 0.17 // secondes de part et d'autre

function marque(p: Palmas, temps: number): 0 | 1 | 2 {
  const i = temps % 12, tour = Math.floor(temps / 12)
  if (tour === 0) return i % 3 === 0 && temps >= 6 ? 1 : 0
  if (tour >= TOURS || (tour === TOURS - 1 && i > 9)) return 0
  const x = tirer(p.hasard)
  const voisinPris = p.marques[(i + 11) % 12] === 1
  const fort = i % 3 === 0
  if (voisinPris && (p.niveau < 5 || p.marques[(i + 10) % 12] === 1)) return 0
  if (x < (fort ? 0.62 : 0.2 + p.niveau * 0.025)) return 1
  return x > 1 - Math.min(0.22, 0.05 + p.niveau * 0.025) && tour > 1 ? 2 : 0
}
export function creerPalmas(h: Hasard, niveau: number): Palmas {
  const p: Palmas = {
    hasard: { graine: Math.floor(tirer(h) * 2 ** 30) }, niveau, a: 2, marques: Array(12).fill(0), faites: Array(12).fill(false),
    score: 0, serie: 0, meilleure: 0, parfaites: 0, justes: 0, fautes: 0, total: 0,
  }
  for (let k = 3; k < 9; k++) p.marques[k] = marque(p, k)
  return p
}
export type EvPalmas = { type: 'parfait' | 'bien' | 'faute' | 'manque'; i: number }
export function avancerPalmas(p: Palmas, dt: number): EvPalmas[] {
  const v = tempsParSeconde(p.niveau), avant = p.a, ev: EvPalmas[] = []
  p.a += v * dt
  const marge = FENETRE * v
  for (let k = Math.floor(avant - marge) + 1; k <= Math.floor(p.a - marge); k++) {
    if (k < 0) continue
    const i = k % 12
    if (p.marques[i] === 1) p.total++
    if (p.marques[i] === 1 && !p.faites[i]) { p.serie = 0; ev.push({ type: 'manque', i }) }
  }
  // La moitié opposée du cadran se renouvelle : on voit toujours un demi-tour d'avance.
  for (let k = Math.floor(avant) + 1; k <= Math.floor(p.a); k++) {
    const futur = k + 6
    p.faites[futur % 12] = false
    p.marques[futur % 12] = marque(p, futur)
  }
  return ev
}
export function frapper(p: Palmas): EvPalmas {
  const v = tempsParSeconde(p.niveau), k = Math.round(p.a), i = k % 12, ecart = Math.abs(p.a - k) / v
  if (p.marques[i] === 1 && !p.faites[i] && ecart <= FENETRE) {
    p.faites[i] = true
    p.justes++
    p.serie++
    p.meilleure = Math.max(p.meilleure, p.serie)
    const parfait = ecart <= 0.07
    if (parfait) p.parfaites++
    p.score += (parfait ? 5 : 3) * Math.min(10, 1 + Math.floor(p.serie / 8))
    return { type: parfait ? 'parfait' : 'bien', i }
  }
  p.fautes++
  p.serie = 0
  return { type: 'faute', i }
}
export const palmasFinies = (p: Palmas) => p.a >= TOURS * 12
export const palmasReussies = (p: Palmas) => p.justes >= 0.75 * p.total && p.fautes <= 0.25 * p.total
