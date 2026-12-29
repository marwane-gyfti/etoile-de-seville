// Énoncés des énigmes sur mesure de l'histoire. Les solutions sont vérifiées par les tests.
import type { Symbole } from './portes'

export const TEMOINS = {
  question: 'D’où venait l’inconnu ? Un seul témoin dit vrai.',
  quartiers: ['Macarena', 'Triana', 'Arenal'],
  suppose: ['la Macarena', 'Triana', 'l’Arenal'],
  // Chaque témoin affirme, ou nie, un quartier.
  temoins: [
    { nom: 'Abel', phrase: 'Il venait de la Macarena.', quartier: 0, nie: false },
    { nom: 'Blanca', phrase: 'Il ne venait pas de Triana.', quartier: 1, nie: true },
    { nom: 'Ciro', phrase: 'Il ne venait pas de la Macarena.', quartier: 0, nie: true },
  ],
  solution: 1,
  faux: (quartier: string, n: number) => `Si c’était ${quartier}, ${n} témoins diraient vrai. Il en faut un seul.`,
  aides: [
    'Suppose un quartier, puis compte combien de témoins disent vrai.',
    'Abel et Ciro se contredisent, donc l’un des deux dit vrai. Blanca ment forcément.',
    'C’est Triana. Blanca ment, donc il en venait bien, et seul Ciro dit vrai.',
  ],
}

export const CARTE = {
  grille: ['AOSFPFT', 'HOATCRT', 'HNPCUHM', 'DFLHBCS', 'VCNCHNC', 'BGBFFIO', 'NUNNCST'],
  depart: [1, 5], // colonne, ligne : la fontaine
  pas: [['est', 4], ['nord', 4], ['ouest', 3], ['sud', 2], ['ouest', 2], ['nord', 3]] as [string, number][],
  mot: 'GIRALDA',
  consigne: 'Pars de la fontaine et note sa lettre. Suis l’itinéraire et note la lettre de chaque arrêt.',
  faux: (n: number) => (n === 0 ? 'La première lettre est celle de la fontaine, tout simplement.' : n === 1 ? 'La première lettre est juste. Reprends après elle.' : `Les ${n} premières lettres sont justes. Reprends après elles.`),
  aides: [
    'La case de la fontaine compte déjà comme première lettre.',
    'Les trois premières lettres sont G, I, R.',
    'Le mot est GIRALDA, la grande tour de la ville. Chaque arrêt de l’itinéraire donne une lettre.',
  ],
}

export const FRISE = {
  consigne: 'Range les carreaux dans l’ordre, le premier en haut. Touche deux carreaux pour les échanger.',
  carreaux: [
    { nom: 'Itálica', date: '206 av. J.-C.' },
    { nom: 'Pont de barques', date: '1171' },
    { nom: 'Entrée de Ferdinand III', date: '1248' },
    { nom: 'Casa de la Contratación', date: '1503' },
    { nom: 'Retour de la Victoria', date: '1522' },
  ],
  depart: [3, 1, 4, 0, 2],
  regles: [
    'Le Pont de barques vient juste après Itálica.',
    'Le Retour de la Victoria est à une extrémité.',
    'Il y a un seul carreau entre l’Entrée de Ferdinand III et le Retour de la Victoria.',
    'L’Entrée de Ferdinand III vient avant la Casa de la Contratación.',
  ],
  verifier: 'Vérifier', faux: 'Les phrases en rouge ne sont pas respectées',
  aides: [
    'La Victoria est au bout, donc Ferdinand III est forcément au milieu.',
    'Si la Victoria était la première, la Casa n’aurait plus de place après Ferdinand III, avec Itálica et le Pont côte à côte.',
    'La Victoria ferme la marche et Ferdinand III est au milieu. Itálica et le Pont vont ensemble avant lui, et la Casa prend la dernière place libre.',
  ],
}

export const REBUS = {
  consigne: 'Le 8 est un écheveau de laine, madeja en espagnol. Touche les morceaux dans l’ordre pour lire la plaque.',
  morceaux: ['DO', 'MADEJA', 'NO'], ordre: [2, 1, 0],
  lu: 'NO MADEJA DO. On entend « no me ha dejado » : elle ne m’a pas abandonné.',
  faux: 'Lis la plaque de gauche à droite.',
  verso: 'Au dos, un message chiffré. Fais tourner la roue pour reculer les lettres.',
  message: 'KPMZKPM TM KZWKWLQTM', cle: 8, clair: 'CHERCHE LE CROCODILE',
  recul: (n: number) => (n === 0 ? 'Aucun recul' : n === 1 ? 'Recul d’une lettre' : `Recul de ${n} lettres`),
  aides: [
    'Chaque lettre a avancé d’un même nombre de crans. Le blason te donne ce nombre.',
    'Recule de 8 lettres. Le K redevient C.',
    'La clé est le 8 du blason. En reculant de 8 lettres, on lit : cherche le crocodile.',
  ],
}

export const BAC = {
  consigne: 'Quatre porteurs, une barque, une seule lanterne. Deux personnes au plus par trajet, et la lanterne à bord à chaque fois. Un duo avance au rythme du plus lent. Tout le monde doit être passé en 18 minutes.',
  minutes: [1, 3, 6, 8], but: 18,
  rives: ['Séville', 'Triana'], traverser: 'Traverser', reprendre: 'Tout reprendre',
  duree: (n: number) => (n === 1 ? '1 minute' : `${n} minutes`),
  total: 'Total', lanterne: 'La lanterne est ici',
  faux: (n: number) => `Tout le monde est passé, en ${n} minutes. Il en faut 18. On reprend.`,
  aides: [
    'Raccompagner tout le monde avec le plus rapide donne 19. Il faut mieux.',
    'Les deux plus lents doivent traverser ensemble.',
    '1 et 3 passent, 1 revient, 6 et 8 passent, 3 revient, 1 et 3 repassent. Cela fait 3, 1, 8, 3 et 3, soit 18.',
  ],
}

export const BALANCE = {
  consigne: 'Neuf sacs de girofle, un seul est plus lourd. Tu as deux pesées pour le trouver. Touche un sac pour le poser à gauche, à droite, ou le reprendre.',
  sacs: 9, pesees: 2, peser: 'Peser',
  gauche: 'Gauche', droite: 'Droite',
  inegal: 'Mets autant de sacs de chaque côté',
  resultat: { g: 'plus lourd à gauche', d: 'plus lourd à droite', '=': 'équilibre' },
  designe: 'Plus de pesée. Touche le sac le plus lourd.',
  faux: (n: number) => (n > 1 ? `Raté. Après ces deux pesées, ${n} sacs restaient possibles. On reprend tout.` : 'Ce n’est pas celui-là. Relis tes deux pesées.'),
  aides: [
    'Une pesée a trois résultats possibles, pas deux.',
    'Fais trois groupes de trois.',
    'Trois sacs contre trois : la balance désigne le bon trio. Puis un contre un dans ce trio, et si la balance reste droite, c’est le troisième.',
  ],
}

export const ANNEAU = {
  texte: 'La tour veille. Le cheval passe. Le fleuve s’en va, puis le fleuve revient.',
  consigne: 'L’anneau porte quatre roues à chiffres. Voici tes trois carreaux.',
  carreaux: [['tour', 1], ['cheval', 5], ['vague', 2]] as [Symbole, number][],
  solution: '1522', tourner: 'Tourner l’anneau', faux: 'L’anneau résiste. Relis la phrase gravée.',
  aides: [
    'Chaque carreau porte un chiffre.',
    'Lis la phrase dans l’ordre. Le fleuve y apparaît deux fois.',
    'Tour, cheval, fleuve, fleuve : 1, 5, 2, 2. C’est 1522, l’année où la Victoria est revenue à Séville.',
  ],
}
