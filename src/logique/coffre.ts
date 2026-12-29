// Un coffret : des étapes à faire dans un ordre souple, un sac d'objets, et la mémoire de chaque mécanisme.
import { REGLES, type Meca } from './mecanismes'

export type Face = 'avant' | 'droite' | 'arriere' | 'gauche' | 'dessus'
interface Place { id: string; face: Face; x: number; y: number; c: number; si?: string[] } // carré de côté c sur la face
export type Etape = Place & { aides: [string, string, string] } & (
  | { type: 'meca'; titre: string; texte: string; m: Meca; donne?: string }
  | { type: 'poser'; besoin: string; texte: string; pour?: string } // pour : le mécanisme que l'objet complète
)
export interface Indice extends Place { titre: string; texte: string; lentille?: string }
export interface Lieu {
  id: string; nom: string; epoque: string; objet: string; taille: [l: number, h: number, p: number]
  intro: string; fin: string
  etapes: Etape[]; indices: Indice[]
  vrai: { titre: string; texte: string; etiquette: 'Attesté' | 'Légende' | 'Discuté'; detail?: string }[]
}
export interface Coffre { lieu: string; faits: string[]; sac: string[]; mecas: Record<string, any>; yaw: number; haut: boolean; loupe: boolean }

export const creerCoffre = (l: Lieu, loupe: boolean): Coffre => ({ lieu: l.id, faits: [], sac: loupe ? ['lentille'] : [], mecas: {}, yaw: 0, haut: false, loupe: false })
// Un butin sorti d'un tiroir ouvert, pas encore ramassé.
export const butin = (e: Etape) => (e.type === 'meca' && e.donne ? `${e.id}*` : '')
export const fait = (c: Coffre, id: string) => c.faits.includes(id)
export const accessible = (c: Coffre, p: { si?: string[] }) => (p.si ?? []).every((x) => fait(c, x))
export const visible = (c: Coffre, l: Lieu, e: Etape) =>
  accessible(c, e) && !(e.type === 'poser' && fait(c, e.id) && e.pour) && !l.etapes.some((x) => x.type === 'poser' && x.pour === e.id && !fait(c, x.id))
export const etatMeca = (c: Coffre, e: Etape) => (e.type === 'meca' ? (c.mecas[e.id] ??= REGLES[e.m.t].depart(e.m)) : null)
export const termine = (c: Coffre, l: Lieu) => l.etapes.every((e) => fait(c, e.id))

export function resoudre(c: Coffre, e: Etape) {
  if (!fait(c, e.id)) c.faits.push(e.id)
}
export function ramasser(c: Coffre, e: Etape): string | null {
  const b = butin(e)
  if (!b || !fait(c, e.id) || fait(c, b)) return null
  c.faits.push(b)
  c.sac.push((e as { donne: string }).donne)
  return c.sac.at(-1)!
}
export function poser(c: Coffre, e: Etape, objet: string): boolean {
  if (e.type !== 'poser' || e.besoin !== objet || !c.sac.includes(objet) || fait(c, e.id)) return false
  c.sac.splice(c.sac.indexOf(objet), 1)
  resoudre(c, e)
  return true
}
// Ce qu'il y a à faire maintenant. Un butin oublié passe avant tout.
export function prochaine(c: Coffre, l: Lieu): { e: Etape; ramasser: boolean } | null {
  const oubli = l.etapes.find((e) => butin(e) && fait(c, e.id) && !fait(c, butin(e)))
  if (oubli) return { e: oubli, ramasser: true }
  const e = l.etapes.find((x) => !fait(c, x.id) && visible(c, l, x) && (x.type !== 'poser' || c.sac.includes(x.besoin)))
  return e ? { e, ramasser: false } : null
}
// Fait l'étape à la place du joueur : troisième aide, ou Passer.
export function accomplir(c: Coffre, n: { e: Etape; ramasser: boolean }) {
  if (n.ramasser) return void ramasser(c, n.e)
  if (n.e.type === 'poser') return void poser(c, n.e, n.e.besoin)
  c.mecas[n.e.id] = REGLES[n.e.m.t].solution(n.e.m)
  resoudre(c, n.e)
}
