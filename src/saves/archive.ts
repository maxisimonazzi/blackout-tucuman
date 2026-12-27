import {
  bestKey,
  key,
  labels,
  recordKey,
  scenario,
  starsKey,
  validHandoff,
  validRun,
  type Run,
  type Saved,
} from '../campaign'
import { episodes, type Difficulty } from '../content'
import { storageRead, storageWrite } from '../ui'

type Check = (value: string) => boolean
type Progress = Record<string, string>
export const MAX_ARCHIVE = 4 * 1024 * 1024
const json = (value: string) => JSON.parse(value)
const shape = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
const count =
  (max: number): Check =>
  (s) =>
    /^\d{1,3}$/.test(s) && Number(s) <= max
const id = (n: number) => Number.isSafeInteger(n) && n >= 0
const validSaved = (s: Saved, index: number) => {
  if (
    !s ||
    !validRun(s.run, index) ||
    typeof s.raw !== 'string' ||
    !id(s.readId) ||
    (s.radioRead !== undefined && !id(s.radioRead))
  )
    return false
  const state = scenario(s.run).engine.load(s.raw)
  return (
    !!state &&
    !state.finished &&
    s.readId <= state.messages.length &&
    (s.radioRead ?? 0) <= state.messages.length
  )
}

// Solo progreso, nunca preferencias del dispositivo, datos de otro sitio o claves arbitrarias.
const schema = new Map<string, Check>()
schema.set('recent', (s) => {
  const run = json(s)
  return !!run && validRun(run, run.chapter)
})
schema.set('campaign.settings', (s) => {
  const v = json(s)
  return (
    shape(v) &&
    typeof v.difficulty === 'string' &&
    Object.hasOwn(labels, v.difficulty) &&
    typeof v.advanced === 'boolean'
  )
})
for (const [chapter, ep] of episodes.entries()) {
  schema.set(key(chapter), (s) => validSaved(json(s), chapter))
  schema.set(recordKey(chapter), (s) => validHandoff(json(s), chapter))
  schema.set(starsKey(chapter), count(3))
  const original: Run = { chapter, difficulty: 'normal', advanced: false, classic: true, seed: 1 }
  if (!chapter) {
    schema.set(ep.city.id + '.' + ep.story.id, (raw) => validSaved({ run: original, raw, readId: 0 }, 0))
    schema.set(bestKey(original), count(100))
  }
  for (const difficulty of Object.keys(labels) as Difficulty[])
    for (const advanced of [false, true]) {
      const run = { chapter, difficulty, advanced, seed: 1 }
      schema.set(starsKey(chapter, run), count(3))
      schema.set(bestKey(run), count(100))
    }
}

function snapshot(): Progress {
  const result: Progress = {}
  for (const k of schema.keys()) {
    const s = storageRead(k)
    if (s !== null) result[k] = s
  }
  return result
}
function inspect(entries: Progress) {
  if (!shape(entries) || !Object.keys(entries).length) throw Error('No hay avance en esta copia.')
  for (const [name, value] of Object.entries(entries)) {
    const check = schema.get(name)
    if (!check || typeof value !== 'string' || !check(value))
      throw Error('La copia tiene datos dañados o de otra versión.')
  }
  const active = episodes.filter(
    (ep, i) => entries[key(i)] || (!i && entries[ep.city.id + '.' + ep.story.id]),
  ).length
  const done = episodes.filter((_, i) => entries[recordKey(i)]).length
  if (!active && !done && !Object.keys(entries).some((k) => /^(best|stars)\./.test(k)))
    throw Error('Todavía no hay guardias para exportar.')
  return { active, done }
}
export function exportCampaign() {
  const entries = snapshot()
  inspect(entries)
  const raw = JSON.stringify({ format: 'blackout.campaign', version: 1, entries })
  if (new Blob([raw]).size > MAX_ARCHIVE) throw Error('La campaña supera los 4 MB admitidos.')
  return raw
}
export function previewImport(raw: string) {
  try {
    if (raw.length > MAX_ARCHIVE || new Blob([raw]).size > MAX_ARCHIVE) throw Error()
    const data = json(raw)
    if (data?.format !== 'blackout.campaign' || data.version !== 1) throw Error()
    const summary = inspect(data.entries)
    const before = snapshot()
    return {
      ...summary,
      hasCurrent: Object.keys(before).some((k) => k !== 'recent' && k !== 'campaign.settings'),
      restore: () => {
        if (JSON.stringify(before) !== JSON.stringify(snapshot()))
          throw Error('La campaña cambió en otra pestaña. Volvé a abrir la copia.')
        const changed = [...schema.keys()].filter((k) => before[k] !== data.entries[k])
        // Primero se libera espacio. Si falla una escritura, se restituye la copia previa.
        const clear = () => changed.every((k) => storageWrite(k, null))
        const write = (obj: Progress) => changed.every((k) => obj[k] === undefined || storageWrite(k, obj[k]))
        if (!clear() || !write(data.entries) || !storageWrite('imported', String(Date.now()))) {
          const restored = clear() && write(before)
          throw Error(
            restored
              ? 'No hay espacio o permiso. Se conservó el progreso anterior.'
              : 'El navegador impidió restaurar los datos. Conservá tu copia descargada.',
          )
        }
      },
    }
  } catch {
    throw Error('Copia inválida o incompatible con esta edición. No se cambió el progreso.')
  }
}
