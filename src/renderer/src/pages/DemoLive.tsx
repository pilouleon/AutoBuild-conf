// Démonstration en cours : la conversation rejouée, le journal de ce que fait Claude et la maquette, côte à côte.
// En mode « direct », c'est vraiment Claude qui remplit le brief et code la maquette pendant la conversation.
import { useEffect, useRef, useState } from 'react'
import { formatTime } from '@shared/brief/prompt'
import { progress } from '@shared/brief/schema'
import { maquetteProgress } from '@shared/mockup/progress'
import type { JournalEntry, JournalType, SessionState } from '@shared/types'
import { useApp } from '../lib/data'
import { duree } from '../lib/format'
import { Icon } from '../ui/icons'
import { Logo, Progress, cx } from '../ui/kit'

const ICONES: Record<JournalType, string> = {
  pensee: 'sparkle',
  lecture: 'file',
  ecriture: 'edit',
  recherche: 'search',
  brief: 'list',
  etape: 'play',
  compilation: 'refresh',
  version: 'layers',
  erreur: 'alert',
  info: 'info'
}

const MODES = { direct: 'Claude code en direct', rediffusion: 'Rediffusion', apercu: 'Aperçu sans IA' } as const

/** Garde la liste collée en bas tant que l'utilisateur n'est pas remonté. */
function useAutoScroll(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  const collé = useRef(true)
  useEffect(() => {
    const el = ref.current
    if (el && collé.current) el.scrollTop = el.scrollHeight
  }, [dep])
  const onScroll = () => {
    const el = ref.current
    if (el) collé.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60
  }
  return { ref, onScroll }
}

export function DemoLive({ live }: { live: SessionState }) {
  const { data, settings, toast } = useApp()
  const rdv = data.rdvs.find((r) => r.id === live.rdvId)
  const sim = live.simulation
  const mode = sim?.mode ?? 'apercu'
  const [now, setNow] = useState(Date.now())
  const [frameKey, setFrameKey] = useState(0)
  useEffect(() => {
    if (live.phase === 'termine') return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [live.phase])
  const conv = useAutoScroll(live.transcript.length)
  const journal = useAutoScroll(live.journal.length + (live.generation.activity ? 1 : 0))
  const pct = progress(live.brief).pct
  const mq = maquetteProgress(live.generation, live.brief, live.phase)
  const nom = live.brand?.nomEntreprise ?? live.prospect.nom
  const commercial = settings.profil.nom || 'Commercial'
  const interlocuteurs = rdv?.interlocuteurs.map((c) => c.nom.split(' ')[0]).join(', ')
  const termine = live.phase === 'termine'
  const t0 = live.startedAt ?? now
  const enCours = live.generation.status === 'en_cours'
  const statut = termine
    ? 'Démo terminée'
    : live.phase === 'finalisation'
      ? 'Finition de la maquette…'
      : sim?.conversationFinie
        ? 'Conversation terminée · Claude termine la maquette'
        : 'Conversation en cours'

  return (
    <main className="demo-live">
      <header className="demo-head">
        <Logo nom={nom} brand={live.brand} size={36} />
        <div className="demo-head-id">
          <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            <b className="ellipsis" style={{ fontSize: 15 }}>
              {nom}
            </b>
            <span style={{ flexShrink: 0 }} className={cx('badge', mode === 'direct' ? 'rec' : mode === 'rediffusion' ? 'wip' : '')}>
              {mode === 'direct' && !termine && <span className="dot rec live" />}
              {MODES[mode]}
              {mode !== 'direct' ? ` ×${sim?.speed ?? 1}` : ''}
            </span>
          </div>
          <span className="small muted ellipsis" style={{ display: 'block' }}>
            {statut} · <span className="tabular">{duree((termine ? (rdv?.endedAt ?? now) : now) - t0)}</span>
          </span>
        </div>
        <div className="demo-meters">
          <span className="small">
            Brief <b className="tabular">{pct} %</b>
          </span>
          <Progress pct={pct} />
          <span className="small">
            Maquette <b className="tabular">{mq.pct} %</b>
          </span>
          <Progress pct={mq.pct} tone="ink" />
        </div>
        <div className="row" style={{ gap: 8, marginLeft: 'auto' }}>
          {!termine && (
            <button className="btn sm ghost" onClick={() => void window.autobuild.showWidget()} title="Le widget affiché par-dessus la visio pendant un vrai rendez-vous">
              <Icon name="window" size={15} /> Widget
            </button>
          )}
          <button className="btn sm" disabled={!live.generation.previewUrl || !live.rdvId} onClick={() => live.rdvId && void window.autobuild.presentMaquette(live.rdvId).catch((e: Error) => toast(e.message, true))}>
            <Icon name="present" size={15} /> Plein écran
          </button>
          {termine ? (
            <button className="btn sm primary" onClick={() => void window.autobuild.closeLive()}>
              Voir la fiche du rendez-vous
            </button>
          ) : (
            <button className="btn sm" disabled={live.phase !== 'ecoute'} onClick={() => void window.autobuild.finishLive(false)}>
              <Icon name="stop" size={15} /> Terminer
            </button>
          )}
        </div>
      </header>

      <div className="demo-grid">
        <section className="demo-col" aria-label="Conversation">
          <h2 className="demo-col-title">
            Conversation
            <span className="xs muted" title={interlocuteurs ? `${commercial} · ${interlocuteurs}` : undefined}>{interlocuteurs ? `${commercial} · ${interlocuteurs}` : ''}</span>
          </h2>
          <div className="demo-scroll" ref={conv.ref} onScroll={conv.onScroll}>
            {live.transcript.length === 0 && <p className="small muted">Les premières répliques arrivent…</p>}
            {live.transcript.map((s) => (
              <div key={s.id} className={cx('bulle', s.speaker === 'commercial' && 'moi')}>
                <span className="xs muted">
                  <b>{s.speaker === 'commercial' ? commercial : nom}</b> · <span className="tabular">{formatTime(s.startMs)}</span> · {s.id}
                </span>
                <p>{s.text}</p>
              </div>
            ))}
            {!termine && !sim?.conversationFinie && live.transcript.length > 0 && (
              <p className="xs muted" style={{ padding: '4px 2px' }}>
                <span className="spinner" style={{ width: 9, height: 9, marginRight: 6, verticalAlign: -1 }} />
                en train de parler…
              </p>
            )}
          </div>
        </section>

        <section className="demo-col" aria-label="Journal de Claude">
          <h2 className="demo-col-title">
            {mode === 'apercu' ? 'Journal (sans IA)' : 'Ce que fait Claude'}
            <span className="xs muted">{live.briefStatus.provider}</span>
          </h2>
          <div className="demo-scroll" ref={journal.ref} onScroll={journal.onScroll}>
            {live.journal.length === 0 && <p className="small muted">Le journal se remplit dès que Claude travaille.</p>}
            {live.journal.map((e, i) => (
              <Ligne key={i} e={e} t0={t0} />
            ))}
            {!termine && (live.briefStatus.running || enCours) && (
              <div className="jline encours">
                <span className="spinner" style={{ width: 12, height: 12 }} />
                <span className="small">{enCours ? (live.generation.activity ?? 'Claude réfléchit…') : 'Analyse de la conversation pour le brief…'}</span>
              </div>
            )}
          </div>
        </section>

        <section className="demo-col maquette" aria-label="Maquette">
          <h2 className="demo-col-title">
            Maquette
            <span className="xs muted ellipsis">
              {[live.generation.templateName, `${live.generation.versions.length} version${live.generation.versions.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}
            </span>
            <button className="btn sm ghost" style={{ marginLeft: 'auto' }} onClick={() => setFrameKey((k) => k + 1)} aria-label="Recharger la maquette">
              <Icon name="refresh" size={14} />
            </button>
          </h2>
          <ol className="demo-steps">
            {mq.etapes
              .filter((e) => e.etat !== 'sans_objet')
              .map((e) => (
                <li key={e.id} className={cx(e.etat)} title={e.detail}>
                  {e.label}
                </li>
              ))}
          </ol>
          {live.generation.previewUrl ? (
            <iframe key={frameKey} src={live.generation.previewUrl} title="Maquette en direct" className="demo-frame" />
          ) : (
            <p className="small muted" style={{ padding: 20 }}>
              Démarrage de la preview…
            </p>
          )}
        </section>
      </div>
    </main>
  )
}

function Ligne({ e, t0 }: { e: JournalEntry; t0: number }) {
  const code = e.type === 'ecriture' || (e.type === 'erreur' && !!e.detail && e.detail.includes('\n'))
  return (
    <div className={cx('jline', e.type)}>
      <span className="jicon">
        <Icon name={ICONES[e.type]} size={14} />
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <span className="xs muted tabular" style={{ float: 'right', marginLeft: 8 }}>
          {formatTime(Math.max(0, e.at - t0))}
        </span>
        <p className={cx('small', e.type === 'pensee' && 'pensee')}>{e.texte}</p>
        {e.detail &&
          (code ? (
            <details open={e.type === 'ecriture'}>
              <summary className="xs muted">{e.type === 'ecriture' ? 'Code écrit' : 'Détail'}</summary>
              <pre className="jcode">{e.detail}</pre>
            </details>
          ) : (
            <p className="xs muted" style={{ whiteSpace: 'pre-wrap', marginTop: 2 }}>
              {e.detail}
            </p>
          ))}
      </div>
    </div>
  )
}
