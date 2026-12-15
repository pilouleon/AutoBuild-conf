// Agenda : tous les rendez-vous, en liste (filtrée par statut) ou à la semaine.
import { useMemo, useState } from 'react'
import { progress } from '@shared/brief/schema'
import { PROJECT_TYPES } from '@shared/catalog'
import type { Rdv } from '@shared/types'
import { past, prospectOf, upcoming, useApp } from '../lib/data'
import { dateCourte, heure, pluriel, startOfDay, typeLabel } from '../lib/format'
import { type Route, go, href } from '../lib/router'
import { Page } from '../shell/Shell'
import { Icon } from '../ui/icons'
import { Empty, Logo, Segmented, StatutBadge, cx } from '../ui/kit'

export function RendezVous({ route, onNew }: { route: Extract<Route, { page: 'agenda' }>; onNew: () => void }) {
  const { data } = useApp()
  const filtre = route.filtre ?? 'tous'
  const vue = route.vue ?? 'liste'
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const match = (r: Rdv) => {
    const p = prospectOf(data, r)
    const t = `${p?.nom ?? ''} ${r.interlocuteurs.map((c) => c.nom).join(' ')} ${r.notes}`.toLowerCase()
    return (!q || t.includes(q.toLowerCase())) && (!type || (r.brief.typeProjet ?? r.typePressenti) === type)
  }
  const avenir = upcoming(data).filter(match)
  const passes = past(data).filter(match)
  const types = [...new Set(data.rdvs.map((r) => r.brief.typeProjet ?? r.typePressenti).filter(Boolean))] as string[]

  return (
    <Page>
      <div className="row wrap" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div>
          <h1 className="h1">Agenda</h1>
          <p className="muted" style={{ marginTop: 4 }}>
            Vos rendez-vous à préparer, prêts et passés, avec leur brief, leur maquette et leur compte rendu.
          </p>
        </div>
        <Segmented label="Affichage" value={vue} options={[{ value: 'liste', label: 'Liste' }, { value: 'semaine', label: 'Semaine' }]} onChange={(v) => go({ page: 'agenda', vue: v, filtre })} />
      </div>
      {vue === 'liste' && (
        <div className="chips" role="navigation" aria-label="Filtrer par statut">
          {(
            [
              ['tous', 'Tous', avenir.length + passes.length],
              ['avenir', 'À venir', avenir.length],
              ['passes', 'Passés', passes.length]
            ] as const
          ).map(([id, l, n]) => (
            <a key={id} className={cx('chip', filtre === id && 'on')} href={href({ page: 'agenda', filtre: id })} aria-current={filtre === id ? 'page' : undefined}>
              {l} <span className="n">{n}</span>
            </a>
          ))}
        </div>
      )}
      <div className="row wrap" style={{ gap: 12 }}>
        <label className="search" style={{ flex: '1 1 280px', maxWidth: 420 }}>
          <Icon name="search" size={16} />
          <input aria-label="Rechercher un rendez-vous" placeholder="Rechercher un prospect, un interlocuteur…" value={q} onChange={(e) => setQ(e.target.value)} style={{ border: 0, background: 'transparent', outline: 'none', flex: 1 }} />
        </label>
        <label className="row small muted" style={{ fontWeight: 600 }}>
          Type de projet
          <select className="input" style={{ width: 230 }} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Tous</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {PROJECT_TYPES.find((p) => p.id === t)?.label ?? t}
              </option>
            ))}
          </select>
        </label>
      </div>
      {data.rdvs.length === 0 ? (
        <div className="card">
          <Empty icon="calendar" title="Aucun rendez-vous" text="Créez un rendez-vous à l’avance : AutoBuild prépare la maquette de départ avant l’appel.">
            <button className="btn primary" onClick={onNew}>
              Nouveau rendez-vous
            </button>
          </Empty>
        </div>
      ) : vue === 'semaine' ? (
        <Semaine rdvs={[...avenir, ...passes]} />
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 120 }}>Quand</th>
                <th>Prospect</th>
                <th>Template</th>
                <th style={{ width: 140 }}>Brief</th>
                <th style={{ width: 110 }}>Maquette</th>
                <th style={{ width: 160 }}>Statut</th>
                <th style={{ width: 90 }}>
                  <span style={{ position: 'absolute', left: -9999 }}>Ouvrir</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtre !== 'passes' && avenir.length > 0 && (
                <tr>
                  <td colSpan={7} className="group">
                    À venir
                  </td>
                </tr>
              )}
              {filtre !== 'passes' && avenir.map((r) => <Ligne key={r.id} rdv={r} />)}
              {filtre !== 'avenir' && passes.length > 0 && (
                <tr>
                  <td colSpan={7} className="group">
                    Passés
                  </td>
                </tr>
              )}
              {filtre !== 'avenir' && passes.map((r) => <Ligne key={r.id} rdv={r} />)}
              {((filtre === 'avenir' && !avenir.length) || (filtre === 'passes' && !passes.length) || (!avenir.length && !passes.length)) && (
                <tr>
                  <td colSpan={7} className="muted small" style={{ padding: 24, textAlign: 'center' }}>
                    Aucun rendez-vous.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  )
}

function Ligne({ rdv }: { rdv: Rdv }) {
  const { data } = useApp()
  const p = prospectOf(data, rdv)
  const termine = rdv.statut === 'termine'
  const pct = progress(rdv.brief).pct
  return (
    <tr className="clickable" onClick={() => go({ page: 'rdv', id: rdv.id })}>
      <td>
        <b>{dateCourte(rdv.debut)}</b> <span className="muted tabular">{heure(rdv.debut)}</span>
      </td>
      <td>
        <div className="row" style={{ gap: 12 }}>
          <Logo nom={p?.nom ?? '?'} brand={rdv.brand ?? p?.brand} size={32} />
          <span style={{ minWidth: 0 }}>
            <a href={href({ page: 'rdv', id: rdv.id })} style={{ display: 'block', fontWeight: 600 }} onClick={(e) => e.stopPropagation()}>
              {p?.nom}
              {rdv.titre !== 'Premier rendez-vous' && <span className="muted" style={{ fontWeight: 500 }}> · {rdv.titre}</span>}
            </a>
            <span className="small muted">{rdv.interlocuteurs.map((c) => c.nom).join(', ') || '—'}</span>
          </span>
        </div>
      </td>
      <td className="small">
        <span style={{ display: 'block' }}>{rdv.maquette.templateName ?? '—'}</span>
        <span className="xs muted">{typeLabel(rdv)}</span>
      </td>
      <td>
        {termine || pct > 0 ? (
          <span className="row" style={{ gap: 8 }}>
            <span className="progress" style={{ width: 70 }}>
              <div style={{ width: `${pct}%` }} />
            </span>
            <span className="small strong tabular">{pct} %</span>
          </span>
        ) : (
          <span className="muted">—</span>
        )}
      </td>
      <td className="small">{rdv.maquette.versions.length ? pluriel(rdv.maquette.versions.length, 'version') : rdv.maquette.workspace ? 'De départ' : <span className="muted">—</span>}</td>
      <td>
        <StatutBadge rdv={rdv} />
      </td>
      <td>
        <a className="link" href={href({ page: 'rdv', id: rdv.id })} onClick={(e) => e.stopPropagation()}>
          {termine ? 'Ouvrir' : 'Préparer'}
        </a>
      </td>
    </tr>
  )
}

const JOURS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']

function lundi(t: number): number {
  const d = new Date(startOfDay(t))
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

/** Vue semaine : 7 colonnes, rendez-vous par heure. */
function Semaine({ rdvs }: { rdvs: Rdv[] }) {
  const { data } = useApp()
  const [debut, setDebut] = useState(() => lundi(Date.now()))
  const jours = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(debut)
        d.setDate(d.getDate() + i)
        return d.getTime()
      }),
    [debut]
  )
  const decale = (n: number) => {
    const d = new Date(debut)
    d.setDate(d.getDate() + 7 * n)
    setDebut(d.getTime())
  }
  const today = startOfDay(Date.now())
  const fin = jours[6]
  const titre = `${new Date(debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} – ${new Date(fin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`
  return (
    <div className="card">
      <div className="card-head">
        <div className="row">
          <button className="iconbtn" aria-label="Semaine précédente" onClick={() => decale(-1)}>
            <Icon name="back" />
          </button>
          <button className="iconbtn" aria-label="Semaine suivante" onClick={() => decale(1)}>
            <Icon name="chevron" />
          </button>
          <h2>{titre}</h2>
        </div>
        <button className="btn sm" onClick={() => setDebut(lundi(Date.now()))}>
          Aujourd’hui
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
        {jours.map((d, i) => {
          const list = rdvs.filter((r) => startOfDay(new Date(r.debut)) === d).sort((a, b) => a.debut.localeCompare(b.debut))
          const on = d === today
          return (
            <div key={d} style={{ minHeight: 360, borderRight: i < 6 ? '1px solid var(--line-3)' : undefined, background: i >= 5 ? 'var(--sidebar)' : undefined }}>
              <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--line-2)' }}>
                <span className="xs muted strong">{JOURS[i]}</span>{' '}
                <span className="xs" style={{ display: 'inline-grid', placeItems: 'center', minWidth: 24, height: 24, borderRadius: 99, fontWeight: 600, color: on ? '#fff' : 'var(--ink-2)', background: on ? 'var(--accent)' : 'transparent' }}>
                  {new Date(d).getDate()}
                </span>
              </div>
              <div className="stack" style={{ padding: 8, gap: 6 }}>
                {list.map((r) => {
                  const p = prospectOf(data, r)
                  const done = r.statut === 'termine'
                  return (
                    <a key={r.id} href={href({ page: 'rdv', id: r.id })} style={{ display: 'block', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)', background: done ? 'var(--soft)' : '#fff' }}>
                      <span className="xs tabular muted" style={{ display: 'block' }}>
                        {heure(r.debut)} · {r.dureeMin} min
                      </span>
                      <span className="small strong ellipsis" style={{ display: 'block', color: done ? 'var(--ink-2)' : 'var(--ink)' }}>
                        {p?.nom}
                      </span>
                      <span style={{ display: 'block', marginTop: 4 }}>
                        <StatutBadge rdv={r} />
                      </span>
                    </a>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
