## AutoBuild — version de test

Maquette sur mesure générée pendant le rendez-vous prospect.

### Télécharger

| Ordinateur | Fichier |
|---|---|
| Windows 10 / 11 | `AutoBuild-Setup-x.y.z.exe` |
| Mac Apple Silicon (M1 à M4…) | `AutoBuild-x.y.z-arm64.dmg` |
| Mac Intel | `AutoBuild-x.y.z-x64.dmg` |

(Menu  → « À propos de ce Mac » : « Puce Apple » = Apple Silicon, « Processeur Intel » = Intel.)

### Installer

L'application n'est pas encore signée par un certificat payant : le système affiche un avertissement la première fois.

- **Windows** : lancer le `.exe` → « Windows a protégé votre ordinateur » → *Informations complémentaires* → *Exécuter quand même*.
- **Mac** : ouvrir le `.dmg`, glisser AutoBuild dans Applications, puis lancer AutoBuild.
  Si macOS refuse (« impossible de vérifier le développeur ») : Réglages Système → Confidentialité et sécurité → en bas,
  *Ouvrir quand même* à côté d'AutoBuild. Si le message dit « endommagé », ouvrir le Terminal et taper :
  `xattr -cr /Applications/AutoBuild.app`

### Nouveautés de la version 0.4.1

- **Mises à jour automatiques** : quand une nouvelle version est publiée, AutoBuild la télécharge en arrière-plan
  et affiche « Mise à jour disponible » dans le menu. Un clic sur *Installer et redémarrer* : AutoBuild se ferme,
  s'installe et redémarre, avec vos rendez-vous et réglages. Jamais pendant un rendez-vous.
  Détails et recherche manuelle : Paramètres › *À propos*.
- Cette version s'installe encore à la main (comme ci-dessous) ; les suivantes arriveront toutes seules.
- Mac : l'application doit être dans le dossier Applications (pas lancée depuis l'image disque) pour se mettre à jour.

### Nouveautés de la version 0.4

**Nouvelle organisation des écrans et nouveau design.** L'ancienne version reste disponible dans les versions
précédentes (0.3.0).

- **Menu** : *Aujourd'hui*, *Agenda*, *Prospects*, *Bibliothèque › Templates et pages*, les 3 prochains appels,
  *Mode démo*, *Paramètres*.
- **Premier lancement en 4 étapes** : votre agence, l'accès à l'IA, le son, les dernières vérifications ; ou la
  démonstration tout de suite.
- **Aujourd'hui** : le prochain appel avec sa préparation et *Démarrer l'écoute*, la journée, ce qui reste à finir
  (comptes rendus à envoyer, suites à planifier).
- **Agenda** : liste filtrée par statut (template, brief, maquette, statut) ou vue *Semaine*.
- **Fiche avant l'appel** : préparation, checklist de l'appel, contrôle avant appel.
- **Fiche après l'appel** : nouvel onglet **Compte rendu** (aperçu, destinataires, *Ouvrir dans ma messagerie*,
  copier, PDF, Markdown) à côté de Synthèse, Brief, Transcription et Maquette.
- **Bibliothèque** : onglets *Templates*, *Pages* (les 12 pages prêtes à l'emploi et les templates qui les proposent)
  et *De l'agence*.
- **Paramètres** en 4 groupes : Compte ; Pendant l'appel (IA, audio et transcription, widget, brief et checklist,
  maquette) ; Après l'appel (comptes rendus) ; Application (raccourcis, données, diagnostic, mode démo, guide, à propos).
- **Raccourcis** : ⌘K / Ctrl K recherche et lance une action, ⌘N / Ctrl N nouveau rendez-vous, ⌘1 à ⌘3 pour le menu,
  ⌘, / Ctrl , pour les paramètres.
- **Design** : interface sobre (police Geist, icônes Lucide), et maquettes du prospect construites avec des composants
  éprouvés (shadcn/ui sur Radix, Lucide, Recharts) plutôt qu'avec un style inventé.

### Essayer, dans l'ordre

1. **La démonstration, sans rien configurer** : au premier lancement, *Lancer la démonstration* (ou *Mode démo* dans le menu) → choisissez la
   vitesse (×10 ou ×20) → *Lancer la démonstration*. L'interface disparaît, le widget apparaît en haut à droite et se
   remplit au fil du faux rendez-vous (entreprise fictive de travaux publics). Essayez la pastille (bouton –) et le
   retour à l'interface. À la fin, *Terminer* → *Terminer et montrer la maquette* : elle s'ouvre en plein écran
   (Échap pour sortir). Vous arrivez ensuite sur la fiche du rendez-vous : parcourez Brief, Transcription, Maquette, Compte rendu.
2. **Avec Claude** (Paramètres → *Accès à l'IA*), au choix :
   - **Claude Code installé (votre abonnement)** : installez Claude Code si ce n'est pas fait
     (https://code.claude.com), ouvrez un terminal, tapez `claude`, puis `/login` avec votre compte Claude.
     Dans AutoBuild : *Claude Code installé* → *Tester la connexion* → « Connecté ».
     AutoBuild utilise votre Claude Code tel quel, avec sa propre connexion : il ne lit ni ne stocke aucun identifiant.
   - **Clé API Anthropic** : à créer sur https://console.anthropic.com, à coller dans *Clé API Anthropic*.

   Relancez une démonstration (*Mode démo* dans le menu) : la maquette est alors
   **codée sur mesure par Claude** pendant le faux rendez-vous (vitesse ×1 ou ×5 conseillée, et « Rempli par l'IA »
   pour voir aussi le brief rempli par l'IA).
3. **Un vrai rendez-vous** : ajoutez une clé **Gemini** (gratuite sur https://aistudio.google.com, menu *Get API key*)
   pour la transcription. Testez le son dans Paramètres → *Audio et transcription*. Créez un rendez-vous (*Nouveau rendez-vous*,
   avec le site du prospect), puis *Démarrer l'écoute* : vérifiez que les deux niveaux bougent, cochez l'accord du
   prospect, *Lancer l'enregistrement*. Utilisez un casque.
   - Mac : autorisez le micro et « Enregistrement de l'écran et de l'audio système » quand macOS le demande, puis relancez l'application.

### À savoir

- Rendez-vous, briefs et transcriptions sont enregistrés sur votre ordinateur (pas de synchronisation pour l'instant).
- Les maquettes sont enregistrées dans `Documents/AutoBuild/maquettes` (projets web modifiables).
- Le mode « Claude Code installé » sert à tester sur votre poste avec votre abonnement. Pour la version commerciale
  distribuée aux agences, Anthropic demande que les produits utilisent des clés API (chaque agence la sienne).
- Ce qu'il faut vérifier pendant vos tests : [docs/tests-terrain.md](https://github.com/pilouleon/AutoBuild-conf/blob/claude/cool-bohr-bfov3o/docs/tests-terrain.md).
