import { describe, expect, it } from 'vitest'
import { type GithubRelease, compareVersions, pickUpdate, releaseHighlights, updateAssetName } from './update'

const rel = (tag: string, assets: string[], published = '2026-12-15T10:00:00Z', draft = false): GithubRelease => ({
  tag_name: tag,
  name: tag,
  draft,
  body: null,
  html_url: `https://github.com/x/y/releases/tag/${tag}`,
  published_at: published,
  assets: assets.map((name) => ({ name, browser_download_url: `https://example.test/${name}`, size: 10 }))
})

describe('mises à jour', () => {
  it('compare les versions sans tenir compte du suffixe de test', () => {
    expect(compareVersions('v0.4.1-test.15', '0.4.0')).toBeGreaterThan(0)
    expect(compareVersions('0.10.0', '0.9.9')).toBeGreaterThan(0)
    expect(compareVersions('v0.4.0-test.14', '0.4.0')).toBe(0)
  })

  it('nomme le fichier de mise à jour de chaque système', () => {
    expect(updateAssetName('win32', 'x64', '0.5.0')).toBe('AutoBuild-Setup-0.5.0.exe')
    expect(updateAssetName('darwin', 'arm64', '0.5.0')).toBe('AutoBuild-0.5.0-arm64-mac.zip')
    expect(updateAssetName('darwin', 'x64', '0.5.0')).toBe('AutoBuild-0.5.0-x64-mac.zip')
    expect(updateAssetName('linux', 'x64', '0.5.0')).toBeUndefined()
  })

  it('choisit la version la plus récente disponible pour ce système', () => {
    const releases = [
      rel('v0.4.0-test.14', ['AutoBuild-Setup-0.4.0.exe']),
      rel('v0.5.0-test.16', ['AutoBuild-Setup-0.5.0.exe', 'AutoBuild-0.5.0-arm64-mac.zip']),
      rel('v0.6.0-test.17', ['AutoBuild-Setup-0.6.0.exe'], '2026-12-16T10:00:00Z', true),
      rel('v0.5.1-test.18', ['AutoBuild-0.5.1-arm64-mac.zip'])
    ]
    expect(pickUpdate(releases, '0.4.0', 'win32', 'x64')?.version).toBe('0.5.0')
    expect(pickUpdate(releases, '0.4.0', 'darwin', 'arm64')?.version).toBe('0.5.1')
    expect(pickUpdate(releases, '0.5.1', 'darwin', 'arm64')).toBeUndefined()
    expect(pickUpdate(releases, '0.4.0', 'darwin', 'x64')).toBeUndefined()
  })

  it('à version égale, prend la publication la plus récente', () => {
    const releases = [rel('v0.5.0-test.16', ['AutoBuild-Setup-0.5.0.exe'], '2026-12-15T10:00:00Z'), rel('v0.5.0-test.19', ['AutoBuild-Setup-0.5.0.exe'], '2026-12-17T10:00:00Z')]
    expect(pickUpdate(releases, '0.4.0', 'win32', 'x64')?.release.tag_name).toBe('v0.5.0-test.19')
  })

  it('extrait les nouveautés des notes de version', () => {
    expect(releaseHighlights('## AutoBuild\n\n### Nouveautés de la version 0.5\n\n- Mises à jour.\n\n### Essayer\n\n1. …')).toBe('- Mises à jour.')
  })
})
