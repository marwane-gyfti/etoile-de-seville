// Tous les textes affichés au joueur. Aucun texte ne doit être écrit ailleurs.
// Règles : pas de tiret cadratin, pas de point-virgule, aucun mot de la liste interdite (voir tests).
import type { Consigne } from '../logique/stand'

export const TEXTES = {
  titre: "L'Étoile de Séville",
  sousTitre: 'Séville, janvier 1930',
  continuer: 'Continuer',
  chevaucher: 'En selle',
  galop: 'Au galop',
  galopDetail: 'À un pouce',
  reglages: 'Réglages',
  accueil: 'Accueil',
  pause: 'Pause',
  passer: 'Passer',
  reprendre: 'Reprendre',
  score: 'Oranges',
  serie: 'Série',
  aRetenir: 'à retenir',

  aideTitre: 'Comment on monte',
  aideLignes: [
    'Glisse à gauche ou à droite pour changer de couloir.',
    'Glisse vers le haut pour sauter les cageots et les carreaux.',
    'Glisse vers le bas pour passer sous les guirlandes.',
    'Les charrettes se contournent.',
    'Trois arches arrivent ? Lis la question et place-toi dans le couloir de la bonne réponse.',
  ],
  aideBouton: 'Compris',

  relaisRepris: 'On repart du dernier relais',
  bravo: ['Bien vu', 'Exact', 'Olé', 'Joli', 'Parfait'],
  reponse: 'Réponse',

  arriveeTitre: 'Relais atteint',
  arrivee: [
    'Azafrán réclame son salaire. En oranges, comme toujours.',
    'Azafrán regarde la sacoche, puis toi. Il attend la suite.',
    'Le courrier est à l’heure. Azafrán trouve ça suspect.',
    'Azafrán a mangé une étiquette. Heureusement, ce n’était pas la bonne.',
  ],
  meilleureSerie: 'Meilleure série',
  portesReussies: 'Bonnes portes',
  repartir: 'Repartir',

  horsLigne: 'Hors connexion',
  verification: 'Vérification des fichiers',
  pret: 'Prêt hors connexion',
  pasPret: 'Pas encore prêt',
  pretDetail: 'fichiers vérifiés sur',
  manquants: 'Fichiers manquants',
  sauvegardeOk: 'Sauvegarde : fonctionne',
  sauvegardeKo: 'Sauvegarde : impossible sur cet appareil',
  iconeOk: 'Ouvert depuis l’icône',
  iconeKo: 'Ouvert dans le navigateur, pas depuis l’icône',
  reverifier: 'Vérifier à nouveau',
  version: 'Version',
  installer: 'Pour jouer sans réseau : bouton Partager, puis « Sur l’écran d’accueil ». Ouvre ensuite le jeu depuis son icône.',
  majPrete: 'Installer la nouvelle version',
  tourner: 'Remets le téléphone en position verticale',

  jouer: 'Jouer',
  regle: 'La règle',
  aide: 'Aide',
  indice: 'Indice',
  solution: 'Voir la solution',
  suite: 'Continuer',
  encore: 'Encore une',
  autreJeu: 'Autre jeu',
  resolu: 'Résolu',
  histoire: 'L’histoire',
  route: 'La Route sans fin',
  routeDetail: 'Course, adresse, énigmes, de ville en ville',
  feria: 'La Feria',
  feriaDetail: 'Choisis ton jeu',
  feriaTitre: 'Les stands',
  ouvertes: 'Énigmes',
  arcades: 'Adresse',
  etape: 'Étape',
  epreuve: (n: number) => `Épreuve ${n} sur 4`,

  jeux: {
    chevauchee: { nom: 'La Chevauchée', genre: 'Course', regle: 'Glisse pour changer de couloir, sauter ou te baisser. Prends l’arche de la bonne réponse.' },
    stand: { nom: 'Le Stand de tir', genre: 'Réflexes', regle: 'Touche les cibles demandées en haut, et seulement celles-là. La consigne change en cours de route.' },
    palmas: { nom: 'Les Palmas', genre: 'Rythme', regle: 'Touche l’écran au moment où l’aiguille passe sur une orange. Laisse passer les carreaux bleus.' },
    panier: { nom: 'Le Panier', genre: 'Fruits à marier', regle: 'Glisse pour viser, relève le doigt pour lâcher. Deux fruits identiques qui se touchent en font un plus gros.' },
    rebond: { nom: 'Le Rebond', genre: 'Casse-carreaux', regle: 'Déplace la planche avec le doigt et renvoie l’orange. Chaque carreau touché retrouve ses couleurs.' },
    cadenas: { nom: 'Le Cadenas', genre: 'Déduction', regle: 'Trouve le code. Tous ses chiffres sont différents. Chaque ligne dit combien de chiffres sont justes. Touche un chiffre d’une ligne pour le barrer.' },
    canaux: { nom: 'Les Canaux', genre: 'Tuyaux à tourner', regle: 'Touche une case pour la tourner. L’eau arrive par la gauche et doit atteindre tous les massifs.' },
    azulejos: { nom: 'Les Azulejos', genre: 'Sudoku de motifs', regle: 'Chaque ligne, chaque colonne et chaque bloc contient les six motifs, une seule fois chacun.' },
    mosaique: { nom: 'La Mosaïque', genre: 'Image cachée', regle: 'Les nombres donnent la longueur des groupes de carreaux, dans l’ordre. Entre deux groupes, il y a au moins un vide.' },
    cloches: { nom: 'Les Cloches', genre: 'Mémoire', regle: 'Regarde les cloches s’allumer, puis touche-les dans le même ordre. La suite s’allonge à chaque fois.' },
  } as Record<string, { nom: string; genre?: string; regle: string }>,

  stand: {
    justes: 'Cibles justes',
    consigne: (k: Consigne): string => {
      const formes = { soleil: 'soleils', orange: 'oranges', cheval: 'chevaux', tour: 'tours', vague: 'vagues', etoile: 'étoiles' }
      const masculin = ['rouges', 'bleus', 'verts', 'noirs'], feminin = ['rouges', 'bleues', 'vertes', 'noires']
      switch (k.type) {
        case 'couleur': return `Seulement les ${feminin[k.c]}`
        case 'saufCouleur': return `Tout sauf les ${feminin[k.c]}`
        case 'forme': return `Seulement les ${formes[k.s]}`
        case 'saufForme': return `Tout sauf les ${formes[k.s]}`
        case 'lesDeux': return `Les ${formes[k.s]} ${(k.s === 'soleil' || k.s === 'cheval' ? masculin : feminin)[k.c]}`
        case 'alterne': return 'Change de forme à chaque tir'
      }
    },
  },
  palmas: { frappe: 'Frappe', pile: 'Pile', bien: 'Bien', rate: 'À côté', justes: 'Temps justes', parfaits: 'Frappes pile' },
  panier: {
    but: (f: string) => `Obtiens ${f}`,
    fruits: ['une olive', 'une cerise', 'une figue', 'un citron', 'une orange', 'une grenade', 'un melon', 'une pastèque'],
    suivant: 'Ensuite', menage: 'Le marchand fait de la place',
  },
  rebond: { bonus: 'Une de plus', perdues: 'Balles ratées' },

  enigmes: {
    bien: (n: number) => (n > 1 ? `${n} bien placés` : '1 bien placé'),
    mal: (n: number) => (n > 1 ? `${n} mal placés` : '1 mal placé'),
    aucun: 'aucun chiffre juste', effacer: 'Effacer',
    pasColle: (n: number) => (n > 1 ? `Ce code contredit ${n} lignes, en rouge` : 'Ce code contredit la ligne en rouge'),
    cadenas1: (i: number, c: string) => `Commence par la ligne ${i}, où rien n’est juste. Elle élimine ${c}. Je les ai barrés.`,
    cadenas1bis: (i: number, n: number) => `Commence par la ligne ${i}, la plus riche : ${n} de ses chiffres sont dans le code.`,
    cadenas2: (c: string, n: number) => `Le dernier chiffre, en position ${n}, est le ${c}.`,
    cadenas3: (c: string, n: number) => `Le code est ${c}. C’est le seul qui respecte les ${n} lignes à la fois.`,
    canaux1: 'Pars de l’arrivée d’eau, à gauche. Je viens de la mettre dans le bon sens. Regarde ensuite les bords : un canal n’y pointe jamais vers l’extérieur.',
    canaux2: 'Voici quatre cases de plus, bien orientées. Elles ne bougeront plus.',
    canaux3: 'L’eau part de la gauche et se partage à chaque embranchement. Tous les massifs sont arrosés.',
    azulejos1: { seul: 'Regarde la case encadrée. Avec sa ligne, sa colonne et son bloc, un seul motif reste possible.', place: 'Regarde la case encadrée. Un des motifs ne peut aller que là dans sa ligne, sa colonne ou son bloc.' },
    azulejos2: { seul: (s: string) => `C’est : ${s}. Les cinq autres motifs sont déjà autour.`, place: (s: string) => `C’est : ${s}. Ce motif n’avait pas d’autre place.` } as Record<string, (s: string) => string>,
    azulejos3: 'Voici la grille complète. Chaque ligne, chaque colonne et chaque bloc contient les six motifs.',
    azulejosErreur: 'Avant d’avancer, revois la case encadrée. Son motif n’est pas le bon.',
    azulejosErreurOtee: 'Le motif encadré n’était pas le bon, je l’ai retiré.',
    poser: 'Poser', croix: 'Marquer vide', mosaiqueNom: 'Image', motif: 'Motif de faïence',
    mosaique1plein: (l: number) => `Commence par la ligne ${l}. Ses nombres la remplissent entièrement.`,
    mosaique1: (l: number) => `Commence par la ligne ${l}, la plus remplie. Certaines cases sont prises quel que soit le départ.`,
    mosaique2: 'Voici deux lignes complètes.',
    mosaique3: 'Voici l’image entière. Chaque ligne et chaque colonne correspond à ses nombres.',
    regarde: 'Regarde bien', aToi: 'À toi', encore: 'On la rejoue', uneDePlus: 'Oui, et une de plus',
    cloches1: 'La suite repasse, plus lentement.',
    cloches2: 'La suite repasse et reste affichée au-dessus des cloches.',
    cloches3: 'Voici la suite complète, dans l’ordre.',
  },

  portes: {
    calcul: 'Combien font',
    encre: 'Quelle est la couleur de l’encre ?',
    mot: 'Quel mot est écrit ?',
    dernier: 'Le dernier symbole à retenir ?',
    avantDernier: 'L’avant-dernier symbole à retenir ?',
    intrus: 'Trouve l’intrus',
    impair: 'Lequel est impair ?',
    pasMultiple: (n: number) => `Lequel n’est pas un multiple de ${n} ?`,
    suite: 'Quel nombre vient ensuite ?',
    espagnol: 'En espagnol, que veut dire',
  },
}
