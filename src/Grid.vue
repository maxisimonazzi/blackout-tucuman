<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  Activity, ArrowRight, ArrowUpRight, BatteryCharging, ChevronUp, CircleHelp, Fuel, Pause,
  Power, RadioTower, RotateCcw, Thermometer, TriangleAlert, X, Zap,
} from 'lucide-vue-next'
import type { session } from './session'
import type { Bus, Command, GridCommand, Mode } from './core'
import { decimal, signed, zoneMode } from './ui'
import './grid.css'

const props = defineProps<{ s: ReturnType<typeof session> }>()
const emit = defineEmits<{ close: []; select: [id: string] }>()
const { game, city, engine, metrics: m, act } = props.s
const dlg = ref<HTMLDialogElement>()
const heading = ref<HTMLHeadingElement>()
const detail = ref<HTMLElement>()
const board = ref<HTMLElement>()
const grid = computed(() => game.value.grid!)
const net = computed(() => engine.grid(game.value)!)
const home = engine.createGame().grid?.routes ?? {}
const names = Object.fromEntries(city.zones.map(z => [z.id, z.name]))
const initial = net.value?.buses.find(b => b.tripped && !b.coolIn) ??
  net.value?.buses.find(b => b.tripIn !== null || b.tripped) ?? net.value?.buses[0]
const selection = ref<Bus>(initial?.id ?? 'A')
const zone = ref(initial?.zones[0] ?? '')
const bus = computed(() => net.value.buses.find(b => b.id === selection.value)!)
const stable = computed(() => net.value.buses.every(b => !b.tripped))
const needsBalance = computed(() => city.zones.some(z => home[z.id] !== grid.value.routes[z.id]))
const note = ref('')
const selectedGenerator = computed(() => grid.value.generator === selection.value)
const generator = computed<GridCommand>(() => ({ type: 'generator', at: selectedGenerator.value ? null : selection.value }))
const forecast = (cmd: Command) => engine.preview(game.value, cmd)
const previewGen = computed(() => forecast(generator.value))
const equipment = computed(() => [
  { name: 'Línea', id: 'L', ...bus.value.line },
  { name: 'Transformador', id: 'T', ...bus.value.transformer },
])
const moveTargets = computed(() => !zone.value ? [] : net.value.buses
  .filter(b => b.id !== selection.value)
  .map(b => {
    const cmd: GridCommand = { type: 'transfer', zone: zone.value, to: b.id }
    const predicted = engine.grid(game.value, cmd)!.buses.find(v => v.id === b.id)!
    return { cmd, target: b, forecast: forecast(cmd), predicted }
  }))
const generatorName = computed(() => net.value.buses.find(b => b.id === grid.value.generator)?.name)
const modeOrder = (mode: Mode): Command => ({ type: 'mode', mode, zone: zone.value })
const percent = (ratio: number) => ratio > 1 ? Math.ceil(ratio * 100) : Math.round(ratio * 100)
const meter = (heat: number) => Math.min(99, Math.round(heat)) + (heat === 100 ? 1 : 0)
const help = ref(false)

function select(id: Bus, sector?: string) {
  selection.value = id
  zone.value = sector ?? net.value.buses.find(b => b.id === id)?.zones[0] ?? ''
  note.value = ''
  if (window.matchMedia('(max-width: 780px)').matches) void nextTick(() => detail.value?.scrollIntoView({ block: 'start' }))
}
function apply(command: Command) {
  const estimate = forecast(command)
  if (!estimate.ok) { note.value = estimate.reason; return }
  act(command)
  if (command.type === 'transfer') selection.value = command.to
  note.value = game.value.messages.at(-1)?.text ?? ''
}
function balance() {
  if (!stable.value || !needsBalance.value) return
  for (const z of city.zones) {
    if (grid.value.routes[z.id] !== home[z.id]) act({ type: 'transfer', zone: z.id, to: home[z.id] })
  }
  selection.value = zone.value ? home[zone.value] : 'A'
  zone.value ||= bus.value.zones[0] ?? ''
  note.value = 'Reparto inicial recuperado. Los sectores apagados siguen pendientes de reconexión.'
}
function close() { emit('close') }
onMounted(() => {
  dlg.value?.showModal()
  heading.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => dlg.value?.close())
</script>

<template>
  <dialog ref="dlg" class="fl-modal" aria-labelledby="fl-title" @click.self="close" @cancel.prevent="close" @keydown.esc.stop.prevent="close">
    <section v-if="net && grid" class="fl-body">
      <header class="fl-titlebar">
        <div>
          <div class="eyebrow"><Activity :size="14" /> Red ficticia <span>· Operación avanzada</span></div>
          <h2 id="fl-title" ref="heading" tabindex="-1">Diagrama unifilar</h2>
        </div>
        <span class="fl-clock"><Pause :size="13" /> {{ m.time }} <span>· Pausa</span></span>
        <button class="icon" :aria-pressed="help" aria-label="Ayuda de la red" title="Cómo operar la red" @click="help = !help"><CircleHelp :size="18" /></button>
        <button class="icon" aria-label="Cerrar unifilar" @click="close"><X :size="18" /></button>
      </header>
      <div ref="board" class="fl-scroll">
        <div v-if="help" class="fl-help">
          <strong>Repartí la carga antes de que salte una protección.</strong>
          <p>Elegí un sector bajo las estaciones y revisá la carga prevista en cada destino. Moverlo conserva la demanda. Un grupo puede aportar hasta {{ net.capacity }} MW a una estación. Encendido consume un minuto de combustible por minuto de juego.</p>
          <p>Al superar la capacidad, la línea o el transformador acumulan calor. Al 100 % la estación se desconecta y transfiere sus sectores a otra. Si todas se desconectan, se corta el suministro.</p>
          <p>Para enfriar, cerrá esta vista y dejá avanzar el reloj. Al bajar al 20 %, rearmá la estación. Recuperá el reparto inicial o redistribuí a mano y devolvé la luz por etapas.</p>
        </div>
        <div class="fl-panels">
          <div class="fl-plan">
            <div class="fl-meters">
              <div><small>En uso</small><b>{{ decimal(m.load) }} MW</b></div>
              <div><small>Grupo</small><b>+{{ decimal(net.injection) }} MW</b></div>
              <div :class="{ 'fl-risk': m.margin < 0 }"><small>Margen</small><b>{{ signed(m.margin) }} MW</b></div>
            </div>
            <div class="fl-feed"><RadioTower :size="17" /> Aporte regional <b>{{ decimal(net.upstream) }} MW</b></div>
            <svg class="fl-trace" viewBox="0 0 600 124" aria-hidden="true">
              <path class="fl-main" d="M300 0V17M100 17H500"/>
              <g v-for="(b,i) in net.buses" :key="b.id" :transform="'translate('+(100+200*i)+',17)'"
                :class="{ 'fl-lost': b.tripped, 'fl-risk': b.tripIn, 'fl-selected': b.id === selection }" @click="select(b.id)">
                <rect x="-94" y="0" width="188" height="105" fill="transparent" stroke="none" />
                <path d="M0 0V20M0 37V49M0 79V100M-57 100H57"/>
                <circle cy="0" r="3.8" fill="currentColor"/>
                <circle cy="21" r="3" /><circle cy="36" r="3" />
                <path :d="b.tripped ? 'M0 35L-10 23':'M0 34V23'"/>
                <circle cy="59" r="10.5" /><circle cy="69" r="10.5" />
                <text x="15" y="36">L{{ i+1 }}</text>
                <text x="18" y="69">T{{ i+1 }}</text>
                <g v-if="grid.generator === b.id" class="fl-gensymbol">
                  <path d="M-47 100V80" /><circle cx="-47" cy="66" r="14" /><text x="-53" y="72">G</text>
                </g>
              </g>
            </svg>
            <div class="fl-buses">
              <div v-for="b in net.buses" :key="b.id" class="fl-branch" :class="{ 'fl-risk': b.tripped || b.tripIn, 'fl-selected': b.id===selection }">
                <button class="fl-station" :data-station="b.id" :aria-pressed="b.id===selection" @click="select(b.id)">
                  <strong>{{ b.name }}</strong>
                  <span>{{ b.tripped ? 'Fuera' : percent(b.peak) + ' %' }}</span>
                  <small>{{ b.tripped ? (b.coolIn ? b.coolIn+' min' : 'Lista') : decimal(b.flow)+' MW' }}</small>
                </button>
                <button v-if="b.tripped" class="fl-reset" :data-rearm="b.id" :disabled="!!b.coolIn" @click="apply({type:'resetGrid',station:b.id})">
                  {{ b.coolIn ? 'Enfriando' : 'Rearmar' }}
                </button>
                <div class="fl-sectors">
                  <button v-for="id in b.zones" :key="id" :data-feeder="id" :aria-pressed="id===zone"
                    :class="'fl-mode-'+game.zones[id].mode" @click="select(b.id,id)">
                    <strong>{{ names[id] }}</strong>
                    <small>{{ game.zones[id].fault ? 'Avería' : game.zones[id].mode === 'off' ? 'Sin luz' : decimal(m.zones[id].load)+' MW' }}</small>
                  </button>
                  <span v-if="!b.zones.length" class="fl-empty">Sin carga</span>
                </div>
              </div>
            </div>
            <div class="fl-foot">
              <span>{{ grid.transfers }} {{ grid.transfers === 1 ? 'transferencia' : 'transferencias' }} · {{ grid.trips }} {{ grid.trips === 1 ? 'disparo' : 'disparos' }}</span>
              <button :disabled="!stable || !needsBalance" class="plain" @click="balance"><RotateCcw :size="13" /> Reparto inicial</button>
            </div>
            <div v-if="!stable" class="fl-advice"><TriangleAlert :size="15" /> Rearmá las estaciones frías. Con las tres activas podés recuperar el reparto inicial.</div>
          </div>

          <aside ref="detail" class="fl-detail">
            <button class="fl-return plain" @click="board?.scrollTo(0,0)"><ChevronUp :size="15" /> Volver al diagrama</button>
            <div class="fl-caption"><span>Subestación {{ bus.id }}</span><span>Flujo {{ decimal(bus.flow) }} MW</span></div>
            <div class="fl-station-title"><h3>{{ bus.name }}</h3>
              <strong :class="{ 'fl-risk': bus.tripped || bus.tripIn }">
                {{ bus.tripped ? 'Desconectada' : bus.tripIn ? 'Disparo en ~'+bus.tripIn+' min' : 'Estable' }}
              </strong>
            </div>
            <div v-for="item in equipment" :key="item.name" class="fl-unit" :class="{ 'fl-risk':item.tripIn || item.heat>=55 }">
              <div><strong>{{ item.name }}</strong><span>{{ decimal(bus.flow) }} / {{ item.rating }} MW</span></div>
              <div><Thermometer :size="14"/><progress :aria-label="'Calor de '+item.name" max="100" :value="item.heat" /><span>Calor {{ meter(item.heat) }} %</span></div>
            </div>
            <div v-if="bus.tripped" class="fl-advice">
              <TriangleAlert :size="15" />
              <div>Protección térmica de {{ bus.tripped === 'line' ? 'línea' : 'transformador' }}.
                <span v-if="bus.coolIn">Faltan {{ bus.coolIn }} min. Cerrá el diagrama y reanudá el reloj para que se enfríe.</span>
                <button v-else class="gold" @click="apply({type:'resetGrid',station:bus.id})">Rearmar {{ bus.name }}</button>
              </div>
            </div>
            <div v-else-if="bus.tripIn" class="fl-advice"><TriangleAlert :size="15" /> Transferí un sector o aliviá la carga con el grupo de emergencia antes del disparo.</div>

            <div class="fl-gen">
              <div class="fl-caption"><span><BatteryCharging :size="15" /> Grupo de emergencia</span><span><Fuel :size="13"/> {{ grid.fuel }} min</span></div>
              <div class="fl-gen-action">
                <div><b>{{ generatorName ? 'En '+generatorName : grid.fuel ? 'En reserva' : 'Agotado' }}</b>
                  <small>{{ decimal(net.injection) }} / {{ net.capacity }} MW</small></div>
                <button :disabled="!previewGen.ok" data-generator :title="previewGen.reason" :aria-label="(selectedGenerator ? 'Apagar el grupo en ' : generatorName ? 'Trasladar el grupo a ' : 'Activar el grupo en ') + bus.name" @click="apply(generator)">
                  <Power :size="14" /> {{ selectedGenerator ? 'Apagar' : generatorName ? 'Trasladar acá' : 'Activar acá' }}
                </button>
              </div>
              <small v-if="previewGen.ok">Margen previsto {{ signed(previewGen.margin) }} MW · Consume mientras está activo.</small>
              <small v-else>{{ previewGen.reason }}</small>
            </div>

            <div class="fl-transfer" v-if="zone">
              <div class="fl-caption"><span>Sector seleccionado</span><span>{{ zoneMode(game,zone) }}</span></div>
              <button class="fl-zone" @click="emit('select',zone)"><b>{{ names[zone] }}</b><span>{{ decimal(m.zones[zone].load) }} MW</span><ArrowUpRight :size="17" /></button>
              <p>Transferir a otra estación · Carga prevista</p>
              <div class="fl-targets">
                <button v-for="t in moveTargets" :key="t.target.id" :disabled="!t.forecast.ok" :data-transfer="t.target.id"
                  :class="{ 'fl-risk': t.predicted.tripIn }" :title="t.forecast.reason" @click="apply(t.cmd)">
                  <strong><ArrowRight :size="13" /> {{ t.target.name }}</strong>
                  <small>{{ !t.forecast.ok ? 'Fuera de servicio' : percent(t.predicted.peak)+' %'+(t.predicted.tripIn?' · Exceso':'') }}</small>
                </button>
              </div>
              <button v-if="game.zones[zone].fault" class="fl-restore" @click="emit('select',zone)">Ver avería <ArrowUpRight :size="14" /></button>
              <button v-else-if="game.zones[zone].mode!=='full'" class="fl-restore"
                :disabled="!forecast(modeOrder('full')).ok" @click="apply(modeOrder('full'))">
                <Zap :size="14" /> {{ bus.tripped ? 'Estación desconectada' : 'Reconectar · '+signed(forecast(modeOrder('full')).deltaMW)+' MW' }}
              </button>
              <button v-else class="fl-restore" @click="apply(modeOrder('limited'))">Limitar al 50 % · {{ signed(forecast(modeOrder('limited')).deltaMW) }} MW</button>
              <button v-if="game.zones[zone].mode==='off' && forecast(modeOrder('limited')).ok" class="fl-restore"
                @click="apply(modeOrder('limited'))">Devolver el 50 % · {{ signed(forecast(modeOrder('limited')).deltaMW) }} MW</button>
            </div>
            <p class="fl-note" aria-live="polite">{{ note || (zone ? 'El tiempo está en pausa. Cerrá esta vista para que avance la simulación.' : 'Esta estación no tiene sectores. Elegí uno de otra estación para traerlo acá.') }}</p>
          </aside>
        </div>
      </div>
    </section>
    <section v-else class="fl-body"><button class="gold" @click="close">Volver al mapa</button></section>
  </dialog>
</template>
