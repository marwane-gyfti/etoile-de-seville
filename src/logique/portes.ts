import { CATEGORIES, CATEGORIES_PROCHES, ENCRES, MOTS_ESPAGNOLS, SYMBOLES, type Symbole } from '../contenu/portes'
import { CARNET } from '../contenu/carnet'
import { TEXTES } from '../contenu/textes'
import { choisir, entier, melanger, tirer, type Hasard } from './hasard'

export const TYPES_PORTE = ['calcul', 'couleur', 'memoire', 'intrus', 'suite', 'espagnol'] as const
export type TypePorte = (typeof TYPES_PORTE)[number]

export interface Choix { texte?: string; symbole?: Symbole }
export interface Porte {
  type: TypePorte | 'souvenir'
  page?: number // page du Carnet, pour les portes Souvenir
  consigne: string
  sujet: string // la partie mise en valeur, vide si la consigne suffit
  encre?: string // couleur du sujet, pour les couleurs piégées
  choix: [Choix, Choix, Choix]
  bonne: number
  embleme?: Symbole // symbole à retenir pour une future porte Mémoire
}

export const NIVEAU_MAX = 10
export interface Niveau { niveau: number; suite: number }
export type Niveaux = Record<TypePorte | 'reflexes', Niveau>
export const niveauxNeufs = (): Niveaux =>
  Object.fromEntries([...TYPES_PORTE, 'reflexes'].map((t) => [t, { niveau: 1, suite: 0 }])) as Niveaux

// 3 réussites d'affilée : un cran de plus. 1 erreur : un cran de moins.
export function ajuster(n: Niveau, reussi: boolean) {
  if (!reussi) {
    n.niveau = Math.max(1, n.niveau - 1)
    n.suite = 0
  } else if (++n.suite >= 3) {
    n.niveau = Math.min(NIVEAU_MAX, n.niveau + 1)
    n.suite = 0
  }
}

function ranger(h: Hasard, bon: Choix, faux: [Choix, Choix]): Pick<Porte, 'choix' | 'bonne'> {
  const choix = melanger(h, [bon, ...faux]) as Porte['choix']
  return { choix, bonne: choix.indexOf(bon) }
}
const texte = (t: string | number): Choix => ({ texte: String(t) })

// Deux nombres faux, proches, positifs et différents entre eux.
function nombresFaux(h: Hasard, bon: number, ecarts: number[], exclus: number[] = []): [Choix, Choix] {
  const possibles = [...new Set(ecarts.flatMap((e) => [bon - e, bon + e]))]
    .filter((n) => n > 0 && n !== bon && !exclus.includes(n))
  const [a, b] = melanger(h, possibles)
  return [texte(a), texte(b)]
}

function calcul(h: Hasard, n: number): Porte {
  let sujet: string, r: number
  if (n <= 2) {
    const a = entier(h, 3, 9), b = entier(h, 3, n === 1 ? 9 : 15)
    ;[sujet, r] = [`${a} + ${b}`, a + b]
  } else if (n <= 4) {
    const a = entier(h, 21, 60), b = entier(h, 6, 19)
    ;[sujet, r] = tirer(h) < 0.5 ? [`${a} + ${b}`, a + b] : [`${a} − ${b}`, a - b]
  } else if (n <= 6) {
    const a = entier(h, 3, 9), b = entier(h, 4, n === 5 ? 9 : 12)
    ;[sujet, r] = [`${a} × ${b}`, a * b]
  } else if (n <= 8) {
    const a = entier(h, 12, 29), b = entier(h, 3, 6)
    ;[sujet, r] = [`${a} × ${b}`, a * b]
  } else {
    const a = entier(h, 6, 12), b = entier(h, 6, 9), c = entier(h, 5, 19)
    ;[sujet, r] = tirer(h) < 0.5 ? [`${a} × ${b} + ${c}`, a * b + c] : [`${a} × ${b} − ${c}`, a * b - c]
  }
  return { type: 'calcul', consigne: TEXTES.portes.calcul, sujet, ...ranger(h, texte(r), nombresFaux(h, r, n <= 2 ? [1, 2] : [1, 2, 10])) }
}

function couleur(h: Hasard, n: number): Porte {
  const [mot, encre, autre] = melanger(h, ENCRES)
  // À partir du niveau 4, la consigne peut s'inverser.
  const lireLeMot = n >= 4 && tirer(h) < 0.4
  const [bon, piege] = lireLeMot ? [mot, encre] : [encre, mot]
  return {
    type: 'couleur', consigne: lireLeMot ? TEXTES.portes.mot : TEXTES.portes.encre,
    sujet: mot.nom, encre: encre.code, ...ranger(h, texte(bon.nom), [texte(piege.nom), texte(autre.nom)]),
  }
}

function memoire(h: Hasard, n: number, vus: Symbole[]): Porte {
  const rang = n >= 4 && vus.length >= 2 && tirer(h) < 0.6 ? 2 : 1
  const bon = vus[vus.length - rang]
  const recents = [...new Set(vus.slice(-4))].filter((s) => s !== bon)
  const autres = melanger(h, SYMBOLES.filter((s) => s !== bon && !recents.includes(s)))
  // Plus le niveau monte, plus les mauvaises réponses ont été vues récemment.
  const faux = n >= 3 ? [...melanger(h, recents), ...autres] : [...autres, ...recents]
  return {
    type: 'memoire', consigne: rang === 1 ? TEXTES.portes.dernier : TEXTES.portes.avantDernier, sujet: '',
    ...ranger(h, { symbole: bon }, [{ symbole: faux[0] }, { symbole: faux[1] }]),
  }
}

function intrus(h: Hasard, n: number): Porte {
  if (n <= 5) {
    const [a, b] = n >= 4 ? choisir(h, CATEGORIES_PROCHES) : melanger(h, Object.keys(CATEGORIES))
    const [x, y] = melanger(h, CATEGORIES[a])
    return { type: 'intrus', consigne: TEXTES.portes.intrus, sujet: '', ...ranger(h, texte(choisir(h, CATEGORIES[b])), [texte(x), texte(y)]) }
  }
  const m = n === 6 ? 2 : choisir(h, n === 7 ? [3, 5] : n === 8 ? [3, 4] : [6, 7, 8])
  const [a, b, c] = melanger(h, [4, 5, 6, 7, 8, 9, 11, 12])
  const faux = c * m + entier(h, 1, m - 1)
  return {
    type: 'intrus', consigne: m === 2 ? TEXTES.portes.impair : TEXTES.portes.pasMultiple(m), sujet: '',
    ...ranger(h, texte(faux), [texte(a * m), texte(b * m)]),
  }
}

function suite(h: Hasard, n: number): Porte {
  let s: number[]
  const a = entier(h, 1, 9)
  if (n <= 2) { const p = entier(h, 2, n === 1 ? 5 : 9); s = [0, 1, 2, 3, 4].map((i) => a + i * p) }
  else if (n <= 4) { const p = entier(h, 3, 9); s = [0, 1, 2, 3, 4].map((i) => a + 50 - i * p) }
  else if (n <= 6) { const d = entier(h, 2, 5); s = [0, 1, 2, 3, 4].map((i) => d * 2 ** i) }
  else if (n <= 8) { const p = entier(h, 1, 4); s = [0, 1, 2, 3, 4].map((i) => a + (i * (i + 1) / 2) * p) }
  else { const b = a + entier(h, 1, 5); s = [a, b, a + b, a + 2 * b, 2 * a + 3 * b] }
  const bon = s[4], pas = s[3] - s[2]
  // Autres suites qu'un joueur pourrait défendre : elles ne sont jamais proposées comme fausses réponses.
  const defendables = [s[2] + s[3], s[3] + 2 * pas - (s[2] - s[1])]
  // L'erreur classique est de répéter le dernier écart : c'est un bon piège.
  const pieges = [s[3] + pas].filter((p) => p !== bon && p > 0 && !defendables.includes(p))
  const [x, y] = nombresFaux(h, bon, [1, 2, 3], [...pieges, ...defendables])
  return {
    type: 'suite', consigne: TEXTES.portes.suite, sujet: `${s.slice(0, 4).join('   ')}   ?`,
    ...ranger(h, texte(bon), [pieges.length ? texte(pieges[0]) : x, y]),
  }
}

function espagnol(h: Hasard, n: number): Porte {
  const connus = MOTS_ESPAGNOLS.slice(0, Math.min(MOTS_ESPAGNOLS.length, 5 + n * 3))
  const [bon, x, y] = melanger(h, connus)
  return { type: 'espagnol', consigne: TEXTES.portes.espagnol, sujet: bon[0], ...ranger(h, texte(bon[1]), [texte(x[1]), texte(y[1])]) }
}

export function porteSouvenir(h: Hasard, page: number): Porte {
  const { question, reponses: [bon, x, y] } = CARNET[page - 1]
  return { type: 'souvenir', page, consigne: question, sujet: '', ...ranger(h, texte(bon), [texte(x), texte(y)]) }
}

export function creerPorte(h: Hasard, type: TypePorte, niveau: number, vus: Symbole[]): Porte {
  if (type === 'memoire') return memoire(h, niveau, vus)
  const porte = { calcul, couleur, intrus, suite, espagnol }[type](h, niveau)
  porte.embleme = choisir(h, SYMBOLES.filter((s) => s !== vus[vus.length - 1]))
  return porte
}

export function typeSuivant(h: Hasard, dernier: Porte['type'] | null, vus: Symbole[]): TypePorte {
  return choisir(h, TYPES_PORTE.filter((t) => t !== dernier && (t !== 'memoire' || vus.length >= 2)))
}
