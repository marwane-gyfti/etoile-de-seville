import { expect, test } from 'vitest'
import { avancer, creerCourse } from '../src/logique/course'
import { charger, CLE, CLE_PRECEDENTE, enregistrer, neuve } from '../src/logique/sauvegarde'

function stockage(panneApres = Infinity) {
  const m = new Map<string, string>()
  let ecritures = 0
  return {
    m, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k),
    setItem(k: string, v: string) { if (++ecritures > panneApres) throw new Error('plein'); m.set(k, v) },
  }
}
const enCours = () => {
  const s = neuve()
  const etat = creerCourse('chevauchee', 3, s.niveaux)
  for (let i = 0; i < 900; i++) avancer(etat, 1 / 60, s.niveaux)
  s.route.enCours = { id: 'chevauchee', niveau: 1, etat, aides: 0 }
  return s
}

test('aller-retour exact', () => {
  const st = stockage(), s = enCours()
  expect(enregistrer(st, s)).toBe(true)
  expect(charger(st)).toEqual(s)
})

test('première ouverture ou données illisibles : partie neuve, sans erreur', () => {
  expect(charger(stockage())).toEqual(neuve())
  for (const brut of ['', 'x', 'null', '[]', '{}', '{"version":"1"}']) {
    const st = stockage()
    st.m.set(CLE, brut)
    expect(charger(st)).toEqual(neuve())
  }
})

test('écriture coupée n’importe où : la version précédente est retrouvée', () => {
  const st = stockage(), a = enCours(), b = neuve()
  b.vues = ['stand']
  enregistrer(st, a)
  enregistrer(st, b)
  const entier = st.m.get(CLE)!
  for (let i = 0; i < entier.length; i++) {
    st.m.set(CLE, entier.slice(0, i))
    expect(charger(st)).toEqual(a)
  }
  // Une sauvegarde abîmée ne remplace jamais la copie saine.
  enregistrer(st, b)
  expect(JSON.parse(st.m.get(CLE_PRECEDENTE)!)).toEqual(a)
})

test('stockage plein : signalé, sans planter, et l’ancienne partie reste', () => {
  const st = stockage(1), a = enCours()
  expect(enregistrer(st, a)).toBe(true)
  expect(enregistrer(st, neuve())).toBe(false)
  expect(charger(st)).toEqual(a)
})

test('un nouveau type de porte ajouté plus tard ne casse pas une ancienne sauvegarde', () => {
  const st = stockage(), s: any = neuve()
  s.niveaux.calcul.niveau = 6
  delete s.niveaux.espagnol
  st.m.set(CLE, JSON.stringify(s))
  expect(charger(st).niveaux.calcul.niveau).toBe(6)
  expect(charger(st).niveaux.espagnol.niveau).toBe(1)
})

test('une partie du lot P0 (version 1) est reprise : niveaux, règle lue et chevauchée en cours', () => {
  const st = stockage(), a = enCours()
  const v1 = { version: 1, niveaux: { calcul: { niveau: 7, suite: 1 } }, aideVue: true, chevauchee: a.route.enCours!.etat }
  st.m.set(CLE, JSON.stringify(v1))
  const s = charger(st)
  expect(s.niveaux.calcul).toEqual({ niveau: 7, suite: 1 })
  expect(s.vues).toEqual(['chevauchee'])
  expect(s.feria.enCours!.etat).toEqual(v1.chevauchee)
  expect(s.dernier).toBe('feria')
})

test('un jeu en cours abîmé est abandonné sans toucher au reste', () => {
  const st = stockage(), s: any = neuve()
  s.route = { n: 9, derniers: ['stand'], enCours: { id: 'chevauchee', niveau: 1, etat: { d: 'x' } } }
  st.m.set(CLE, JSON.stringify(s))
  expect(charger(st).route).toEqual({ n: 9, derniers: ['stand'], enCours: null })
})
