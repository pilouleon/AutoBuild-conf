// Rediffusion des démonstrations.
//
// Quand une démo tourne « en direct » (Claude remplit le brief et code la maquette, conversation en temps réel),
// tout ce qui se passe est enregistré avec son horodatage : répliques, brief, journal de Claude, étapes et versions
// de la maquette. Les instantanés de la maquette sont copiés avec l'enregistrement.
// La rediffusion rejoue ensuite ce déroulé de ×1 à ×20, sans aucun appel à l'IA : la preview passe d'une version à
// la suivante au moment où Claude l'avait produite.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Brief } from '@shared/brief/schema'
import { progress } from '@shared/brief/schema'
import type { GenerationState, JournalEntry, LogEntry, RediffusionInfo } from '@shared/types'
import type { RawSegment } from '../transcription/types'

export type RecordingEvent =
  | { t: number; k: 'segment'; seg: RawSegment }
  | { t: number; k: 'brief'; brief: Brief }
  | { t: number; k: 'journal'; e: Omit<JournalEntry, 'at'> }
  | { t: number; k: 'generation'; g: GenerationState }
  | { t: number; k: 'log'; l: Omit<LogEntry, 'at'> }
  | { t: number; k: 'fin-conversation' }

export interface Recording {
  version: 1
  info: RediffusionInfo
  events: RecordingEvent[]
}

/** Nombre d'enregistrements gardés par scénario (les plus récents). */
const KEEP = 3

/** Ce qu'on garde de l'état de génération (la preview et le dossier sont ceux de la rediffusion). */
function cleanGeneration(g: GenerationState): GenerationState {
  const { previewUrl: _p, workspace: _w, ...rest } = g
  return structuredClone(rest) as GenerationState
}

export class Recorder {
  readonly events: RecordingEvent[] = []
  private lastGeneration = ''
  private conversationMs = 0

  constructor(
    private scenarioId: string,
    private t0 = Date.now()
  ) {}

  private t(): number {
    return Date.now() - this.t0
  }

  segment(seg: RawSegment): void {
    this.events.push({ t: this.t(), k: 'segment', seg: { ...seg } })
  }

  brief(brief: Brief): void {
    this.events.push({ t: this.t(), k: 'brief', brief: structuredClone(brief) })
  }

  journal(e: Omit<JournalEntry, 'at'>): void {
    this.events.push({ t: this.t(), k: 'journal', e: { ...e } })
  }

  generation(g: GenerationState): void {
    const clean = cleanGeneration(g)
    const key = JSON.stringify(clean)
    if (key === this.lastGeneration) return
    this.lastGeneration = key
    this.events.push({ t: this.t(), k: 'generation', g: clean })
  }

  log(l: Omit<LogEntry, 'at'>): void {
    this.events.push({ t: this.t(), k: 'log', l: { ...l } })
  }

  finConversation(): void {
    this.conversationMs = this.t()
    this.events.push({ t: this.conversationMs, k: 'fin-conversation' })
  }

  /** Construit l'enregistrement (à la fin de la démo). */
  build(final: { brief: Brief; generation: GenerationState }): Recording {
    this.brief(final.brief)
    this.generation(final.generation)
    const dureeMs = this.t()
    const id = `${this.scenarioId}-${new Date(this.t0).toISOString().replace(/[:.]/g, '-').slice(0, 19)}`
    const g = final.generation
    return {
      version: 1,
      info: {
        id,
        scenarioId: this.scenarioId,
        creeLe: this.t0,
        dureeMs,
        conversationMs: this.conversationMs || dureeMs,
        etapesIa: g.steps.filter((s) => (s.kind === 'structure' || s.kind === 'donnees' || s.kind === 'finition') && s.status === 'ok').length,
        templateName: g.templateName,
        pctBrief: progress(final.brief).pct
      },
      events: this.events
    }
  }
}

/** Instantanés de la maquette utilisés par l'enregistrement (versions affichées pendant la rediffusion). */
export function snapshotsUsed(rec: Recording): Set<string> {
  const ids = new Set<string>()
  for (const e of rec.events) {
    if (e.k !== 'generation') continue
    for (const id of [e.g.lastGoodCommit, e.g.planBCommit, ...e.g.versions.map((v) => v.id)]) if (id) ids.add(id)
  }
  return ids
}

export class RediffusionStore {
  constructor(private root: string) {}

  private dir(id: string): string {
    return join(this.root, id.replace(/[^a-zA-Z0-9-]/g, ''))
  }

  /** Enregistre la démo et les instantanés de sa maquette ; ne garde que les plus récentes par scénario. */
  save(rec: Recording, snapshotsDir?: string): RediffusionInfo {
    const dir = this.dir(rec.info.id)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'enregistrement.json'), JSON.stringify(rec), 'utf8')
    writeFileSync(join(dir, 'info.json'), JSON.stringify(rec.info, null, 2), 'utf8')
    if (snapshotsDir && existsSync(snapshotsDir)) {
      const used = snapshotsUsed(rec)
      for (const id of readdirSync(snapshotsDir)) if (used.has(id)) cpSync(join(snapshotsDir, id), join(dir, 'instantanes', id), { recursive: true })
    }
    for (const old of this.list(rec.info.scenarioId).slice(KEEP)) this.delete(old.id)
    return rec.info
  }

  /** Enregistrements, du plus récent au plus ancien. */
  list(scenarioId?: string): RediffusionInfo[] {
    if (!existsSync(this.root)) return []
    const out: RediffusionInfo[] = []
    for (const d of readdirSync(this.root)) {
      try {
        const info = JSON.parse(readFileSync(join(this.root, d, 'info.json'), 'utf8')) as RediffusionInfo
        if (!scenarioId || info.scenarioId === scenarioId) out.push(info)
      } catch {
        /* dossier incomplet */
      }
    }
    return out.sort((a, b) => b.creeLe - a.creeLe)
  }

  load(id: string): Recording {
    const file = join(this.dir(id), 'enregistrement.json')
    if (!existsSync(file)) throw new Error('Cet enregistrement n’existe plus sur ce poste.')
    return JSON.parse(readFileSync(file, 'utf8')) as Recording
  }

  snapshotsDir(id: string): string {
    return join(this.dir(id), 'instantanes')
  }

  delete(id: string): void {
    rmSync(this.dir(id), { recursive: true, force: true })
  }
}

export interface ReplayHandlers {
  segment: (seg: RawSegment) => void
  brief: (b: Brief) => void
  journal: (e: Omit<JournalEntry, 'at'>) => void
  generation: (g: GenerationState) => void
  log: (l: Omit<LogEntry, 'at'>) => void
  finConversation: () => void
  end: () => void
}

/** Rejoue un enregistrement à la vitesse choisie. */
export class Replayer {
  private timers: ReturnType<typeof setTimeout>[] = []
  private done = false
  /** Événements déjà rejoués (dans l'ordre de l'enregistrement). */
  private next = 0

  constructor(
    private rec: Recording,
    private speed: number,
    private h: ReplayHandlers
  ) {}

  start(): void {
    const speed = Math.max(1, this.speed)
    this.rec.events.forEach((e, i) => this.timers.push(setTimeout(() => this.applyUntil(i), e.t / speed)))
    this.timers.push(setTimeout(() => this.finish(), this.rec.info.dureeMs / speed + 300))
  }

  /** Rejoue tout ce qui reste, sans attendre (rediffusion arrêtée avant la fin). */
  flush(): void {
    this.applyUntil(this.rec.events.length - 1)
  }

  stop(): void {
    this.timers.forEach(clearTimeout)
    this.timers = []
    this.done = true
  }

  private applyUntil(i: number): void {
    while (this.next <= i && this.next < this.rec.events.length) this.apply(this.rec.events[this.next++])
  }

  private apply(e: RecordingEvent): void {
    switch (e.k) {
      case 'segment':
        return this.h.segment(e.seg)
      case 'brief':
        return this.h.brief(e.brief)
      case 'journal':
        return this.h.journal(e.e)
      case 'generation':
        return this.h.generation(e.g)
      case 'log':
        return this.h.log(e.l)
      case 'fin-conversation':
        return this.h.finConversation()
    }
  }

  private finish(): void {
    if (this.done) return
    this.done = true
    this.h.end()
  }
}
