# L'Étoile de Séville

Jeu en français, jouable sans réseau, dans la Séville de 1930 : une histoire en trois chapitres, un voyage de huit coffrets à ouvrir à travers l'histoire d'Espagne, une route sans fin, cinq jeux d'adresse et douze sortes d'énigmes.

L'intrigue et les personnages sont inventés. Les anecdotes du Carnet et les faits des coffrets sont sourcés dans `SOURCES.md`.

```
npm ci
npm test
npm run build
npm run preview
```

- `src/contenu` : tous les textes et la matière des questions, séparés du moteur
- `src/logique` : règles et simulations, sans affichage et testées
- `src/jeux` : affichage de chaque jeu, une fonction par jeu
- `scripts/precache.mjs` : liste les fichiers avec leur empreinte et génère le service worker
- `DECISIONS.md` : choix faits en cours de route
