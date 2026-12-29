// Générateurs et solveurs des énigmes. Aucun affichage ici, tout l'état est du JSON.
import { MOSAIQUES } from '../contenu/mosaiques'
import { choisir, entier, melanger, tirer, type Hasard } from './hasard'

// ---------- Le Cadenas ----------
export interface Ligne { essai: string; bien: number; mal: number }
export interface Cadenas { code: string; lignes: Ligne[]; saisie: string }

export function noter(code: string, essai: string): Omit<Ligne, 'essai'> {
  let bien = 0, communs = 0
  for (let i = 0; i < essai.length; i++) {
    if (essai[i] === code[i]) bien++
    if (code.includes(essai[i])) communs++
  }
  return { bien, mal: communs - bien }
}
export function codes(longueur: number): string[] {
  let r = ['']
  for (let i = 0; i < longueur; i++) r = r.flatMap((p) => [...'0123456789'].filter((c) => !p.includes(c)).map((c) => p + c))
  return r
}
const colle = (code: string, l: Ligne) => { const n = noter(code, l.essai); return n.bien === l.bien && n.mal === l.mal }
export const solutionsCadenas = (lignes: Ligne[], longueur: number) => codes(longueur).filter((c) => lignes.every((l) => colle(c, l)))
export const lignesFausses = (c: Cadenas, essai: string) => c.lignes.flatMap((l, i) => (colle(essai, l) ? [] : [i]))

export function creerCadenas(h: Hasard, n: number): Cadenas {
  const longueur = n <= 3 ? 3 : n <= 7 ? 4 : 5
  const tous = codes(longueur)
  for (;;) {
    const code = choisir(h, tous)
    let restants = tous
    let lignes: Ligne[] = []
    while (restants.length > 1 && lignes.length < 9) {
      let meilleur: { l: Ligne; r: string[] } | null = null
      for (let i = 0; i < 4; i++) {
        const essai = choisir(h, tous)
        const l = { essai, ...noter(code, essai) }
        if (l.bien + l.mal === longueur) continue // trop proche de la solution
        const r = restants.filter((c) => colle(c, l))
        if (!meilleur || r.length < meilleur.r.length) meilleur = { l, r }
      }
      if (meilleur && meilleur.r.length < restants.length) { lignes.push(meilleur.l); restants = meilleur.r }
    }
    if (restants.length > 1) continue
    for (const l of [...lignes]) {
      const sans = lignes.filter((x) => x !== l)
      if (solutionsCadenas(sans, longueur).length === 1) lignes = sans
    }
    if (lignes.length <= 6) return { code, lignes, saisie: '' }
  }
}

// ---------- Les Canaux ----------
// Chaque case est un masque d'ouvertures : nord 1, est 2, sud 4, ouest 8. L'eau entre par l'ouest de la source.
export interface Canaux { n: number; source: number; cases: number[]; solution: number[]; fixes: boolean[] }
export const tourner = (m: number) => ((m << 1) | (m >> 3)) & 15
const oppose = (d: number) => ((d << 2) | (d >> 2)) & 15
function voisin(i: number, d: number, n: number) {
  const c = i % n
  if (d === 1) return i >= n ? i - n : -1
  if (d === 2) return c < n - 1 ? i + 1 : -1
  if (d === 4) return i < n * (n - 1) ? i + n : -1
  return c > 0 ? i - 1 : -1
}
export function mouillees(k: Canaux, cases = k.cases): boolean[] {
  const eau = Array<boolean>(k.n * k.n).fill(false)
  if (!(cases[k.source] & 8)) return eau
  const pile = [k.source]
  eau[k.source] = true
  while (pile.length) {
    const i = pile.pop()!
    for (const d of [1, 2, 4, 8]) {
      const v = cases[i] & d ? voisin(i, d, k.n) : -1
      if (v >= 0 && !eau[v] && cases[v] & oppose(d)) { eau[v] = true; pile.push(v) }
    }
  }
  return eau
}
export const jardins = (k: Canaux) => k.solution.flatMap((m, i) => ([1, 2, 4, 8].includes(m) ? [i] : []))
export const canauxResolus = (k: Canaux, cases = k.cases) => { const e = mouillees(k, cases); return jardins(k).every((i) => e[i]) }
export function creerCanaux(h: Hasard, niveau: number): Canaux {
  const n = niveau <= 2 ? 4 : niveau <= 5 ? 5 : niveau <= 8 ? 6 : 7
  const source = entier(h, 0, n - 1) * n
  const solution = Array<number>(n * n).fill(0)
  const pris = new Set([source]), actifs = [source]
  while (actifs.length) {
    // Surtout le dernier creusé (longs canaux), parfois un autre (embranchements).
    const k = tirer(h) < 0.72 ? actifs.length - 1 : entier(h, 0, actifs.length - 1)
    const i = actifs[k]
    const libres = [1, 2, 4, 8].filter((d) => { const v = voisin(i, d, n); return v >= 0 && !pris.has(v) })
    if (!libres.length) { actifs.splice(k, 1); continue }
    const d = choisir(h, libres), v = voisin(i, d, n)
    solution[i] |= d; solution[v] |= oppose(d)
    pris.add(v); actifs.push(v)
  }
  solution[source] |= 8
  const k: Canaux = { n, source, cases: [], solution, fixes: solution.map(() => false) }
  do k.cases = solution.map((m) => { for (let t = entier(h, 0, 3); t > 0; t--) m = tourner(m); return m })
  while (jardins(k).filter((i) => mouillees(k)[i]).length > 1)
  return k
}

// ---------- Les Azulejos : sudoku 6x6, blocs de 2 lignes sur 3 colonnes ----------
export interface Azulejos { solution: number[]; donnees: boolean[]; cases: number[]; choisie: number } // -1 : vide
const bloc = (i: number) => Math.floor(i / 12) * 2 + Math.floor((i % 6) / 3)
const GROUPES: number[][] = [0, 1, 2, 3, 4, 5].flatMap((k) => {
  const t = [...Array(36).keys()]
  return [t.filter((i) => Math.floor(i / 6) === k), t.filter((i) => i % 6 === k), t.filter((i) => bloc(i) === k)]
})
export const voisins = [...Array(36).keys()].map((i) => [...new Set(GROUPES.filter((g) => g.includes(i)).flat())].filter((j) => j !== i))
const permis = (g: number[], i: number) => [0, 1, 2, 3, 4, 5].filter((v) => voisins[i].every((j) => g[j] !== v))

// Prochaine case certaine, par déduction pure. Le motif permet d'expliquer l'indice.
export function deduire(g: number[]): { i: number; v: number; raison: 'seul' | 'place' } | null {
  const vides = g.flatMap((v, i) => (v < 0 ? [i] : []))
  for (const i of vides) { const p = permis(g, i); if (p.length === 1) return { i, v: p[0], raison: 'seul' } }
  for (const gr of GROUPES) for (let v = 0; v < 6; v++) {
    if (gr.some((i) => g[i] === v)) continue
    const p = gr.filter((i) => g[i] < 0 && permis(g, i).includes(v))
    if (p.length === 1) return { i: p[0], v, raison: 'place' }
  }
  return null
}
export function resoudreAzulejos(g: number[]): number[] | null {
  g = [...g]
  for (;;) {
    if (g.every((v) => v >= 0)) return g
    const d = deduire(g)
    if (!d) return null
    g[d.i] = d.v
  }
}
export function creerAzulejos(h: Hasard, niveau: number): Azulejos {
  const lignes = melanger(h, [0, 1, 2]).flatMap((b) => melanger(h, [0, 1]).map((r) => b * 2 + r))
  const colonnes = melanger(h, [0, 1]).flatMap((b) => melanger(h, [0, 1, 2]).map((c) => b * 3 + c))
  const s = melanger(h, [0, 1, 2, 3, 4, 5])
  const solution = lignes.flatMap((r) => colonnes.map((c) => s[(3 * (r % 2) + Math.floor(r / 2) + c) % 6]))
  const cases = [...solution]
  const cible = Math.max(11, Math.round(24 - 1.4 * niveau))
  let reste = 36
  for (const i of melanger(h, [...Array(36).keys()])) {
    if (reste <= cible) break
    const v = cases[i]
    cases[i] = -1
    if (resoudreAzulejos(cases)) reste--
    else cases[i] = v
  }
  return { solution, donnees: cases.map((v) => v >= 0), cases, choisie: -1 }
}
export const conflits = (a: Azulejos) => a.cases.map((v, i) => v >= 0 && voisins[i].some((j) => a.cases[j] === v))

// ---------- La Mosaïque : nonogramme ----------
export interface Mosaique { n: number; nom: string; image: boolean[]; cases: number[] } // 0 vide, 1 posé, 2 croix
export const longueurs = (l: boolean[]) => l.map((b) => (b ? '#' : ' ')).join('').split(/ +/).filter(Boolean).map((s) => s.length)
export const ligneDe = <T>(t: T[], n: number, k: number) => t.slice(k * n, k * n + n)
export const colonneDe = <T>(t: T[], n: number, k: number) => t.filter((_, i) => i % n === k)
export const chiffres = (image: boolean[], n: number) => {
  const t = [...Array(n).keys()]
  return { lignes: t.map((k) => longueurs(ligneDe(image, n, k))), colonnes: t.map((k) => longueurs(colonneDe(image, n, k))) }
}
const dispositions = new Map<string, boolean[][]>()
function possibles(n: number, c: number[]): boolean[][] {
  const cle = n + ':' + c
  if (!dispositions.has(cle)) dispositions.set(cle, [...Array(1 << n).keys()].map((m) => [...Array(n).keys()].map((i) => !!(m & (1 << i)))).filter((l) => String(longueurs(l)) === String(c)))
  return dispositions.get(cle)!
}
// Résolution ligne par ligne, sans aucun pari. null si elle se bloque.
export function resoudreMosaique(n: number, { lignes, colonnes }: ReturnType<typeof chiffres>): boolean[] | null {
  const g: (boolean | null)[] = Array(n * n).fill(null)
  for (let bouge = true; bouge;) {
    bouge = false
    for (let k = 0; k < 2 * n; k++) {
      const idx = [...Array(n).keys()].map((j) => (k < n ? k * n + j : j * n + k - n))
      const p = possibles(n, k < n ? lignes[k] : colonnes[k - n]).filter((l) => l.every((b, j) => g[idx[j]] === null || g[idx[j]] === b))
      idx.forEach((i, j) => {
        if (g[i] === null && p.length && p.every((l) => l[j] === p[0][j])) { g[i] = p[0][j]; bouge = true }
      })
    }
  }
  return g.includes(null) ? null : (g as boolean[])
}
export function creerMosaique(h: Hasard, niveau: number): Mosaique {
  const n = niveau <= 2 ? 5 : niveau <= 4 ? 6 : niveau <= 6 ? 7 : 8
  const dessins = MOSAIQUES.filter((m) => m.image.length === n)
  if (dessins.length && tirer(h) < 0.6) {
    const m = choisir(h, dessins)
    return { n, nom: m.nom, image: [...m.image.join('')].map((c) => c === '#'), cases: Array(n * n).fill(0) }
  }
  for (;;) {
    // Motif symétrique, comme un carreau de faïence.
    const demi = Math.ceil(n / 2), haut = tirer(h) < 0.5
    const m = [...Array(demi * n)].map(() => tirer(h) < 0.6)
    const image = [...Array(n * n).keys()].map((i) => {
      const l = Math.floor(i / n), c = Math.min(i % n, n - 1 - (i % n))
      return m[(haut ? Math.min(l, n - 1 - l) : l) * demi + c]
    })
    const c = chiffres(image, n)
    if ([...c.lignes, ...c.colonnes].some((x) => !x.length)) continue
    if (resoudreMosaique(n, c)) return { n, nom: '', image, cases: Array(n * n).fill(0) }
  }
}
export const mosaiqueResolue = (m: Mosaique) => {
  const a = chiffres(m.cases.map((c) => c === 1), m.n), b = chiffres(m.image, m.n)
  return JSON.stringify(a) === JSON.stringify(b)
}

// ---------- Les Cloches ----------
export interface Cloches { suite: number[]; longueur: number; rendues: number }
export function creerCloches(h: Hasard, niveau: number): Cloches {
  const debut = niveau <= 3 ? 3 : 4, fin = Math.min(9, debut + 2 + Math.floor(niveau / 3))
  const suite: number[] = []
  while (suite.length < fin) { const x = entier(h, 0, 4); if (x !== suite.at(-1)) suite.push(x) }
  return { suite, longueur: debut, rendues: 0 }
}
