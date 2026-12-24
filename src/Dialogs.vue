<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  Activity, ArrowRight, ArrowUpRight, AudioLines, BookOpen, ChevronRight, CircleCheck, CircleHelp,
  ClipboardList, Clock3, Compass, Droplets, Gauge, Goal, HeartPulse, House, Landmark, Layers3,
  MapPin, MountainSnow, Newspaper, Pause, Radio, RotateCcw, Settings2, Smile, Sparkles, Trees,
  TriangleAlert, Trophy, Truck, Users, Volume2, VolumeX, X, Zap,
} from 'lucide-vue-next'
import type { Dialog, session } from './session'
import type { GeoData } from './geo/types'
import {cityMaps} from './geo'
import Replay from './Replay.vue'
import { formatTime } from './core'
import { count, decimal, duration, signed, zoneMode } from './ui'
import './dialogs.css'

const props = defineProps<{ s: ReturnType<typeof session>; landmarks: GeoData['landmarks'] }>()
const emit = defineEmits<{
  close: []
  show: [name: Dialog]
  select: [id: string]
  place: [i: number]
  home: []
  reset: []
}>()
const {
  engine, city, story, game, metrics: m, dialog, intro, stored, report, previousBest,
  best, sound, calm, warning, act,
} = props.s
const profile=cityMaps[city.id]
const { enabled } = sound
const root = ref<HTMLDialogElement>()
const heading = ref<HTMLHeadingElement>()
const scroll = ref<HTMLDivElement>()
const replay = ref(false)
const decision = computed(() => !intro.value ? game.value.decision : null)
const view = computed(() => decision.value ? 'decision' : dialog.value)
const titles = {
  help: 'Cómo jugar',
  menu: 'Menú de guardia',
  options: 'Ajustes',
  reset: '¿Empezar de nuevo?',
  credits: 'Créditos',
  log: 'Registro de radio',
  report: 'Informe de guardia',
  atlas: 'Lugares de referencia',
  list: 'Sectores',
  resources: 'Estado de la red',
  decision: '',
}
const symbols = {
  help: BookOpen, menu: Pause, options: Settings2, reset: RotateCcw, credits: Compass,
  log: Radio, report: Newspaper, atlas: MapPin, list: Layers3, resources: Activity, decision: AudioLines,
}
const landmarkIcons = { plaza: Landmark, park: Trees, nature: MountainSnow, stadium: Goal, historic: Landmark, city: House, other: MapPin }
const radioIcons = { alert: TriangleAlert, system: Activity, radio: Radio, neighbor: Users, success: CircleCheck }
const label = computed(() => decision.value?.from
  ?? (view.value === 'report' ? 'Fin de turno' : view.value === 'help' ? 'Manual de guardia' : 'Blackout · ' + city.name))
const logs = computed(() => game.value.messages.slice().reverse())
const zoneNames = Object.fromEntries(city.zones.map(z => [z.id, z.name]))
function compactTime(value: number) {
  const minutes = Math.round(value)
  return minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' h ' + String(minutes % 60).padStart(2, '0')
}
const services = computed(() => [
  { id: 'water', title: 'Agua', icon: Droplets, value: game.value.water,
    zone: city.zones.find(z => z.service === 'water'), info: 'Las bombas a plena potencia llenan los tanques. Con restricciones, la presión baja.' },
  { id: 'hospital', title: 'Hospital', icon: HeartPulse, value: game.value.hospital,
    zone: city.zones.find(z => z.service === 'hospital'), info: 'El respaldo sostiene la guardia durante un corte. Reconectá a pleno para recuperarlo.' },
  { id: 'trust', title: 'Confianza', icon: Smile, value: game.value.trust,
    zone: undefined, info: 'Los cortes largos y la falta de servicios pesan en el ánimo de los vecinos. Sostener el suministro ayuda a recuperarla.' },
])
const instructions = [
  { icon: Gauge, title: 'Mantené el margen positivo', body: 'Si la red recibe menos de lo que consume, pausá y elegí un sector. Limitá al 50 % o cortá. Tras 20 minutos de sobrecarga acumulada, la protección desconecta una zona.' },
  { icon: Zap, title: 'Devolvé la luz por etapas', body: 'Compará los minutos sin luz. Al reconectar, muchos equipos arrancan juntos. La previsión incluye ese pico de hasta 15 minutos. Esperá a que baje antes de seguir.' },
  { icon: Truck, title: 'Despachá las cuadrillas', body: 'Una avería local necesita reparación. Elegí la zona afectada, enviá un equipo y esperá el aviso. Cuando termine, reconectá el sector desde su ficha.' },
  { icon: HeartPulse, title: 'Cuidá el agua y el hospital', body: 'Revisá las reservas y repartí las restricciones. Cada minuto al 50 % equivale a medio minuto de corte. Las decisiones por radio detienen el reloj hasta que respondas.' },
]
const keys = [
  ['Enter', 'Comenzar'], ['Espacio', 'Pausa o marcha'], ['1 · 2 · 4', 'Velocidad'],
  ['R', 'Radio'], ['L', 'Sectores'], ['M', 'Sonido'], ['Esc', 'Cerrar ventana'],
]
function dismiss() {
  if (!decision.value) emit('close')
}
function sync() {
  replay.value=false
  const el = root.value
  if (!el) return
  if (!view.value) {
    if (el.open) el.close()
    return
  }
  if (!el.open) el.showModal()
  if (scroll.value) scroll.value.scrollTop = 0
  heading.value?.focus({ preventScroll: true })
}
onMounted(sync)
watch(view, sync, { flush: 'post' })
</script>

<template>
  <dialog ref="root" class="bo-dialog" :class="['bo-' + view, { 'bo-calm': calm }]"
    aria-labelledby="bo-modal-title" @cancel.prevent="dismiss" @keydown.esc.stop.prevent="dismiss" @click.self="dismiss">
    <section v-if="view" class="bo-sheet">
      <header class="bo-head">
        <div class="bo-kicker">
          <component :is="symbols[view]" :size="16" />
          <span>{{ label }}</span>
          <time v-if="!intro">{{ m.time }}</time>
        </div>
        <h2 id="bo-modal-title" ref="heading" tabindex="-1">{{ decision?.title ?? titles[view] }}</h2>
        <button v-if="!decision" class="icon bo-dismiss" aria-label="Cerrar ventana" @click="dismiss"><X :size="19" /></button>
      </header>

      <div ref="scroll" class="bo-scroll">
        <template v-if="decision">
          <p class="bo-lead">{{ decision.text }}</p>
          <div class="bo-readings">
            <div :class="{ 'bo-warn': m.margin < 0 }"><span><Zap :size="13" /> Margen</span><b>{{ signed(m.margin) }} MW</b></div>
            <div v-for="item in services" :key="item.id" :class="{ 'bo-warn': item.value <= 30 }">
              <span><component :is="item.icon" :size="13" /> {{ item.title }}</span><b>{{ Math.round(item.value) }} %</b>
            </div>
          </div>
          <p class="bo-label"><Pause :size="13" /> Tiempo en pausa · Elegí una respuesta</p>
          <div class="bo-choices">
            <button v-for="(item,i) in decision.options" :key="item.id" class="bo-answer" :data-answer="item.id" @click="act({ type: 'choice', id: item.id })">
              <span class="bo-letter">{{ String.fromCharCode(65 + i) }}</span>
              <span><strong>{{ item.label }}</strong><small>{{ item.detail }}</small>
                <small v-if="item.bonus" class="bo-estimate">Margen previsto {{ signed(engine.preview(game, { type: 'choice', id: item.id }).margin) }} MW</small>
              </span>
              <ArrowRight :size="19" />
            </button>
          </div>
        </template>

        <template v-else-if="view === 'help'">
          <p class="bo-lead">Tu guardia va de {{ formatTime(story,0) }} a {{ formatTime(story,story.duration) }}. Abastecé a la mayor cantidad de vecinos posible sin dejar siempre a oscuras al mismo barrio.</p>
          <div v-for="step in instructions" :key="step.title" class="bo-guide">
            <component :is="step.icon" :size="19" /><div><h3>{{ step.title }}</h3><p>{{ step.body }}</p></div>
          </div>
          <div class="bo-guide">
            <MapPin :size="19" /><div><h3>Recorré el mapa</h3><p>Arrastrá para moverte. Usá la rueda, los botones de zoom o dos dedos para acercarte. Tocá un sector para operarlo o una referencia para conocer el lugar.</p></div>
          </div>
          <div class="bo-keys"><span v-for="key in keys" :key="key[0]"><kbd>{{ key[0] }}</kbd> {{ key[1] }}</span></div>
          <button class="gold bo-full" @click="dismiss">Entendido <ArrowRight :size="17" /></button>
        </template>

        <template v-else-if="view === 'menu' || view === 'options'">
          <div class="bo-links">
            <button role="switch" :aria-checked="enabled" aria-label="Sonido" @click="sound.toggle">
              <component :is="enabled?Volume2:VolumeX" :size="18" /><span>Sonido<small>Ambiente de la central y avisos</small></span><span class="bo-switch" />
            </button>
            <button role="switch" :aria-checked="calm" aria-label="Reducir movimiento" @click="calm = !calm">
              <Sparkles :size="18" /><span>Reducir movimiento<small>Menos animaciones en el mapa</small></span><span class="bo-switch" />
            </button>
            <button @click="emit('show','help')"><CircleHelp :size="18" /><span>Cómo jugar</span><ChevronRight :size="16" /></button>
            <button @click="emit('show','credits')"><Compass :size="18" /><span>Créditos y cartografía</span><ChevronRight :size="16" /></button>
            <template v-if="!intro && view === 'menu'">
              <button @click="emit('show','reset')"><RotateCcw :size="18" /><span>Reiniciar turno</span><ChevronRight :size="16" /></button>
              <button @click="emit('home')"><House :size="18" /><span>Volver al inicio<small>{{ warning || 'Se guarda tu avance en este dispositivo.' }}</small></span><ChevronRight :size="16" /></button>
            </template>
          </div>
          <button class="gold bo-full" @click="dismiss">{{ intro ? 'Listo' : 'Volver al tablero' }} <ArrowRight :size="17" /></button>
        </template>

        <template v-else-if="view === 'reset'">
          <p class="bo-lead">Vas a reemplazar la guardia de las {{ formatTime(story, (intro ? stored?.minute : game.minute) ?? 0) }} por una nueva a las {{ formatTime(story,0) }}. Tu mejor puntaje se conserva.</p>
          <div class="bo-actions">
            <button class="bo-secondary" @click="dismiss">Cancelar</button>
            <button class="gold" @click="emit('reset')"><RotateCcw :size="16" /> Reiniciar turno</button>
          </div>
        </template>

        <template v-else-if="view === 'credits'">
          <p class="bo-lead">Esta guardia es una ficción ambientada en {{ city.name }}. La red, las cifras, los personajes y sus mensajes son parte del juego.</p>
          <div class="bo-guide">
            <Layers3 :size="20" /><div><h3>Cartografía</h3>
              <p>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">colaboradores de OpenStreetMap</a>. Datos bajo <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL 1.0</a>. El mapa agrupa los barrios en sectores de juego.</p>
              <p v-for="link in profile?.links" :key="link.url"><a :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.name }}</a></p>
            </div>
          </div>
          <div class="bo-guide">
            <MountainSnow :size="20" /><div><h3>Relieve</h3>
              <p><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener noreferrer">Mapzen Terrain Tiles</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener noreferrer">Créditos del terreno</a>.</p>
              <p lang="en">United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.</p>
            </div>
          </div>
          <div class="bo-guide">
            <AudioLines :size="20" /><div><h3>Sonido</h3><p>Ambiente de la central generado con Sound. Señales de la consola sintetizadas en el navegador.</p></div>
          </div>
          <div class="bo-guide">
            <Sparkles :size="20" /><div><h3>Interfaz</h3><p>Íconos de <a href="https://lucide.dev/license" target="_blank" rel="noopener noreferrer">Lucide</a>. Tipografías Barlow Condensed, Inter e IBM Plex Mono.</p></div>
          </div>
        </template>

        <template v-else-if="view === 'log'">
          <p class="bo-label">Más recientes primero · {{ logs.length }} mensajes</p>
          <p v-if="!logs.length" class="bo-lead">La radio todavía no recibió avisos.</p>
          <component v-for="msg in logs" :is="msg.zone ? 'button':'article'" :key="msg.id"
            class="bo-message" :class="'bo-msg-' + msg.kind" @click="msg.zone && emit('select', msg.zone)">
            <component :is="radioIcons[msg.kind]" :size="17" />
            <span>
              <span class="bo-meta"><strong>{{ msg.from }}</strong><time>{{ formatTime(story,msg.minute) }}</time></span>
              <span class="bo-body">{{ msg.text }}</span>
              <span v-if="msg.zone" class="bo-goto">{{ zoneNames[msg.zone] }} <ArrowUpRight :size="13" /></span>
            </span>
          </component>
        </template>

        <template v-else-if="view === 'list'">
          <p class="bo-caption">Elegí un sector para cambiar el suministro o enviar una cuadrilla. La espera suma minutos equivalentes sin luz.</p>
          <div class="bo-columns bo-column-labels"><span>Sector</span><span>En uso</span><span>Espera</span><span /></div>
          <button v-for="z in city.zones" :key="z.id" class="bo-columns" @click="emit('select',z.id)">
            <span><strong>{{ z.name }}</strong><small :class="{ 'bo-off': game.zones[z.id].mode === 'off', 'bo-half': game.zones[z.id].mode === 'limited' }">{{ zoneMode(game,z.id) }}</small></span>
            <span>{{ decimal(m.zones[z.id].load) }} MW</span>
            <span :aria-label="duration(game.zones[z.id].outage)">
              <span class="bo-long">{{ duration(game.zones[z.id].outage) }}</span><span class="bo-short">{{ compactTime(game.zones[z.id].outage) }}</span>
            </span><ChevronRight :size="15" />
          </button>
        </template>

        <template v-else-if="view === 'atlas'">
          <p class="bo-label">{{ landmarks.length }} puntos en el mapa</p>
          <div class="bo-links bo-atlas-items">
            <button v-for="(item,i) in landmarks" :key="i" @click="emit('place',i)">
              <component :is="landmarkIcons[item.kind]" :size="18" /><span>{{ item.name }}</span><ArrowUpRight :size="15" />
            </button>
          </div>
        </template>

        <template v-else-if="view === 'resources'">
          <div class="bo-balance" :class="{ 'bo-warn': m.margin < 0 }">
            <span class="bo-label"><Zap :size="16" /> Margen disponible</span>
            <strong>{{ signed(m.margin) }} MW</strong>
          </div>
          <p v-if="m.tripIn !== null" class="bo-warning">Quedan {{ m.tripIn }} min de sobrecarga antes del próximo corte automático.</p>
          <dl class="bo-values">
            <div><dt>Aporte disponible</dt><dd>{{ decimal(m.available) }} MW</dd></div>
            <div><dt>Demanda total</dt><dd>{{ decimal(m.demand) }} MW</dd></div>
            <div><dt>En uso, con picos de arranque</dt><dd>{{ decimal(m.load) }} MW</dd></div>
            <div><dt>Usuarios con servicio</dt><dd>{{ count(m.users - m.offline) }} / {{ count(m.users) }}</dd></div>
            <div><dt>Protecciones activadas</dt><dd>{{ game.stats.trips }}</dd></div>
          </dl>
          <div v-for="item in services" :key="item.id" class="bo-guide bo-resource" :class="{ 'bo-warn': item.value<=30 }">
            <component :is="item.icon" :size="20" /><div>
              <h3>{{ item.title }} <span>{{ Math.round(item.value) }} %</span></h3>
              <progress :max="100" :value="item.value" :aria-label="item.title" />
              <p>{{ item.info }}</p>
              <button v-if="item.zone" class="bo-goto" @click="emit('select', item.zone.id)">Ver {{ item.zone.name }} <ArrowUpRight :size="14" /></button>
            </div>
          </div>
        </template>

        <template v-else-if="view === 'report'">
          <div class="bo-replay-nav">
            <button class="bo-tab" :aria-pressed="!replay" @click="replay=false">Resumen</button>
            <button class="bo-tab" :aria-pressed="replay" @click="replay=true">Repetición por sector</button>
          </div>
          <Replay v-if="replay" :game="game" :city="city" :story="story"/>
          <template v-else>
          <article class="bo-paper">
            <div><b>{{ profile?.newspaper || city.name }}</b><span>Edición de cierre</span></div>
            <h3>{{ report.headline }}</h3>
            <p>{{ report.summary }}</p>
          </article>
          <div class="bo-result">
            <div class="bo-grade">
              <div :style="{ '--arc': report.score * 3.6 + 'deg' }"><strong>{{ report.score }}</strong><span>de 100</span></div>
              <span v-if="report.score > previousBest"><Trophy :size="14" /> Nueva marca</span>
              <small>Récord · {{ best }}</small>
            </div>
            <div class="bo-breakdown">
              <div v-for="part in report.parts" :key="part.label">
                <span>{{ part.label }}</span><progress :max="part.max" :value="part.points" :aria-label="part.label" /><b>{{ part.points }} / {{ part.max }}</b>
              </div>
            </div>
          </div>
          <dl class="bo-values bo-summary">
            <div><dt><Clock3 :size="15" /> Corte promedio por usuario</dt><dd>{{ duration(report.averageOutage) }}</dd></div>
            <div><dt><Users :size="15" /> Mayor espera · {{ zoneNames[report.worstZone] }}</dt><dd>{{ duration(report.worstOutage) }}</dd></div>
            <div><dt><Truck :size="15" /> Averías reparadas</dt><dd>{{ game.stats.repairs }} / {{ game.stats.faults }}</dd></div>
            <div><dt><ClipboardList :size="15" /> Cortes automáticos</dt><dd>{{ game.stats.trips }}</dd></div>
          </dl>
          </template>
          <div class="bo-actions">
            <button class="bo-secondary" @click="emit('home')"><House :size="16" /> Volver al inicio</button>
            <button class="gold" @click="emit('reset')"><RotateCcw :size="16" /> Volver a jugar</button>
          </div>
        </template>
      </div>
    </section>
  </dialog>
</template>
