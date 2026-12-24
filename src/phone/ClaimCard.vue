<script setup lang="ts">
import {computed} from 'vue'
import {ChevronRight, CircleCheck, Clock3, HardHat, MapPin, MessageCircleWarning} from 'lucide-vue-next'
import type {session} from '../session'
import {claimNote,claimTitle} from './inbox'
const props=defineProps<{s:ReturnType<typeof session>}>()
const emit=defineEmits<{select:[id:string];inspected:[]}>()
const {city,engine,game}=props.s
const claim=computed(()=>game.value.claim)
const zone=computed(()=>city.zones.find(z=>z.id===claim.value?.zone)?.name)
const completed=computed(()=>claim.value?.status==='fixed'||claim.value?.status==='clear')
const preview=computed(()=>engine.preview(game.value,{type:'inspect'}))
const team=computed(()=>game.value.crews.find(c=>c.kind==='inspection'&&c.id===claim.value?.crewId))
function inspect() {
  if(!preview.value.ok||claim.value?.status!=='pending')return
  props.s.act({type:'inspect'})
  emit('inspected')
}
</script>

<template>
  <article v-if="claim" class="claim" :class="{completed}" aria-live="polite">
    <button class="claim-area" @click="emit('select',claim.zone)" :aria-label="'Ver reclamo en '+zone">
      <CircleCheck v-if="completed" :size="17"/>
      <MessageCircleWarning v-else-if="claim.status==='pending'" :size="17"/>
      <HardHat v-else :size="18"/>
      <b>{{claimTitle(claim)}}</b>
      <span><MapPin :size="12"/>{{zone}} <ChevronRight :size="14"/></span>
    </button>
    <p v-if="claim.status==='pending'" class="claim-source">{{claim.from}}</p>
    <p>{{claimNote(claim,game)}}</p>
    <div v-if="team" class="claim-status"><Clock3 :size="14"/>
      {{claim.status==='checking'?'Primer parte':'Fin estimado'}} en {{team.end-game.minute}} min de juego
    </div>
    <template v-if="claim.status==='pending'">
      <button class="claim-submit" :disabled="!preview.ok" @click="inspect">
        <HardHat :size="17"/>Enviar a verificar
        <span v-if="preview.ok">{{preview.minutes}} min</span>
      </button>
      <p class="claim-hint">{{preview.ok?(preview.plan && game.crews[preview.plan.crewId-1]?.team ? 'Sale '+game.crews[preview.plan.crewId-1].team!.name+'. Tocá el sector para comparar equipos.' : 'Ocupa una cuadrilla. El tiempo indicado cubre el viaje y la inspección.'):preview.reason}}</p>
    </template>
  </article>
</template>

<style scoped>
.claim{border:1px solid #aa8146;background:linear-gradient(130deg,#382a22,#262729);padding:9px 14px 13px;border-radius:17px;--accent:#ffcc79;margin-bottom:14px}
.claim.completed{background:#142e30;border-color:#286261;--accent:#86e9c4}
.claim-area{color:var(--accent);justify-content:flex-start;gap:6px;text-align:left;min-height:34px;width:100%;font-size:13px;line-height:1.2}
.claim-area span,.claim-status,.claim-source{display:flex;align-items:center;gap:3px;font-size:11.5px;line-height:1.3;color:var(--accent)}
.claim-area span{margin-left:auto;max-width:38%}
.claim p{font-size:13px;line-height:1.45;color:#f2f4f5}
.claim p.claim-source{font-weight:670;font-size:12px;margin:6px 0 1px;color:#ffda92}
.claim-submit{background:#ffd370;border-radius:10px;color:#2f2716;font-size:13px;min-height:39px;width:100%;margin:12px 0 7px;font-weight:720;gap:7px}
.claim-submit:hover:not(:disabled){background:#ffe4a1}
.claim-submit:disabled{background:#584b38;color:#c9c0b4}
.claim-submit span{font:500 11px var(--mono);padding-left:9px;border-left:1px solid #8c743e}
.claim-status{gap:7px;margin-top:10px;font-weight:550}
.claim p.claim-hint{font-size:11.5px;line-height:1.35;color:#c9c6c4}
</style>
