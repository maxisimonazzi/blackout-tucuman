import {
  bestKey,
  key,
  labels,
  recordKey,
  scenario,
  starsKey,
  validDivision,
  validHandoff,
  validRun,
  validSlot,
  type Run,
  type Saved,
} from '../campaign'
import { episodes, type Difficulty } from '../content'
import { storageRead, writeProgress } from './storage'
import { importKey, revision } from './guard'

type Reader = (value: string) => string | undefined
type Progress = Record<string, string>
export const MAX_ARCHIVE = 4 * 1024 * 1024
const json = (value: string): unknown => JSON.parse(value)
const shape = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const keep =
  (check: (value: string) => boolean): Reader =>
  (s) =>
    check(s) ? s : undefined
const count = (max: number) => keep((s) => /^\d{1,3}$/.test(s) && Number(s) <= max)
function validSaved(s: unknown, index: number): s is Saved {
  if (!validSlot(s, index)) return false
  const state = scenario(s.run).engine.load(s.raw)
  return (
    !!state &&
    !state.finished &&
    s.readId <= state.messages.length &&
    (s.radioRead ?? 0) <= state.messages.length
  )
}

// Solo progreso, nunca preferencias del dispositivo, datos de otro sitio o claves arbitrarias.
const schema = new Map<string, Reader>()
schema.set(
  'recent',
  keep((s) => validRun(json(s))),
)
schema.set(
  'campaign.settings',
  keep((s) => validDivision(json(s))),
)
for (const [chapter, ep] of episodes.entries()) {
  schema.set(key(chapter), (s) => {
    const saved = json(s)
    if (!validSaved(saved, chapter)) return
    // La identidad de pestaña pertenece al navegador. También se descarta al leer copias antiguas.
    const { run, raw, readId, radioRead } = saved
    return JSON.stringify({ run, raw, readId, radioRead })
  })
  schema.set(
    recordKey(chapter),
    keep((s) => validHandoff(json(s), chapter)),
  )
  schema.set(starsKey(chapter), count(3))
  if (!chapter) {
    const original: Run = { chapter, difficulty: 'normal', advanced: false, classic: true, seed: 1 }
    schema.set(
      ep.city.id + '.' + ep.story.id,
      keep((raw) => validSaved({ run: original, raw, readId: 0 }, 0)),
    )
    schema.set(bestKey(original), count(100))
  }
  for (const difficulty of Object.keys(labels) as Difficulty[])
    for (const advanced of [false, true]) {
      const run = { chapter, difficulty, advanced }
      schema.set(starsKey(chapter, run), count(3))
      schema.set(bestKey(run), count(100))
    }
}

function snapshot(): Progress {
  const result: Progress = {}
  for (const k of schema.keys()) {
    const s = storageRead(k, { strict: true })
    if (s !== null) result[k] = s
  }
  return result
}
function inspect(input: unknown) {
  if (!shape(input) || !Object.keys(input).length) throw Error('No hay avance en esta copia.')
  const entries: Progress = {}
  for (const [name, value] of Object.entries(input)) {
    const entry = typeof value === 'string' ? schema.get(name)?.(value) : undefined
    if (entry === undefined) throw Error('La copia tiene datos dañados o de otra versión.')
    entries[name] = entry
  }
  const active = episodes.filter(
    (ep, i) => entries[key(i)] || (!i && entries[ep.city.id + '.' + ep.story.id]),
  ).length
  const done = episodes.filter((_, i) => entries[recordKey(i)]).length
  if (!active && !done && !Object.keys(entries).some((k) => /^(best|stars)\./.test(k)))
    throw Error('Todavía no hay guardias para exportar.')
  return { active, done, entries }
}
export function exportCampaign() {
  const { entries } = inspect(snapshot())
  const raw = JSON.stringify({ format: 'blackout.campaign', version: 1, entries })
  if (new Blob([raw]).size > MAX_ARCHIVE) throw Error('La campaña supera los 4 MB admitidos.')
  return raw
}
function readArchive(raw: string) {
  try {
    if (raw.length > MAX_ARCHIVE || new Blob([raw]).size > MAX_ARCHIVE) throw Error()
    const data = json(raw)
    if (!shape(data) || data.format !== 'blackout.campaign' || data.version !== 1) throw Error()
    return inspect(data.entries)
  } catch {
    throw Error('Copia inválida o incompatible con esta edición. No se cambió el progreso.')
  }
}

export function previewImport(raw: string) {
  const { entries, active, done } = readArchive(raw)
  const before = snapshot()
  const imported = storageRead(importKey, { strict: true })
  const keys = [...schema.keys()]
  return {
    active,
    done,
    hasCurrent: Object.keys(before).some((k) => k !== 'recent' && k !== 'campaign.settings'),
    restore() {
      const current = snapshot()
      if (storageRead(importKey, { strict: true }) !== imported || keys.some((k) => before[k] !== current[k]))
        throw Error('La campaña cambió en otra pestaña. Volvé a abrir la copia.')
      const changed = keys.filter((k) => before[k] !== entries[k])
      // Liberar espacio antes de agregar turnos grandes sin borrar los que ya coinciden.
      const growth = (k: string) => (entries[k]?.length ?? 0) - (before[k]?.length ?? 0)
      changed.sort((a, b) => growth(a) - growth(b))
      const changes = new Map<string, string | null>(changed.map((k) => [k, entries[k] ?? null]))
      changes.set(importKey, revision())
      writeProgress(changes)
    },
  }
}
