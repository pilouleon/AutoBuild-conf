// Démarrer un rendez-vous : visio, micro et son de la visio testés en direct, accord du prospect.
// À la validation, l'interface se retire et seul le widget reste, par-dessus la visio.
import { useEffect, useState } from 'react'
import type { DemoMode, RediffusionInfo } from '@shared/types'
import { prospectOf, useApp } from '../lib/data'
import { heure, jour } from '../lib/format'
import { href } from '../lib/router'
import { type LiveAudioState, liveAudio } from '../audio/live'
import { Icon } from '../ui/icons'
import { Meter, Modal, cx } from '../ui/kit'

export function Lancement({ rdvId, onClose }: { rdvId: string; onClose: () => void }) {
  const { data, live, settings, toast, keys, scenarios } = useApp()
  const rdv = data.rdvs.find((r) => r.id === rdvId)
  const p = rdv && prospectOf(data, rdv)
  const demo = !!rdv?.scenarioId
  const [audio, setAudio] = useState<LiveAudioState>(liveAudio.state)
  const [consent, setConsent] = useState(false)
  const [speed, setSpeed] = useState(10)
  const [mode, setMode] = useState<DemoMode>()
  const [recs, setRecs] = useState<RediffusionInfo[]>([])
  const [recId, setRecId] = useState<string>()
  const scenario = scenarios.find((x) => x.id === rdv?.scenarioId)
  const claudeOk = !!keys?.claude && settings.generation.agentEnabled
  // Démo : enregistrements disponibles et mode proposé par défaut.
  useEffect(() => {
    if (!rdv?.scenarioId) return
    void window.autobuild.listRediffusions(rdv.scenarioId).then((list) => {
      setRecs(list)
      setRecId(list[0]?.id)
      setMode((m) => m ?? (list.length ? 'rediffusion' : claudeOk ? 'direct' : 'apercu'))
      if (list.length) setSpeed(5)
    })
  }, [rdv?.scenarioId])
  const choisir = (m: DemoMode) => {
    setMode(m)
    setSpeed(m === 'direct' ? 1 : m === 'rediffusion' ? 5 : 10)
  }
  const [opening, setOpening] = useState(true)
  const [error, setError] = useState<string>()
  const [starting, setStarting] = useState(false)
  const [heard, setHeard] = useState({ commercial: false, prospect: false })

  // Ouverture : préparation si besoin, preview de la maquette, test du son.
  useEffect(() => {
    let cancelled = false
    const unsub = liveAudio.subscribe((s) => {
      setAudio(s)
      setHeard((h) => ({ commercial: h.commercial || s.levels.commercial > 0.06, prospect: h.prospect || s.levels.prospect > 0.04 }))
    })
    if (!demo) void liveAudio.test(settings)
    window.autobuild
      .openLive(rdvId, demo ? speed : undefined)
      .then(() => !cancelled && setOpening(false))
      .catch((err: Error) => {
        if (cancelled) return
        setOpening(false)
        setError(err.message)
      })
    return () => {
      cancelled = true
      unsub()
    }
  }, [rdvId])

  const cancel = async () => {
    if (!starting) {
      await liveAudio.stop()
      await window.autobuild.closeLive()
    }
    onClose()
  }

  const start = async () => {
    setStarting(true)
    try {
      if (demo) {
        await window.autobuild.setDemoOptions(mode ?? 'apercu', mode === 'direct' ? 1 : speed, mode === 'rediffusion' ? recId : undefined)
      } else {
        await window.autobuild.setConsent(true)
        liveAudio.send()
      }
      await window.autobuild.startLive()
      onClose()
    } catch (err) {
      setStarting(false)
      toast(`Démarrage impossible : ${(err as Error).message}`, true)
    }
  }

  if (!rdv) return null
  const ready = !opening && !error && live.rdvId === rdvId && live.phase === 'pret'
  const canStart = ready && (demo ? !!mode && (mode !== 'direct' || claudeOk) && (mode !== 'rediffusion' || !!recId) : consent) && !starting
  const minutes = scenario ? Math.round(scenario.dureeSec / 60) : 9

  return (
    <Modal
      kicker={`${p?.nom ?? ''} · ${jour(rdv.debut).toLowerCase()} ${heure(rdv.debut)}`}
      title={demo ? 'Lancer la démonstration' : 'Contrôle avant appel'}
      onClose={() => void cancel()}
      width={600}
      foot={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
          <div className="row" style={{ gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 12, background: 'var(--soft)' }}>
            <span style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--dark)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <span style={{ width: 12, height: 18, borderRadius: 3, background: '#4ade80', opacity: 0.85 }} />
            </span>
            <p className="small" style={{ color: 'var(--ink-2)' }}>
              {demo ? (
                <>
                  Vous restez dans AutoBuild : la <b>conversation</b>, le <b>journal de Claude</b> et la <b>maquette</b> s’affichent côte à côte. La démo se termine d’elle-même à la fin.
                </>
              ) : (
                <>
              AutoBuild passe en arrière-plan. Seule la <b>checklist</b> reste affichée, en petit, par-dessus votre visio. Elle n’apparaît pas si vous partagez votre écran.{' '}
              <span className="muted">Raccourci {window.autobuild.platform === 'darwin' ? '⌥ ⌘ C' : 'Ctrl Alt C'} pour revenir à l’interface.</span>
                </>
              )}
            </p>
          </div>
          <button className="btn rec lg" disabled={!canStart} onClick={() => void start()}>
            {opening ? (
              <>
                <span className="spinner" /> {rdv.statut === 'pret' ? 'Ouverture de la maquette…' : 'Préparation de la maquette…'}
              </>
            ) : starting ? (
              <>
                <span className="spinner" /> Démarrage…
              </>
            ) : (
              <>
                <span className="recdot" />
                {demo ? 'Lancer la démonstration' : 'Lancer l’enregistrement'}
              </>
            )}
          </button>
        </div>
      }
    >
      {error && (
        <p className="small" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--err-soft)', color: 'var(--err)' }}>
          {error}
        </p>
      )}
      {demo ? (
        <ol className="stack" style={{ gap: 16 }}>
          <Etape
            icon="play"
            titre="Conversation rejouée"
            detail={`${scenario?.titre ?? 'Faux premier rendez-vous'} · ${minutes} min · ${(scenario?.interlocuteurs ?? []).map((c) => c.nom).join(', ') || 'pas de micro, pas de visio'}`}
          />
          <li className="stack" style={{ gap: 8 }}>
            <b>Mode</b>
            <label className={cx('radio-card', mode === 'direct' && 'on')} style={{ opacity: claudeOk ? 1 : 0.6 }}>
              <input type="radio" checked={mode === 'direct'} disabled={!claudeOk} onChange={() => choisir('direct')} />
              <span style={{ flex: 1 }}>
                <span className="row" style={{ gap: 8 }}>
                  <b>Claude code en direct</b>
                  <span className="badge rec">Temps réel ×1</span>
                </span>
                <span className="small muted" style={{ display: 'block' }}>
                  La conversation se déroule en temps réel ({minutes} min). Claude remplit vraiment le brief et code la maquette : vous suivez la conversation, son journal et la maquette en direct. La démo est enregistrée pour la rediffusion.
                </span>
                {!claudeOk && (
                  <a className="link small" href={href({ page: 'parametres', section: keys?.claude ? 'maquette' : 'claude-code' })} onClick={() => void cancel()}>
                    {keys?.claude ? 'Activez la génération par Claude (Paramètres › Maquette)' : 'Connectez Claude Code d’abord'}
                  </a>
                )}
              </span>
            </label>
            <label className={cx('radio-card', mode === 'rediffusion' && 'on')} style={{ opacity: recs.length ? 1 : 0.6 }}>
              <input type="radio" checked={mode === 'rediffusion'} disabled={!recs.length} onChange={() => choisir('rediffusion')} />
              <span style={{ flex: 1 }}>
                <span className="row" style={{ gap: 8 }}>
                  <b>Rediffusion</b>
                  <span className="badge">×1 à ×20</span>
                </span>
                <span className="small muted" style={{ display: 'block' }}>
                  {recs.length ? 'Rejoue une démo en direct déjà codée par Claude : conversation, journal et versions de la maquette, sans nouvel appel à l’IA.' : 'Disponible après une première démo en direct avec Claude.'}
                </span>
                {recs.length > 0 && (
                  <select className="input" style={{ marginTop: 8, height: 32 }} value={recId} onChange={(e) => setRecId(e.target.value)} disabled={mode !== 'rediffusion'}>
                    {recs.map((r) => (
                      <option key={r.id} value={r.id}>
                        {descRediffusion(r)}
                      </option>
                    ))}
                  </select>
                )}
              </span>
            </label>
            <label className={cx('radio-card', mode === 'apercu' && 'on')}>
              <input type="radio" checked={mode === 'apercu'} onChange={() => choisir('apercu')} />
              <span>
                <b style={{ display: 'block' }}>Aperçu sans IA</b>
                <span className="small muted">Brief rejoué tel qu’une IA l’aurait rempli, maquette de base sans Claude. Pour découvrir l’interface en 1 ou 2 minutes.</span>
              </span>
            </label>
          </li>
          <li className="stack" style={{ gap: 8 }}>
            <b>Vitesse</b>
            {mode === 'direct' ? (
              <p className="small muted">×1 imposé : Claude code pendant que la conversation se déroule, comme pendant un vrai rendez-vous.</p>
            ) : (
              <div className="seg" role="group" aria-label="Vitesse">
                {(mode === 'rediffusion' ? [1, 3, 5, 10, 20] : [1, 5, 10, 20]).map((v) => (
                  <button key={v} className={cx(speed === v && 'on')} onClick={() => setSpeed(v)}>
                    ×{v}
                    {v === 1 ? ' (temps réel)' : ''}
                  </button>
                ))}
              </div>
            )}
          </li>
        </ol>
      ) : (
        <ol className="stack" style={{ gap: 18 }}>
          <Etape
            icon="video"
            titre="Rejoignez la visio"
            detail="Aucun bot ne rejoint l’appel : AutoBuild écoute votre ordinateur."
            action={
              rdv.lienVisio && (
                <button className="btn sm" onClick={() => void window.autobuild.openExternal(rdv.lienVisio!)}>
                  Ouvrir le lien
                </button>
              )
            }
          />
          <Etape
            icon="mic"
            titre="Votre micro"
            detail={
              <>
                {audio.micLabel || (audio.status === 'demarrage' ? 'Activation…' : 'Micro par défaut')} ·{' '}
                <a className="link" href={href({ page: 'parametres', section: 'son' })} onClick={() => void cancel()}>
                  changer
                </a>
              </>
            }
            action={<Niveau level={audio.levels.commercial} ok={heard.commercial} okText="On vous entend" waitText="Dites quelques mots" />}
          />
          <Etape
            icon="speaker"
            titre="Son de la visio"
            detail={audio.status === 'test' && !audio.hasProspect ? 'Non capté : voir Réglages › Micro et son' : 'Voix du prospect, captée sur l’ordinateur'}
            action={<Niveau level={audio.levels.prospect} ok={heard.prospect} okText="Son détecté" waitText="En attente de son" />}
          />
          {audio.error && (
            <p className="small" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--err-soft)', color: 'var(--err)' }}>
              Micro inaccessible : {audio.error}
            </p>
          )}
          {audio.warnings.map((w) => (
            <p key={w} className="small" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--warn-soft)', color: 'var(--warn)' }}>
              {w}
            </p>
          ))}
          <li>
            <label className="check">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>J’ai prévenu le prospect que l’échange est transcrit pour préparer une maquette, et il est d’accord.</span>
            </label>
          </li>
        </ol>
      )}
    </Modal>
  )
}

function Etape({ icon, titre, detail, action }: { icon: string; titre: string; detail: React.ReactNode; action?: React.ReactNode }) {
  return (
    <li className="row" style={{ gap: 14, alignItems: 'center' }}>
      <span style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--accent-soft)', color: 'var(--accent-ink)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
        <Icon name={icon} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b style={{ display: 'block' }}>{titre}</b>
        <span className="small muted">{detail}</span>
      </span>
      {action}
    </li>
  )
}

function Niveau({ level, ok, okText, waitText }: { level: number; ok: boolean; okText: string; waitText: string }) {
  return (
    <span className="row" style={{ gap: 10 }}>
      <Meter level={level} />
      <span className="xs strong" style={{ width: 112, color: ok ? 'var(--ok)' : 'var(--ink-3)' }}>
        {ok ? okText : waitText}
      </span>
    </span>
  )
}

/** « 19 déc., 14:32 · 14 min · 3 étapes de Claude · brief 82 % » */
export function descRediffusion(r: RediffusionInfo): string {
  const quand = new Date(r.creeLe).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const min = Math.max(1, Math.round(r.dureeMs / 60_000))
  return `${quand} · ${min} min · ${r.etapesIa} étape${r.etapesIa > 1 ? 's' : ''} de Claude · brief ${r.pctBrief} %${r.templateName ? ` · ${r.templateName}` : ''}`
}
