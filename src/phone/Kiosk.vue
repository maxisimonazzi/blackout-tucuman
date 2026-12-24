<script setup lang="ts">
import {papers as titles} from './newsroom'
const papers=[
  {id:'hora',title:titles.hora,label:titles.hora},
  {id:'vereda',title:titles.vereda,label:titles.vereda},
  {id:'arde',title:titles.arde,label:'Sintexto'},
] as const
type Paper=typeof papers[number]['id']
defineProps<{modelValue:Paper}>()
const emit=defineEmits<{'update:modelValue':[outlet:Paper]}>()
</script>

<template>
  <div class="kiosk" role="group" aria-label="Elegí un diario para comparar las tres tapas">
    <button v-for="p in papers" :key="p.id" type="button" class="bo-tab" :data-paper="p.id" :title="p.title"
      :aria-label="p.title" :aria-pressed="modelValue===p.id" @click="emit('update:modelValue',p.id)">
      <span class="mark" aria-hidden="true"></span>{{p.label}}
    </button>
  </div>
</template>

<style scoped>
.kiosk{display:grid;grid-template-columns:1fr 1.1fr .86fr;gap:4px;padding:4px;border-radius:11px;background:#060e18d9;margin:0 0 10px;border:1px solid #8498aa35}
.kiosk button{min-width:0;min-height:34px;padding:4px;gap:6px;border:1px solid transparent;border-radius:7px;font:670 12px/1.15 Inter,sans-serif;color:#d9e5ed;white-space:nowrap}
.kiosk button:hover{background:#223245}
.kiosk .mark{width:7px;height:7px;border-radius:2px;background:var(--dot);transform:rotate(-8deg)}
[data-paper=hora]{--dot:#8cc4ff}
[data-paper=vereda]{--dot:#36d8b4}
[data-paper=arde]{--dot:#ff5143}
.kiosk [aria-pressed=true][data-paper=hora]{background:#f4efdf;--dot:#10456c;color:#153656}
.kiosk [aria-pressed=true][data-paper=vereda]{background:#00464f;--dot:#46c8cf;color:white;border-color:#36b5ba}
.kiosk [aria-pressed=true][data-paper=arde]{background:#c92020;--dot:#ffe657;color:white}
@media(max-width:410px){.kiosk button{gap:4px;font-size:11.5px;letter-spacing:-.02em}.kiosk .mark{width:5px;height:5px}}
@media(max-width:360px){.kiosk button{font-size:10.5px}.kiosk .mark{display:none}}
</style>
