<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  Network, Smartphone, PhoneCall, Activity, ArrowRight, ArrowUpRight, AudioLines, BookOpen, ChevronRight, CircleCheck, CircleHelp,
  ClipboardList, Clock3, Compass, Droplets, Gauge, Goal, HeartPulse, House, Landmark, Layers3,
  MapPin, MountainSnow, Newspaper, Pause, Radio, RotateCcw, Settings2, Smile, Sparkles, Trees,
  TriangleAlert, Trophy, Truck, Users, Volume2, VolumeX, X, Zap,
} from 'lucide-vue-next'
import type { Dialog, session } from './session'
import type { GeoData } from './geo/types'
import {episodes} from './content'
import {labels,numberOf} from './campaign'
import {cityMaps} from './geo'
import Replay from './Replay.vue'
import MissionPanel from './MissionPanel.vue'
import {Flag,Waves,GraduationCap,Sunrise} from 'lucide-vue-next'
import ClosingPress from './phone/ClosingPress.vue'
import { formatTime } from './core'
import { count, decimal, duration, signed, zoneMode } from './ui'
import './dialogs.css'
import {familySummary} from './family/engine'
import {teamSummary} from './core/teams'
import {Siren,MessagesSquare} from 'lucide-vue-next'
import Portrait from './phone/Portrait.vue'

const props = defineProps<{ s: ReturnType<typeof session>; landmarks: GeoData['landmarks']; veroEnabled:boolean }>()
const emit = defineEmits<{
  close: []
  show: [name: Dialog]
  select: [id: string]
  place: [i: number]
  home: []
  reset: []
  campaign: [index:number]
  finale: []
  tour: []
  toggleVero: []
}>()
const {
  engine, city, story, game, metrics: m, dialog, intro, stored, report, previousBest,
  best, sound, calm, warning, act,
} = props.s
const profile=cityMaps[city.id]
const { enabled,voiceEnabled,voiceLevel,autoPause } = sound
const root = ref<HTMLDialogElement>()
const heading = ref<HTMLHeadingElement>()
const scroll = ref<HTMLDivElement>()
const replay = ref(false)
const decision = computed(() => !intro.value ? game.value.decision : null)
const view = computed(() => {
 const d=dialog.value
 return decision.value?'decision':(d==='phone'||d==='campaign'||d==='grid'||d==='street'||d==='crisis'||d==='family'||d==='finale'||d==='training'||d==='generation')?null:d
})
const {chapter,run}=props.s
const later=episodes[chapter+1]
const isCall=computed(()=>!!decision.value&&/intend|municip|FM |defensa civil|comercio/i.test(decision.value.from))
const closing=computed(()=>{
 const g=game.value
 const c=g.claim
 if(!c||!g.finished)return ''
 const name=c.from.split(' · ')[0]
 const state=g.zones[c.zone].mode
 const phrase=c.status==='clear'||c.status==='fixed'?
   (state==='full'?'Ya hay luz de este lado. Gracias por volver a preguntar.':state==='limited'?'Vino el equipo. Falta que vuelva la otra mitad de la cuadra.':'El equipo hizo su parte. ¿Cuándo le toca volver al barrio?'):
   c.status==='pending'?'Nos quedamos esperando. ¿Alguien anotó nuestra dirección?':'La camioneta sigue en la esquina. Me quedo hasta que terminen.'
 return name+' · «'+phrase+'»'
})
const titles = {
  mission: 'Misión de guardia',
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
  mission: Flag,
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
  { icon: Gauge, title: 'Cuidá el margen', body: 'Si queda en rojo, pausá y limitá un sector. Tenés 5 minutos de tolerancia en toda la guardia. Después, el déficit baja tu puntaje aunque evites un corte. Con 20 minutos de sobrecarga acumulada actúa la protección.' },
  { icon: Zap, title: 'Devolvé la luz por etapas', body: 'Compará los minutos sin luz. Al reconectar, muchos equipos arrancan juntos. La previsión incluye ese pico de hasta 15 minutos. Esperá a que baje antes de seguir.' },
  { icon: Truck, title: 'Despachá las cuadrillas', body: 'Una avería local necesita reparación. Elegí la zona afectada, enviá un equipo y esperá el aviso. Cuando termine, reconectá el sector desde su ficha.' },
  { icon: HeartPulse, title: 'Cuidá el agua y el hospital', body: 'Revisá las reservas y repartí las restricciones. Cada minuto al 50 % equivale a medio minuto de corte. Las decisiones por radio detienen el reloj hasta que respondas.' },
]
const keys = [
  ['H','Pista de Vero'], ['G','Misión'], ['E','Origen de la energía'],
  ['F', 'Familia'], ['V', 'Ver la cuadra'], ['C', 'Tránsito y señal'],
  ['Enter', 'Comenzar'], ['Espacio', 'Pausa o marcha'], ['1 · 2 · 4', 'Velocidad'],
  ['T', 'Teléfono'], ['U', 'Unifilar'], ['R', 'Radio'], ['L', 'Sectores'], ['M', 'Sonido'], ['Esc', 'Cerrar ventana'],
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
          <component :is="isCall?PhoneCall:symbols[view]" :size="16" />
          <span>{{ isCall?'Llamada · ':'' }}{{ label }}</span>
          <time v-if="!intro">{{ m.time }}</time>
        </div>
        <h2 id="bo-modal-title" ref="heading" tabindex="-1">{{ decision?.title ?? titles[view] }}</h2>
        <button v-if="!decision" class="icon bo-dismiss" aria-label="Cerrar ventana" @click="dismiss"><X :size="19" /></button>
      </header>

      <div ref="scroll" class="bo-scroll">
        <template v-if="decision">
          <div v-if="isCall" class="call-band"><span><PhoneCall :size="17"/></span><b>En línea</b><i v-for="k in 30" :key="k" :style="{'--bar':(4+(k*k*11)%18)+'px','animation-delay':(-k*.08)+'s'}"></i></div>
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
          <div v-if="s.goal.value" class="bo-guide"><GraduationCap :size="19"/><div><h3>Pedile una pista a Vero</h3><p>Tocá su retrato o apretá H durante el turno. Desde el menú podés repetir la guía en el mapa o desactivar las sugerencias automáticas. La práctica de tres minutos es independiente.</p></div></div>
          <div v-for="step in instructions" :key="step.title" class="bo-guide">
            <component :is="step.icon" :size="19" /><div><h3>{{ step.title }}</h3><p>{{ step.body }}</p></div>
          </div>
          <div class="bo-guide">
            <MapPin :size="19" /><div><h3>Recorré el mapa</h3><p>Arrastrá para moverte. Usá la rueda, los botones de zoom o dos dedos para acercarte. Tocá un sector para operarlo o una referencia para conocer el lugar.</p></div>
          </div>
          <div v-if="game.family" class="bo-guide"><MessagesSquare :size="19"/><div><h3>Hay un mensaje de casa</h3><p>Tu familia vive en el Sur. En el teléfono podés contestar, avisar que se organicen o dar tu palabra. En una hora comprueban si volvió la luz. El vínculo familiar es independiente de la confianza pública. Tocá un sector y elegí Ver la cuadra para mirar desde la calle.</p></div></div>
          <div v-if="game.crisis" class="bo-guide"><Siren :size="19"/><div><h3>Anticipá las demoras</h3><p>Con un corte de 10 minutos fallan los semáforos. A los 35 se demoran los mensajes y a los 75 hay protestas. Desde Tránsito y señal podés abrir un corredor durante 45 minutos antes de enviar a los equipos. La luz plena normaliza la situación por etapas.</p></div></div>
          <div v-if="game.crews[0]?.team" class="bo-guide"><Truck :size="19"/><div><h3>Elegí quién va</h3><p>Compará los tiempos de los especialistas o usá el envío rápido. El apoyo de Don Cacho cubre una sola salida. Las horas extra aceleran la tarea pero cansan. En Cuadrillas, un descanso de 20 minutos recupera al equipo.</p></div></div>
          <div class="bo-guide"><Smartphone :size="19"/><div><h3>Escuchá a los vecinos</h3><p>En el teléfono tenés llamadas, noticias, radio y pronóstico. Una cuadra puede seguir apagada aunque el sector figure con luz. Mandá un equipo a verificar. Si hay daño puntual, se queda para repararlo.</p></div></div>
          <div v-if="city.id==='tucuman'" class="bo-guide"><Newspaper :size="19"/><div><h3>Tres miradas sobre la guardia</h3><p>En Teléfono → Prensa compará las tapas de La Garcheta, el tucumeño y Sintexto Tucumán. En Entrevistas, seguí la llamada entre las tres empresas y llevá sus versiones al ERSEPT. También podés consultar el archivo real, tocar la ilustración para ir al sector y cambiar de diario al cierre.</p></div></div>
          <div class="bo-guide"><Radio :size="19"/><div><h3>Tu palabra al aire</h3><p>Una vez por turno podés prometer luz plena en una hora desde la ficha de un sector restringido. La confianza sube 8 puntos si cumplís y baja 8 si fallás.</p></div></div>
          <div class="bo-guide"><Network :size="19"/><div><h3>Operación avanzada</h3><p>Elegila en Campaña. Abrí el unifilar con U. Si una estación se calienta, transferí un sector o usá el generador. Tras un disparo, esperá que enfríe, rearmala y reconectá por etapas.</p></div></div>
          <div class="bo-keys"><span v-for="key in keys" :key="key[0]"><kbd>{{ key[0] }}</kbd> {{ key[1] }}</span></div>
          <button class="gold bo-full" @click="dismiss">Entendido <ArrowRight :size="17" /></button>
        </template>

        <template v-else-if="view==='mission'&&s.goal.value">
          <MissionPanel :chapter="chapter" :goal="s.goal.value" :record="s.highest.value"/>
          <button class="gold bo-full" @click="dismiss">Volver al tablero <ArrowRight :size="17"/></button>
        </template>
        <template v-else-if="view === 'menu' || view === 'options'">
          <p v-if="!intro" class="current-turn">{{numberOf(chapter)}} · {{story.title}}<br>{{run.classic?'Edición original':labels[run.difficulty]+' · '+(run.advanced?'Avanzado':'Simple')+' · Semilla '+run.seed}}</p>
          <div class="bo-links">
            <button v-if="!intro&&s.goal.value" data-vero-replay @click="emit('tour')"><Portrait name="Vero"/><span>Recorrer el tablero con Vero<small>Guía en pausa sobre tu partida actual</small></span><ChevronRight :size="16"/></button>
            <button v-if="s.goal.value" data-vero-toggle role="switch" :aria-checked="veroEnabled" aria-label="Sugerencias de Vero" @click="emit('toggleVero')"><CircleHelp :size="18"/><span>Sugerencias de Vero<small>{{veroEnabled?'Si te quedás sin actuar o surge un problema':'Solo cuando le pidas una pista'}}</small></span><span class="bo-switch" /></button>
            <button v-if="!intro&&s.goal.value" @click="emit('show','mission')"><Flag :size="18"/><span>Misión de guardia<small>{{s.goal.value.title}}</small></span><ChevronRight :size="16"/></button>
            <button v-if="!intro&&game.sources" @click="emit('show','generation')"><Waves :size="18"/><span>Origen de la energía<small>Aportes y reserva hidroeléctrica</small></span><ChevronRight :size="16"/></button>
            <button @click="emit('show','training')"><GraduationCap :size="18"/><span>Práctica con Vero<small>3 min · Tu guardia sigue en pausa</small></span><ChevronRight :size="16"/></button>
            <button v-if="!intro&&game.family" @click="emit('show','family')"><MessagesSquare :size="18"/><span>La familia<small>Mamá, Fede y vos · Sur</small></span><ChevronRight :size="16"/></button>
            <button v-if="!intro&&game.crisis" @click="emit('show','crisis')"><Siren :size="18"/><span>Tránsito y señal<small>Cruces, antenas y desvíos</small></span><ChevronRight :size="16"/></button>
            <button v-if="!intro" @click="emit('show','phone')"><Smartphone :size="18"/><span>Teléfono de guardia<small>Vecinos, llamados, FM del Parque y noticias</small></span><ChevronRight :size="16"/></button>
            <button v-if="!intro&&game.grid" @click="emit('show','grid')"><Network :size="18"/><span>Diagrama unifilar</span><ChevronRight :size="16"/></button>
            <button role="switch" :aria-checked="enabled" aria-label="Sonido" @click="sound.toggle">
              <component :is="enabled?Volume2:VolumeX" :size="18" /><span>Sonido<small>Ambiente de la central, voz y avisos</small></span><span class="bo-switch" />
            </button>
            <template v-if="s.goal.value">
              <button role="switch" :aria-checked="voiceEnabled" aria-label="Voz de Vero" @click="sound.toggleVoice" data-voice-toggle>
                <AudioLines :size="18"/><span>Voz de Vero<small>{{ !enabled?'El sonido general está silenciado':voiceEnabled?'Escuchá las pistas durante la guardia':'Solo texto y flechas' }}</small></span><span class="bo-switch" />
              </button>
              <div v-if="voiceEnabled" class="bo-volume">
                <label for="vero-volume">Volumen de Vero</label>
                <input id="vero-volume" type="range" min="0" max="100" step="5" :value="voiceLevel" @input="sound.volume(($event.target as HTMLInputElement).valueAsNumber)">
                <output for="vero-volume">{{voiceLevel}} %</output>
              </div>
              <button v-if="veroEnabled" role="switch" :aria-checked="autoPause" aria-label="Pausa de emergencia" @click="sound.togglePause" data-voice-pause>
                <Pause :size="18"/><span>Pausa de emergencia<small>Al detectar déficit o recalentamiento a 2× o 4×</small></span><span class="bo-switch" />
              </button>
            </template>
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
          <p class="bo-lead">Vas a reemplazar la guardia de las {{ formatTime(story, (intro ? stored?.minute : game.minute) ?? s.savedMinute) }} por una nueva a las {{ formatTime(story,0) }}. Tu mejor puntaje se conserva.</p>
          <div class="bo-actions">
            <button class="bo-secondary" @click="dismiss">Cancelar</button>
            <button class="gold" @click="emit('reset')"><RotateCcw :size="16" /> Reiniciar turno</button>
          </div>
        </template>

        <template v-else-if="view === 'credits'">
          <p class="bo-lead">BLACKOUT es una obra de ficción y sátira ambientada en {{ city.name }}. La red, las cifras y los incidentes son parte del juego. Las entrevistas, acusaciones y respuestas son inventadas. Ninguna declaración del juego debe atribuirse a una persona o institución real.</p>
          <p>Las marcas y nombres comerciales pertenecen a sus respectivos titulares. Las menciones a EDET, TRANSNOA, TRANSENER, ERSEPT y otras entidades tienen fines narrativos. El juego es independiente y no cuenta con su patrocinio ni aval. Los diarios del juego son parodias.</p>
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
            <AudioLines :size="20" /><div><h3>Sonido</h3><p>Ambiente, festejo de la cuadra y micros de la radio generados con Sound. Señales de la consola sintetizadas en el navegador.</p></div>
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
          <MissionPanel v-if="s.goal.value" :chapter="chapter" :goal="s.goal.value" :stars="s.stars.value" :record="s.highest.value"/>
          <button v-if="s.complete.value" class="season-replay" data-finale-open @click="emit('finale')"><Sunrise :size="18"/>Volver a ver el fin del verano <ChevronRight :size="15"/></button>
          <ClosingPress :s="s" :neighbor="closing"/>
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
            <div v-if="game.pledge"><dt><Radio :size="15"/> Palabra al aire · {{zoneNames[game.pledge.zone]}}</dt><dd>{{game.pledge.status==='kept'?'Cumplida':'Incumplida'}}</dd></div>
            <div><dt><ClipboardList :size="15" /> Cortes automáticos</dt><dd>{{ game.stats.trips }}</dd></div>
            <div><dt><Gauge :size="15" /> Tiempo en déficit</dt><dd>{{ game.stats.deficitMinutes }} min</dd></div>
          </dl>
          <p v-if="game.stats.deficitMinutes>5" class="bo-lead">Pasaste {{ game.stats.deficitMinutes-5 }} min en rojo después de la tolerancia. La duración afecta a Red y la demanda sin respaldo afecta a Continuidad.</p>
          <div class="ur-after" v-if="game.family||game.crisis">
            <p v-if="game.family"><House :size="16"/>{{familySummary(game)}}</p>
            <p v-if="game.crews[0]?.team"><Truck :size="16"/>{{teamSummary(game)}}</p>
            <p v-if="game.crisis"><Siren :size="16"/>Pico de sectores con demoras · {{game.crisis.stats.peak}} de {{city.zones.length}}. Corredores abiertos · {{game.crisis.stats.corridors}}. Protestas · {{game.crisis.stats.protests}}.</p>
          </div>
          </template>
          <div class="bo-actions">
            <button class="bo-secondary" @click="emit('home')"><House :size="16" /> Volver al inicio</button>
            <button class="bo-secondary" @click="emit('reset')"><RotateCcw :size="16" /> Repetir</button>
            <button class="gold" @click="emit('campaign',later?chapter+1:0)">{{later?'Siguiente guardia':'Ver campaña'}}<ArrowRight :size="16" /></button>
          </div>
        </template>
      </div>
    </section>
  </dialog>
</template>
