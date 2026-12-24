<script setup lang="ts">
import {computed} from 'vue'
import {ArrowUpRight,CheckCircle2,RadioTower,TriangleAlert} from 'lucide-vue-next'
import type {Pledge} from '../core'
import {pledgeSummary} from './inbox'

const props=defineProps<{pledge:Pledge;minute:number;area:string;time:string}>()
defineEmits<{select:[zone:string]}>()
const note=computed(()=>pledgeSummary(props.pledge,props.minute))
</script>

<template>
  <button type="button" class="pledge-note" :class="pledge.status"
    :aria-label="note.title+' en '+area+' a las '+time+'. '+note.detail+' Ver en el mapa.'"
    @click="$emit('select',pledge.zone)">
    <RadioTower v-if="pledge.status==='pending'" :size="19"/>
    <CheckCircle2 v-else-if="pledge.status==='kept'" :size="19"/>
    <TriangleAlert v-else :size="19"/>
    <span>
      <strong>{{note.title}} · {{time}}</strong>
      <span><b>{{area}}</b> · {{note.detail}}</span>
    </span>
    <ArrowUpRight :size="16"/>
  </button>
</template>

<style scoped>
.pledge-note{
  --tone:#d2b6ff;--line:#655385;--wash:#2e2948;
  display:flex;align-items:center;gap:10px;justify-content:flex-start;
  width:100%;text-align:left;background:var(--wash);border:1px solid var(--line);color:var(--tone);
  margin:0 0 14px;padding:11px 12px;border-radius:16px;font-size:12px;line-height:1.35;
}
.kept{--tone:#90ebc5;--line:#316b62;--wash:#163139}
.missed{--tone:#ffa589;--line:#964e4a;--wash:#39262e}
.pledge-note:hover{border-color:var(--tone)}
.pledge-note>span{flex:1;min-width:0;overflow-wrap:anywhere}
.pledge-note strong{font-size:13px;display:block;margin-bottom:2px}
.pledge-note span span{color:#ebf1f4}
</style>
