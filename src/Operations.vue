<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {
  RadioTower, Smartphone, Network, Activity, ArrowLeft, ChevronRight, CircleGauge, Droplets, Hospital,
  MapPin, PowerOff, ShieldCheck, Smile, Users, Wrench, Zap, TriangleAlert, Truck, ChartNoAxesColumn,
  Clock3, X, BatteryCharging, Siren, House, Eye,
} from 'lucide-vue-next'
import {
  type City, type Game, type Metrics, type Command, type Preview, type Mode, type Story, crewAvailable,
  formatTime,
} from './core'
import Teams from './Teams.vue'
import DispatchStrip from './DispatchStrip.vue'
import type {Mission} from './missions'
import {activeZones,travelDelay} from './core/crisis'
import './teams.css'
import {count,decimal,duration,zoneMode,signed,type Layer} from './ui'
const props=defineProps<{city:City;story:Story;game:Game;goal?:Mission;metrics:Metrics;layer:Layer;selected:string;preview:(cmd:Command)=>Preview}>()
const emit=defineEmits<{act:[cmd:Command];select:[id:string]; close:[];grid:[];phone:[];resources:[];list:[];showAtlas:[];changeLayer:[l:Layer];locate:[id:string];urban:[id?:string];family:[];street:[id:string];mission:[];generation:[]}>()
const trouble=computed(()=>activeZones(props.game))
const road=computed(()=>props.game.crisis?.zones[props.selected])
const delay=computed(()=>travelDelay(props.game,props.selected))
const sector=computed(()=>props.city.zones.find(z=>z.id===props.selected))
const state=computed(()=>props.game.zones[props.selected])
const zone=computed(()=>props.metrics.zones[props.selected])
const crew=computed(()=>zone.value?.crew)
const mapping=computed(()=>Object.fromEntries(props.city.zones.map(z=>[z.id,z.name])))
const styles=computed(()=>[
 {name:'Agua',value:props.game.water,icon:Droplets},
 {name:'Hospital',value:props.game.hospital,icon:Hospital},
 {name:'Confianza',value:props.game.trust,icon:Smile},
])
const opModes:{id:Mode;name:string;icon:typeof Zap}[]=[{id:'full',name:'Pleno',icon:Zap},{id:'limited',name:'Limitar al 50 %',icon:CircleGauge},{id:'off',name:'Cortar',icon:PowerOff}]
const choice=(mode:Mode):Command=>({type:'mode',zone:props.selected,mode})
const titularCount=computed(()=>props.game.crews.filter(c=>!c.team?.limit&&crewAvailable(c)).length)
const reserveCount=computed(()=>props.metrics.freeCrews-titularCount.value)
const roster=computed(()=>!!props.game.crews[0]?.team)
const repairs=computed(()=>props.city.zones.filter(z=>props.game.zones[z.id].fault&&!props.metrics.zones[z.id].crew))
const pct=computed(()=>props.metrics.available<=0?(props.metrics.load>0?100:0):Math.round(props.metrics.load/props.metrics.available*100))
const waiting=computed(()=>props.goal?.recovery?.regional===0)
const confirming=ref(false)
const pledgeCmd=computed<Command>(()=>({type:'promise',zone:props.selected}))
watch([()=>props.selected,()=>state.value?.mode],()=>confirming.value=false)
const inspect={type:'inspect'} as const
const report=computed(()=>props.game.claim)
const isChecking=computed(()=>props.game.crews.find(c=>c.kind==='inspection'))
const blocked=computed(()=>state.value?.mode==='off'&&props.game.grid?.branches[props.game.grid.routes[props.selected]]?.tripped)
const overload=computed(()=>props.metrics.margin<0)
</script>
<template>
 <section v-if="!sector" class="glass ops" :class="{assign:layer==='crew','tk-board':layer==='crew'&&roster}" aria-label="Tablero de guardia">
   <div class="overview" v-if="layer!=='crew'||!roster">
     <button class="status-head" @click="emit('resources')">
       <span class="eyebrow"><Activity :size="15"/>Estado de la red</span>
       <ChevronRight :size="16"/>
     </button>
     <button class="compact-head" aria-label="Resumen de la red" @click="emit('resources')"><Activity :size="14"/><strong :class="{bad:overload||waiting}">{{signed(metrics.margin)}} MW</strong> de margen <ChevronRight :size="13"/></button>
     <div :class="['power-line',{bad:overload||waiting}]">
       <span class="big">{{signed(metrics.margin)}} <small>MW</small></span>
       <span class="power-state">{{overload?'Déficit':waiting?'Sin enlace':'Margen'}}</span>
     </div>
     <div class="gauge" :class="{hot:pct>=90,bad:overload}"><div :style="{width:Math.min(100,pct)+'%'}"></div></div>
     <div class="ends"><span>En uso <b>{{decimal(metrics.load)}}</b></span><span>Disponible <b>{{decimal(metrics.available)}} MW</b></span></div>
     <div class="served">
       <span><Users :size="16"/>Con suministro</span><strong>{{decimal(metrics.coverage)}} %</strong>
     </div>
     <div v-if="game.bonuses.length" class="bonus" v-for="bonus in game.bonuses" :key="bonus.until"><BatteryCharging :size="14"/>{{bonus.mw>0?'+':''}}{{bonus.mw}} MW hasta {{formatTime(story,bonus.until)}}</div>
     <button class="small-metrics" @click="emit('resources')">
       <span v-for="s in styles" :class="{bad:s.value<=30}" :key="s.name"><component :is="s.icon" :size="17"/><b>{{Math.round(s.value)}}%</b><small>{{s.name}}</small></span>
     </button>
   </div>
   <div v-if="layer==='crew'" class="assignment">
     <div class="panel-section tk-head"><b class="eyebrow"><Truck :size="16"/>Cuadrillas</b>
       <button v-if="roster" class="tk-margin" :class="{bad:overload}" aria-label="Ver balance de la red" @click="emit('resources')">{{signed(metrics.margin)}} MW</button>
       <button class="plain" aria-label="Cerrar cuadrillas" @click="emit('changeLayer','grid')"><X :size="17"/></button></div>
     <Teams v-if="roster" :game="game" :preview="preview" :mapping="mapping" @select="emit('select',$event)" @act="emit('act',$event)"/>
     <template v-else>
     <button v-for="c in game.crews" :key="c.id" :disabled="!c.zone" class="crew-row" @click="c.zone&&emit('select',c.zone)">
       <span class="truck"><Truck :size="17"/></span>
       <span><b>Equipo {{String(c.id).padStart(2,'0')}}</b><small>{{c.zone?(c.arrive>game.minute?'En viaje · ':c.kind==='inspection'&&game.claim?.status==='checking'?'Verificando · ':'Reparando · ')+mapping[c.zone]:'Disponible'}}</small></span>
       <strong v-if="c.zone">{{c.end-game.minute}} min</strong>
     </button>
     </template>
     <div class="panel-section"><b class="eyebrow">Pendientes · {{repairs.length+Number(report?.status==='pending')}}</b></div>
     <button v-if="report?.status==='pending'" class="list-row urgent" @click="emit('select',report.zone)"><Smartphone :size="16"/>Reclamo · {{mapping[report.zone]}}<ChevronRight :size="15"/></button>
     <p v-if="!repairs.length&&report?.status!=='pending'" class="quiet">No hay averías sin asignar.</p>
     <button v-for="s in repairs" class="list-row urgent" :key="s.id" @click="emit('select',s.id)"><TriangleAlert :size="15"/>{{s.name}}<ChevronRight :size="15"/></button>
   </div>
   <template v-else>
     <DispatchStrip v-if="goal&&game.sources" :game="game" :goal="goal" @mission="emit('mission')" @generation="emit('generation')"/>
     <button v-if="game.crisis" data-vero-urban class="list-row urban-shortcut" :class="{urgent:trouble}" aria-label="Tránsito y señal" title="Guardia urbana (C)" @click="emit('urban')"><Siren :size="17"/>Tránsito y señal <b>{{trouble?trouble+(trouble===1?' afectado':' afectados'):'Normal'}}</b><ChevronRight :size="16"/></button>
     <button v-if="game.grid" class="list-row" @click="emit('grid')"><Network :size="17"/>Unifilar <b>{{game.grid.fuel}} min de reserva</b><ChevronRight :size="16"/></button>
     <button data-vero-list class="list-row" @click="emit('list')"><ChartNoAxesColumn :size="17"/>Sectores <b>{{city.zones.length}}</b><ChevronRight :size="16"/></button>
     <button class="list-row tk-shortcut" @click="emit('changeLayer','crew')"><Truck :size="17"/>Cuadrillas <b :class="{bad:repairs.length}">{{titularCount}}/{{city.crewCount}}{{reserveCount?' + reserva':' libres'}}</b><ChevronRight :size="16"/></button>
     <button v-if="layer==='places'" class="list-row" @click="emit('showAtlas')"><MapPin :size="16"/>Índice de lugares <ChevronRight :size="16"/></button>
   </template>
 </section>
 <section v-else :key="sector.id" class="glass ops detail" :class="{broken:state.fault,closed:state.mode==='off','tk-dispatch':state.fault||report?.zone===sector.id&&report.status==='pending'}" :aria-label="'Control de '+sector.name">
   <div class="panel-section">
     <button class="plain back" aria-label="Volver al tablero" @click="emit('close')"><ArrowLeft :size="16"/> Tablero</button>
     <button class="link" @click="emit('locate',sector.id)"><MapPin :size="13"/>Ver límites</button>
     <button class="plain" aria-label="Cerrar sector" @click="emit('close')"><X :size="18"/></button>
   </div>
   <div class="selected-data">
    <div class="sector-title"><h2>{{sector.name}}</h2><span class="flag" :class="[state.fault?'fault':state.mode]">{{zoneMode(game,sector.id)}}</span></div>
    <div v-if="city.id==='tucuman'||road" class="ur-street">
     <button v-if="city.id==='tucuman'" class="street-link" @click="emit('street',sector.id)" title="Ver la cuadra (V)"><Eye :size="15"/>Ver la cuadra</button>
     <button v-if="game.family?.zone===sector.id" class="home-link" @click="emit('family')"><House :size="14"/>Casa</button>
     <button v-if="road" class="traffic-link" :class="{slow:delay}" @click="emit('urban',sector.id)" aria-label="Ver tránsito y señal"><Siren :size="14"/>{{delay?'+'+delay+' min':game.crisis?.corridor?.zone===sector.id?'Libre':'Tránsito'}}</button>
    </div>
    <div class="margin" v-if="state.fault||report?.zone===sector.id&&report.status==='pending'" :class="{bad:overload}"><Activity :size="16"/>Margen de la red <strong>{{signed(metrics.margin)}} MW</strong></div>
    <p>{{sector.description}}</p>
    <div v-if="report&&report.zone===sector.id" class="cuadra">
      <button class="cuadra-link" @click="emit('phone')"><Smartphone :size="15"/> {{report.from}} <ChevronRight :size="14"/></button>
      <template v-if="report.status==='pending'">
       <p>{{report.text}}</p>
       <Teams :key="sector.id+'-inspect'" :game="game" :preview="preview" :mapping="mapping" :task="inspect" @act="emit('act',$event)" />
       <small>Si hay daño, el equipo sigue en la cuadra.</small>
      </template>
      <p v-else-if="isChecking">{{isChecking.team?.name||'Equipo '+isChecking.id}} · {{report.status==='repairing'?'Reparando en la cuadra':isChecking.arrive>game.minute?'En camino':'Comprobando'}} · {{isChecking.end-game.minute}} min</p>
      <p v-else>{{report.status==='clear'?'Se resolvió antes de llegar el equipo.':'El equipo reparó la falla puntual.'}} El sector está {{state.mode==='full'?'con luz':state.mode==='limited'?'al 50 %':'cortado'}}.</p>
    </div>
    <div class="numbers"><span><Users :size="15"/>{{count(sector.users)}} usuarios</span><span><Clock3 :size="15"/>{{duration(state.outage)}} sin luz</span></div>
    <div class="double">
      <div><span>Demanda</span><b>{{decimal(zone.demand)}} MW</b></div>
      <div><span>En uso</span><b>{{decimal(zone.load)}} MW</b></div>
    </div>
    <div v-if="sector.service" class="service" :class="{bad:zone.fraction<1}">
     <template v-if="sector.service==='water'"><Droplets :size="15"/>Reserva de agua <strong>{{Math.round(game.water)}} %</strong></template>
     <template v-else><Hospital :size="15"/>Respaldo hospitalario<strong>{{Math.round(game.hospital)}} %</strong></template>
    </div>
    <div v-if="zone.surgeMW>0.01" class="bonus"><Zap :size="13"/>Arranque incluido · +{{decimal(zone.surgeMW)}} MW</div>
    <div class="margin" v-if="!state.fault&&!(report?.zone===sector.id&&report.status==='pending')" :class="{bad:overload}"><Activity :size="16"/>Margen de la red <strong>{{signed(metrics.margin)}} MW</strong></div>
    <button v-if="blocked" class="blocked-grid" @click="emit('grid')"><Network :size="16"/>Rearmá o transferí la estación desde el unifilar <ChevronRight :size="17"/></button>
    <div v-if="state.fault" class="fault-box">
      <h4><Wrench :size="16"/>Avería local</h4>
      <p>{{state.fault.job}}</p>
      <div v-if="crew" class="working-info">
       <span>{{crew.team?.name||'Equipo '+crew.id}} · {{crew.arrive>game.minute?'En viaje':'Reparando'}}</span><b>{{crew.end-game.minute}} min</b>
       <progress :value="game.minute-crew.start" :max="crew.end-crew.start"></progress>
       <small>Una vez reparado, reconectá el sector.</small>
      </div>
      <Teams v-else :key="sector.id+'-repair'" :game="game" :preview="preview" :mapping="mapping" :task="{type:'dispatch',zone:sector.id}" @act="emit('act',$event)" />
    </div>
    <template v-else>
     <div class="panel-section"><b class="eyebrow">Suministro</b><small>Variación de carga</small></div>
     <button v-for="m in opModes" :key="m.id" class="mode-row" :data-vero-mode="m.id" :class="{chosen:state.mode===m.id,cut:m.id==='off'}" :disabled="!preview(choice(m.id)).ok" @click="emit('act',choice(m.id))">
      <component :is="m.icon" :size="16"/><span>{{m.name}}</span>
      <small v-if="state.mode===m.id"><ShieldCheck :size="13"/> Actual</small>
      <span v-else class="mode-forecast" :class="{bad:preview(choice(m.id)).margin<0}">
       <b>{{signed(preview(choice(m.id)).deltaMW)}} MW</b><small>Quedan {{signed(preview(choice(m.id)).margin)}}</small>
      </span>
     </button>
     <p v-if="waiting" class="explain">El enlace vuelve a las {{goal?.recovery?.first}}. {{game.grid?'Hasta entonces solo podés conectar lo que cubra el grupo local en su rama.':'Esperá el primer cupo para reconectar.'}}</p>
     <p v-else-if="state.mode!=='full'" class="explain">La previsión incluye el pico de arranque. Recuperá por etapas si falta margen.</p>
    </template>
    <div class="word" v-if="game.pledge?.zone===sector.id">
      <RadioTower :size="16"/> {{game.pledge.status==='pending'?'Prometiste luz plena a las '+formatTime(story,game.pledge.due):game.pledge.status==='kept'?'Promesa cumplida':'Promesa incumplida'}}
    </div>
    <div class="word" v-else-if="!game.pledge&&preview(pledgeCmd).ok">
     <button v-if="!confirming" @click="confirming=true"><RadioTower :size="16"/>Prometer luz en una hora <ChevronRight :size="14"/></button>
     <template v-else>
       <small>Una vez por guardia. Si a las {{formatTime(story,game.minute+60)}} hay luz plena, ganás 8 de confianza. Si no, perdés 8.</small>
       <div><button class="plain" @click="confirming=false">Cancelar</button><button class="gold" @click="emit('act',pledgeCmd)">Salir al aire</button></div>
     </template>
    </div>
    <button class="link other" @click="emit('list')">Comparar sectores <ChevronRight :size="13"/></button>
   </div>
 </section>
</template>
