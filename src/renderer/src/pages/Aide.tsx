// Guide d'utilisation (Paramètres › Application) : le parcours d'un rendez-vous et le plan de l'application.
import { type Route, href } from '../lib/router'
import { Icon } from '../ui/icons'
import { Card } from '../ui/kit'

const PARCOURS: { etape: string; label: string; detail: string; live?: boolean }[] = [
  { etape: 'Avant', label: 'Nouveau rendez-vous', detail: 'Prospect, site web, créneau, interlocuteurs.' },
  { etape: 'Avant', label: 'Fiche du rendez-vous', detail: 'Identité visuelle, template, maquette de départ et plan B, préparés automatiquement.' },
  { etape: 'Lancer', label: 'Contrôle avant appel', detail: 'Micro et son de l’ordinateur testés, accord du prospect.' },
  { etape: 'Pendant', label: 'Widget sur la visio', detail: 'Infos obtenues en vert en haut, infos à obtenir en bas.', live: true },
  { etape: 'Pendant', label: 'Retour à l’interface', detail: 'Bandeau rouge : brief, maquette et transcription en direct.', live: true },
  { etape: 'Fin', label: 'Présentation', detail: 'La maquette s’ouvre en plein écran, prête à être partagée.' },
  { etape: 'Après', label: 'Fiche après l’appel', detail: 'Synthèse, brief, transcription, maquette, compte rendu.' }
]

const PLAN: { titre: string; to: Route; items: [string, Route][] }[] = [
  { titre: 'Aujourd’hui', to: { page: 'aujourdhui' }, items: [['Prochain appel et sa préparation', { page: 'aujourdhui' }], ['Journée', { page: 'aujourdhui' }], ['À finir : comptes rendus, suites', { page: 'aujourdhui' }]] },
  {
    titre: 'Agenda',
    to: { page: 'agenda' },
    items: [
      ['Liste, filtrée par statut', { page: 'agenda' }],
      ['Semaine', { page: 'agenda', vue: 'semaine' }],
      ['Fiche avant l’appel', { page: 'agenda', filtre: 'avenir' }],
      ['Fiche après l’appel', { page: 'agenda', filtre: 'passes' }]
    ]
  },
  { titre: 'Prospects', to: { page: 'prospects' }, items: [['Entreprises, interlocuteurs, identité visuelle, maquettes', { page: 'prospects' }]] },
  {
    titre: 'Bibliothèque',
    to: { page: 'bibliotheque' },
    items: [
      ['Templates', { page: 'bibliotheque' }],
      ['Pages prêtes à l’emploi', { page: 'bibliotheque', tab: 'pages' }],
      ['Templates de l’agence', { page: 'bibliotheque', tab: 'agence' }]
    ]
  },
  {
    titre: 'Paramètres',
    to: { page: 'parametres' },
    items: [
      ['Compte : profil, agence', { page: 'parametres', section: 'profil' }],
      ['Pendant l’appel : IA, audio, widget, brief, maquette', { page: 'parametres', section: 'ia' }],
      ['Après l’appel : comptes rendus', { page: 'parametres', section: 'comptes-rendus' }],
      ['Application : raccourcis, données, diagnostic', { page: 'parametres', section: 'raccourcis' }]
    ]
  }
]

export function Aide() {
  return (
    <>
      <Card title="Le parcours d’un rendez-vous">
        <ol className="row wrap" style={{ padding: 20, gap: 10, alignItems: 'stretch' }}>
          {PARCOURS.map((p, i) => (
            <li key={p.label} className="row" style={{ gap: 10, alignItems: 'center' }}>
              <div style={{ width: 150, padding: '12px 14px', borderRadius: 10, border: `1px solid ${p.live ? 'var(--err-line)' : 'var(--line)'}`, background: p.live ? 'var(--err-soft)' : 'var(--soft)', height: '100%' }}>
                <p className="kicker" style={{ fontSize: 10, color: p.live ? 'var(--rec)' : 'var(--ink-3)' }}>
                  {p.etape}
                </p>
                <p className="strong" style={{ marginTop: 2 }}>
                  {p.label}
                </p>
                <p className="xs muted" style={{ marginTop: 4 }}>
                  {p.detail}
                </p>
              </div>
              {i < PARCOURS.length - 1 && <Icon name="arrow" size={16} style={{ color: 'var(--ink-4)' }} />}
            </li>
          ))}
        </ol>
      </Card>
      <Card title="Où trouver quoi">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 0 }}>
          {PLAN.map((c) => (
            <section key={c.titre} style={{ padding: 18, borderRight: '1px solid var(--line-3)' }}>
              <a href={href(c.to)} className="strong" style={{ display: 'block', marginBottom: 8 }}>
                {c.titre}
              </a>
              {c.items.map(([l, to]) => (
                <a key={l} href={href(to)} className="small" style={{ display: 'block', padding: '3px 0', color: 'var(--ink-2)' }}>
                  {l}
                </a>
              ))}
            </section>
          ))}
        </div>
      </Card>
      <Card title="Confidentialité">
        <p className="small" style={{ padding: 20, color: 'var(--ink-2)' }}>
          Rendez-vous, transcriptions et maquettes restent sur ce poste. Le son est envoyé à Gemini pour la transcription, le texte à Claude (ou Gemini) pour le brief et la maquette. Prévenez toujours le prospect que
          l’échange est transcrit.
        </p>
      </Card>
    </>
  )
}
