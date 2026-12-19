import { describe, expect, it } from 'vitest'
import { appleScriptString, installCommand, loginCommand } from './connect'

describe('connecteur Claude Code', () => {
  it('propose la commande d’installation officielle selon le système', () => {
    expect(installCommand('darwin')).toBe('curl -fsSL https://claude.ai/install.sh | bash')
    expect(installCommand('linux')).toBe('curl -fsSL https://claude.ai/install.sh | bash')
    expect(installCommand('win32')).toBe('irm https://claude.ai/install.ps1 | iex')
  })

  it('lance Claude Code détecté pour la connexion, chemins avec espaces compris', () => {
    expect(loginCommand(undefined, 'darwin')).toBe('claude')
    expect(loginCommand('/Users/léa martin/.local/bin/claude', 'darwin')).toBe("'/Users/léa martin/.local/bin/claude'")
    expect(loginCommand("/opt/l'app/claude", 'linux')).toBe("'/opt/l'\\''app/claude'")
    expect(loginCommand('C:\\Users\\Léa Martin\\.local\\bin\\claude.exe', 'win32')).toBe('& "C:\\Users\\Léa Martin\\.local\\bin\\claude.exe"')
  })

  it('échappe la commande pour AppleScript (Terminal sur macOS)', () => {
    expect(appleScriptString(`'/a b/claude'`)).toBe(`"'/a b/claude'"`)
    expect(appleScriptString('say "x" \\ y')).toBe('"say \\"x\\" \\\\ y"')
  })
})
