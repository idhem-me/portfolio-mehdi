# Échanges Pokémon entre amis

Plan validé pour la collection sur la branche dédiée. Préparation et tests en local uniquement. Aucune suppression de fichier, modification distante, migration appliquée en production ou nouvelle dépendance payante.

## État initial

La page Échange connaît les doublons locaux, par variante. Le navigateur tire les cartes et transmet tout l’album à la route de compte. Les politiques Supabase isolent les propriétaires mais autorisent chacun à remplacer ses quantités. Le numéro de révision protège des sauvegardes concurrentes ordinaires sans prouver l’origine des cartes. Les anciennes cartes et les imports invités ne peuvent pas être certifiés rétroactivement.

## Lots validés

1. **Albums et inventaire.** Préparer une migration dans supabase/migrations et la route de compte. Préserver les albums et leur révision. Pour les comptes participants, déplacer les nouveaux tirages et les modifications de quantités côté serveur et fermer les écritures libres. Préserver le jeu invité et la reprise de son album. Accepter le stock historique au démarrage et le premier import comme acquis, avec validation des clés et bornes. Aucun transfert depuis un invité.
2. **Amis.** Créer à la demande un code aléatoire unique, copiable et renouvelable, et un pseudonyme de jeu distinct du compte Google. Saisie du code, invitation, acceptation ou refus, retrait et blocage. Pas de recherche publique, d’adresse électronique ni d’accès au détail de l’album. Limiter les tentatives, les invitations et les propositions en attente. Un renouvellement conserve les amitiés.
3. **Propositions.** Depuis Échange, sélectionner un ami et une carte, même unique. Les cartes classiques doivent avoir la même rareté. Une shiny peut être échangée uniquement contre une autre shiny, toutes raretés confondues. Le destinataire choisit sa carte en retour ou refuse. L’expéditeur vérifie les deux cartes avec leurs variantes et confirme. Chaque dernière copie exige un avertissement nominatif et un accord explicite. Si le risque change, le serveur bloque le transfert sans cet accord. Annulation avant confirmation, expiration après 48 heures, historique privé. Aucun paiement, chat ou partage automatique de la collection.
4. **Transfert.** Contrôler le rôle et l’état à chaque étape. À la confirmation, verrouiller la proposition et les deux albums dans un ordre stable, revérifier les quantités, le lien et l’expiration puis effectuer les deux débits, les crédits et les révisions dans une transaction unique. Traiter les répétitions sans double transfert. Les offres concurrentes devenues impossibles sont refusées sans perte. Recharger les albums périmés et les offres au retour dans l’application. Utiliser les sessions Google existantes sous /api/pokemon/account et des politiques RLS restrictives.
5. **Interface et livraison.** Conserver Échange entre Collection et Boutique. Présenter les invitations, les offres reçues et envoyées et l’historique, avec compteur et états vides. Inviter les visiteurs à se connecter sans bloquer leur album local. Réutiliser le design system, les sept langues et le mode sombre. Préparer un réglage serveur initialement désactivé. Un commit local par lot. Prévoir une transition coordonnée des écritures pour les anciens clients avant toute activation distante.

## Critères

- PGlite avec deux comptes, un tiers et un invité. Couvrir les accès interdits, codes invalides, blocage, expiration, dernier exemplaire, variantes shiny, refus, annulation et confirmation répétée. Vérifier la conservation des quantités et des révisions, y compris en cas d’échec. Compléter sur PostgreSQL avec deux sessions pour vérifier les courses avant activation.
- Playwright sur mobile et ordinateur avec comptes simulés. Vérifier le retour de veille, les messages d’erreur et le clavier. Lancer tests, lint, typecheck et build.
- Avant production, vérifier les migrations, le fonctionnement avec deux comptes Google réels et la récupération après conflit. En cas de retour arrière, suspendre les nouveaux échanges, conserver les transactions validées et maintenir les protections des albums.

Références — [Verrous PostgreSQL](https://www.postgresql.org/docs/current/explicit-locking.html) et [politiques Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Mise en œuvre locale

- Le réglage serveur `POKEMON_TRADES_ENABLED` est désactivé par défaut. Les migrations locales `20261220000100` à `20261220000400` succèdent à la table des albums. Elles installent successivement la protection des inventaires, les codes et relations, les offres puis la confirmation atomique. Aucune clé supplémentaire côté navigateur. Le serveur réutilise le client privilégié existant uniquement après vérification de la session Google et de l’identité du propriétaire.
- Un code ami comporte douze caractères hexadécimaux. Le joueur peut le renouveler. Seuls son pseudo et les cartes qu’il propose sont visibles par son partenaire. Les tentatives d’invitation sont limitées à dix par tranche de dix minutes, avec vingt invitations sortantes en attente au maximum. Chaque joueur peut avoir dix offres sortantes, avec une seule offre active par paire. La boîte affiche jusqu’à cent échanges récents, en priorité les propositions ouvertes.
- Le serveur conserve la forme et la finition dans la clé signée de chaque carte. La réponse vaut accord sur les deux cartes. La confirmation finale vérifie à nouveau les deux inventaires. Si le risque pour le destinataire a changé depuis sa réponse, la proposition devient indisponible. Le prochain échange exige un nouvel accord. Une quantité nulle retire la clé de l’album.
- Les mises à jour se font à l’ouverture de l’onglet, à la reprise de focus et toutes les vingt secondes dans Échange, toutes les quatre-vingt-dix secondes ailleurs si le document est visible. Un autre appareil qui envoie une ancienne révision ne peut pas écraser le résultat.

### Reproduire les tests

1. Exécuter `node --import tsx --import ./tests/helpers/server-only.ts --test tests/pokemon-trades.test.mjs tests/pokemon-trade-api.test.ts tests/pokemon-album.test.mjs tests/pokemon-album.test.ts`. PGlite exécute les migrations sur une base temporaire. Le test du serveur simule les réponses de PostgREST.
2. Démarrer `POKEMON_TRADES_ENABLED=true npm run dev`, puis lancer `POKEMON_TRADE_TEST=1 npx playwright test tests/pokemon-trades-responsive.spec.mjs`. Deux pages utilisent des identités simulées et la même base temporaire. Les requêtes d’album et d’échange sont interceptées uniquement dans le test. Le serveur local n’accepte pas de session Google de production.
3. Relancer le serveur sans le réglage pour retrouver la collection habituelle. Les tests de non-régression utilisent `POKEMON_DEMO=1 npx playwright test tests/pokemon-app-responsive.spec.ts`.

### Activation ultérieure

Après accord de publication, vérifier les sauvegardes, les privilèges du rôle de service et la présence de la clé serveur Supabase existante. Appliquer les quatre migrations dans l’ordre sur une base de validation. Tester deux connexions PostgreSQL concurrentes, la reprise d’une ancienne session et deux comptes Google isolés avant activation publique. Déployer d’abord le code compatible avec le réglage désactivé. À l’activation, chaque compte Google qui charge son album passe à la gestion serveur. Le premier import invité reste possible à la création du compte. Les cadeaux et bonus gratuits existants restent disponibles. Les cartes historiques et importées ne constituent donc pas une preuve d’origine.

Pour suspendre les échanges, désactiver le réglage et conserver le code des tirages serveur ainsi que les migrations. Les albums déjà protégés doivent rester protégés. Ne pas restaurer une version antérieure qui réécrit leurs quantités depuis le navigateur. Les transferts terminés restent acquis.
