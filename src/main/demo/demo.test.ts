// Mode démo de bout en bout, avec un faux exécutable `claude` (aucun appel réseau) :
//  1. « direct » : conversation rejouée à ×1 imposé, brief rempli par « Claude Code », maquette codée par l'agent,
//     journal en direct, compilation réelle du template, enregistrement pour la rediffusion ;
//  2. « rediffusion » ×20 : tout est rejoué depuis l'enregistrement, sans appel à Claude.
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { progress } from '@shared/brief/schema'
import type { SessionState } from '@shared/types'
import { defaultSettings } from '../settings-defaults'
import { Session } from '../session'
import { Store } from '../store'

const root = join(__dirname, '..', '..', '..')
const templateReady = existsSync(join(root, 'templates/socle/node_modules/typescript'))
const tmp = mkdtempSync(join(tmpdir(), 'demo-test-'))
const calls = join(tmp, 'appels.jsonl')

/** Scénario court (20 répliques en ~8 s) tiré du scénario Brenvale, pour que le test reste rapide. */
function miniScenario(): string {
  const dir = join(tmp, 'scenarios', 'mini-extranet')
  mkdirSync(dir, { recursive: true })
  cpSync(join(root, 'scenarios/brenvale-extranet/site'), join(dir, 'site'), { recursive: true })
  const sc = JSON.parse(readFileSync(join(root, 'scenarios/brenvale-extranet/scenario.json'), 'utf8'))
  const n = 20
  sc.id = 'mini-extranet'
  sc.segments = sc.segments.slice(0, n).map((s: { t: number }, i: number) => ({ ...s, t: i * 0.4, d: 0.3 }))
  sc.briefPatches = sc.briefPatches.filter((p: { apresSegment: number }) => p.apresSegment <= n)
  writeFileSync(join(dir, 'scenario.json'), JSON.stringify(sc))
  return join(dir, 'scenario.json')
}

/** Faux Claude Code : brief à partir des patchs du scénario (selon les répliques reçues), agent qui écrit une page. */
function fakeClaude(scenarioFile: string): string {
  const p = join(tmp, 'claude')
  writeFileSync(
    p,
    `#!/usr/bin/env node
const fs = require('node:fs')
const args = process.argv.slice(2)
let input = ''
process.stdin.on('data', (d) => (input += d))
process.stdin.on('end', () => {
  const kind = args.includes('--json-schema') ? 'brief' : 'agent'
  fs.appendFileSync(${JSON.stringify(calls)}, JSON.stringify({ kind, args }) + '\\n')
  if (kind === 'brief') {
    const sc = JSON.parse(fs.readFileSync(${JSON.stringify(scenarioFile)}, 'utf8'))
    const ids = [...input.matchAll(/\\bS(\\d+)\\b/g)].map((m) => Number(m[1]))
    const reached = ids.length ? Math.max(...ids) : 0
    const out = { nouveauxChamps: [], updates: [], typeProjet: '', typeProjetPreuve: null, resume: '' }
    for (const p of sc.briefPatches) {
      if (p.apresSegment > reached) continue
      out.nouveauxChamps.push(...p.patch.nouveauxChamps)
      out.updates.push(...p.patch.updates)
      if (p.patch.typeProjet) { out.typeProjet = p.patch.typeProjet; out.typeProjetPreuve = p.patch.typeProjetPreuve }
      if (p.patch.resume) out.resume = p.patch.resume
    }
    console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: '', structured_output: out }))
    return
  }
  const file = process.cwd() + '/src/pages/custom/EspaceClient.tsx'
  const code = 'export function EspaceClient() {\\n  return <div>Espace client Brenvale</div>\\n}\\n'
  fs.mkdirSync(process.cwd() + '/src/pages/custom', { recursive: true })
  fs.writeFileSync(file, code)
  const say = (m) => console.log(JSON.stringify(m))
  say({ type: 'system', subtype: 'init' })
  say({ type: 'assistant', message: { content: [{ type: 'text', text: 'Je lis le brief et le CLAUDE.md du template.' }] } })
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: process.cwd() + '/CLAUDE.md' } }] } })
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: file, content: code } }] } })
  say({ type: 'result', subtype: 'success', is_error: false, result: 'Espace client ajouté' })
})
`
  )
  chmodSync(p, 0o755)
  return p
}

async function until(session: Session, pred: (s: SessionState) => boolean, ms: number): Promise<void> {
  const end = Date.now() + ms
  while (!pred(session.state)) {
    if (Date.now() > end) throw new Error(`délai dépassé (phase ${session.state.phase})`)
    await new Promise((r) => setTimeout(r, 200))
  }
}

describe.skipIf(!templateReady || process.platform === 'win32')('Mode démo (faux Claude Code)', () => {
  const scenarioFile = miniScenario()
  const settings = defaultSettings()
  settings.claude = { mode: 'claude-code', cliPath: fakeClaude(scenarioFile) }
  settings.workspacesDir = join(tmp, 'maquettes')
  settings.briefIntervalSec = 4
  settings.generation = { agentEnabled: true, maxAgentMinutes: 2 }
  const dataDir = join(tmp, 'data')
  const store = new Store(dataDir)
  const session = new Session({ settings: () => settings, keys: () => ({}), store, templatesRoot: join(root, 'templates'), scenariosRoot: join(tmp, 'scenarios'), dataDir, onState: () => {} })
  afterAll(() => session.dispose())

  let direct: SessionState

  it('direct : Claude remplit le brief et code la maquette, à ×1 imposé, et la démo est enregistrée', async () => {
    const rdv = session.createDemoRdv('mini-extranet')
    await session.prepareRdv(rdv.id)
    await session.open(rdv.id, { speed: 10 })
    session.setDemoOptions('direct', 20)
    expect(session.state.simulation).toMatchObject({ mode: 'direct', speed: 1 })
    await session.startListening()
    // La démo se termine d'elle-même : fin de la conversation, étape de Claude, finition, vérification.
    await until(session, (s) => s.phase === 'termine', 200_000)
    direct = structuredClone(session.state)

    const kinds = readFileSync(calls, 'utf8').trim().split('\n').map((l) => JSON.parse(l).kind)
    expect(kinds).toContain('brief')
    expect(kinds).toContain('agent')
    expect(direct.brief.typeProjet).toBe('extranet')
    expect(direct.briefStatus.provider).toMatch(/Claude Code/)

    const j = direct.journal
    expect(j.some((e) => e.type === 'brief' && e.texte.startsWith('Noté :'))).toBe(true)
    expect(j.some((e) => e.type === 'pensee' && e.texte.includes('Je lis le brief'))).toBe(true)
    expect(j.some((e) => e.type === 'lecture' && e.texte.includes('CLAUDE.md'))).toBe(true)
    expect(j.find((e) => e.type === 'ecriture')?.detail).toContain('Espace client Brenvale')
    expect(j.some((e) => e.type === 'compilation' && e.texte === 'La maquette compile')).toBe(true)
    expect(j.some((e) => e.type === 'version')).toBe(true)

    expect(direct.generation.steps.some((s) => s.kind !== 'socle' && s.kind !== 'verification' && s.status === 'ok')).toBe(true)
    expect(existsSync(join(direct.generation.workspace!, 'src/pages/custom/EspaceClient.tsx'))).toBe(true)
    expect(store.rdv(rdv.id)).toMatchObject({ statut: 'termine', demoMode: 'direct' })

    const recs = session.listRediffusions('mini-extranet')
    expect(recs).toHaveLength(1)
    expect(recs[0].etapesIa).toBeGreaterThanOrEqual(1)
    expect(recs[0].pctBrief).toBe(progress(direct.brief).pct)
  })

  it('rediffusion ×20 : conversation, brief, journal et maquette rejoués sans appel à Claude', async () => {
    await session.close()
    const rec = session.listRediffusions('mini-extranet')[0]
    const rdv = session.createDemoRdv('mini-extranet')
    await session.prepareRdv(rdv.id)
    await session.open(rdv.id)
    expect(session.state.simulation?.mode).toBe('rediffusion')
    session.setDemoOptions('rediffusion', 20, rec.id)
    // La préparation a pu analyser le faux site avec Claude ; la rediffusion, elle, ne l'appelle plus.
    const before = readFileSync(calls, 'utf8').trim().split('\n').length
    const t0 = Date.now()
    await session.startListening()
    await until(session, (s) => s.phase === 'termine', 60_000)
    const s = session.state
    // Bien plus rapide que le direct, et aucun nouvel appel à Claude Code.
    expect(Date.now() - t0).toBeLessThan(rec.dureeMs / 4 + 5000)
    expect(readFileSync(calls, 'utf8').trim().split('\n').length).toBe(before)

    expect(s.transcript.map((x) => x.text)).toEqual(direct.transcript.map((x) => x.text))
    expect(progress(s.brief).pct).toBe(progress(direct.brief).pct)
    expect(s.journal.filter((e) => e.type === 'ecriture').map((e) => e.texte)).toEqual(direct.journal.filter((e) => e.type === 'ecriture').map((e) => e.texte))
    expect(s.generation.versions.map((v) => v.label)).toEqual(direct.generation.versions.map((v) => v.label))
    // La maquette de la rediffusion est passée par les versions de Claude.
    expect(existsSync(join(s.generation.workspace!, 'src/pages/custom/EspaceClient.tsx'))).toBe(true)
    expect(store.rdv(rdv.id)).toMatchObject({ statut: 'termine', demoMode: 'rediffusion', rediffusionId: rec.id })
  })
})
