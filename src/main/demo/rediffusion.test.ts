import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyBrief } from '@shared/brief/schema'
import type { GenerationState } from '@shared/types'
import { Recorder, RediffusionStore, Replayer, snapshotsUsed } from './rediffusion'

const gen = (lastGood?: string): GenerationState => ({ status: 'pret', agentOwnsApp: false, steps: [], versions: lastGood ? [{ id: lastGood, label: lastGood, at: 0 }] : [], lastGoodCommit: lastGood, previewUrl: 'http://127.0.0.1:5173', workspace: '/tmp/x' })

describe('rediffusion des démos', () => {
  afterEach(() => vi.useRealTimers())

  it('enregistre les événements horodatés, sans la preview ni les états identiques', () => {
    vi.useFakeTimers()
    const r = new Recorder('sc', Date.now())
    r.segment({ speaker: 'prospect', startMs: 0, endMs: 1000, text: 'Bonjour' })
    vi.advanceTimersByTime(1500)
    r.generation(gen('001-plan-b'))
    r.generation(gen('001-plan-b'))
    r.journal({ type: 'ecriture', texte: 'Écrit src/App.tsx' })
    r.finConversation()
    vi.advanceTimersByTime(500)
    const rec = r.build({ brief: emptyBrief(), generation: gen('002-ok') })
    expect(rec.events.filter((e) => e.k === 'generation')).toHaveLength(2)
    const g = rec.events.find((e) => e.k === 'generation')
    expect(g && g.k === 'generation' && g.g.previewUrl).toBeUndefined()
    expect(rec.info).toMatchObject({ scenarioId: 'sc', conversationMs: 1500, dureeMs: 2000 })
    expect([...snapshotsUsed(rec)].sort()).toEqual(['001-plan-b', '002-ok'])
  })

  it('rejoue à la vitesse choisie, et saute à la fin si on arrête avant', () => {
    vi.useFakeTimers()
    const r = new Recorder('sc', Date.now())
    for (let i = 0; i < 4; i++) {
      r.segment({ speaker: 'prospect', startMs: i * 1000, endMs: i * 1000 + 500, text: `R${i}` })
      vi.advanceTimersByTime(1000)
    }
    const rec = r.build({ brief: emptyBrief(), generation: gen('final') })
    const seen: string[] = []
    let ended = false
    const h = { segment: (s: { text: string }) => seen.push(s.text), brief: () => {}, journal: () => {}, generation: () => {}, log: () => {}, finConversation: () => {}, end: () => (ended = true) }
    const p = new Replayer(rec, 10, h)
    p.start()
    vi.advanceTimersByTime(150)
    expect(seen).toEqual(['R0', 'R1'])
    p.flush()
    expect(seen).toEqual(['R0', 'R1', 'R2', 'R3'])
    vi.advanceTimersByTime(1000)
    expect(seen).toHaveLength(4)
    expect(ended).toBe(true)
  })

  it('garde les 3 enregistrements les plus récents par scénario, avec les instantanés utilisés', () => {
    const root = mkdtempSync(join(tmpdir(), 'rediff-'))
    const snaps = join(root, 'snaps')
    for (const id of ['001-plan-b', '002-base', '003-ok']) {
      mkdirSync(join(snaps, id, 'src'), { recursive: true })
      writeFileSync(join(snaps, id, 'src', 'a.txt'), id)
    }
    const store = new RediffusionStore(join(root, 'store'))
    for (let i = 0; i < 4; i++) {
      const r = new Recorder('sc', Date.UTC(2026, 11, 19, 10, i))
      r.generation(gen('001-plan-b'))
      store.save(r.build({ brief: emptyBrief(), generation: gen('003-ok') }), snaps)
    }
    const list = store.list('sc')
    expect(list).toHaveLength(3)
    expect(list[0].creeLe).toBeGreaterThan(list[2].creeLe)
    expect(store.load(list[0].id).events.length).toBeGreaterThan(0)
    const dir = store.snapshotsDir(list[0].id)
    expect(new Set(readdirSync(dir))).toEqual(new Set(['001-plan-b', '003-ok']))
    expect(store.list('autre')).toEqual([])
  })
})
