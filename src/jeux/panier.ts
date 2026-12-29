import { TEXTES as T } from '../contenu/textes'
import { avancerPanier, BAC, creerPanier, lacher, RAYONS, viser, type Panier } from '../logique/panier'
import { cercle, chaqueSeconde, cielAffiche, el, Toile, type Jeu } from './commun'

export function dessinerFruit(g: CanvasRenderingContext2D, r: number, x: number, y: number, R = RAYONS[r]) {
  const k = R / 40
  g.save(); g.translate(x, y); g.scale(k, k)
  const rond = (c: string, dx = 0, dy = 0, q = 40) => cercle(g, dx, dy, q, c)
  const feuille = (c = '#2F7D3B') => { g.fillStyle = c; g.beginPath(); g.ellipse(13, -35, 15, 7, -0.5, 0, 7); g.fill() }
  switch (r) {
    case 0: rond('#4F5E1E'); rond('#7C9032', 0, 0, 34); rond('#B3202A', 0, -4, 11); break
    case 1: rond('#7A0F22'); rond('#C2183A', 0, 0, 35); g.strokeStyle = '#2F7D3B'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -28); g.quadraticCurveTo(6, -50, 22, -54); g.stroke(); break
    case 2: rond('#33173F'); rond('#5E2F73', 0, 0, 36); g.strokeStyle = '#8A58A0'; g.lineWidth = 4; for (const d of [-18, 0, 18]) { g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(d * 1.6, 0, d * 0.6, 32); g.stroke() } break
    case 3: rond('#B98A00'); rond('#F5CE2E', 0, 0, 36); g.fillStyle = '#F5CE2E'; g.beginPath(); g.ellipse(34, 0, 10, 8, 0, 0, 7); g.ellipse(-34, 0, 10, 8, 0, 0, 7); g.fill(); rond('#FFE98A', -12, -13, 9); feuille(); break
    case 4: rond('#A53E07'); rond('#F57F17', 0, 0, 37); rond('#FFA94D', -13, -14, 9); feuille(); break
    case 5: rond('#7C1D1D'); rond('#C93A3A', 0, 2, 37); g.fillStyle = '#7C1D1D'; g.beginPath(); g.moveTo(-11, -30); g.lineTo(-15, -46); g.lineTo(-4, -38); g.lineTo(0, -48); g.lineTo(4, -38); g.lineTo(15, -46); g.lineTo(11, -30); g.fill(); rond('#E88080', -14, -10, 7); break
    case 6: rond('#8B8A3A'); rond('#D9CF7A', 0, 0, 38); g.strokeStyle = '#A8A24D'; g.lineWidth = 2.5; for (const d of [-26, -9, 9, 26]) { g.beginPath(); g.moveTo(d, -34 + Math.abs(d) * 0.4); g.quadraticCurveTo(d * 1.5, 0, d, 34 - Math.abs(d) * 0.4); g.stroke() } break
    default: rond('#123A1E'); rond('#2E7D3A', 0, 0, 38.5); g.strokeStyle = '#14502A'; g.lineWidth = 7; for (const d of [-24, 0, 24]) { g.beginPath(); g.moveTo(d * 0.5, -36); g.quadraticCurveTo(d * 1.7, 0, d * 0.5, 36); g.stroke() }
  }
  g.restore()
}
export const panier: Jeu<Panier> = {
  sorte: 'arcade',
  creer: creerPanier,
  monter({ racine, etat: p, sauver, finir, dire, compteur }) {
    el(racine, 'div', 'plaque consigne-jeu', `<p class="sujet">${T.panier.but(T.panier.fruits[p.but])}</p>`)
    const tick = chaqueSeconde(sauver)
    let gagne = 0
    const toile = new Toile(racine, 390, 625, {
      bord: '#5E93BF',
      fond(g) {
        cielAffiche(g, 390, 625, ['#5E93BF', '#A9C6CC', '#F0DDB0', '#E9BE6C'])
        // Panier d'osier
        g.fillStyle = '#7A4A20'; g.fillRect(BAC.gauche - 14, BAC.ligne - 12, BAC.droite - BAC.gauche + 28, BAC.fond - BAC.ligne + 26)
        g.fillStyle = '#F6E7C6'; g.fillRect(BAC.gauche, BAC.ligne - 12, BAC.droite - BAC.gauche, BAC.fond - BAC.ligne + 12)
        g.strokeStyle = '#B0713A'; g.lineWidth = 3
        for (let y = BAC.ligne; y < BAC.fond + 8; y += 16) for (const x of [BAC.gauche - 13, BAC.droite + 1]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y + 8); g.stroke() }
        g.strokeStyle = '#C8752F'; g.setLineDash([8, 8]); g.lineWidth = 2.5; g.beginPath(); g.moveTo(BAC.gauche, BAC.ligne); g.lineTo(BAC.droite, BAC.ligne); g.stroke(); g.setLineDash([])
        // Échelle des fruits
        for (let r = 0; r < 8; r++) { const x = 34 + r * 46; if (r <= p.but) dessinerFruit(g, r, x, 28, 15); if (r < p.but) { g.fillStyle = '#17386B'; g.beginPath(); g.moveTo(x + 20, 23); g.lineTo(x + 27, 28); g.lineTo(x + 20, 33); g.fill() } }
      },
      dessiner(g) {
        for (const f of p.fruits) dessinerFruit(g, f.r, f.x, f.y)
        if (p.attente <= 0 && !gagne) {
          g.strokeStyle = 'rgba(23,56,107,.35)'; g.lineWidth = 3; g.setLineDash([5, 9]); g.beginPath(); g.moveTo(p.x, BAC.ligne - 20); g.lineTo(p.x, BAC.fond); g.stroke(); g.setLineDash([])
          dessinerFruit(g, p.main, p.x, BAC.ligne - 62)
        }
        g.fillStyle = '#1B2238'; g.font = '700 19px "Avenir Next Condensed", sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'
        g.fillText(T.panier.suivant, 335, 66); dessinerFruit(g, p.suivant, 360, 66, 16)
      },
      avancer(dt) {
        for (const e of avancerPanier(p, dt)) {
          if (e.type === 'fusion') { toile.eclats(e.x, e.y, ['#F2B632', '#FBF3E2', '#F57F17'], 8); toile.texte(e.x, e.y, `+${2 ** e.r}`); compteur(p.score) }
          if (e.type === 'menage') dire(T.panier.menage)
          if (e.type === 'but') { gagne = 0.01; dire(T.bravo[2], 'bravo') }
        }
        tick(dt)
        if (gagne && (gagne += dt) > 1.3) { toile.marche(false); finir({ reussi: p.menages === 0, lignes: [[T.score, p.score]] }) }
      },
    })
    let tenu = false, actif = false
    const c = toile.canvas
    c.addEventListener('pointerdown', (e) => { if (actif) { tenu = true; viser(p, toile.point(e).x) } })
    c.addEventListener('pointermove', (e) => { if (tenu) viser(p, toile.point(e).x) })
    c.addEventListener('pointerup', () => { if (tenu && actif && !gagne) lacher(p); tenu = false })
    c.addEventListener('pointercancel', () => { tenu = false })
    compteur(p.score)
    return { marche: (on) => { actif = on; toile.marche(on) }, detruire: () => toile.detruire() }
  },
}
