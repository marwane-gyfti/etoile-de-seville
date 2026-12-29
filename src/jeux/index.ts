import type { Jeu } from './commun'
import { coffre } from './coffre'
import { azulejos, cadenas, canaux, cloches, mosaique } from './enigmes'
import { anneau, bac, balance, frise, muette, rebus, temoins } from './epreuves'
import { palmas } from './palmas'
import { panier } from './panier'
import { rebond } from './rebond'
import { stand } from './stand'

export const JEUX: Record<string, Jeu> = {
  stand, palmas, panier, rebond, cadenas, canaux, azulejos, mosaique, cloches,
  // Réservés à l'histoire
  temoins, muette, frise, rebus, bac, balance, anneau,
  // Réservé aux huit coffrets
  coffre,
}
