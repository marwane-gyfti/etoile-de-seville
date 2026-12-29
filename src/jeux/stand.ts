import { ENCRES, SYMBOLES } from '../contenu/portes'
import { TEXTES as T } from '../contenu/textes'
import { avancerStand, creerStand, LARGEUR, RAYON, standReussi, tirerSur, type Cible, type Stand } from '../logique/stand'
import { cercle, chaqueSeconde, cielAffiche, dessinerSymbole, el, Toile, type Jeu } from './commun'

const RAILS = [120, 300, 480]
export const stand: Jeu<Stand> = {
  sorte: 'arcade',
  creer: creerStand,
  monter({ racine, etat: s, sauver, finir, compteur }) {
    const plaque = el(racine, 'div', 'plaque consigne-jeu')
    const consigne = () => {
      const k = s.consigne
      const c = 'c' in k ? ENCRES[k.c].code : ''
      plaque.innerHTML = `<p class="sujet"${k.type === 'couleur' || k.type === 'lesDeux' ? ` style="color:${c}"` : ''}>${T.stand.consigne(k)}</p>`
      plaque.classList.remove('neuve'); void plaque.offsetWidth; plaque.classList.add('neuve')
    }
    const tick = chaqueSeconde(sauver)
    const maj = () => compteur(s.score, Math.min(10, 1 + Math.floor(s.serie / 5)))
    const toile = new Toile(racine, LARGEUR, 600, {
      bord: '#17386B',
      fond(g) {
        cielAffiche(g, LARGEUR, 600, ['#17386B', '#2A5C9A', '#5E93BF'])
        for (const y of RAILS) {
          g.fillStyle = '#8C5A2E'; g.fillRect(-200, y + 40, 800, 13)
          g.fillStyle = '#5B3A22'; g.fillRect(-200, y + 53, 800, 8)
          for (let i = -8; i < 24; i++) { g.fillStyle = i % 2 ? '#FBF3E2' : '#1746A2'; g.fillRect(i * 26, y + 42, 26, 8) }
        }
        for (let i = -6; i < 18; i++) {
          g.fillStyle = i % 2 ? '#B3202A' : '#FBF3E2'
          g.fillRect(i * 39, 0, 39, 24); g.beginPath(); g.arc(i * 39 + 19.5, 24, 19.5, 0, Math.PI); g.fill()
        }
      },
      dessiner(g) { for (const c of s.cibles) cible(g, c) },
      avancer(dt) {
        const r = avancerStand(s, dt)
        if (r.change) consigne()
        tick(dt)
        if (r.fini) {
          toile.marche(false)
          finir({ reussi: standReussi(s), lignes: [[T.score, s.score], [T.stand.justes, s.justes], [T.meilleureSerie, s.meilleure]] })
        }
      },
    })
    function cible(g: CanvasRenderingContext2D, c: Cible) {
      const y = RAILS[c.rail]
      g.save(); g.translate(c.x, y)
      if (c.etat === 1) g.scale(Math.max(0.02, 1 - c.t / 0.3), 1) // la cible se replie
      g.fillStyle = '#5B3A22'; g.fillRect(-4, 20, 8, 24)
      cercle(g, 0, 0, RAYON, '#FBF3E2'); cercle(g, 0, 0, RAYON - 4, ENCRES[c.c].code)
      dessinerSymbole(g, SYMBOLES[SYMBOLES.indexOf(c.s)], 0, 0, 44, '#FFFFFF')
      if (c.etat === 2) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 9; g.beginPath(); g.moveTo(-20, -20); g.lineTo(20, 20); g.moveTo(20, -20); g.lineTo(-20, 20); g.stroke() }
      g.restore()
    }
    toile.canvas.addEventListener('pointerdown', (e) => {
      const p = toile.point(e)
      // La cible la plus proche, avec une marge généreuse pour le doigt.
      const c = s.cibles.filter((x) => !x.etat).map((x) => ({ x, d: Math.hypot(x.x - p.x, RAILS[x.rail] - p.y) })).sort((a, b) => a.d - b.d)[0]
      if (!c || c.d > RAYON + 18) return
      const avant = s.score
      if (tirerSur(s, c.x)) {
        toile.texte(c.x.x, RAILS[c.x.rail] - 40, `+${s.score - avant}`)
        toile.eclats(c.x.x, RAILS[c.x.rail], [ENCRES[c.x.c].code, '#FBF3E2', '#F2B632'])
      }
      maj()
    })
    consigne(); maj()
    return { marche: (on) => toile.marche(on), detruire: () => toile.detruire() }
  },
}
