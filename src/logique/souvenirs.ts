// Portes Souvenir : seulement sur des pages lues. Une bonne réponse espace la question, une erreur la rapproche.
import { CARNET } from '../contenu/carnet'

export type Souvenirs = Record<string, { attente: number; boite: number }> // clé : numéro de page, attente en portes
export const lirePage = (s: Souvenirs, page: number) => { s[page] ??= { attente: 3, boite: 0 } }

// À appeler une fois par nouvelle porte. Renvoie la page à redemander, s'il y en a une.
export function souvenirDu(s: Souvenirs, permis: boolean): number | null {
  const pages = Object.keys(s).map(Number).filter((p) => CARNET[p - 1])
  for (const p of pages) s[p].attente--
  if (!permis) return null
  const dus = pages.filter((p) => s[p].attente <= 0).sort((a, b) => s[a].attente - s[b].attente)
  return dus[0] ?? null
}
export function noterSouvenir(s: Souvenirs, page: number, juste: boolean) {
  const x = s[page]
  if (!x) return
  x.boite = juste ? Math.min(5, x.boite + 1) : 0
  x.attente = juste ? 6 * 2 ** x.boite : 4
}
