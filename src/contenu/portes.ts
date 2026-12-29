// Matière première des portes à réflexion.

export const SYMBOLES = ['soleil', 'orange', 'cheval', 'tour', 'vague', 'etoile'] as const
export type Symbole = (typeof SYMBOLES)[number]
export const NOMS_SYMBOLES: Record<Symbole, string> = {
  soleil: 'Soleil', orange: 'Orange', cheval: 'Cheval', tour: 'Tour', vague: 'Vague', etoile: 'Étoile',
}

export const ENCRES = [
  { nom: 'ROUGE', code: '#C1121F' },
  { nom: 'BLEU', code: '#1746A2' },
  { nom: 'VERT', code: '#1B7A34' },
  { nom: 'NOIR', code: '#1A1A1A' },
] as const

// Catégories sans recouvrement : un mot n'appartient qu'à une seule liste.
export const CATEGORIES: Record<string, string[]> = {
  fruits: ['orange', 'citron', 'figue', 'raisin', 'melon'],
  animaux: ['cheval', 'âne', 'chien', 'cigogne', 'chat'],
  villes: ['Séville', 'Cadix', 'Cordoue', 'Tolède', 'Madrid'],
  instruments: ['guitare', 'tambour', 'flûte', 'violon', 'harpe'],
  arbres: ['palmier', 'olivier', 'cyprès', 'oranger', 'chêne'],
  nombres: ['quatre', 'sept', 'douze', 'vingt', 'cent'],
}
// Paires plus proches, donc plus difficiles, à partir du niveau 4.
export const CATEGORIES_PROCHES: [string, string][] = [['fruits', 'arbres'], ['arbres', 'fruits']]

// Du plus courant au moins courant.
export const MOTS_ESPAGNOLS: [string, string][] = [
  ['naranja', 'orange'], ['caballo', 'cheval'], ['río', 'fleuve'], ['sol', 'soleil'],
  ['calle', 'rue'], ['puente', 'pont'], ['agua', 'eau'], ['estrella', 'étoile'],
  ['torre', 'tour'], ['puerta', 'porte'], ['rey', 'roi'], ['noche', 'nuit'],
  ['pan', 'pain'], ['carta', 'lettre'], ['barco', 'bateau'], ['mercado', 'marché'],
  ['ciudad', 'ville'], ['árbol', 'arbre'], ['flor', 'fleur'], ['luna', 'lune'],
  ['campana', 'cloche'], ['mañana', 'demain'], ['iglesia', 'église'], ['queso', 'fromage'],
  ['verde', 'vert'], ['azul', 'bleu'], ['camino', 'chemin'], ['jardín', 'jardin'],
  ['invierno', 'hiver'], ['abanico', 'éventail'], ['azulejo', 'carreau'], ['lana', 'laine'],
]
