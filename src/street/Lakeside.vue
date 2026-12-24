<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
import People from './People.vue'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>
<template>
  <g>
    <g v-for="n in 17" :key="n" :transform="'translate('+(n*64-79)+' '+(179+Math.sin(n*56)*17)+') scale(.68 .38)'">
      <use :href="ink.ref('tree')"/>
    </g>
    <path d="M0 202L920 196V333H0Z" fill="var(--st-leaf)"/>
    <g v-for="(x,i) in [132,307,537,754]" :key="x">
      <use :href="ink.ref('palm')" :transform="'translate('+x+' 128) scale(.58)'" color="var(--st-leaf)"/>
      <use :href="ink.ref(s.mode==='limited'&&i%2?'lantern-post':'lantern')" :transform="'translate('+(x+61)+' 179) scale(.27)'"/>
    </g>
    <path fill="var(--st-river)" d="M0 225H920V386H0Z"/>
    <path :fill="ink.paint('shadow')" d="M0 224H920V298H0Z" opacity=".82"/>
    <g v-for="(x,i) in [193,368,598,815]" :key="x">
      <path class="st-powered" :class="i%2?'st-b':''" :transform="'translate('+x+' 225)'" d="M-4 0H5L18 90H-20Z" :fill="ink.paint('pool')"/>
    </g>
    <g class="st-pond">
      <path v-for="n in (mini?16:57)" :key="n" :transform="'translate('+((n*99.1)%883)+' '+(228+(n*38.93)%125)+')'" :d="'M0 0h'+(14+n%4*5)" stroke="#9cdeea" stroke-width="2" opacity=".43"/>
    </g>
    <ellipse v-for="n in (s.rain?17:0)" :key="n" :cx="(n*127.42)%923" :cy="236+(n*61)%109" rx="17" ry="3" fill="none" stroke="#b0d6e8" opacity=".5" class="st-twinkle"/>
    <g transform="translate(535 289)">
      <g class="st-rowboat">
        <ellipse rx="88" ry="6" fill="#071c3b" opacity=".65"/>
        <path d="M-92 -30L-57 0H46L89 -27Z" fill="#d54238"/>
        <path d="M-92 -31L91 -28" stroke="#ffd681" stroke-width="6"/>
        <path d="M-78 -20L74 -18" stroke="#3f2845" stroke-width="3"/>
        <g v-if="!s.rain">
          <People transform="translate(16 -17) scale(-.34 .34)" :who="1"/>
          <path d="M-61 -27H44" stroke="#f59142" stroke-width="9"/>
          <path d="M-55 -75V-31M42 -75V-31" stroke="#2b1936" stroke-width="4"/>
          <path d="M-74 -65L-59 -87H41L55 -65Z" fill="#fc7431"/>
          <path d="M-74 -67H55" stroke="#ffe4a4" stroke-width="6"/>
        </g>
      </g>
    </g>
    <path d="M0 296L920 391V460H0Z" fill="var(--st-walk)"/>
    <path d="M0 294L920 393" stroke="var(--st-shadow)" stroke-width="8"/>
    <path d="M0 328L912 423M83 460L265 321M282 460L420 341M489 460L592 364M703 459L759 377" stroke="var(--st-shadow)" stroke-width="2"/>
    <use :href="ink.ref('tree')" transform="translate(111 53) scale(1.82 1.31)"/>
    <use :href="ink.ref('tree')" transform="translate(829 70) scale(1.39 1.47)"/>
    <use :href="ink.ref('lantern')" transform="translate(679 153) scale(1.01)"/>
    <path d="M247 342H417V354H247ZM259 352V389H270V352ZM401 352V388H410V352ZM245 288H418V331H245Z" fill="var(--st-bark)"/>
    <path d="M253 304H414M253 319H414" stroke="#a55c44" stroke-width="6"/>
    <People v-if="!s.rain" transform="translate(302 392)" :who="2"/>
    <People v-if="!s.rain" transform="translate(386 395) scale(-1 1)" :who="4"/>
    <path d="M0 332Q180 393 217 460H0ZM734 460Q861 394 920 387V460Z" fill="var(--st-leaf)"/>
    <path d="M0 0H560L514 26L433 20L406 48L366 37L312 64L272 47L226 88L186 65L97 109L0 58ZM920 0H612L701 37L773 21L798 51L872 34L905 81L920 77Z" fill="#a93f71"/>
    <path d="M0 0H517L422 22L367 14L310 35L239 16L196 51L177 30L121 51L76 35L41 52L0 32ZM920 0H685L744 19L792 10L845 23L884 11L920 35Z" fill="#e27294"/>
    <path v-for="n in (mini?3:16)" :key="n" :transform="'translate('+(n*101.7%902)+' '+(n*41%115)+')'" d="M0 0Q7 -2 9 8Q1 9 0 0" fill="#fb95b2" class="st-petal" :style="{'animation-delay':(-n*.84)+'s'}"/>
  </g>
</template>
<style scoped>
.st-rowboat{animation:st-boat 3.2s ease-in-out infinite alternate}
.st-pond{animation:st-current 5s ease-in-out infinite alternate}
.st-petal{animation:st-fall 11s linear infinite}
@keyframes st-current{to{transform:translateX(20px)}}
@keyframes st-boat{to{transform:rotate(1deg) translate(5px,3px)}}
@keyframes st-fall{to{translate:-124px 342px;opacity:0}}
</style>
