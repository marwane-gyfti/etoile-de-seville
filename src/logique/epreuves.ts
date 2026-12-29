// Règles des énigmes sur mesure de l'histoire. État en JSON pur, aucun affichage.
import { BAC, BALANCE, CARTE, FRISE, REBUS, TEMOINS } from '../contenu/epreuves'

// Trois témoins
export const temoinsVrais = (q: number) => TEMOINS.temoins.filter((t) => (t.quartier === q) !== t.nie).length

// Carte muette : indices des cases où l'on s'arrête
const DIRECTIONS: Record<string, number> = { est: 1, ouest: -1, nord: -7, sud: 7 }
export function arretsCarte(): number[] {
  const arrets = [CARTE.depart[1] * 7 + CARTE.depart[0]]
  for (const [dir, n] of CARTE.pas) arrets.push(arrets.at(-1)! + DIRECTIONS[dir] * n)
  return arrets
}
export const lettreCarte = (i: number) => CARTE.grille[Math.floor(i / 7)][i % 7]

// Frise : numéros des règles non respectées. ordre[place] = carreau
export function reglesFausses(ordre: number[]): number[] {
  const [italica, pont, ferdinand, casa, victoria] = [0, 1, 2, 3, 4].map((c) => ordre.indexOf(c))
  const ok = [pont === italica + 1, victoria === 0 || victoria === 4, Math.abs(ferdinand - victoria) === 2, ferdinand < casa]
  return ok.flatMap((v, i) => (v ? [] : [i]))
}

// Rébus
export const reculer = (message: string, n: number) =>
  message.replace(/[A-Z]/g, (l) => String.fromCharCode(((l.charCodeAt(0) - 65 - n + 26) % 26) + 65))
export const cleRebus = () => reculer(REBUS.message, REBUS.cle) === REBUS.clair

// Bac
export interface Bac { rives: number[]; lanterne: number; total: number; choisis: number[] }
export const creerBac = (): Bac => ({ rives: BAC.minutes.map(() => 0), lanterne: 0, total: 0, choisis: [] })
export function choisirPorteur(b: Bac, i: number) {
  if (b.rives[i] !== b.lanterne) return
  if (b.choisis.includes(i)) b.choisis = b.choisis.filter((x) => x !== i)
  else if (b.choisis.length < 2) b.choisis.push(i)
}
export function traverser(b: Bac) {
  if (!b.choisis.length) return
  b.total += Math.max(...b.choisis.map((i) => BAC.minutes[i]))
  b.lanterne = 1 - b.lanterne
  for (const i of b.choisis) b.rives[i] = b.lanterne
  b.choisis = []
}
export const tousPasses = (b: Bac) => b.rives.every((r) => r === 1)

// Balance : le jeu répond toujours le résultat qui laisse le plus de sacs possibles.
export type Plateau = 'g' | 'd' | null
export interface Balance { suspects: number[]; pesees: { g: number[]; d: number[]; r: 'g' | 'd' | '=' }[]; places: Plateau[] }
export const creerBalance = (): Balance => ({ suspects: [...Array(BALANCE.sacs).keys()], pesees: [], places: Array(BALANCE.sacs).fill(null) })
export function peser(b: Balance): boolean {
  const cote = (p: Plateau) => b.places.flatMap((x, i) => (x === p ? [i] : []))
  const g = cote('g'), d = cote('d')
  if (!g.length || g.length !== d.length || b.pesees.length >= BALANCE.pesees) return false
  const issues = [['=', b.suspects.filter((s) => !b.places[s])], ['g', b.suspects.filter((s) => g.includes(s))], ['d', b.suspects.filter((s) => d.includes(s))]] as ['g' | 'd' | '=', number[]][]
  const [r, suspects] = issues.reduce((a, x) => (x[1].length > a[1].length ? x : a))
  b.suspects = suspects
  b.pesees.push({ g, d, r })
  b.places.fill(null)
  return true
}
export const designer = (b: Balance, sac: number) => b.suspects.length === 1 && b.suspects[0] === sac

export const friseDepart = () => ({ ordre: [...FRISE.depart], choisi: -1, fini: false })
