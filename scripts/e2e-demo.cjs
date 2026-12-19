// Test de bout en bout du connecteur Claude Code et du mode démo, dans l'application Electron, avec captures.
// Un faux exécutable `claude` remplace Claude Code (aucun appel réseau) : il remplit le brief à partir des patchs du
// scénario et « code » la maquette en écrivant une vraie page React (compilée par le garde-fou, affichée dans la preview).
// Parcours : connecteur (non installé → installé → connexion vérifiée) → liste des démos → démo « Claude code en
// direct » (×1 imposé) → fin automatique → rediffusion ×20 de l'enregistrement.
// Usage : npm run build && xvfb-run -a node scripts/e2e-demo.cjs [dossier-captures]
const { _electron } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')

const out = path.resolve(process.argv[2] || 'captures-demo')
fs.mkdirSync(out, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let n = 0
const shot = async (page, name) => {
  const file = path.join(out, `${String(++n).padStart(2, '0')}-${name}.png`)
  await page.screenshot({ path: file })
  console.log('capture', path.basename(file))
}

const root = path.resolve(__dirname, '..')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'autobuild-e2e-demo-'))

// Scénario raccourci (~35 s de conversation) : le brief tourne plusieurs fois et Claude code pendant la conversation.
function miniScenario() {
  const dir = path.join(tmp, 'scenarios', 'brenvale-court')
  fs.mkdirSync(dir, { recursive: true })
  fs.cpSync(path.join(root, 'scenarios/brenvale-extranet/site'), path.join(dir, 'site'), { recursive: true })
  const sc = JSON.parse(fs.readFileSync(path.join(root, 'scenarios/brenvale-extranet/scenario.json'), 'utf8'))
  const N = 28
  sc.id = 'brenvale-court'
  sc.titre = 'Brenvale — extranet clients (version courte pour le test)'
  sc.segments = sc.segments.slice(0, N).map((s, i) => ({ ...s, t: i * 1.2, d: 1 }))
  sc.briefPatches = sc.briefPatches.filter((p) => p.apresSegment <= N)
  fs.writeFileSync(path.join(dir, 'scenario.json'), JSON.stringify(sc, null, 2))
  return path.join(dir, 'scenario.json')
}

function fakeClaude(scenarioFile) {
  const p = path.join(tmp, 'claude')
  fs.writeFileSync(
    p,
    `#!/usr/bin/env node
const fs = require('node:fs')
const args = process.argv.slice(2)
if (args.includes('--version')) { console.log('2.1.211 (Claude Code)'); process.exit(0) }
let input = ''
process.stdin.on('data', (d) => (input += d))
process.stdin.on('end', async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const say = (m) => console.log(JSON.stringify(m))
  if (args.includes('--json-schema')) {
    const schema = JSON.parse(args[args.indexOf('--json-schema') + 1])
    if (!schema.properties || !schema.properties.updates) {
      // Test de connexion ou analyse du site : réponse minimale valide.
      const out = {}
      for (const [k, v] of Object.entries(schema.properties || {})) out[k] = v.type === 'array' ? [] : v.type === 'string' ? (k === 'reponse' ? 'OK' : '') : null
      say({ type: 'result', subtype: 'success', is_error: false, result: '', structured_output: out })
      return
    }
    await sleep(1500)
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
    say({ type: 'result', subtype: 'success', is_error: false, result: '', structured_output: out })
    return
  }
  const cwd = process.cwd()
  const finition = input.includes('finition') || input.includes('Fin du rendez-vous')
  say({ type: 'system', subtype: 'init' })
  say({ type: 'assistant', message: { content: [{ type: 'text', text: finition ? 'Dernière passe : je relis les pages et j’ajoute l’alerte sur les factures en retard.' : 'Je lis le brief : un extranet pour les clients installateurs, avec le suivi des commandes, les factures et le stock par dépôt.' }] } })
  await sleep(1200)
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: cwd + '/CLAUDE.md' } }] } })
  await sleep(1000)
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: cwd + '/src/mockup/brief.json' } }] } })
  await sleep(1000)
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Grep', input: { pattern: 'navigation', path: cwd + '/src' } }] } })
  await sleep(1200)
  const file = cwd + '/src/pages/custom/EspaceClient.tsx'
  const code = [
    "// Accueil de l'espace client : commandes en cours, recommande, factures en retard.",
    'export function EspaceClient() {',
    '  const commandes = [',
    "    { numero: 'C-24811', chantier: 'Résidence Les Tilleuls', statut: 'Expédiée' },",
    "    { numero: 'C-24796', chantier: 'École Jules-Ferry', statut: 'Préparée' }",
    '  ]',
    '  return (',
    '    <div>',
    '      <h1>Mes commandes en cours</h1>',
    '      <ul>{commandes.map((c) => <li key={c.numero}>{c.numero} · {c.chantier} · {c.statut}</li>)}</ul>',
    '    </div>',
    '  )',
    '}',
    ''
  ].join('\\n')
  fs.mkdirSync(cwd + '/src/pages/custom', { recursive: true })
  fs.writeFileSync(file, code)
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: file, content: code } }] } })
  await sleep(1200)
  say({ type: 'assistant', message: { content: [{ type: 'text', text: 'Page « Mes commandes en cours » ajoutée. Je vérifie que la navigation la référence.' }] } })
  await sleep(800)
  say({ type: 'result', subtype: 'success', is_error: false, result: finition ? 'Finition : alerte factures en retard.' : 'Espace client : commandes en cours et recommande.', total_cost_usd: 0 })
})
`
  )
  fs.chmodSync(p, 0o755)
  return p
}

;(async () => {
  const userData = path.join(tmp, 'userdata')
  fs.mkdirSync(userData, { recursive: true })
  const fake = fakeClaude(miniScenario())
  fs.writeFileSync(
    path.join(userData, 'reglages.json'),
    JSON.stringify({
      claude: { mode: 'claude-code', cliPath: path.join(tmp, 'pas-encore-installe', 'claude') },
      briefIntervalSec: 5,
      generation: { agentEnabled: true, maxAgentMinutes: 2 },
      profil: { nom: 'Léa Martin', fonction: 'Commerciale' },
      agence: { nom: 'Agence Démo', mention: 'Maquette de travail, données fictives' },
      workspacesDir: path.join(tmp, 'maquettes')
    })
  )
  const env = { ...process.env, ELECTRON_ENABLE_LOGGING: '1', AUTOBUILD_SCENARIOS: path.join(tmp, 'scenarios') }
  delete env.ANTHROPIC_API_KEY
  delete env.GEMINI_API_KEY
  const app = await _electron.launch({ executablePath: require(path.join(root, 'node_modules', 'electron')), args: ['.', '--no-sandbox', `--user-data-dir=${userData}`], cwd: root, env })
  const win = await app.firstWindow()
  const go = async (hash, sel) => {
    await win.evaluate((h) => (window.location.hash = h), hash)
    await win.waitForSelector(sel, { timeout: 30_000 })
    await wait(500)
  }

  // 1. Connecteur Claude Code : pas encore installé.
  await go('#/parametres/claude-code', 'text=Installer Claude Code')
  await win.waitForSelector('.card .badge:has-text("Non installé")')
  await shot(win, 'connecteur-non-installe')

  // 2. « Installation » : on indique le chemin du faux claude (comme si l'installeur venait de le poser) → détecté.
  await go('#/parametres/ia', 'text=Chemin de « claude »')
  await win.fill('input[placeholder="Détection automatique"]', fake)
  await win.click('.btn.primary:has-text("Enregistrer")')
  await wait(500)
  await go('#/parametres/claude-code', 'text=Installé · à vérifier')
  await shot(win, 'connecteur-installe')

  // 3. Vérification : vrai appel au (faux) Claude Code.
  await win.click('button:has-text("Tester la connexion")')
  await win.waitForSelector('.card .badge:has-text("Connecté")', { timeout: 30_000 })
  await wait(400)
  await shot(win, 'connecteur-connecte')

  // 4. Mode démo : liste des faux rendez-vous.
  await go('#/parametres/demo', 'text=Scénarios')
  await shot(win, 'demo-scenarios')

  // 5. Démo « Claude code en direct ».
  await win.click('.rowlink:has-text("Brenvale") button:has-text("Lancer")')
  await win.waitForFunction(() => {
    const b = document.querySelector('.modal-foot button.rec')
    return b && !b.disabled
  }, null, { timeout: 120_000 })
  await wait(300)
  await shot(win, 'lancement-direct')
  await win.click('.modal-foot button.rec')
  await win.waitForSelector('.demo-live', { timeout: 30_000 })
  await wait(9000)
  await shot(win, 'direct-conversation-et-brief')
  await win.waitForSelector('.jline.ecriture', { timeout: 120_000 })
  await wait(1500)
  await shot(win, 'direct-claude-code')
  await win.waitForSelector('button:has-text("Voir la fiche du rendez-vous")', { timeout: 240_000 })
  await wait(4000)
  await shot(win, 'direct-terminee')

  // 6. Rediffusion ×20 de la démo enregistrée.
  await win.click('button:has-text("Voir la fiche du rendez-vous")')
  await wait(800)
  await go('#/parametres/demo', '.badge:has-text("Rediffusion")')
  await shot(win, 'demo-scenarios-rediffusion')
  await win.click('.rowlink:has-text("Brenvale") button:has-text("Lancer")')
  await win.waitForFunction(() => {
    const b = document.querySelector('.modal-foot button.rec')
    return b && !b.disabled
  }, null, { timeout: 120_000 })
  await win.click('.modal .seg button:has-text("×20")')
  await wait(300)
  await shot(win, 'lancement-rediffusion')
  await win.click('.modal-foot button.rec')
  await win.waitForSelector('.demo-live', { timeout: 30_000 })
  await wait(2500)
  await shot(win, 'rediffusion-en-cours')
  await win.waitForSelector('button:has-text("Voir la fiche du rendez-vous")', { timeout: 120_000 })
  await wait(3000)
  await shot(win, 'rediffusion-terminee')

  await app.close().catch(() => {})
  console.log('OK, captures dans', out)
  process.exit(0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
