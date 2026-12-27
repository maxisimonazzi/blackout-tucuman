<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ArrowUpRight, ChevronDown, Coffee, Route, Truck, Wrench, Siren, X } from 'lucide-vue-next'
import {
  crewSpent, EXTRA_FATIGUE, REST_MINUTES, type Game, type Crew, type DispatchOrder, type Command,
  type Preview, type TeamSpec,
} from './core'

const props = defineProps<{
  game: Game
  mapping: Record<string, string>
  preview: (cmd: Command) => Preview
  task?: DispatchOrder
}>()
const emit = defineEmits<{ act: [cmd: Command]; select: [id: string] }>()
const expanded = ref(false)
const extra = ref(false)
const picker = ref<HTMLElement>()
const lead = computed(() => props.task ? props.preview(props.task) : undefined)
const quick = computed(() => props.game.crews.find(c => c.id === lead.value?.plan?.crewId))
const inspect = computed(() => props.task?.type === 'inspect')
const roles = {
  repair: { icon: Wrench, title: 'Reparaciones', detail: 'Más rápido en averías de sectores comunes.' },
  emergency: { icon: Siren, title: 'Emergencias', detail: 'Ventaja en inspecciones, hospital y agua.' },
  shortcuts: { icon: Route, title: 'Atajos', detail: 'Acorta los viajes. Una sola salida de apoyo.' },
} satisfies Record<TeamSpec['skill'], unknown>

const teams = computed(() => props.game.crews.map(c => {
  const rest: Command = { type: 'rest', crewId: c.id }
  const reason = props.preview(rest)
  const t = c.team!
  const available = c.zone ? c.arrive > props.game.minute ? 'En viaje' :
    c.kind === 'inspection' && props.game.claim?.status === 'checking' ? 'Verificando' : 'Reparando'
    : t.restUntil ? 'En descanso' : crewSpent(c) ? 'Apoyo agotado' : t.limit
      ? `Reserva · ${t.limit - t.jobs} ${t.limit - t.jobs === 1 ? 'salida' : 'salidas'}` : 'Disponible'
  const eta = (c.zone ? c.end : t.restUntil) - props.game.minute
  return { c, t, rest, reason, available, eta, role: roles[t.skill] }
}))

const options = computed(() => props.task ? props.game.crews.map(c => {
  const standard = { ...props.task!, crewId: c.id }
  const order = { ...standard, overtime: extra.value }
  const result = props.preview(order)
  const regular = props.preview(standard)
  return { c, order, result, saved: regular.minutes - result.minutes }
}) : [])

function status(c: Crew) {
  return c.zone ? props.mapping[c.zone] : ''
}
function reveal() {
  expanded.value = !expanded.value
  extra.value = false
  if (expanded.value) void nextTick(() => {
    const p = picker.value
    const panel = p?.closest('.ops')
    if (p && panel && p.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom) {
      panel.scrollTop += p.getBoundingClientRect().top - panel.getBoundingClientRect().top - 9
    }
  })
}
</script>

<template>
  <div v-if="!task" class="tk-list">
    <article v-for="{ c,t,rest,reason,available,eta,role } in teams" :key="c.id" class="tk-item" :data-mobile="c.id">
      <div class="tk-team">
        <span class="tk-id" :class="{ 'tk-support': t.limit }"><component :is="role.icon" :size="15" /></span>
        <div>
          <strong>{{ t.name }}</strong>
          <span :title="role.detail">{{ role.title }}{{ c.plan?.overtime ? ' · Extra' : '' }}</span>
        </div>
        <button v-if="!c.zone && !t.restUntil && !t.limit && t.fatigue" class="tk-rest" :disabled="!reason.ok"
          :title="reason.reason || 'Recupera hasta 60 puntos de cansancio'" :aria-label="'Descansar con '+t.name+' durante '+REST_MINUTES+' minutos'"
          @click="emit('act', rest)"><Coffee :size="13" /><span>Descansar<br />{{ REST_MINUTES }} min</span></button>
        <span v-else-if="eta > 0" class="tk-time">{{ eta }} min</span>
      </div>
      <div class="tk-measures">
        <div>
          <span>Experiencia <b>{{ t.experience }} %</b></span>
          <progress :value="t.experience" max="100" :aria-label="'Experiencia de ' + t.name" />
        </div>
        <div :class="{ 'tk-exhausted': t.fatigue >= 80 }">
          <span>Cansancio <b>{{ t.fatigue }} %</b></span>
          <progress :value="t.fatigue" max="100" :aria-label="'Cansancio de ' + t.name" />
        </div>
      </div>
      <button v-if="c.zone" class="tk-locate" @click="emit('select', c.zone)">
        {{ available }} · {{ status(c) }}<ArrowUpRight :size="14" />
      </button>
      <div v-else class="tk-status" :class="{ 'tk-out': t.restUntil || crewSpent(c) }">
        <span>{{ available }}</span>
        <span v-if="t.jobs">{{ t.jobs }} {{ t.jobs === 1 ? 'salida' : 'salidas' }}{{ t.extras ? ' · '+t.extras+' extra' : '' }}</span>
      </div>
    </article>
    <details class="tk-info">
      <summary>Especialidades y descanso</summary>
      <p v-for="r in roles" :key="r.title"><b>{{ r.title }}.</b> {{ r.detail }}</p>
      <p>Con cada salida ganan experiencia. El cansancio alarga la tarea. Con el botón del café dejás al equipo fuera de servicio {{ REST_MINUTES }} min y recupera hasta 60 puntos.</p>
    </details>
  </div>

  <div v-else-if="lead" class="tk-send" ref="picker">
    <template v-if="!expanded">
      <button class="gold tk-quick" :disabled="!lead.ok" :data-quick="task.type" @click="emit('act',task)">
        <Truck :size="16" />{{ inspect ? 'Verificar cuadra' : 'Enviar cuadrilla' }}
        <b v-if="lead.ok">{{ lead.minutes }} min</b>
      </button>
      <div class="tk-route" v-if="lead.plan">
        <strong v-if="quick?.team">{{ quick.team.name }}{{ quick.team.limit ? ' · Usa la reserva' : '' }}</strong>
        <span>Viaje {{ lead.plan.travel }} min · {{ inspect ? 'Revisión' : 'Trabajo' }} {{ lead.plan.work }} min</span>
        <span class="tk-delay" v-if="lead.plan.weather || lead.plan.delay">
          Incluye {{ [lead.plan.weather ? 'clima' : '',lead.plan.delay ? '+'+lead.plan.delay+' min por crisis' : ''].filter(Boolean).join(' y ') }}
        </span>
      </div>
      <div v-else class="tk-route">{{ lead.reason }}</div>
    </template>
    <button v-if="game.crews[0]?.team" class="tk-choose" :aria-expanded="expanded" :data-choose="task.type" @click="reveal">
      {{ expanded ? 'Volver al envío rápido' : 'Elegir móvil y comparar' }}
      <X v-if="expanded" :size="15" /><ChevronDown v-else :size="15" />
    </button>
    <div v-if="expanded" class="tk-options">
      <div class="tk-toggle">
        <button :aria-pressed="!extra" @click="extra=false">Normal</button>
        <button :aria-pressed="extra" data-extra @click="extra=true">Horas extra</button>
      </div>
      <span v-if="extra" class="tk-cost">Al terminar, +{{ EXTRA_FATIGUE }} de cansancio.</span>
      <span v-else class="tk-cost">Tocá un equipo para enviarlo.</span>
      <button v-for="{ c,order,result,saved } in options" :key="c.id" :data-pick="c.id" class="tk-pick"
        :disabled="!result.ok" @click="emit('act', order)">
        <span><strong>{{ c.team?.name }}</strong><b v-if="result.ok">{{ result.minutes }} min</b></span>
        <template v-if="result.plan">
          <span>Viaje {{ result.plan.travel }} · {{ inspect ? 'Revisión' : 'Trabajo' }} {{ result.plan.work }} min
            <em v-if="saved > 0">−{{ saved }} min</em><em v-else-if="c.team?.limit">Reserva</em>
          </span>
        </template>
        <span v-else>{{ result.reason }}</span>
      </button>
      <span class="tk-cost" v-if="lead.plan?.weather || lead.plan?.delay">
        El viaje incluye {{ [lead.plan.weather ? 'el clima' : '',lead.plan.delay ? lead.plan.delay+' min de demora por crisis' : ''].filter(Boolean).join(' y ') }}.
      </span>
    </div>
  </div>
</template>
