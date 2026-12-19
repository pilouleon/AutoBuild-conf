// Coquille de l'application : menu latéral (Aujourd'hui, Agenda, Prospects, Bibliothèque, prochains appels, Paramètres),
// en-tête (fil d'Ariane, palette ⌘K, nouveau RDV), raccourcis clavier, bandeau du RDV en cours.
import { Fragment, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { progress } from '@shared/brief/schema'
import { installUpdate, isLive, nextRdv, past, prospectOf, upcoming, useApp } from '../lib/data'
import { dateCourte, duree, heure, initiales, jour, relatif, typeLabel } from '../lib/format'
import { type Route, go, href } from '../lib/router'
import { etatClaudeCode } from '../pages/ConnecteurClaude'
import { Icon } from '../ui/icons'
import { Logo, cx, useEscape } from '../ui/kit'
import { PARAM_GROUPS } from './sections'

export interface Crumb {
  label: string
  to?: Route
}

const NAV: { id: Route['page']; label: string; icon: string; to: Route; kbd: string }[] = [
  { id: 'aujourdhui', label: 'Aujourd’hui', icon: 'home', to: { page: 'aujourdhui' }, kbd: '1' },
  { id: 'agenda', label: 'Agenda', icon: 'calendar', to: { page: 'agenda' }, kbd: '2' },
  { id: 'prospects', label: 'Prospects', icon: 'building', to: { page: 'prospects' }, kbd: '3' }
]

export const NAV_ROUTES = NAV.map((n) => n.to)

function section(r: Route): Route['page'] {
  if (r.page === 'rdv') return 'agenda'
  if (r.page === 'template') return 'bibliotheque'
  return r.page
}

export const mac = (): boolean => window.autobuild.platform === 'darwin'
/** Libellé d'un raccourci : « ⌘ K » sur Mac, « Ctrl K » ailleurs. */
export function kbd(keys: string): string {
  return mac() ? `⌘ ${keys}` : `Ctrl ${keys}`
}

export function Sidebar({ route, onStart, onDemo }: { route: Route; onStart: (rdvId: string) => void; onDemo: () => void }) {
  const { data, live, settings, keys, update, toast } = useApp()
  const active = section(route)
  const next = nextRdv(data)
  const avenir = upcoming(data)
  const prochains = avenir.filter((r) => Date.parse(r.debut) + r.dureeMin * 60_000 > Date.now()).slice(0, 3)
  const iaOk = !!keys?.claude && !!keys?.gemini
  const ccEtat = etatClaudeCode(!!keys?.claudeCodePath, settings.claude.mode === 'claude-code' && !!settings.claude.verifie)
  const agence = settings.agence.nom || 'Mon agence'
  return (
    <nav className="sidebar" aria-label="Navigation principale">
      <div className="sb-top">
        <a className="brandmark" href={href({ page: 'aujourdhui' })}>
          <span className="mark">A</span>
          <b>AutoBuild</b>
        </a>
        <a className="agency" href={href({ page: 'parametres', section: 'agence' })}>
          <span className="logo">{initiales(agence)}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="ellipsis" style={{ display: 'block', fontSize: 13, fontWeight: 600 }}>
              {agence}
            </span>
            <span style={{ display: 'block', fontSize: 11, color: 'var(--ink-3)' }}>Données sur ce poste</span>
          </span>
        </a>
      </div>
      <div className="nav">
        {NAV.map((n) => (
          <a key={n.id} href={href(n.to)} className={cx('nav-item', active === n.id && 'on')} aria-current={active === n.id ? 'page' : undefined} title={kbd(n.kbd)}>
            <Icon name={n.icon} />
            {n.label}
            {n.id === 'agenda' && avenir.length > 0 && <span className="count">{avenir.length}</span>}
          </a>
        ))}
        <p className="section-title sb-label">Bibliothèque</p>
        <a href={href({ page: 'bibliotheque' })} className={cx('nav-item', active === 'bibliotheque' && 'on')} aria-current={active === 'bibliotheque' ? 'page' : undefined}>
          <Icon name="layers" />
          Templates et pages
        </a>
        {prochains.length > 0 && (
          <>
            <p className="section-title sb-label">Prochains appels</p>
            {prochains.map((r) => {
              const p = prospectOf(data, r)
              const on = route.page === 'rdv' && route.id === r.id
              return (
                <a key={r.id} href={href({ page: 'rdv', id: r.id })} className={cx('nav-item sb-call', on && 'on')}>
                  <span className={cx('dot', r.statut === 'pret' ? 'ok' : r.statut === 'erreur' ? 'err' : 'warn')} />
                  <span className="ellipsis" style={{ flex: 1 }}>
                    {p?.nom ?? r.titre}
                  </span>
                  <span className="tabular xs muted">{jour(r.debut) === 'Aujourd’hui' ? heure(r.debut) : dateCourte(r.debut)}</span>
                </a>
              )
            })}
          </>
        )}
      </div>
      {next && !isLive(live) && jour(next.debut) === 'Aujourd’hui' && !(route.page === 'rdv' && route.id === next.id) && (
        <div className="next-card">
          <span className="kicker">Prochain appel · {heure(next.debut)}</span>
          <a className="name" href={href({ page: 'rdv', id: next.id })}>
            {prospectOf(data, next)?.nom}
          </a>
          <button className="btn rec sm" style={{ marginTop: 4 }} onClick={() => onStart(next.id)}>
            <span className="recdot" />
            Démarrer l’écoute
          </button>
        </div>
      )}
      <div className="spacer" />
      {update && (update.etat === 'prete' || update.etat === 'installation') && (
        <div className="next-card update-card" role="status">
          <span className="row" style={{ gap: 8, fontSize: 13, fontWeight: 600 }}>
            <Icon name="download" size={15} />
            Mise à jour disponible
          </span>
          <span className="meta">
            AutoBuild {update.version} est prête.{' '}
            <a className="link" href={href({ page: 'parametres', section: 'apropos' })}>
              Nouveautés
            </a>
          </span>
          <button className="btn primary sm" style={{ marginTop: 4 }} disabled={update.etat === 'installation' || isLive(live)} title={isLive(live) ? 'Après le rendez-vous en cours' : undefined} onClick={() => void installUpdate(toast)}>
            {update.etat === 'installation' ? 'Installation…' : 'Installer et redémarrer'}
          </button>
        </div>
      )}
      <div className="sb-bottom">
        <a href={href({ page: 'parametres', section: 'claude-code' })} className={cx('nav-item', active === 'parametres' && route.page === 'parametres' && route.section === 'claude-code' && 'on')} title="Connecter Claude Code (votre abonnement Claude)">
          <Icon name="plug" />
          Claude Code
          <span className="row" style={{ marginLeft: 'auto', gap: 6, fontSize: 11, color: 'var(--ink-3)' }}>
            <span className={cx('dot', ccEtat === 'connecte' ? 'ok' : 'warn')} />
            {ccEtat === 'connecte' ? 'connecté' : ccEtat === 'installe' ? 'à vérifier' : 'à connecter'}
          </span>
        </a>
        <button className="nav-item" onClick={onDemo} disabled={isLive(live)}>
          <Icon name="play" />
          Mode démo
        </button>
        <a href={href({ page: 'parametres' })} className={cx('nav-item', active === 'parametres' && 'on')} aria-current={active === 'parametres' ? 'page' : undefined}>
          <Icon name="settings" />
          Paramètres
          <span className="kbd-hint">{mac() ? '⌘ ,' : 'Ctrl ,'}</span>
        </a>
        <a className="me" href={href({ page: 'parametres', section: iaOk ? 'profil' : 'ia' })}>
          <span className="avatar">{initiales(settings.profil.nom || 'Moi')}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="ellipsis" style={{ display: 'block', fontSize: 13, fontWeight: 600 }}>
              {settings.profil.nom || 'Votre profil'}
            </span>
            <span className="row" style={{ gap: 6, fontSize: 11, color: 'var(--ink-3)' }}>
              <span className={cx('dot', iaOk ? 'ok' : 'warn')} />
              {iaOk ? 'Claude et Gemini connectés' : !keys ? '…' : !keys.claude && !keys.gemini ? 'Accès IA à configurer' : !keys.gemini ? 'Gemini à configurer' : 'Claude à configurer'}
            </span>
          </span>
        </a>
      </div>
    </nav>
  )
}

export interface Actions {
  start: (rdvId: string) => void
  newRdv: () => void
  demo: () => void
}

export function Topbar({ crumbs, actions }: { crumbs: Crumb[]; actions: Actions }) {
  const [palette, setPalette] = useState(false)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'k') {
        e.preventDefault()
        setPalette((v) => !v)
      } else if (k === 'n' && !document.querySelector('.overlay')) {
        e.preventDefault()
        actions.newRdv()
      } else if (k === ',') {
        e.preventDefault()
        go({ page: 'parametres' })
      } else if (k >= '1' && k <= String(NAV.length)) {
        e.preventDefault()
        go(NAV[Number(k) - 1].to)
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [actions])
  return (
    <header className="topbar">
      <nav className="crumbs" aria-label="Fil d'Ariane">
        {crumbs.map((c, i) => (
          <span key={i} className="row" style={{ gap: 8, minWidth: 0 }}>
            {i > 0 && <Icon name="chevron" size={14} style={{ color: 'var(--ink-4)', flexShrink: 0 }} />}
            {c.to && i < crumbs.length - 1 ? (
              <a href={href(c.to)} className="ellipsis">
                {c.label}
              </a>
            ) : (
              <span className={cx('c ellipsis', i === crumbs.length - 1 && 'last')} aria-current={i === crumbs.length - 1 ? 'page' : undefined}>
                {c.label}
              </span>
            )}
          </span>
        ))}
      </nav>
      <button className="search" onClick={() => setPalette(true)}>
        <Icon name="search" size={16} />
        <span style={{ flex: 1 }}>Rechercher ou lancer une action</span>
        <span className="kbd">{kbd('K')}</span>
      </button>
      <button className="btn primary" onClick={actions.newRdv} title={kbd('N')}>
        <Icon name="plus" size={16} stroke={2.2} />
        Nouveau rendez-vous
      </button>
      {palette && <Palette onClose={() => setPalette(false)} actions={actions} />}
    </header>
  )
}

interface Hit {
  label: string
  detail: string
  to?: Route
  run?: () => void
  icon: string
  groupe: string
  kbd?: string
}

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/** Palette ⌘K : actions, puis recherche dans les prospects, rendez-vous, templates et paramètres. */
function Palette({ onClose, actions }: { onClose: () => void; actions: Actions }) {
  const { data, templates, live, update, toast } = useApp()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEscape(onClose)
  useEffect(() => {
    input.current?.focus()
  }, [])
  const all = useMemo<Hit[]>(() => {
    const out: Hit[] = []
    const next = nextRdv(data)
    const dernier = past(data).find((r) => r.maquette?.workspace)
    if (update?.etat === 'prete' && !isLive(live)) out.push({ label: `Installer la mise à jour ${update.version}`, detail: 'AutoBuild se ferme, s’installe et redémarre', run: () => void installUpdate(toast), icon: 'download', groupe: 'Actions' })
    if (next && !isLive(live)) out.push({ label: `Démarrer l’écoute · ${prospectOf(data, next)?.nom ?? next.titre}`, detail: `${jour(next.debut)} ${heure(next.debut)}`, run: () => actions.start(next.id), icon: 'mic', groupe: 'Actions' })
    out.push({ label: 'Nouveau rendez-vous', detail: 'Planifier et préparer un appel', run: actions.newRdv, icon: 'plus', groupe: 'Actions', kbd: kbd('N') })
    if (dernier) out.push({ label: 'Présenter la dernière maquette', detail: prospectOf(data, dernier)?.nom ?? '', run: () => void window.autobuild.presentMaquette(dernier.id), icon: 'present', groupe: 'Actions' })
    if (dernier) out.push({ label: 'Envoyer un compte rendu', detail: prospectOf(data, dernier)?.nom ?? '', to: { page: 'rdv', id: dernier.id, tab: 'compte-rendu' }, icon: 'send', groupe: 'Actions' })
    if (!isLive(live)) out.push({ label: 'Lancer le mode démo', detail: 'Un faux rendez-vous rejoué en accéléré', run: actions.demo, icon: 'play', groupe: 'Actions' })
    for (const p of data.prospects) out.push({ label: p.nom, detail: `Prospect${p.secteur ? ` · ${p.secteur}` : ''}`, to: { page: 'prospects', id: p.id }, icon: 'building', groupe: 'Prospects' })
    for (const r of [...data.rdvs].sort((a, b) => b.debut.localeCompare(a.debut))) {
      const p = prospectOf(data, r)
      out.push({ label: `${p?.nom ?? ''} · ${r.titre}`, detail: `${jour(r.debut)} ${heure(r.debut)} · ${typeLabel(r)}`, to: { page: 'rdv', id: r.id }, icon: 'calendar', groupe: 'Rendez-vous' })
    }
    for (const t of templates) out.push({ label: t.name, detail: 'Template', to: { page: 'template', id: t.id }, icon: 'layers', groupe: 'Bibliothèque' })
    for (const g of PARAM_GROUPS) for (const [s, l] of g.items) out.push({ label: l, detail: `Paramètres · ${g.titre}`, to: { page: 'parametres', section: s }, icon: 'settings', groupe: 'Paramètres' })
    return out
  }, [data, templates, live, actions, update])
  const hits = q.trim() ? all.filter((h) => norm(`${h.label} ${h.detail}`).includes(norm(q.trim()))).slice(0, 14) : all.filter((h) => h.groupe === 'Actions' || h.groupe === 'Rendez-vous').slice(0, 9)
  const open = (h?: Hit) => {
    if (!h) return
    onClose()
    if (h.run) h.run()
    else if (h.to) go(h.to)
  }
  return (
    <div className="overlay center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-label="Recherche">
        <input
          ref={input}
          value={q}
          placeholder="Une action, un prospect, un rendez-vous, un paramètre…"
          onChange={(e) => {
            setQ(e.target.value)
            setSel(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') setSel(Math.min(hits.length - 1, sel + 1))
            if (e.key === 'ArrowUp') setSel(Math.max(0, sel - 1))
            if (e.key === 'Enter') open(hits[sel])
          }}
        />
        <div className="res">
          {hits.length === 0 && <p className="small muted" style={{ padding: 14 }}>Aucun résultat.</p>}
          {hits.map((h, i) => (
            <Fragment key={i}>
            {(i === 0 || hits[i - 1].groupe !== h.groupe) && <p className="section-title" style={{ padding: '10px 12px 4px' }}>{h.groupe}</p>}
            <button className={cx('item', i === sel && 'on')} onMouseEnter={() => setSel(i)} onClick={() => open(h)}>
              <Icon name={h.icon} size={16} style={{ color: 'var(--ink-3)' }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="ellipsis" style={{ display: 'block', fontWeight: 600 }}>
                  {h.label}
                </span>
                <span className="xs muted">{h.detail}</span>
              </span>
              {h.kbd && <span className="kbd">{h.kbd}</span>}
            </button>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Bandeau rouge, visible partout dans l'interface pendant un rendez-vous. */
export function LiveBanner() {
  const { live, data } = useApp()
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (!isLive(live) || !live.rdvId) return null
  const rdv = data.rdvs.find((r) => r.id === live.rdvId)
  const nom = live.brand?.nomEntreprise ?? live.prospect.nom
  const t = live.transcription
  const etat = live.simulation ? (live.simulation.mode === 'direct' ? 'Démonstration · Claude code en direct' : live.simulation.mode === 'rediffusion' ? `Rediffusion ×${live.simulation.speed}` : `Aperçu sans IA ×${live.simulation.speed}`) : t.alerte ? t.alerte : t.status === 'actif' ? 'Son OK · transcription OK' : t.status === 'erreur' ? 'Transcription en erreur' : ''
  return (
    <div className={cx('live-banner', live.pause && 'pause')} role="status">
      <span className="row">
        <span className="dot live" style={{ background: '#fff', animation: live.pause ? 'none' : undefined }} />
        {live.phase === 'finalisation' ? `Finalisation de la maquette de ${nom}…` : live.pause ? `Rendez-vous en pause · ${nom}` : `Rendez-vous en cours avec ${nom}`}
      </span>
      <span className="tabular">{duree(now - (live.startedAt ?? now))}</span>
      <span style={{ opacity: 0.85, fontWeight: 500 }} className="ellipsis">
        {etat}
      </span>
      <span className="spacer" />
      {rdv && (
        <a className="pill" href={href({ page: 'rdv', id: rdv.id })}>
          Brief {progress(live.brief).pct} %
        </a>
      )}
      {!live.simulation && (
        <button className="pill" onClick={() => void window.autobuild.showWidget()}>
          Réafficher la checklist
        </button>
      )}
      {live.phase === 'ecoute' && (
        <button className="pill solid" onClick={() => void window.autobuild.finishLive(!live.simulation)}>
          Terminer
        </button>
      )}
    </div>
  )
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <main className={cx('page', wide && 'wide')}>{children}</main>
}

export function ProchainRelatif({ iso }: { iso: string }) {
  return <>{relatif(iso)}</>
}

export { Logo }
