// Connecteur Claude Code : AutoBuild ouvre le terminal du système avec la commande officielle
// (installation, puis `claude` pour se connecter dans le navigateur). L'installation et la connexion se font
// dans le Claude Code officiel : AutoBuild ne voit passer aucun identifiant.

import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

/** Commande d'installation officielle (https://code.claude.com/docs/en/setup). */
export function installCommand(platform: NodeJS.Platform = process.platform): string {
  return platform === 'win32' ? 'irm https://claude.ai/install.ps1 | iex' : 'curl -fsSL https://claude.ai/install.sh | bash'
}

/** Commande lancée pour la connexion : Claude Code propose de se connecter au premier lancement. */
export function loginCommand(cliPath: string | undefined, platform: NodeJS.Platform = process.platform): string {
  if (!cliPath) return 'claude'
  if (platform === 'win32') return `& "${cliPath.replace(/"/g, '`"')}"`
  return `'${cliPath.replace(/'/g, `'\\''`)}'`
}

/** Échappe une chaîne pour un littéral AppleScript. */
export function appleScriptString(s: string): string {
  return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

function detached(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const child = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: false })
      child.once('error', reject)
      child.once('spawn', () => {
        child.unref()
        resolve()
      })
    } catch (err) {
      reject(err as Error)
    }
  })
}

export interface TerminalResult {
  ok: boolean
  commande: string
  message: string
}

/** Ouvre une fenêtre de terminal qui lance l'installation, ou Claude Code pour la connexion. */
export async function openTerminal(action: 'installer' | 'connecter', cliPath?: string, platform: NodeJS.Platform = process.platform): Promise<TerminalResult> {
  const commande = action === 'installer' ? installCommand(platform) : loginCommand(cliPath, platform)
  const apres =
    action === 'installer'
      ? 'Une fois l’installation terminée, revenez dans AutoBuild : la détection est automatique.'
      : 'Choisissez de vous connecter avec votre abonnement Claude et validez dans le navigateur. Si Claude Code s’ouvre sans rien demander, tapez /login (ou /status pour voir le compte connecté).'
  try {
    if (platform === 'darwin') {
      await detached('osascript', ['-e', 'tell application "Terminal"', '-e', 'activate', '-e', `do script ${appleScriptString(commande)}`, '-e', 'end tell'])
    } else if (platform === 'win32') {
      await detached('powershell.exe', ['-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', commande])
    } else {
      const shellCmd = `${commande}; exec bash`
      const term = ['x-terminal-emulator', 'gnome-terminal', 'konsole', 'xterm'].find((t) => ['/usr/bin', '/usr/local/bin', '/bin'].some((d) => existsSync(`${d}/${t}`)))
      if (!term) throw new Error('aucun terminal trouvé')
      await detached(term, term === 'gnome-terminal' ? ['--', 'bash', '-lc', shellCmd] : ['-e', 'bash', '-lc', shellCmd])
    }
    return { ok: true, commande, message: `Terminal ouvert. ${apres}` }
  } catch (err) {
    return { ok: false, commande, message: `Le terminal n’a pas pu être ouvert (${(err as Error).message}) : ouvrez-le vous-même et collez la commande.` }
  }
}
