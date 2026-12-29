import type { Course } from './course'
import { niveauxNeufs, type Niveaux } from './portes'

export const VERSION = 1
export const CLE = 'seville.sauvegarde'
export const CLE_PRECEDENTE = 'seville.sauvegarde.precedente'

export interface Sauvegarde {
  version: number
  niveaux: Niveaux
  aideVue: boolean
  chevauchee: Course | null
}
type Stockage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const neuve = (): Sauvegarde => ({ version: VERSION, niveaux: niveauxNeufs(), aideVue: false, chevauchee: null })

// MIGRATIONS[n] transforme une sauvegarde de version n en version n + 1.
export const MIGRATIONS: Record<number, (s: any) => any> = {}

export function lire(brut: string | null): Sauvegarde | null {
  try {
    let s = JSON.parse(brut!)
    if (typeof s?.version !== 'number') return null
    while (s.version < VERSION) s = { ...MIGRATIONS[s.version](s), version: s.version + 1 }
    const c = s.chevauchee
    const courseValide = c && typeof c.d === 'number' && typeof c.relais === 'string' && Array.isArray(c.elements) && !c.finie
    return { ...neuve(), ...s, niveaux: { ...niveauxNeufs(), ...s.niveaux }, chevauchee: courseValide ? c : null }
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
