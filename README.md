# L'Étoile de Séville

Jeu en français, jouable sans réseau : une chevauchée à trois couloirs dans la Séville de 1930, où il faut choisir la bonne arche en répondant à une question.

L'intrigue et les personnages sont inventés.

```
npm ci
npm test
npm run build
npm run preview
```

- `src/contenu` : tous les textes et la matière des questions, séparés du moteur
- `src/logique` : simulation, portes, sauvegarde, sans affichage et testées
- `scripts/precache.mjs` : liste les fichiers avec leur empreinte et génère le service worker
- `DECISIONS.md` : choix faits en cours de route
