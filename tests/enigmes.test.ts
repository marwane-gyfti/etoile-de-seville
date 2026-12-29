import { expect, test } from 'vitest'
import { ETOILE_DE_BLAS, MOSAIQUES } from '../src/contenu/mosaiques'
import * as E from '../src/logique/enigmes'
import type { Hasard } from '../src/logique/hasard'

const h: Hasard = { graine: 1929 }
const NIVEAUX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const parNiveau = (combien: number, f: (n: number) => void) => { for (const n of NIVEAUX) for (let i = 0; i < combien; i++) f(n) }

test('Cadenas : 1 000 par niveau, solution unique', () => {
  parNiveau(1000, (n) => {
    const c = E.creerCadenas(h, n)
    expect(E.solutionsCadenas(c.lignes, c.code.length)).toEqual([c.code])
    expect(c.lignes.length).toBeLessThanOrEqual(6)
  })
}, 600_000)

test('Cadenas : l’énigme 1.1 donne 206', () => {
  const l = [['274', 1, 0], ['350', 0, 1], ['849', 0, 0], ['048', 0, 1], ['654', 0, 1]].map(([essai, bien, mal]) => ({ essai, bien, mal }) as E.Ligne)
  expect(E.solutionsCadenas(l, 3)).toEqual(['206'])
})

test('Canaux : 1 000 par niveau, la solution arrose tout et se retrouve en tournant', () => {
  parNiveau(1000, (n) => {
    const k = E.creerCanaux(h, n)
    expect(E.canauxResolus(k, k.solution)).toBe(true)
    expect(E.mouillees(k, k.solution).every(Boolean)).toBe(true)
    expect(E.canauxResolus(k)).toBe(false)
    k.cases.forEach((m, i) => {
      const tours = [m, E.tourner(m), E.tourner(E.tourner(m)), E.tourner(E.tourner(E.tourner(m)))]
      expect(tours).toContain(k.solution[i])
    })
  })
})

function compter(g: number[], max = 2): number {
  const i = g.indexOf(-1)
  if (i < 0) return 1
  let n = 0
  for (let v = 0; v < 6 && n < max; v++) if (E.voisins[i].every((j) => g[j] !== v)) { g[i] = v; n += compter(g, max - n); g[i] = -1 }
  return n
}
test('Azulejos : 1 000 par niveau, unique et résoluble sans deviner', () => {
  parNiveau(1000, (n) => {
    const a = E.creerAzulejos(h, n)
    expect(compter([...a.cases])).toBe(1)
    expect(E.resoudreAzulejos(a.cases)).toEqual(a.solution)
    a.solution.forEach((v, i) => expect(E.voisins[i].some((j) => a.solution[j] === v)).toBe(false))
  })
}, 120_000)

test('Mosaïque : 1 000 par niveau, résolue ligne par ligne', () => {
  parNiveau(1000, (n) => {
    const m = E.creerMosaique(h, n)
    expect(E.resoudreMosaique(m.n, E.chiffres(m.image, m.n))).toEqual(m.image)
  })
}, 120_000)

test('chaque dessin de mosaïque se résout sans deviner', () => {
  for (const { nom, image } of [...MOSAIQUES, { nom: 'Blas', image: ETOILE_DE_BLAS }]) {
    const b = [...image.join('')].map((c) => c === '#')
    expect(b.length, nom).toBe(image.length ** 2)
    expect(E.resoudreMosaique(image.length, E.chiffres(b, image.length)), nom).toEqual(b)
  }
})
