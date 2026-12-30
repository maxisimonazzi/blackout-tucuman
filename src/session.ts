import { computed, shallowRef, ref, onMounted, onUnmounted, watch } from 'vue'
import type { Game, Command } from './core'
import {
  scenario,
  key,
  bestScore,
  readSaved,
  finishRecord,
  saveClosing,
  type Run,
  type HandOff,
  completed,
  bestStars,
} from './campaign'
import { episodes } from './content'
import { mission, starsFor, summerRecord } from './missions'
import { useRhythm } from './rhythm/useRhythm'
import { createSaveGuard } from './saves/guard'
import { soundSystem } from './sound'
import { storageRead, storageWrite } from './saves/storage'

export type Dialog =
  | 'backup'
  | 'help'
  | 'menu'
  | 'reset'
  | 'credits'
  | 'log'
  | 'report'
  | 'atlas'
  | 'list'
  | 'options'
  | 'resources'
  | 'campaign'
  | 'phone'
  | 'grid'
  | 'street'
  | 'crisis'
  | 'family'
  | 'training'
  | 'generation'
  | 'mission'
  | 'finale'
function minuteFromSave(raw: string) {
  try {
    const minute = JSON.parse(raw)?.minute
    return Number.isSafeInteger(minute) && minute >= 0 ? minute : 0
  } catch {
    return 0
  }
}

export function session(run: Run) {
  const { chapter } = run
  const { city, story, engine, forecast, fresh } = scenario(run)
  const saved = readSaved(chapter)
  const readId = ref(saved?.readId ?? 0)
  const saveKey = key(chapter)
  const stored = shallowRef<Game | null>(
    saved && JSON.stringify(saved.run) === JSON.stringify(run) ? engine.load(saved.raw) : null,
  )
  const warning = ref(
    saved && !stored.value
      ? 'Hay una guardia guardada con otra configuración. Confirmá si querés reemplazarla.'
      : '',
  )
  const game = shallowRef(fresh())
  const hasSave = ref(!!saved)
  const savedMinute = stored.value?.minute ?? (saved ? minuteFromSave(saved.raw) : 0)
  const metrics = computed(() => engine.metrics(game.value))
  const report = computed(() => engine.report(game.value))
  const goal = computed(() => (run.classic ? undefined : mission(city, story, game.value, metrics.value)))
  const stars = computed(() => starsFor(game.value, goal.value, report.value.score, metrics.value.offline))
  const highest = ref(bestStars(chapter, run))
  const history = shallowRef(episodes.map((_, i) => completed(i)).filter((r): r is HandOff => !!r))
  const complete = computed(() => history.value.length === episodes.length)
  const sound = soundSystem()
  const intro = ref(true),
    paused = ref(true),
    speed = ref(1),
    dialog = ref<Dialog | null>(null)
  const motion = storageRead('calm')
  const calm = ref(motion ? motion === 'yes' : matchMedia('(prefers-reduced-motion: reduce)').matches)
  const best = ref(bestScore(run) ?? 0)
  const previousBest = ref(best.value)
  const blocked = ref(false)
  const active = computed(
    () =>
      !blocked.value &&
      !paused.value &&
      !intro.value &&
      !game.value.finished &&
      !game.value.decision &&
      !dialog.value,
  )
  const last = computed(() => game.value.messages.at(-1))
  const timeText = computed(() => metrics.value.time)
  const cheerZone = ref('')
  let clearCheer = 0
  let timer = 0,
    carry = 0,
    prev = performance.now()
  const guard = createSaveGuard(saveKey, () => {
    blocked.value = true
    paused.value = true
    sound.hush()
  })
  const rhythm = useRhythm({
    city,
    story,
    engine,
    game,
    paused,
    dialog,
    intro,
    sound,
    save,
    finish,
    classic: !!run.classic,
    locked: () => blocked.value,
    resetClock: () => {
      carry = 0
      prev = performance.now()
    },
  })
  function save() {
    if (intro.value || game.value.finished) return
    const ok = guard.write({
      run,
      readId: readId.value,
      radioRead: rhythm.reviewed.value,
      raw: engine.save(game.value),
    })
    if (blocked.value) return
    hasSave.value = true
    if (ok) storageWrite('recent', JSON.stringify(run))
    if (!ok)
      warning.value = 'Guardado local no disponible. Mantené esta pestaña abierta para completar la guardia.'
    stored.value = game.value
  }
  function finish() {
    paused.value = true
    if (!guard.check()) return
    previousBest.value = best.value
    best.value = Math.max(best.value, report.value.score)
    const record = finishRecord(
      game.value,
      report.value.score,
      run.classic,
      goal.value ? summerRecord(game.value, metrics.value, report.value, stars.value, goal.value) : undefined,
    )
    const previous = complete.value
    history.value = [...history.value.filter((r) => r.episode !== record.episode), record].sort(
      (a, b) =>
        episodes.findIndex((p) => p.story.id === a.episode) -
        episodes.findIndex((p) => p.story.id === b.episode),
    )
    highest.value = Math.max(stars.value, highest.value, bestStars(chapter, run))
    try {
      saveClosing(run, record, best.value, highest.value)
      guard.refresh()
      stored.value = null
      hasSave.value = false
      warning.value = ''
    } catch {
      warning.value =
        'No se pudo guardar el cierre en este navegador. Revisá el espacio y los permisos antes de volver a intentarlo.'
    }
    dialog.value = complete.value && (!previous || chapter === episodes.length - 1) ? 'finale' : 'report'
    sound.cue('done')
  }
  function frame() {
    const now = performance.now(),
      dt = Math.min(1000, now - prev)
    prev = now
    if (!active.value || document.hidden) return
    carry += dt * speed.value
    while (carry >= 1000 && active.value) {
      carry -= 1000
      const old = last.value?.id
      game.value = engine.step(game.value)
      if (game.value.finished) {
        finish()
        return
      }
      if (old !== last.value?.id) {
        rhythm.notify(old ?? 0)
        save()
      } else if (game.value.minute % 5 === 0) save()
    }
  }
  function play(resume: boolean) {
    if (!guard.check() || (resume && !stored.value)) return
    cheerZone.value = ''
    sound.hush()
    game.value = resume ? stored.value! : fresh()
    rhythm.reset(resume, saved?.radioRead)
    readId.value = resume ? Math.min(game.value.messages.length, Math.max(0, readId.value)) : 0
    warning.value = ''
    storageWrite('campaign.settings', JSON.stringify({ difficulty: run.difficulty, advanced: run.advanced }))
    dialog.value = null
    speed.value = 1
    paused.value = resume
    intro.value = false
    carry = 0
    prev = performance.now()
    void sound.on().then(() => sound.cue('radio'))
    save()
  }
  function toHome() {
    save()
    cheerZone.value = ''
    intro.value = true
    paused.value = true
    dialog.value = null
    game.value = fresh()
    speed.value = 1
    sound.sleep()
  }
  function act(cmd: Command) {
    if (blocked.value) return
    const preview = engine.preview(game.value, cmd)
    if (!preview.ok || intro.value || game.value.finished) return
    const previous = game.value
    game.value = engine.order(previous, cmd)
    if (
      cmd.type === 'mode' &&
      cmd.mode === 'full' &&
      previous.crisis &&
      previous.zones[cmd.zone].mode !== 'full'
    ) {
      cheerZone.value = cmd.zone
      window.clearTimeout(clearCheer)
      clearCheer = window.setTimeout(() => {
        cheerZone.value = ''
      }, 2700)
      void sound.celebrate()
    } else if (cmd.type === 'mode' && cheerZone.value === cmd.zone) {
      cheerZone.value = ''
      sound.hush()
    }
    if (cmd.type === 'choice') {
      // La primera restricción requiere tiempo para planear la rotación.
      if (metrics.value.margin < 0) paused.value = true
      carry = 0
    }
    if (cmd.type !== 'family' || cmd.id !== 'read')
      sound.cue(cmd.type === 'mode' && cmd.mode === 'off' ? 'cut' : cmd.type === 'dispatch' ? 'radio' : 'key')
    save()
  }
  function setSpeed(n?: number) {
    if (blocked.value || intro.value || dialog.value || game.value.decision || game.value.finished) return
    if (n) {
      speed.value = n
      paused.value = false
    } else paused.value = !paused.value
    if (paused.value) save()
    else void sound.on()
    prev = performance.now()
    sound.cue('key')
  }
  function visibility() {
    if (document.hidden) {
      if (!intro.value) paused.value = true
      save()
      sound.sleep()
    } else if (!intro.value) void sound.on()
  }
  watch(calm, (v) => storageWrite('calm', v ? 'yes' : 'no'))
  watch(active, () => {
    prev = performance.now()
  })
  onMounted(() => {
    timer = window.setInterval(frame, 75)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', save)
    window.addEventListener('storage', guard.changed)
  })
  onUnmounted(() => {
    clearTimeout(clearCheer)
    clearInterval(timer)
    sound.dispose()
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', save)
    window.removeEventListener('storage', guard.changed)
  })
  return {
    rhythm,
    blocked,
    run,
    chapter,
    forecast,
    readId,
    hasSave,
    savedMinute,
    engine,
    city,
    story,
    game,
    metrics,
    report,
    goal,
    stars,
    highest,
    history,
    complete,
    stored,
    active,
    warning,
    sound,
    calm,
    intro,
    paused,
    speed,
    dialog,
    best,
    previousBest,
    last,
    timeText,
    cheerZone,
    play,
    toHome,
    act,
    setSpeed,
    save,
  }
}
