// Mises à jour : choix de la version à installer parmi les releases GitHub (fonctions pures, testées).
//
// Les releases sont publiées par le workflow « Tests et installeurs » : tag `v<version>-test.<n>` ou `v<version>`,
// avec les installeurs `AutoBuild-Setup-<version>.exe` (Windows) et `AutoBuild-<version>-<arch>-mac.zip` (Mac,
// utilisé pour la mise à jour ; le .dmg sert à la première installation).

export interface ReleaseAsset {
  name: string
  browser_download_url: string
  size: number
  /** Empreinte fournie par GitHub, de la forme « sha256:<hex> » (absente sur les anciennes releases). */
  digest?: string | null
}

export interface GithubRelease {
  tag_name: string
  name: string | null
  draft: boolean
  body: string | null
  html_url: string
  published_at: string | null
  assets: ReleaseAsset[]
}

export interface UpdateChoice {
  version: string
  release: GithubRelease
  asset: ReleaseAsset
}

/** « v0.4.1-test.15 » → [0, 4, 1]. */
export function parseVersion(s: string): [number, number, number] | undefined {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(s)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined
}

/** < 0 si a est plus ancienne que b, 0 si égales, > 0 si plus récente. */
export function compareVersions(a: string, b: string): number {
  const x = parseVersion(a) ?? [0, 0, 0]
  const y = parseVersion(b) ?? [0, 0, 0]
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]
  return 0
}

/** Nom du fichier de mise à jour pour ce système, ou undefined si le système n'est pas pris en charge. */
export function updateAssetName(platform: string, arch: string, version: string): string | undefined {
  if (platform === 'win32') return `AutoBuild-Setup-${version}.exe`
  if (platform === 'darwin') return `AutoBuild-${version}-${arch === 'arm64' ? 'arm64' : 'x64'}-mac.zip`
  return undefined
}

/** La release la plus récente, plus récente que la version installée et avec un fichier pour ce système. */
export function pickUpdate(releases: GithubRelease[], current: string, platform: string, arch: string): UpdateChoice | undefined {
  let best: UpdateChoice | undefined
  for (const release of releases) {
    if (release.draft) continue
    const v = parseVersion(release.tag_name)
    if (!v) continue
    const version = v.join('.')
    if (compareVersions(version, current) <= 0) continue
    const nom = updateAssetName(platform, arch, version)
    const asset = release.assets.find((a) => a.name === nom)
    if (!asset) continue
    const plusRecente = !best || compareVersions(version, best.version) > 0 || (compareVersions(version, best.version) === 0 && (release.published_at ?? '') > (best.release.published_at ?? ''))
    if (plusRecente) best = { version, release, asset }
  }
  return best
}

/** Partie « Nouveautés » des notes de version, pour l'afficher dans l'application. */
export function releaseHighlights(body: string | null): string | undefined {
  if (!body) return undefined
  const m = /###\s*Nouveautés[^\n]*\n([\s\S]*?)(?=\n###\s|$)/.exec(body)
  return (m ? m[1] : body).trim() || undefined
}
