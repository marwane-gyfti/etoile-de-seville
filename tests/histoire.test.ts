import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { CARNET } from '../src/contenu/carnet'
import { ANNEAU, BAC, BALANCE, CARTE, FRISE, REBUS, TEMOINS } from '../src/contenu/epreuves'
import { chapitre, CHEMINS, PAGE_FINALE, PAS, pasSuivant, trouverPas, visibles, type Choix } from '../src/contenu/histoire'
import { avancer, creerCourse, geste } from '../src/logique/course'
import * as G from '../src/logique/enigmes'
import * as R from '../src/logique/epreuves'
import { charger, CLE, enregistrer, neuve } from '../src/logique/sauvegarde'
import { lirePage, noterSouvenir, souvenirDu, type Souvenirs } from '../src/logique/souvenirs'

// Le dessin n'existe pas hors du navigateur, seul le registre des jeux est utile ici.
vi.stubGlobal('Path2D', class {})
const { JEUX } = await import('../src/jeux/index')

const mots = (t: string) => t.split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length
const enigmes = PAS.filter((p) => p.type === 'enigme')
const choix = PAS.filter((p) => p.type === 'choix')
const combinaisons = choix.reduce<Choix[]>((l, c) => l.flatMap((x) => c.options.map(([v]) => ({ ...x, [c.cle]: v }))), [{}])
const permutations = (l: number[]): number[][] => (l.length ? l.flatMap((x, i) => permutations(l.filter((_, j) => j !== i)).map((r) => [x, ...r])) : [[]])

test('la structure tient : identifiants uniques, douze énigmes, jeux connus', () => {
  expect(new Set(PAS.map((p) => p.id)).size).toBe(PAS.length)
  expect(enigmes.map((e) => e.id)).toEqual(['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '3.3', '3.4'])
  for (const p of PAS) if (p.type === 'enigme') { expect(JEUX[p.jeu].sorte).toBe('enigme'); expect(p.etat()).toBeTruthy() }
  for (const p of PAS) if (p.type === 'jeu' && p.jeu !== 'chevauchee') expect(JEUX[p.jeu].sorte).toBe('arcade')
  expect([...new Set(PAS.map((p) => chapitre(p.id)))]).toEqual([1, 2, 3])
})

test('douze combinaisons de choix : scènes de 4 à 6 bulles, 60 mots au plus, et une fin', () => {
  expect(combinaisons).toHaveLength(12)
  const fins = new Set<string>()
  for (const c of combinaisons) {
    const etat: Choix = {}
    let id = PAS[0].id, pas = 0
    const pages: number[] = []
    while (id !== 'fin') {
      expect(++pas).toBeLessThan(100)
      const p = trouverPas(id)!
      if (p.type === 'choix') etat[p.cle] = c[p.cle]
      if (p.type === 'enigme') pages.push(...p.pages) // jamais résolue : seulement passée
      if (p.type === 'scene') {
        const b = visibles(p.bulles, etat)
        expect(b.length, p.id).toBeGreaterThanOrEqual(4)
        expect(b.length, p.id).toBeLessThanOrEqual(6)
        expect(mots(b.map((x) => x.t).join(' ')), p.id).toBeLessThanOrEqual(60)
        if (p.id === 'c3-fin') { fins.add(b.map((x) => x.t).join()); expect(b.at(-1)!.t).toContain('L’étoile brille') }
      }
      id = pasSuivant(id)
    }
    expect([...pages, PAGE_FINALE]).toEqual(CARNET.map((_, i) => i + 1))
  }
  expect(fins.size).toBe(6)
})

test('une sauvegarde se recharge à chaque étape de l’histoire', () => {
  for (const p of PAS) {
    const m = new Map<string, string>(), st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
    const s = neuve()
    s.histoire = { etape: p.id, choix: { chemin: 'fleuve' }, aLire: [3], enCours: p.type === 'enigme' ? { id: p.jeu, niveau: 1, etat: p.etat(), aides: 1 } : null }
    enregistrer(st, s)
    expect(charger(st)).toEqual(s)
    expect(m.has(CLE)).toBe(true)
  }
})

test('énigmes à grille : solution unique', () => {
  const etat = (id: string) => { const p = trouverPas(id)!; return p.type === 'enigme' ? (p.etat() as any) : null }
  const c = etat('1.1')
  expect(G.solutionsCadenas(c.lignes, 3)).toEqual(['206'])
  expect(G.lignesFausses(c, '205').length).toBeGreaterThan(0)
  const k = etat('1.2')
  expect(k.n).toBe(5)
  expect(G.canauxResolus(k)).toBe(false)
  expect(G.canauxResolus({ ...k, cases: k.solution })).toBe(true)
  const a = etat('2.4')
  expect(G.resoudreAzulejos(a.cases)).toEqual(a.solution)
  const m = etat('3.3')
  expect(G.chiffres(m.image, 8).lignes).toEqual([[2], [2], [8], [6], [4], [6], [2, 2], [2, 2]])
  expect(G.chiffres(m.image, 8).colonnes).toEqual([[1, 1], [2, 3], [5], [6], [6], [5], [2, 3], [1, 1]])
  const s = etat('2.2')
  expect([s.longueur, s.suite.length]).toEqual([4, 7])
})

test('témoins, carte, frise, rébus et anneau', () => {
  expect([0, 1, 2].filter((q) => R.temoinsVrais(q) === 1)).toEqual([TEMOINS.solution])
  const arrets = R.arretsCarte()
  expect(arrets.map(R.lettreCarte).join('')).toBe(CARTE.mot)
  expect(CARTE.pas).toHaveLength(6)
  const bonnes = permutations([0, 1, 2, 3, 4]).filter((o) => !R.reglesFausses(o).length)
  expect(bonnes).toEqual([[0, 1, 2, 3, 4]])
  expect(R.reglesFausses(FRISE.depart).length).toBeGreaterThan(0)
  expect(R.cleRebus()).toBe(true)
  expect(REBUS.ordre.map((i) => REBUS.morceaux[i])).toEqual(['NO', 'MADEJA', 'DO'])
  const valeur = Object.fromEntries(ANNEAU.carreaux)
  const lus = [...ANNEAU.texte.toLowerCase().matchAll(/tour|cheval|fleuve/g)].map(([m]) => valeur[m === 'fleuve' ? 'vague' : m])
  expect(lus.join('')).toBe(ANNEAU.solution)
})

test('bac : 18 minutes est le minimum, et la solution affichée y arrive', () => {
  // Plus court chemin sur tous les états possibles.
  const vus = new Map<string, number>(), file = [R.creerBac()]
  let min = Infinity
  while (file.length) {
    const b = file.sort((x, y) => x.total - y.total).shift()!, cle = b.rives.join('') + b.lanterne
    if ((vus.get(cle) ?? Infinity) <= b.total) continue
    vus.set(cle, b.total)
    if (R.tousPasses(b)) { min = Math.min(min, b.total); continue }
    for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) {
      const n = structuredClone(b)
      R.choisirPorteur(n, i); if (j !== i) R.choisirPorteur(n, j)
      if (!n.choisis.length) continue
      R.traverser(n); file.push(n)
    }
  }
  expect(min).toBe(BAC.but)
  const b = R.creerBac()
  for (const trajet of [[0, 1], [0], [2, 3], [1], [0, 1]]) { trajet.forEach((i) => R.choisirPorteur(b, i)); R.traverser(b) }
  expect([R.tousPasses(b), b.total]).toEqual([true, 18])
})

test('balance : seule la méthode 3 contre 3 puis 1 contre 1 garantit le bon sac', () => {
  const jouer = (n1: number, choisir2: (b: R.Balance) => [number[], number[]]) => {
    const b = R.creerBalance()
    for (let i = 0; i < n1; i++) { b.places[i] = 'g'; b.places[i + n1] = 'd' }
    expect(R.peser(b)).toBe(true)
    const [g, d] = choisir2(b)
    g.forEach((i) => { b.places[i] = 'g' }); d.forEach((i) => { b.places[i] = 'd' })
    R.peser(b)
    return b
  }
  const bon = jouer(3, (b) => [[b.suspects[0]], [b.suspects[1]]])
  expect(bon.suspects).toHaveLength(1)
  expect(R.designer(bon, bon.suspects[0])).toBe(true)
  expect(R.designer(bon, (bon.suspects[0] + 1) % 9)).toBe(false)
  for (const n of [1, 2, 4]) expect(jouer(n, (b) => { const k = Math.max(1, Math.floor(b.suspects.length / 3)); return [b.suspects.slice(0, k), b.suspects.slice(k, 2 * k)] }).suspects.length, String(n)).toBeGreaterThan(1)
  const vide = R.creerBalance()
  expect(R.peser(vide)).toBe(false)
  vide.places[0] = 'g'
  expect(R.peser(vide)).toBe(false)
  expect(BALANCE.pesees).toBe(2)
})

test('Carnet : 40 à 70 mots, une étiquette, une source, une question lisible sur une porte', () => {
  const sources = readFileSync('SOURCES.md', 'utf8')
  expect(CARNET).toHaveLength(14)
  CARNET.forEach((p, i) => {
    expect(mots(p.texte), p.titre).toBeGreaterThanOrEqual(40)
    expect(mots(p.texte), p.titre).toBeLessThanOrEqual(70)
    expect(['Attesté', 'Légende', 'Discuté']).toContain(p.etiquette)
    const section = sources.split(/^## /m).find((s) => s.startsWith(`${i + 1}. ${p.titre}\n`))
    expect(section, p.titre).toMatch(/https:\/\//)
    expect(new Set(p.reponses).size).toBe(3)
    for (const r of p.reponses) expect(r.length, r).toBeLessThanOrEqual(10)
  })
})

test('portes Souvenir : jamais sur une page non lue, plus rares quand on sait', () => {
  const s: Souvenirs = {}
  for (let i = 0; i < 50; i++) expect(souvenirDu(s, true)).toBeNull()
  lirePage(s, 11)
  const niveaux = neuve().niveaux, vues: number[] = []
  const c = creerCourse('galop', 7, niveaux)
  let porte = 0
  for (let i = 0; i < 60 * 60 * 12; i++) for (const e of avancer(c, 1 / 60, niveaux, s)) {
    if (e.type !== 'question') continue
    porte++
    if (c.porte!.type === 'souvenir') { expect(c.porte!.page).toBe(11); expect(c.porte!.choix[c.porte!.bonne].texte).toBe('1522'); vues.push(porte); c.voie = c.x = c.porte!.bonne }
  }
  expect(vues.length).toBeGreaterThan(0)
  noterSouvenir(s, 11, true)
  const attenteJuste = s[11].attente
  noterSouvenir(s, 11, false)
  expect(s[11].attente).toBeLessThan(attenteJuste)
  // La page revient bien, et plus tard après une bonne réponse.
  const apres = (juste: boolean) => { const q: Souvenirs = {}; lirePage(q, 3); while (souvenirDu(q, true) === null); noterSouvenir(q, 3, juste); let n = 1; while (souvenirDu(q, true) === null) n++; return n }
  expect(apres(false)).toBeLessThan(apres(true))
})

test('les deux chemins : rangées toujours franchissables, et un pilote attentif arrive au bout', () => {
  for (const [nom, { obstacles }] of Object.entries(CHEMINS)) for (let graine = 1; graine <= 40; graine++) {
    const niveaux = neuve().niveaux, c = creerCourse('chevauchee', graine, niveaux)
    c.obstacles = obstacles
    const vus = new Set<string>()
    let t = 0
    while (!c.finie && t < 400) {
      const rangs = new Map<number, typeof c.elements>()
      for (const e of c.elements) {
        if (e.sorte === 'orange' || e.sorte === 'azulejo') continue
        vus.add(e.sorte)
        rangs.set(e.d, [...(rangs.get(e.d) ?? []), e])
      }
      for (const r of rangs.values()) expect(r.length < 3 || r.some((e) => e.sorte !== 'charrette'), nom).toBe(true)
      const devant = [...rangs].filter(([d]) => d > c.d).sort((a, b) => a[0] - b[0])[0]
      if (devant && devant[0] - c.d < 14) {
        const ici = devant[1].find((e) => e.voie === c.voie)
        const libre = [0, 1, 2].filter((v) => !devant[1].some((e) => e.voie === v)).sort((a, b) => Math.abs(a - c.voie) - Math.abs(b - c.voie))[0]
        if (ici && libre !== undefined) geste(c, libre < c.voie ? 'gauche' : 'droite')
        else if (ici && ici.sorte !== 'charrette' && devant[0] - c.d < 3) geste(c, ici.sorte === 'guirlande' ? 'bas' : 'haut')
        else if (ici?.sorte === 'charrette') geste(c, devant[1].find((e) => e.sorte !== 'charrette')!.voie < c.voie ? 'gauche' : 'droite')
      } else if (c.porte && c.voie !== c.porte.bonne) geste(c, c.porte.bonne < c.voie ? 'gauche' : 'droite')
      avancer(c, 1 / 60, niveaux)
      t += 1 / 60
    }
    expect(c.finie, `${nom} ${graine}`).toBe(true)
    for (const v of vus) expect(obstacles).toContain(v)
  }
}, 60_000)
