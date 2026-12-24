<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>
<template>
  <g :style="{'--local':s.place==='pitch'?'#56b9dc':'#cb2436'}">
    <defs>
      <pattern :id="ink.id('stands')" width="62" height="26" patternUnits="userSpaceOnUse">
        <path d="M0 5H58M3 17H61M16 24H49" stroke="var(--local)" stroke-width="7" stroke-dasharray="6 4 1 7"/>
        <path d="M0 5H58M0 13H61M12 22H49" stroke="#ffedb9" stroke-width="3" stroke-dasharray="2 4 4 8"/>
      </pattern>
      <g :id="ink.id('floodlight')">
        <path d="M-15 142L-8 0H8L15 142M-12 29L11 50L-11 73L13 96L-13 119M12 29L-11 50L11 73L-13 96L13 119" stroke="#0b1830" fill="none" stroke-width="6"/>
        <path fill="#193457" d="M-55 -23H55V23H-55Z"/>
        <path v-for="n in 4" :key="n" d="M-50 0H51" :transform="'translate(0 '+(n*10-25)+')'" :stroke="s.mode==='off'?'#0c1122':'#fffad6'" stroke-width="8" stroke-dasharray="8 2"/>
        <ellipse v-if="s.mode!=='off'" :fill="ink.paint('mist')" rx="145" ry="122"/>
      </g>
      <g :id="ink.id('fan')" fill="#07102b">
        <path d="M-30 13L-24 -27L-48 -56L-57 -92L-54 -106L-46 -97L-45 -88L-37 -68L-13 -46H16L37 -64L45 -87L43 -99L54 -107L57 -95L48 -58L27 -24L35 11Z"/>
        <circle cy="-56" r="16"/>
        <path d="M-21 -31Q-4 -41 22 -30L31 8H-31Z" fill="var(--local)"/>
        <path d="M-23 -25L-31 8M0 -34V10M19 -27L28 8" stroke="#ffe9b5" stroke-width="8"/>
      </g>
    </defs>
    <g v-for="i in 2" :key="i" :transform="i===1?'':'translate(920 0) scale(-1 1)'">
      <path d="M235 75L325 75L683 316H442Z" fill="#c3eaff" opacity=".32" class="st-powered" :class="{'st-b':i===2}"/>
      <use :href="ink.ref('floodlight')" transform="translate(277 76) rotate(-5)" :opacity="s.mode==='limited'&&i===2?.4:1"/>
    </g>
    <path fill="#19203b" d="M0 84Q458 252 920 84V460H0Z"/>
    <path :fill="ink.paint('stands')" :opacity="s.mode==='off'?.17:s.mode==='full'?.96:.67" d="M0 102Q458 261 920 102V294H0Z"/>
    <path d="M0 88Q458 259 920 88M0 127Q460 289 920 127M0 224Q458 293 920 224" stroke="var(--local)" stroke-width="11" fill="none"/>
    <path d="M0 105Q458 269 920 105M0 214Q458 285 920 214" stroke="#f5ece1" stroke-width="4" fill="none"/>
    <path d="M0 276Q458 293 920 276V460H0Z" :fill="s.mode==='off'?'#143740':s.mode==='limited'?'#167171':'#239558'"/>
    <path d="M114 300H807L900 366H25ZM460 301V371" fill="none" stroke="#b7e2b4" stroke-width="3"/>
    <ellipse cx="460" cy="328" rx="68" ry="19" fill="none" stroke="#cdf1cf" stroke-width="3"/>
    <path d="M95 313L178 312L155 342H56M828 313L741 312L765 342H866" fill="none" stroke="#b7e2b4" stroke-width="3"/>
    <g v-if="s.match==='playing'" class="st-players">
      <path v-for="n in 14" :key="n" :transform="'translate('+(170+n*40)+' '+(326+Math.sin(n*54)*18)+')'" d="M-5 -13H5V-4H-5Z" :fill="n%2?'#e92441':'#90deff'"/>
      <circle cx="450" cy="326" r="4" fill="#ffd"/>
    </g>
    <g v-if="s.place==='screen'" transform="translate(460 214)">
      <path d="M-103 121V21H103V121" stroke="#0c142a" stroke-width="11" fill="none"/>
      <rect x="-157" y="-96" width="314" height="181" rx="6" fill="#081224"/>
      <g class="st-powered">
        <rect x="-147" y="-86" width="294" height="161" fill="#25996e"/>
        <path d="M-130 -75H131V61H-130ZM0 -75V61M-130 -43H-96V24H-130M130 -43H96V24H130" stroke="#e0f1ba" fill="none" stroke-width="3"/>
        <circle cy="-7" r="33" stroke="#e0f1ba" fill="none" stroke-width="3"/>
        <g v-if="s.match==='playing'" class="st-players">
          <circle v-for="n in 12" :key="n" :cx="-92+n*14" :cy="-6+Math.sin(n*55)*40" r="6" :fill="n%2?'#e92441':'#90deff'"/>
          <circle cx="23" cy="6" r="4.5" fill="#f8ffd6"/>
        </g>
      </g>
    </g>
    <path d="M0 288L121 323L160 312L234 370L324 364L363 382L470 369L572 391L698 337L746 346L846 309L920 314V460H0Z" fill="#07142b"/>
    <circle v-for="n in 28" :key="n" :cx="n*34-20" :cy="352+Math.sin(n*12.67)*14+n%4*12" r="18" fill="#101b34"/>
    <g v-if="s.mode==='off'">
      <g v-for="n in (mini?32:105)" :key="n" :transform="'translate('+(n*126.217%914)+' '+(208+Math.cos(n*42.2)*39-42*Math.abs((n*126.217%914)-460)/460)+')'">
        <circle v-if="!mini&&n%3===1" r="16" :fill="ink.paint('mist')" class="st-twinkle"/>
        <circle r="2.3" :opacity="n%2?.65:1" fill="#d4faff"/>
      </g>
    </g>
    <g v-for="i in 2" :key="i" :transform="i===1?'':'translate(920 7) scale(-1 1)'">
      <path d="M109 77L238 437M302 245L388 440" stroke="#0b1029" stroke-width="8"/>
      <g :class="{'st-flag':!mini}">
        <path d="M109 78C179 44 180 130 258 99L306 226C222 255 231 169 155 205Z" fill="var(--local)"/>
        <path d="M125 121C197 88 199 172 274 141L289 182C210 213 212 130 140 163Z" fill="#fff3ce"/>
        <path d="M140 69L180 76L228 211L192 196Z" :fill="ink.paint('dots')"/>
        <path d="M300 243L375 239L413 258L430 330L382 299L326 304Z" fill="var(--local)"/>
        <path d="M309 263L374 259L418 282L423 305L375 279L316 283Z" fill="#ffecbc"/>
      </g>
      <g v-for="(x,n) in [45,166,293,392]" :key="x" :transform="'translate('+x+' '+(412+Math.sin(n)*36)+') scale('+(1+n%2*.2)+')'">
        <g v-if="!mini" :class="{'st-clap':s.match==='playing'}" :style="{animationDelay:-n*.24+'s'}">
          <use :href="ink.ref('fan')"/>
        </g>
        <use v-else :href="ink.ref('fan')"/>
      </g>
    </g>
    <path d="M0 457L920 441V460H0Z" fill="#050b20"/>
    <circle v-for="n in 12" :key="'head'+n" :cx="n*85-60" :cy="455+Math.sin(n)*13" r="31" fill="#050b20"/>
  </g>
</template>
<style scoped>
.st-flag{animation:st-flag 2.4s ease-in-out infinite alternate;transform-origin:120px 113px}
.st-clap{animation:st-clap 1.34s ease-out infinite}
.st-players{animation:st-run 6.3s ease-in-out infinite alternate}
@keyframes st-flag{to{transform:rotate(-3deg) skewY(6deg)}}
@keyframes st-clap{0%,60%,100%{transform:translateY(0)}72%{transform:translateY(-12px)}}
@keyframes st-run{to{transform:translateX(34px)}}
</style>
