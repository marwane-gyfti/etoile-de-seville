// L'histoire, entièrement en données. Pour ajouter un chapitre, ajouter des pas à la fin de PAS.
// Une scène : 4 à 6 bulles, 60 mots au plus. On s'adresse au joueur sans jamais marquer de genre.
import type { Sorte } from '../logique/course'
import { creerAzulejos, creerCanaux } from '../logique/enigmes'
import { creerBac, creerBalance, friseDepart } from '../logique/epreuves'
import { ETOILE_DE_BLAS } from './mosaiques'
import type { Symbole } from './portes'
import type { Decor } from './route'

export type Choix = Record<string, string>
type Condition = [cle: string, valeur: string]
export interface Bulle { qui?: string; t: string; si?: Condition }
interface Base { id: string; decor?: Decor }
export type Pas =
  | (Base & { type: 'scene'; titre: string; bulles: Bulle[]; carreau?: { symbole: Symbole; valeur: number } })
  | (Base & { type: 'jeu'; jeu: string })
  | (Base & { type: 'enigme'; jeu: string; titre: string; intro: string; etat: () => unknown; aides?: string[]; pages: number[] })
  | (Base & { type: 'choix'; cle: string; question: string; options: [valeur: string, texte: string][] })

const PLACE: Decor = { palette: 0, silhouette: 0 }, FLEUVE: Decor = { palette: 1, silhouette: 1 }
const CATHEDRALE: Decor = { palette: 2, silhouette: 2 }, COUCHANT: Decor = { palette: 4, silhouette: 1 }
export const DECORS_CHAPITRES = [PLACE, CATHEDRALE, COUCHANT]

// Le chemin choisi change le décor et les obstacles de la chevauchée qui suit.
export const CHEMINS: Record<string, { decor: Decor; obstacles: Sorte[] }> = {
  fleuve: { decor: FLEUVE, obstacles: ['charrette', 'cageot'] },
  jardins: { decor: { palette: 3, silhouette: 0 }, obstacles: ['guirlande', 'carreaux', 'charrette'] },
}

export const PAS: Pas[] = [
  // ---------- Chapitre 1 ----------
  {
    id: 'c1-lettre', type: 'scene', titre: 'Le courrier de l’Exposition', bulles: [
      { t: 'Séville, 2 janvier 1930. Tu t’appelles Sacha Valmore et tu portes le courrier de l’Exposition.' },
      { t: 'Ton cheval s’appelle Azafrán. Il porte surtout ses opinions.' },
      { t: 'Dans trois jours, les Rois mages traversent la ville. L’étoile qui ouvre le cortège a disparu.' },
      { t: 'Ce n’est pas ton affaire.' },
      { t: 'Il y a une lettre de trop dans ta sacoche.' },
    ],
  },
  { id: 'c1-course', type: 'jeu', jeu: 'chevauchee' },
  {
    id: '1.1', type: 'enigme', jeu: 'cadenas', titre: 'La sacoche', pages: [1],
    intro: 'La lettre est dans un étui, et l’étui est fermé par un cadenas. Quelqu’un a déjà essayé cinq codes et noté les résultats. Quelqu’un de très patient.',
    etat: () => ({
      code: '206', saisie: '', lignes: [
        { essai: '274', bien: 1, mal: 0 }, { essai: '350', bien: 0, mal: 1 }, { essai: '849', bien: 0, mal: 0 },
        { essai: '048', bien: 0, mal: 1 }, { essai: '654', bien: 0, mal: 1 },
      ],
    }),
    aides: [
      'Commence par la ligne où rien n’est juste. Elle élimine 8, 4 et 9, je les ai barrés.',
      'Le 0 est dans le code, mais ni en première ni en troisième position.',
      'Le code est 206. C’est le seul qui respecte les cinq lignes à la fois.',
    ],
  },
  {
    id: 'c1-etui', type: 'scene', titre: 'Trois carreaux', bulles: [
      { t: 'L’étui s’ouvre. Dedans, deux phrases et ton nom.' },
      { t: '« Trois carreaux mènent à l’étoile. Commence là où l’eau s’est arrêtée. »' },
      { t: 'Tu n’as pourtant dit à personne que tu passais par ici.' },
      { t: 'Azafrán s’arrête net. Il a senti une orange. Puis tout l’étal.' },
      { qui: 'Le marchand', t: 'Vous rangez, ou il paie ?' },
    ],
  },
  { id: 'c1-panier', type: 'jeu', jeu: 'panier' },
  {
    id: '1.2', type: 'enigme', jeu: 'canaux', titre: 'Le canal des quatre ponts', pages: [2],
    intro: 'Sur la Plaza de España, le canal est à sec. Sous une trappe, quelqu’un a mélangé tous les tuyaux. L’eau s’est arrêtée ici.',
    etat: () => creerCanaux({ graine: 1929 }, 4),
  },
  {
    id: 'c1-billet', type: 'scene', titre: 'Bon pour dix tirs', bulles: [
      { t: 'L’eau revient et pousse un bouchon jusqu’à toi. Autour du bouchon, un billet.' },
      { t: '« Stand de tir. Demande les trois témoins. »' },
      { t: 'Un homme en costume clair te cède sa place avec un sourire parfait.' },
      { qui: 'Rocheval', t: 'Octave Rocheval, collectionneur. Si vous trouvez une étoile, j’achète.' },
      { t: 'Il est très poli. C’est mauvais signe.' },
    ],
  },
  { id: 'c1-stand', type: 'jeu', jeu: 'stand' },
  {
    id: '1.3', type: 'enigme', jeu: 'temoins', titre: 'Les trois témoins', pages: [3],
    intro: 'Trois personnes ont vu l’inconnu glisser la lettre dans ta sacoche. Elles sont toutes les trois très sûres d’elles.',
    etat: () => ({}),
  },
  {
    id: 'c1-plan', type: 'scene', titre: 'Le vieux monsieur', bulles: [
      { t: 'Triana. Le quartier des potiers.' },
      { qui: 'Ciro', t: 'Un vieux monsieur, les mains pleines d’argile. Il a laissé ça pour vous.' },
      { t: 'C’est un plan du parc sans un seul nom. Rien que des lettres.' },
      { t: 'Derrière toi, Rocheval replie son journal. Il le tenait à l’envers.' },
      { t: 'Azafrán choisit l’allée la plus large. Pour une fois, il a raison.' },
    ],
  },
  { id: 'c1-parc', type: 'jeu', jeu: 'chevauchee' },
  {
    id: '1.4', type: 'enigme', jeu: 'muette', titre: 'La carte muette', pages: [4],
    intro: 'Le plan montre une fontaine, des lettres partout, et un itinéraire griffonné dans la marge. Le nord est en haut.',
    etat: () => ({ arrets: [] }),
  },
  {
    id: 'c1-tour', type: 'scene', titre: 'Le premier carreau', carreau: { symbole: 'tour', valeur: 1 }, bulles: [
      { t: 'Au bord de la fontaine, un carreau qui n’a rien à faire là. Une tour, et un chiffre : 1.' },
      { t: 'Au dos : « La grande dame tourne avec le vent. Salue-la d’en bas. »' },
      { t: 'La Giralda, donc.' },
      { t: 'Rocheval a déjà hélé une calèche. Il te salue du chapeau.' },
      { t: 'Deux chemins mènent à la tour. Azafrán n’en aime aucun.' },
    ],
  },
  {
    id: 'choix-chemin', type: 'choix', cle: 'chemin', question: 'Par où passer ?',
    options: [['fleuve', 'Longer le fleuve'], ['jardins', 'Traverser les jardins']],
  },

  // ---------- Chapitre 2 ----------
  {
    id: 'c2-depart', type: 'scene', titre: 'À l’ombre de la Giralda', bulles: [
      { t: '3 janvier. La sacoche pèse un carreau de plus.' },
      { si: ['chemin', 'fleuve'], t: 'Le long du quai, tout le monde décharge quelque chose. Personne ne regarde où il le pose.' },
      { si: ['chemin', 'jardins'], t: 'Les jardins sont prêts pour la fête. Quelqu’un a pensé aux guirlandes, personne n’a pensé aux chevaux.' },
      { t: 'Sous le carreau, une étiquette : « Archives des Indes, demander Inés ».' },
      { t: 'Azafrán part avant la fin de la phrase.' },
    ],
  },
  { id: 'c2-course', type: 'jeu', jeu: 'chevauchee' },
  {
    id: 'c2-ines', type: 'scene', titre: 'Inés Corral', bulles: [
      { si: ['chemin', 'fleuve'], t: 'Tu arrives avec du sable dans les bottes et un cageot vide accroché à l’étrier.' },
      { si: ['chemin', 'jardins'], t: 'Tu arrives avec une guirlande autour du cou. Azafrán en a une aussi. Il la porte mieux.' },
      { t: 'Devant les Archives, une femme portait cinq carreaux. Elle en ramasse cinq.' },
      { qui: 'Inés', t: 'Inés Corral, archiviste. Votre cheval vient de mélanger dix-sept siècles.' },
      { qui: 'Inés', t: 'Remettez-les dans l’ordre. Je connais la réponse. Je veux juste regarder.' },
    ],
  },
  {
    id: '2.1', type: 'enigme', jeu: 'frise', titre: 'La frise du temps', pages: [5],
    intro: 'Cinq carreaux, cinq moments de la ville. Pas besoin de connaître les dates : Inés te donne quatre phrases, et elles suffisent.',
    etat: friseDepart,
  },
  {
    id: 'c2-place', type: 'scene', titre: 'Un nom', bulles: [
      { qui: 'Inés', t: 'Correct. J’aurais été plus rapide.' },
      { t: 'Elle retourne ton carreau et lit la signature.' },
      { qui: 'Inés', t: 'Blas Orozco, potier à Triana. Il parle par énigmes, même pour demander le sel.' },
      { t: 'Sur la place, des musiciens répètent pour le cortège. Il leur manque deux mains.' },
      { qui: 'Inés', t: 'Aidez-les. Ils savent ce que disent les cloches.' },
    ],
  },
  { id: 'c2-palmas', type: 'jeu', jeu: 'palmas' },
  {
    id: '2.2', type: 'enigme', jeu: 'cloches', titre: 'Les cloches', pages: [6],
    intro: 'Cinq cloches, un air que Blas fredonne tout le temps. Les musiciens te le montrent. À toi de le rendre, sans fausse note.',
    etat: () => ({ suite: [1, 3, 0, 4, 2, 0, 3], longueur: 4, rendues: 0 }),
  },
  {
    id: 'c2-plaque', type: 'scene', titre: 'La plaque', bulles: [
      { t: 'La dernière note sonne encore. Un gamin arrive en courant, une plaque sous le bras.' },
      { qui: 'Le gamin', t: 'De la part de monsieur Blas. Pour la personne au cheval mal élevé.' },
      { t: 'Azafrán regarde derrière lui, au cas où.' },
      { t: 'La plaque vient d’un mur tout proche. Ses carreaux ont perdu leurs couleurs.' },
      { qui: 'Le gamin', t: 'Il a dit aussi : une orange suffit. Il dit beaucoup de choses.' },
    ],
  },
  { id: 'c2-rebond', type: 'jeu', jeu: 'rebond' },
  {
    id: '2.3', type: 'enigme', jeu: 'rebus', titre: 'Le rébus du roi', pages: [7, 8],
    intro: 'Sur la plaque, le blason de la ville : NO, un 8, puis DO. Au dos, des lettres sans aucun sens. Blas a l’air content de lui.',
    etat: () => ({ mots: [], lu: false, decalage: 0 }),
  },
  {
    id: 'c2-cour', type: 'scene', titre: 'Un crocodile', bulles: [
      { t: 'Cherche le crocodile. Tu relis. C’est bien ça.' },
      { qui: 'Inés', t: 'Celui de la cathédrale. Il est en bois, il ne mord plus. Mais Blas laisse tout dehors.' },
      { t: 'Près de la cour des Orangers, Rocheval admire un arbre avec beaucoup trop d’attention.' },
      { t: 'Azafrán se charge de la diversion. Il part au galop avec le chapeau de Rocheval.' },
    ],
  },
  { id: 'c2-chapeau', type: 'jeu', jeu: 'chevauchee' },
  {
    id: '2.4', type: 'enigme', jeu: 'azulejos', titre: 'Le mur d’azulejos', pages: [9],
    intro: 'Sous les orangers, un petit mur de céramique avec des trous. Au pied du mur, les carreaux manquants, et un crocodile dessiné à la craie.',
    etat: () => creerAzulejos({ graine: 1930 }, 5),
  },
  {
    id: 'c2-cheval', type: 'scene', titre: 'Le deuxième carreau', carreau: { symbole: 'cheval', valeur: 5 }, bulles: [
      { t: 'Le mur est complet, et il reste un carreau dans ta main. Un cheval, et un chiffre : 5.' },
      { t: 'Azafrán se met de profil. Longuement.' },
      { t: 'Au dos : « Il cherche du métal. Moi, je fais confiance à l’eau. »' },
      { t: 'Rocheval récupère son chapeau. Il en manque un morceau.' },
      { qui: 'Inés', t: 'Vous, vous me cachez quelque chose.' },
    ],
  },
  {
    id: 'choix-secret', type: 'choix', cle: 'ines', question: 'Que répondre à Inés ?',
    options: [['dire', 'Tout lui raconter'], ['secret', 'Garder le secret']],
  },

  // ---------- Chapitre 3 ----------
  {
    id: 'c3-pont', type: 'scene', titre: 'La nuit des Rois', bulles: [
      { t: '4 janvier. L’atelier de Blas est à Triana, de l’autre côté du fleuve.' },
      { si: ['ines', 'dire'], qui: 'Inés', t: 'Une étoile, un potier, trois carreaux. Il fallait commencer par moi.' },
      { si: ['ines', 'secret'], qui: 'Inés', t: 'Vous mentez mal. Votre cheval, lui, ment très bien.' },
      { t: 'Les chars du cortège occupent tout le pont. Sur la rive, quatre porteurs, une barque.' },
      { t: 'Rocheval cherche déjà un autre bateau. Il faut arriver avant lui.' },
    ],
  },
  { id: 'c3-course', type: 'jeu', jeu: 'chevauchee' },
  {
    id: '3.1', type: 'enigme', jeu: 'bac', titre: 'Le bac de Triana', pages: [10],
    intro: 'Les porteurs veulent bien t’emmener, mais eux d’abord. Ils sont pressés, ils n’ont qu’une lanterne, et ils sont très mal organisés.',
    etat: creerBac,
  },
  {
    id: 'c3-blas', type: 'scene', titre: 'Blas Orozco', bulles: [
      { t: 'Blas a les mains pleines d’argile et l’air de t’attendre depuis hier.' },
      { qui: 'Blas', t: 'La réponse est dans un sac. Le sac est parmi les sacs.' },
      { t: 'Il y en a neuf. Ils sentent tous le girofle.' },
      { si: ['ines', 'dire'], qui: 'Blas', t: 'Inés m’a écrit. Six pages. J’ai lu la première.' },
      { si: ['ines', 'secret'], qui: 'Blas', t: 'Tu n’as rien dit à Inés ? Courageux. Ou imprudent.' },
      { qui: 'Blas', t: 'Tire d’abord un peu. On pense mieux après.' },
    ],
  },
  { id: 'c3-stand', type: 'jeu', jeu: 'stand' },
  {
    id: '3.2', type: 'enigme', jeu: 'balance', titre: 'La balance aux épices', pages: [11],
    intro: 'Un des neuf sacs cache un message, et le message pèse son poids. Blas te prête sa balance. Deux pesées, pas une de plus : il doit fermer.',
    etat: creerBalance,
  },
  {
    id: 'c3-verite', type: 'scene', titre: 'Un déménagement', bulles: [
      { t: 'Dans le sac, une feuille quadrillée.' },
      { qui: 'Blas', t: 'Rocheval croit que mon étoile contient le laiton de la Victoria, le premier navire à avoir fait le tour du monde.' },
      { qui: 'Blas', t: 'Pour vérifier, il la ferait fondre. Très poliment.' },
      { qui: 'Blas', t: 'Alors je l’ai mise à l’abri. Ce n’est pas une disparition, c’est un déménagement.' },
    ],
  },
  { id: 'c3-rebond', type: 'jeu', jeu: 'rebond' },
  {
    id: '3.3', type: 'enigme', jeu: 'mosaique', titre: 'Le dessin de Blas', pages: [12],
    intro: 'Sur la feuille, une grille vide et des nombres. Blas te regarde comme si c’était évident.',
    etat: () => ({ n: 8, nom: 'L’étoile de Blas', image: [...ETOILE_DE_BLAS.join('')].map((c) => c === '#'), cases: Array(64).fill(0) }),
    aides: ['Une ligne est entièrement pleine, la troisième. Commence par elle.', 'Voici deux lignes complètes.', 'Voici l’étoile entière. Chaque ligne et chaque colonne correspond à ses nombres.'],
  },
  {
    id: 'c3-fleuve', type: 'scene', titre: 'Le troisième carreau', carreau: { symbole: 'vague', valeur: 2 }, bulles: [
      { t: 'Blas sort un carreau de son tablier. Un fleuve, et un chiffre : 2.' },
      { qui: 'Blas', t: 'Tu as les trois. Va au quai, au pied de la Torre del Oro. L’anneau sait compter.' },
      { t: '5 janvier, soleil bas. Les lanternes du cortège s’allument une à une.' },
      { t: 'Des sabots derrière toi. Rocheval a loué un cheval.' },
      { t: 'Azafrán le prend personnellement.' },
    ],
  },
  { id: 'c3-quais', type: 'jeu', jeu: 'chevauchee' },
  {
    id: '3.4', type: 'enigme', jeu: 'anneau', titre: 'L’anneau du quai', pages: [13],
    intro: 'Au pied de la tour, un gros anneau de fer retient une corde. Une phrase est gravée dans la pierre. L’écriture est de Blas, on dirait qu’il sourit.',
    etat: () => ({ roues: [0, 0, 0, 0] }),
  },
  {
    id: 'c3-etoile', type: 'scene', titre: 'L’étoile', bulles: [
      { t: 'L’anneau tourne. La corde remonte une caisse bien cirée, et dedans, l’étoile.' },
      { t: 'Elle n’a jamais vu un gramme de laiton. C’est de la faïence.' },
      { qui: 'Rocheval', t: 'De la… faïence ?' },
      { si: ['ines', 'dire'], t: 'Inés arrive avec une charrette et une couverture. Tu lui avais tout dit, elle a tout prévu.' },
      { si: ['ines', 'secret'], t: 'Inés arrive à pied, un dossier sous le bras. Elle a tout trouvé sans toi.' },
      { t: 'Le cortège part dans un instant.' },
    ],
  },
  {
    id: 'choix-fin', type: 'choix', cle: 'fin', question: 'Que faire de l’étoile ?',
    options: [['discret', 'La rendre sans rien dire'], ['confier', 'La confier à Inés après le cortège'], ['piege', 'Piéger Rocheval devant toute la ville']],
  },
  {
    id: 'c3-fin', type: 'scene', titre: 'Le cortège', bulles: [
      { si: ['fin', 'discret'], t: 'Tu poses l’étoile sur le premier char et tu repars au pas. Demain, le journal parlera d’un miracle.' },
      { si: ['fin', 'discret'], t: 'Azafrán trouve le mot exagéré. Il pensait plutôt à une orange.' },
      { si: ['fin', 'confier'], t: 'L’étoile ouvre le cortège. Après le dernier char, tu la tends à Inés.' },
      { si: ['fin', 'confier'], t: 'Elle la tient comme on tient un livre rare. Azafrán n’a pas le droit d’approcher.' },
      { si: ['fin', 'piege'], t: 'Tu annonces à la foule que monsieur Rocheval offre tous les bonbons du cortège.' },
      { si: ['fin', 'piege'], t: 'La ville entière l’applaudit. Il est bien trop poli pour dire non.' },
      { si: ['ines', 'dire'], qui: 'Inés', t: 'Votre nom ira aux archives. Celui du cheval aussi, il a insisté.' },
      { si: ['ines', 'secret'], qui: 'Inés', t: 'La prochaine fois, dites-moi tout. Je le saurai de toute façon.' },
      { t: 'Le cortège part. L’étoile brille.' },
    ],
  },
  {
    id: 'c3-epilogue', type: 'scene', titre: 'Une dernière lettre', bulles: [
      { t: 'La nuit est douce et la ville sent l’orange.' },
      { t: 'Tu vides la sacoche avant de rentrer. Il reste une lettre.' },
      { t: 'Le cachet vient de Cordoue. Ton nom est écrit dessus.' },
      { t: 'Azafrán soupire. Puis il se met en route.' },
    ],
  },
]
export const PAGE_FINALE = 14 // offerte avec la fin

export const visibles = (bulles: Bulle[], choix: Choix) => bulles.filter((b) => !b.si || choix[b.si[0]] === b.si[1])
export const trouverPas = (id: string) => PAS.find((p) => p.id === id)
export const pasSuivant = (id: string) => PAS[PAS.findIndex((p) => p.id === id) + 1]?.id ?? 'fin'
export const chapitre = (id: string) => {
  const i = PAS.findIndex((p) => p.id === id)
  return i <= PAS.findIndex((p) => p.id === 'choix-chemin') ? 1 : i <= PAS.findIndex((p) => p.id === 'choix-secret') ? 2 : 3
}
