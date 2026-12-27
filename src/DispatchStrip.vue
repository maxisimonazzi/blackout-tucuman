<script setup lang="ts">
import {computed} from 'vue'
import {ChevronRight,Flag,CheckCircle2,AlertCircle,Waves} from 'lucide-vue-next'
import {HYDRO,type Game} from './core'
import type {Mission} from './missions'
const props=defineProps<{game:Game;goal:Mission}>()
defineEmits<{mission:[];generation:[]}>()
const extra=computed(()=>props.goal.secondary)
const status=computed(()=>extra.value?.status==='open'?'open':props.goal.status)
const lead=computed(()=>{
  if(extra.value?.status==='open')return extra.value.recovery?'Recuperá':props.goal.status==='open'?'Misión +1':'Encargo'
  return props.goal.status==='open'?'Misión':props.goal.status==='won'?'Cumplida':'No cumplida'
})
const subtitle=computed(()=>{
  const task=extra.value
  if(!task)return props.goal.phase||props.goal.title
  return task.status==='open'?task.phase:task.status==='won'?'Encargo listo':'Encargo vencido'
})
const hydro=computed(()=>{
 const mobile=props.game.choices.movil
 if(mobile&&props.game.minute<12)return mobile==='later'?'Grupo reservado':mobile==='water'?'Grupo · Bombas':'Grupo · Hospital'
 const h=props.game.sources?.hydro
 if(!h)return props.goal.recovery?.regional===0?'Sin enlace':'Reserva 5 MWh'
 if(h.until<=props.game.minute)return 'Cupo usado'
 return '+'+HYDRO[h.plan].mw+' MW · '+(h.until-props.game.minute)+' min'
})
</script>
<template>
 <div class="dispatch-strip">
   <button data-mission :aria-label="extra?'Misión de guardia · '+extra.title+' · '+subtitle:'Misión de guardia'" :title="extra?.goal||'Misión de guardia (G)'" :class="status" @click="$emit('mission')">
     <component :is="status==='won'?CheckCircle2:status==='lost'?AlertCircle:Flag" :size="16"/>
     <span><b>{{lead}}</b><small>{{subtitle}}</small></span><ChevronRight :size="13"/>
   </button>
   <button data-generation aria-label="Origen de la energía" title="Origen de la energía (E)" @click="$emit('generation')">
     <Waves :size="17"/><span><b>Energía</b><small>{{hydro}}</small></span><ChevronRight :size="13"/>
   </button>
 </div>
</template>
