<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
import Car from './Car.vue'
import People from './People.vue'
import Generator from './Generator.vue'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>

<template>
  <g>
    <path d="M0 312H920V460H0Z" fill="var(--st-walk)"/>
    <path d="M0 395L920 360V460H0Z" fill="var(--st-road)"/>
    <path d="M0 389L920 354" stroke="var(--st-paint)" stroke-width="6"/>
    <path d="M92 115L461 19L772 67V311L544 337L92 307Z" fill="var(--st-wall)"/>
    <path d="M92 115L461 19L544 81V337L92 307Z" fill="var(--st-architecture)"/>
    <path d="M337 57L463 24L546 57V337L337 309Z" fill="var(--st-plaster)"/>
    <path d="M80 109L460 11L786 58V74L466 29L80 129Z" fill="var(--st-paint)"/>
    <g v-for="(x,i) in [113,173,237,300,549,614,679]" :key="x" :transform="'translate('+x+' '+(i<4?117-14*i:24+11*i)+')'">
      <path d="M4 13H49V235H3Z" fill="var(--st-shadow)"/>
      <path v-for="n in 3" :key="n" :transform="'translate(7 '+(n*43-26)+')'" class="st-bulb" :class="n%2?'st-b':'st-c'" d="M0 0H14V26H0ZM18 0H38V26H18Z"/>
    </g>
    <g transform="translate(439 99)">
      <circle v-if="s.backed||s.mode==='full'" :fill="ink.paint('mist')" r="93" opacity=".56"/>
      <path d="M-15 -37H15V-15H37V15H15V37H-15V15H-37V-15H-15Z" :fill="s.backed||s.mode==='full'?'#f5ebb6':'#193154'"/>
    </g>
    <path d="M293 178H675V346H293Z" fill="#16344a"/>
    <path d="M313 209H660V337H313Z" :fill="s.backed||s.mode==='full'?'#8fd7d8':'#0a1938'"/>
    <path d="M345 211V342M406 211V342M488 211V342M565 211V342M635 211V342" stroke="#154456" stroke-width="9"/>
    <path d="M438 338V222H555V338Z" :fill="s.backed||s.mode==='full'?'#ffe5a5':'#0a1938'"/>
    <path d="M496 223V337M312 281H656" stroke="#184c5c" stroke-width="6"/>
    <path d="M248 146H693L744 182L735 214H221L214 184Z" fill="#087b86"/>
    <path d="M219 204H738V219H219Z" fill="#214059"/>
    <path d="M297 213V355H280V213ZM684 213H701V342H684Z" fill="#185469"/>
    <text x="480" y="193" text-anchor="middle" font-size="48" letter-spacing="6" :fill="s.backed||s.mode==='full'?'#fff3cb':'#162f49'">GUARDIA</text>
    <g v-if="s.backed||s.mode==='full'">
      <path d="M286 214L227 335H525L426 214ZM558 214L514 338H691L649 214Z" :fill="ink.paint('pool')" opacity=".43"/>
    </g>
    <use :href="ink.ref('tree')" transform="translate(112 146) scale(1 .92)"/>
    <use :href="ink.ref('palm')" transform="translate(825 115) scale(1.28)" color="var(--st-leaf)"/>
    <Generator transform="translate(637 348) scale(1.11)" :running="s.mode!=='full'&&s.backed"/>
    <People transform="translate(459 349) scale(.82)" :who="1" shirt="#5ac0bc" patient/>
    <People transform="translate(521 350) scale(-.9 .9)" :who="4" shirt="#eddcb9" patient/>
    <path v-for="n in 6" :key="n" :transform="'translate('+(n*38+376)+' 402)'" d="M0 0H24L-12 52H-44Z" fill="#ffe8b2" opacity=".65"/>
    <Car transform="translate(268 393) scale(1.48)" :ink="ink" service="medic" :lit="s.phase!=='day'||s.rain"/>
    <use :href="ink.ref('lantern')" transform="translate(747 137) scale(1.1)"/>
    <path d="M0 368L86 365L225 460H0ZM741 460L820 398L920 374V460Z" fill="var(--st-leaf)"/>
  </g>
</template>
