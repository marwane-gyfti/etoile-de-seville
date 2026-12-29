// Le Carnet de Séville. Chaque fait vient d'une source ouverte et notée dans SOURCES.md.
// Sans source, pas d'anecdote. 40 à 70 mots par page.
export type Etiquette = 'Attesté' | 'Légende' | 'Discuté'
export interface Page {
  titre: string
  texte: string
  etiquette: Etiquette
  detail?: string // ce que couvre exactement l'étiquette
  lieu?: string
  // Question des portes Souvenir. La première réponse est la bonne.
  question: string
  reponses: [string, string, string]
}

// La page n porte le numéro n + 1.
export const CARNET: Page[] = [
  {
    titre: 'Itálica', etiquette: 'Attesté', detail: 'la fondation', lieu: 'Itálica, à Santiponce',
    texte: 'En 206 avant notre ère, Scipion l’Africain fonde Itálica, à Santiponce, tout près de Séville. C’est la patrie de deux empereurs romains, Trajan et Hadrien. Trajan y serait né. Pour Hadrien, beaucoup d’historiens penchent plutôt pour Rome. On peut être d’ici et naître ailleurs.',
    question: 'Qui a fondé Itálica ?', reponses: ['Scipion', 'César', 'Hannibal'],
  },
  {
    titre: 'Plaza de España', etiquette: 'Attesté', lieu: 'Plaza de España',
    texte: 'Aníbal González dessine la place pour l’Exposition de 1929. Quarante-huit bancs de céramique y célèbrent les provinces, rangés par ordre alphabétique, ou presque. Cherche celui de Séville : il n’existe pas. Quatre ponts enjambent le canal, un pour chaque ancien royaume : Castille, León, Aragon et Navarre.',
    question: 'Combien de bancs de céramique sur la Plaza de España ?', reponses: ['48', '24', '60'],
  },
  {
    titre: 'La vieille à la lampe', etiquette: 'Légende', lieu: 'Rue Cabeza del Rey Don Pedro',
    texte: 'Une nuit, le roi Pierre Ier aurait tué un homme dans la rue sans dire son nom. Une vieille femme le reconnaît pourtant, au bruit de ses genoux. Le roi fait placer sa propre tête, en pierre, au coin de la rue. Ce récit est écrit dès 1630. La fameuse lampe, elle, appartient à d’autres versions.',
    question: 'Dans le récit de 1630, quel bruit trahit le roi Pierre ?', reponses: ['ses genoux', 'son épée', 'ses clés'],
  },
  {
    titre: 'La Giralda', etiquette: 'Attesté', detail: 'les rampes et le nom', lieu: 'La Giralda',
    texte: 'Avant d’être un clocher, la Giralda était le minaret d’une mosquée almohade. Des rampes y remplacent l’escalier, 35 selon la plupart des sources, assez larges pour un cheval. Son nom lui vient du Giraldillo, la statue posée au sommet en 1568, qui tourne avec le vent. Tout ce prestige pour une girouette.',
    question: 'Qu’était la Giralda avant d’être un clocher ?', reponses: ['un minaret', 'un phare', 'un moulin'],
  },
  {
    titre: 'La Casa de la Contratación', etiquette: 'Attesté', lieu: 'Archives des Indes',
    texte: 'Créée en 1503, la Casa de la Contratación contrôle tout le commerce avec les Amériques. Cette richesse reposait aussi sur la conquête et sur l’esclavage : la Casa délivrait des autorisations pour la traite de captifs africains. Elle est transférée à Cadix en 1717. Les Archives des Indes, elles, sont créées à Séville en 1785.',
    question: 'En quelle année la Casa de la Contratación est-elle créée ?', reponses: ['1503', '1603', '1785'],
  },
  {
    titre: 'Trois vies d’une tour', etiquette: 'Attesté', lieu: 'La Giralda',
    texte: 'Première vie : minaret de la grande mosquée. En 1248, Ferdinand III prend la ville et la mosquée devient église. Deuxième vie : clocher. Au XVIe siècle, l’architecte Hernán Ruiz lui offre un couronnement Renaissance. Troisième vie : celle que tu vois sur toutes les cartes postales.',
    question: 'En quelle année Ferdinand III prend-il Séville ?', reponses: ['1248', '1148', '1492'],
  },
  {
    titre: 'NO8DO', etiquette: 'Discuté', lieu: 'Un peu partout en ville',
    texte: 'Sur le blason de la ville, le 8 serait un écheveau de laine, madeja en espagnol. On entend alors « no me ha dejado », elle ne m’a pas abandonné. Alphonse X aurait remercié Séville de sa loyauté pendant la révolte de son fils Sanche. Belle histoire, mais personne ne l’écrit avant le XVIe siècle, et des historiens la contestent.',
    question: 'Dans NO8DO, en quoi serait fait le 8 ?', reponses: ['en laine', 'en corde', 'en fer'],
  },
  {
    titre: 'Le crocodile', etiquette: 'Légende', detail: 'le crocodile offert et la demande en mariage', lieu: 'La cathédrale, près de la cour des Orangers',
    texte: 'Entre 1260 et 1265, une ambassade d’Égypte arrive à Séville avec de l’ivoire et une girafe. Cela, une chronique le raconte. La tradition ajoute un crocodile et une demande en mariage, qu’Alphonse X aurait refusée en gardant les cadeaux. Un crocodile de bois est toujours suspendu à la cathédrale.',
    question: 'Quel animal l’ambassade d’Égypte amène-t-elle, selon la chronique ?', reponses: ['girafe', 'lion', 'chameau'],
  },
  {
    titre: 'Les oranges amères', etiquette: 'Attesté', lieu: 'Toute la ville, en janvier',
    texte: 'Séville compte plus de 47 000 orangers. Leurs fruits sont superbes et franchement amers. Ceux des rues ne se mangent pas, même en marmelade, à cause de la pollution. L’orange amère de Séville reste pourtant le fruit classique de la marmelade britannique. Azafrán a été prévenu. Il n’a pas écouté.',
    question: 'Quel goût ont les oranges de Séville ?', reponses: ['amer', 'sucré', 'salé'],
  },
  {
    titre: 'Le pont de barques', etiquette: 'Attesté', lieu: 'Le pont de Triana',
    texte: 'En 1171, le calife Abu Yaqub Yusuf fait relier Séville à Triana par un pont flottant : des planches posées sur des barques. Réparé sans cesse, le système dure jusqu’en 1852. Cette année-là, on inaugure le pont actuel, le premier pont fixe de Séville. Presque sept siècles de provisoire.',
    question: 'Sur quoi était posé l’ancien pont de Triana ?', reponses: ['barques', 'rochers', 'pilotis'],
  },
  {
    titre: 'Le tour du monde', etiquette: 'Attesté', lieu: 'Les quais du Guadalquivir',
    texte: 'Le 10 août 1519, cinq navires quittent Séville avec Magellan. Un seul boucle le tour du monde : la Victoria, menée par Elcano. Elle est de retour à Séville le 8 septembre 1522, avec dix-huit hommes d’équipage, trois Moluquois et une cargaison de clous de girofle.',
    question: 'En quelle année la Victoria revient-elle à Séville ?', reponses: ['1522', '1492', '1717'],
  },
  {
    titre: 'Le jour perdu', etiquette: 'Attesté',
    texte: 'En juillet 1522, la Victoria fait escale au Cap-Vert. L’équipage a tenu son calendrier avec soin, et pourtant il lui manque un jour. Personne ne s’est trompé. En faisant le tour du monde vers l’ouest, dans le sens du soleil, il a simplement vu un lever de soleil de moins.',
    question: 'Combien de jours manquent au calendrier de la Victoria ?', reponses: ['un', 'deux', 'sept'],
  },
  {
    titre: 'La Torre del Oro', etiquette: 'Attesté', detail: 'les dates et l’enduit, pas la chaîne', lieu: 'La Torre del Oro',
    texte: 'La tour almohade est bâtie vers 1220, au bord du fleuve, pour garder le port. On raconte qu’une chaîne le fermait jusqu’à l’autre rive : c’est sans doute une légende. On a aussi longtemps attribué son éclat à des carreaux dorés. En 2005, des restaurateurs trouvent mieux : un mortier de chaux et de paille.',
    question: 'Qu’est-ce qui faisait briller la Torre del Oro ?', reponses: ['la paille', 'l’or', 'le cuivre'],
  },
  {
    titre: 'La Cabalgata', etiquette: 'Attesté', detail: 'l’histoire, l’horaire est à vérifier', lieu: 'Le 5 janvier, dans toute la ville',
    texte: 'Le 5 janvier 1918, l’Ateneo de Séville organise sa première Cabalgata des Rois mages. En 2027, le départ est annoncé le mardi 5 janvier à 16 h, avenue de María Luisa, et l’arrivée vers 22 h à Palos de la Frontera. Ces heures viennent de la presse locale et restent à vérifier sur place.',
    question: 'En quelle année défile la première Cabalgata de l’Ateneo ?', reponses: ['1918', '1818', '1929'],
  },
]
