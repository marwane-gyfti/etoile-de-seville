# Décisions

## Lot P0

- **Service worker écrit à la main, sans `vite-plugin-pwa`.** Une cinquantaine de lignes suffisent. Chaque fichier est contrôlé par son empreinte SHA-256 à l'installation : s'il en manque un, l'ancienne version reste en place. L'écran « Prêt » relit le cache avec les mêmes empreintes.
- **Barre d'état iOS classique, pas de bord à bord.** Le mode `black-translucent` a plusieurs défauts d'affichage signalés sur les iOS récents (WebKit 313800, 336512), et ce réglage est figé lors de l'ajout à l'écran d'accueil. L'heure du système reste donc visible en haut : une web app ne peut pas la masquer.
- **Polices du système** (Futura, Avenir Next). Présentes sur iPhone, donc rien à télécharger.
- **Les réponses s'affichent aussi dans la plaque du haut**, en trois colonnes qui correspondent aux couloirs. Sur les arches seules, elles seraient illisibles de loin.
- **Porte Mémoire.** Chaque question montre un symbole « à retenir ». La porte demande le dernier ou l'avant-dernier, formulation sans ambiguïté sur ce qui compte comme une porte.
- **Suites et intrus.** Une autre réponse défendable n'est jamais proposée. Les nombres intrus annoncent leur règle.
- **Porte Souvenir** : arrive avec le Carnet, lot P1b.
- **Réglage des portes par niveau dès P0.** Trois lignes de code, et sans lui les essais ne diraient rien de la difficulté.
- **Accueil P0** : la Route sans fin n'apparaît qu'une fois jouable.
- **Au galop** accepte aussi une vraie glissade rapide, pour le joueur qui garde ses réflexes de la chevauchée.

## Lot P1a, diversification

- **La chevauchée n'est plus qu'un jeu sur dix.** Quatre nouveaux jeux d'adresse aux gestes différents : Stand de tir (viser), Palmas (rythme), Panier (fusion de fruits, physique), Rebond (casse-carreaux). Cinq énigmes : Cadenas, Canaux, Azulejos, Mosaïque, Cloches.
- **La Feria** : menu libre pour choisir un jeu. La Route sans fin alterne adresse et énigme, et un jeu ne revient jamais avant deux autres du même genre.
- **Aucun nouveau jeu ne fait perdre.** Panier plein : le marchand retire les petits fruits. Balle ratée : elle revient sur la planche.
- **Palmas** se joue entièrement à l'œil, sans le son.
- **Toutes les énigmes se résolvent par déduction**, vérifié par solveur sur 1 000 grilles par type et par niveau. Les Canaux acceptent toute disposition qui arrose tous les massifs.
- **Réparation du cache** : si l'appareil efface des fichiers, le jeu les reprend seul dès qu'il y a du réseau.

## Lots P1b et P1c, l'histoire et le Carnet

- **Trois chapitres, douze énigmes, trois choix.** Tout le contenu est en données dans `src/contenu/histoire.ts`. Un nouveau chapitre s'ajoute à la fin de `PAS`, la sauvegarde retient un identifiant et non un numéro.
- **Les épreuves d'adresse de l'histoire sont variées** : la chevauchée alterne avec le panier, le stand, les palmas et le rebond.
- **La frise du temps est verticale** (le premier en haut) : les noms complets restent lisibles à 18 px. Les phrases ont été adaptées, l'ordre est le même.
- **La balance choisit toujours le résultat le moins favorable.** Si plusieurs sacs restent possibles après deux pesées, on reprend, même si le bon numéro était deviné.
- **Énigmes de l'histoire à difficulté fixe** : elles ne modifient pas les niveaux des autres modes.
- **Page 12 du Carnet** donnée par l'énigme 3.3, page 14 donnée avec la fin.
- **Corrections après lecture des sources** : Hadrien (naissance discutée), vieille à la lampe (le récit de 1630 n'a pas de lampe), crocodile (seule l'ambassade est attestée), tour du monde (un seul navire boucle le tour, deux sont rentrés), Torre del Oro (la chaîne est donnée comme légende).
- **Portes Souvenir** : uniquement sur des pages ouvertes. L'attente double après chaque bonne réponse et retombe à quatre portes après une erreur.
- **Non fait** : thème sombre, sons.

## Les huit coffrets

- **Un coffret par époque, toujours en plein air.** Le joueur tourne autour d'un objet, le décor et l'horizon ne bougent jamais. Huit lieux, 34 énigmes de 18 sortes, 23 étapes où poser un objet au bon endroit.
- **La 3D est faite sans bibliothèque.** Chaque face porte sa transformation complète et seules les faces tournées vers l'œil sont montrées. Rien ne dépend du tri des plans par le navigateur, qui varie entre Safari et Chrome.
- **Un seul dessin par mécanisme**, en SVG, utilisé en miniature sur le coffret et en grand dans le gros plan. Ce qu'on change de près se voit donc de loin.
- **Trois gestes suffisent** : glisser, toucher, choisir un objet puis toucher l'endroit. Les boutons fléchés permettent de tout faire à un pouce.
- **Passer et la solution ne concernent que l'étape en cours**, pas le coffret entier. L'aide tourne le coffret vers le bon côté.
- **Aucun ordre de jeu ne bloque.** Vérifié par 60 parties au hasard par lieu. Les énigmes de déduction ont une seule solution, vérifiée par énumération.
- **Coffrets en cours conservés un par un**, dans la même sauvegarde que le reste. Une ancienne sauvegarde reçoit simplement un voyage neuf.
- **Une page « Ce qui est vrai » après chaque lieu**, avec les étiquettes du Carnet. Les récits sans preuve sont donnés comme tels.
