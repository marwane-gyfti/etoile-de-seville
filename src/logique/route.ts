import { choisir, type Hasard } from './hasard'

export const ARCADES = ['rebond', 'chevauchee', 'panier', 'stand', 'palmas']
export const ENIGMES = ['cadenas', 'mosaique', 'canaux', 'azulejos', 'cloches']
export const PAR_ETAPE = 4

// Adresse et énigme alternent, et un jeu ne revient jamais avant que deux autres du même genre soient passés.
export function prochaineEpreuve(h: Hasard, n: number, derniers: string[]): string {
  const famille = n % 2 === 0 ? ARCADES : ENIGMES
  const recents = derniers.filter((d) => famille.includes(d)).slice(-2)
  return choisir(h, famille.filter((j) => !recents.includes(j)))
}
