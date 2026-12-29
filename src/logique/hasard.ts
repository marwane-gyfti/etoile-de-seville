// Hasard reproductible : l'état tient dans un entier, donc il se sauvegarde.
export interface Hasard { graine: number }

export function tirer(h: Hasard): number {
  h.graine = (h.graine + 0x6d2b79f5) | 0
  let t = h.graine
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const entier = (h: Hasard, min: number, max: number) => min + Math.floor(tirer(h) * (max - min + 1))
export const choisir = <T>(h: Hasard, liste: readonly T[]): T => liste[entier(h, 0, liste.length - 1)]
export function melanger<T>(h: Hasard, liste: readonly T[]): T[] {
  const r = [...liste]
  for (let i = r.length - 1; i > 0; i--) {
    const j = entier(h, 0, i)
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
