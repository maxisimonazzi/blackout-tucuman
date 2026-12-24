<script setup lang="ts">
import {computed} from 'vue'
import {ChevronRight} from 'lucide-vue-next'
import type {Game,Story} from './core'
import {formatTime} from './core'
import {familyPrompt,familyFollowup,names,unreadFamily} from './family/engine'
import Avatar from './family/Avatar.vue'

const props=defineProps<{game:Game;story:Story}>()
defineEmits<{open:[]}>()
const n=computed(()=>unreadFamily(props.game))
const prompt=computed(()=>familyPrompt(props.game))
const follow=computed(()=>familyFollowup(props.game))
const line=computed(()=>props.game.family?.entries.at(-1))
const label=computed(()=>prompt.value?'Responder · '+(prompt.value.until-props.game.minute)+' min':
 follow.value?'En casa · '+formatTime(props.story,follow.value.due):'Sur · '+(props.game.family?.delay?'Sin señal estable':'En casa'))
</script>

<template>
 <button v-if="line" class="family-note glass" :class="{fresh:n||prompt}" @click="$emit('open')" title="La familia (F)" aria-label="Abrir La familia">
   <Avatar :who="line.from==='vos'?undefined:line.from"/>
   <span><b>La familia <i v-if="n">{{n>9?'9+':n}}</i><small>{{label}}</small></b>
   <span class="fn-excerpt">{{names[line.from]}} · {{line.text}}</span></span><ChevronRight :size="15"/>
 </button>
</template>
