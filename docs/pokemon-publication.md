# Publication de la collection Pokémon

Plan validé le 19 décembre 2026. Branche dédiée `codex/pokemon-collection`. Aucune suppression.

1. Conserver le Pokédex public, les sept langues et le masquage des autres jeux. Sur le projet Vercel portfolio-mehdi, réserver la collection au domaine pokemon.mtmd.fr et au développement local. Garder la collection hors index.
2. Conserver le mode invité. Activer Google via Supabase Auth sur le projet idhem. Autoriser le retour HTTPS sur le domaine de collection et uniquement `http://localhost:3000/api/pokemon/account/callback` en développement local hors Vercel. Le retour local mène à `/pokemon`. Créer le compte à la première connexion et garder une session HTTP seule sur les routes de compte.
3. Déployer une migration isolée avec RLS par propriétaire. Initialiser le premier album depuis la partie invitée de cette origine. En cas de conflit, préserver la version distante. Ne jamais copier une sauvegarde connectée vers le stockage invité.
4. Vérifier les ouvertures, les filtres, l’authentification, les politiques et les routes. Lancer lint, typecheck, tests et build. Commit et push sur la branche dédiée.
5. Rattacher le domaine au projet existant, créer uniquement le CNAME pokemon chez Hostinger selon la cible Vercel, vérifier DNS, HTTPS, isolation et connexion. Conserver les autres enregistrements.
6. Si nécessaire, revenir au déploiement précédent et retirer uniquement l’alias ajouté. Conserver la table et les données pour une reprise sans perte.

## Formes de la collection

Les cartes spéciales de `src/features/pokemon/appearances.json` utilisent des clés signées distinctes des espèces et des anciennes formes. Les deux PNG de chaque carte figurent dans `public/pokemon/appearances/{normal,shiny}`. La collection et sa progression incluent seulement les variantes détenues. La découverte d’une forme ne donne pas sa carte de base.

Les 30 Méga-évolutions et 12 Gigamax sont ultra rares. Les 15 autres cartes spéciales actuellement disponibles sont légendaires. Les formes régionales attendent leur génération de distribution. Alola rejoint la VII, Galar et Hisui la VIII, Paldea la IX. La migration `20261220120000_pokemon_special_cards.sql` déclare les raretés et les cartes autorisées au marché. Toute extension de la rotation doit synchroniser les règles SQL dans une nouvelle migration.

## Générations actives

La collection, les boosters, les cadeaux et les échanges sont limités à Kanto et Johto (251 espèces). Les cartes hors rotation restent dans les albums invités et privés. Les limites sont définies dans `rotation.ts`. Le Pokédex public reste complet.

## Boosters et boutique

Un booster contient six cartes, révélées dans l’ordre du tirage. Les cinq premières ont chacune un seuil de 1 % pour les légendaires et de 0,2 % pour les ultra-rares. La sixième passe à 5 % et 1 %. Si une catégorie ne contient plus d’espèce disponible, la carte est tirée dans le groupe ordinaire. Chaque booster a préalablement 0,1 % de chances de devenir un God Pack, y compris dans un lot de dix.

Un God Pack contient quatre légendaires et deux ultra-rares, dont au moins une shiny. Les six cartes sont distinctes. La page Menu Pokémon → Probabilités d’obtention donne la probabilité par carte dans un booster de sa région, tirage aléatoire du God Pack compris, puis dans un God Pack garanti. Le taux shiny est de 1 sur 4 096 pour chaque carte hors garantie.

Les albums sans solde démarrent avec 500 PokéCoins. La boutique ajoute gratuitement 500 PokéCoins par recharge sans paiement réel. Les prix de test sont de 500 pour 20 boosters, 250 pour un shiny garanti et 1 000 pour un God Pack. Les offres spéciales s’ouvrent directement. La recharge automatique du stock continue indépendamment du solde.

Le champ optionnel `coins` est enregistré dans le JSON de l’album. Les comptes gérés utilisent la commande serveur avec contrôle de révision. Le prix et le contenu du lot proviennent du serveur. Aucun changement de schéma SQL pour cette version.

## Enchères entre joueurs

Le marché utilise le même accès Google que les échanges et le même solde de PokéCoins que la boutique. La recharge gratuite reste disponible pendant les tests. Les mises et transferts sont réels dans les albums connectés. Les invités conservent leur album local séparé.

Dans Échange, choisir Marché. Le filtre Mes enchères regroupe les ventes et mises du joueur et conserve les résultats des sept derniers jours. La liste se rafraîchit toutes les huit secondes quand le marché est visible. La recherche fonctionne par nom ou numéro. Le filtre Manquantes tient compte de la variante shiny.

La mise en vente depuis la collection ou le marché demande un prix de départ et, pour le dernier exemplaire, un accord explicite. La carte sort immédiatement du stock. Les ventes durent 24 h avec dix ventes actives au maximum par compte. La première offre utilise le prix de départ, chaque suivante ajoute un PokéCoin. Toute mise dans les 30 dernières secondes ajoute 30 secondes. Un changement de prix impose une nouvelle confirmation.

La migration `20261219235632_pokemon_market.sql` réserve l’accès aux tables au serveur. L’absence de politique RLS pour les navigateurs est volontaire. Le serveur déduit la mise, rembourse le joueur dépassé et met à jour les révisions dans une transaction. La tâche pg_cron `pokemon-auction-settlement` attribue les cartes, crédite les vendeurs et restitue les invendus chaque minute, même quand les joueurs sont hors ligne. Conserver cette tâche pour terminer les ventes en cours en cas de retour à la version précédente.

Les tests SQL utilisent PGlite et exécutent directement la fonction de clôture. Le test WebKit à deux profils nécessite un serveur local avec POKEMON_TRADES_ENABLED=true et la commande `POKEMON_TRADE_TEST=1 npx playwright test tests/pokemon-trades-responsive.spec.mjs --project webkit-iphone`. Ses requêtes de compte sont simulées, avec les fonctions SQL de la migration.

## Profil joueur

La page `#profile` est réservée aux comptes Google connectés, même si les échanges sont désactivés. Le menu invité n’affiche ni avatar ni accès au profil. Le pseudo modifiable et le code ami restent dans `pokemon_players`. Le code est conservé à la modification du profil. Le partage natif transmet seulement ce code et se replie sur la copie lorsque le navigateur ne propose pas de partage.

La migration `20261220150000_pokemon_profiles.sql` est appliquée sur Supabase. Quand les échanges sont désactivés, la route de profil vérifie la session Google et la procédure privée déduit le propriétaire de la session. L’action `profile` de la route des échanges utilise l’identité vérifiée de la session et contrôle la révision, la rotation et le stock sous verrou. Le retrait du dernier exemplaire exact, y compris en mise en vente, efface le choix. Une carte rendue ne réactive pas automatiquement l’avatar. Seuls le pseudo public et la clé de carte sont montrés aux autres joueurs, sans identité Google, code ami ni contact privé.

Les tests de `tests/pokemon-trades-responsive.spec.mjs` simulent deux sessions et appliquent les migrations sur PostgreSQL local. Ils couvrent le profil, la déconnexion, la reconnexion, les invitations, un échange shiny, les restrictions de rareté, la vente et le règlement. Pour vérifier le callback sans authentification personnelle, exécuter `POKEMON_LOCAL_AUTH_TEST=1 npx playwright test tests/pokemon-domain.spec.ts --project chromium` sur localhost au port 3000.

## À propos

La page `#about` est accessible aux invités et aux comptes connectés depuis le menu de la collection. Elle reprend la mention de projet de fan fournie par le propriétaire, les crédits, la visibilité des données et le lien vers le portfolio. Les avatars utilisent les fonds fixes des cartes sans charger de moteur 3D supplémentaire.

### Cartes secrètes

Les variantes avec numéro national distinct de leur identifiant de carte sont marquées S. Elles ajoutent un point par variante possédée au numérateur uniquement (151 à Kanto, 100 à Johto, 251 au total). Les rangs de tirage et d’échange restent inchangés. Pour les fonds, le God Pack prime sur une secrète, puis viennent les ultra rares et les légendaires. Hors God Pack, en ouverture individuelle seule la carte visible détermine le fond.
