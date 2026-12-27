<script setup lang="ts">
import { Activity, Check, ChevronRight, Radio, TriangleAlert, Users } from 'lucide-vue-next'
import { formatTime, type Story } from '../core'
import type { Rhythm } from './useRhythm'

const props = defineProps<{ rhythm: Rhythm; story: Story }>()
const emit = defineEmits<{ open: [] }>()
const { brief, reason } = props.rhythm
const icons = { system: Activity, alert: TriangleAlert, neighbor: Users, radio: Radio, success: Check }
</script>

<template>
  <button v-if="brief" class="radio-banner glass" :class="brief.alerts?'alert':brief.message.kind"
    aria-label="Abrir registro de radio" @click="emit('open')">
    <span class="broadcast">
      <component :is="icons[brief.alerts?'alert':brief.message.kind]" :size="21" />
    </span>
    <span class="speech">
      <span>
        <b>{{ brief.message.from }}</b>
        <time>{{ formatTime(story,brief.message.minute) }}</time>
        <em v-if="brief.alerts" class="priority">{{ brief.alerts === 1 ? '1 alerta' : brief.alerts+' alertas' }}</em>
        <em v-else-if="brief.grouped">+{{ brief.grouped }}</em>
      </span>
      <span>{{ brief.message.text }}</span>
    </span>
    <ChevronRight :size="17" />
  </button>
  <button v-if="reason" class="time-stop" data-stop @click="reason=''">
    <span role="status">{{ reason }}</span><b aria-hidden="true">×</b>
  </button>
</template>

<style scoped>
.radio-banner .speech { min-width:0; flex:1 }
.radio-banner .speech>span:first-child { gap:6px; align-items:center; white-space:nowrap }
.speech b { overflow:hidden; text-overflow:ellipsis }
.speech em { font:600 10px/1.4 Inter,sans-serif; color:#a0b8cb; margin-left:auto }
.speech em.priority { background:#63392f; color:#ffdfcb; border-radius:5px; padding:2px 6px }
.time-stop {
  position:absolute; top:calc(var(--top) + 8px); left:calc(50% + var(--panel) / 2); transform:translateX(-50%);
  border:1px solid #549aa4; border-radius:8px; background:#12343e; color:#d7f6ff;
  font:600 12px/1.35 Inter,sans-serif; text-align:left; padding:9px 13px; min-height:44px;
  max-width:min(440px, 55vw); width:max-content; z-index:7; box-shadow:0 8px 20px #00141f73
}
.time-stop b { margin-left:6px; font-size:18px }
@media(max-width:760px){
  .time-stop { top:auto; bottom:max(11px,env(safe-area-inset-bottom)); left:50%; max-width:calc(100% - 16px); width:calc(100% - 16px); min-height:52px; justify-content:space-between }
}
</style>
