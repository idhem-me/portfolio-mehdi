# Échanges Pokémon entre amis

Plan validé pour la collection sur la branche dédiée. Préparation et tests en local uniquement. Aucune suppression de fichier, modification distante, migration appliquée en production ou nouvelle dépendance payante.

## État initial

La page Échange connaît les doublons locaux, par variante. Le navigateur tire les cartes et transmet tout l’album à la route de compte. Les politiques Supabase isolent les propriétaires mais autorisent chacun à remplacer ses quantités. Le numéro de révision protège des sauvegardes concurrentes ordinaires sans prouver l’origine des cartes. Les anciennes cartes et les imports invités ne peuvent pas être certifiés rétroactivement.

## Lots validés

1. **Albums et inventaire.** Préparer une migration dans supabase/migrations et la route de compte. Préserver les albums et leur révision. Pour les comptes participants, déplacer les nouveaux tirages et les modifications de quantités côté serveur et fermer les écritures libres. Préserver le jeu invité et la reprise de son album. Accepter le stock historique au démarrage et le premier import comme acquis, avec validation des clés et bornes. Aucun transfert depuis un invité.
2. **Amis.** Créer à la demande un code aléatoire unique, copiable et renouvelable, et un pseudonyme de jeu distinct du compte Google. Saisie du code, invitation, acceptation ou refus, retrait et blocage. Pas de recherche publique, d’adresse électronique ni d’accès au détail de l’album. Limiter les tentatives, les invitations et les propositions en attente. Un renouvellement conserve les amitiés.
3. **Propositions.** Depuis Échange, sélectionner un ami et une carte, même unique. Le destinataire choisit sa carte en retour ou refuse. L’expéditeur vérifie les deux cartes avec leurs variantes et confirme. Chaque dernière copie exige un avertissement nominatif et un accord explicite. Si le risque change, le serveur bloque le transfert sans cet accord. Annulation avant confirmation, expiration après 48 heures, historique privé. Aucun paiement, chat ou partage automatique de la collection.
4. **Transfert.** Contrôler le rôle et l’état à chaque étape. À la confirmation, verrouiller la proposition et les deux albums dans un ordre stable, revérifier les quantités, le lien et l’expiration puis effectuer les deux débits, les crédits et les révisions dans une transaction unique. Traiter les répétitions sans double transfert. Les offres concurrentes devenues impossibles sont refusées sans perte. Recharger les albums périmés et les offres au retour dans l’application. Utiliser les sessions Google existantes sous /api/pokemon/account et des politiques RLS restrictives.
5. **Interface et livraison.** Conserver Échange entre Collection et Boutique. Présenter les invitations, les offres reçues et envoyées et l’historique, avec compteur et états vides. Inviter les visiteurs à se connecter sans bloquer leur album local. Réutiliser le design system, les sept langues et le mode sombre. Préparer un réglage serveur initialement désactivé. Un commit local par lot. Prévoir une transition coordonnée des écritures pour les anciens clients avant toute activation distante.

## Critères

- PGlite avec deux comptes, un tiers et un invité. Couvrir les accès interdits, codes invalides, blocage, expiration, dernier exemplaire, variantes shiny, refus, annulation et confirmation répétée. Vérifier la conservation des quantités et des révisions, y compris en cas d’échec. Compléter sur PostgreSQL avec deux sessions pour vérifier les courses avant activation.
- Playwright sur mobile et ordinateur avec comptes simulés. Vérifier le retour de veille, les messages d’erreur et le clavier. Lancer tests, lint, typecheck et build.
- Avant production, vérifier les migrations, le fonctionnement avec deux comptes Google réels et la récupération après conflit. En cas de retour arrière, suspendre les nouveaux échanges, conserver les transactions validées et maintenir les protections des albums.

Références — [Verrous PostgreSQL](https://www.postgresql.org/docs/current/explicit-locking.html) et [politiques Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).
