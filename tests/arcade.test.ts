import { expect, test } from 'vitest'
import type { Hasard } from '../src/logique/hasard'
import * as B from '../src/logique/panier'
import * as P from '../src/logique/palmas'
import * as R from '../src/logique/rebond'
import * as S from '../src/logique/stand'

const h: Hasard = { graine: 5 }
const DT = 1 / 60
const NIVEAUX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

test('Stand : toujours de quoi viser, et un joueur attentif réussit à tous les niveaux', () => {
  for (const n of NIVEAUX) for (let g = 0; g < 10; g++) {
    const s = S.creerStand(h, n)
    let fini = false, recharge = 0, vide = 0, pire = 0
    while (!fini) {
      fini = !!S.avancerStand(s, DT).fini
      recharge -= DT
      const c = s.cibles.find((x) => !x.etat && x.x > 30 && x.x < 360 && S.valide(s.consigne, x, s.derniere))
      vide = c ? 0 : vide + DT
      pire = Math.max(pire, vide)
      if (c && recharge <= 0) { expect(S.tirerSur(s, c)).toBe(true); recharge = 0.7 }
    }
    expect(S.standReussi(s), `niveau ${n}`).toBe(true)
    expect(pire, `niveau ${n}`).toBeLessThan(7)
  }
})

test('Palmas : frapper pile réussit tout, ne rien faire ne bloque pas, durée de 30 à 65 s', () => {
  for (const n of NIVEAUX) {
    const p = P.creerPalmas(h, n), q = P.creerPalmas(h, n)
    let t = 0
    while (!P.palmasFinies(p)) {
      P.avancerPalmas(p, DT); t += DT
      const k = Math.round(p.a), i = k % 12
      if (p.marques[i] === 1 && !p.faites[i] && p.a >= k) P.frapper(p)
    }
    expect(p.fautes, `niveau ${n}`).toBe(0)
    expect(p.justes, `niveau ${n}`).toBe(p.total)
    expect(p.total).toBeGreaterThan(30)
    expect(t).toBeGreaterThan(30); expect(t).toBeLessThan(65)
    while (!P.palmasFinies(q)) P.avancerPalmas(q, DT)
    expect(P.palmasReussies(q)).toBe(false)
  }
})

test('Panier : les fruits restent dans le bac, se calment, et le but est atteignable', () => {
  for (const n of [1, 4, 10]) for (let g = 0; g < 4; g++) {
    const p = B.creerPanier(h, n)
    let but = false, t = 0
    while (!but && t < 60 * 60 * 15) {
      // Stratégie simple : viser le fruit identique le plus haut, sinon ranger par taille.
      const m = p.fruits.filter((f) => f.r === p.main).sort((a, b) => a.y - b.y)[0]
      B.viser(p, m ? m.x : 40 + ((p.main * 97 + t) % 310))
      if (p.attente <= 0 && t % 45 === 0) B.lacher(p)
      but = B.avancerPanier(p, DT).some((e) => e.type === 'but')
      for (const f of p.fruits) {
        expect(Number.isFinite(f.x + f.y)).toBe(true)
        expect(f.x).toBeGreaterThan(B.BAC.gauche); expect(f.x).toBeLessThan(B.BAC.droite)
        expect(f.y).toBeLessThanOrEqual(B.BAC.fond)
      }
      t++
    }
    expect(but, `niveau ${n}`).toBe(true)
    for (let i = 0; i < 300; i++) B.avancerPanier(p, DT)
    for (const f of p.fruits) expect(Math.hypot(f.x - f.px, f.y - f.py)).toBeLessThan(0.8)
  }
})

test('Panier : déborder ne fait jamais perdre', () => {
  const p = B.creerPanier(h, 10)
  for (let t = 0; t < 60 * 240; t++) { B.viser(p, t % 2 ? 60 : 330); B.lacher(p); B.avancerPanier(p, DT) }
  expect(p.menages).toBeGreaterThan(0)
  expect(p.fruits.length).toBeLessThan(120)
})

test('Rebond : se termine toujours, même en manquant souvent la balle', () => {
  for (const n of NIVEAUX) for (const adresse of [1, 0.6]) {
    const r = R.creerRebond(h, n)
    let fini = false, t = 0
    while (!fini && t < 60 * 60 * 10) {
      const b = [...r.balles].sort((a, c) => c.y - a.y)[0]
      if (b) r.x += Math.max(-9 * adresse, Math.min(9 * adresse, b.x + Math.sin(t / 50) * 30 - r.x))
      fini = R.avancerRebond(r, DT).some((e) => e.type === 'fini'); t++
      for (const x of r.balles) { expect(x.x).toBeGreaterThanOrEqual(0); expect(x.x).toBeLessThanOrEqual(R.L) }
    }
    expect(fini, `niveau ${n}`).toBe(true)
    expect(t / 60, `niveau ${n}`).toBeLessThan(300)
  }
})
