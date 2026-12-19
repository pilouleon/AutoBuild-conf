// Connecteur Claude Code : installer, se connecter, vérifier. Trois étapes, sans quitter AutoBuild
// (le terminal officiel s'ouvre pour l'installation et la connexion ; AutoBuild ne voit aucun identifiant).
import { useEffect, useState } from 'react'
import { useApp } from '../lib/data'
import { href } from '../lib/router'
import { Icon } from '../ui/icons'
import { Card, cx } from '../ui/kit'

type Statut = { installe: boolean; chemin?: string; version?: string; commande: string }
type Resultat = { ok: boolean; message: string }

/** État de Claude Code pour les badges : connecté (test réussi), installé (à vérifier) ou absent. */
export function etatClaudeCode(installe: boolean | undefined, verifie: boolean): 'connecte' | 'installe' | 'absent' {
  if (!installe) return 'absent'
  return verifie ? 'connecte' : 'installe'
}

export function ConnecteurClaude() {
  const { settings, saveSettings, reloadKeys, toast } = useApp()
  const [statut, setStatut] = useState<Statut>()
  const [terminal, setTerminal] = useState<Record<'installer' | 'connecter', Resultat | undefined>>({ installer: undefined, connecter: undefined })
  const [test, setTest] = useState<Resultat>()
  const [busy, setBusy] = useState<string>()

  // Détection : au chargement, puis régulièrement tant que Claude Code n'est pas installé (installation en cours dans le terminal).
  useEffect(() => {
    let stop = false
    const check = () =>
      void window.autobuild.claudeCodeStatus().then((s) => {
        if (stop) return
        setStatut(s)
        if (s.installe) reloadKeys()
      })
    check()
    const t = setInterval(() => {
      if (!statut?.installe) check()
    }, 4000)
    return () => {
      stop = true
      clearInterval(t)
    }
  }, [statut?.installe])

  const verifie = settings.claude.mode === 'claude-code' && !!settings.claude.verifie
  const etat = etatClaudeCode(statut?.installe, verifie)
  const fait = [!!statut?.installe, verifie, verifie]

  const ouvrir = async (action: 'installer' | 'connecter') => {
    setBusy(action)
    const r = await window.autobuild.claudeCodeTerminal(action)
    setTerminal((t) => ({ ...t, [action]: r }))
    setBusy(undefined)
  }

  const tester = async () => {
    setBusy('test')
    setTest(undefined)
    const r = await window.autobuild.testClaudeCode()
    setTest(r)
    if (r.ok) {
      await saveSettings({ ...settings, claude: { ...settings.claude, mode: 'claude-code', verifie: { le: Date.now(), version: r.version } } })
      reloadKeys()
      toast('Claude Code est connecté : AutoBuild l’utilisera pour le brief et la maquette.')
    } else if (settings.claude.verifie) {
      await saveSettings({ ...settings, claude: { ...settings.claude, verifie: undefined } })
    }
    setStatut(await window.autobuild.claudeCodeStatus())
    setBusy(undefined)
  }

  const copier = async (texte: string) => {
    await navigator.clipboard.writeText(texte)
    toast('Commande copiée.')
  }

  const mac = window.autobuild.platform === 'darwin'
  const win = window.autobuild.platform === 'win32'

  return (
    <>
      <Card
        title="Connecter Claude Code"
        action={<span className={cx('badge', etat === 'connecte' ? 'ok' : etat === 'installe' ? 'wip' : 'todo')}>{etat === 'connecte' ? 'Connecté' : etat === 'installe' ? 'Installé · à vérifier' : statut ? 'Non installé' : 'Détection…'}</span>}
      >
        <ol className="stack" style={{ padding: 20, gap: 22 }}>
          <Etape n={1} fait={fait[0]} titre="Installer Claude Code" detail={statut?.installe ? `Installé${statut.version ? ` · version ${statut.version}` : ''}` : `L’installeur officiel d’Anthropic, dans ${mac ? 'le Terminal' : win ? 'PowerShell' : 'un terminal'}. Pas besoin de droits administrateur.`}>
            {statut?.installe ? (
              <p className="xs muted mono ellipsis" title={statut.chemin}>
                {statut.chemin}
              </p>
            ) : (
              <>
                <Commande texte={statut?.commande ?? '…'} onCopy={() => statut && void copier(statut.commande)} />
                <div className="row" style={{ gap: 10 }}>
                  <button className="btn primary sm" disabled={!!busy || !statut} onClick={() => void ouvrir('installer')}>
                    <Icon name="window" size={15} /> {busy === 'installer' ? 'Ouverture…' : `Ouvrir ${mac ? 'le Terminal' : win ? 'PowerShell' : 'le terminal'} et installer`}
                  </button>
                  <span className="small muted">
                    <span className="spinner" style={{ width: 10, height: 10, marginRight: 6, verticalAlign: -1 }} />
                    Détection automatique toutes les 4 s
                  </span>
                </div>
                {terminal.installer && <Message r={terminal.installer} />}
                <p className="hint">
                  Autres méthodes : {mac ? <code className="kbd">brew install --cask claude-code</code> : win ? <code className="kbd">winget install Anthropic.ClaudeCode</code> : <code className="kbd">npm install -g @anthropic-ai/claude-code</code>}. Il faut un abonnement Claude payant (Pro, Max, Team ou Enterprise) ou un compte Console.
                </p>
              </>
            )}
          </Etape>

          <Etape n={2} fait={fait[1]} titre="Se connecter à votre compte Claude" detail="Claude Code s’ouvre dans le terminal et vous propose de vous connecter : choisissez votre abonnement Claude puis validez dans le navigateur.">
            <div className="row" style={{ gap: 10 }}>
              <button className="btn sm" disabled={!!busy || !statut?.installe} onClick={() => void ouvrir('connecter')}>
                <Icon name="key" size={15} /> {busy === 'connecter' ? 'Ouverture…' : 'Ouvrir Claude Code pour me connecter'}
              </button>
              {!statut?.installe && <span className="small muted">Après l’étape 1</span>}
            </div>
            {terminal.connecter && <Message r={terminal.connecter} />}
            <p className="hint">
              Déjà connecté ? Passez à l’étape 3. Pour changer de compte, tapez <code className="kbd">/login</code> dans Claude Code ; <code className="kbd">/status</code> affiche le compte utilisé. Vous pouvez fermer le terminal une fois connecté.
            </p>
          </Etape>

          <Etape n={3} fait={fait[2]} titre="Vérifier la connexion" detail="AutoBuild fait un vrai petit appel à Claude Code (quelques secondes) et l’utilise ensuite pour le brief, la maquette et le mode démo en direct.">
            <div className="row" style={{ gap: 10 }}>
              <button className="btn sm" disabled={!!busy || !statut?.installe} onClick={() => void tester()}>
                <Icon name="check" size={15} /> {busy === 'test' ? 'Test en cours…' : 'Tester la connexion'}
              </button>
              {verifie && !test && <span className="small" style={{ color: 'var(--ok)' }}>Vérifié le {new Date(settings.claude.verifie!.le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>}
            </div>
            {test && <Message r={test} />}
            {test && !test.ok && <p className="hint">Si le message parle de connexion, refaites l’étape 2 (ou tapez /login dans Claude Code), puis testez à nouveau.</p>}
          </Etape>
        </ol>
      </Card>
      <p className="hint" style={{ padding: '0 4px' }}>
        AutoBuild lance le Claude Code officiel de ce poste en arrière-plan, avec sa propre connexion : il ne lit, ne copie ni ne stocke aucun identifiant. Ce mode sert à tester AutoBuild avec votre abonnement ; pour une version distribuée à des clients, utilisez une{' '}
        <a className="link" href={href({ page: 'parametres', section: 'ia' })}>
          clé API Anthropic
        </a>
        .
      </p>
    </>
  )
}

function Etape({ n, fait, titre, detail, children }: { n: number; fait: boolean; titre: string; detail: string; children: React.ReactNode }) {
  return (
    <li className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
      <span className={cx('step-n', fait && 'ok')}>{fait ? <Icon name="check" size={13} stroke={2.4} /> : n}</span>
      <div className="stack" style={{ gap: 10, flex: 1, minWidth: 0 }}>
        <span>
          <b style={{ display: 'block' }}>{titre}</b>
          <span className="small muted">{detail}</span>
        </span>
        {children}
      </div>
    </li>
  )
}

function Commande({ texte, onCopy }: { texte: string; onCopy: () => void }) {
  return (
    <div className="row" style={{ gap: 8, padding: '8px 8px 8px 12px', borderRadius: 8, background: 'var(--dark)', color: '#f5f5f5' }}>
      <code className="mono ellipsis" style={{ flex: 1, fontSize: 12.5 }}>
        {texte}
      </code>
      <button className="btn sm ghost" style={{ color: '#f5f5f5' }} onClick={onCopy} aria-label="Copier la commande">
        <Icon name="copy" size={14} /> Copier
      </button>
    </div>
  )
}

function Message({ r }: { r: Resultat }) {
  return (
    <p className="small" style={{ padding: '8px 12px', borderRadius: 8, background: r.ok ? 'var(--ok-soft)' : 'var(--err-soft)', color: r.ok ? 'var(--ok)' : 'var(--err)' }}>
      {r.message}
    </p>
  )
}
