<script setup lang="ts">
import {computed} from 'vue'
import { Activity, ArrowLeft, ChevronRight, CircleGauge, Droplets, Hospital, MapPin, PowerOff, ShieldCheck, Smile, Users, Wrench, Zap, TriangleAlert, Truck, ChartNoAxesColumn, Clock3, X, BatteryCharging } from 'lucide-vue-next'
import type {City,Game,Metrics,Command,Preview,Mode,Story} from './core'
import {formatTime} from './core'
import {count,decimal,duration,zoneMode,signed,type Layer} from './ui'
const props=defineProps<{city:City;story:Story;game:Game;metrics:Metrics;layer:Layer;selected:string;preview:(cmd:Command)=>Preview}>()
const emit=defineEmits<{act:[cmd:Command];select:[id:string]; close:[];resources:[];list:[];showAtlas:[];changeLayer:[l:Layer];locate:[id:string]}>()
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
const send=computed<Command>(()=>({type:'dispatch',zone:props.selected}))
const dispatch=computed(()=>props.preview(send.value))
const repairs=computed(()=>props.city.zones.filter(z=>props.game.zones[z.id].fault&&!props.metrics.zones[z.id].crew))
const pct=computed(()=>props.metrics.available<=0?100:Math.round(props.metrics.load/props.metrics.available*100))
const overload=computed(()=>props.metrics.margin<0)
</script>
<template>
 <section v-if="!sector" class="glass ops" :class="{assign:layer==='crew'}" aria-label="Tablero de guardia">
   <div class="overview">
     <button class="status-head" @click="emit('resources')">
       <span class="eyebrow"><Activity :size="15"/>Estado de la red</span>
       <ChevronRight :size="16"/>
     </button>
     <button class="compact-head" aria-label="Resumen de la red" @click="emit('resources')"><Activity :size="14"/><strong :class="{bad:overload}">{{signed(metrics.margin)}} MW</strong> de margen <ChevronRight :size="13"/></button>
     <div :class="['power-line',{bad:overload}]">
       <span class="big">{{signed(metrics.margin)}} <small>MW</small></span>
       <span class="power-state">{{overload?'Déficit':'Margen'}}</span>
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
     <div class="panel-section"><b class="eyebrow"><Truck :size="16"/>Equipos en campo</b><button class="plain" aria-label="Cerrar cuadrillas" @click="emit('changeLayer','grid')"><X :size="17"/></button></div>
     <button v-for="c in game.crews" :key="c.id" :disabled="!c.zone" class="crew-row" @click="c.zone&&emit('select',c.zone)">
       <span class="truck"><Truck :size="17"/></span>
       <span><b>Equipo {{String(c.id).padStart(2,'0')}}</b><small>{{c.zone?(c.arrive>game.minute?'En viaje · ':'Reparando · ')+mapping[c.zone]:'Disponible'}}</small></span>
       <strong v-if="c.zone">{{c.end-game.minute}} min</strong>
     </button>
     <div class="panel-section"><b class="eyebrow">Pendientes · {{repairs.length}}</b></div>
     <p v-if="!repairs.length" class="quiet">No hay averías sin asignar.</p>
     <button v-for="s in repairs" class="list-row urgent" :key="s.id" @click="emit('select',s.id)"><TriangleAlert :size="15"/>{{s.name}}<ChevronRight :size="15"/></button>
   </div>
   <template v-else>
     <button class="list-row" @click="emit('list')"><ChartNoAxesColumn :size="17"/>Sectores <b>{{city.zones.length}}</b><ChevronRight :size="16"/></button>
     <button class="list-row" @click="emit('changeLayer','crew')"><Truck :size="17"/>Cuadrillas <b :class="{bad:repairs.length}">{{metrics.freeCrews}}/{{city.crewCount}} libres</b><ChevronRight :size="16"/></button>
     <button v-if="layer==='places'" class="list-row" @click="emit('showAtlas')"><MapPin :size="16"/>Índice de lugares <ChevronRight :size="16"/></button>
   </template>
 </section>
 <section v-else class="glass ops detail" :class="{broken:state.fault,closed:state.mode==='off'}" :aria-label="'Control de '+sector.name">
   <div class="panel-section">
     <button class="plain back" aria-label="Volver al tablero" @click="emit('close')"><ArrowLeft :size="16"/> Tablero</button>
     <button class="link" @click="emit('locate',sector.id)"><MapPin :size="13"/>Ver límites</button>
     <button class="plain" aria-label="Cerrar sector" @click="emit('close')"><X :size="18"/></button>
   </div>
   <div class="selected-data">
    <div class="sector-title"><h2>{{sector.name}}</h2><span class="flag" :class="[state.fault?'fault':state.mode]">{{zoneMode(game,sector.id)}}</span></div>
    <p>{{sector.description}}</p>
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
    <div class="margin" :class="{bad:overload}"><Activity :size="16"/>Margen de la red <strong>{{signed(metrics.margin)}} MW</strong></div>
    <div v-if="state.fault" class="fault-box">
      <h4><Wrench :size="16"/>Avería local</h4>
      <p>{{state.fault.job}}</p>
      <div v-if="crew" class="working-info">
       <span>Equipo {{crew.id}} · {{crew.arrive>game.minute?'En viaje':'Reparando'}}</span><b>{{crew.end-game.minute}} min</b>
       <progress :value="game.minute-crew.start" :max="crew.end-crew.start"></progress>
       <small>Una vez reparado, reconectá el sector.</small>
      </div>
      <template v-else>
       <button :disabled="!dispatch.ok" class="gold" @click="emit('act',send)"><Truck :size="17"/>Enviar cuadrilla <b>{{dispatch.minutes}} min</b></button>
       <small v-if="!dispatch.ok">{{dispatch.reason}}</small>
       <small v-else>Viaje y reparación · {{metrics.freeCrews}} disponibles</small>
      </template>
    </div>
    <template v-else>
     <div class="panel-section"><b class="eyebrow">Suministro</b><small>Variación de carga</small></div>
     <button v-for="m in opModes" :key="m.id" class="mode-row" :class="{chosen:state.mode===m.id,cut:m.id==='off'}" :disabled="!preview(choice(m.id)).ok" @click="emit('act',choice(m.id))">
      <component :is="m.icon" :size="16"/><span>{{m.name}}</span>
      <small v-if="state.mode===m.id"><ShieldCheck :size="13"/> Actual</small>
      <span v-else class="mode-forecast" :class="{bad:preview(choice(m.id)).margin<0}">
       <b>{{signed(preview(choice(m.id)).deltaMW)}} MW</b><small>Quedan {{signed(preview(choice(m.id)).margin)}}</small>
      </span>
     </button>
     <p v-if="state.mode!=='full'" class="explain">La previsión incluye el pico de arranque. Recuperá por etapas si falta margen.</p>
    </template>
    <button class="link other" @click="emit('list')">Comparar sectores <ChevronRight :size="13"/></button>
   </div>
 </section>
</template>
