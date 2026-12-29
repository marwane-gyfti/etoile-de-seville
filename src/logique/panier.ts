// Le Panier : deux fruits identiques qui se touchent en font un plus gros. Petit moteur physique à pas fixe.
import { entier, tirer, type Hasard } from './hasard'

export interface Fruit { r: number; x: number; y: number; px: number; py: number }
export interface Panier {
  hasard: Hasard; niveau: number; fruits: Fruit[]; main: number; suivant: number; x: number; attente: number
  but: number; score: number; plusGros: number; deborde: number; reste: number; menages: number
}
export const RAYONS = [15, 21, 28, 35, 44, 54, 66, 80]
export const BAC = { gauche: 22, droite: 368, fond: 600, ligne: 170 }
export const PAS = 1 / 120
const GRAVITE = 1500

export function creerPanier(h: Hasard, niveau: number): Panier {
  const hasard = { graine: entier(h, 1, 2 ** 30) }
  const but = niveau <= 2 ? 4 : niveau <= 6 ? 5 : 6
  return { hasard, niveau, fruits: [], main: 0, suivant: 1, x: 195, attente: 0, but, score: 0, plusGros: 0, deborde: 0, reste: 0, menages: 0 }
}
const borner = (x: number, r: number) => Math.max(BAC.gauche + RAYONS[r], Math.min(BAC.droite - RAYONS[r], x))
export const viser = (p: Panier, x: number) => { p.x = borner(x, p.main) }
export function lacher(p: Panier): boolean {
  if (p.attente > 0) return false
  const y = BAC.ligne - 60, x = borner(p.x, p.main) + (tirer(p.hasard) - 0.5)
  p.fruits.push({ r: p.main, x, y, px: x, py: y - 2 })
  p.main = p.suivant
  p.suivant = Math.min(3, Math.floor(tirer(p.hasard) ** 1.6 * 4))
  p.x = borner(p.x, p.main)
  p.attente = 0.45
  return true
}
export type EvPanier = { type: 'fusion'; r: number; x: number; y: number } | { type: 'menage' } | { type: 'but' }

export function avancerPanier(p: Panier, dt: number): EvPanier[] {
  const ev: EvPanier[] = []
  p.attente = Math.max(0, p.attente - dt)
  p.reste = Math.min(p.reste + dt, 0.05)
  while (p.reste >= PAS) { p.reste -= PAS; pas(p, ev) }
  const trop = p.fruits.some((f) => f.y - RAYONS[f.r] < BAC.ligne && Math.abs(f.y - f.py) < 0.35)
  p.deborde = trop ? p.deborde + dt : Math.max(0, p.deborde - 2 * dt)
  if (p.deborde > 1.6) {
    // Jamais d'échec : le marchand retire les petits fruits et on continue.
    const tailles = [...new Set(p.fruits.map((f) => f.r))].sort((a, b) => a - b)
    const seuil = Math.max(1, tailles[Math.min(1, tailles.length - 1)])
    p.fruits = p.fruits.filter((f) => f.r > seuil)
    p.deborde = 0
    p.menages++
    ev.push({ type: 'menage' })
  }
  return ev
}
function pas(p: Panier, ev: EvPanier[]) {
  const F = p.fruits
  for (const f of F) {
    const vx = (f.x - f.px) * 0.995, vy = (f.y - f.py) * 0.998
    f.px = f.x; f.py = f.y
    f.x += Math.max(-9, Math.min(9, vx)); f.y += Math.max(-9, Math.min(9, vy)) + GRAVITE * PAS * PAS
  }
  for (let tour = 0; tour < 6; tour++) {
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j], R = RAYONS[a.r] + RAYONS[b.r]
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy
      if (d2 >= R * R) continue
      if (a.r === b.r && a.r < RAYONS.length - 1) {
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, r = a.r + 1
        F.splice(j, 1); F.splice(i, 1)
        F.push({ r, x, y, px: x, py: y })
        p.score += 2 ** r
        ev.push({ type: 'fusion', r, x, y })
        if (r > p.plusGros) { p.plusGros = r; if (r === p.but) ev.push({ type: 'but' }) }
        i--
        break
      }
      const d = Math.sqrt(d2) || 0.01, ma = RAYONS[a.r] ** 2, mb = RAYONS[b.r] ** 2, e = ((R - d) / d) * 0.9
      const ka = (mb / (ma + mb)) * e, kb = (ma / (ma + mb)) * e
      a.x -= dx * ka; a.y -= dy * ka; b.x += dx * kb; b.y += dy * kb
      // Frottement : amortit le glissement entre fruits en contact.
      const gx = (b.x - b.px - (a.x - a.px)) * 0.02, gy = (b.y - b.py - (a.y - a.py)) * 0.02
      a.px -= gx; a.py -= gy; b.px += gx; b.py += gy
    }
    for (const f of F) {
      const r = RAYONS[f.r]
      if (f.x < BAC.gauche + r) f.x = BAC.gauche + r
      if (f.x > BAC.droite - r) f.x = BAC.droite - r
      if (f.y > BAC.fond - r) { f.y = BAC.fond - r; f.px += (f.x - f.px) * 0.06 }
    }
  }
  // Dissipe l'énergie créée par les corrections de position.
  for (const f of F) { const vy = f.y - f.py; if (vy < -1.2) f.py = f.y + 1.2 }
}
