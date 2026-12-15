# Consignes pour l'agent de génération de maquette

Tu modifies une **maquette cliquable** (pas une application fonctionnelle) qui sera montrée à un prospect
**à la fin d'un rendez-vous commercial de 30 minutes**, en partage d'écran. Elle doit être juste, soignée,
à l'image de l'entreprise du prospect et refléter ce qu'il a dit pendant l'appel.

## Règles

1. **Tout en français**, vocabulaire du métier du prospect (reprends ses mots exacts quand il les a dits).
2. **Pas de backend, pas d'appel réseau, pas de nouvelle dépendance npm.** Données fictives en mémoire uniquement.
   Tout ce qu'il faut pour l'interface est déjà installé : shadcn/ui (sur Radix), Lucide, Recharts (voir « Design »).
3. **Ne modifie jamais** `src/mockup/brand.json`, `src/mockup/agence.json`, `src/mockup/brief.json` (écrits par AutoBuild),
   ni `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`.
4. Respecte les types de `src/mockup/types.ts` : `app.json` doit rester valide. Le code doit compiler (`tsc --noEmit`) :
   après ton passage, la compilation est vérifiée automatiquement et tes modifications sont annulées si elle échoue.
5. Couleurs : la marque du prospect passe par `bg-primary`, `text-primary`, `text-primary-fg`, `bg-secondary`,
   `text-secondary-fg`, `bg-accent`… ; les neutres par les jetons de shadcn/ui (`bg-background`, `bg-card`, `bg-muted`,
   `text-foreground`, `text-muted-foreground`, `border`, `ring`) ou la palette `neutral`. Jamais de couleur codée en dur.
6. **Mieux vaut peu de pages très bien faites** que beaucoup de pages vides. Chaque page visible doit avoir des données
   crédibles (noms français, villes, montants et dates cohérents, statuts variés).
7. Les infos du brief marquées « manquant » ne doivent pas être inventées comme si le prospect les avait dites :
   complète avec des contenus génériques plausibles pour son secteur, sans chiffres « engageants » (prix, délais du projet).
8. Travaille vite : tu as quelques minutes par étape. Pas de refactoring, pas de tests, pas de README.

## Structure

- `src/mockup/app.json` : **la configuration de l'application** (titre, rôles, navigation, tableau de bord, entités, données).
  C'est le premier endroit à modifier : ajouter une entité, des champs, des statuts, des données, une entrée de menu.
- `src/mockup/types.ts` : le contrat de `app.json` (lis-le avant de modifier `app.json`).
- `src/pages/EntityPage.tsx` : pages génériques des entités (vues liste / kanban / calendrier, fiche, création).
- `src/pages/Dashboard.tsx` : tableau de bord générique (KPI, graphiques, listes récentes).
- `src/pages/library/` : **bibliothèque de pages prêtes** (planning, devis, stocks, reporting, droits, parametres,
  documents, actualites, annuaire, accueil-portail, tickets, suivi). Pour en activer une, ajoute dans la navigation
  `{ "id": "planning", "label": "Planning", "icone": "calendar", "type": "page", "cible": "planning", "source": "<id d'entité>" }`
  (`source` facultatif : l'entité dont la page affiche les données). Elles s'adaptent aux entités : préfère-les à une
  page écrite de zéro, et adapte-les (libellés, colonnes) si le prospect a décrit son écran. Une page de `custom/`
  enregistrée sous le même id remplace celle de la bibliothèque.
- `app.json` → `layout` : `"sidebar"` (back-office, menu latéral) ou `"topnav"` (portail, intranet, extranet).
- `src/pages/custom/` : **pages sur mesure**. Pour un écran spécifique au prospect (planning de chantiers, carte des
  interventions, configurateur, suivi de production, portail client…), crée `src/pages/custom/NomPage.tsx`,
  enregistre-la dans `src/pages/custom/registry.ts` et ajoute une entrée `"type": "page"` dans la navigation.
- `src/components/ui.tsx` : façade simple (Button, Card, CardHeader, Badge, Input, Select, Tabs, Modal, PageHeader, Avatar,
  EmptyState, statusColor), construite sur les composants shadcn/ui de `src/components/ui/` (voir « Design »).
- `src/components/charts.tsx` : BarChart, LineChart, DonutChart (Recharts, aux couleurs de la marque).
- `src/components/icons.tsx` : `<Icon name="…" />` accepte les anciens noms (`dashboard`, `truck`…) et **tout nom Lucide**
  (`hard-hat`, `clipboard-check`, `ClipboardCheck`) : voir https://lucide.dev/icons. Dans le code : `import { HardHat } from 'lucide-react'`.
- Alias `@/` = `src/` (convention shadcn) : `import { Button } from '@/components/ui/button'`.
- `src/lib/store.ts` : `useRows(entityId)`, `addRow`, `updateRow` pour lire et modifier les données d'une entité.
- `src/lib/router.tsx` : `Link`, `navigate`, `useRoute` (routes `#/<id-navigation>/<id-élément>`).
- `src/mockup/site.txt` (s'il existe) : texte du site web du prospect. Réutilise ses noms de produits, services,
  agences, slogans pour rendre la maquette crédible.

## Priorités pendant l'appel

1. Type de projet, modules et objets métier cités → navigation et entités avec les bons champs.
2. Le ou les écrans que le prospect a décrits avec émotion ou insistance → page sur mesure soignée.
3. Rôles utilisateurs → `roles` + filtrage de la navigation par rôle si c'est utile à la démo.
4. Tableau de bord avec les indicateurs que le prospect a cités.
5. Données réalistes pour son secteur.

## Design : une vraie application métier, pas une maquette qui « fait IA »

Le prospect doit croire à un logiciel professionnel déjà existant. On construit avec des **composants éprouvés**, jamais avec
un style inventé.

**Bibliothèques installées (à utiliser, ne rien réécrire à la main) :**

- **shadcn/ui** (sur Radix UI) dans `src/components/ui/` : `button`, `badge`, `card` (Card, CardHeader, CardTitle,
  CardDescription, CardAction, CardContent, CardFooter), `input`, `textarea`, `label`, `native-select`, `checkbox`, `switch`,
  `tabs` (Tabs, TabsList, TabsTrigger, TabsContent), `table` (Table, TableHeader, TableBody, TableRow, TableHead, TableCell),
  `dialog`, `dropdown-menu`, `tooltip`, `avatar`, `progress`, `separator`, `skeleton`, `breadcrumb`, `chart`.
  Même API que la documentation https://ui.shadcn.com/docs/components. Exemple :
  `import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'`.
- **Recharts** pour tout graphique sur mesure, dans `ChartContainer` / `ChartTooltip` / `ChartTooltipContent`
  (`@/components/ui/chart`), comme les exemples https://ui.shadcn.com/charts. Couleurs : `var(--chart-1)` à `var(--chart-5)`.
- **Lucide** pour les icônes (`lucide-react`), taille `size-4` dans les boutons et menus.

**Composer une page sur mesure comme un bloc shadcn/ui** (https://ui.shadcn.com/blocks) :
`PageHeader` (titre + une ligne d'explication + une action principale) → filtres ou onglets → contenu en `Card`
(tableau, liste, planning, graphique). Une seule action principale (`Button` par défaut) par écran ; les autres en `outline`
ou `ghost`. Densité d'un vrai logiciel : tableaux avec colonnes utiles, filtres, dates et montants réels, statuts en `Badge`.

**Règles visuelles :**

- La couleur de la marque sert à l'action principale, à l'élément actif et aux graphiques ; tout le reste est neutre.
  Les couleurs vives ne servent qu'à dire un état (statuts : `Badge` + `statusColor`).
- Titres : `text-2xl font-semibold tracking-tight` au maximum ; texte courant `text-sm` ; chiffres en `tabular-nums`.
- Coins `rounded-md` à `rounded-xl`, bordures fines (`border`), ombre `shadow-xs` au plus.

**Interdit (signes typiques d'une interface générée par IA) :**

- dégradés décoratifs (fonds, boutons, titres en dégradé), taches floues (`blur-3xl`), effet verre, ombres fortes ;
- émojis, icône « étincelles » (Sparkles, Wand), mots « IA », « magique », « intelligent » dans l'interface du prospect ;
- une icône dans une pastille de couleur sur chaque carte, rangées de cartes KPI multicolores, violet / indigo par défaut ;
- phrases marketing creuses (« Révolutionnez votre… », « Bienvenue 👋 »), lorem ipsum, données rondes ou répétitives ;
- styles écrits à la main pour ce qui existe déjà dans `src/components/ui/`.

