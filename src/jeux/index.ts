import type { Jeu } from './commun'
import { azulejos, cadenas, canaux, cloches, mosaique } from './enigmes'
import { palmas } from './palmas'
import { panier } from './panier'
import { rebond } from './rebond'
import { stand } from './stand'

export const JEUX: Record<string, Jeu> = { stand, palmas, panier, rebond, cadenas, canaux, azulejos, mosaique, cloches }
