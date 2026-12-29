// Étapes de la Route sans fin : un décor et une scène, sans aucun fait historique affirmé.
export interface Decor { palette: number; silhouette: number }
export const ETAPES: { nom: string; texte: string; decor: Decor }[] = [
  { nom: 'Plaza de España', texte: 'La sacoche est pleine et la place est vide. Azafrán y voit une occasion de galoper. Tu y vois surtout du courrier en retard.', decor: { palette: 0, silhouette: 0 } },
  { nom: 'Triana', texte: 'Un potier attend sa lettre depuis trois jours. Il l’ouvre, la lit, éclate de rire et refuse de t’expliquer. Azafrán, lui, a trouvé une orange.', decor: { palette: 1, silhouette: 1 } },
  { nom: 'La Macarena', texte: 'Quelqu’un t’appelle par ton nom depuis un balcon. Le balcon est désert. Sur la rambarde, un carreau de céramique encore tiède.', decor: { palette: 2, silhouette: 2 } },
  { nom: 'Sur la route de Carmona', texte: 'Des collines, des oliviers, et personne à qui demander son chemin. Azafrán choisit à gauche avec beaucoup d’assurance. C’était à droite.', decor: { palette: 3, silhouette: 3 } },
  { nom: 'Cordoue', texte: 'Une marchande te confie un colis qui fait tic-tac. Tu l’ouvres par prudence. C’est une pendule, et elle est vexée.', decor: { palette: 1, silhouette: 2 } },
  { nom: 'Grenade', texte: 'Il y a de la neige au loin et des oranges tout près. Azafrán a fait son choix. Toi, tu cherches un certain monsieur Paredes, qui prétend ne pas exister.', decor: { palette: 4, silhouette: 3 } },
  { nom: 'Malaga', texte: 'La mer, enfin. Azafrán la regarde longtemps, puis goûte. Il ne fera pas deux fois cette erreur.', decor: { palette: 0, silhouette: 1 } },
  { nom: 'Cadix', texte: 'Le vent a emporté trois enveloppes. Deux sont revenues seules. La troisième t’attend sur le quai, ouverte, avec une réponse.', decor: { palette: 2, silhouette: 1 } },
  { nom: 'Jerez', texte: 'Ici, tout le monde parle à ton cheval avant de te parler. Azafrán trouve cette ville remarquablement bien élevée.', decor: { palette: 3, silhouette: 2 } },
  { nom: 'Tolède', texte: 'L’adresse dit simplement : la porte bleue. Tu comptes quarante portes bleues. Sur la quarante et unième, quelqu’un a peint une étoile.', decor: { palette: 4, silhouette: 2 } },
  { nom: 'Salamanque', texte: 'Un professeur corrige ta lettre avant de la signer. Il te rend aussi ton chapeau, avec une note : peut mieux faire.', decor: { palette: 1, silhouette: 0 } },
  { nom: 'Valence', texte: 'Des orangers jusqu’à l’horizon. Azafrán ne bouge plus. Il va falloir négocier.', decor: { palette: 3, silhouette: 3 } },
]
