<script setup lang="ts">
import {computed} from 'vue'
import {ChevronRight,Flag,CheckCircle2,AlertCircle,Waves} from 'lucide-vue-next'
import {HYDRO,type Game} from './core'
import type {Mission} from './missions'
const props=defineProps<{game:Game;goal:Mission}>()
defineEmits<{mission:[];generation:[]}>()
const hydro=computed(()=>{
 const h=props.game.sources?.hydro
 if(!h)return props.goal.recovery?.regional===0?'Sin enlace':'Reserva 5 MWh'
 if(h.until<=props.game.minute)return 'Cupo usado'
 return '+'+HYDRO[h.plan].mw+' MW · '+(h.until-props.game.minute)+' min'
})
</script>
<template>
 <div class="dispatch-strip">
   <button data-mission aria-label="Misión de guardia" title="Misión de guardia (G)" :class="goal.status" @click="$emit('mission')">
     <component :is="goal.status==='won'?CheckCircle2:goal.status==='lost'?AlertCircle:Flag" :size="16"/>
     <span><b>{{goal.status==='open'?'Misión':goal.status==='won'?'Cumplida':'No cumplida'}}</b><small>{{goal.phase||goal.title}}</small></span><ChevronRight :size="13"/>
   </button>
   <button data-generation aria-label="Origen de la energía" title="Origen de la energía (E)" @click="$emit('generation')">
     <Waves :size="17"/><span><b>Energía</b><small>{{hydro}}</small></span><ChevronRight :size="13"/>
   </button>
 </div>
</template>
