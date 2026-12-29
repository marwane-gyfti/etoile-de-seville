// Les mécanismes des coffrets. Chaque type a un état JSON, un geste (agir ou tirer), un test et une solution.
export type Meca =
  | { t: 'roues'; roues: string[][]; sol: number[]; dep: number[]; tetes?: string[] }
  | { t: 'suite'; style: 'dieux' | 'lions'; sol: number[]; garde?: boolean } // garde : une erreur ne fait pas tout reprendre
  | { t: 'tuiles'; n: number; image: string; dep: number[] }
  | { t: 'arc'; dep: number[] }
  | { t: 'miroirs'; n: number; miroirs: number[]; sol: string; dep: string; ligne: number; cible: number }
  | { t: 'ordre'; style: 'jardin' | 'plomb' | 'phrase' | 'pieces' | 'routes'; val: string[]; cache?: string[]; sol: number[]; dep: number[] }
  | { t: 'anneaux'; n: number; sol: number[]; dep: number[]; lie: number[] } // l'anneau i entraîne l'anneau lie[i]
  | { t: 'clepsydre'; cap: number[]; dep: number[]; but: number }
  | { t: 'cavalier'; n: number; trous: number[]; grains: number[]; dep: number }
  | { t: 'cases'; style: 'symetrie' | 'conques' | 'moulins' | 'grenouille'; n: number; sol: number[]; fixe: number[] }
  | { t: 'balance'; charge: number; poids: number[] }
  | { t: 'glissiere'; n: number; blocs: { r: number; c: number; l: number; v: boolean }[] } // le bloc 0 doit sortir à droite
  | { t: 'engrenages'; axes: [number, number][]; rayons: number[]; bout: [number, number] } // rayons des deux roues fixes, axes 0 et 1
  | { t: 'trace'; pts: [number, number][]; aretes: [number, number][] }
  | { t: 'nettete'; sol: number[]; dep: number[] }
  | { t: 'tours'; bords: number[][]; sol: number[] } // haut, droite, bas, gauche, 0 = rien d'écrit
  | { t: 'heure'; style: 'solaire' | 'vents' | 'horloge'; h: number; m: number; dep: [number, number] }
  | { t: 'nim'; n: number }

export type P<K extends Meca['t']> = Extract<Meca, { t: K }>
export interface Point { x: number; y: number }
export interface Regle<M = any, S = any> {
  depart(p: M): S
  ok(p: M, e: S): boolean
  solution(p: M): S
  // Un toucher. Renvoie « faux » quand le geste est refusé ou contredit la solution.
  agir?(p: M, e: S, i: number): 'faux' | void
  // Un glissé : base est l'état au début du geste, de et a sont en coordonnées 300 x 300.
  tirer?(p: M, e: S, i: number, base: S, de: Point, a: Point): void
}

const tour = (x: number, n: number) => ((x % n) + n) % n
const egal = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i])
const angle = (a: Point) => tour((Math.atan2(a.x - 150, 150 - a.y) * 180) / Math.PI, 360)
const bascule = (l: number[], i: number) => { const k = l.indexOf(i); if (k < 0) l.push(i); else l.splice(k, 1) }

const roues: Regle<P<'roues'>, { v: number[] }> = {
  depart: (p) => ({ v: [...p.dep] }),
  ok: (p, e) => egal(e.v, p.sol),
  solution: (p) => ({ v: [...p.sol] }),
  agir(p, e, i) { const k = i >> 1; e.v[k] = tour(e.v[k] + (i & 1 ? 1 : -1), p.roues[k].length) },
}
const suite: Regle<P<'suite'>, { n: number }> = {
  depart: () => ({ n: 0 }),
  ok: (p, e) => e.n === p.sol.length,
  solution: (p) => ({ n: p.sol.length }),
  agir(p, e, i) {
    if (p.sol[e.n] === i) return void e.n++
    if (p.sol.slice(0, e.n).includes(i)) return
    if (!p.garde) e.n = 0
    return 'faux'
  },
}
const tuiles: Regle<P<'tuiles'>, { r: number[] }> = {
  depart: (p) => ({ r: [...p.dep] }),
  ok: (_, e) => e.r.every((r) => r % 4 === 0),
  solution: (p) => ({ r: p.dep.map(() => 0) }),
  agir(_, e, i) { e.r[i]++ }, // jamais ramené à zéro, pour que la rotation affichée aille toujours dans le même sens
}
const arc: Regle<P<'arc'>, { on: number[] }> = {
  depart: (p) => ({ on: [...p.dep] }),
  ok: (_, e) => e.on.every((x, i) => x === (i + 1) % 2),
  solution: (p) => ({ on: p.dep.map((_, i) => (i + 1) % 2) }),
  agir(_, e, i) { for (const j of [i - 1, i, i + 1]) if (j in e.on) e.on[j] ^= 1 },
}

// Le rayon entre par la gauche. Renvoie les cases traversées, dans l'ordre.
export function rayon(p: P<'miroirs'>, m: string): { chemin: [number, number][]; touche: boolean } {
  let r = p.ligne, c = 0, dr = 0, dc = 1
  const chemin: [number, number][] = [[r, -1]]
  for (let k = 0; k < 80 && r >= 0 && c >= 0 && r < p.n && c < p.n; k++) {
    chemin.push([r, c])
    const i = r * p.n + c
    if (i === p.cible) return { chemin, touche: true }
    const j = p.miroirs.indexOf(i)
    if (j >= 0) [dr, dc] = m[j] === '/' ? [-dc, -dr] : [dc, dr]
    r += dr; c += dc
  }
  chemin.push([r, c])
  return { chemin, touche: false }
}
const miroirs: Regle<P<'miroirs'>, { m: string }> = {
  depart: (p) => ({ m: p.dep }),
  ok: (p, e) => rayon(p, e.m).touche,
  solution: (p) => ({ m: p.sol }),
  agir(p, e, i) { const j = p.miroirs.indexOf(i); if (j >= 0) e.m = [...e.m].map((x, k) => (k === j ? (x === '/' ? '\\' : '/') : x)).join('') },
}
const ordre: Regle<P<'ordre'>, { o: number[]; choisi: number }> = {
  depart: (p) => ({ o: [...p.dep], choisi: -1 }),
  // On compare ce qui est écrit : deux lettres identiques sont interchangeables.
  ok: (p, e) => e.o.every((x, i) => p.val[x] === p.val[p.sol[i]]),
  solution: (p) => ({ o: [...p.sol], choisi: -1 }),
  agir(_, e, i) {
    if (e.choisi < 0) return void (e.choisi = i)
    ;[e.o[i], e.o[e.choisi]] = [e.o[e.choisi], e.o[i]]
    e.choisi = -1
  },
}
const anneaux: Regle<P<'anneaux'>, { v: number[] }> = {
  depart: (p) => ({ v: [...p.dep] }),
  ok: (p, e) => e.v.every((x, i) => tour(x - p.sol[i], p.n) === 0),
  solution: (p) => ({ v: [...p.sol] }),
  tirer(p, e, i, base, de, a) {
    // Écart d'angle ramené entre -180 et 180, puis arrondi au cran.
    const k = Math.round((tour(angle(a) - angle(de) + 180, 360) - 180) / (360 / p.n))
    e.v = [...base.v]
    e.v[i] += k
    if (p.lie[i] >= 0) e.v[p.lie[i]] += k
  },
}
const clepsydre: Regle<P<'clepsydre'>, { v: number[]; de: number }> = {
  depart: (p) => ({ v: [...p.dep], de: -1 }),
  ok: (p, e) => e.v.includes(p.but),
  solution: (p) => {
    // Plus court enchaînement de transvasements.
    const file = [p.dep], vus = new Set([p.dep.join()])
    for (const v of file) {
      if (v.includes(p.but)) return { v, de: -1 }
      for (let a = 0; a < v.length; a++) for (let b = 0; b < v.length; b++) if (a !== b) {
        const w = verser(p.cap, v, a, b)
        if (!vus.has(w.join())) { vus.add(w.join()); file.push(w) }
      }
    }
    throw new Error('clepsydre sans solution')
  },
  agir(p, e, i) {
    if (i === 9) { e.v = [...p.dep]; e.de = -1; return }
    if (e.de < 0) { if (e.v[i]) e.de = i; return }
    if (e.de !== i) e.v = verser(p.cap, e.v, e.de, i)
    e.de = -1
  },
}
function verser(cap: number[], v: number[], a: number, b: number) {
  const w = [...v], q = Math.min(w[a], cap[b] - w[b])
  w[a] -= q; w[b] += q
  return w
}
export const saut = (n: number, a: number, b: number) => {
  const dr = Math.abs(Math.floor(a / n) - Math.floor(b / n)), dc = Math.abs((a % n) - (b % n))
  return dr * dc === 2
}
const cavalier: Regle<P<'cavalier'>, { c: number; pris: number[] }> = {
  depart: (p) => ({ c: p.dep, pris: [] }),
  ok: (p, e) => e.pris.length === p.grains.length,
  solution: (p) => ({ c: p.grains[p.grains.length - 1], pris: [...p.grains] }),
  agir(p, e, i) {
    if (p.trous.includes(i) || !saut(p.n, e.c, i)) return i === e.c ? undefined : 'faux'
    e.c = i
    if (p.grains.includes(i) && !e.pris.includes(i)) e.pris.push(i)
  },
}
const cases: Regle<P<'cases'>, { on: number[] }> = {
  depart: (p) => ({ on: p.fixe.filter((i) => p.sol.includes(i)) }),
  ok: (p, e) => e.on.length === p.sol.length && p.sol.every((i) => e.on.includes(i)),
  solution: (p) => ({ on: [...p.sol] }),
  agir(p, e, i) {
    if (p.fixe.includes(i)) return
    if (p.style === 'grenouille') { e.on = [i]; return p.sol[0] === i ? undefined : 'faux' }
    bascule(e.on, i)
  },
}
// Un poids va de la réserve (0) au plateau de droite (1), puis au plateau de gauche avec la charge (-1).
export const penche = (p: P<'balance'>, c: number[]) => p.poids.reduce((s, x, i) => s + x * c[i], 0) - p.charge
const balance: Regle<P<'balance'>, { c: number[] }> = {
  depart: (p) => ({ c: p.poids.map(() => 0) }),
  ok: (p, e) => penche(p, e.c) === 0,
  solution: (p) => {
    for (let k = 0; k < 3 ** p.poids.length; k++) {
      const c = p.poids.map((_, i) => (Math.floor(k / 3 ** i) % 3) - 1)
      if (penche(p, c) === 0) return { c }
    }
    throw new Error('balance sans solution')
  },
  agir(_, e, i) { e.c[i] = e.c[i] === 0 ? 1 : e.c[i] === 1 ? -1 : 0 },
}

// Positions des blocs le long de leur axe. Un bloc ne traverse jamais les autres.
const casesBloc = (p: P<'glissiere'>, v: number[], i: number) => {
  const b = p.blocs[i]
  return Array.from({ length: b.l }, (_, k) => (b.v ? (v[i] + k) * p.n + b.c : b.r * p.n + v[i] + k))
}
export function libre(p: P<'glissiere'>, v: number[], i: number, x: number): boolean {
  if (x < 0 || x + p.blocs[i].l > p.n) return false
  const w = v.map((y, k) => (k === i ? x : y)), moi = casesBloc(p, w, i)
  return !p.blocs.some((_, k) => k !== i && casesBloc(p, w, k).some((c) => moi.includes(c)))
}
export function sortir(p: P<'glissiere'>): number[][] {
  const debut = p.blocs.map((b) => (b.v ? b.r : b.c)), file: { v: number[]; avant: number }[] = [{ v: debut, avant: -1 }], vus = new Set([debut.join()])
  for (let k = 0; k < file.length; k++) {
    const { v } = file[k]
    if (glissiere.ok(p, { v })) { const r = []; for (let j = k; j >= 0; j = file[j].avant) r.unshift(file[j].v); return r }
    for (let i = 0; i < v.length; i++) for (const s of [-1, 1]) for (let x = v[i] + s; libre(p, v, i, x); x += s) {
      const w = v.map((y, j) => (j === i ? x : y)), cle = w.join()
      if (!vus.has(cle)) { vus.add(cle); file.push({ v: w, avant: k }) }
    }
  }
  return []
}
const glissiere: Regle<P<'glissiere'>, { v: number[] }> = {
  depart: (p) => ({ v: p.blocs.map((b) => (b.v ? b.r : b.c)) }),
  ok: (p, e) => e.v[0] === p.n - p.blocs[0].l,
  solution: (p) => ({ v: sortir(p).at(-1)! }),
  tirer(p, e, i, base, de, a) {
    const but = base.v[i] + Math.round(((p.blocs[i].v ? a.y - de.y : a.x - de.x) * p.n) / 276)
    while (e.v[i] !== but) {
      const x = e.v[i] + Math.sign(but - e.v[i])
      if (!libre(p, e.v, i, x)) break
      e.v[i] = x
    }
  },
}

// Deux roues s'entraînent quand leurs bords se touchent, et se coincent quand elles se chevauchent.
export function transmission(p: P<'engrenages'>, pose: number[]): { mus: number[]; coince: boolean } {
  const r = (a: number) => (a < 2 ? p.bout[a] : pose[a] >= 0 ? p.rayons[pose[a]] : 0)
  const ecart = (a: number, b: number) => Math.hypot(p.axes[a][0] - p.axes[b][0], p.axes[a][1] - p.axes[b][1]) - r(a) - r(b)
  const la = p.axes.map((_, a) => a).filter((a) => r(a) > 0), mus = [0]
  const coince = la.some((a) => la.some((b) => b > a && ecart(a, b) < -3))
  for (const a of mus) for (const b of la) if (!mus.includes(b) && Math.abs(ecart(a, b)) <= 3) mus.push(b)
  return { mus: coince ? [] : mus, coince }
}
const engrenages: Regle<P<'engrenages'>, { pose: number[]; choisi: number }> = {
  depart: (p) => ({ pose: p.axes.map(() => -1), choisi: -1 }),
  ok: (p, e) => transmission(p, e.pose).mus.includes(1),
  solution: (p) => {
    // Essai de toutes les poses : peu de roues, peu d'axes.
    const essai = (a: number, pose: number[]): number[] | null => {
      if (transmission(p, pose).mus.includes(1)) return pose
      if (a >= p.axes.length) return null
      for (let k = -1; k < p.rayons.length; k++) {
        if (k >= 0 && pose.includes(k)) continue
        const r = essai(a + 1, pose.map((x, j) => (j === a ? k : x)))
        if (r) return r
      }
      return null
    }
    return { pose: essai(2, p.axes.map(() => -1))!, choisi: -1 }
  },
  // i < 10 : un axe. i >= 10 : une roue de la réserve.
  agir(_, e, i) {
    if (i >= 10) { const k = i - 10, a = e.pose.indexOf(k); if (a >= 0) e.pose[a] = -1; e.choisi = e.choisi === k ? -1 : k; return }
    if (i < 2) return
    if (e.choisi < 0) { e.choisi = e.pose[i]; e.pose[i] = -1; return }
    const avant = e.pose[i]
    e.pose[i] = e.choisi
    e.choisi = avant
  },
}

const cle = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`)
export const parcourues = (chemin: number[]) => chemin.slice(1).map((b, i) => cle(chemin[i], b))
const trace: Regle<P<'trace'>, { chemin: number[] }> = {
  depart: () => ({ chemin: [] }),
  ok: (p, e) => e.chemin.length === p.aretes.length + 1,
  solution: (p) => {
    const essai = (c: number[]): number[] | null => {
      if (c.length === p.aretes.length + 1) return c
      for (const [a, b] of p.aretes) for (const [x, y] of [[a, b], [b, a]])
        if (x === c.at(-1) && !parcourues(c).includes(cle(x, y))) { const r = essai([...c, y]); if (r) return r }
      return null
    }
    for (let i = 0; i < p.pts.length; i++) { const r = essai([i]); if (r) return { chemin: r } }
    throw new Error('figure impossible')
  },
  agir(p, e, i) {
    if (i === 99) { e.chemin = []; return }
    const ici = e.chemin.at(-1)
    if (ici === undefined) { e.chemin.push(i); return }
    if (ici === i) { e.chemin.pop(); return }
    const k = cle(ici, i)
    if (!p.aretes.some(([a, b]) => cle(a, b) === k) || parcourues(e.chemin).includes(k)) return 'faux'
    e.chemin.push(i)
  },
}
const nettete: Regle<P<'nettete'>, { v: number[] }> = {
  depart: (p) => ({ v: [...p.dep] }),
  ok: (p, e) => e.v.every((x, i) => Math.abs(x - p.sol[i]) < 0.035),
  solution: (p) => ({ v: [...p.sol] }),
  tirer(_, e, i, base, de, a) { e.v[i] = Math.max(0, Math.min(1, base.v[i] + (a.x - de.x) / 220)) },
}
// Nombre de tours visibles le long d'une ligne : une tour cache toutes les plus basses derrière elle.
export const vues = (l: number[]) => l.filter((x, i) => l.slice(0, i).every((y) => y < x)).length
export function lignesTours(v: number[]): number[][] {
  const col = (c: number) => [0, 1, 2, 3].map((r) => v[r * 4 + c]), lig = (r: number) => v.slice(r * 4, r * 4 + 4)
  const q = [0, 1, 2, 3]
  return [q.map((c) => vues(col(c))), q.map((r) => vues(lig(r).reverse())), q.map((c) => vues(col(c).reverse())), q.map((r) => vues(lig(r)))]
}
export const toursOk = (bords: number[][], v: number[]) => {
  const q = [0, 1, 2, 3]
  if (!q.every((r) => new Set(v.slice(r * 4, r * 4 + 4)).size === 4) || !q.every((c) => new Set(q.map((r) => v[r * 4 + c])).size === 4) || v.includes(0)) return false
  return lignesTours(v).every((l, i) => l.every((x, j) => !bords[i][j] || bords[i][j] === x))
}
const tours: Regle<P<'tours'>, { v: number[] }> = {
  depart: () => ({ v: Array(16).fill(0) }),
  ok: (p, e) => toursOk(p.bords, e.v),
  solution: (p) => ({ v: [...p.sol] }),
  agir(_, e, i) { e.v[i] = (e.v[i] + 1) % 5 },
}
const heure: Regle<P<'heure'>, { h: number; m: number }> = {
  depart: (p) => ({ h: p.dep[0], m: p.dep[1] }),
  ok: (p, e) => e.h === p.h && e.m === p.m,
  solution: (p) => ({ h: p.h, m: p.m }),
  // 0 : la petite aiguille, qui avance avec les minutes. 1 : la grande. Les minutes vont de cinq en cinq.
  tirer(p, e, i, _base, _de, a) {
    if (i === 1) e.m = (Math.round(angle(a) / 30) % 12) * 5
    else if (p.style === 'vents') e.h = Math.round(angle(a) / 45) % 8
    else e.h = tour(Math.round(angle(a) / 30 - e.m / 60), 12)
  },
}
const nim: Regle<P<'nim'>, { r: number; cloche: number; fin: '' | 'gagne' | 'perdu' }> = {
  depart: (p) => ({ r: p.n, cloche: 0, fin: '' }),
  ok: (_, e) => e.fin === 'gagne',
  solution: () => ({ r: 0, cloche: 0, fin: 'gagne' }),
  // 1 à 3 : raisins pris. 4 : la cloche commence. 5 : nouvelle grappe.
  agir(p, e, i) {
    if (i === 5) return void Object.assign(e, nim.depart(p))
    if (e.fin || (i < 4 && i > e.r) || (i === 4 && e.r !== p.n)) return
    if (i < 4) { e.r -= i; if (!e.r) { e.fin = 'gagne'; return } }
    e.cloche = e.r % 4 || 1
    e.r -= e.cloche
    if (!e.r) e.fin = 'perdu'
  },
}

export const REGLES: Record<Meca['t'], Regle> = {
  roues, suite, tuiles, arc, miroirs, ordre, anneaux, clepsydre, cavalier, cases, balance, glissiere, engrenages, trace, nettete, tours, heure, nim,
}
