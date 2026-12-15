// Mises à jour automatiques depuis les releases GitHub du dépôt.
//
// 1. Recherche au démarrage puis toutes les 4 heures (API publique de GitHub, sans jeton).
// 2. Dès qu'une version plus récente existe, son installeur est téléchargé en arrière-plan
//    (dossier « mises-a-jour » des données de l'application), taille et empreinte SHA-256 vérifiées.
// 3. L'interface affiche « Mise à jour disponible » ; au clic, AutoBuild se ferme, s'installe et redémarre.
//
// Sans certificat Apple, le mécanisme standard de macOS (Squirrel, utilisé par electron-updater) refuse
// d'installer : sur Mac, le .zip est donc décompressé puis l'application est remplacée par un petit script
// qui attend la fermeture d'AutoBuild. Sur Windows, l'installeur NSIS est lancé en mode silencieux.

import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { accessSync, constants, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'
import { app, net, shell } from 'electron'
import { type GithubRelease, type UpdateChoice, pickUpdate, releaseHighlights } from '@shared/update'
import type { UpdateState } from '@shared/types'

const DEPOT = 'pilouleon/AutoBuild-conf'
const INTERVALLE = 4 * 3600_000
const execFileP = promisify(execFile)

export class Updater {
  state: UpdateState
  private choice?: UpdateChoice
  private file?: string
  private busy = false
  private readonly dir = join(app.getPath('userData'), 'mises-a-jour')
  /** Réglages de test (développement) : source des releases, système simulé. */
  private readonly feed = process.env.AUTOBUILD_UPDATE_URL ?? `https://api.github.com/repos/${DEPOT}/releases?per_page=20`
  private readonly platform = process.env.AUTOBUILD_UPDATE_PLATFORM ?? process.platform
  private readonly actif = app.isPackaged || !!process.env.AUTOBUILD_UPDATE_URL

  constructor(
    private readonly notify: (s: UpdateState) => void,
    /** Faux pendant un rendez-vous : l'installation ferme l'application. */
    private readonly canInstall: () => boolean
  ) {
    this.state = { etat: this.actif ? 'inactif' : 'indisponible', versionActuelle: app.getVersion() }
  }

  start(): void {
    if (!this.actif) return
    setTimeout(() => void this.check(), 15_000)
    setInterval(() => void this.check(), INTERVALLE).unref()
  }

  private set(patch: Partial<UpdateState>): void {
    this.state = { ...this.state, ...patch }
    this.notify(this.state)
  }

  async check(): Promise<UpdateState> {
    if (!this.actif) return this.state
    if (this.busy || this.state.etat === 'prete' || this.state.etat === 'installation') return this.state
    this.busy = true
    this.set({ etat: 'recherche', erreur: undefined })
    try {
      const res = await net.fetch(this.feed, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'AutoBuild-mises-a-jour' } })
      if (!res.ok) throw new Error(`GitHub a répondu ${res.status}`)
      const releases = (await res.json()) as GithubRelease[]
      const choice = pickUpdate(releases, app.getVersion(), this.platform, process.arch)
      if (!choice) {
        this.set({ etat: 'a-jour', verifieLe: Date.now(), version: undefined, progression: undefined })
        return this.state
      }
      this.choice = choice
      this.set({ etat: 'telechargement', version: choice.version, notes: releaseHighlights(choice.release.body), url: choice.release.html_url, progression: 0, verifieLe: Date.now() })
      this.file = await this.download(choice)
      this.set({ etat: 'prete', progression: 100 })
    } catch (err) {
      this.set({ etat: 'erreur', erreur: (err as Error).message, verifieLe: Date.now() })
    } finally {
      this.busy = false
    }
    return this.state
  }

  /** Télécharge l'installeur (ou réutilise celui déjà téléchargé) et vérifie sa taille et son empreinte. */
  private async download({ asset }: UpdateChoice): Promise<string> {
    mkdirSync(this.dir, { recursive: true })
    const file = join(this.dir, asset.name)
    const attendu = asset.digest?.startsWith('sha256:') ? asset.digest.slice(7).toLowerCase() : undefined
    if (existsSync(file) && statSync(file).size === asset.size && (!attendu || sha256(file) === attendu)) return file
    // Les installeurs d'autres versions ne servent plus.
    for (const f of readdirSync(this.dir)) if (f !== asset.name) rmSync(join(this.dir, f), { recursive: true, force: true })
    const res = await net.fetch(asset.browser_download_url, { headers: { 'User-Agent': 'AutoBuild-mises-a-jour' } })
    if (!res.ok || !res.body) throw new Error(`Téléchargement impossible (${res.status})`)
    const part = `${file}.part`
    const hash = createHash('sha256')
    let recu = 0
    let dernier = 0
    const suivi = new Transform({
      transform: (chunk: Buffer, _enc, cb) => {
        recu += chunk.length
        hash.update(chunk)
        const pct = Math.min(99, Math.floor((recu / asset.size) * 100))
        if (pct !== dernier) {
          dernier = pct
          this.set({ progression: pct })
        }
        cb(null, chunk)
      }
    })
    await pipeline(Readable.fromWeb(res.body as never), suivi, createWriteStream(part))
    if (recu !== asset.size) throw new Error('Téléchargement incomplet')
    if (attendu && hash.digest('hex') !== attendu) throw new Error('Fichier téléchargé corrompu (empreinte différente)')
    renameSync(part, file)
    return file
  }

  /** Ferme AutoBuild, installe la nouvelle version et la relance. */
  async install(): Promise<void> {
    if (this.state.etat !== 'prete' || !this.file || !this.choice) throw new Error('Aucune mise à jour prête')
    if (!this.canInstall()) throw new Error('Terminez le rendez-vous en cours avant d’installer la mise à jour.')
    const previous = this.state
    this.set({ etat: 'installation' })
    try {
      if (this.platform === 'win32') {
        // Installeur NSIS d'electron-builder : silencieux, même dossier, relance l'application à la fin.
        spawn(this.file, ['/S', '--updated', '--force-run'], { detached: true, stdio: 'ignore' }).unref()
      } else if (this.platform === 'darwin') {
        await this.installMac(this.file)
      } else throw new Error('Système non pris en charge')
      setTimeout(() => app.quit(), 300)
    } catch (err) {
      this.state = previous
      this.set({ erreur: (err as Error).message })
      throw err
    }
  }

  private async installMac(zip: string): Promise<void> {
    const appPath = dirname(dirname(dirname(process.execPath)))
    const manuel = () => {
      void shell.openExternal(this.choice!.release.html_url)
      return new Error('AutoBuild ne peut pas se remplacer lui-même ici : installez la nouvelle version depuis la page qui vient de s’ouvrir (glissez-la dans Applications).')
    }
    // Lancé depuis l'image disque, ou isolé par macOS (« App Translocation ») : remplacement impossible.
    if (!appPath.endsWith('.app') || appPath.startsWith('/Volumes/') || appPath.includes('/AppTranslocation/')) throw manuel()
    try {
      accessSync(dirname(appPath), constants.W_OK)
      accessSync(appPath, constants.W_OK)
    } catch {
      throw manuel()
    }
    const extrait = join(this.dir, 'extrait')
    rmSync(extrait, { recursive: true, force: true })
    mkdirSync(extrait, { recursive: true })
    await execFileP('/usr/bin/ditto', ['-x', '-k', zip, extrait])
    const nouvelle = readdirSync(extrait).find((f) => f.endsWith('.app'))
    if (!nouvelle) throw new Error('Archive de mise à jour invalide')
    const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`
    const APP = q(appPath)
    const OLD = q(`${appPath}.ancienne`)
    const script = join(this.dir, 'installer.sh')
    writeFileSync(
      script,
      [
        '#!/bin/sh',
        `while kill -0 ${process.pid} 2>/dev/null; do sleep 0.5; done`,
        `rm -rf ${OLD}`,
        `if mv ${APP} ${OLD} && /usr/bin/ditto ${q(join(extrait, nouvelle))} ${APP}; then`,
        `  rm -rf ${OLD}`,
        `  /usr/bin/xattr -cr ${APP} 2>/dev/null`,
        'else',
        `  rm -rf ${APP}; mv ${OLD} ${APP}`,
        'fi',
        `rm -rf ${q(extrait)}`,
        `/usr/bin/open ${APP}`,
        ''
      ].join('\n'),
      { mode: 0o755 }
    )
    spawn('/bin/sh', [script], { detached: true, stdio: 'ignore' }).unref()
  }
}

function sha256(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}
