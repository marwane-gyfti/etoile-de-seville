// Le stand de l'Exposition : toucher les cibles qui respectent la consigne du moment.
import { ENCRES, SYMBOLES, type Symbole } from '../contenu/portes'
import { choisir, entier, tirer, type Hasard } from './hasard'

export type Consigne =
  | { type: 'couleur' | 'saufCouleur'; c: number }
  | { type: 'forme' | 'saufForme'; s: Symbole }
  | { type: 'lesDeux'; c: number; s: Symbole }
  | { type: 'alterne' }
export interface Cible { rail: number; x: number; s: Symbole; c: number; etat: 0 | 1 | 2; t: number }
export interface Stand {
  hasard: Hasard; t: number; niveau: number; cibles: Cible[]; prochaine: number[]
  consigne: Consigne; finConsigne: number; derniere: Symbole | null
  score: number; serie: number; meilleure: number; justes: number; fautes: number; manquees: number
}
export const DUREE_STAND = 65
export const LARGEUR = 390
export const RAYON = 37
const vitesse = (s: Stand, rail: number) => (rail % 2 ? -1 : 1) * (52 + s.niveau * 6 + rail * 8)

export function valide(k: Consigne, c: { s: Symbole; c: number }, derniere: Symbole | null) {
  switch (k.type) {
    case 'couleur': return c.c === k.c
    case 'saufCouleur': return c.c !== k.c
    case 'forme': return c.s === k.s
    case 'saufForme': return c.s !== k.s
    case 'lesDeux': return c.c === k.c && c.s === k.s
    case 'alterne': return c.s !== derniere
  }
}
function nouvelleConsigne(h: Hasard, niveau: number, avant?: Consigne): Consigne {
  const types: Consigne['type'][] = ['couleur', 'forme', ...(niveau >= 2 ? ['saufCouleur', 'saufForme'] as const : []), ...(niveau >= 3 ? ['alterne', 'lesDeux'] as const : [])]
  const type = choisir(h, types.filter((t) => t !== avant?.type))
  return { type, c: entier(h, 0, 3), s: choisir(h, SYMBOLES) } as Consigne
}
export function creerStand(h: Hasard, niveau: number): Stand {
  const hasard = { graine: entier(h, 1, 2 ** 30) }
  return {
    hasard, t: 0, niveau, cibles: [], prochaine: [0, 0.5, 1], consigne: nouvelleConsigne(hasard, niveau), finConsigne: 12, derniere: null,
    score: 0, serie: 0, meilleure: 0, justes: 0, fautes: 0, manquees: 0,
  }
}
export function avancerStand(s: Stand, dt: number): { change?: boolean; fini?: boolean } {
  const h = s.hasard
  s.t += dt
  let change = false
  if (s.t >= s.finConsigne && s.t < DUREE_STAND - 6) {
    s.consigne = nouvelleConsigne(h, s.niveau, s.consigne)
    s.finConsigne = s.t + 9 + tirer(h) * 3
    s.derniere = null
    change = true
  }
  for (let r = 0; r < 3; r++) {
    const v = vitesse(s, r)
    s.prochaine[r] -= dt
    if (s.prochaine[r] <= 0) {
      // Une cible sur deux au moins respecte la consigne.
      const veut = tirer(h) < 0.55
      let c: { s: Symbole; c: number }
      let essais = 0
      do c = { s: choisir(h, SYMBOLES), c: entier(h, 0, ENCRES.length - 1) }
      while (valide(s.consigne, c, s.derniere) !== veut && ++essais < 200)
      s.cibles.push({ rail: r, x: v > 0 ? -RAYON : LARGEUR + RAYON, ...c, etat: 0, t: 0 })
      s.prochaine[r] = (2 * RAYON + 26 + tirer(h) * 40) / Math.abs(v)
    }
  }
  for (const c of s.cibles) { c.x += vitesse(s, c.rail) * dt; if (c.etat) c.t += dt }
  s.cibles = s.cibles.filter((c) => {
    const sorti = c.x < -RAYON - 5 || c.x > LARGEUR + RAYON + 5
    if (sorti && !c.etat && s.consigne.type !== 'alterne' && valide(s.consigne, c, s.derniere)) s.manquees++
    return !sorti && c.t < 0.35
  })
  return { change, fini: s.t >= DUREE_STAND }
}
export function tirerSur(s: Stand, c: Cible): boolean {
  if (c.etat) return false
  const juste = valide(s.consigne, c, s.derniere)
  c.etat = juste ? 1 : 2
  if (juste) {
    s.justes++
    s.serie++
    s.meilleure = Math.max(s.meilleure, s.serie)
    s.score += 5 * Math.min(10, 1 + Math.floor(s.serie / 5))
    s.derniere = c.s
  } else { s.fautes++; s.serie = 0 }
  return juste
}
export const standReussi = (s: Stand) => s.justes >= 18 && s.justes >= 5 * s.fautes
