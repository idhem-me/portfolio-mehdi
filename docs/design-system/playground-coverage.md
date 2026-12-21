# Couverture des composants du Playground

[Button](/playground#button) emploie le même libellé et la même icône pour comparer les quatre tailles de texte. Les tailles à icône seule montrent quatre glyphes distincts en densité Mobile. [Sidebar](/playground#sidebar) présente la barre de fermeture, les réglages à icône seule et huit cartes fictives qui remplissent la surface disponible et passent en grille si sa hauteur diminue. Ces scénarios suivent Auto et les densités forcées.

Les huit variantes de [Badge](/playground#badge) partagent une police de 14 px, une hauteur de 24 px et un padding horizontal de 12 px par côté dans les deux densités. Le badge de conversion d’image conserve une hauteur automatique pour les messages sur plusieurs lignes.

La démo [Breadcrumb](/playground#breadcrumb) présente les liens parents, les séparateurs et la page courante. Elle suit le sélecteur de densité du catalogue. En densité Mobile, les liens ont une cible minimale de 44 × 44 px.

Relevé statique du 7 novembre 2026, actualisé pour les nouvelles démos. Une ligne par module TSX sous `src/app`, `src/components` et `src/features`. Les modules peuvent contenir plusieurs composants. Les imports de primitives indiquent une adoption directe, sans préjuger des composants utilisés indirectement. Les feuilles CSS et modules TypeScript auxiliaires sont traités dans la revue et la liste des écarts.

Une composition absente peut être ajoutée comme scénario si elle définit une interaction ou un état réutilisable. Les pages de contenu restent des contextes d’usage. Les jeux masqués sont inventoriés uniquement dans le dépôt.

## Thème Fun

La composition `#fun` couvre la carte, le champ, les actions jaune et orange, le dialogue et leurs états de focus et de pression ; ses textes montrent la famille Bricolage Grotesque. Les démos `#button`, `#card`, `#input`, `#select`, `#switch`, `#sidebar`, `#dropdown-menu`, `#dialog` et `#sheet` montrent les primitives quand Fun est sélectionné. Les cartes des listes de réalisations et d’outils partagent les tokens de relief montrés à `#card`. Le comparatif expose aussi `--font-sans` dans chaque colonne et héberge les portails dans leur thème.

## Frutiger Aero et Liquid Glass

La barre de densité occupe toute la largeur disponible de la colonne de contenu, avec un fond transparent et un padding horizontal de 16 px. Elle est placée au-dessus d'une zone de défilement native (`overflow-y: auto`) dans une colonne haute d'un viewport. Le titre et les démonstrations défilent dans cette zone, découpée sous la bordure inférieure. Aucun calcul de clip en JavaScript ni exception liée aux dialogues n'est utilisé. La zone de défilement possède un nom accessible et reste utilisable au clavier. Les scénarios navigateur contrôlent sa limite, la stabilité de la barre et les ancres dans les deux sens de lecture.

Sur les grands écrans, l'index occupe un panneau de 11 rem au bord extérieur droit (gauche en RTL), sur toute la hauteur du viewport et avec son propre défilement. Il partage le slot `section-navigation`, les tokens `sidebar` et les primitives de menu du panneau Playground de gauche, y compris les matières des thèmes. Il reste masqué sous le seuil de conteneur de 64 rem. Le contenu principal reste centré dans sa colonne avec une largeur maximale de 48 rem.

Les compositions `#frutiger-aero` et `#liquid-glass` montrent la toile du thème, les surfaces opaques, un formulaire et son dialogue d’aperçu. Les actions exposent les reflets et la pression. Les dialogues montrent la matière superposée dans leur thème local. Ces démos suivent les densités Auto, Desktop et Mobile et le réglage clair ou sombre du site.

La composition Aero montre aussi les gels bleu et émeraude, un bouton désactivé, une zone de texte remplie et une zone invalide avec son erreur associée. Le comparatif expose les tokens de dégradés et d'ombres avec leurs aperçus. Les ancres et les contrôles de densité existants sont conservés.

La démo `#case-study` utilise les backgrounds Aero clair/sombre dans les deux diapositives du carrousel. Les images de cette démo sont cadrées en 16:9 ; les études de cas du site conservent leur format. Le carrousel accepte la répétition d'une même source sur plusieurs diapositives sans collision de clés React.

## Formulaire des listes de cadeaux

La démo `#dialog` ouvre le formulaire avec un corps défilant, les actions toujours visibles et deux boutons Ghost de taille Small qui révèlent la description et les instructions de participation, ainsi qu’un bouton Secondary pour choisir une image. Le formulaire de cadeau place le prix dans un champ plus étroit à côté du nom et aligne le champ de lien, le bouton de sélection et l’aperçu de l’image. Il présente les deux interrupteurs, le commentaire sur une ligne et le message affiché si le remplissage automatique échoue. Ces scénarios suivent les densités Auto, Desktop et Mobile du catalogue.

## `src/app`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| (dashboard)/dashboard/layout.tsx | Absente · route ou structure de page | — |
| (dashboard)/dashboard/login/page.tsx | Absente · route ou structure de page | button, input |
| (dashboard)/dashboard/page.tsx | Absente · route ou structure de page | badge, button, card, skeleton, tabs |
| \[locale\]/(game)/boutique/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(game)/cards/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(game)/jeux/cards/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(game)/jeux/clicker-burger/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(game)/jeux/tetris/page.tsx | Hors vitrine publique · jeu masqué | — |
| \[locale\]/(site)/a-propos/page.tsx | Absente · route ou structure de page | badge, tabs |
| \[locale\]/(site)/backoffice/layout.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/backoffice/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/backoffice/sessions/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/contact/page.tsx | Absente · route ou structure de page | card, separator |
| \[locale\]/(site)/jeux/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/layout.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/outils/color-generator/loading.tsx | Absente · route ou structure de page | skeleton |
| \[locale\]/(site)/outils/color-generator/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/outils/compression-image/page.tsx | Absente · route ou structure de page | skeleton |
| \[locale\]/(site)/outils/conversion-image/page.tsx | Absente · route ou structure de page | skeleton |
| \[locale\]/(site)/outils/fusion-pdf/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/outils/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/outils/qrcode/page.tsx | Absente · route ou structure de page | skeleton |
| \[locale\]/(site)/page.tsx | Absente · route ou structure de page | provider |
| \[locale\]/(site)/playground/catalog.tsx | Support du Playground | accordion, avatar, badge, button, card, date-range-select, dialog, dropdown-menu, input, provider, select, separator, sheet, skeleton, slider, switch, tabs, toast, tooltip |
| \[locale\]/(site)/playground/design-systems/page.tsx | Support du Playground | avatar, badge, button, dialog, dropdown-menu, input, native-controls, provider, skeleton, switch, tabs |
| \[locale\]/(site)/playground/layout.tsx | Support du Playground | — |
| \[locale\]/(site)/playground/local-components/page.tsx | Inventaire en développement local | badge, card |
| \[locale\]/(site)/playground/navigation.tsx | Support du Playground | — |
| \[locale\]/(site)/playground/page.tsx | Support du Playground | — |
| \[locale\]/(site)/product-designer/onewallet/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/product-designer/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/realisations/onewallet/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/realisations/page.tsx | Absente · route ou structure de page | badge |
| \[locale\]/(site)/realisations/tetris/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/(site)/realisations/trusted-interactions/page.tsx | Absente · route ou structure de page | — |
| \[locale\]/layout.tsx | Absente · route ou structure de page | — |
| layout.tsx | Absente · route ou structure de page | design-system, provider |

## `src/components/analytics`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| analytics-root.tsx | Absente · composition ou instrumentation du site | — |
| clarity.tsx | Absente · composition ou instrumentation du site | — |
| consent-banner.tsx | Absente · composition ou instrumentation du site | button |
| contact-ctas.tsx | Absente · composition ou instrumentation du site | button |
| home-ctas.tsx | Absente · composition ou instrumentation du site | button, provider |
| home-interaction-tracker.tsx | Absente · composition ou instrumentation du site | — |
| posthog-provider.tsx | Absente · composition ou instrumentation du site | — |
| tracked-link.tsx | Absente · composition ou instrumentation du site | — |
| tracking-provider.tsx | Absente · composition ou instrumentation du site | — |
| vercel.tsx | Absente · composition ou instrumentation du site | — |

## `src/components/creative`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| gaze-avatar.tsx | Absente · interaction propre à l’accueil | — |
| gravity-playground.tsx | Absente · interaction propre à l’accueil | button, native-controls, sidebar |
| paint-brush.tsx | Absente · interaction propre à l’accueil | — |
| paint-color-button.tsx | Démo dans PaintColor | — |
| paint-tool.tsx | PaintColor pour les boutons et la palette. Le dessin est testé sur l’accueil. | button |

## `src/components/design-system`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| button.tsx | Montré via Button · adaptateur interne | — |
| choice-menu.tsx | Démo dans Sidebar et usage dans le shell | dropdown-menu, sidebar |
| mehdi-button.tsx | Montré via Button sous Mehdi · implémentation interne | — |
| native-controls.tsx | Démo dans NativeControls, case native dans Textarea, NativeInput dans le comparateur | input |
| provider.tsx | Utilisé par la vitrine et le comparateur · infrastructure | — |
| sidebar-button.tsx | Démo indirecte dans Sidebar | sidebar |
| switcher.tsx | Démo dans Sidebar et usage dans le shell | — |

## `src/components/games`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| game-account-settings.tsx | Absente · contrôles partagés de jeu sans scénario | button |
| game-appearance-settings.tsx | Absente · contrôles partagés de jeu sans scénario | button |
| game-feel-settings.tsx | Absente · contrôles partagés de jeu sans scénario | badge, button, native-controls |
| game-settings/GameSettingsPanel.tsx | Démo générique du conteneur et des cards dans SettingsModal | settings-modal, card |
| game-settings/primitives/SettingsButton.tsx | Démo fictive dans SettingsModal | button |
| game-settings/primitives/SettingsCard.tsx | Démo fictive dans SettingsModal avec la primitive Card | card |
| game-settings/primitives/SettingsSection.tsx | Absente · contrôles partagés de jeu sans scénario | — |
| game-settings/primitives/SettingsSegmented.tsx | Démo fictive dans SettingsModal | button |
| game-settings/primitives/SettingsSlider.tsx | Démo fictive dans SettingsModal | native-controls |
| game-settings/primitives/SettingsToggleRow.tsx | Démo fictive dans SettingsModal | badge |
| game-settings/sections/AboutSection.tsx | Absente · contrôles partagés de jeu sans scénario | — |
| game-settings/sections/AccountSection.tsx | Absente · contrôles partagés de jeu sans scénario | — |
| game-settings/sections/AppearanceSection.tsx | Absente · contrôles partagés de jeu sans scénario | — |
| game-settings/sections/AudioSection.tsx | Absente · contrôles partagés de jeu sans scénario | — |
| game-settings/sections/HapticsSection.tsx | Absente · contrôles partagés de jeu sans scénario | — |
| game-settings-outreach.tsx | Absente · contrôles partagés de jeu sans scénario | button, dialog, input, native-controls |

## `src/components/layout`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| app-shell.tsx | Absente · composition du shell | provider, sidebar, tooltip |
| app-sidebar.tsx | Composition mobile fictive dans Sidebar | provider, sidebar, sidebar-button, switcher |
| copy-email-button.tsx | Absente · composition du shell | button |
| document-locale.tsx | Indirecte · infrastructure du document | — |
| language-switcher.tsx | Choix de langue fictif dans Sidebar | choice-menu |
| mobile-brand-bar.tsx | Absente · composition du shell | avatar, sidebar, sidebar-button |
| mobile-menu-button.tsx | Ouvrir et fermer dans la démo mobile Sidebar | button, provider, sidebar |
| section-navigation.tsx | Absente · composition du shell | provider, sidebar, sidebar-button |
| theme-provider.tsx | Indirecte · infrastructure du document | — |
| theme-toggle.tsx | Bascule fictive dans la démo mobile Sidebar | sidebar, sidebar-button |

## `src/components/media`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| active-theme-image.tsx | Sélection de la variante active, partagée avec la démo CaseStudy | — |
| browser-window.tsx | Démo dans le catalogue | — |
| safe-svg.tsx | Démo dans le catalogue | — |

## `src/components/ui`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| accordion.tsx | Démo dans le catalogue · états à vérifier | — |
| avatar.tsx | Démo dans le catalogue · états à vérifier | provider |
| badge.tsx | Démo dans le catalogue · états à vérifier | provider |
| button.tsx | Démo dans le catalogue · états à vérifier | button, mehdi-button |
| card.tsx | Démo dans le catalogue · états à vérifier | — |
| date-range-select.tsx | Démo dans le catalogue · plage, bornes, milieu, aujourd’hui, hors mois, désactivé et focus clavier | button, dropdown-menu, select |
| dialog.tsx | Démo dans le catalogue · états à vérifier | provider |
| dropdown-menu.tsx | Démo dans le catalogue · états à vérifier | provider |
| input.tsx | Démo dans le catalogue · états à vérifier | provider |
| scoped-theme.tsx | Démo dans ScopedTheme | — |
| select.tsx | Démo dans le catalogue · états à vérifier | provider |
| separator.tsx | Démo dans le catalogue · états à vérifier | — |
| settings-modal.tsx | Démo dans SettingsModal | button, dialog |
| sheet.tsx | Démo dans le catalogue · états à vérifier | button |
| sidebar.tsx | Démo interactive dans Sidebar | button, input, separator, sheet, skeleton, tooltip |
| skeleton.tsx | Démo dans le catalogue · états à vérifier | provider |
| slider.tsx | Démo dans le catalogue · états à vérifier | — |
| switch.tsx | Démo dans le catalogue · états à vérifier | provider |
| table.tsx | Démo dans Table | button |
| tabs.tsx | Démo dans le catalogue · états à vérifier | provider |
| textarea.tsx | Label, aide, erreur et valeur multiligne dans Textarea | — |
| toast.tsx | Démo dans le catalogue · états à vérifier | native-controls |
| tooltip.tsx | Démo dans le catalogue · états à vérifier | — |

## `src/features/account`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| provider.tsx | Absente · infrastructure de fonctionnalité | — |
| ui/google-sign-in.tsx | Absente · composition de fonctionnalité | button |
| ui/identity-selector.tsx | Absente · composition de fonctionnalité | avatar, button, dropdown-menu, input, native-controls, sheet |
| ui/profile-button.tsx | Absente · composition de fonctionnalité | button |
| ui/profile-help.tsx | Absente · composition de fonctionnalité | button, dropdown-menu |

## `src/features/backoffice`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| ui/dashboard.tsx | Absente · composition de fonctionnalité | card, select |
| ui/sessions.tsx | Tri et ligne interactive dans Table | button, date-range-select, select, sheet, table |
| ui/shell.tsx | Absente · composition de fonctionnalité | — |

## `src/features/cards`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| account/save-choice.tsx | Hors vitrine publique · jeu masqué | button, dialog |
| avatar/personalization.tsx | Hors vitrine publique · jeu masqué | button, toast |
| avatar/player-avatar.tsx | Hors vitrine publique · jeu masqué | — |
| client.tsx | Hors vitrine publique · jeu masqué | — |
| shop/shop.tsx | Hors vitrine publique · jeu masqué | button, card, dialog, tabs, toast |
| ui/ambient-backdrop.tsx | Hors vitrine publique · jeu masqué | — |
| ui/app.tsx | Hors vitrine publique · jeu masqué | badge, button, dropdown-menu, native-controls, scoped-theme, sheet, tabs, toast |
| ui/card-face.tsx | Hors vitrine publique · jeu masqué | badge |
| ui/cloud-save-status.tsx | Hors vitrine publique · jeu masqué | button, dialog |
| ui/collection-screen.tsx | Hors vitrine publique · jeu masqué | badge, button, dialog, input, native-controls, sheet, switch |
| ui/dev-preview.tsx | Hors vitrine publique · jeu masqué | button, dropdown-menu |
| ui/local-save-notice.tsx | Hors vitrine publique · jeu masqué | button |
| ui/opening/booster-artwork.tsx | Hors vitrine publique · jeu masqué | — |
| ui/opening/booster-cut-stage.tsx | Hors vitrine publique · jeu masqué | — |
| ui/opening/booster-selector.tsx | Hors vitrine publique · jeu masqué | badge, button |
| ui/opening/card-stack.tsx | Hors vitrine publique · jeu masqué | — |
| ui/opening/opening-scene.tsx | Hors vitrine publique · jeu masqué | badge, button, dialog, scoped-theme, tabs |
| ui/opening/quantity-picker.tsx | Hors vitrine publique · jeu masqué | button, input, sheet |
| ui/opening/special-reveal.tsx | Hors vitrine publique · jeu masqué | — |
| ui/opening-scene.tsx | Hors vitrine publique · jeu masqué | — |
| ui/profile-screen.tsx | Hors vitrine publique · jeu masqué | badge, button, dialog, tabs |
| ui/rarity-icons.tsx | Hors vitrine publique · jeu masqué | — |
| ui/reset-collection.tsx | Hors vitrine publique · jeu masqué | button, dialog |

## `src/features/case-study`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| ui/case-study-body.tsx | Glossaire dans CaseStudy · exception pour les termes en ligne | native-controls, tooltip |
| ui/case-study-slider.tsx | Navigation tactile et clavier dans CaseStudy | button, native-controls |
| ui/case-study-story.tsx | Absente · composition de fonctionnalité | button, separator |
| ui/image-lightbox.tsx | Zoom, déplacement et focus dans CaseStudy | button, dialog, native-controls |
| ui/scroll-reveal.tsx | Absente · composition de fonctionnalité | — |
| ui/theme-image.tsx | Paire de visuels fictifs dans CaseStudy | button |

## `src/features/clicker-burger`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| App.tsx | Absente · composition de fonctionnalité | badge, button, native-controls, tabs |
| client.tsx | Absente · composition de fonctionnalité | provider |
| components/LevelUp.tsx | Absente · composition de fonctionnalité | button, dialog |
| components/Sheet.tsx | Absente · composition de fonctionnalité | button, sheet |

## `src/features/color-generator`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| ui/CodeExport.tsx | Absente · composition de fonctionnalité | button, tabs |
| ui/ColorGenerator.tsx | Absente · composition de fonctionnalité | button |
| ui/ColorPicker.tsx | Démo dans ColorPicker | button, native-controls |
| ui/ControlPanel.tsx | Absente · composition de fonctionnalité | button, card, input, select, slider |
| ui/SwatchesGrid.tsx | Couleurs, copie et focus dans Swatches | button, input, native-controls |

## `src/features/cv`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| ui/company-logo.tsx | Absente · composition de fonctionnalité | — |
| ui/experience-card.tsx | Absente · composition de fonctionnalité | badge, card |
| ui/product-designer-content.tsx | Absente · composition de fonctionnalité | separator |
| ui/role-pillars.tsx | Absente · composition de fonctionnalité | — |
| ui/skills-tabs.tsx | Absente · composition de fonctionnalité | badge, tabs |

## `src/features/gift-lists`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| ui/form-dialog.tsx | Corps défilant et actions visibles dans Dialog | dialog |
| ui/forms.tsx | Formulaire de liste dans Dialog, cases et texte multiligne dans Textarea | button, input, native-controls, select, switch |
| ui/gift-views.tsx | Sélecteur Grille / Tableau, tableau desktop, cartes mobiles et menu d’actions fictifs dans [GiftActions](/playground#gift-actions) | badge, button, dropdown-menu, table |
| ui/shared.tsx | Zone multiligne dans Textarea | badge, button, dialog, dropdown-menu, input, textarea |

## `src/features/image-compression`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| ui/image-compressor.tsx | Absente · composition de fonctionnalité | badge, button, card, input, native-controls, select |

## `src/features/image-conversion`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| ui/image-converter.tsx | Absente · composition de fonctionnalité | badge, button, card, native-controls, select, slider |

## `src/features/pdf`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| pdf-merger.tsx | Absente · composition de fonctionnalité | button, native-controls |

## `src/features/qr-code`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| ui/qr-code-generator.tsx | Absente · composition de fonctionnalité | accordion, button, card, input, select, slider, switch |

## `src/features/tetris`

| Module | Couverture directe et motif | Primitives/adaptateurs importés |
| --- | --- | --- |
| feel/line-celebration.tsx | Hors vitrine publique · jeu masqué | — |
| render/board.tsx | Hors vitrine publique · jeu masqué | — |
| ui/game-over.tsx | Hors vitrine publique · jeu masqué | button, card |
| ui/gameplay-background.tsx | Hors vitrine publique · jeu masqué | — |
| ui/google-sign-in.tsx | Hors vitrine publique · jeu masqué | — |
| ui/identity-selector.tsx | Hors vitrine publique · jeu masqué | — |
| ui/leaderboard.tsx | Hors vitrine publique · jeu masqué | avatar, button, sheet |
| ui/piece-shape.tsx | Hors vitrine publique · jeu masqué | — |
| ui/player-identity.tsx | Hors vitrine publique · jeu masqué | — |
| ui/player-profile.tsx | Hors vitrine publique · jeu masqué | — |
| ui/tetris-cover.tsx | Hors vitrine publique · jeu masqué | — |
| ui/tetris.tsx | Hors vitrine publique · jeu masqué | badge, button, card, native-controls, provider, separator, sheet |

La [palette catégorielle](/playground#categorical-palette) montre les sept couleurs de pièces, la surface, le contour de projection et le reflet de la matière dans la portée du thème. Les contrôles du résultat et de la pause réutilisent les démos Button, Card et Dialog et leurs densités. La validation du canvas et de son repli reste dans les tests internes.

La démo [Button](/playground#button) inclut une touche de raccourci dans la variante Outline. Elle hérite de l’encre du bouton dans les densités Desktop et Mobile.

Pour la variante Outline de [Button](/playground#button), vérifier en Aero sombre les quatre stops du gel, le contour et l’encre du raccourci. La même variante est disponible en densités Desktop et Mobile.

### Collection Pokédex (prototype local)

En développement hors Vercel, [la pile](/playground/pokemon-collection#opening) et [la grille](/playground/pokemon-collection#collection) partagent une carte carrée. La grille ouvre le recto et le verso dans un dialogue. Les finitions de rareté sont propres à cette composition. Les gestes reprennent [Swipe Deck](https://designbookmark.com/motion/swipe-deck) et [Parallax Ticket](https://designbookmark.com/motion/parallax-ticket). Tester avec `POKEMON_DEMO=1 npx playwright test tests/pokemon-collection-responsive.spec.ts` sur le serveur de développement.

Après le choix de la collection 01 Kanto (génération I), une grille à défilement continu présente vingt exemplaires identiques du booster violet illustré par Mew. Le survol ou la pression agrandit le booster. Le paquet sélectionné remplace la grille et reste de face dans la zone d’ouverture, avec une inclinaison au survol ou au toucher. Le booster se déchire par glissement horizontal sur la bande du recto ou par le bouton sous le paquet. La séquence fixe montre une commune, une épique, une légendaire, une ultra rare puis une épique shiny. Motion anime la sortie. Au repos, seule la carte du dessus est visible. Un clic, un toucher ou un glissement révèle la suivante. Les fonds suivent la rareté. La révélation shiny inverse temporairement le thème avant de le restaurer, sauf en mouvement réduit. Les finitions Prism Rainbow et Gilded Vortex utilisent le moteur WebGL 2 de [Holospot](https://github.com/dmitrykurash/holospot) en partageant les rendus statiques. Sans WebGL 2 la surface reste celle du thème. Le texte garde son fond opaque.

Le récapitulatif reprend [Fan Cards](https://designbookmark.com/motion/fan-cards) avec cinq cartes. Les cartes suivent l’ordre de découverte de gauche à droite. La dernière reste droite et centrée au-dessus de la pile au repli. La sélection met le recto en avant. Le retournement reste réservé à la collection. Les cinq cartes de démonstration sont nouvelles. Sur les écrans étroits, la mention « Nouveau » des cartes en retrait devient une pastille. Les cartes défilent une fois puis la pile se replie avec un léger décalage. Le survol d’une carte, le toucher ou le focus clavier rouvre l’éventail. La réduction des animations désactive le défilement initial.

La démo dédiée /pokemon montre les générations I à IX, les filtres de collection, le compteur de boosters, le carrousel et le maintien pour ouvrir. Chaque série possède sa couleur, son motif et son Pokémon fabuleux. Chaque booster affiche sa contenance. Sous la génération, le compteur dénombre les numéros distincts obtenus, toutes variantes confondues. La grille remplit l’espace entre l’en-tête et la navigation. Le maintien déclenche directement la déchirure. La carte se parcourt au toucher, au clic ou au clavier, avec la progression réservée aux lecteurs d’écran. La démo reste hors navigation publique et ne nécessite aucun compte. Vérification avec POKEMON_DEMO=1 et tests/pokemon-app-responsive.spec.ts sur le serveur local.

Sur /pokemon, le choix du paquet, la déchirure et la révélation occupent la page entière. Le mode simple conserve le défilement manuel et le récapitulatif en éventail. Un clic ouvre le paquet sélectionné. Le lot de dix affiche directement la pile et révèle cinq cartes par clic, avec accès direct au récapitulatif en bas à droite. Les deux parcours permettent ensuite de revenir au choix ou de consulter la collection.

La démo locale /pokemon présente le menu extensible, le commutateur de mode sombre et les deux actions de boutique. Le test « account menu, theme and shop gifts » couvre le clavier, la persistance du thème, le crédit de stock et le tirage shiny dans la région active sur ordinateur et mobile.

- Pokémon · Sélecteur centré dans `/playground/pokemon-collection#pokemon-choice` (développement local). Génération et affichage, cibles de 44 px, clavier et défilement interne.
- Pokémon · Dans le prototype local `/playground/pokemon-collection`, `#pokemon-filters` combine raretés et types avec un aperçu du total. La fenêtre occupe tout l’écran sur mobile. Le menu flottant `#pokemon-goo` simule achat et vente sans transaction, avec fermeture par Échap et prise en charge du mouvement réduit.

- Collection Pokémon · Bascule Cartes / Liste et fiches partagées dans `/playground/pokemon-collection#collection` (développement local). La préférence est mémorisée dans le jeu.

Le [nuancier des ouvertures Pokémon](/playground/pokemon-collection#pokemon-backgrounds) couvre les sept fonds locaux dans les deux modes, avec et sans mouvement.

- Pokémon, ancre locale `#pokemon-motion` — Heatwave, Grainient, Aurora et Line Spiral avec révélation de carte et option Shiny. Boutons clavier de 44 px minimum, palettes clair/sombre et repli fixe avec mouvement réduit ou sans WebGL 2.

- Pokémon, démo locale `#opening` et `#collection` — CircularCarousel au clavier et au toucher, HoloCard en grand format. La grille de choix à défilement infini est remplacée par un anneau horizontal.
