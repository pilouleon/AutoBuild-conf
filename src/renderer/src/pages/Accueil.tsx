// Aujourd'hui : prochain appel et sa préparation, la journée, ce qui reste à finir. Au premier lancement : mise en route en 4 étapes.
import { useState } from 'react'
import { progress } from '@shared/brief/schema'
import type { Rdv, Settings } from '@shared/types'
import { isLive, past, prospectOf, upcoming, useApp } from '../lib/data'
import { CONTEXTES, cap, dateCourte, heure, jour, pluriel, relatif, startOfDay, typeLabel } from '../lib/format'
import { href } from '../lib/router'
import { Page } from '../shell/Shell'
import { Icon } from '../ui/icons'
import { Card, Empty, Logo, StatutBadge, StepIcon, cx } from '../ui/kit'
import { ConnecteurClaude } from './ConnecteurClaude'
import { Agence, Diagnostic, Ia, Profil, Son } from './Reglages'

export function Accueil({ onStart, onNew, onDemo }: { onStart: (id: string) => void; onNew: () => void; onDemo: () => void }) {
  const { data, keys, live } = useApp()
  const today = startOfDay(Date.now())
  const avenir = upcoming(data)
  const next = avenir.find((r) => Date.parse(r.debut) + r.dureeMin * 60_000 > Date.now()) ?? avenir[0]
  const passes = past(data)

  if (data.rdvs.length === 0) return <Bienvenue onNew={onNew} onDemo={onDemo} />

  const journee = data.rdvs.filter((r) => startOfDay(new Date(r.debut)) === today).sort((a, b) => a.debut.localeCompare(b.debut))
  const ensuite = avenir.filter((r) => startOfDay(new Date(r.debut)) > today && startOfDay(new Date(r.debut)) < today + 7 * 86_400_000)
  const todo = aFaire(data.rdvs, (r) => prospectOf(data, r)?.nom ?? '', (r) => !!prospectOf(data, r)?.siteUrl)
  const comptesRendus = todo.filter((t) => t.compteRendu).length
  const mois = data.rdvs.filter((r) => new Date(r.debut).getMonth() === new Date().getMonth() && new Date(r.debut).getFullYear() === new Date().getFullYear()).length
  const seconds = data.prospects.filter((p) => data.rdvs.filter((r) => r.prospectId === p.id).length > 1).length

  return (
    <Page>
      <div className="row wrap" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div>
          <h1 className="h1">Aujourd’hui</h1>
          <p className="muted" style={{ marginTop: 4 }}>
            {cap(new Date().toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }))} · {journee.length ? pluriel(journee.length, 'rendez-vous', 'rendez-vous') : 'pas de rendez-vous'}
            {comptesRendus ? ` · ${pluriel(comptesRendus, 'compte rendu à envoyer', 'comptes rendus à envoyer')}` : ''}
          </p>
        </div>
        <button className="link" onClick={onDemo} disabled={isLive(live)}>
          Faire un essai avec un faux rendez-vous
        </button>
      </div>
      {keys && (!keys.claude || !keys.gemini) && (
        <a href={href({ page: 'parametres', section: 'ia' })} className="card" style={{ padding: '12px 18px', display: 'flex', gap: 12, alignItems: 'center', borderColor: 'var(--warn-line)', background: 'var(--warn-soft)' }}>
          <Icon name="key" style={{ color: 'var(--warn)' }} />
          <span style={{ flex: 1 }} className="small">
            <b>Accès à l’IA à terminer.</b> {!keys.gemini ? 'Sans clé Gemini, la transcription d’un vrai rendez-vous est impossible. ' : ''}
            {!keys.claude ? 'Sans Claude, la maquette reste la version de base. ' : ''}Le mode démo fonctionne sans.
          </span>
          <span className="link">Configurer</span>
        </a>
      )}

      <div className="split">
        <div className="main">
          {next ? (
            <ProchainAppel rdv={next} onStart={onStart} />
          ) : (
            <Card title="Prochain appel">
              <Empty icon="calendar" title="Aucun rendez-vous à venir" text="Planifiez-le à l’avance : la maquette de départ sera prête avant l’appel.">
                <button className="btn primary" onClick={onNew}>
                  Nouveau rendez-vous
                </button>
              </Empty>
            </Card>
          )}
          <Card title="Journée" action={<a className="link" href={href({ page: 'agenda' })}>Agenda</a>}>
            {journee.length === 0 && <p className="small muted" style={{ padding: '14px 20px' }}>Aucun rendez-vous aujourd’hui.</p>}
            {journee.map((r) => (
              <LigneJour key={r.id} rdv={r} quand={heure(r.debut)} />
            ))}
            {ensuite.length > 0 && (
              <>
                <p className="section-title" style={{ padding: '14px 20px 4px' }}>
                  Plus tard cette semaine
                </p>
                {ensuite.map((r) => (
                  <LigneJour key={r.id} rdv={r} quand={`${jour(r.debut).slice(0, 3)}. ${heure(r.debut)}`} />
                ))}
              </>
            )}
          </Card>
        </div>

        <aside className="side">
          <Card title={<>À finir {todo.length > 0 && <span className="small muted" style={{ fontWeight: 500 }}>· {todo.length}</span>}</>}>
            {todo.length === 0 && <p className="small muted" style={{ padding: '14px 20px' }}>Rien en attente.</p>}
            {todo.map((t, i) => (
              <a key={i} href={t.to} className="rowlink" style={{ alignItems: 'flex-start' }}>
                <span className="dot" style={{ marginTop: 7, background: t.urgent ? 'var(--warn-strong)' : 'var(--ink-4)' }} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600 }}>{t.titre}</span>
                  <span className="small muted" style={{ display: 'block', marginTop: 2 }}>
                    {t.detail}
                  </span>
                </span>
              </a>
            ))}
          </Card>
          <Card title="Derniers rendez-vous" action={passes.length > 0 && <a className="link" href={href({ page: 'agenda', filtre: 'passes' })}>Historique</a>}>
            {passes.length === 0 && <p className="small muted" style={{ padding: '14px 20px' }}>Les rendez-vous terminés apparaîtront ici, avec leur brief, leur transcription et leur maquette.</p>}
            {passes.slice(0, 4).map((r) => {
              const p = prospectOf(data, r)
              return (
                <a key={r.id} href={href({ page: 'rdv', id: r.id })} className="rowlink">
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="ellipsis" style={{ display: 'block', fontWeight: 600 }}>
                      {p?.nom}
                    </span>
                    <span className="small muted ellipsis" style={{ display: 'block' }}>
                      {jour(r.startedAt ?? r.debut)} · {typeLabel(r)}
                    </span>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <span className="tabular" style={{ display: 'block', fontSize: 13, fontWeight: 600 }}>
                      {progress(r.brief).pct} %
                    </span>
                    <span className="xs muted">brief</span>
                  </span>
                </a>
              )
            })}
          </Card>
          <section aria-label="Ce mois-ci" className="grid2" style={{ gap: 12 }}>
            <div className="stat">
              <p>RDV ce mois</p>
              <p>{mois}</p>
            </div>
            <div className="stat">
              <p>Seconds RDV obtenus</p>
              <p>{seconds}</p>
            </div>
          </section>
        </aside>
      </div>
    </Page>
  )
}

function LigneJour({ rdv, quand }: { rdv: Rdv; quand: string }) {
  const { data } = useApp()
  const p = prospectOf(data, rdv)
  return (
    <a href={href({ page: 'rdv', id: rdv.id })} className="rowlink" style={{ gap: 14 }}>
      <span className="tabular small strong" style={{ width: 64, flexShrink: 0 }}>
        {quand}
      </span>
      <Logo nom={p?.nom ?? '?'} brand={rdv.brand ?? p?.brand} size={30} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="ellipsis" style={{ display: 'block', fontWeight: 600 }}>
          {p?.nom}
          {rdv.titre !== 'Premier rendez-vous' ? ` · ${rdv.titre}` : ''}
        </span>
        <span className="small muted ellipsis" style={{ display: 'block' }}>
          {[rdv.interlocuteurs[0] && `${rdv.interlocuteurs[0].nom}${rdv.interlocuteurs[0].fonction ? `, ${rdv.interlocuteurs[0].fonction}` : ''}`, typeLabel(rdv)].filter(Boolean).join(' · ')}
        </span>
      </span>
      <StatutBadge rdv={rdv} />
    </a>
  )
}

function ProchainAppel({ rdv, onStart }: { rdv: Rdv; onStart: (id: string) => void }) {
  const { data, live } = useApp()
  const p = prospectOf(data, rdv)
  const soon = Date.parse(rdv.debut) - Date.now() < 3 * 3600_000
  const fin = new Date(Date.parse(rdv.debut) + rdv.dureeMin * 60_000).toISOString()
  return (
    <section className="card" aria-label="Prochain appel">
      <div className="card-head">
        <h2>Prochain appel</h2>
        <StatutBadge rdv={rdv} />
      </div>
      <div style={{ padding: '18px 20px', display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center', justifyContent: 'space-between' }}>
        <a href={href({ page: 'rdv', id: rdv.id })} className="row" style={{ gap: 14, minWidth: 0 }}>
          <Logo nom={p?.nom ?? '?'} brand={rdv.brand ?? p?.brand} size={48} />
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: 18, fontWeight: 600 }}>{p?.nom}</h3>
            <p className="small muted">{[rdv.titre, rdv.interlocuteurs.map((c) => `${c.nom}${c.fonction ? ` (${c.fonction})` : ''}`).join(', '), rdv.scenarioId ? 'Démonstration' : CONTEXTES[rdv.contexte]].filter(Boolean).join(' · ')}</p>
            <p className="small tabular" style={{ marginTop: 2, color: soon ? 'var(--rec)' : 'var(--ink-2)', fontWeight: 600 }}>
              {jour(rdv.debut) === 'Aujourd’hui' ? '' : `${jour(rdv.debut)} `}
              {heure(rdv.debut)} → {heure(fin)} · {relatif(rdv.debut)}
            </p>
          </div>
        </a>
        <div className="row">
          <a className="btn" href={href({ page: 'rdv', id: rdv.id })}>
            Ouvrir la fiche
          </a>
          <button className="btn rec" onClick={() => onStart(rdv.id)} disabled={isLive(live) && live.rdvId !== rdv.id}>
            <span className="recdot" />
            Démarrer l’écoute
          </button>
        </div>
      </div>
      <ul style={{ borderTop: '1px solid var(--line-3)', padding: '10px 20px 14px' }} className="stack" aria-label="Préparation">
        {rdv.preparation.etapes.map((e) => (
          <li key={e.id} className="row small" style={{ gap: 10, color: e.statut === 'echec' ? 'var(--err)' : 'var(--ink-2)' }}>
            {e.statut === 'ok' ? <StepIcon etat="fait" /> : e.statut === 'en_cours' ? <span className="spinner" /> : e.statut === 'echec' ? <StepIcon etat="echec" /> : <StepIcon etat="a_venir" />}
            <span style={{ flex: 1 }}>{e.label}</span>
            {e.detail && <span className="xs muted ellipsis" style={{ maxWidth: 260 }}>{e.detail}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}

interface Todo {
  titre: string
  detail: string
  to: string
  urgent?: boolean
  compteRendu?: boolean
}

/** Tâches déduites des rendez-vous : compléter, relancer la préparation, planifier le R2, envoyer le compte rendu. */
function aFaire(rdvs: Rdv[], nom: (r: Rdv) => string, hasSite: (r: Rdv) => boolean): Todo[] {
  const out: Todo[] = []
  const now = Date.now()
  for (const r of rdvs.filter((x) => x.statut !== 'termine').sort((a, b) => a.debut.localeCompare(b.debut))) {
    if (r.statut === 'erreur') out.push({ titre: `Relancer la préparation : ${nom(r)}`, detail: r.preparation.erreur ?? 'La préparation n’a pas abouti', to: href({ page: 'rdv', id: r.id }), urgent: true })
    else if (!hasSite(r) && !r.scenarioId) out.push({ titre: `Compléter le RDV ${nom(r)}`, detail: 'Ajoutez le site web pour habiller la maquette', to: href({ page: 'rdv', id: r.id }), urgent: true })
  }
  const termines = rdvs.filter((x) => x.statut === 'termine').sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0))
  for (const r of termines.slice(0, 6)) {
    const suite = rdvs.some((x) => x.prospectId === r.prospectId && x.debut > r.debut)
    if (!suite && !r.scenarioId) out.push({ titre: `Planifier la suite · ${nom(r)}`, detail: `Rendez-vous du ${dateCourte(r.debut)}, brief à ${progress(r.brief).pct} %`, to: href({ page: 'rdv', id: r.id }) })
    if (r.endedAt && now - r.endedAt < 2 * 86_400_000) out.push({ titre: `Envoyer le compte rendu · ${nom(r)}`, detail: `Rendez-vous ${jour(r.endedAt).toLowerCase()}, brief à ${progress(r.brief).pct} %`, to: href({ page: 'rdv', id: r.id, tab: 'compte-rendu' }), compteRendu: true })
  }
  return out.slice(0, 5)
}

const ETAPES = [
  { id: 'agence', label: 'Votre agence', detail: 'Votre nom et celui de l’agence, dans les comptes rendus et les maquettes.' },
  { id: 'ia', label: 'Accès à l’IA', detail: 'Gemini transcrit ; Claude remplit le brief et modifie la maquette.' },
  { id: 'son', label: 'Le son', detail: 'Votre micro, et le son de l’ordinateur pour la voix du prospect.' },
  { id: 'verifications', label: 'Dernières vérifications', detail: 'Ce qui dépend de ce poste.' }
] as const

/** Premier lancement : mise en route en 4 étapes, ou démonstration tout de suite. */
function Bienvenue({ onNew, onDemo }: { onNew: () => void; onDemo: () => void }) {
  const { keys, settings, saveSettings } = useApp()
  const [n, setN] = useState(0)
  const [s, setS] = useState<Settings>(settings)
  const fait = [!!settings.agence.nom && !!settings.profil.nom, !!keys?.claude && !!keys?.gemini, false, false]
  const aller = async (i: number) => {
    if (JSON.stringify(s) !== JSON.stringify(settings)) await saveSettings(s)
    setN(i)
  }
  const etape = ETAPES[n]
  return (
    <Page>
      <div>
        <h1 className="h1">Bienvenue dans AutoBuild</h1>
        <p className="muted" style={{ marginTop: 4, maxWidth: 680 }}>
          Prêt pour votre premier appel en 4 étapes, environ 5 minutes. Tout reste sur cet ordinateur.
        </p>
      </div>
      <div className="split onboarding">
        <aside className="side" style={{ order: 0 }}>
          <Card>
            <ol>
              {ETAPES.map((e, i) => (
                <li key={e.id}>
                  <button className={cx('rowlink', i === n && 'on')} style={{ width: '100%', textAlign: 'left', alignItems: 'flex-start' }} onClick={() => void aller(i)} aria-current={i === n ? 'step' : undefined}>
                    <span className={cx('step-n', fait[i] && 'ok', i === n && 'on')}>{fait[i] ? <Icon name="check" size={13} stroke={2.4} /> : i + 1}</span>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 600 }}>{e.label}</span>
                      <span className="small muted">{e.detail}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </Card>
          <section className="card" style={{ padding: 18 }} aria-label="Démonstration">
            <b>Juste regarder d’abord ?</b>
            <p className="small muted" style={{ marginTop: 4 }}>
              Quatre faux rendez-vous client–commercial rejoués : avec Claude Code connecté, Claude code vraiment la maquette sous vos yeux. Sans IA, un aperçu en 2 minutes.
            </p>
            <button className="btn primary" style={{ marginTop: 12, width: '100%' }} onClick={onDemo}>
              <Icon name="play" size={16} /> Choisir une démonstration
            </button>
          </section>
        </aside>
        <div className="main">
          <p className="kicker" style={{ color: 'var(--ink-3)' }}>
            Étape {n + 1} sur {ETAPES.length}
          </p>
          {etape.id === 'agence' && (
            <>
              <Profil s={s} setS={setS} />
              <Agence s={s} setS={setS} />
            </>
          )}
          {etape.id === 'ia' && (
            <>
              <Ia s={s} setS={setS} />
              {s.claude.mode === 'claude-code' && <ConnecteurClaude />}
            </>
          )}
          {etape.id === 'son' && <Son s={s} setS={setS} />}
          {etape.id === 'verifications' && <Diagnostic s={s} />}
          <div className="row" style={{ justifyContent: 'space-between', paddingTop: 4 }}>
            <button className="btn ghost" disabled={n === 0} onClick={() => void aller(n - 1)}>
              Retour
            </button>
            {n < ETAPES.length - 1 ? (
              <button className="btn primary" onClick={() => void aller(n + 1)}>
                Continuer
              </button>
            ) : (
              <button
                className="btn primary"
                onClick={async () => {
                  await aller(n)
                  onNew()
                }}
              >
                Planifier mon premier rendez-vous
              </button>
            )}
          </div>
        </div>
      </div>
    </Page>
  )
}
