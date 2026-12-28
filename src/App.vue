<script setup lang="ts">
import {computed,ref,onMounted,nextTick,onUnmounted,watch} from 'vue'
import {
  ArrowLeft, ArrowRight, BookOpen, ChevronRight, Clock3, Cloud, CloudLightning, CloudRain, SkipForward,
  Smartphone, Network, Layers3, Info, List, Map as MapIcon, MapPin, Menu, Moon, Pause, Play, Radio,
  RotateCcw, SlidersHorizontal, Sun, TriangleAlert, Truck, Volume2, VolumeX, X, Zap, Siren, PartyPopper,
  GraduationCap, ArrowUpRight,
} from 'lucide-vue-next'
import MapView from './MapView.vue'
import OfflineStatus from './OfflineStatus.vue'
import Operations from './Operations.vue'
import Dialogs from './Dialogs.vue'
import {session,type Dialog} from './session'
import {decimal,temps,type Layer} from './ui'
import {formatTime,type Command} from './core'
import {cityMaps} from './geo'
import {episodes} from './content'

import {numberOf,labels,variantOf,type Playback} from './campaign'
import Phone from './Phone.vue'
import Grid from './Grid.vue'
import Campaign from './Campaign.vue'
import Urban from './Urban.vue'
import Street from './street/Street.vue'
import FamilyNote from './FamilyNote.vue'
import {unreadFamily} from './family/engine'
import {activeZones} from './core/crisis'
import './urban.css'
import Training from './Training.vue'
import Generation from './Generation.vue'
import Finale from './Finale.vue'
import VeroCoach from './coach/VeroCoach.vue'
import { useVero } from './coach/useVero'
import Portrait from './phone/Portrait.vue'
import RadioBanner from './rhythm/RadioBanner.vue'

const props=defineProps<{playback:Playback}>()
const emit=defineEmits<{launch:[p:Playback]}>()
const run=props.playback.run
const s=session(run)
const {
 city,story,engine,game,metrics:m,stored,warning,sound,calm,intro,paused,speed,dialog,best,timeText,play,toHome,act,setSpeed,save
}=s
const district=cityMaps[city.id]??{region:city.name,places:[city.name]}
const chapter=numberOf(run.chapter)
const menuChapter=ref(run.chapter)
const fromCampaign=ref(false)
function replayFinale(){
 if(!s.complete.value)return
 fromCampaign.value=dialog.value==='campaign'
 dialog.value='finale'
}
function closeFinale(){
 dialog.value=fromCampaign.value?'campaign':'report'
 fromCampaign.value=false
}
const outstanding=computed(()=>Math.max(0,game.value.messages.length-s.readId.value)+unreadFamily(game.value))
const troubled=computed(()=>activeZones(game.value))
const streetId=ref('')
const urbanId=ref('')
const restored=computed(()=>city.zones.find(x=>x.id===s.cheerZone.value&&game.value.zones[x.id].mode==='full'))
function openStreet(id:string){
 if(intro.value||city.id!=='tucuman'||!game.value.zones[id])return
 streetId.value=id
 const fromCity=dialog.value==='crisis'
 open('street')
 if(fromCity){urbanId.value=id;noted.value='crisis'}
}
function openUrban(id=''){
 if(!game.value.crisis||intro.value)return
 urbanId.value=id
 open('crisis')
}
const thermal=computed(()=>engine.grid(game.value)?.alert??'')
const pendingClaim=computed(()=>game.value.claim?.status==='pending')
const currentForecast=computed(()=>s.forecast.filter(f=>f.at<=game.value.minute).at(-1)?.text)
const showCampaign=(index=run.chapter)=>{menuChapter.value=index;open('campaign')}
function onRead(id:number){s.readId.value=id;save()}
document.title='BLACKOUT · '+city.name
const map=ref<InstanceType<typeof MapView>>()
const loaded=ref(false),explore=ref(false)
const layer=ref<Layer>('grid'), selected=ref('')
const vero=useVero(s,selected,layer,()=>map.value?.fit())
const coachCard=vero.card
function tour(){
 noted.value=null
 dialog.value=null
 vero.startTour()
}
function operate(cmd:Command){
 const previous=game.value
 const before=m.value.margin
 act(cmd)
 if(game.value!==previous)vero.applied(cmd,before)
}
const enabled=sound.enabled
const forecast=(cmd:Command)=>engine.preview(game.value,cmd)
const modes=[{id:'grid',label:'Red eléctrica',icon:Zap},{id:'crew',label:'Cuadrillas',icon:Truck},{id:'places',label:'Lugares',icon:MapPin}] as const
const weather={sun:Sun,cloud:Cloud,storm:CloudLightning,rain:CloudRain,clear:Moon}
const faulty=computed(()=>city.zones.filter(z=>game.value.zones[z.id].fault&&!m.value.zones[z.id].crew))
const showDecision=computed(()=>!intro.value&&!!game.value.decision)
const isDialog=computed(()=>!!dialog.value||showDecision.value)
const end=formatTime(story,story.duration)
const noted=ref<Dialog|null>(null)
const hourLabel=computed(()=>m.value.day?'Día '+(m.value.day+1):story.date)
const alarm=computed(()=>m.value.margin<0?'Déficit de '+decimal(-m.value.margin)+' MW · Protección en '+m.value.tripIn+' min':
 faulty.value.length?faulty.value.length+' '+(faulty.value.length===1?'avería pendiente':'averías pendientes')+' · '+m.value.freeCrews+' equipos libres':'')
watch(s.blocked,conflict=>{if(conflict){noted.value=null;dialog.value=null}})
function start(resume=false,confirmed=false){
 if(!loaded.value)return
 if(!resume&&!confirmed&&s.hasSave.value&&dialog.value!=='reset'){open('reset');return}
 explore.value=false;selected.value='';layer.value='grid';play(resume)
 vero.begin()
 map.value?.fit()
}
function retryVariant(){
 if(!s.blocked.value)emit('launch',{run:variantOf(run),start:true,resume:false})
}
function reloadCurrent(){location.reload()}
function home(){
 noted.value=null;selected.value='';layer.value='grid';explore.value=false;toHome()
}
function open(name:Dialog){
 if(s.blocked.value||showDecision.value)return
 if(name==='crisis'&&dialog.value==='menu')urbanId.value=''
 if(name==='phone'||name==='family')sound.hush()
 noted.value=dialog.value==='report'&&name==='campaign'?'report':dialog.value==='menu'&&name!=='menu'?'menu':null
 dialog.value=name
 if(!intro.value) save()
 sound.cue('key')
}
function back(){
 if(showDecision.value)return
 if(dialog.value==='report'){home();return}
 dialog.value=noted.value;noted.value=null
}
function select(id:string){
 if(intro.value||!id||game.value.finished)return
 selected.value=id
 if(layer.value==='places')layer.value='grid'
 dialog.value=null;noted.value=null
 sound.cue('key')
 void nextTick(()=>map.value?.locate(id))
}
function changeLayer(l:Layer){
 layer.value=l;selected.value='';sound.cue('key')
 if(l==='places')map.value?.fit()
}
function showPlace(i:number){
 dialog.value=null
 if(intro.value)explore.value=true
 changeLayer('places')
 void nextTick(()=>map.value?.focusLandmark(i))
}
function toggleExplore(){
 selected.value='';explore.value=!explore.value
 layer.value=explore.value?'places':'grid'
}
function key(e:KeyboardEvent){
 if(s.blocked.value||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 const k=e.key.toLowerCase()
 if(isDialog.value)return
 if(k==='escape'&&coachCard.value){
   e.preventDefault()
   vero.dismiss()
   return
 }
 if(k==='escape'){
   if(explore.value)toggleExplore()
   else if(selected.value)selected.value=''
   else if(layer.value!=='grid')changeLayer('grid')
   else if(!intro.value)open('menu')
 }
 if(k==='m')sound.toggle()
 if(k==='?')open('help')
 if(intro.value&&k==='enter'&&!explore.value&&!(e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement)){
   e.preventDefault()
   start(!!stored.value)
 }
 if(intro.value)return
 if(k===' '){
   if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&e.target.matches('.sector,.place,.mode-row,.list-row,[data-mission],[data-generation],[data-advance],[data-stop],.radio-banner,[data-vero-help],[data-quick],.plain.back'))return
   e.preventDefault();setSpeed()
 }
 if(['1','2','4'].includes(k))setSpeed(Number(k))
 if(k==='r')open('log')
 if(k==='h')vero.help()
 if(k==='t')open('phone')
 if(k==='f'&&game.value.family)open('family')
 if(k==='c')openUrban(selected.value)
 if(k==='v')openStreet(selected.value||game.value.family?.zone||'')
 if(k==='u'&&game.value.grid)open('grid')
 if(k==='e'&&game.value.sources)open('generation')
 if(k==='g'&&s.goal.value)open('mission')
 if(k==='l')open('list')
}
watch(()=>game.value.claim?.status,(next,old)=>{
 if(!intro.value&&next==='pending'&&!old&&!dialog.value&&!paused.value){paused.value=true;save()}
})
// La recuperación se celebra una vez en la partida activa, nunca al cargarla.
const recoveredCity=ref(false)
let celebrated=false, clearRecovery=0
watch(game,(now,before)=>{
   if(intro.value||story.id!=='blackout'||now.minute<324)return
   if(m.value.offline||m.value.margin<0){recoveredCity.value=false;return}
   if(celebrated||now.finished||!before.minute)return
   const prior=engine.metrics(before)
   if(!prior.offline&&prior.margin>=0)return
   celebrated=true
   recoveredCity.value=true
   if(!s.cheerZone.value)void sound.celebrate()
   clearRecovery=window.setTimeout(()=>recoveredCity.value=false,7600)
 })
watch(intro,()=>{celebrated=false;recoveredCity.value=false;window.clearTimeout(clearRecovery)})
watch(loaded,ok=>{
 if(!ok)return
 if(props.playback.start)start(props.playback.resume&&!!stored.value,!props.playback.resume)
 else if(new URLSearchParams(location.search).get('mapa')==='1')toggleExplore()
})
onMounted(()=>window.addEventListener('keydown',key))
onUnmounted(()=>{window.clearTimeout(clearRecovery);window.removeEventListener('keydown',key)})
</script>

<template>
<div class="shell" :class="{opening:intro&&!explore,playing:!intro,exploring:explore,calm,relit:recoveredCity,expanded:!!selected||layer==='crew',details:!!selected}">
 <MapView ref="map" :city="city" :story-start="story.start" :intro="intro" :game="game" :metrics="m" :calm="calm" :selected="selected" :layer="layer" :panel="!!selected" :explore="explore"
   :paused="!s.active.value" @street="openStreet" @ready="loaded=true" @close="selected=''" @select="select" @explore="toggleExplore" @credit="open('credits')"/>
 <div v-if="intro" class="coverGradient"></div>
 <header v-if="intro" class="titlebar">
   <button v-if="explore" class="text-action glass" @click="toggleExplore"><ArrowLeft :size="16"/> Volver al inicio</button>
   <template v-else>
     <div class="station"><span class="station-mark"><Zap fill="currentColor" :size="20" :stroke-width="2.4"/></span>Centro de control <i></i> <b>{{district.region}}</b></div>
     <OfflineStatus/>
   </template>
   <div class="group">
     <button v-if="!explore" class="icon" aria-label="Cómo jugar" title="Cómo jugar (?)" @click="open('help')"><BookOpen :size="17"/></button>
     <button v-if="!explore&&stored" class="icon" aria-label="Explorar mapa" title="Explorar mapa" @click="toggleExplore"><MapIcon :size="18"/></button>
     <button v-if="explore" class="text-action glass" aria-label="Lugares de referencia" @click="open('atlas')"><List :size="17"/> <span>Lugares</span></button>
     <button class="icon" :aria-label="enabled?'Silenciar':'Activar sonido'" :title="enabled?'Silenciar (M)':'Activar sonido (M)'" @click="sound.toggle"><Volume2 v-if="enabled" :size="18"/><VolumeX v-else :size="18"/></button>
     <button class="icon" aria-label="Ajustes" title="Ajustes" @click="open('options')"><SlidersHorizontal :size="18"/></button>
   </div>
 </header>
 <template v-if="intro&&!explore">
   <main class="welcome">
     <div class="logo title" aria-label="Blackout"><span>BLACK</span><span>OUT</span><svg viewBox="0 0 49 128" aria-hidden="true"><path d="M41 0 5 67h14L6 127l40-76H31Z" fill="currentColor"/></svg></div>
     <div class="subbrand">{{city.name}}</div>
     <div class="teaser">
       <div class="edition"><span class="dot"></span> Guardia {{chapter}} / {{numberOf(episodes.length-1)}} <span class="hair"></span> {{story.date}}</div>
       <h1>{{story.title}}</h1>
       <p>{{story.intro}}</p>
       <div class="meta">
        <span><Clock3 :size="15"/>{{formatTime(story,0)}} – {{end}}</span>
        <span><component :is="weather[m.weather]" :size="16"/>{{Math.round(m.temperature)}} °C</span>
        <span><MapPin :size="15"/>{{city.zones.length}} sectores</span>
       </div>
     </div>
     <div class="entrance">
      <button class="gold begin" :disabled="!loaded" @click="start(!!stored)">
       <Play v-if="loaded" :size="18" fill="currentColor"/><span v-else class="spin"></span>
       {{!loaded?'Preparando ciudad':stored?'Continuar guardia':'Iniciar guardia'}}
       <small v-if="stored&&loaded">{{formatTime(story,stored.minute)}}</small><ArrowRight v-else :size="20"/>
      </button>
      <button class="choose-story" @click="showCampaign()">
       <Layers3 :size="17"/><strong>Campaña</strong>
       <span>{{run.classic?'Original':labels[run.difficulty]}} · {{run.advanced?'Avanzado':'Simple'}}</span><ChevronRight :size="16"/>
      </button>
      <div class="sub-actions">
       <button v-if="stored" class="text-action" @click="start(false)"><RotateCcw :size="16"/>Nueva guardia</button>
       <button class="text-action practice-open" data-practice-open @click="open('training')"><GraduationCap :size="17"/>Práctica con Vero <span>3 min</span></button>
       <button v-if="!stored" class="text-action" @click="toggleExplore"><MapIcon :size="16"/>Explorar mapa</button>
      </div>
      <button class="fiction-note" @click="open('credits')" aria-label="Ficción y uso de marcas. Ver créditos">
        <Info :size="14" aria-hidden="true"/><span><b>Obra de ficción.</b> Las marcas pertenecen a sus titulares. Los diálogos y las entrevistas son inventados.</span>
      </button>
      <a class="author-link" href="https://maxisimonazzi.com.ar/" target="_blank" rel="noopener noreferrer">
        Desarrollado por <strong>Maxi Simonazzi</strong><ArrowUpRight :size="14" aria-hidden="true"/>
      </a>
     </div>
   </main>
   <div class="opening-footer">
     <span v-if="best">Mejor guardia · {{best}}/100</span>
     <span v-else><template v-for="(place,i) in district.places" :key="place"><i v-if="i"></i>{{place}}</template></span>
   </div>
 </template>
 <div v-if="intro&&explore" class="explore-help glass">
   <MapPin :size="17"/><span>{{map?.atlas?.geo.landmarks.length}} referencias · Seleccioná un ícono</span>
 </div>

 <template v-if="!intro">
 <header class="gamebar" :class="{'with-vero':vero.supported}">
   <div class="game-title"><Zap fill="currentColor" :size="23"/><b>BLACKOUT</b><span>{{city.name}}</span></div>
   <div class="clock">
    <div class="time"><strong>{{timeText}}</strong><small>{{hourLabel}}</small></div>
    <div class="speed">
     <button data-vero-clock :class="{on:paused}" :aria-label="paused?'Reanudar':'Pausar'" title="Pausa · Espacio" @click="setSpeed()"><Play v-if="paused" :size="15" fill="currentColor"/><Pause v-else :size="15" fill="currentColor"/></button>
     <button v-for="v in [1,2,4]" :key="v" :aria-label="'Velocidad ' + v" :class="{on:!paused&&speed===v}" @click="setSpeed(v)">{{v}}×</button>
     <button class="skip-ahead" data-advance :disabled="!!vero.stage.value" title="Avanzar hasta el próximo incidente y pausar" aria-label="Avanzar al próximo incidente" @click="s.rhythm.advance">
       <SkipForward :size="16" fill="currentColor"/><span>Próximo aviso</span>
     </button>
    </div>
   </div>
   <button class="conditions" :title="currentForecast||temps[m.weather]" aria-label="Pronóstico y teléfono" @click="open('phone')">
     <component :is="weather[m.weather]" :size="23"/><span>{{Math.round(m.temperature)}}°<span class="celsius">C</span></span><small>{{temps[m.weather]}}</small>
   </button>
   <div class="group">
    <button v-if="vero.supported" data-vero-help class="vero-help" :aria-label="vero.stage.value?'Ubicar el paso de Vero':'Pedirle una pista a Vero'" title="Vero · Pedir una pista (H)" @click="vero.help"><Portrait name="Vero"/><b>Vero</b><kbd>H</kbd></button>
    <button v-if="game.grid" class="icon wiring" :class="{urgent:thermal}" aria-label="Unifilar" title="Unifilar (U)" @click="open('grid')"><Network :size="17"/></button>
    <button class="icon phone-toggle" :class="{attention:pendingClaim}" aria-label="Teléfono" title="Teléfono (T)" @click="open('phone')">
      <Smartphone :size="18"/><i v-if="outstanding">{{outstanding>9?'9+':outstanding}}</i>
    </button>
    <button class="icon mute" :aria-label="enabled?'Silenciar':'Activar sonido'" @click="sound.toggle"><Volume2 v-if="enabled" :size="17"/><VolumeX v-else :size="17"/></button>
    <button class="icon" aria-label="Menú de guardia" @click="open('menu')"><Menu :size="19"/></button>
   </div>
   <span class="progress"><i :style="{width:100*game.minute/story.duration+'%'}"></i></span>
 </header>
 <Operations :city="city" :story="story" :game="game" :goal="s.goal.value" :metrics="m" :selected="selected" :layer="layer" :preview="forecast"
  @mission="open('mission')" @generation="open('generation')"
  @act="operate" @select="select" @close="selected=''" @grid="open('grid')" @phone="open('phone')" @list="open('list')" @resources="open('resources')" @show-atlas="open('atlas')" @change-layer="changeLayer" @locate="map?.frameRegion($event)"
  @urban="openUrban" @street="openStreet" @family="open('family')"/>
 <FamilyNote v-if="game.family" :game="game" :story="story" @open="open('family')"/>
 <button v-if="game.pledge?.status==='pending'" class="promise-flag glass" :class="{soon:game.pledge.due-game.minute<=10}" @click="select(game.pledge.zone)">
    <Radio :size="14"/> {{city.zones.find(z=>z.id===game.pledge?.zone)?.name}} · {{game.pledge.due-game.minute}} min
 </button>
 <div class="notices" aria-live="polite" :class="{multiple:thermal||pendingClaim}">
   <span v-if="recoveredCity&&!alarm&&!thermal&&!pendingClaim" class="notice summer-lit"><PartyPopper :size="20"/><span><b>¡Volvió a las dos ciudades!</b><small>7 de 7 · Sostené la red hasta el amanecer</small></span></span>
   <span v-else-if="restored&&!alarm&&!thermal&&!pendingClaim" class="notice back-on"><PartyPopper :size="15"/>¡Volvió! · {{restored.name}}</span>
   <button v-if="paused&&!vero.stage.value&&!(alarm&&(thermal||pendingClaim))" class="notice pause" @click="setSpeed()"><Play :size="13" fill="currentColor"/>En pausa · Reanudar</button>
   <button v-if="alarm" class="notice alarm" @click="m.margin<0?open('list'):changeLayer('crew')"><TriangleAlert :size="15"/>{{alarm}} <ChevronRight :size="13"/></button>
   <button v-if="thermal" class="notice alarm" @click="open('grid')"><Network :size="14"/>{{thermal}}</button>
   <button v-if="pendingClaim" class="notice inspection" @click="select(game.claim!.zone)"><Smartphone :size="14"/>Revisar cuadra · {{city.zones.find(z=>z.id===game.claim?.zone)?.name}} <ChevronRight :size="12"/></button>
 </div>
 <nav class="layers glass" aria-label="Capas del mapa">
   <button v-for="mode in modes" :key="mode.id" :data-vero-layer="mode.id" :aria-pressed="layer===mode.id" :class="{current:layer===mode.id}" @click="changeLayer(mode.id)">
    <component :is="mode.icon" :size="16"/>{{mode.label}}<i v-if="mode.id==='crew'&&faulty.length">{{faulty.length}}</i>
   </button>
 </nav>
 <div class="quick">
   <button v-if="game.crisis" class="icon ur-quick" :class="{urgent:troubled}" aria-label="Guardia urbana" @click="openUrban(selected)"><Siren :size="17"/><i v-if="troubled">{{troubled}}</i></button>
   <button class="icon" aria-label="Sectores" @click="open('list')"><List :size="17"/></button>
   <button class="icon" aria-label="Historial de radio" @click="open('log')"><Radio :size="17"/></button>
   <button v-if="layer==='places'" class="icon" aria-label="Índice de lugares" @click="open('atlas')"><MapPin :size="17"/></button>
 </div>
 <RadioBanner :rhythm="s.rhythm" :story="story" @open="open('log')"/>
 </template>
 <div v-if="s.blocked.value" class="conflict-cover" role="alertdialog" aria-modal="true" aria-labelledby="other-tab">
  <section class="glass">
   <h2 id="other-tab">El guardado cambió en otra pestaña</h2>
   <p>Pausamos esta copia para que no sobrescriba el avance más reciente. Cerrá esta pestaña o volvé a la portada para cargar la guardia actual.</p>
   <button class="gold" @click="reloadCurrent">Volver a cargar</button>
  </section>
 </div>
 <div v-else-if="warning" class="warning glass" role="alert"><Info :size="19"/>{{warning}}<button aria-label="Cerrar aviso" class="plain" @click="warning=''"><X :size="16"/></button></div>
 <Campaign v-if="dialog==='campaign'" :s="s" :initial="menuChapter" @launch="emit('launch',$event)" @close="back" @finale="replayFinale"/>
 <Training v-else-if="dialog==='training'" :calm="calm" @close="back"/>
 <Generation v-else-if="dialog==='generation'" :s="s" @close="back"/>
 <Finale v-else-if="dialog==='finale'" :history="s.history.value" :calm="calm" :sound-enabled="enabled" @enable="sound.toggle()" @close="closeFinale"/>
 <Phone v-else-if="dialog==='phone'||dialog==='family'" :s="s" :family-first="dialog==='family'" @close="back" @select="select" @read="onRead"/>
 <Urban v-else-if="dialog==='crisis'" :s="s" :initial="urbanId" @close="back" @select="select" @street="openStreet"/>
 <Street v-else-if="dialog==='street'" :s="s" :zone="streetId" @close="back" @select="select"/>
 <Grid v-else-if="dialog==='grid'" :s="s" :voice="sound.speak" :vero-enabled="vero.automatic.value" :start-in-practice="vero.practice.value" @close="back" @select="select"/>
 <Dialogs v-else :vero-enabled="vero.automatic.value" @tour="tour" @toggle-vero="vero.toggle" :s="s" @campaign="showCampaign" :landmarks="map?.atlas?.geo.landmarks||[]" @close="back" @show="open" @select="select" @place="showPlace" @home="home" @reset="start(false)" @variant="retryVariant" @finale="replayFinale"/>
 <VeroCoach v-if="coachCard" v-bind="coachCard" :calm="calm" :speaking="sound.speaking.value"
   :can-speak="!!vero.line.value&&enabled&&sound.voiceEnabled.value&&sound.voiceLevel.value>0"
   @repeat="vero.repeat" @dismiss="vero.dismiss" @point="vero.point" @action="vero.action"/>
</div>
</template>
