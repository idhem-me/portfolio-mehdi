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

### Échanges Pokémon

Le [guide des échanges](docs/pokemon-echanges.md) détaille les codes amis, les migrations, les tests locaux avec deux joueurs et le réglage serveur désactivé par défaut.
