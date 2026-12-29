import type { Hasard } from '../logique/hasard'
import { TRACES } from '../symboles'
import type { Symbole } from '../contenu/portes'

export interface Bilan { reussi: boolean; lignes?: [string, string | number][] }
export interface Ctx<S> {
  racine: HTMLElement
  etat: S
  niveau: number
  sauver(): void
  finir(b: Bilan): void
  dire(texte: string, classe?: string): void // petit message au centre
  compteur(score: number, multi?: number): void
}
export interface Instance {
  marche(on: boolean): void
  detruire(): void
  aide?(n: 1 | 2 | 3): string // applique l'aide et renvoie son explication, 3 = solution
  passer?(): void // jeux à plusieurs étapes : Passer et la solution ne concernent que l'étape en cours
}
export interface Jeu<S = any> {
  sorte: 'arcade' | 'enigme'
  creer(h: Hasard, niveau: number): S
  monter(ctx: Ctx<S>): Instance
}

export function el<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, balise: K, classe = '', html = ''): HTMLElementTagNameMap[K] {
  const n = document.createElement(balise)
  if (classe) n.className = classe
  n.innerHTML = html
  parent.append(n)
  return n
}

export const POLICE = '"Avenir Next Condensed", "Futura", "Arial Narrow", sans-serif'
const chemins = Object.fromEntries(Object.entries(TRACES).map(([k, v]) => [k, v.map(([d, c]) => [new Path2D(d), c] as const)])) as Record<Symbole, (readonly [Path2D, string])[]>
export function dessinerSymbole(g: CanvasRenderingContext2D, s: Symbole, x: number, y: number, taille: number, couleur?: string) {
  const k = taille / 24
  g.save(); g.translate(x - 12 * k, y - 12 * k); g.scale(k, k)
  for (const [p, c] of chemins[s]) { g.fillStyle = couleur ?? c; g.fill(p) }
  g.restore()
}

// Surface de jeu : repère logique fixe, mise à l'échelle, boucle qui s'arrête vraiment en pause.
export class Toile {
  readonly canvas: HTMLCanvasElement
  private g: CanvasRenderingContext2D
  private fond = document.createElement('canvas')
  private actif = false
  private avant = 0
  private echelle = 1; private ox = 0; private oy = 0
  private obs: ResizeObserver
  private textes: { x: number; y: number; t: number; s: string; c: string }[] = []
  private miettes: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = []

  constructor(
    parent: HTMLElement, readonly L: number, readonly H: number,
    private o: { fond(g: CanvasRenderingContext2D): void; dessiner(g: CanvasRenderingContext2D): void; avancer(dt: number): void; bord: string },
  ) {
    const boite = el(parent, 'div', 'toile')
    this.canvas = el(boite, 'canvas')
    this.g = this.canvas.getContext('2d', { alpha: false })!
    this.obs = new ResizeObserver(() => this.dimensionner())
    this.obs.observe(boite)
    this.dimensionner()
  }
  private dimensionner() {
    const r = this.canvas.parentElement!.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2)
    if (!r.width || !r.height) return
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr)
    this.echelle = Math.min(r.width / this.L, r.height / this.H)
    this.ox = (r.width - this.L * this.echelle) / 2; this.oy = (r.height - this.H * this.echelle) / 2
    this.fond.width = this.canvas.width; this.fond.height = this.canvas.height
    const f = this.fond.getContext('2d')!
    f.fillStyle = this.o.bord; f.fillRect(0, 0, this.fond.width, this.fond.height)
    f.setTransform(this.echelle * dpr, 0, 0, this.echelle * dpr, this.ox * dpr, this.oy * dpr)
    this.o.fond(f)
    this.peindre()
  }
  point(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect()
    return { x: (e.clientX - r.left - this.ox) / this.echelle, y: (e.clientY - r.top - this.oy) / this.echelle }
  }
  texte(x: number, y: number, s: string, c = '#FFFFFF') { this.textes.push({ x, y, t: 0.75, s, c }) }
  eclats(x: number, y: number, couleurs: string[], n = 10) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, v = 90 + (i % 3) * 45
      this.miettes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0.5, c: couleurs[i % couleurs.length] })
    }
  }
  peindre(dt = 0) {
    const g = this.g, dpr = Math.min(devicePixelRatio || 1, 2)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.drawImage(this.fond, 0, 0)
    g.setTransform(this.echelle * dpr, 0, 0, this.echelle * dpr, this.ox * dpr, this.oy * dpr)
    this.o.dessiner(g)
    this.miettes = this.miettes.filter((m) => (m.t -= dt) > 0)
    for (const m of this.miettes) { m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 380 * dt; g.globalAlpha = Math.min(1, m.t * 4); g.fillStyle = m.c; g.fillRect(m.x - 3.5, m.y - 3.5, 7, 7) }
    this.textes = this.textes.filter((t) => (t.t -= dt) > 0)
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#17386B'
    for (const t of this.textes) {
      t.y -= 55 * dt
      g.globalAlpha = Math.min(1, t.t * 4); g.font = `800 27px ${POLICE}`
      g.strokeText(t.s, t.x, t.y); g.fillStyle = t.c; g.fillText(t.s, t.x, t.y)
    }
    g.globalAlpha = 1
  }
  marche(on: boolean) {
    if (on === this.actif) return
    this.actif = on
    this.avant = 0
    if (on) requestAnimationFrame(this.image)
  }
  private image = (ts: number) => {
    if (!this.actif) return
    const dt = Math.min(0.04, this.avant ? (ts - this.avant) / 1000 : 1 / 60)
    this.avant = ts
    this.o.avancer(dt)
    this.peindre(dt)
    if (this.actif) requestAnimationFrame(this.image)
  }
  detruire() { this.actif = false; this.obs.disconnect() }
}
export const cercle = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
export function cielAffiche(g: CanvasRenderingContext2D, L: number, H: number, couleurs: string[]) {
  couleurs.forEach((c, i) => { g.fillStyle = c; g.fillRect(-200, (H * i) / couleurs.length - 1, L + 400, H) })
}
// Sauvegarde régulière pendant un jeu d'arcade, sans écrire à chaque image.
export function chaqueSeconde(f: () => void) { let t = 0; return (dt: number) => { if ((t += dt) >= 1) { t = 0; f() } } }
