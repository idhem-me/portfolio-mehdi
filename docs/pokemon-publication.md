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

## God Pack

Chaque booster normal a un seul tirage spécial possible (5 % légendaire, 1 % ultra-rare, 0,1 % God Pack), y compris dans les lots de dix. Le God Pack garantit quatre légendaires et une ultra-rare distincts, dont au moins une carte shiny. La boutique donne aussi accès au God Pack gratuitement et sans limite, y compris pour les albums privés. Les cartes obtenues sont échangeables selon les règles habituelles.
