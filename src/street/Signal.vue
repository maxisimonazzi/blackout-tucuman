<script setup lang="ts">
import type {InkSet} from './ink'
defineProps<{ink:InkSet;off:boolean}>()
</script>
<template>
  <g>
    <path fill="#11142d" d="M-5 243V33L-48 -1L-60 -1V-6H-49L-6 21V0H6V243Z"/>
    <rect x="-21" y="-53" width="43" height="110" rx="9" fill="#11172b" stroke="#607084" stroke-width="2"/>
    <path d="M-17 -39H17L14 -44H-13ZM-17 -6H17L14 -10H-13ZM-17 27H17L14 23H-13Z" fill="#667689"/>
    <circle v-for="n in [-29,4,37]" :key="n" :cy="n" r="12.5" fill="#060e21"/>
    <g v-if="!off">
      <circle class="st-red" cy="-29" r="11" fill="#ff3630"/>
      <circle class="st-yellow" cy="4" r="11" fill="#ffca33"/>
      <circle cy="37" r="11" fill="#51f8a6" class="st-green"/>
      <circle cy="-29" :fill="ink.paint('glow')" class="st-red" r="31" opacity=".68"/>
      <circle cy="37" :fill="ink.paint('mist')" class="st-green" r="28" opacity=".54"/>
    </g>
  </g>
</template>
<style scoped>
.st-red,.st-yellow,.st-green{animation:st-red 11s steps(1,end) infinite}
.st-yellow{animation-name:st-yellow;opacity:0}
.st-green{animation-name:st-green;opacity:0}
@keyframes st-red{0%{opacity:1}37%,93%{opacity:0}96%{opacity:1}}
@keyframes st-green{0%{opacity:0}37%{opacity:1}87%{opacity:0}}
@keyframes st-yellow{0%{opacity:0}87%{opacity:1}96%{opacity:0}}
</style>
