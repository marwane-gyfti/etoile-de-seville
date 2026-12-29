import { TEXTES as T } from '../contenu/textes'
import { avancerPalmas, creerPalmas, frapper, palmasFinies, palmasReussies, type Palmas } from '../logique/palmas'
import { cercle, chaqueSeconde, cielAffiche, dessinerSymbole, Toile, type Jeu } from './commun'

const CX = 195, CY = 275, RA = 150
const place = (i: number, r = RA) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const }
export const palmas: Jeu<Palmas> = {
  sorte: 'arcade',
  creer: creerPalmas,
  monter({ racine, etat: p, sauver, finir, compteur }) {
    let battement = 0
    const tick = chaqueSeconde(sauver)
    const maj = () => compteur(p.score, Math.min(10, 1 + Math.floor(p.serie / 8)))
    const toile = new Toile(racine, 390, 600, {
      bord: '#1D2F5E',
      fond(g) {
        cielAffiche(g, 390, 600, ['#1D2F5E', '#2C3A6E', '#4B3F78'])
        for (let i = 0; i < 40; i++) cercle(g, (i * 97) % 390, (i * 61) % 600, 1.4, 'rgba(251,243,226,.55)')
        cercle(g, CX, CY, RA + 36, '#C8752F'); cercle(g, CX, CY, RA + 30, '#FBF3E2')
        for (let i = 0; i < 48; i++) { const [x, y] = place(i / 4, RA + 24); g.save(); g.translate(x, y); g.rotate((i / 48) * Math.PI * 2 + Math.PI / 4); g.fillStyle = i % 2 ? '#1746A2' : '#F2B632'; g.fillRect(-4, -4, 8, 8); g.restore() }
        cercle(g, CX, CY, RA - 30, '#17386B')
      },
      dessiner(g) {
        for (let i = 0; i < 12; i++) {
          const [x, y] = place(i), m = p.marques[i]
          if (!m) { cercle(g, x, y, i % 3 ? 4 : 7, '#A9B6CF'); continue }
          if (m === 1) {
            cercle(g, x, y, 25, p.faites[i] ? '#1B7A34' : '#A53E07'); cercle(g, x, y, 21, p.faites[i] ? '#39A857' : '#F57F17')
            if (p.faites[i]) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x - 2, y + 7); g.lineTo(x + 10, y - 8); g.stroke() }
          } else {
            g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#12305F'; g.fillRect(-17, -17, 34, 34); g.fillStyle = '#3F77C4'; g.fillRect(-13, -13, 26, 26); g.restore()
            g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.stroke()
          }
        }
        const [x, y] = place(p.a, RA - 28), [xb, yb] = place(p.a + 6, 26)
        g.strokeStyle = '#B3202A'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(xb, yb); g.lineTo(x, y); g.stroke()
        const [x2, y2] = place(p.a, RA + 2); cercle(g, x2, y2, 7, '#B3202A')
        cercle(g, CX, CY, 46 + battement * 12, '#FBF3E2')
        dessinerSymbole(g, 'soleil', CX, CY, 56 + battement * 14)
        // Grande zone de frappe, juste pour montrer que tout l'écran répond.
        g.fillStyle = '#FBF3E2'; g.globalAlpha = 0.9
        g.beginPath(); g.roundRect(95, 510, 200, 62, 8); g.fill(); g.globalAlpha = 1
        g.fillStyle = '#1B2238'; g.font = '700 26px "Avenir Next Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
        g.fillText(T.palmas.frappe, 195, 542)
      },
      avancer(dt) {
        battement = Math.max(0, battement - dt * 5)
        if (avancerPalmas(p, dt).length) maj()
        tick(dt)
        if (palmasFinies(p)) {
          toile.marche(false)
          finir({ reussi: palmasReussies(p), lignes: [[T.score, p.score], [T.palmas.justes, `${p.justes} / ${p.total}`], [T.palmas.parfaits, p.parfaites]] })
        }
      },
    })
    let enMarche = false
    const surTouche = () => {
      if (!enMarche) return
      battement = 1
      const e = frapper(p), [x, y] = place(e.i)
      if (e.type === 'faute') toile.texte(CX, CY - 70, T.palmas.rate, '#FFB4A6')
      else { toile.eclats(x, y, ['#F57F17', '#FBF3E2'], e.type === 'parfait' ? 12 : 6); toile.texte(x, y - 24, e.type === 'parfait' ? T.palmas.pile : T.palmas.bien, '#FFD87A') }
      maj()
    }
    racine.addEventListener('pointerdown', surTouche)
    maj()
    return { marche: (on) => { enMarche = on; toile.marche(on) }, detruire: () => { racine.removeEventListener('pointerdown', surTouche); toile.detruire() } }
  },
}
