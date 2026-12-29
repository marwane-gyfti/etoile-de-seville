import { expect, test } from 'vitest'
import { ARCADES, ENIGMES, prochaineEpreuve } from '../src/logique/route'

test('la Route alterne adresse et énigme, varie, et utilise tous les jeux', () => {
  const h = { graine: 4 }, vus: string[] = []
  for (let n = 0; n < 400; n++) {
    const id = prochaineEpreuve(h, n, vus.slice(-6))
    expect((n % 2 ? ENIGMES : ARCADES).includes(id)).toBe(true)
    expect(vus.slice(-4)).not.toContain(id)
    vus.push(id)
  }
  expect(new Set(vus).size).toBe(10)
  expect(vus.filter((v) => v === 'chevauchee').length).toBeLessThan(60)
})
