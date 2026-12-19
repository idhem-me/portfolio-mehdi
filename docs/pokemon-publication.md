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

## Enchères entre joueurs — première version simplifiée, non déployée

Le [marché de HoloPocket](https://holopocket.fr/marche) affiche le montant et le temps restant, puis le minimum et le solde dans le détail. Ces informations suffisent pour la première version. Garder la navigation actuelle. Dans Échanges, proposer Amis et Marché. Un filtre « Mes enchères » rassemble les ventes et les mises du joueur.

1. **Préparer la monnaie.** Avant ouverture du marché, limiter les recharges gratuites ou séparer les crédits de test des fonds utilisables aux enchères. Définir le sort des soldes et des cartes obtenus pendant la phase de test. Prévoir des récompenses quotidiennes et par ouverture classique.
2. **Créer le registre serveur.** Migration Supabase pour les portefeuilles, mouvements, ventes, mises et notifications. Réserver les opérations aux comptes connectés, avec politiques de visibilité par propriétaire, identifiant unique de requête et historique des mouvements. Ne jamais importer un solde invité dans un portefeuille marchand.
3. **Vendre.** Depuis la collection, choisir uniquement le prix initial et confirmer une durée fixe de 24 h. Limiter à dix ventes actives. Avertir pour le dernier exemplaire et immobiliser la carte pour éviter un échange simultané.
4. **Enchérir.** Afficher la carte, le montant actuel et le temps restant. Rechercher par nom et filtrer sur les cartes manquantes. Préremplir le prix de départ ou la meilleure mise plus un PokéCoin et afficher le solde après confirmation. Interdire les mises sur ses propres ventes. Bloquer les fonds de la meilleure offre, libérer immédiatement ceux du joueur dépassé et indiquer son statut dans Mes enchères. Prolonger de 30 secondes si une offre arrive dans les 30 dernières secondes.
5. **Clôturer.** Utiliser l’heure du serveur et une transaction unique pour attribuer la carte, verser le montant et actualiser les révisions. Restituer les invendus. Permettre une reprise après interruption sans double règlement.
6. **Valider.** Tester les mises concurrentes, les soldes insuffisants, les expirations, les tentatives de double dépense et la protection des comptes privés avec plusieurs profils simulés avant tout déploiement.
