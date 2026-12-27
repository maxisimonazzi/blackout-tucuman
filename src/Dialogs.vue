<script setup lang="ts">
import {Activity,ArrowRight,ArrowUpRight,AudioLines,BookOpen,ChevronRight,CircleHelp,Compass,Dices,Download,Droplets,Flag,Goal,GraduationCap,HeartPulse,House,Landmark,Layers3,MapPin,MessagesSquare,MountainSnow,Network,Newspaper,Pause,PhoneCall,Radio,RotateCcw,Settings2,Siren,Smartphone,Smile,Sparkles,Trees,Volume2,VolumeX,Waves,X,Zap} from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import type { Dialog, session } from './session'
import type { GeoData } from './geo/types'
import {labels,numberOf} from './campaign'
import MissionPanel from './MissionPanel.vue'
import { formatTime, reserveForecast } from './core'
import { count, decimal, duration, signed, zoneMode } from './ui'
import './dialogs.css'
import GameCredits from './dialogs/GameCredits.vue'
import GuardHelp from './dialogs/GuardHelp.vue'
import ShiftReport from './dialogs/ShiftReport.vue'
import BackupPanel from './saves/BackupPanel.vue'
import RadioLog from './rhythm/RadioLog.vue'
import Portrait from './phone/Portrait.vue'

const props = defineProps<{ s: ReturnType<typeof session>; landmarks: GeoData['landmarks']; veroEnabled:boolean }>()
const emit = defineEmits<{
  close: []
  show: [name: Dialog]
  select: [id: string]
  place: [i: number]
  home: []
  reset: []
  variant: []
  campaign: [index:number]
  finale: []
  tour: []
  toggleVero: []
}>()
const {
  engine, city, story, game, metrics: m, dialog, intro, stored, sound, calm, warning, act,
} = props.s
const { enabled,voiceEnabled,voiceLevel,autoPause } = sound
const root = ref<HTMLDialogElement>()
const heading = ref<HTMLHeadingElement>()
const scroll = ref<HTMLDivElement>()
const decision = computed(() => !props.s.blocked.value&&!intro.value ? game.value.decision : null)
const view = computed(() => {
 const d=dialog.value
 return decision.value?'decision':(d==='phone'||d==='campaign'||d==='grid'||d==='street'||d==='crisis'||d==='family'||d==='finale'||d==='training'||d==='generation')?null:d
})
const {chapter,run}=props.s
const isCall=computed(()=>!!decision.value&&/intend|municip|FM |defensa civil|comercio/i.test(decision.value.from))
const titles = {
  backup: 'Copias de la campaña',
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
  backup: Download, mission: Flag,
  help: BookOpen, menu: Pause, options: Settings2, reset: RotateCcw, credits: Compass,
  log: Radio, report: Newspaper, atlas: MapPin, list: Layers3, resources: Activity, decision: AudioLines,
}
const landmarkIcons = { plaza: Landmark, park: Trees, nature: MountainSnow, stadium: Goal, historic: Landmark, city: House, other: MapPin }
const label = computed(() => decision.value?.from
  ?? (view.value === 'report' ? 'Fin de turno' : view.value === 'help' ? 'Manual de guardia' : 'Blackout · ' + city.name))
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
function dismiss() {
  if (!decision.value) emit('close')
}
function sync() {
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
                <small v-if="reserveForecast(game,item)" class="bo-estimate" :class="{'bo-warn':reserveForecast(game,item,true)}">{{ reserveForecast(game,item) }}</small>
                <small v-if="item.bonus" class="bo-estimate">Margen previsto {{ signed(engine.preview(game, { type: 'choice', id: item.id }).margin) }} MW</small>
              </span>
              <ArrowRight :size="19" />
            </button>
          </div>
        </template>

        <GuardHelp v-else-if="view==='help'" :s="s" @close="dismiss"/>
        <BackupPanel v-else-if="view==='backup'" :intro="intro"/>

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
            <button data-backup @click="emit('show','backup')"><Download :size="18"/><span>Copias de la campaña<small>{{intro?'Exportar o importar progreso':'Exportar progreso'}}</small></span><ChevronRight :size="16"/></button>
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
          <p class="bo-lead">Vas a reemplazar la guardia de las {{ formatTime(story, (intro ? stored?.minute : game.minute) ?? s.savedMinute) }} por una nueva a las {{ formatTime(story,0) }}. Tu mejor puntaje se conserva. Repetir igual mantiene la semilla {{run.seed}}. Una variante sortea otras averías.</p>
          <div class="bo-actions">
            <button class="bo-secondary" @click="dismiss">Cancelar</button>
            <button class="bo-secondary" @click="emit('reset')" data-same><RotateCcw :size="16"/> Repetir igual</button>
            <button v-if="!run.classic" class="gold" @click="emit('variant')" data-variant><Dices :size="16"/> Nueva variante</button>
          </div>
        </template>

        <GameCredits v-else-if="view==='credits'" :city="city" @close="dismiss"/>

        <RadioLog v-else-if="view==='log'" :game="game" :city="city" :story="story" @select="emit('select',$event)"/>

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
          <p v-if="m.margin<0" class="bo-warning">Después de 5 minutos de déficit acumulado, el aporte cubre el {{Math.floor(100*Math.max(0,m.available)/m.load)}} % de la carga actual. Las reservas se reponen más lento y baja la confianza.</p>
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

        <ShiftReport v-else-if="view==='report'" :s="s" @reset="emit('reset')" @variant="emit('variant')" @home="emit('home')" @campaign="emit('campaign',$event)" @finale="emit('finale')"/>
      </div>
    </section>
  </dialog>
</template>
