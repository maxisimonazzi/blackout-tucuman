<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
import Car from './Car.vue'
import Signal from './Signal.vue'
import People from './People.vue'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>
<template>
  <g>
    <path v-if="s.rain" d="M0 437L112 428L199 436L135 444H0ZM401 443L522 429H654L761 438L676 444Z" fill="#8ca7cf" opacity=".26"/>
    <path v-if="s.rain" d="M42 435H119M151 440H178M536 432H658M447 440H539M573 442H607" stroke="#a7b9df" stroke-width="2.2" opacity=".72"/>
    <Signal v-if="s.signals&&s.place!=='crossing'&&s.place!=='screen'&&s.place!=='pitch'" transform="translate(774 192) scale(.79)" :ink="ink" off/>
    <g v-if="s.protest" :transform="s.corridor?'translate(590 447) scale(.83)':'translate(360 458)'">
      <People v-for="n in 4" :key="n" :transform="'translate('+(n*54-64)+' 0) scale('+(n%2?1:-1)+' 1)'" :who="n"/>
      <path d="M-2 -45V-164M139 -45V-164" stroke="#723c34" stroke-width="6"/>
      <rect x="-35" y="-178" width="210" height="50" rx="4" fill="#f5dbad"/>
      <text x="70" y="-143" font-size="29" text-anchor="middle" fill="#8b241d">¡QUEREMOS LUZ!</text>
    </g>
    <g v-if="s.crew||s.corridor" transform="translate(196 446)">
      <g :class="{'st-priority':s.corridor&&!s.crew}">
        <Car :ink="ink" service="repair" lit/>
      </g>
    </g>
    <g v-if="s.corridor" transform="translate(735 430)">
      <People :who="1" shirt="#d1e342"/>
      <path d="M-15 -89L-3 -84L13 -90M-19 -66H19" stroke="#fff6d6" stroke-width="6" fill="none"/>
    </g>
  </g>
</template>
<style scoped>
.st-priority{animation:st-passage 10s linear infinite}
@keyframes st-passage{0%{transform:translateX(-250px)}62%{transform:translateX(890px)}100%{transform:translateX(930px)}}
</style>
