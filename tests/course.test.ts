import { expect, test } from 'vitest'
import { avancer, COEURS, creerCourse, geste, vitesse, type Course, type Evenement, type Mode } from '../src/logique/course'
import { niveauxNeufs, NIVEAU_MAX, type Niveaux } from '../src/logique/portes'

const DT = 1 / 60
const niveauxA = (n: number): Niveaux => {
  const r = niveauxNeufs()
  for (const k in r) r[k as keyof Niveaux].niveau = n
  return r
}

// Joueur automatique : ne fait que des gestes permis, regarde 1 seconde devant lui.
function jouer(c: Course, v: number) {
  const devant = c.elements.filter((e) => e.d > c.d && e.d < c.d + v && e.sorte !== 'orange' && e.sorte !== 'azulejo')
  const d = Math.min(...devant.map((e) => e.d))
  const rangee = devant.filter((e) => e.d === d)
  let cible = c.voie
  if (rangee.length) {
    const cout = (voie: number) => {
      const e = rangee.find((x) => x.voie === voie)
      return !e ? 0 : e.sorte === 'charrette' ? 9 : 1
    }
    cible = [0, 1, 2].sort((a, b) => cout(a) - cout(b) || Math.abs(a - c.voie) - Math.abs(b - c.voie))[0]
    const e = rangee.find((x) => x.voie === c.voie)
    if (cible === c.voie && e && d - c.d < v * 0.25 && !c.action) geste(c, e.sorte === 'guirlande' ? 'bas' : 'haut')
  } else if (c.porte) cible = c.porte.bonne
  if (cible !== c.voie) geste(c, cible < c.voie ? 'gauche' : 'droite')
}

function derouler(mode: Mode, graine: number, niveau: number, secondes: number, joueur: (c: Course, v: number) => void) {
  const niveaux = niveauxA(niveau)
  const c = creerCourse(mode, graine, niveaux)
  const ev: (Evenement & { t: number })[] = []
  for (let i = 0; i < secondes * 60 && !c.finie; i++) {
    joueur(c, vitesse(mode, niveaux.reflexes.niveau))
    ev.push(...avancer(c, DT, niveaux).map((e) => ({ ...e, t: c.t })))
  }
  return { c, ev, niveaux }
}

test('toute chevauchée se finit sans un choc, à tous les niveaux, en 90 à 120 s', () => {
  for (let niveau = 1; niveau <= NIVEAU_MAX; niveau++)
    for (let g = 1; g <= 40; g++) {
      const { c, ev } = derouler('chevauchee', g * 7919, niveau, 200, jouer)
      const contexte = `niveau ${niveau}, graine ${g}`
      expect(ev.filter((e) => e.type === 'choc').length, contexte).toBe(0)
      expect(c.finie, contexte).toBe(true)
      expect(c.t).toBeGreaterThan(90)
      expect(c.t).toBeLessThan(120)
      expect(c.bonnes, contexte).toBe(c.passees)
    }
})

test('les portes arrivent toutes les 8 à 12 s, et 5 à 7 s au galop', () => {
  for (const [mode, min, max] of [['chevauchee', 8, 12], ['galop', 5, 7]] as const)
    for (let g = 1; g <= 20; g++) {
      const t = derouler(mode, g * 31, 5, 90, jouer).ev.filter((e) => e.type === 'porte').map((e) => e.t)
      expect(t.length).toBeGreaterThan(6)
      t.slice(1).forEach((x, i) => {
        expect(x - t[i]).toBeGreaterThanOrEqual(min)
        expect(x - t[i]).toBeLessThanOrEqual(max)
      })
    }
})

test('la question reste lisible au moins 3,8 secondes', () => {
  for (const mode of ['chevauchee', 'galop'] as const) {
    const ev = derouler(mode, 77, 10, 90, jouer).ev
    ev.forEach((e, i) => {
      if (e.type !== 'porte') return
      const q = ev.slice(0, i).findLast((x) => x.type === 'question')!
      expect(e.t - q.t).toBeGreaterThan(3.8)
    })
  }
})

test('au galop, sans rien toucher : jamais d’échec, jamais de fin, toujours évitable sans saut', () => {
  const { c, ev } = derouler('galop', 5, 1, 600, () => {})
  expect(c.finie).toBe(false)
  expect(c.coeurs).toBe(COEURS)
  expect(ev.some((e) => e.type === 'choc')).toBe(true)
  expect(ev.some((e) => e.type === 'relaisRepris')).toBe(false)
  const adroit = derouler('galop', 6, 10, 600, (c, v) => { jouer(c, v); expect(c.action).toBeNull() })
  expect(adroit.ev.some((e) => e.type === 'choc')).toBe(false)
})

test('cœurs perdus : retour au dernier relais avec 3 cœurs, sans perdre le score acquis au relais', () => {
  const niveaux = niveauxA(3)
  const c = creerCourse('chevauchee', 12, niveaux)
  let auRelais = 0, repris = 0
  for (let i = 0; i < 60 * 300 && !c.finie; i++)
    for (const e of avancer(c, DT, niveaux)) {
      if (e.type === 'porte') auRelais = c.score
      if (e.type === 'relaisRepris') {
        repris++
        expect(c.coeurs).toBe(COEURS)
        expect(c.score).toBe(auRelais)
      }
    }
  expect(repris).toBeGreaterThan(0)
})

test('une partie sauvegardée à n’importe quel instant reprend à l’identique', () => {
  for (let coupe = 60; coupe < 60 * 80; coupe += 397) {
    const na = niveauxA(4)
    const a = creerCourse('chevauchee', 99, na)
    for (let i = 0; i < coupe; i++) { jouer(a, 15); avancer(a, DT, na) }
    const b: Course = JSON.parse(JSON.stringify(a))
    const nb: Niveaux = JSON.parse(JSON.stringify(na))
    for (let i = 0; i < 600; i++) { jouer(a, 15); avancer(a, DT, na); jouer(b, 15); avancer(b, DT, nb) }
    expect(b).toEqual(a)
  }
})
