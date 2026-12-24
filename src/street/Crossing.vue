<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
import Signal from './Signal.vue'
import Car from './Car.vue'
import People from './People.vue'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>

<template>
  <g>
    <!-- La cúpula cierra el punto de fuga de la avenida. -->
    <g transform="translate(457 120)">
      <path fill="var(--st-shadow)" d="M-174 187V65H172V188Z"/>
      <path fill="var(--st-paint)" d="M-162 183V70H161V185Z"/>
      <path d="M-175 62H173V66L162 72H-170ZM-174 140H176V147H-174Z" fill="var(--st-paint)"/>
      <path v-for="n in 11" :key="n" :transform="'translate('+(n*29-174)+' 115)'" d="M-11 18V-26Q0 -43 11 -26V18ZM-11 68V44Q0 24 11 44V68Z" fill="var(--st-glass)"/>
      <path v-for="n in 11" :key="'w'+n" :transform="'translate('+(n*29-174)+' 115)'" class="st-bulb" :class="n%2?'st-b':'st-c'" d="M-8 11V-14H-1V11ZM2 11V-14H8V11Z"/>
      <path d="M-58 64V6L-53 1Q-50 -43 -8 -55L-2 -68L4 -55Q51 -44 53 2L59 8V64Z" fill="var(--st-shadow)"/>
      <path d="M-53 5Q-48 -42 -6 -53Q-40 -37 -40 5ZM-31 5Q-28 -41 -2 -53Q-20 -30 -20 5ZM-4 5V-51Q4 -24 4 5Z" fill="var(--st-plaster)"/>
      <path d="M-62 5H60V12H-62ZM-62 28H60V34H-62Z" fill="var(--st-paint)"/>
      <path class="st-bulb" d="M-49 20H53" stroke="var(--st-paint)" stroke-width="10" stroke-dasharray="4 7"/>
      <path d="M-74 75L-53 59L-46 60L-37 45L-23 47L0 30L23 47L37 45L46 60L54 59L74 75Z" fill="var(--st-plaster)"/>
      <path d="M-73 74L0 35L73 74ZM-67 78H67M-67 134H67" stroke="var(--st-paint)" stroke-width="6" fill="none"/>
      <circle cy="57" r="11" fill="var(--st-glass)" stroke="#ffcc67" stroke-width="3"/>
      <path d="M0 49V57L6 60" stroke="#ffce67" stroke-width="2" fill="none"/>
    </g>
    <g v-for="i in 2" :key="i" :transform="i===1?'':'translate(920 0) scale(-1 1)'">
      <path d="M0 34L180 124V319L0 355Z" fill="var(--st-shadow)"/>
      <path d="M0 80L187 150L180 164L0 103ZM0 162L188 200L184 217L0 184Z" fill="var(--st-plaster)"/>
      <path d="M0 220L181 236V313L0 331Z" fill="var(--st-glass)"/>
      <path class="st-bulb" :class="{'st-b':i===1}" d="M0 230L162 243V307L0 321Z"/>
      <path stroke="var(--st-shadow)" stroke-width="7" d="M34 215V328M76 210V328M116 211V329M151 219V318"/>
      <use :href="ink.ref('palm')" transform="translate(281 159) scale(.83)" color="var(--st-leaf)"/>
      <use :href="ink.ref('tree')" transform="translate(206 216) scale(.77 .45)"/>
      <use :href="ink.ref('tree')" transform="translate(349 252) scale(.38 .21)"/>
    </g>
    <path fill="var(--st-road)" d="M0 311L431 291H493L920 313V460H0Z"/>
    <path fill="var(--st-walk)" d="M0 306L411 290L340 325L0 349ZM500 291L920 309V348L576 324Z"/>
    <path fill="var(--st-paint)" d="M0 349L336 322L337 332L0 358ZM580 324L920 347V354L579 332Z"/>
    <path d="M426 298L278 463M493 299L634 463" stroke="#ffc165" stroke-width="3" fill="none" stroke-dasharray="15 10"/>
    <path v-for="n in 14" :key="n" :transform="'translate('+(n*74-100)+' 400)'" d="M8 18L55 17L50 50L0 55Z" fill="#fff3c4" opacity=".64"/>
    <path d="M0 12Q390 174 919 22M0 80Q416 170 920 63" stroke="var(--st-dark)" stroke-width="2.5" fill="none"/>
    <People transform="translate(669 327) scale(-.61 .61)" :who="2"/>
    <People transform="translate(710 326) scale(-.56 .56)" :who="3"/>
    <People transform="translate(255 329) scale(.59)" :who="1"/>
    <g transform="translate(0 365)">
      <g class="st-avenue" :class="{slow:s.signals&&!s.corridor}">
        <Car transform="translate(200 0) scale(.85)" :ink="ink" :lit="s.phase!=='day'||s.rain" :taxi="true"/>
        <Car transform="translate(-43 3) scale(.85)" :ink="ink" :lit="s.phase!=='day'||s.rain"/>
      </g>
    </g>
    <g transform="translate(920 405) scale(-1 1)">
      <g class="st-avenue st-other" :class="{slow:s.signals&&!s.corridor}">
        <Car transform="translate(223 0)" :ink="ink" :lit="s.phase!=='day'||s.rain"/>
      </g>
    </g>
    <Signal transform="translate(641 164) scale(.71)" :ink="ink" :off="s.signals"/>
    <Signal transform="translate(119 145) scale(.89)" :ink="ink" :off="s.signals"/>
    <path v-if="s.rain" d="M114 349L48 460H146L125 352ZM646 344L692 460H778L656 343Z" fill="#8aa5d9" opacity=".19"/>
    <use :href="ink.ref('tree')" transform="translate(876 94) scale(1.06)"/>
  </g>
</template>

<style scoped>
.st-avenue{animation:st-traffic 11s linear infinite}
.st-other{animation-delay:-.6s}
.st-avenue.slow{animation:st-stop 13s linear infinite}
@keyframes st-traffic{0%,38%{transform:translateX(0)}53%{transform:translateX(143px)}74%{transform:translateX(720px)}84%{transform:translateX(994px)}84.1%{transform:translateX(-330px)}94%{transform:translateX(-42px)}100%{transform:translateX(0)}}
@keyframes st-stop{0%{transform:translateX(0)}22%,36%{transform:translateX(110px)}61%,66%{transform:translateX(334px)}91%{transform:translateX(910px)}91.1%{transform:translateX(-355px)}100%{transform:translateX(0)}}
</style>
