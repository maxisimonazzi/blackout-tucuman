<script setup lang="ts">
import { computed, ref } from 'vue'
import { Activity, ArrowUpRight, CircleCheck, Radio, TriangleAlert, Users } from 'lucide-vue-next'
import { formatTime, type Game, type City, type Story } from '../core'
import { groupMessages, urgent } from './radio'

const props = defineProps<{ game: Game; story: Story; city: City }>()
const emit = defineEmits<{ select: [zone: string] }>()
const icons = { alert: TriangleAlert, system: Activity, radio: Radio, neighbor: Users, success: CircleCheck }
const zoneNames = Object.fromEntries(props.city.zones.map(z => [z.id, z.name]))
const alertsOnly = ref(false)
const alerts = computed(() => props.game.messages.filter(urgent))
const groups = computed(() => groupMessages(alertsOnly.value ? alerts.value : props.game.messages))
</script>

<template>
  <div class="bo-tabs radio-filter" aria-label="Filtrar registro">
    <button class="bo-tab" :aria-pressed="!alertsOnly" @click="alertsOnly=false">Todos · {{ game.messages.length }}</button>
    <button class="bo-tab" :aria-pressed="alertsOnly" @click="alertsOnly=true">Alertas · {{ alerts.length }}</button>
  </div>
  <p v-if="!groups.length" class="bo-lead">{{ alertsOnly ? 'Todavía no hay alertas.' : 'La radio todavía no recibió avisos.' }}</p>
  <p v-else class="bo-label">Más recientes primero<span v-if="groups.some(g=>g.items.length>1)"> · Tocá un grupo para leerlo</span></p>
  <component v-for="group in groups" :key="group.items[0].id"
    :is="group.items.length > 1 ? 'details' : 'div'" class="radio-group">
    <summary v-if="group.items.length > 1">
      <strong>{{ group.items.length }} novedades</strong>
      <time>{{ formatTime(story,group.items.at(-1)!.minute) }} – {{ formatTime(story,group.items[0].minute) }}</time>
      <span>{{ group.items[0].from }} · {{ group.items[0].text }}</span>
    </summary>
    <component v-for="msg in group.items" :is="msg.zone ? 'button':'article'" :key="msg.id"
      class="bo-message" :class="'bo-msg-' + (urgent(msg) ? 'alert' : msg.kind)" @click="msg.zone && emit('select', msg.zone)">
      <component :is="icons[urgent(msg) ? 'alert' : msg.kind]" :size="17" />
      <span>
        <span class="bo-meta"><strong>{{ msg.from }}</strong><time>{{ formatTime(story,msg.minute) }}</time></span>
        <span class="bo-body">{{ msg.text }}</span>
        <span v-if="msg.zone" class="bo-goto">{{ zoneNames[msg.zone] }} <ArrowUpRight :size="13" /></span>
      </span>
    </component>
  </component>
</template>

<style scoped>
.radio-filter { display:flex; gap:4px; padding:4px; margin-bottom:14px; background:#081520; border:1px solid var(--line); border-radius:10px }
.radio-filter .bo-tab { min-height:44px; flex:1; color:#aebfce; font:600 13px Inter,sans-serif; border-radius:6px }
.radio-filter .bo-tab[aria-pressed=true] { background:#234056; color:#f1f9ff }
.radio-filter .bo-tab:hover { color:var(--gold) }
.radio-group summary { cursor:pointer; padding:12px; margin-top:8px; border:1px solid var(--line); border-radius:8px; color:var(--text); font-size:13px; background:#142332 }
.radio-group summary time { float:right; color:#bbd3e4; font:500 11px/1.7 var(--mono) }
.radio-group summary span { display:block; color:#b1c2d0; font-size:12px; text-overflow:ellipsis; white-space:nowrap; overflow:hidden; margin-top:4px }
.radio-group[open] summary span { display:none }
</style>
