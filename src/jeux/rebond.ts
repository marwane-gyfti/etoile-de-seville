import { TEXTES as T } from '../contenu/textes'
import { avancerRebond, BRIQUE_H, creerRebond, HAUT, L, largeur, MARGE, R, Y_PLANCHE, type Rebond } from '../logique/rebond'
import { cercle, chaqueSeconde, cielAffiche, Toile, type Jeu } from './commun'

// Un carreau de faïence : quatre quarts symétriques, six motifs.
export function carreau(g: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, motif: number) {
  const [f, a, b] = [['#FBF3E2', '#1746A2', '#F2B632'], ['#FBF3E2', '#1C7C9C', '#C8752F'], ['#1746A2', '#FBF3E2', '#F2B632'], ['#FBF3E2', '#B3202A', '#1746A2'], ['#F2B632', '#17386B', '#FBF3E2'], ['#FBF3E2', '#1B7A34', '#E8641B']][motif % 6]
  g.save(); g.beginPath(); g.rect(x, y, l, h); g.clip()
  g.fillStyle = f; g.fillRect(x, y, l, h)
  g.translate(x + l / 2, y + h / 2); g.scale(l / 2, h / 2)
  g.fillStyle = a
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.arc(i, j, motif % 2 ? 0.62 : 0.78, 0, 7); g.fill() }
  g.fillStyle = b
  g.beginPath()
  if (motif % 3 === 0) { g.moveTo(0, -0.6); g.lineTo(0.6, 0); g.lineTo(0, 0.6); g.lineTo(-0.6, 0) }
  else if (motif % 3 === 1) g.ellipse(0, 0, 0.45, 0.45, 0, 0, 7)
  else for (let k = 0; k < 16; k++) { const r = k % 2 ? 0.28 : 0.68, t = (k / 16) * Math.PI * 2; g.lineTo(r * Math.cos(t), r * Math.sin(t)) }
  g.fill(); g.fillStyle = a; g.beginPath(); g.arc(0, 0, 0.18, 0, 7); g.fill()
  g.restore()
}
export const rebond: Jeu<Rebond> = {
  sorte: 'arcade',
  creer: creerRebond,
  monter({ racine, etat: r, sauver, finir, dire, compteur }) {
    const lb = (L - 2 * MARGE) / r.colonnes
    const tick = chaqueSeconde(sauver)
    let fin = 0
    const maj = () => compteur(r.score, Math.min(10, 1 + Math.floor(r.serie / 6)))
    const pos = (i: number) => [MARGE + (i % r.colonnes) * lb, HAUT + Math.floor(i / r.colonnes) * BRIQUE_H] as const
    const toile = new Toile(racine, L, 640, {
      bord: '#2A5C9A',
      fond(g) {
        cielAffiche(g, L, 640, ['#2A5C9A', '#5E93BF', '#A9C6CC', '#F0DDB0', '#E9BE6C'])
        g.fillStyle = '#8A4F33'; g.fillRect(MARGE - 5, HAUT - 5, L - 2 * MARGE + 10, r.lignes * BRIQUE_H + 10)
        r.briques.forEach((_, i) => { const [x, y] = pos(i); carreau(g, x + 1, y + 1, lb - 2, BRIQUE_H - 2, r.motif + (i % 2)) })
      },
      dessiner(g) {
        r.briques.forEach((b, i) => {
          if (b <= 0) return
          const [x, y] = pos(i)
          g.fillStyle = b > 1 ? '#6E4A35' : '#B98C63'; g.fillRect(x + 1, y + 1, lb - 2, BRIQUE_H - 2)
          g.fillStyle = b > 1 ? '#8A6048' : '#D3AC82'; g.fillRect(x + 1, y + 1, lb - 2, 6)
          if (b > 1) { g.fillStyle = '#4A3022'; for (const d of [8, lb - 11]) cercle(g, x + d, y + BRIQUE_H - 10, 3, '#4A3022') }
        })
        for (const b of r.bonus) carreau(g, b.x - 15, b.y - 15, 30, 30, 0)
        for (const b of r.balles) { cercle(g, b.x, b.y, R + 1, '#A53E07'); cercle(g, b.x, b.y, R - 1, '#F57F17'); cercle(g, b.x - 3, b.y - 4, 3, '#FFC07A') }
        const l = largeur(r.niveau)
        g.fillStyle = '#5B3A22'; g.beginPath(); g.roundRect(r.x - l / 2, Y_PLANCHE, l, 17, 8); g.fill()
        g.fillStyle = '#1746A2'; g.beginPath(); g.roundRect(r.x - l / 2 + 4, Y_PLANCHE + 3, l - 8, 8, 4); g.fill()
        if (!r.balles.length && !fin) cercle(g, r.x, Y_PLANCHE - R, R, '#F57F17')
      },
      avancer(dt) {
        if (fin) { if ((fin += dt) > 1.6) { toile.marche(false); finir({ reussi: r.perdues <= 3, lignes: [[T.score, r.score], [T.meilleureSerie, r.meilleure], [T.rebond.perdues, r.perdues]] }) } return }
        for (const e of avancerRebond(r, dt)) {
          if (e.type === 'brique') { const [x, y] = pos(e.i); toile.eclats(x + lb / 2, y + BRIQUE_H / 2, ['#D3AC82', '#B98C63'], e.fin ? 7 : 3); maj() }
          if (e.type === 'bonus') toile.texte(r.x, Y_PLANCHE - 40, T.rebond.bonus, '#FFD87A')
          if (e.type === 'perdue') maj()
          if (e.type === 'fini') { fin = 0.01; dire(T.bravo[2], 'bravo') }
        }
        tick(dt)
      },
    })
    const suivre = (e: PointerEvent) => { const d = largeur(r.niveau) / 2; r.x = Math.max(d, Math.min(L - d, toile.point(e).x)) }
    toile.canvas.addEventListener('pointerdown', suivre)
    toile.canvas.addEventListener('pointermove', suivre)
    maj()
    return { marche: (on) => toile.marche(on), detruire: () => toile.detruire() }
  },
}
