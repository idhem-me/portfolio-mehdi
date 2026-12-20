# Publication de la collection Pokémon

Plan validé le 19 décembre 2026. Branche dédiée `codex/pokemon-collection`. Aucune suppression.

1. Conserver le Pokédex public, les sept langues et le masquage des autres jeux. Sur le projet Vercel portfolio-mehdi, réserver la collection au domaine pokemon.mtmd.fr et au développement local. Garder la collection hors index.
2. Conserver le mode invité. Activer Google via Supabase Auth sur le projet idhem. Autoriser uniquement le retour HTTPS /api/pokemon/account/callback sur le nouveau domaine. Créer le compte à la première connexion et garder une session HTTP seule sur les routes de compte.
3. Déployer une migration isolée avec RLS par propriétaire. Initialiser le premier album depuis la partie invitée de cette origine. En cas de conflit, préserver la version distante. Ne jamais copier une sauvegarde connectée vers le stockage invité.
4. Vérifier les ouvertures, les filtres, l’authentification, les politiques et les routes. Lancer lint, typecheck, tests et build. Commit et push sur la branche dédiée.
5. Rattacher le domaine au projet existant, créer uniquement le CNAME pokemon chez Hostinger selon la cible Vercel, vérifier DNS, HTTPS, isolation et connexion. Conserver les autres enregistrements.
6. Si nécessaire, revenir au déploiement précédent et retirer uniquement l’alias ajouté. Conserver la table et les données pour une reprise sans perte.

## Formes de la collection

Le réglage serveur `POKEMON_FORMS_ENABLED` est désactivé par défaut. Seule la valeur `true` autorise les formes supplémentaires. Chaque variante requiert les deux PNG du même nom dans `public/pokemon/forms/normal/` et `public/pokemon/forms/shiny/`. Le nom correspond au slug de la variante, par exemple `vivillon-polar.png`. Une paire incomplète reste hors des tirages et des totaux.

Le registre `src/features/pokemon/forms.json` reprend les [formes](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_forms.csv), [espèces](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon.csv) et [types](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_types.csv) de PokéAPI. Chaque ligne contient l’identifiant stable de forme, le numéro national, la génération du booster, le slug et les types. Les formes de Hisui rejoignent les boosters de huitième génération. Les motifs et les autres formes non régionales restent dans la génération de leur espèce.

L’album conserve les clés existantes et utilise les identifiants de forme signés pour les variantes, négatifs pour les chromatiques. Le serveur conserve les clés connues en cas de désactivation. Les 11 Ultra-Chimères partagent le tirage légendaire de 5 % indépendamment de ce réglage.

## Générations actives

La collection, les boosters, les cadeaux et les échanges sont limités à Kanto et Johto (251 espèces). Les cartes hors rotation restent dans les albums invités et privés. Les limites sont définies dans `rotation.ts`. Le Pokédex public reste complet.

## Boosters et boutique

Un booster contient six cartes, révélées dans l’ordre du tirage. Les cinq premières ont chacune un seuil de 1 % pour les légendaires et de 0,2 % pour les ultra-rares. La sixième passe à 5 % et 1 %. Si une catégorie ne contient plus d’espèce disponible, la carte est tirée dans le groupe ordinaire. Chaque booster a préalablement 0,1 % de chances de devenir un God Pack, y compris dans un lot de dix.

Un God Pack contient cinq légendaires et une ultra-rare, dont au moins une shiny. À Kanto, une espèce légendaire apparaît dans ses deux versions. À Johto, les six espèces sont différentes.

Les albums sans solde démarrent avec 500 PokéCoins. La boutique ajoute gratuitement 500 PokéCoins par recharge sans paiement réel. Les prix de test sont de 500 pour 20 boosters, 250 pour un shiny garanti et 1 000 pour un God Pack. Les offres spéciales s’ouvrent directement. La recharge automatique du stock continue indépendamment du solde.

Le champ optionnel `coins` est enregistré dans le JSON de l’album. Les comptes gérés utilisent la commande serveur avec contrôle de révision. Le prix et le contenu du lot proviennent du serveur. Aucun changement de schéma SQL pour cette version.

## Enchères entre joueurs

Le marché utilise le même accès Google que les échanges et le même solde de PokéCoins que la boutique. La recharge gratuite reste disponible pendant les tests. Les mises et transferts sont réels dans les albums connectés. Les invités conservent leur album local séparé.

Dans Échange, choisir Marché. Le filtre Mes enchères regroupe les ventes et mises du joueur et conserve les résultats des sept derniers jours. La liste se rafraîchit toutes les huit secondes quand le marché est visible. La recherche fonctionne par nom ou numéro. Le filtre Manquantes tient compte de la variante shiny.

La mise en vente depuis la collection ou le marché demande un prix de départ et, pour le dernier exemplaire, un accord explicite. La carte sort immédiatement du stock. Les ventes durent 24 h avec dix ventes actives au maximum par compte. La première offre utilise le prix de départ, chaque suivante ajoute un PokéCoin. Toute mise dans les 30 dernières secondes ajoute 30 secondes. Un changement de prix impose une nouvelle confirmation.

La migration `20261219235632_pokemon_market.sql` réserve l’accès aux tables au serveur. L’absence de politique RLS pour les navigateurs est volontaire. Le serveur déduit la mise, rembourse le joueur dépassé et met à jour les révisions dans une transaction. La tâche pg_cron `pokemon-auction-settlement` attribue les cartes, crédite les vendeurs et restitue les invendus chaque minute, même quand les joueurs sont hors ligne. Conserver cette tâche pour terminer les ventes en cours en cas de retour à la version précédente.

Les tests SQL utilisent PGlite et exécutent directement la fonction de clôture. Le test WebKit à deux profils nécessite un serveur local avec POKEMON_TRADES_ENABLED=true et la commande `POKEMON_TRADE_TEST=1 npx playwright test tests/pokemon-trades-responsive.spec.mjs --project webkit-iphone`. Ses requêtes de compte sont simulées, avec les fonctions SQL de la migration.
