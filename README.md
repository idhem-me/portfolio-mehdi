# Portfolio Mehdi

Portfolio multilingue avec une vitrine du design system et des démos interactives.

## Développement local

```sh
npm ci
npm run dev
```

Ouvrir http://localhost:3000. Pour les fonctionnalités connectées, utiliser les variables documentées dans `.env.example` avec un environnement de test dédié.

## Vérifications

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Pour les suites navigateur, démarrer le serveur local puis lancer `npm run test:e2e`. Voir [AGENTS.md](AGENTS.md) pour les suites ciblées et les consignes du dépôt.

### Pokédex public

Le catalogue et les fiches restent disponibles sur `/jeux/pokemon` dans les sept langues. Le [jeu de collection](https://github.com/idhem-me/pokemon) possède son propre dépôt et son propre déploiement. Voir [la répartition des responsabilités](docs/pokemon-publication.md).
