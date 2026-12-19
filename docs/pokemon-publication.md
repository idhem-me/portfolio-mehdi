# Publication de la collection Pokémon

Plan validé le 19 décembre 2026. Branche dédiée `codex/pokemon-collection`. Aucune suppression.

1. Conserver le Pokédex public, les sept langues et le masquage des autres jeux. Sur le projet Vercel portfolio-mehdi, réserver la collection au domaine pokemon.mtmd.fr et au développement local. Garder la collection hors index.
2. Conserver le mode invité. Activer Google via Supabase Auth sur le projet idhem. Autoriser uniquement le retour HTTPS /api/pokemon/account/callback sur le nouveau domaine. Créer le compte à la première connexion et garder une session HTTP seule sur les routes de compte.
3. Déployer une migration isolée avec RLS par propriétaire. Initialiser le premier album depuis la partie invitée de cette origine. En cas de conflit, préserver la version distante. Ne jamais copier une sauvegarde connectée vers le stockage invité.
4. Vérifier les ouvertures, les filtres, l’authentification, les politiques et les routes. Lancer lint, typecheck, tests et build. Commit et push sur la branche dédiée.
5. Rattacher le domaine au projet existant, créer uniquement le CNAME pokemon chez Hostinger selon la cible Vercel, vérifier DNS, HTTPS, isolation et connexion. Conserver les autres enregistrements.
6. Si nécessaire, revenir au déploiement précédent et retirer uniquement l’alias ajouté. Conserver la table et les données pour une reprise sans perte.
