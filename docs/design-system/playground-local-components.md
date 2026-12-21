# Composants codés localement

La page `/playground/local-components` recense les tickets ouverts en développement local. Les tickets corrigés restent consignés ci-dessous avec leurs démos. La liste est actuellement vide. Lorsque la page est masquée, son adresse redirige temporairement vers le catalogue de la même langue.

| Ticket | Statut | Résolution ou suivi |
| --- | --- | --- |
| LOCAL-01 · Pinceau | Corrigé | [Pastilles et boutons](../../src/components/creative/paint-tool.tsx) dans la démo `#paint-color`. |
| LOCAL-02 · Cadeaux, champs spécialisés | Corrigé | [Textarea](../../src/components/ui/textarea.tsx) partagée et [cases natives](../../src/components/design-system/native-controls.tsx) avec label cliquable. La démo `#textarea` montre aide, erreur et texte multiligne. |
| LOCAL-03 · Cadeaux, actions | Corrigé | Le [bouton avatar](../../src/features/gift-lists/ui/creator.tsx) utilise la taille icône large et le [lien de création](../../src/features/gift-lists/ui/public.tsx) la variante Link. La démo `#gift-actions` présente le menu et le lien. |
| LOCAL-04 · Backoffice, sessions | Corrigé | [Tri et ligne interactive](../../src/components/ui/table.tsx) partagés. La démo `#table` ouvre un détail fictif au clavier. |
| LOCAL-05 · Générateur de couleurs | Corrigé | [Sélecteur](../../src/features/color-generator/ui/ColorPicker.tsx) dans `#color-picker`, [cartes](../../src/features/color-generator/ui/SwatchesGrid.tsx) dans `#swatches`. Le fond des cartes affiche la couleur générée. Les contours et le focus utilisent les tokens du DS. |
| LOCAL-06 · Études de cas | Corrigé | [Carrousel](../../src/features/case-study/ui/case-study-slider.tsx) avec commandes tactiles et clavier, [visionneuse](../../src/features/case-study/ui/image-lightbox.tsx) avec zoom, déplacement et retour du focus. La démo `#case-study` couvre aussi le glossaire. |
| LOCAL-07 · Réglages de jeu | Corrigé | `#settings-modal` montre les cartes du DS dans un panneau fictif, avec le curseur natif, le choix segmenté sans rognage dans une carte sans bordure et [l’interrupteur](../../src/components/games/game-settings/primitives/SettingsToggleRow.tsx). |
| LOCAL-08 · Tetris, suivi interne | Suivi interne | Plateau et gestes propres à la scène couverts par les tests du jeu. |
| LOCAL-09 · Primitives interactives | Corrigé | Le [Switch](../../src/components/ui/switch.tsx) et le [Slider](../../src/components/ui/slider.tsx) séparent dimensions visuelles et dimensions d’activation. Démos `#switch` et `#slider`. |
| LOCAL-10 · Jeux masqués, suivi interne | Suivi interne | Les contrôles et gestes spécifiques sont recensés par module dans l’[inventaire interne](playground-coverage.md). |
| LOCAL-11 · Pokémon | Suivi dans la fonctionnalité | Le [catalogue](../../src/features/pokemon/catalogue.tsx) réutilise le tableau. La [scène](../../src/features/pokemon/playground.tsx) garde ses interactions propres. |
| LOCAL-12 · Cadeaux, formulaires | Corrigé | La [composition](../../src/features/gift-lists/ui/form-dialog.tsx) garde les actions visibles. La démo `#dialog` montre le formulaire de liste dans les deux densités. |

Les termes du glossaire restent dans le flux du texte. Ils dérogent à la taille des contrôles autonomes. Les boutons du carrousel, du dialogue et les autres contrôles autonomes reprennent les cibles du DS. Les compositions métier, logos et effets de scène restent inventoriés dans la [couverture générale](playground-coverage.md).

La carte de collection Pokémon est une composition locale du [prototype](/playground/pokemon-collection#collection). La pile dispose du bouton Carte suivante et le dialogue accepte le clavier. Les pastilles de rareté sont informatives. Une étoile les remplace sur les shiny. Le verso permet de sélectionner les membres découverts de la famille et indique le membre actif avec aria-current. Les numéros seuls sont inactifs. La sélection conserve la surface de carte et prend un contour accent. Le Switch du verso permet de changer de variante si les deux sprites sont disponibles dans la collection.

Le [sélecteur de boosters](/playground/pokemon-collection#opening) présente la collection puis la grille. Les flèches déplacent la sélection, Entrée affiche le booster dans la zone d’ouverture. Chaque choix est définitif pour cette ouverture. Rejouer conserve la collection. Le bouton sous le booster offre une alternative à la bande tactile de 44 px du recto.

## Application Pokémon locale

La page /pokemon est réservée au développement local, hors Vercel. Elle partage le booster et les cartes du prototype. La barre inférieure à libellé extensible, le carrousel de générations et le maintien de 1,2 seconde adaptent les exemples DesignBookmark fournis. Le carrousel se pilote aussi au clavier et les points disposent de cibles de 44 px. Les neuf séries couvrent 1 025 espèces. Les illustrations suivent l’ordre des régions avec Mew, Celebi, Jirachi, Darkrai, Victini, Diancie, Marshadow, Zarude et Pêchaminus. Les points du carrousel défilent sur les petits écrans pour garder des cibles de 44 px. La progression et le stock sont propres au navigateur. Le menu de compte reprend les ressorts Dynamic Menu et le switch animé DesignBookmark avec les tokens locaux et le thème du portfolio. Les entrées de compte et de déconnexion sont inactives. La boutique locale propose un crédit de vingt boosters et une ouverture offerte avec un shiny garanti dans la région sélectionnée.

Les lots de dix utilisent les rendus au repos Prism Rainbow et Gilded Vortex exportés depuis les canevas du prototype Holospot dans public/vendor/holospot. Les cartes du lot restent fixes pendant la lecture. L’inspection conserve le rendu interactif. Les 50 cartes sont inscrites dans le stockage local en une écriture avant la première révélation.

Dans le menu Pokémon, le sélecteur d’illustrations mémorise le choix sur cet appareil. Le mode automatique utilise les GIF fournis au projet dans public/pokemon/animated/normal et public/pokemon/animated/shiny, nommés par numéro national sans zéro initial. Chaque variante absente ou illisible reprend sa propre image fixe. Le nombre indiqué correspond aux fichiers locaux détectés, sur 2 050 variantes possibles. Le mode fixe et la préférence système de réduction des animations privilégient les illustrations statiques.

- Pokémon · Sélecteur centré dans `/playground/pokemon-collection#pokemon-choice` (développement local). Génération et affichage, cibles de 44 px, clavier et défilement interne.
- Pokémon · Dans le prototype local `/playground/pokemon-collection`, `#pokemon-filters` combine raretés et types avec un aperçu du total. La fenêtre occupe tout l’écran sur mobile. Le menu flottant `#pokemon-goo` simule achat et vente sans transaction, avec fermeture par Échap et prise en charge du mouvement réduit.

- Collection Pokémon · Bascule Cartes / Liste et fiches partagées dans `/playground/pokemon-collection#collection` (développement local). La préférence est mémorisée dans le jeu.

Les [fonds de révélation](/playground/pokemon-collection#pokemon-backgrounds) montrent les six raretés et le rendu shiny. Dans `pack.module.css`, les tokens locaux `--reveal-base`, `--reveal-glow`, `--reveal-reflection`, `--reveal-grain` et `--reveal-veil` pilotent le fond, les deux halos, le grain et le voile irisé en clair et sombre. Une seule vague part de la carte shiny la plus rare du lot. La réduction des animations préserve les couleurs sans vague ni mouvement.

Dans le jeu, la vue Images affiche cinq espèces par ligne dans l’ordre du Pokédex. Les accordéons indiquent la progression par région. Les menus Pokémon et Filtres partagent le composant PokemonMenu. Le filtre Rareté inclut Shiny. Le filtre Formes propose uniquement les catégories détenues. Affichage permet de consulter les cartes obtenues, toutes les cartes ou uniquement les emplacements manquants numérotés dans les trois vues. La préférence de vue reste locale.

Les cartes spéciales ont leur propre identifiant et leur propre rareté. La collection n’ajoute un emplacement au Pokédex que pour une variante détenue, normale ou shiny. Les anciens choix d'apparence locaux ne débloquent aucune carte.

### Fonds de révélation Pokémon

Dans le Playground local, `/playground/pokemon-collection#pokemon-motion` permet de comparer quatre effets React Bits avec un seul canevas actif pour cette démo. Les variables locales `--motion-base`, `--motion-mid`, `--motion-peak`, `--motion-glow` et `--motion-edge` fournissent les couleurs par effet et par thème. Les trois premières composent aussi le dégradé de secours. Un clic sur la rareté rejoue le contour et les éclats de la carte. Shiny superpose les étoiles. Le mouvement réduit désactive ces animations.

Les quatre effets se limitent aux 38 % supérieurs de la scène, avec un masque progressif. Les gestes sont reçus par les écouteurs React Bits sans intercepter les contrôles du jeu. La collection de démonstration montre les cadres simples de 3 à 4 px et les reflets dorés des légendaires et violets des fabuleux.

### Sélection des boosters et reflets

Dans la démo locale `/playground/pokemon-collection#opening`, la sélection utilise CircularCarousel de React Bits avec dix sachets React, sans images distantes. Glisser, cliquer sur un sachet latéral ou utiliser les flèches pour le centrer. Un clic au centre ou Entrée confirme. La sélection porte sur un seul sachet et ne modifie pas les tirages.

Dans `#collection`, ouvrir une carte rare éligible pour essayer HoloCard. Les miniatures restent statiques. Priorité aux shiny (Rainbow), puis aux secrètes (Shards), aux fabuleux (Cosmos) et aux légendaires (Gold). Le rendu conserve les sprites, le nom et les indicateurs natifs du jeu. Sans WebGL 2 ou avec réduction des mouvements, la finition statique reste visible.
