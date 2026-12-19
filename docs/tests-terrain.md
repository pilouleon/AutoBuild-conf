# Tests : ce qui est vérifié, ce qui reste à vérifier sur le terrain

## Vérifié automatiquement (environnement de développement Linux)

| Quoi | Comment |
|---|---|
| Règle « jamais deviné » : citations retrouvées, infos inventées rejetées, saisie manuelle prioritaire | `npm test` (merge.test.ts) |
| Découpage audio sur les silences, rejet du silence et du bruit, encodage WAV | `npm test` (chunker.test.ts) |
| Transcripteur Gemini par tronçons : ordre, contexte, vocabulaire, silences, nouvelle tentative (API simulée) | `npm test` (gemini-chunks.test.ts) |
| Générateur de base : champs cités, types devinés, rôles, KPI, déterminisme | `npm test` (baseline.test.ts) |
| Garde-fou de génération : modification valide gardée, code cassé annulé, IA coupée après 2 échecs (agent simulé, compilation réelle) | `npm test` (generator.test.ts) |
| 4 scénarios de démo (extranet, intranet, ERP, app métier) : 100 % des citations valides, brief ≥ 75 %, extraction de marque du site fictif (nom, logo, couleurs exactes, police) | `npm test` (scenario.test.ts) |
| Démo en direct (×1 imposé, Claude Code simulé) : journal, compilation, versions, enregistrement ; rediffusion ×20 identique sans aucun appel à Claude | `npm test` (demo.test.ts, rediffusion.test.ts) |
| Connecteur Claude Code : commandes d'installation officielles et de connexion par système, ouverture du terminal | `npm test` (connect.test.ts) |
| Données du poste : création, regroupement par prospect, reprise après fermeture brutale, fichier illisible mis de côté | `npm test` (store.test.ts) |
| Templates : extension du socle, choix selon le type de projet, pages optionnelles activées par le brief | `npm test` (templates.test.ts) |
| Checklist dynamique : infos du type de projet et de l'IA, ordre obtenues / manquantes | `npm test` (merge.test.ts) |
| Parcours complet sans interface : RDV créé → préparé → direct → fin → enregistré (brief 87 %, 0 rejet) | `npm run demo:headless` (aussi en CI) ; `--template erp|extranet|intranet` pour les autres templates |
| Application Electron : bienvenue, liste des démos, aperçu sans IA en direct, widget (ouvert, pastille), fin automatique, présentation, RDV passé (5 onglets), tous les écrans, nouveau RDV, recherche | `npm run test:app` (xvfb-run sous Linux, 28 captures) |
| Connecteur Claude Code (non installé → installé → connecté), démo en direct puis rediffusion ×20, Claude Code simulé | `npm run test:demo` (12 captures) |
| Application **packagée** : mêmes étapes, preview lancée par le Node embarqué | `AUTOBUILD_EXE=… node scripts/e2e-electron.cjs` |
| Chaîne audio réelle par le vrai parcours : nouveau RDV → niveaux en direct dans la fenêtre de lancement → micro + loopback → tronçons WAV → transcription | `npm run test:audio` (micro factice Chromium) |
| Lancement de l'agent Claude (Agent SDK) et remontée d'une erreur d'authentification | essai manuel avec une clé invalide |

## À vérifier sur vos machines (non testable depuis le cloud)

### 1. Installation et audio : Mac et Windows (30 min)

- [ ] Installer l'application (artefact GitHub Actions ou `npm run dev`).
- [ ] **Windows** : Paramètres → *Audio et transcription* → « Voix du prospect » = *Son de l'ordinateur*. Lancer une vidéo
      YouTube, *Tester le son* : le niveau « Prospect » bouge.
- [ ] **macOS** : au premier démarrage de l'écoute, autoriser le micro et « Enregistrement de l'écran et de l'audio
      système » (Réglages système → Confidentialité). Relancer l'application si demandé. Vérifier le vumètre « Prospect ».
  - Si l'audio système reste muet : installer BlackHole 2ch, créer une sortie multiple (haut-parleurs + BlackHole) dans
    « Configuration audio et MIDI », choisir *Entrée : BlackHole* comme « Voix du prospect ». Me signaler le résultat
    (version de macOS) : c'est le point technique le plus incertain.
- [ ] Démarrer un rendez-vous, partager l'écran dans Teams / Meet / Zoom : **le widget ne doit pas apparaître**
      chez l'autre participant.
- [ ] Mettre la visio **en plein écran** : le widget doit rester visible par-dessus (macOS : aussi sur l'espace plein écran).
- [ ] Déplacer et redimensionner le widget, le réduire en pastille, raccourci Ctrl/⌘ + Alt + C ; relancer : la position est gardée.
- [ ] Sur un même appel test, comparer « Par tronçons » et « Live » (Paramètres → Audio et transcription).

### 2. Claude Code, clés API et démo en direct (40 min)

- [ ] Paramètres → *Connecter Claude Code* : *Ouvrir le terminal et installer* ouvre bien le Terminal (Mac) /
      PowerShell (Windows) avec la commande officielle ; l'étape 1 passe au vert toute seule après l'installation.
- [ ] *Ouvrir Claude Code pour me connecter* → connexion au compte Claude dans le navigateur → *Tester la connexion*
      → « Connecté » ; le voyant du menu passe au vert.
- [ ] Paramètres → *Accès à l'IA* → clé Gemini → *Tester la clé* → « OK ».
- [ ] Mode démo → un scénario → **Claude code en direct** (×1) : le journal montre le brief rempli par Claude, les
      fichiers lus et écrits, les compilations et les versions ; la maquette se met à jour. Noter la durée totale,
      le coût affiché (clé API) et la note de la maquette sur 10.
- [ ] Le même scénario en **Rediffusion** ×10 : même conversation, même journal, mêmes versions, sans appel à Claude.

### 3. Trois faux rendez-vous (1 h 30)

Avec un collègue qui joue le prospect (un vrai besoin de client passé, si possible), 30 min chacun, en visio réelle :

| # | Prospect joué | Type attendu |
|---|---|---|
| 1 | PME industrielle qui gère devis, commandes et stocks sur Excel | ERP |
| 2 | Fédération ou réseau qui veut un espace adhérent (documents, événements, annuaire) | Extranet |
| 3 | Entreprise de services avec techniciens terrain (planning, interventions, rapports photo) | App métier / planning |

Pour chacun, noter :
- [ ] qualité de la transcription (noms propres, chiffres, chevauchements) ;
- [ ] délai entre une phrase et son apparition dans le brief ;
- [ ] infos fausses dans le brief (doit être 0) et infos manquées ;
- [ ] pertinence des infos ajoutées en cours de route (type de projet, IA) ;
- [ ] temps de chaque étape IA et coût affiché ;
- [ ] note de la maquette finale sur 10, et ce qu'il aurait fallu pour « waouh » ;
- [ ] utilisation du plan B ou de la version sûre.

Ces résultats orientent la suite : choix du modèle de transcription, réglage de l'intervalle du brief, priorité des
templates, prix.
