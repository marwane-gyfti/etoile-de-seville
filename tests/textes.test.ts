import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import * as portes from '../src/contenu/portes'
import { LIEUX, OBJETS } from '../src/contenu/coffres'
import { CARNET } from '../src/contenu/carnet'
import * as epreuves from '../src/contenu/epreuves'
import { PAS } from '../src/contenu/histoire'
import { ETAPES } from '../src/contenu/route'
import { MOSAIQUES } from '../src/contenu/mosaiques'
import { TEXTES } from '../src/contenu/textes'

const INTERDITS = `avion avions vol vols aéroport altitude turbulence turbulences crash atterrissage décollage
chute chutes ravin vertige vertiges tunnel tunnels crypte cellule prison prisons cave caves
supplice supplices bûcher bûchers épidémie corrida étouffer étouffement noyade noyer naufrage orage orages
explosion peur peurs respiration respire respirer souffle stress angoisse panique enfermé enfermée`.split(/\s+/)

function* chaines(v: unknown): Generator<string> {
  if (typeof v === 'string') yield v
  else if (typeof v === 'function') { try { yield String(v(3, 'x')) } catch { /* fonction à objet, testée à part */ } }
  else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* chaines(x)
}
const html = readFileSync('index.html', 'utf8').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ')
const manifeste = readFileSync('public/manifest.webmanifest', 'utf8')
const toutes = [...chaines(TEXTES), ...chaines(portes), ...chaines(ETAPES), ...chaines(LIEUX), ...chaines(OBJETS), ...chaines(CARNET), ...chaines(epreuves), ...chaines(PAS.map((p) => ({ ...p, etat: undefined }))), ...chaines(MOSAIQUES.map((m) => m.nom)), html, manifeste]

test('aucun mot interdit, ni tiret cadratin, ni point-virgule', () => {
  expect(toutes.length).toBeGreaterThan(100)
  for (const t of toutes) {
    const mots = t.toLowerCase().split(/[^\p{L}]+/u)
    expect(mots.filter((m) => INTERDITS.includes(m)), t).toEqual([])
    if (t !== html) expect(t).not.toMatch(/[—;]/)
  }
})
