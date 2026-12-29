// Dessin de la chevauchée. L'horizon ne bouge jamais, aucune secousse, aucun flash.
import { DUREE_ACTION, VUE, type Course, type Element } from './logique/course'
import type { Symbole } from './contenu/portes'
import { TRACES } from './symboles'

interface Palette { ciel: string[]; soleil: string; loin: string; pres: string; bas: [string, string]; piste: [string, string]; ligne: string }
const CLAIR = { piste: ['#E9BE6C', '#E5B862'] as [string, string], ligne: '#FBF3E2' }
const PALETTES: Palette[] = [
  { ...CLAIR, ciel: ['#17386B', '#2A5C9A', '#5E93BF', '#A9C6CC', '#F0DDB0', '#F6C878'], soleil: '#FFF1CC', loin: '#C58F5A', pres: '#8A4F33', bas: ['#6E8B47', '#67833F'] },
  { ...CLAIR, ciel: ['#17386B', '#1C6E8C', '#4AA0AC', '#97CBC0', '#E3E4BE', '#F7D794'], soleil: '#FFF6DA', loin: '#B5694A', pres: '#5F3A35', bas: ['#5C8A5E', '#558257'] },
  { ciel: ['#17386B', '#4A5C9C', '#8D7FB4', '#D59FA9', '#F3C6A2', '#FBE0B0'], soleil: '#FFF3D6', loin: '#B77A74', pres: '#6A4152', bas: ['#7E8F55', '#76874E'], piste: ['#EBC58A', '#E6BF82'], ligne: '#FFF8EA' },
  { ciel: ['#17386B', '#25679F', '#55A0CB', '#9CCBDB', '#DCE8D0', '#F4E3A6'], soleil: '#FFFBE8', loin: '#8FA36A', pres: '#4E6B3C', bas: ['#A9A04C', '#A19844'], piste: ['#E6C48B', '#E1BE83'], ligne: '#FFF8EA' },
  { ciel: ['#12305F', '#2B3F7A', '#7A4A78', '#C75F4C', '#EE8F3E', '#FBC25A'], soleil: '#FFE7A8', loin: '#8A3F43', pres: '#47243A', bas: ['#5E6B3E', '#576438'], piste: ['#E0A459', '#DB9E52'], ligne: '#FCE9C8' },
]
const SOIR: Palette = {
  ciel: ['#0F1E3D', '#1D2F5E', '#4B3F78', '#94507A', '#DB7052', '#F6A94F'], soleil: '#FFD98A',
  loin: '#6B3558', pres: '#33234A', bas: ['#3B5140', '#374C3B'], piste: ['#D79A54', '#D2944D'], ligne: '#FCE9C8',
}
const paletteDe = (c: Course) => (c.mode === 'galop' ? SOIR : PALETTES[c.decor?.palette ?? 0])
const POLICE = '"Avenir Next Condensed", "Futura", "Arial Narrow", sans-serif'
const chemins = Object.fromEntries(
  Object.entries(TRACES).map(([k, v]) => [k, v.map(([d, c]) => [new Path2D(d), c] as const)]),
) as Record<Symbole, (readonly [Path2D, string])[]>

interface Eclat { x: number; y: number; vx: number; vy: number; t: number; c: string; texte?: string }

export class Rendu {
  private ctx: CanvasRenderingContext2D
  private fond = document.createElement('canvas')
  private calque = document.createElement('canvas')
  private L = 0; private H = 0; private dpr = 1
  private horizon = 0; private sol = 0; private U = 0 // U = largeur d'un couloir au niveau du cheval
  private cleFond = ''
  private eclats: Eclat[] = []

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
  }

  dimensionner() {
    const r = this.canvas.getBoundingClientRect()
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.L = r.width; this.H = r.height
    this.canvas.width = Math.round(r.width * this.dpr)
    this.canvas.height = Math.round(r.height * this.dpr)
    this.calque.width = this.canvas.width; this.calque.height = this.canvas.height
    this.horizon = this.H * 0.43
    this.sol = this.H * 0.85
    this.U = Math.min(this.L * 0.29, 150)
    this.cleFond = ''
  }

  // z = distance devant le cheval. Renvoie l'échelle, la position à l'écran s'en déduit.
  private s(z: number) { return 7 / (z + 7) }
  private y(s: number) { return this.horizon + (this.sol - this.horizon) * s }
  private x(voie: number, s: number) { return this.L / 2 + (voie - 1) * this.U * s }

  gain(texte: string, voie: number) {
    this.eclats.push({ x: this.x(voie, 1), y: this.sol - this.U * 1.5, vx: 0, vy: -70, t: 0.7, c: '#FFFFFF', texte })
  }
  fete(voie: number) {
    const couleurs = ['#E8641B', '#FBF3E2', '#1746A2', '#F2B632']
    for (let i = 0; i < 16; i++) {
      const a = Math.PI + (i / 15) * Math.PI
      this.eclats.push({ x: this.x(voie, 1), y: this.sol - this.U * 0.9, vx: Math.cos(a) * 170, vy: Math.sin(a) * 200, t: 0.8, c: couleurs[i % 4] })
    }
  }
  vider() { this.eclats = [] }

  dessiner(c: Course, dt = 0) {
    const g = this.ctx, p = paletteDe(c), cle = c.mode + JSON.stringify(c.decor)
    if (this.cleFond !== cle) { this.cleFond = cle; this.peindreFond(p, c.decor?.silhouette ?? 0) }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.drawImage(this.fond, 0, 0)
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    this.terrain(c.d, p)

    const objets: [number, () => void][] = []
    for (let i = Math.floor(c.d / 8); i * 8 < c.d + VUE; i++) {
      const z = i * 8 - c.d
      if (z < -3.5) continue
      objets.push([z, () => { this.arbre(-0.95, z, i % 4 === 0); this.arbre(2.95, z, i % 4 === 2) }])
    }
    for (const e of c.elements) {
      const z = e.d - c.d
      if (z < VUE && z > -3.5) objets.push([z, () => this.element(e, z)])
    }
    const zp = c.dPorte - c.d
    if (c.porte && zp < VUE) objets.push([zp, () => this.porte(c, zp)])
    objets.push([-0.01, () => (c.protege > 0 ? this.chevalTransparent(c) : this.cheval(c, this.ctx))])
    objets.sort((a, b) => b[0] - a[0]).forEach(([, f]) => f())
    this.dessinerEclats(dt)
  }

  private peindreFond(p: Palette, silhouette: number) {
    const { L, horizon: h } = this
    this.fond.width = this.canvas.width; this.fond.height = this.canvas.height
    const g = this.fond.getContext('2d')!
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    // Ciel en aplats, comme une affiche lithographiée.
    const bandes = [0, 0.4, 0.58, 0.72, 0.83, 0.92]
    p.ciel.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, h * bandes[i], L, h - h * bandes[i] + 1) })
    g.fillStyle = p.soleil
    g.beginPath(); g.arc(L * 0.7, h - 26, 34, 0, 7); g.fill()
    g.fillStyle = p.loin
    ;[this.place, this.fleuve, this.clocher, this.collines][silhouette].call(this, g, p, L, h)
    // Cyprès, palmiers et haies au premier plan.
    g.fillStyle = p.pres
    g.fillRect(0, h - 7, L, 8)
    for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * L) / 25, h - 5, 6 + ((i * 7) % 5), Math.PI, 0); g.fill() }
    for (const [x, t] of [[0.06, 34], [0.32, 26], [0.58, 30], [0.83, 38]]) {
      g.beginPath(); g.ellipse(L * x, h - t * 0.55, 5, t * 0.6, 0, 0, 7); g.fill()
    }
    g.strokeStyle = p.pres; g.lineCap = 'round'
    for (const [x, t] of [[0.12, 58], [0.76, 50]]) {
      const px = L * x, py = h - t
      g.lineWidth = 3; g.beginPath(); g.moveTo(px, h); g.quadraticCurveTo(px + 3, h - t / 2, px, py); g.stroke()
      g.lineWidth = 2.5
      for (const [dx, dy] of [[-15, 5], [-12, -5], [-4, -10], [5, -10], [13, -4], [15, 6]]) {
        g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + dx * 0.6, py + dy - 5, px + dx, py + dy + 4); g.stroke()
      }
    }
  }

  private place(g: CanvasRenderingContext2D, p: Palette, L: number, h: number) {
    // Galerie en arc de cercle de la place, puis ses deux tours.
    g.fillStyle = p.loin
    g.fillRect(0, h - 26, L, 27)
    g.fillRect(0, h - 31, L, 3)
    g.fillStyle = p.ciel[4]
    for (let x = 7; x < L; x += 15) { g.beginPath(); g.arc(x, h - 13, 4.5, Math.PI, 0); g.lineTo(x + 4.5, h); g.lineTo(x - 4.5, h); g.fill() }
    g.fillStyle = p.loin
    for (const x of [L * 0.2, L * 0.93]) {
      g.fillRect(x - 9, h - 78, 18, 78); g.fillRect(x - 11, h - 80, 22, 4); g.fillRect(x - 6, h - 94, 12, 15)
      g.beginPath(); g.moveTo(x - 7, h - 94); g.lineTo(x, h - 118); g.lineTo(x + 7, h - 94); g.fill()
    }
    // La Giralda, au loin.
    const gx = L * 0.45
    g.fillRect(gx - 8, h - 72, 16, 72); g.fillRect(gx - 6, h - 86, 12, 14); g.fillRect(gx - 4, h - 95, 8, 10)
    g.beginPath(); g.moveTo(gx - 4, h - 95); g.lineTo(gx, h - 104); g.lineTo(gx + 4, h - 95); g.fill()
    g.fillRect(gx - 0.8, h - 111, 1.6, 9)
  }
  // Les quais, un pont à trois arches et la tour à douze pans.
  private fleuve(g: CanvasRenderingContext2D, p: Palette, L: number, h: number) {
    g.fillRect(0, h - 20, L, 21)
    for (let i = 0; i < 12; i++) { const l = 22 + ((i * 13) % 17), t = 26 + ((i * 29) % 22); g.fillRect(i * (L / 11) - 10, h - t, l, t) }
    const x = L * 0.27
    g.fillRect(x - 19, h - 62, 38, 62); g.fillRect(x - 22, h - 66, 44, 6); g.fillRect(x - 10, h - 86, 20, 22); g.fillRect(x - 5, h - 97, 10, 12)
    for (let i = -2; i <= 2; i++) g.fillRect(x + i * 9 - 2.5, h - 71, 5, 6)
    g.fillStyle = '#4C8FA8'; g.fillRect(0, h - 11, L, 12)
    g.fillStyle = p.loin; g.fillRect(L * 0.48, h - 26, L * 0.5, 7)
    for (const k of [0.5, 0.64, 0.78, 0.92]) g.fillRect(L * k, h - 24, 7, 24)
    g.strokeStyle = p.loin; g.lineWidth = 3
    for (const k of [0.57, 0.71, 0.85]) { g.beginPath(); g.arc(L * k + 3, h - 6, L * 0.062, Math.PI, 0); g.stroke() }
  }
  // Une ville blanche autour de son clocher.
  private clocher(g: CanvasRenderingContext2D, p: Palette, L: number, h: number) {
    const x = L * 0.5
    g.fillRect(x - 13, h - 96, 26, 96); g.fillRect(x - 16, h - 98, 32, 4); g.fillRect(x - 10, h - 116, 20, 19); g.fillRect(x - 6, h - 128, 12, 12)
    g.beginPath(); g.moveTo(x - 6, h - 128); g.lineTo(x, h - 142); g.lineTo(x + 6, h - 128); g.fill()
    g.fillStyle = p.ciel[4]; for (const y of [88, 66, 44]) for (const d of [-5, 5]) { g.beginPath(); g.arc(x + d, h - y, 2.6, Math.PI, 0); g.lineTo(x + d + 2.6, h - y + 7); g.lineTo(x + d - 2.6, h - y + 7); g.fill() }
    for (let i = 0; i < 15; i++) {
      const l = L / 13, t = 20 + ((i * 31) % 24), a = i * (L / 14) - 14
      g.fillStyle = i % 3 ? '#F3E8D2' : '#E2D2B4'; g.fillRect(a, h - t, l, t)
      g.fillStyle = p.loin; g.fillRect(a - 1, h - t - 4, l + 2, 5)
      g.fillStyle = p.pres; g.fillRect(a + l * 0.3, h - t + 7, 4, 6); g.fillRect(a + l * 0.62, h - t + 7, 4, 6)
    }
  }
  // Collines plantées d'oliviers, un village blanc au loin.
  private collines(g: CanvasRenderingContext2D, p: Palette, L: number, h: number) {
    g.globalAlpha = 0.55
    g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(L * 0.2, h - 88, L * 0.48, h - 34); g.quadraticCurveTo(L * 0.78, h - 104, L, h - 48); g.lineTo(L, h); g.fill()
    g.globalAlpha = 1
    g.beginPath(); g.moveTo(0, h - 26); g.quadraticCurveTo(L * 0.3, h - 58, L * 0.62, h - 20); g.quadraticCurveTo(L * 0.84, h - 50, L, h - 24); g.lineTo(L, h); g.lineTo(0, h); g.fill()
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#EFE3CB'; g.fillRect(L * 0.2 + i * 9, h - 50 - ((i * 7) % 11), 10, 14) }
    g.fillStyle = '#FFFFFF'; g.fillRect(L * 0.27, h - 72, 7, 20)
    g.fillStyle = p.pres
    for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 53) % L, h - 11 - ((i * 7) % 20), 3.6, 0, 7); g.fill() }
  }

  private quad(couleur: string, a1: number, a2: number, s1: number, s2: number) {
    const g = this.ctx, y1 = this.y(s1), y2 = this.y(s2)
    g.fillStyle = couleur
    g.beginPath()
    g.moveTo(this.x(a1, s1), y1); g.lineTo(this.x(a2, s1), y1)
    g.lineTo(this.x(a2, s2), y2); g.lineTo(this.x(a1, s2), y2)
    g.fill()
  }

  private terrain(d: number, p: Palette) {
    const g = this.ctx
    g.fillStyle = p.bas[0]; g.fillRect(0, this.horizon, this.L, this.H)
    this.quad(p.piste[0], -0.62, 2.62, this.s(400), 2.4)
    const PAS = 5
    for (let i = Math.floor((d - 5) / PAS); i * PAS < d + VUE; i++) {
      const s1 = this.s(Math.max(-4, i * PAS - d)), s2 = this.s(Math.max(-4, (i + 1) * PAS - d))
      if (i % 2 === 0) {
        g.fillStyle = p.bas[1]; g.fillRect(0, this.y(s2), this.L, this.y(s1) - this.y(s2))
        this.quad(p.piste[1], -0.62, 2.62, s2, s1)
        for (const l of [0.5, 1.5]) this.quad(p.ligne, l - 0.018, l + 0.018, s2, s1)
      }
      // Bordure de carreaux bleus et blancs.
      const c = i % 2 === 0 ? '#1746A2' : '#FBF3E2'
      this.quad(c, -0.7, -0.6, s2, s1); this.quad(c, 2.6, 2.7, s2, s1)
    }
  }

  private arbre(voie: number, z: number, palmier: boolean) {
    const g = this.ctx, s = this.s(z), u = this.U * s, x = this.x(voie, s), y = this.y(s)
    if (s < 0.09) return
    g.fillStyle = 'rgba(30,30,20,.22)'
    g.beginPath(); g.ellipse(x, y, u * 0.42, u * 0.1, 0, 0, 7); g.fill()
    g.fillStyle = '#5B3A22'
    if (palmier) {
      g.fillRect(x - u * 0.05, y - u * 1.75, u * 0.1, u * 1.75)
      g.strokeStyle = '#2E5B31'; g.lineWidth = u * 0.1; g.lineCap = 'round'
      for (const [dx, dy] of [[-0.6, 0.25], [-0.5, -0.15], [-0.18, -0.4], [0.2, -0.4], [0.5, -0.12], [0.6, 0.28]]) {
        g.beginPath(); g.moveTo(x, y - u * 1.75)
        g.quadraticCurveTo(x + dx * u * 0.6, y - u * (1.95 - dy), x + dx * u, y - u * (1.75 - dy)); g.stroke()
      }
      return
    }
    g.fillRect(x - u * 0.045, y - u * 0.6, u * 0.09, u * 0.6)
    g.fillStyle = '#25502C'
    g.beginPath(); g.arc(x, y - u * 0.88, u * 0.42, 0, 7); g.fill()
    g.fillStyle = '#35693A'
    g.beginPath(); g.arc(x - u * 0.1, y - u * 0.97, u * 0.28, 0, 7); g.fill()
    if (s < 0.15) return
    g.fillStyle = '#F07C1E'
    for (const [dx, dy] of [[-0.22, 0.8], [0.05, 0.72], [0.24, 0.92], [-0.05, 1.05], [0.12, 1.16], [-0.27, 1.05]]) {
      g.beginPath(); g.arc(x + dx * u, y - dy * u, u * 0.055, 0, 7); g.fill()
    }
  }

  private element(e: Element, z: number) {
    const g = this.ctx, s = this.s(z), u = this.U * s, x = this.x(e.voie, s), y = this.y(s)
    const ombre = (l: number) => { g.fillStyle = 'rgba(60,35,10,.28)'; g.beginPath(); g.ellipse(x, y, u * l, u * 0.09, 0, 0, 7); g.fill() }
    const boite = (c: string, dx: number, bas: number, l: number, h: number) => { g.fillStyle = c; g.fillRect(x + (dx - l / 2) * u, y - (bas + h) * u, l * u, h * u) }
    if (z < 0) g.globalAlpha = Math.max(0, 1 + z / 3)
    switch (e.sorte) {
      case 'cageot':
        ombre(0.42)
        for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#F07C1E' : '#E2600F'; g.beginPath(); g.arc(x + (i - 2) * u * 0.14, y - u * 0.36, u * 0.1, 0, 7); g.fill() }
        boite('#6B3F1D', 0, 0, 0.78, 0.34)
        boite('#B0713A', 0, 0.03, 0.74, 0.08); boite('#B0713A', 0, 0.13, 0.74, 0.08); boite('#B0713A', 0, 0.23, 0.74, 0.08)
        break
      case 'carreaux':
        ombre(0.4)
        for (let i = 0; i < 4; i++) {
          boite('#12305F', (i % 2) * 0.05 - 0.02, i * 0.1, 0.7, 0.1)
          boite(i % 2 ? '#FBF3E2' : '#3F77C4', (i % 2) * 0.05 - 0.02, i * 0.1 + 0.015, 0.67, 0.07)
        }
        break
      case 'charrette':
        ombre(0.45)
        boite('#1F4A33', 0, 0.28, 0.82, 0.42); boite('#C8952F', 0, 0.62, 0.86, 0.06); boite('#C8952F', 0, 0.28, 0.86, 0.05)
        g.fillStyle = '#D9A86A'
        for (const dx of [-0.24, 0, 0.24]) { g.beginPath(); g.ellipse(x + dx * u, y - u * 0.76, u * 0.17, u * 0.16, 0, 0, 7); g.fill() }
        for (const dx of [-0.34, 0.34]) {
          g.fillStyle = '#7C1D1D'; g.beginPath(); g.ellipse(x + dx * u, y - u * 0.24, u * 0.11, u * 0.24, 0, 0, 7); g.fill()
          g.fillStyle = '#C8952F'; g.beginPath(); g.ellipse(x + dx * u, y - u * 0.24, u * 0.045, u * 0.09, 0, 0, 7); g.fill()
        }
        break
      case 'guirlande': {
        ombre(0.45)
        boite('#FBF3E2', -0.45, 0, 0.06, 1.35); boite('#FBF3E2', 0.45, 0, 0.06, 1.35)
        boite('#B3202A', -0.45, 1.33, 0.1, 0.07); boite('#B3202A', 0.45, 1.33, 0.1, 0.07)
        const couleurs = ['#B3202A', '#F2B632', '#1746A2', '#FBF3E2', '#B3202A', '#F2B632']
        couleurs.forEach((c, i) => {
          const t = (i + 0.5) / 6, dx = (t - 0.5) * 0.84, haut = 1.24 - 0.16 * Math.sin(t * Math.PI)
          g.fillStyle = c; g.beginPath()
          g.moveTo(x + (dx - 0.075) * u, y - haut * u); g.lineTo(x + (dx + 0.075) * u, y - haut * u); g.lineTo(x + dx * u, y - (haut - 0.27) * u); g.fill()
        })
        break
      }
      case 'orange':
        ombre(0.12)
        g.fillStyle = '#A53E07'; g.beginPath(); g.arc(x, y - u * 0.36, u * 0.165, 0, 7); g.fill()
        g.fillStyle = '#F57F17'; g.beginPath(); g.arc(x, y - u * 0.36, u * 0.135, 0, 7); g.fill()
        g.fillStyle = '#2F7D3B'; g.beginPath(); g.ellipse(x + u * 0.07, y - u * 0.52, u * 0.09, u * 0.04, -0.5, 0, 7); g.fill()
        break
      case 'azulejo': {
        ombre(0.18)
        boite('#12305F', 0, 0.2, 0.44, 0.44); boite('#FBF3E2', 0, 0.225, 0.39, 0.39)
        const cy = y - u * 0.42
        g.fillStyle = '#1746A2'; g.beginPath(); g.moveTo(x, cy - u * 0.17); g.lineTo(x + u * 0.17, cy); g.lineTo(x, cy + u * 0.17); g.lineTo(x - u * 0.17, cy); g.fill()
        g.fillStyle = '#F2B632'; g.beginPath(); g.arc(x, cy, u * 0.07, 0, 7); g.fill()
      }
    }
    g.globalAlpha = 1
  }

  private porte(c: Course, z: number) {
    const g = this.ctx, s = this.s(z), u = this.U * s, y = this.y(s)
    const H = 2.35, R = 0.41, N = 1.35 // hauteur totale, rayon d'arche, naissance de l'arc
    g.globalAlpha = Math.max(0, Math.min(1, (z + 1) / 4)) // s'efface avant de passer au-dessus du joueur
    const X = (v: number) => this.x(v, s)
    g.fillStyle = '#FBF3E2'
    g.beginPath()
    g.rect(X(-0.56), y - H * u, 3.12 * u, H * u)
    for (let v = 0; v < 3; v++) {
      g.moveTo(X(v - R), y + 1); g.lineTo(X(v - R), y - N * u)
      g.arc(X(v), y - N * u, R * u, Math.PI, 0); g.lineTo(X(v + R), y + 1); g.closePath()
    }
    g.fill('evenodd')
    g.fillStyle = '#C8752F'; g.fillRect(X(-0.62), y - (H + 0.1) * u, 3.24 * u, 0.1 * u)
    if (s > 0.12) {
      for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#1746A2' : '#F2B632'; g.fillRect(X(-0.56 + i * 0.12), y - (H - 0.02) * u, 0.121 * u, 0.09 * u) }
      g.fillStyle = '#1746A2'
      for (const v of [-0.5, 0.5, 1.5, 2.5]) for (let i = 0; i < 5; i++) {
        const cx = X(v), cy = y - (0.15 + i * 0.27) * u, r = 0.055 * u
        g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.fill()
      }
    }
    if (s > 0.2 && c.porte) c.porte.choix.forEach((choix, v) => {
      const cy = y - 2.0 * u
      g.fillStyle = '#17386B'; g.fillRect(X(v) - 0.44 * u, cy - 0.17 * u, 0.88 * u, 0.36 * u)
      if (choix.symbole) {
        const k = (0.32 * u) / 24
        g.fillStyle = '#FBF3E2'; g.fillRect(X(v) - 0.2 * u, cy - 0.17 * u, 0.4 * u, 0.36 * u)
        g.save(); g.translate(X(v) - 12 * k, cy + 0.01 * u - 12 * k); g.scale(k, k)
        for (const [chemin, couleur] of chemins[choix.symbole]) { g.fillStyle = couleur; g.fill(chemin) }
        g.restore()
      } else {
        g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'
        g.font = `700 ${(0.27 * u).toFixed(1)}px ${POLICE}`
        g.fillText(choix.texte!, X(v), cy + 0.02 * u, 0.82 * u)
      }
    })
    g.globalAlpha = 1
  }

  // Après un choc : transparence fixe, sans clignoter. Dessiné à part pour que les couches ne se voient pas.
  private chevalTransparent(c: Course) {
    const g = this.calque.getContext('2d')!
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, this.calque.width, this.calque.height)
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    this.cheval(c, g)
    this.ctx.globalAlpha = 0.6
    this.ctx.drawImage(this.calque, 0, 0, this.L, this.H)
    this.ctx.globalAlpha = 1
  }

  private cheval(c: Course, g: CanvasRenderingContext2D) {
    const u = this.U, x = this.x(c.x, 1), phase = c.d * 0.95
    const p = c.action ? 1 - c.tAction / DUREE_ACTION : 0
    const saut = c.action === 'saut' ? Math.sin(p * Math.PI) * 0.62 : 0
    const baisse = c.action === 'baisse' ? Math.min(1, Math.sin(p * Math.PI) * 1.8) : 0
    const bond = Math.abs(Math.sin(phase)) * 0.045
    const penche = (c.voie - c.x) * 0.1
    g.fillStyle = 'rgba(60,35,10,.32)'
    g.beginPath(); g.ellipse(x, this.sol, u * (0.36 - saut * 0.12), u * 0.09, 0, 0, 7); g.fill()
    g.save()
    g.translate(x, this.sol - (saut + bond) * u)
    g.rotate(penche)
    g.scale(u, u)
    g.lineCap = 'round'; g.lineJoin = 'round'
    const trait = (c2: string, l: number, ...pts: number[]) => {
      g.strokeStyle = c2; g.lineWidth = l; g.beginPath(); g.moveTo(pts[0], pts[1])
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
      g.stroke()
    }
    const forme = (c2: string, f: () => void) => { g.fillStyle = c2; g.beginPath(); f(); g.fill() }
    // Jambes : avant au second plan, arrière au premier.
    const leve = (k: number) => (saut ? 0.16 : Math.max(0, Math.sin(phase + k)) * 0.15)
    for (const [dx, k] of [[-0.09, 2.2], [0.09, 5.2]]) trait('#4A220F', 0.07, dx, -0.35, dx, -0.05 - leve(k) * 1.2)
    for (const [dx, k] of [[-0.15, 0], [0.15, 3.14]]) {
      const l = leve(k)
      trait('#7A3A19', 0.095, dx, -0.42, dx * 1.12, -0.2 - l * 0.5, dx, -0.06 - l)
      trait('#1E120B', 0.1, dx, -0.045 - l, dx, -0.03 - l)
    }
    // Encolure et oreilles, visibles quand le cavalier se penche.
    forme('#6A3215', () => g.ellipse(0, -0.86 , 0.1, 0.24, 0, 0, 7))
    forme('#8F4720', () => g.ellipse(0, -0.55, 0.235, 0.27, 0, 0, 7))
    forme('#A85A2B', () => g.ellipse(-0.08, -0.62, 0.1, 0.15, 0.3, 0, 7))
    // Queue.
    const q = Math.sin(phase * 0.5) * 0.07
    forme('#24140C', () => { g.moveTo(-0.045, -0.74); g.quadraticCurveTo(-0.13 + q, -0.4, -0.05 + q * 1.6, -0.14); g.quadraticCurveTo(0.03 + q * 1.6, -0.1, 0.07 + q * 1.4, -0.18); g.quadraticCurveTo(0.11 + q * 0.6, -0.45, 0.045, -0.74) })
    // Cavalier.
    const h = 1 - baisse * 0.62
    trait('#22304F', 0.12, -0.13, -0.78, -0.27, -0.6, -0.25, -0.42); trait('#22304F', 0.12, 0.13, -0.78, 0.27, -0.6, 0.25, -0.42)
    trait('#3A2010', 0.1, -0.25, -0.4, -0.25, -0.34); trait('#3A2010', 0.1, 0.25, -0.4, 0.25, -0.34)
    g.translate(0, -0.74); g.scale(1, h)
    const flotte = Math.sin(phase) * 0.02
    forme('#17386B', () => { g.moveTo(-0.13, -0.42); g.quadraticCurveTo(0, -0.48, 0.13, -0.42); g.lineTo(0.23 + flotte, 0.06); g.quadraticCurveTo(0, 0.13 + flotte, -0.23 + flotte, 0.06) })
    forme('#2C5AA6', () => { g.moveTo(-0.13, -0.42); g.quadraticCurveTo(-0.06, -0.46, 0, -0.45); g.lineTo(-0.04, 0.09); g.lineTo(-0.23 + flotte, 0.06) })
    trait('#D99B3D', 0.03, 0.12, -0.4, -0.14, -0.06)
    forme('#D99B3D', () => g.roundRect(-0.29, -0.1, 0.19, 0.17, 0.03)); forme('#A86F20', () => g.rect(-0.29, -0.06, 0.19, 0.035))
    forme('#D9A07A', () => g.ellipse(0, -0.52, 0.075, 0.085 / Math.max(h, 0.6), 0, 0, 7))
    forme('#3A2010', () => g.ellipse(0, -0.5, 0.078, 0.06, 0, 0, 7))
    forme('#C93A22', () => g.rect(-0.1, -0.63, 0.2, 0.05))
    forme('#F3E3BF', () => { g.ellipse(0, -0.57, 0.21, 0.045, 0, 0, 7); g.rect(-0.1, -0.7, 0.2, 0.09) })
    forme('#C93A22', () => g.rect(-0.1, -0.635, 0.2, 0.035))
    g.restore()
  }

  private dessinerEclats(dt: number) {
    const g = this.ctx
    this.eclats = this.eclats.filter((e) => (e.t -= dt) > 0)
    for (const e of this.eclats) {
      e.x += e.vx * dt; e.y += e.vy * dt
      if (!e.texte) e.vy += 420 * dt
      g.globalAlpha = Math.min(1, e.t * 3)
      if (e.texte) {
        g.font = `800 26px ${POLICE}`; g.textAlign = 'center'; g.textBaseline = 'middle'
        g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#17386B'; g.strokeText(e.texte, e.x, e.y)
        g.fillStyle = e.c; g.fillText(e.texte, e.x, e.y)
      } else { g.fillStyle = e.c; g.fillRect(e.x - 4, e.y - 4, 8, 8) }
    }
    g.globalAlpha = 1
  }
}
