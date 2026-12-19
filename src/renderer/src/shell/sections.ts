// Sections des Paramètres, en 4 groupes : utilisées par l'écran Paramètres, le fil d'Ariane et la palette ⌘K.
export const PARAM_GROUPS = [
  { titre: 'Compte', items: [['profil', 'Profil'], ['agence', 'Agence et signature']] },
  {
    titre: 'Pendant l’appel',
    items: [['ia', 'Accès à l’IA'], ['claude-code', 'Connecter Claude Code'], ['son', 'Audio et transcription'], ['widget', 'Widget'], ['brief', 'Brief et checklist'], ['maquette', 'Maquette']]
  },
  { titre: 'Après l’appel', items: [['comptes-rendus', 'Comptes rendus']] },
  {
    titre: 'Application',
    items: [['raccourcis', 'Raccourcis clavier'], ['donnees', 'Confidentialité et données'], ['diagnostic', 'Diagnostic'], ['demo', 'Mode démo'], ['agenda', 'Agenda'], ['guide', 'Guide d’utilisation'], ['apropos', 'À propos']]
  }
] as const

/** Anciennes adresses (version 0.3) vers les sections actuelles. */
const ALIAS: Record<string, string> = { grille: 'brief', templates: 'maquette', aide: 'guide' }

export function sectionId(id?: string): string {
  const s = id ? (ALIAS[id] ?? id) : 'profil'
  return PARAM_GROUPS.some((g) => g.items.some(([k]) => k === s)) ? s : 'profil'
}

export function sectionLabel(id?: string): string {
  const s = sectionId(id)
  for (const g of PARAM_GROUPS) for (const [k, l] of g.items) if (k === s) return l
  return 'Profil'
}
