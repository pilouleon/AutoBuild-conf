# AutoBuild

> **Votre prospect vous parle de son projet, vous lui montrez la maquette avant de raccrocher.**

Application desktop (macOS et Windows) pour les agences de développement et ESN qui vendent du sur-mesure
(intranet, extranet, ERP, applications métier). Pendant le premier rendez-vous en visio :

1. **Avant** : le rendez-vous est créé à l'avance (prospect, site web, créneau) ; AutoBuild récupère l'identité
   visuelle du prospect et prépare une maquette de départ dans le bon template.
2. **Pendant** : l'interface se retire. Un **widget** reste par-dessus la visio (invisible en partage d'écran) :
   infos obtenues en vert, infos à obtenir en bas, avancement du brief et de la maquette. AutoBuild écoute sans bot
   (micro = le commercial, son de l'ordinateur = le prospect), transcrit (Gemini), remplit le **brief** avec une
   citation exacte pour chaque info (Claude ou Gemini), et l'IA **code la maquette** à partir du template.
3. **Fin** : la maquette s'ouvre en plein écran, aux couleurs du prospect, avec ses objets métier et ses mots.
4. **Après** : chaque rendez-vous garde sa synthèse, son brief, sa transcription, sa maquette (et ses versions) et
   son compte rendu ; le rendez-vous suivant reprend la maquette.

| Préparation | Widget pendant l'appel | Maquette en fin d'appel |
|---|---|---|
| ![Préparation](docs/captures/1-preparation.png) | ![Widget](docs/captures/2-widget.png) | ![Maquette](docs/captures/4-maquette.png) |

| Interface pendant l'appel | Fiche après l'appel | Brief et preuves |
|---|---|---|
| ![En cours](docs/captures/3-interface-en-cours.png) | ![Synthèse](docs/captures/5-synthese.png) | ![Brief](docs/captures/6-brief.png) |

| Premier lancement | Aujourd'hui | Compte rendu |
|---|---|---|
| ![Premier lancement](docs/captures/8-premier-lancement.png) | ![Aujourd'hui](docs/captures/0-accueil.png) | ![Compte rendu](docs/captures/7-compte-rendu.png) |

---

## Démarrer

Prérequis pour le développement : **Node.js 22** et npm.

```bash
npm run setup      # installe l'application + les dépendances du template « socle »
npm run dev        # lance l'application
```

### Mode démo : 4 faux rendez-vous, Claude qui code pour de vrai

**Mode démo** (menu) ou *Choisir une démonstration* au premier lancement : 4 rendez-vous visio fictifs entre un
commercial et un prospect (dialogues originaux, écrits sur le modèle de vrais transcripts de rendez-vous) :

| Scénario | Projet | Durée |
|---|---|---|
| Brenvale (négoce de matériaux) | extranet / portail client | ~10 min |
| Hespéride (réseau de cliniques) | intranet RH et communication | ~8 min |
| Morvan (menuiserie industrielle) | ERP atelier : devis, fabrication, stock | ~8 min |
| Ternovia (travaux publics) | application métier de pilotage de chantiers | ~9 min |

Pendant la démo, AutoBuild affiche côte à côte la **conversation**, le **journal de Claude** (ce qu'il note dans le
brief, les fichiers qu'il lit et écrit avec un extrait du code, la compilation, chaque nouvelle version) et la
**maquette** qui se met à jour. Trois modes :

| Mode | Vitesse | Ce qui se passe |
|---|---|---|
| **Claude code en direct** | **×1 imposé** | Claude remplit vraiment le brief et code vraiment la maquette, au rythme réel de la conversation. Nécessite Claude (Claude Code connecté ou clé API) et la génération sur mesure activée. La démo est enregistrée. |
| **Rediffusion** | ×1 à ×20 | Rejoue une démo déjà codée (conversation, journal, brief et versions de la maquette) sans aucun appel à Claude. Les 3 dernières par scénario sont gardées dans `rediffusions/` des données de l'application. |
| **Aperçu sans IA** | ×1 à ×20 | Brief rejoué tel qu'une IA l'aurait rempli, maquette de base sans Claude. Pour découvrir l'interface sans rien configurer. |

La démo se termine d'elle-même à la fin de la conversation ; *Widget* montre le widget utilisé pendant un vrai appel.
Les scénarios sont dans `scenarios/` (transcript, site web fictif, patchs de brief) ; `AUTOBUILD_SCENARIOS=dossier`
en charge d'autres.

### Connecter Claude Code

**Paramètres › Connecter Claude Code** (ou *Claude Code* en bas du menu) : un tutoriel en 3 étapes.
1. **Installer** : la commande officielle s'affiche (`curl -fsSL https://claude.ai/install.sh | bash` sur Mac et Linux,
   `irm https://claude.ai/install.ps1 | iex` dans PowerShell sur Windows), avec *Copier* et *Ouvrir le terminal et
   installer* ; AutoBuild détecte l'installation toute seule.
2. **Se connecter** : *Ouvrir Claude Code pour me connecter* lance `claude` dans le terminal, qui propose la connexion
   à votre compte Claude (abonnement Pro, Max, Team ou Enterprise, ou compte Console).
3. **Vérifier** : *Tester la connexion* fait un vrai petit appel ; AutoBuild passe alors en mode « Claude Code ».

**Pour un vrai rendez-vous**, ouvrez **Paramètres › Accès à l'IA** (ou suivez la mise en route en 4 étapes du premier lancement) :

| Accès | Sert à | Sans lui |
|---|---|---|
| Clé Gemini (Google AI Studio) | transcription en direct ; brief en option | pas de transcription |
| Claude : **clé API Anthropic** *ou* **Claude Code installé** (votre abonnement) | brief ; génération sur mesure de la maquette | maquette de base uniquement |

Les clés sont chiffrées par le système (trousseau macOS / DPAPI Windows). En développement, les variables
`ANTHROPIC_API_KEY` et `GEMINI_API_KEY` sont aussi lues.

**Mode « Claude Code installé »** : AutoBuild lance le Claude Code officiel du poste en mode headless (`claude -p`),
qui utilise sa propre connexion (`claude` puis `/login`). AutoBuild ne lit, ne copie ni ne stocke aucun identifiant.
Ce mode sert à **tester sur son propre poste** ; pour un produit distribué à des clients, Anthropic demande
l'authentification par clé API ([conditions](https://code.claude.com/docs/en/legal-and-compliance)).

### Installeurs Mac et Windows

Les installeurs sont publiés dans les **Releases** du dépôt (version officielle « Latest », ou pré-versions « version de test ») :
`AutoBuild-Setup-x.y.z.exe` (Windows), `AutoBuild-x.y.z-arm64.dmg` (Mac Apple Silicon), `AutoBuild-x.y.z-x64.dmg`
(Mac Intel). Guide d'installation et de test : [docs/notes-version.md](docs/notes-version.md).

**Mises à jour** : à partir de la 0.4.1, l'application cherche une nouvelle release au démarrage puis toutes les
4 heures, la télécharge en arrière-plan et propose *Installer et redémarrer* (menu, palette ⌘K, Paramètres › À propos).
Une release n'est proposée que si sa version (`package.json`) est plus récente : **augmentez la version avant chaque
publication**. Sur Mac, l'archive `AutoBuild-x.y.z-<arch>-mac.zip` sert à la mise à jour (sans certificat Apple, le
mécanisme standard de macOS refuse d'installer : AutoBuild remplace lui-même l'application) ; sur Windows,
l'installeur est relancé en mode silencieux. Voir `src/main/updater.ts`.

Pour en produire de nouveaux : onglet **Actions** → « Tests et installeurs » → *Run workflow* (ou pousser un tag `v*`).
En local : `npm run dist:mac` (sur un Mac) ou `npm run dist:win` (sur un PC Windows).

---

## Un rendez-vous, de bout en bout

1. **Nouveau rendez-vous** (en haut à droite) : entreprise, site web, créneau, lien de la visio, interlocuteurs,
   contexte, notes. La **préparation** démarre aussitôt : identité visuelle, template, maquette de départ, plan B.
2. **Démarrer l'écoute** (écran *Aujourd'hui*, carte « Prochain appel » du menu, fiche du rendez-vous ou palette ⌘K) :
   le *contrôle avant appel* vérifie en direct votre micro et le son de la visio ; cochez l'accord du prospect,
   *Lancer l'enregistrement*.
3. **Pendant l'appel**, seul le widget reste à l'écran : regardez le bas de la liste (ce qui manque). Boutons :
   réduire en pastille, revenir à l'interface (bandeau rouge, brief/maquette/transcription en direct), fermer
   (l'enregistrement continue), pause. Raccourci **Ctrl/⌘ + Alt + C**.
4. **Terminer** → la maquette est finalisée puis s'ouvre en plein écran : partagez cette fenêtre.
5. **Après** : fiche du rendez-vous → *Synthèse* (besoin, qualification, à creuser), *Brief* (chaque info avec son
   passage de transcription), *Transcription*, *Maquette* (pages, versions, restauration), *Compte rendu* (aperçu,
   destinataires, ouvrir dans la messagerie, copier, PDF, Markdown) ; *Planifier la suite* reprend la maquette et le brief.

### Organisation des écrans (0.4)

| Menu | Contenu |
|---|---|
| **Aujourd'hui** (⌘1) | prochain appel et sa préparation, journée, à finir (comptes rendus, suites) ; mise en route en 4 étapes au premier lancement |
| **Agenda** (⌘2) | liste filtrée par statut, ou semaine ; fiche avant l'appel, fiche après l'appel |
| **Prospects** (⌘3) | entreprises, interlocuteurs, identité visuelle, maquettes |
| **Bibliothèque › Templates et pages** | templates intégrés, 12 pages prêtes à l'emploi, templates de l'agence |
| **Prochains appels** | les 3 prochains rendez-vous, dans le menu |
| **Mode démo** | 4 faux rendez-vous : Claude code en direct (×1), rediffusion (×1 à ×20) ou aperçu sans IA |
| **Claude Code** | état de la connexion et tutoriel *Connecter Claude Code* |
| **Paramètres** (⌘,) | Compte · Pendant l'appel (IA, audio, widget, brief, maquette) · Après l'appel (comptes rendus) · Application (raccourcis, données, diagnostic, mode démo, guide, à propos) |

Partout : **⌘K** (Ctrl K) recherche et lance une action, **⌘N** nouveau rendez-vous.

Utilisez un **casque** : sinon le micro capte aussi la voix du prospect. Les maquettes sont des projets Vite + React
modifiables, dans `Documents/AutoBuild/maquettes/`.

---

## Comment ça marche

```
 Micro (commercial) ─┐
                     ├─► découpage sur les silences ─► Gemini (transcription) ─► transcript horodaté
 Audio système ──────┘        (renderer, 16 kHz)          (main, par tronçons      S1, S2… commercial / prospect
 (prospect)                                                 ou flux Live)                  │
                                                                                           ▼
                        brief.json ◄── vérification des citations ◄── Claude ou Gemini (toutes les 25 s)
                            │                                          sorties structurées
             ┌──────────────┼──────────────────────┐
             ▼              ▼                      ▼
     widget (par-dessus  générateur de base    agent Claude (Agent SDK) ─► modifie le code du template
     la visio)           (app.json, sans IA)        │                         dans l'espace de travail
                             │                      ▼
                             └──────────► compilation TypeScript : OK → instantané ; échec → retour arrière
                                                    │
                                                    ▼
                                    preview Vite locale (rechargement à chaud) ─► fenêtre partagée au prospect
```

Détails et choix techniques : [docs/architecture.md](docs/architecture.md).

| Document | Contenu |
|---|---|
| [docs/projet.md](docs/projet.md) | Cahier des charges initial et décisions validées |
| [docs/architecture.md](docs/architecture.md) | Flux, choix techniques, garde-fous, coûts, limites connues |
| [docs/grille-qualification.md](docs/grille-qualification.md) | Les 26 informations de la grille commune |
| [docs/catalogue-projets.md](docs/catalogue-projets.md) | Types de projets d'une agence (dont imagile.fr) et feuille de route des templates |
| [docs/templates.md](docs/templates.md) | Les 4 templates intégrés, la bibliothèque de pages, créer ou brancher un template (contrat pour les agences) |
| [docs/tests-terrain.md](docs/tests-terrain.md) | Ce qui est testé, ce qui reste à tester sur Mac/Windows, protocole des 3 faux rendez-vous |

## Structure du dépôt

```
src/shared/      logique pure (testée) : brief, grille, preuves, catalogue, découpage audio, générateur de base
src/main/        processus principal Electron : données du poste, moteur des rendez-vous, transcription Gemini,
                 brief Claude/Gemini, extraction de marque, générateur (espace de travail, versions, agent, preview)
src/renderer/    interface : écrans (aujourd'hui, agenda, prospects, bibliothèque, paramètres), widget, capture audio
templates/socle/ projet Vite + React + Tailwind piloté par app.json : kit d'interface, bibliothèque de 12 pages,
                 CLAUDE.md pour l'agent
templates/erp, app-metier, extranet, intranet/   templates intégrés (manifestes qui étendent le socle)
scenarios/       faux rendez-vous rejouables (transcript + site web fictif + patchs de brief)
scripts/         démo sans interface, tests de bout en bout de l'application et de la chaîne audio
```

## Tests

```bash
npm test                 # tests unitaires et d'intégration (brief, preuves, audio, générateur, garde-fous)
npm run typecheck        # TypeScript : application + template
npm run demo:headless    # pipeline complet sans interface : scénario → brief → maquette → compilation
npm run test:app         # application Electron pilotée (xvfb-run sous Linux) avec captures d'écran
npm run test:demo        # connecteur Claude Code + démo en direct puis rediffusion ×20 (Claude Code simulé)
npm run test:audio       # chaîne audio réelle avec le micro factice de Chromium
```

## État

Fonctionne et testé : parcours complet en démonstration (création, préparation, widget, fin, présentation,
rendez-vous passé), démo en direct et rediffusion (avec un Claude Code simulé), connecteur Claude Code, 4 templates et leur bibliothèque de pages, extraction de marque, générateur de base, garde-fou de
compilation et versions, chaîne audio (micro + son de l'ordinateur) jusqu'à l'envoi des tronçons. **À valider sur vos
machines** : capture de l'audio système sur macOS et Windows, widget au-dessus d'une visio plein écran, appels réels à
Gemini et Claude, temps et coût de génération. Voir [docs/tests-terrain.md](docs/tests-terrain.md).

Prochaines étapes : templates CRM, planning/interventions, mobile terrain, configurateur ; synchronisation de l'agenda
et des données entre les postes de l'agence.
