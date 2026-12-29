// Le Rebond : une orange rebondit et nettoie un mur d'azulejos.
import { entier, tirer, type Hasard } from './hasard'

export interface Balle { x: number; y: number; vx: number; vy: number }
export interface Rebond {
  hasard: Hasard; niveau: number; colonnes: number; lignes: number; briques: number[] // coups restants
  motif: number; balles: Balle[]; x: number; bonus: { x: number; y: number }[]; attente: number; t: number
  sec: number // temps écoulé depuis le dernier carreau touché
  score: number; serie: number; meilleure: number; perdues: number
}
export const L = 390
export const HAUT = 24, BRIQUE_H = 36, MARGE = 9
export const Y_PLANCHE = 560
export const R = 11
export const largeur = (n: number) => 112 - n * 4
const vitesse = (r: Rebond) => 300 + r.niveau * 14 + Math.min(70, r.t)

export function creerRebond(h: Hasard, niveau: number): Rebond {
  const lignes = Math.min(8, 5 + Math.floor(niveau / 3)), colonnes = 7
  const briques = Array.from({ length: lignes * colonnes }, (_, i) => (niveau >= 3 && Math.floor(i / colonnes) < Math.min(3, niveau / 3) ? 2 : 1))
  return {
    hasard: { graine: entier(h, 1, 2 ** 30) }, niveau, colonnes, lignes, briques, motif: entier(h, 0, 5), balles: [], x: L / 2, bonus: [], attente: 0.8, t: 0, sec: 0,
    score: 0, serie: 0, meilleure: 0, perdues: 0,
  }
}
export type EvRebond = { type: 'brique'; i: number; fin: boolean } | { type: 'perdue' } | { type: 'bonus' } | { type: 'planche' } | { type: 'fini' }

function orienter(b: Balle, v: number) {
  const n = Math.hypot(b.vx, b.vy) || 1
  b.vx = (b.vx / n) * v; b.vy = (b.vy / n) * v
  // Jamais presque à l'horizontale : la partie traînerait.
  if (Math.abs(b.vy) < 0.38 * v) { b.vy = (b.vy < 0 ? -1 : 1) * 0.38 * v; b.vx = Math.sign(b.vx || 1) * 0.925 * v }
}
export function avancerRebond(r: Rebond, dt: number): EvRebond[] {
  const ev: EvRebond[] = []
  r.t += dt
  r.sec += dt
  const pas = Math.ceil(dt / 0.004)
  for (let k = 0; k < pas; k++) bouger(r, dt / pas, ev)
  if (!r.balles.length) {
    if (r.attente <= 0) r.attente = 0.7
    r.attente -= dt
    if (r.attente <= 0) { r.attente = 0; r.balles.push({ x: r.x, y: Y_PLANCHE - R - 1, vx: (tirer(r.hasard) - 0.5) * 200, vy: -300 }) }
  }
  for (const b of [...r.bonus]) {
    b.y += 130 * dt
    if (b.y > Y_PLANCHE - 12 && b.y < Y_PLANCHE + 20 && Math.abs(b.x - r.x) < largeur(r.niveau) / 2 + 14) {
      r.bonus.splice(r.bonus.indexOf(b), 1)
      const m = r.balles[0] ?? { x: r.x, y: Y_PLANCHE - 20, vx: 80, vy: -300 }
      if (r.balles.length < 4) r.balles.push({ ...m, vx: -m.vx + 40, vy: -Math.abs(m.vy) })
      ev.push({ type: 'bonus' })
    } else if (b.y > 640) r.bonus.splice(r.bonus.indexOf(b), 1)
  }
  // Les deux derniers carreaux se nettoient seuls, pour ne pas finir sur une attente.
  if (r.briques.filter((b) => b > 0).length <= 2) { r.briques.fill(0); ev.push({ type: 'fini' }) }
  return ev
}
function bouger(r: Rebond, dt: number, ev: EvRebond[]) {
  const v = vitesse(r), lb = (L - 2 * MARGE) / r.colonnes, demi = largeur(r.niveau) / 2
  for (const b of [...r.balles]) {
    orienter(b, v)
    b.x += b.vx * dt; b.y += b.vy * dt
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) }
    if (b.x > L - R) { b.x = L - R; b.vx = -Math.abs(b.vx) }
    if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) }
    if (b.vy > 0 && b.y > Y_PLANCHE - R && b.y < Y_PLANCHE + 14 && Math.abs(b.x - r.x) < demi + R * 0.8) {
      const a = Math.max(-1, Math.min(1, (b.x - r.x) / demi)) * 1.05
      b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; b.y = Y_PLANCHE - R
      // Si la partie traîne, la planche renvoie droit vers un carreau restant.
      const reste = r.briques.flatMap((k, i) => (k > 0 ? [i] : []))
      if (r.sec > 5 && reste.length) {
        const i = reste[Math.floor(tirer(r.hasard) * reste.length)]
        b.vx = MARGE + ((i % r.colonnes) + 0.5) * lb - b.x
        b.vy = HAUT + (Math.floor(i / r.colonnes) + 0.5) * BRIQUE_H - b.y
      }
      ev.push({ type: 'planche' })
    }
    if (b.y > 650) {
      r.balles.splice(r.balles.indexOf(b), 1)
      if (!r.balles.length) { r.serie = 0; r.perdues++; ev.push({ type: 'perdue' }) }
      continue
    }
    const c0 = Math.floor((b.x - MARGE) / lb), l0 = Math.floor((b.y - HAUT) / BRIQUE_H)
    for (let l = Math.max(0, l0 - 1); l <= Math.min(r.lignes - 1, l0 + 1); l++) for (let c = Math.max(0, c0 - 1); c <= Math.min(r.colonnes - 1, c0 + 1); c++) {
      const i = l * r.colonnes + c
      if (r.briques[i] <= 0) continue
      const x1 = MARGE + c * lb, y1 = HAUT + l * BRIQUE_H
      const px = Math.max(x1, Math.min(x1 + lb, b.x)), py = Math.max(y1, Math.min(y1 + BRIQUE_H, b.y))
      const dx = b.x - px, dy = b.y - py
      if (dx * dx + dy * dy >= R * R) continue
      if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx) * Math.abs(b.vx)
      else b.vy = (Math.sign(dy) || -Math.sign(b.vy)) * Math.abs(b.vy)
      b.x += Math.sign(dx) * 0.5; b.y += Math.sign(dy) * 0.5
      r.briques[i]--
      r.sec = 0
      r.serie++
      r.meilleure = Math.max(r.meilleure, r.serie)
      r.score += 2 * Math.min(10, 1 + Math.floor(r.serie / 6))
      const fin = r.briques[i] === 0
      if (fin && tirer(r.hasard) < 0.13) r.bonus.push({ x: x1 + lb / 2, y: y1 + BRIQUE_H / 2 })
      ev.push({ type: 'brique', i, fin })
      return
    }
  }
}
