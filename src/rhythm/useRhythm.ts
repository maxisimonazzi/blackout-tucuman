import { computed, onUnmounted, ref, watch, type Ref } from 'vue'
import type { Game } from '../core'
import { untilIncident, type Clock } from './advance'
import { bulletin, urgent } from './radio'

type RhythmContext = Clock & {
  game: Ref<Game>
  paused: Ref<boolean>
  dialog: Readonly<Ref<string | null>>
  intro: Ref<boolean>
  sound: { cue: (key: 'alert' | 'radio' | 'key') => void }
  save: () => void
  finish: () => void
  resetClock: () => void
  locked?: () => boolean
}

export function useRhythm(ctx: RhythmContext) {
  const { game, paused, dialog, intro, sound } = ctx
  const reviewed = ref(0)
  const reason = ref('')
  const brief = computed(() => bulletin(game.value.messages, reviewed.value))
  let lastRoutine = -Infinity
  let dismiss = 0
  let started = false
  onUnmounted(() => clearTimeout(dismiss))

  function reset(resume: boolean, cursor?: number) {
    const g = game.value
    if (started) cursor = reviewed.value
    started = true
    const fallback = g.messages.filter(msg => msg.minute < g.minute - 15).length
    reviewed.value = !resume ? 0 : Number.isSafeInteger(cursor) && cursor! >= 0 && cursor! <= g.messages.length
      ? cursor! : fallback
    lastRoutine = -Infinity
    reason.value = ''
  }
  function notify(since: number) {
    const g = game.value
    const added = g.messages.slice(since)
    if (g.decision || added.some(urgent)) sound.cue('alert')
    else if (added.some(m => m.kind === 'success') || g.minute >= lastRoutine + 15) {
      lastRoutine = g.minute
      sound.cue('radio')
    }
  }

  function advance() {
    if (intro.value || dialog.value || game.value.finished || game.value.decision || ctx.locked?.()) return
    paused.value = true
    ctx.resetClock()
    const count = game.value.messages.length
    const result = untilIncident(ctx, game.value)
    game.value = result.game
    if (result.game.finished) { ctx.finish(); return }
    reason.value = (result.elapsed ? '+' + result.elapsed + ' min · ' : '') + result.reason
    clearTimeout(dismiss)
    dismiss = window.setTimeout(() => { reason.value = '' }, 6500)
    if (game.value.messages.length > count) notify(count)
    else sound.cue('key')
    ctx.save()
  }

  watch(dialog, name => {
    if (name === 'log') {
      reviewed.value = game.value.messages.length
      ctx.save()
    }
    if (name) reason.value = ''
  })
  watch(paused, value => { if (!value) reason.value = '' })
  watch(game, (g, prev) => { if (g.minute === prev.minute) reason.value = '' })

  return { reviewed, brief, reason, reset, notify, advance }
}

export type Rhythm = ReturnType<typeof useRhythm>
