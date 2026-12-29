import { expect, test, vi } from 'vitest'
import { LIEUX, OBJETS } from '../src/contenu/coffres'
import * as C from '../src/logique/coffre'
import * as M from '../src/logique/mecanismes'
import { charger, enregistrer, neuve } from '../src/logique/sauvegarde'
import { choisir } from '../src/logique/hasard'

vi.stubGlobal('Path2D', class {})
const D = await import('../src/jeux/coffre-dessins')

vi.setConfig({ testTimeout: 60000 })
const mecas = LIEUX.flatMap((l) => l.etapes.flatMap((e) => (e.type === 'meca' ? [{ l, e, m: e.m }] : [])))
const meca = <K extends M.Meca['t']>(t: K, id?: string) => mecas.find((x) => x.m.t === t && (!id || x.e.id === id))!.m as M.P<K>
const combinaisons = (n: number, k: number) => Array.from({ length: k ** n }, (_, i) => Array.from({ length: n }, (_, j) => Math.floor(i / k ** j) % k))

test('structure : huit lieux, identifiants uniques, objets donnés une fois et utilisés une fois', () => {
  expect(LIEUX).toHaveLength(8)
  expect(mecas).toHaveLength(34)
  for (const l of LIEUX) {
    const ids = [...l.etapes, ...l.indices].map((e) => e.id)
    expect(new Set(ids).size, l.id).toBe(ids.length)
    const donnes = l.etapes.flatMap((e) => (e.type === 'meca' && e.donne ? [e.donne] : [])).filter((o) => o !== 'lentille')
    const besoins = l.etapes.flatMap((e) => (e.type === 'poser' ? [e.besoin] : []))
    expect(donnes.sort(), l.id).toEqual(besoins.sort())
    for (const o of donnes) { expect(OBJETS[o], o).toBeTruthy(); expect(D.ICONES[o], o).toBeTruthy() }
    for (const e of l.etapes) {
      expect(e.aides.every((a) => a.length > 12), `${l.id}.${e.id}`).toBe(true)
      for (const s of e.si ?? []) expect(l.etapes.some((x) => x.id === s), `${l.id}.${e.id} si ${s}`).toBe(true)
      if (e.type === 'poser' && e.pour) expect(l.etapes.find((x) => x.id === e.pour)!.si).toContain(e.id)
    }
    for (const i of l.indices) expect(D.GRAVURES[`${l.id}.${i.id}`], `${l.id}.${i.id}`).toBeTruthy()
    // Tout tient sur la face, sans déborder.
    for (const z of [...l.etapes, ...l.indices]) {
      const L = z.face === 'droite' || z.face === 'gauche' ? l.taille[2] : l.taille[0], H = z.face === 'dessus' ? l.taille[2] : l.taille[1]
      for (const y of [...l.etapes, ...l.indices]) if (y !== z && y.face === z.face && !(y.x === z.x && y.y === z.y))
        expect(z.x + z.c <= y.x || y.x + y.c <= z.x || z.y + z.c <= y.y || y.y + y.c <= z.y, `${l.id} : ${z.id} chevauche ${y.id}`).toBe(true)
      expect(z.x >= 0 && z.y >= 0 && z.x + z.c <= L && z.y + z.c <= H, `${l.id}.${z.id}`).toBe(true)
    }
  }
})

test('aucun mécanisme n’est résolu au départ, tous acceptent leur solution, et se dessinent sans erreur', () => {
  for (const { l, e, m } of mecas) {
    const r = M.REGLES[m.t], depart = r.depart(m), fin = r.solution(m)
    expect(r.ok(m, depart), `${l.id}.${e.id} départ`).toBe(false)
    expect(r.ok(m, fin), `${l.id}.${e.id} solution`).toBe(true)
    expect(JSON.parse(JSON.stringify(depart))).toEqual(depart)
    for (const x of [depart, fin]) expect(D.dessinMeca(m, x, D.STYLES[l.id])).not.toMatch(/NaN|undefined|Infinity/)
  }
  for (const l of LIEUX) {
    for (const i of l.indices) expect(D.GRAVURES[`${l.id}.${i.id}`](D.STYLES[l.id])).not.toMatch(/NaN|undefined/)
    for (const f of ['avant', 'droite', 'arriere', 'gauche', 'dessus'] as const) expect(D.fondFace(l.id, 240, 200, f)).not.toMatch(/NaN|undefined/)
    expect(D.paysage(l.id)).not.toMatch(/NaN|undefined/)
  }
})

test('chaque lieu se termine en suivant les aides, avec une sacoche vide à la fin', () => {
  for (const l of LIEUX) {
    const c = C.creerCoffre(l, l.id !== 'italica')
    for (let k = 0; !C.termine(c, l); k++) {
      expect(k, l.id).toBeLessThan(40)
      const n = C.prochaine(c, l)
      expect(n, `${l.id} bloqué après ${c.faits}`).toBeTruthy()
      C.accomplir(c, n!)
    }
    expect(c.sac, l.id).toEqual(['lentille'])
  }
})

test('aucun ordre de jeu ne bloque : 60 parties au hasard par lieu', () => {
  const h = { graine: 11 }
  for (const l of LIEUX) for (let p = 0; p < 60; p++) {
    let c = C.creerCoffre(l, true)
    for (let k = 0; !C.termine(c, l); k++) {
      expect(k, l.id).toBeLessThan(60)
      const libres = l.etapes.flatMap((e) => [
        ...(C.butin(e) && C.fait(c, e.id) && !C.fait(c, C.butin(e)) ? [{ e, ramasser: true }] : []),
        ...(!C.fait(c, e.id) && C.visible(c, l, e) && (e.type === 'meca' || c.sac.includes(e.besoin)) ? [{ e, ramasser: false }] : []),
      ])
      expect(libres.length, `${l.id} bloqué après ${c.faits}`).toBeGreaterThan(0)
      C.accomplir(c, choisir(h, libres))
      c = JSON.parse(JSON.stringify(c))
    }
  }
})

test('les énigmes de déduction ont une seule solution', () => {
  // Tours : les 576 carrés latins d'ordre 4.
  const p4 = combinaisons(4, 4).map((l) => l.map((x) => x + 1)).filter((l) => new Set(l).size === 4)
  const compatibles = (...ls: number[][]) => ls.every((a, i) => ls.slice(i + 1).every((b) => a.every((x, k) => x !== b[k])))
  const carres = p4.flatMap((a) => p4.filter((b) => compatibles(a, b)).flatMap((b) => p4.filter((c) => compatibles(a, b, c)).flatMap((c) => p4.filter((d) => compatibles(a, b, c, d)).map((d) => [...a, ...b, ...c, ...d]))))
  expect(carres).toHaveLength(576)
  expect(carres.filter((v) => M.toursOk(meca('tours').bords, v))).toEqual([meca('tours').sol])
  const b = meca('balance')
  expect(combinaisons(4, 3).filter((c) => M.penche(b, c.map((x) => x - 1)) === 0)).toHaveLength(1)
  // Arc : une seule façon de toucher les pierres.
  const a = meca('arc'), ra = M.REGLES.arc
  expect(combinaisons(7, 2).filter((t) => { const e = ra.depart(a); t.forEach((x, i) => { if (x) ra.agir!(a, e, i) }); return ra.ok(a, e) })).toHaveLength(1)
  // Coquilles : six pièces parmi les cases libres.
  const q = mecas.find((x) => x.e.id === 'coquilles')!.m as M.P<'cases'>, vois = (i: number, on: number[]) => on.filter((v) => v !== i && Math.abs((v % 5) - (i % 5)) < 2 && Math.abs(Math.floor(v / 5) - Math.floor(i / 5)) < 2).length
  const nombres = q.fixe.map((i) => vois(i, q.sol)), libres = Array.from({ length: 25 }, (_, i) => i).filter((i) => !q.fixe.includes(i)), trouvees: number[][] = []
  const chercher = (j: number, on: number[]) => {
    if (on.length === 6) { if (q.fixe.every((i, k) => vois(i, on) === nombres[k])) trouvees.push(on); return }
    for (let k = j; k < libres.length; k++) chercher(k + 1, [...on, libres[k]])
  }
  chercher(0, [])
  expect(trouvees).toEqual([q.sol])
})

test('engrenages : une seule chaîne utile, et une roue en trop', () => {
  for (const { m } of mecas) if (m.t === 'engrenages') {
    let n = 0
    const essai = (a: number, pose: number[]) => {
      if (a === m.axes.length) { const t = M.transmission(m, pose); if (t.mus.includes(1) && pose.every((x, i) => x < 0 || t.mus.includes(i))) n++; return }
      for (let k = -1; k < m.rayons.length; k++) if (k < 0 || !pose.includes(k)) essai(a + 1, pose.map((x, j) => (j === a ? k : x)))
    }
    essai(2, m.axes.map(() => -1))
    expect(n).toBe(1)
  }
})

test('la faïence : le motif est symétrique et chaque groupe de reflets a un carreau donné', () => {
  const z = mecas.find((x) => x.e.id === 'zellige')!.m as M.P<'cases'>, reflets = (i: number) => { const r = i >> 3, c = i & 7; return [i, r * 8 + 7 - c, (7 - r) * 8 + c, (7 - r) * 8 + 7 - c] }
  for (const i of z.sol) expect(reflets(i).every((x) => z.sol.includes(x)), String(i)).toBe(true)
  for (const i of z.sol) expect(reflets(i).filter((x) => z.fixe.includes(x)).length, String(i)).toBe(1)
  expect(z.fixe.every((i) => z.sol.includes(i))).toBe(true)
})

test('les gestes : verrou de marbre, cavalier, trait unique, horloge, anneaux et clepsydre se jouent vraiment', () => {
  const g = meca('glissiere'), rg = M.REGLES.glissiere, coups = M.sortir(g), e = rg.depart(g)
  expect(coups.length - 1).toBe(14)
  for (const v of coups.slice(1)) {
    const i = v.findIndex((x, k) => x !== e.v[k]), d = ((v[i] - e.v[i]) * 276) / g.n, vert = g.blocs[i].v
    rg.tirer!(g, e, i, structuredClone(e), { x: 100, y: 100 }, vert ? { x: 100, y: 100 + d } : { x: 100 + d, y: 100 })
    expect(e.v).toEqual(v)
  }
  expect(rg.ok(g, e)).toBe(true)
  // Un bloc ne passe pas à travers un autre, même tiré très loin.
  const f = rg.depart(g)
  rg.tirer!(g, f, 0, structuredClone(f), { x: 0, y: 0 }, { x: 900, y: 0 })
  expect(f.v).toEqual(rg.depart(g).v)

  const c = meca('cavalier'), rc = M.REGLES.cavalier, file: { e: any }[] = [{ e: rc.depart(c) }], vus = new Set<string>()
  let trouve = false
  for (const { e: x } of file) {
    if (rc.ok(c, x)) { trouve = true; break }
    for (let i = 0; i < 25; i++) { const y = structuredClone(x); if (rc.agir!(c, y, i) !== 'faux') { const k = y.c + '|' + [...y.pris].sort(); if (!vus.has(k)) { vus.add(k); file.push({ e: y }) } } }
  }
  expect(trouve).toBe(true)

  const t = meca('trace'), rt = M.REGLES.trace, et = rt.depart(t)
  for (const i of rt.solution(t).chemin) expect(rt.agir!(t, et, i)).toBeUndefined()
  expect(rt.ok(t, et)).toBe(true)
  const degres = t.pts.map((_, i) => t.aretes.filter((a) => a.includes(i)).length % 2)
  expect(degres.reduce((x, y) => x + y)).toBe(2)

  const h = meca('heure', 'horloge'), rh = M.REGLES.heure, eh = rh.depart(h), au = (deg: number, r: number) => ({ x: 150 + r * Math.sin((deg * Math.PI) / 180), y: 150 - r * Math.cos((deg * Math.PI) / 180) })
  rh.tirer!(h, eh, 1, eh, au(0, 90), au(241, 90)); rh.tirer!(h, eh, 0, eh, au(0, 40), au(141, 40))
  expect(rh.ok(h, eh)).toBe(true)

  const a = meca('anneaux'), ra = M.REGLES.anneaux, ea = ra.depart(a)
  for (const i of [0, 1, 2]) while ((((ea.v[i] - a.sol[i]) % 8) + 8) % 8) ra.tirer!(a, ea, i, structuredClone(ea), au(0, 80), au(45, 80))
  expect(ra.ok(a, ea)).toBe(true)

  const k = meca('clepsydre'), rk = M.REGLES.clepsydre, ek = rk.depart(k)
  for (const [x, y] of [[0, 1], [1, 2], [2, 0], [1, 2], [0, 1], [1, 2]]) { rk.agir!(k, ek, x); rk.agir!(k, ek, y) }
  expect(rk.ok(k, ek)).toBe(true)
})

test('les douze raisins : laisser commencer la cloche gagne toujours, commencer perd contre elle', () => {
  const n = meca('nim'), r = M.REGLES.nim, issues = (e: any, fin: Set<string>, suivre: boolean): void => {
    if (e.fin) return void fin.add(e.fin)
    for (const i of suivre ? [e.r % 4] : [1, 2, 3]) if (i <= e.r) { const x = structuredClone(e); r.agir!(n, x, i); issues(x, fin, suivre) }
  }
  const second = r.depart(n), avec = new Set<string>(), premier = new Set<string>()
  r.agir!(n, second, 4)
  issues(second, avec, true)
  issues(r.depart(n), premier, false)
  expect([...avec]).toEqual(['gagne'])
  expect([...premier]).toEqual(['perdu'])
})

test('les indices disent vrai : amphores, mots du ciel, pavillons, reflet, lions', () => {
  const s = D.STYLES.italica, fresque = D.GRAVURES['italica.fresque'](s), nb = (c: string) => fresque.split(c).length - 1
  expect([nb('#2E6DB4'), nb('#3E8E4E'), nb('#C2452D')]).toEqual([9, 6, 4])
  const lu = (id: string) => { const m = mecas.find((x) => x.e.id === id)!.m as M.P<'roues'>; return m.roues.map((l, i) => l[m.sol[i]]) }
  expect(lu('amphores')).toEqual(['IX', 'VI', 'IV'])
  expect(lu('annee')).toEqual(['٩', '٣', '٦'])
  expect(lu('astres')).toEqual(['DENEB', 'RIGEL', 'ALDÉBARAN'])
  expect(lu('latin').join('')).toBe('HOJA')
  expect(lu('pavillons').join('')).toBe('PEPA')
  expect(lu('date')).toEqual(['19', 'MARS', '1812'])
  for (const l of 'PEA') expect(D.PAVILLONS[l]).toBeTruthy()
  // Le reflet montre l'horloge à l'heure juste, retournée : petite aiguille à 140 degrés, grande à 240.
  const h = meca('heure', 'horloge')
  expect([(h.h + h.m / 60) * 30, h.m * 6]).toEqual([140, 240])
  expect(D.GRAVURES['madrid.vitrine'](s)).toMatch(/scale\(-1 1\)[\s\S]*rotate\(140\)[\s\S]*rotate\(240\)/)
  const lions = (mecas.find((x) => x.e.id === 'lions')!.m as M.P<'suite'>).sol
  expect(lions).toEqual(Array.from({ length: 12 }, (_, i) => (i * 5) % 12))
})

test('la sauvegarde garde un coffret commencé, et une ancienne partie en reçoit un neuf', () => {
  const m = new Map<string, string>(), st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
  const s = neuve(), c = C.creerCoffre(LIEUX[1], true)
  C.accomplir(c, C.prochaine(c, LIEUX[1])!)
  s.escape = { finis: ['italica'], aLire: '', gardes: { cordoue: c }, enCours: { id: 'coffre', niveau: 1, etat: c, aides: 0 } }
  enregistrer(st, s)
  expect(charger(st)).toEqual(s)
  const { escape: _, ...ancienne } = neuve()
  st.setItem('seville.sauvegarde', JSON.stringify(ancienne))
  expect(charger(st).escape).toEqual(neuve().escape)
})
