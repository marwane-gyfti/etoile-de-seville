import { expect, test } from 'vitest'
import { CATEGORIES, ENCRES, MOTS_ESPAGNOLS, SYMBOLES, type Symbole } from '../src/contenu/portes'
import { choisir, type Hasard } from '../src/logique/hasard'
import { ajuster, creerPorte, NIVEAU_MAX, TYPES_PORTE, typeSuivant, type Porte } from '../src/logique/portes'

const h: Hasard = { graine: 1930 }
const valeurs = (p: Porte) => p.choix.map((c) => c.texte ?? c.symbole!)
const historique = (): Symbole[] => {
  const v: Symbole[] = []
  while (v.length < 5) v.push(choisir(h, SYMBOLES.filter((s) => s !== v.at(-1))))
  return v
}

// Recalcule la bonne réponse sans utiliser le générateur.
function verifier(p: Porte, vus: Symbole[]): string[] {
  const v = valeurs(p)
  switch (p.type) {
    case 'souvenir': return [] // testées dans histoire.test.ts
    case 'calcul': {
      const r = Function(`return ${p.sujet.replace(/×/g, '*').replace(/−/g, '-')}`)()
      return v.filter((x) => Number(x) === r)
    }
    case 'couleur': {
      const encre = ENCRES.find((e) => e.code === p.encre)!.nom
      expect(encre).not.toBe(p.sujet)
      return v.filter((x) => x === (p.consigne.includes('encre') ? encre : p.sujet))
    }
    case 'memoire':
      return v.filter((x) => x === vus.at(p.consigne.includes('avant') || p.consigne.includes('L’avant') ? -2 : -1))
    case 'espagnol': {
      const fr = MOTS_ESPAGNOLS.find((m) => m[0] === p.sujet)![1]
      return v.filter((x) => x === fr)
    }
    case 'suite': {
      const s = p.sujet.replace('?', '').trim().split(/\s+/).map(Number)
      const e = [s[1] - s[0], s[2] - s[1], s[3] - s[2]]
      const suites = new Set<number>()
      if (e[0] === e[1] && e[1] === e[2]) suites.add(s[3] + e[2])
      else if (e[1] - e[0] === e[2] - e[1]) suites.add(s[3] + 2 * e[2] - e[1])
      if (s[1] === 2 * s[0] && s[2] === 2 * s[1] && s[3] === 2 * s[2]) suites.add(2 * s[3])
      if (s[2] === s[0] + s[1] && s[3] === s[1] + s[2]) suites.add(s[2] + s[3])
      return v.filter((x) => suites.has(Number(x)))
    }
    case 'intrus': {
      const m = p.consigne.match(/multiple de (\d+)/)
      if (m) return v.filter((x) => Number(x) % Number(m[1]) !== 0)
      if (p.consigne.includes('impair')) return v.filter((x) => Number(x) % 2 === 1)
      const cat = v.map((x) => Object.keys(CATEGORIES).filter((k) => CATEGORIES[k].includes(x)))
      expect(cat.every((c) => c.length === 1)).toBe(true)
      return v.filter((_, i) => cat.filter((c) => c[0] === cat[i][0]).length === 1)
    }
  }
}

test.each(TYPES_PORTE)('%s : 1 000 portes par niveau, une seule bonne réponse', (type) => {
  for (let niveau = 1; niveau <= NIVEAU_MAX; niveau++)
    for (let i = 0; i < 1000; i++) {
      const vus = historique()
      const p = creerPorte(h, type, niveau, vus)
      const contexte = JSON.stringify({ niveau, p, vus })
      expect(new Set(valeurs(p)).size, contexte).toBe(3)
      expect(verifier(p, vus), contexte).toEqual([valeurs(p)[p.bonne]])
      expect(p.embleme === undefined, contexte).toBe(type === 'memoire')
    }
})

test('les mots espagnols ont des traductions toutes différentes', () => {
  expect(new Set(MOTS_ESPAGNOLS.map((m) => m[1])).size).toBe(MOTS_ESPAGNOLS.length)
  expect(MOTS_ESPAGNOLS.length).toBeGreaterThanOrEqual(30)
})

test('pas de porte Mémoire sans symboles vus, jamais deux fois le même type', () => {
  for (let i = 0; i < 500; i++) {
    expect(typeSuivant(h, 'calcul', ['soleil'])).not.toBe('memoire')
    expect(typeSuivant(h, 'calcul', historique())).not.toBe('calcul')
  }
})

test('3 réussites font monter, 1 erreur fait descendre, dans les bornes', () => {
  const n = { niveau: 1, suite: 0 }
  ajuster(n, false)
  expect(n.niveau).toBe(1)
  for (let i = 0; i < 3; i++) ajuster(n, true)
  expect(n.niveau).toBe(2)
  ajuster(n, true); ajuster(n, false)
  expect(n).toEqual({ niveau: 1, suite: 0 })
  for (let i = 0; i < 99; i++) ajuster(n, true)
  expect(n.niveau).toBe(NIVEAU_MAX)
})

test('chaque réponse tient dans sa case : 8 lettres au maximum', () => {
  const mots = [...Object.values(CATEGORIES).flat(), ...MOTS_ESPAGNOLS.map((m) => m[1]), ...ENCRES.map((e) => e.nom)]
  expect(mots.filter((m) => m.length > 8)).toEqual([])
})
