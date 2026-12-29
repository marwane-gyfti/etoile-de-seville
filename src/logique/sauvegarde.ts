import type { Course } from './course'
import type { Souvenirs } from './souvenirs'
import { niveauxNeufs, type Niveau, type Niveaux } from './portes'

export const VERSION = 2
export const CLE = 'seville.sauvegarde'
export const CLE_PRECEDENTE = 'seville.sauvegarde.precedente'

export type NomParcours = 'route' | 'feria' | 'histoire' | 'escape'
export interface EnCours { id: string; niveau: number; etat: any; aides: number }
export interface Sauvegarde {
  version: number
  niveaux: Niveaux & Record<string, Niveau>
  vues: string[] // jeux dont la règle a été lue
  dernier: NomParcours
  route: { n: number; derniers: string[]; enCours: EnCours | null }
  feria: { enCours: EnCours | null }
  // etape : identifiant du pas en cours, vide avant de commencer. aLire : pages du Carnet gagnées, pas encore ouvertes.
  histoire: { etape: string; choix: Record<string, string>; aLire: number[]; enCours: EnCours | null }
  // finis : coffrets ouverts. aLire : le lieu dont la page « Ce qui est vrai » attend. gardes : coffrets commencés puis laissés.
  escape: { finis: string[]; aLire: string; gardes: Record<string, any>; enCours: EnCours | null }
  souvenirs: Souvenirs // pages lues du Carnet
}
type Stockage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const neuve = (): Sauvegarde => ({
  version: VERSION, niveaux: niveauxNeufs(), vues: [], dernier: 'route',
  route: { n: 0, derniers: [], enCours: null }, feria: { enCours: null },
  histoire: { etape: '', choix: {}, aLire: [], enCours: null }, escape: { finis: [], aLire: '', gardes: {}, enCours: null }, souvenirs: {},
})

// MIGRATIONS[n] transforme une sauvegarde de version n en version n + 1.
export const MIGRATIONS: Record<number, (s: any) => any> = {
  1: (s) => {
    const n = neuve()
    n.niveaux = { ...n.niveaux, ...s.niveaux }
    if (s.aideVue) n.vues = ['chevauchee']
    if (s.chevauchee) { n.feria.enCours = { id: 'chevauchee', niveau: 1, etat: s.chevauchee, aides: 0 }; n.dernier = 'feria' }
    return n
  },
}

const courseValide = (c: Course) => c && typeof c.d === 'number' && typeof c.relais === 'string' && Array.isArray(c.elements) && !c.finie
function sain(e: EnCours | null | undefined): EnCours | null {
  if (!e || typeof e.id !== 'string' || !e.etat || typeof e.niveau !== 'number') return null
  return e.id !== 'chevauchee' || courseValide(e.etat) ? e : null
}

export function lire(brut: string | null): Sauvegarde | null {
  try {
    let s = JSON.parse(brut!)
    if (typeof s?.version !== 'number') return null
    while (s.version < VERSION) s = { ...MIGRATIONS[s.version](s), version: s.version + 1 }
    const n = neuve()
    const r = { ...n, ...s, niveaux: { ...n.niveaux, ...s.niveaux } }
    for (const p of ['route', 'feria', 'histoire', 'escape'] as const) { r[p] = { ...n[p], ...s[p] }; r[p].enCours = sain(r[p].enCours) }
    return r
  } catch {
    return null
  }
}

export function charger(stockage: Stockage): Sauvegarde {
  try {
    return lire(stockage.getItem(CLE)) ?? lire(stockage.getItem(CLE_PRECEDENTE)) ?? neuve()
  } catch {
    return neuve()
  }
}

// Garde toujours la version précédente : si l'écriture s'arrête en route, il en reste une saine.
export function enregistrer(stockage: Stockage, s: Sauvegarde): boolean {
  try {
    const actuelle = stockage.getItem(CLE)
    if (lire(actuelle)) stockage.setItem(CLE_PRECEDENTE, actuelle!)
    stockage.setItem(CLE, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
