// Simulation de la chevauchée, sans aucun affichage. L'état est du JSON pur,
// donc une partie se sauvegarde et se reprend au millimètre.
import type { Symbole } from '../contenu/portes'
import { choisir, entier, melanger, tirer, type Hasard } from './hasard'
import { ajuster, creerPorte, porteSouvenir, typeSuivant, type Niveaux, type Porte } from './portes'
import { noterSouvenir, souvenirDu, type Souvenirs } from './souvenirs'

export type Mode = 'chevauchee' | 'galop'
export type Sorte = 'cageot' | 'carreaux' | 'charrette' | 'guirlande' | 'orange' | 'azulejo'
export interface Element { sorte: Sorte; voie: number; d: number }
export type Geste = 'gauche' | 'droite' | 'haut' | 'bas'

export interface Course {
  mode: Mode
  decor?: { palette: number; silhouette: number }
  obstacles?: Sorte[] // limite les obstacles, selon le chemin choisi dans l'histoire
  hasard: Hasard
  t: number // temps de jeu, hors pauses
  d: number // distance parcourue
  voie: number // couloir visé : 0, 1 ou 2
  x: number // position affichée, rejoint le couloir visé
  action: 'saut' | 'baisse' | null
  tAction: number
  coeurs: number
  score: number
  serie: number
  meilleure: number
  bonnes: number
  passees: number
  ralenti: number
  protege: number
  chocDepuisPorte: boolean
  elements: Element[]
  dRangee: number
  dPorte: number
  dPorteApres: number
  porte: Porte | null // visible dès que la question s'affiche
  dernierType: Porte['type'] | null
  vus: Symbole[]
  finA: number | null
  finie: boolean
  relais: string
}

export type Evenement =
  | { type: 'fruit'; sorte: 'orange' | 'azulejo'; gain: number }
  | { type: 'choc' }
  | { type: 'relaisRepris' }
  | { type: 'question' }
  | { type: 'porte'; juste: boolean; porte: Porte; voie: number }
  | { type: 'fin' }

export const VUE = 75
export const COEURS = 3
export const DUREE_ACTION = 0.62
const DUREE_MIN = 95
const REGLAGES = {
  chevauchee: { ecart: [8.6, 11.4], lecture: 5.2, premiere: 6.5 },
  galop: { ecart: [5.3, 6.7], lecture: 4.2, premiere: 4.6 },
}

export const vitesse = (mode: Mode, reflexes: number) => (mode === 'galop' ? 14 : 13.4 + 0.6 * reflexes)
export const multiplicateur = (serie: number) => Math.min(10, 1 + Math.floor(serie / 10))

export function creerCourse(mode: Mode, graine: number, niveaux: Niveaux): Course {
  const v = vitesse(mode, niveaux.reflexes.niveau)
  const c: Course = {
    mode, hasard: { graine }, t: 0, d: 0, voie: 1, x: 1, action: null, tAction: 0,
    coeurs: COEURS, score: 0, serie: 0, meilleure: 0, bonnes: 0, passees: 0, ralenti: 0, protege: 0,
    chocDepuisPorte: false, elements: [], dRangee: v * 1.8, dPorte: v * REGLAGES[mode].premiere, dPorteApres: 0,
    porte: null, dernierType: null, vus: [], finA: null, finie: false, relais: '',
  }
  c.dPorteApres = c.dPorte + ecartPorte(c, v)
  poserRelais(c)
  return c
}

function ecartPorte(c: Course, v: number) {
  const [min, max] = REGLAGES[c.mode].ecart
  return (min + tirer(c.hasard) * (max - min)) * v
}
function poserRelais(c: Course) {
  c.relais = ''
  c.relais = JSON.stringify(c)
}
function reprendreRelais(c: Course) {
  const { relais, meilleure } = c
  Object.assign(c, JSON.parse(relais), { relais, meilleure, coeurs: COEURS, protege: 2, ralenti: 0 })
}

export function geste(c: Course, g: Geste) {
  if (g === 'gauche') c.voie = Math.max(0, c.voie - 1)
  else if (g === 'droite') c.voie = Math.min(2, c.voie + 1)
  else {
    c.action = g === 'haut' ? 'saut' : 'baisse'
    c.tAction = DUREE_ACTION
  }
}

// Une rangée laisse toujours au moins un couloir libre, ou franchissable d'un geste.
function creerRangee(c: Course, d: number, n: number) {
  const h = c.hasard
  const galop = c.mode === 'galop'
  const voies = melanger(h, [0, 1, 2])
  const p = tirer(h)
  const bloques = galop ? (p < 0.7 ? 1 : 2) : p < 0.5 - n * 0.03 ? 1 : p < (n < 3 ? 1 : 0.8) ? 2 : 3
  const toutes: Sorte[] = c.obstacles ?? (galop ? ['cageot', 'carreaux', 'charrette'] : ['cageot', 'carreaux', 'guirlande', 'charrette'])
  const franchissables = toutes.filter((s) => s !== 'charrette')
  const rangee = voies.slice(0, bloques).map((voie, i): Element => ({
    voie, d, sorte: choisir(h, bloques === 3 && i === 0 ? franchissables : toutes),
  }))
  c.elements.push(...rangee)
  const libre = voies[bloques]
  if (libre === undefined) return
  if (tirer(h) < 0.2) c.elements.push({ sorte: 'azulejo', voie: libre, d })
  else for (let i = 0; i < 4; i++) c.elements.push({ sorte: 'orange', voie: libre, d: d - 3 + i * 2 })
}

function peupler(c: Course, v: number, n: number) {
  while (c.dRangee < c.d + VUE) {
    const libre = [c.dPorte, c.dPorteApres].every((p) => c.dRangee < p - 1.6 * v || c.dRangee > p + 1 * v)
    if (libre && c.finA === null) creerRangee(c, c.dRangee, n)
    const ecart = c.mode === 'galop' ? 1.9 : 1.9 - 0.06 * n
    c.dRangee += (ecart + tirer(c.hasard) * 0.5) * v
  }
}

function choc(c: Course, ev: Evenement[]) {
  if (c.protege > 0) return
  c.ralenti = 1
  c.serie = 0
  c.protege = 1.6
  c.chocDepuisPorte = true
  ev.push({ type: 'choc' })
  if (c.mode === 'galop') return // aucun échec possible
  if (--c.coeurs <= 0) {
    reprendreRelais(c)
    ev.push({ type: 'relaisRepris' })
  }
}

function gagner(c: Course, points: number, serie: number) {
  const gain = points * multiplicateur(c.serie)
  c.score += gain
  c.serie += serie
  c.meilleure = Math.max(c.meilleure, c.serie)
  return gain
}

function franchirPorte(c: Course, porte: Porte, v: number, niveaux: Niveaux, souvenirs: Souvenirs, ev: Evenement[]) {
  const juste = c.voie === porte.bonne
  c.passees++
  if (juste) {
    c.bonnes++
    gagner(c, 10, 5)
  } else c.serie = 0
  if (porte.type === 'souvenir') noterSouvenir(souvenirs, porte.page!, juste)
  else ajuster(niveaux[porte.type], juste)
  if (c.mode === 'chevauchee') ajuster(niveaux.reflexes, !c.chocDepuisPorte)
  c.chocDepuisPorte = false
  if (porte.embleme) c.vus = [...c.vus, porte.embleme].slice(-5)
  c.dernierType = porte.type
  ev.push({ type: 'porte', juste, porte, voie: c.voie })
  c.porte = null
  c.dPorte = c.dPorteApres
  c.dPorteApres += ecartPorte(c, v)
  if (c.mode === 'chevauchee' && c.t >= DUREE_MIN) c.finA = c.t + 1.8
  poserRelais(c)
}

export function avancer(c: Course, dt: number, niveaux: Niveaux, souvenirs: Souvenirs = {}): Evenement[] {
  const ev: Evenement[] = []
  if (c.finie) return ev
  dt = Math.min(dt, 0.05)
  const n = niveaux.reflexes.niveau
  const v = vitesse(c.mode, n)

  c.t += dt
  c.ralenti = Math.max(0, c.ralenti - dt / 0.9)
  c.protege = Math.max(0, c.protege - dt)
  if (c.action && (c.tAction -= dt) <= 0) c.action = null
  const pas = 7.5 * dt
  c.x = Math.abs(c.voie - c.x) <= pas ? c.voie : c.x + Math.sign(c.voie - c.x) * pas

  const avant = c.d
  c.d += v * (1 - 0.5 * c.ralenti) * dt
  peupler(c, v, n)

  for (const e of [...c.elements]) {
    if (e.d <= avant || e.d > c.d || Math.abs(e.voie - c.x) > 0.55) continue
    if (e.sorte === 'orange' || e.sorte === 'azulejo') {
      c.elements.splice(c.elements.indexOf(e), 1)
      ev.push({ type: 'fruit', sorte: e.sorte, gain: gagner(c, e.sorte === 'orange' ? 1 : 5, 1) })
    } else {
      const evite = e.sorte === 'guirlande' ? c.action === 'baisse' : e.sorte !== 'charrette' && c.action === 'saut'
      if (evite) continue
      choc(c, ev)
      if (ev.some((x) => x.type === 'relaisRepris')) return ev
    }
  }
  c.elements = c.elements.filter((e) => e.d > c.d - 6)

  if (c.finA !== null) {
    if (c.t >= c.finA) {
      c.finie = true
      ev.push({ type: 'fin' })
    }
    return ev
  }
  if (!c.porte && c.dPorte - c.d < REGLAGES[c.mode].lecture * v) {
    const page = souvenirDu(souvenirs, c.dernierType !== 'souvenir')
    if (page) c.porte = porteSouvenir(c.hasard, page)
    else {
      const type = typeSuivant(c.hasard, c.dernierType, c.vus)
      c.porte = creerPorte(c.hasard, type, niveaux[type].niveau, c.vus)
    }
    ev.push({ type: 'question' })
  }
  if (c.porte && c.d >= c.dPorte) franchirPorte(c, c.porte, v, niveaux, souvenirs, ev)
  return ev
}

export const nouvelleGraine = () => entier({ graine: Date.now() | 0 }, 1, 2 ** 30)
