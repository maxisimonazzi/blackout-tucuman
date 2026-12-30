<script setup lang="ts">
import {
  ArrowRight,
  ChevronRight,
  ClipboardList,
  Clock3,
  Dices,
  Gauge,
  House,
  Radio,
  RotateCcw,
  Siren,
  Sunrise,
  Trophy,
  Truck,
  Users,
} from 'lucide-vue-next'
import { computed, ref } from 'vue'
import type { session } from '../session'
import { episodes } from '../content'
import { duration } from '../ui'
import { labels } from '../campaign'
import { familySummary } from '../family/engine'
import { teamSummary } from '../core/teams'
import ClosingPress from '../phone/ClosingPress.vue'
import MissionPanel from '../MissionPanel.vue'
import Replay from '../Replay.vue'
const props = defineProps<{ s: ReturnType<typeof session> }>()
const emit = defineEmits<{ home: []; reset: []; variant: []; campaign: [index: number]; finale: [] }>()
const { game, city, chapter, run, report, previousBest, best, story } = props.s
const replay = ref(false)
const later = episodes[chapter + 1]
const closing = computed(() => {
  const g = game.value
  const c = g.claim
  if (!c || !g.finished) return ''
  const name = c.from.split(' · ')[0]
  const state = g.zones[c.zone].mode
  const phrase =
    c.status === 'clear' || c.status === 'fixed'
      ? state === 'full'
        ? 'Ya hay luz de este lado. Gracias por volver a preguntar.'
        : state === 'limited'
          ? 'Vino el equipo. Falta que vuelva la otra mitad de la cuadra.'
          : 'El equipo hizo su parte. ¿Cuándo le toca volver al barrio?'
      : c.status === 'pending'
        ? 'Nos quedamos esperando. ¿Alguien anotó nuestra dirección?'
        : 'La camioneta sigue en la esquina. Me quedo hasta que terminen.'
  return name + ' · «' + phrase + '»'
})
const zoneNames = Object.fromEntries(city.zones.map((z) => [z.id, z.name]))
</script>
<template>
  <p v-if="s.warning.value" class="bo-warning" role="alert">{{ s.warning.value }}</p>
  <div class="bo-replay-nav">
    <button class="bo-tab" :aria-pressed="!replay" @click="replay = false">Resumen</button>
    <button class="bo-tab" :aria-pressed="replay" @click="replay = true">Repetición por sector</button>
  </div>
  <Replay v-if="replay" :game="game" :city="city" :story="story" />
  <template v-else>
    <MissionPanel
      v-if="s.goal.value"
      :chapter="chapter"
      :goal="s.goal.value"
      :stars="s.stars.value"
      :record="s.highest.value"
    />
    <button v-if="s.complete.value" class="season-replay" data-finale-open @click="emit('finale')">
      <Sunrise :size="18" />Volver a ver el fin del verano <ChevronRight :size="15" />
    </button>
    <ClosingPress :s="s" :neighbor="closing" />
    <div class="bo-result">
      <div class="bo-grade">
        <div :style="{ '--arc': report.score * 3.6 + 'deg' }">
          <strong>{{ report.score }}</strong><span>de 100</span>
        </div>
        <span v-if="report.score > previousBest && (previousBest > 0 || s.stars.value >= 2)"
          ><Trophy :size="14" /> Nueva marca</span
        >
        <small
          >Récord · {{ best }}<br />{{ labels[run.difficulty] }} ·
          {{ run.advanced ? 'Avanzado' : 'Simple' }}</small
        >
      </div>
      <div class="bo-breakdown">
        <div v-for="part in report.parts" :key="part.label">
          <span>{{ part.label }}</span><progress
            :max="part.max"
            :value="part.points"
            :aria-label="part.label"
          /><b>{{ part.points }} / {{ part.max }}</b>
        </div>
      </div>
    </div>
    <dl class="bo-values bo-summary">
      <div>
        <dt><Clock3 :size="15" /> Corte promedio por usuario</dt>
        <dd>{{ duration(report.averageOutage) }}</dd>
      </div>
      <div>
        <dt><Users :size="15" /> Mayor espera · {{ zoneNames[report.worstZone] }}</dt>
        <dd>{{ duration(report.worstOutage) }}</dd>
      </div>
      <div>
        <dt><Truck :size="15" /> Averías reparadas</dt>
        <dd>{{ game.stats.repairs }} / {{ game.stats.faults }}</dd>
      </div>
      <div v-if="game.pledge">
        <dt><Radio :size="15" /> Palabra al aire · {{ zoneNames[game.pledge.zone] }}</dt>
        <dd>{{ game.pledge.status === 'kept' ? 'Cumplida' : 'Incumplida' }}</dd>
      </div>
      <div>
        <dt><ClipboardList :size="15" /> Cortes automáticos</dt>
        <dd>{{ game.stats.trips }}</dd>
      </div>
      <div>
        <dt><Gauge :size="15" /> Tiempo en déficit</dt>
        <dd>{{ game.stats.deficitMinutes }} min</dd>
      </div>
    </dl>
    <p v-if="game.stats.deficitMinutes > 5" class="bo-lead">
      Pasaste {{ game.stats.deficitMinutes - 5 }} min en rojo después de la tolerancia. La duración afecta a
      Red y la demanda sin respaldo afecta a Continuidad.
    </p>
    <div class="ur-after" v-if="game.family || game.crisis">
      <p v-if="game.family"><House :size="16" />{{ familySummary(game) }}</p>
      <p v-if="game.crews[0]?.team"><Truck :size="16" />{{ teamSummary(game) }}</p>
      <p v-if="game.crisis">
        <Siren :size="16" />Pico de sectores con demoras · {{ game.crisis.stats.peak }} de
        {{ city.zones.length }}. Corredores abiertos · {{ game.crisis.stats.corridors }}. Protestas ·
        {{ game.crisis.stats.protests }}.
      </p>
    </div>
  </template>
  <p class="bo-label" v-if="!run.classic">
    Semilla {{ run.seed }} · Una variante cambia las averías y conserva el relevo.
  </p>
  <div class="bo-actions bo-end-actions">
    <button class="bo-secondary" @click="emit('home')"><House :size="16" /> Volver al inicio</button>
    <button data-same class="bo-secondary" @click="emit('reset')">
      <RotateCcw :size="16" /> Repetir igual
    </button>
    <button v-if="!run.classic" data-variant class="bo-secondary" @click="emit('variant')">
      <Dices :size="16" /> Nueva variante
    </button>
    <button class="gold" @click="emit('campaign', later ? chapter + 1 : 0)">
      {{ later ? 'Siguiente guardia' : 'Ver campaña' }}<ArrowRight :size="16" />
    </button>
  </div>
</template>
