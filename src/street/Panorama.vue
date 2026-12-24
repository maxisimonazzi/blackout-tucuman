<script setup lang="ts">
import {computed} from 'vue'
import type {StreetState} from './model'
import {inkSet} from './ink'
import {LIGHT_TIME} from './lights'
import House from './House.vue'
import Commerce from './Commerce.vue'
import Cafe from './Cafe.vue'
import Crossing from './Crossing.vue'
import Yungas from './Yungas.vue'
import Tribuna from './Tribuna.vue'
import Hospital from './Hospital.vue'
import Lakeside from './Lakeside.vue'
import Streetlife from './Streetlife.vue'

const props=defineProps<{
  scene:StreetState;calm:boolean;mini?:boolean;paused?:boolean;start?:number
}>()
const ink=inkSet()
const {id,ref,paint}=ink
const resume=computed(()=>{
  if(props.calm||props.start===undefined)return ''
  const offset=Math.round(performance.now()-props.start)
  return offset>=LIGHT_TIME?'':(-Math.max(0,offset))+'ms'
})
const clouds=computed(()=>props.scene.weather==='cloud'||props.scene.rain)
const background=computed(()=>props.scene.place!=='hill'&&props.scene.place!=='park')
const view=computed(()=>({home:House,hill:Yungas,park:Lakeside,crossing:Crossing,clinic:Hospital,
  shop:Commerce,cafe:Cafe,pitch:Tribuna,screen:Tribuna})[props.scene.place])
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" class="st-panorama" viewBox="0 0 920 460" preserveAspectRatio="xMidYMid slice"
    :class="[scene.phase,scene.mode,{clouds,wet:scene.rain,calm,paused,mini,rekindle:resume}]"
    :style="{'--st-offset':resume||'0ms'}" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id('sky')" x2="0" y2="1">
        <stop stop-color="var(--st-zenith)"/><stop offset=".57" stop-color="var(--st-sky)"/>
        <stop offset=".93" stop-color="var(--st-haze)"/>
      </linearGradient>
      <radialGradient :id="id('glow')">
        <stop stop-color="#fff9bc"/><stop offset=".13" stop-color="#ffc140" stop-opacity=".8"/>
        <stop offset=".46" stop-color="#ff9e39" stop-opacity=".35"/><stop offset="1" stop-color="#ff6a1b" stop-opacity="0"/>
      </radialGradient>
      <radialGradient :id="id('mist')">
        <stop stop-color="#fff"/><stop offset=".18" stop-color="#dffcfa" stop-opacity=".81"/>
        <stop offset="1" stop-color="#88a7ff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id('pool')" x2="0" y2="1">
        <stop stop-color="#fff294" stop-opacity=".62"/><stop offset="1" stop-color="#ffbf54" stop-opacity=".01"/>
      </linearGradient>
      <linearGradient :id="id('shadow')" x2="0" y2="1">
        <stop stop-color="#070d26" stop-opacity="0"/><stop offset="1" stop-color="#06192a" stop-opacity=".55"/>
      </linearGradient>
      <pattern :id="id('windows')" width="22" height="25" patternUnits="userSpaceOnUse">
        <path d="M4 4H17V18H4Z" fill="var(--st-glass)"/>
        <path d="M4 10H17M10 4V19" stroke="var(--st-wall)" stroke-width="2"/>
      </pattern>
      <pattern :id="id('dots')" width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1" fill="#000a31" opacity=".38"/>
      </pattern>
      <pattern :id="id('masonry')" width="39" height="16" patternUnits="userSpaceOnUse" stroke="#270f26" opacity=".23">
        <path d="M0 0H39M0 8H39M10 0V8M30 8V16" fill="none" stroke-width="1.4"/>
      </pattern>
      <filter :id="id('paper')" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".66" numOctaves="3" seed="27" stitchTiles="stitch"/>
        <feColorMatrix type="matrix" values="3.2 0 0 0 -1.1  3.2 0 0 0 -1.1  3.2 0 0 0 -1.1  0 0 0 0 1"/>
      </filter>
      <pattern v-if="!mini" :id="id('texture')" width="128" height="128" patternUnits="userSpaceOnUse">
        <rect width="128" height="128" :filter="paint('paper')"/>
      </pattern>
      <pattern :id="id('rain')" width="165" height="115" patternUnits="userSpaceOnUse">
        <path d="M7 17L1 30M51 78L38 101M131 69L128 74M18 42L8 61M62 0L51 27M87 6L77 24M113 43L96 77M153 18L149 26M143 94L132 117M161 71L159 76M85 106L80 115M62 58L60 65" stroke="#b9edff" stroke-width="1.3"/>
      </pattern>
      <g :id="id('palm')" fill="currentColor">
        <path d="M-11 180Q8 71 -2 -8L6 -7Q16 66 4 180Z"/>
        <path v-for="n in 8" :key="n" :transform="'rotate('+(n*33-146)+') scale('+(1+Math.sin(n)*.3)+' .88)'"
          d="M0 2Q-22 -66 -85 -55L-66 -55L-71 -50L-51 -50L-59 -45L-43 -43L-53 -38L-38 -36L-43 -31L-29 -30L-32 -23L-23 -22L-25 -18L-17 -18L-18 -13Z"/>
        <path d="M0 -5Q-41 -18 -54 32L-41 18L-44 23L-30 14L-29 20L-16 9V15ZM1 -4Q35 -25 49 26L38 16L39 20L29 13L28 19L16 8L14 13Z"/>
      </g>
      <g :id="id('tree')">
        <path fill="var(--st-bark)" d="M-17 240L-2 160L-8 88L-31 50L-65 15L-22 46L-10 62L-19 -12L-2 32L1 61L21 33L29 -13L29 29L78 -4L24 48L5 88L15 158L8 208L15 240Z"/>
        <g class="st-leaves">
          <path fill="var(--st-leaf)" d="M-66 58Q-103 69 -107 46Q-132 22 -110 10Q-112 -18 -82 -18Q-103 -62 -57 -52Q-33 -96 -8 -74Q6 -97 20 -75Q47 -89 63 -56Q109 -56 101 -23Q151 -9 118 24Q124 49 94 43Q70 69 50 42Q33 62 20 50Q-6 70 -34 43Q-39 62 -66 58Z"/>
          <path fill="var(--st-midleaf)" d="M-113 33Q-122 -10 -83 -11Q-94 -56 -56 -45Q-34 -81 -7 -64Q14 -93 38 -63Q64 -65 68 -40Q112 -42 91 -12Q114 -8 105 18L84 11L87 20L63 2L67 16L31 -10L22 14L3 -1L-16 20L-18 7L-35 15L-59 -2L-86 17L-80 5Z"/>
          <path fill="var(--st-leaflit)" d="M-85 -15Q-93 -53 -50 -45Q-34 -78 -14 -61Q21 -92 42 -58L60 -48L31 -54L47 -37L10 -35L15 -44L-8 -29L-9 -43L-31 -29L-31 -38L-62 -24L-56 -34Z"/>
          <path :fill="paint('dots')" d="M-86 15L-19 -32L54 -40L98 1L110 38L25 43L-70 53Z"/>
        </g>
      </g>
      <g :id="id('spark')" fill="currentColor"><path d="M0 -16L2 -2L14 0L2 2L0 16L-2 2L-14 0L-2 -2Z"/></g>
      <g :id="id('lantern-post')">
        <path d="M-8 240L-3 207V19L-9 14L-13 -12L-18 -13L-3 -23L0 -34L3 -23L18 -13L13 -12L9 14L3 19L3 207L8 240Z" fill="#10182c"/>
      </g>
      <g :id="id('lantern')">
        <use :href="ref('lantern-post')"/>
        <path :fill="scene.mode==='off'?'var(--st-glass)':'var(--st-light)'" d="M-9 -9H-2V10H-6ZM2 -9H9L6 10H2Z"/>
        <circle v-if="scene.mode!=='off'" r="62" :fill="paint('glow')" opacity=".73"/>
      </g>
      <g :id="id('roof')">
        <path d="M0 0V112L62 111V0L81 -2V-9H-11V0Z" fill="currentColor"/>
        <path d="M5 11H60V100H5Z" :fill="paint('windows')"/>
        <path d="M15 -8V-26L19 -29V-35H44V-27L49 -26V-8Z" fill="currentColor"/>
        <path d="M36 -8V-48M23 -39L47 -43" stroke="currentColor" stroke-width="2"/>
      </g>
    </defs>
    <rect width="920" height="350" :fill="paint('sky')"/>
    <g v-if="scene.phase==='night'" fill="#e8f8fb">
      <circle v-for="n in (mini?10:55)" :key="n" :cx="(n*n*11.791)%920" :cy="(n*28.64)%186" :r="n%7===0?1.6:.8" :opacity="n%2?.9:.5"/>
    </g>
    <g :transform="scene.place==='hill'?'translate(607 97)':'translate(258 112)'" :opacity="scene.rain?.2:.95">
      <template v-if="scene.phase==='night'">
        <circle r="97" :fill="paint('mist')" opacity=".72"/>
        <path d="M14 -30A33 33 0 1 0 30 17A36 36 0 0 1 14 -30" fill="#e8faff"/>
      </template>
      <template v-else>
        <circle r="195" :fill="paint('glow')"/>
        <circle r="64" fill="#fff7b5"/>
        <path v-for="n in (mini?0:24)" :key="n" :transform="'rotate('+(n*15)+')'" fill="#fff38a" opacity=".09" d="M-3 -64L-35 -350H24L3 -64Z"/>
      </template>
    </g>
    <g class="st-cloud" :opacity="clouds?.86:.56">
      <path fill="var(--st-cloud)" d="M-70 101L173 95L135 86L101 88L115 79L66 82Q46 56 23 86L-18 65ZM502 56L854 58L793 49L750 50Q722 24 668 44L626 42L603 51ZM195 140L470 134L405 131L335 133L295 128ZM652 122L993 100L993 76L880 87L865 79L845 87L765 91Z"/>
      <path v-if="clouds" fill="var(--st-cloudtop)" d="M-80 -2H1040V67L925 80L896 70L878 85L834 80L831 91L789 82L784 93L751 82L715 85L683 67L666 72L654 65L569 51L504 69L487 58L429 69L390 52L335 55L307 43L269 50L249 41L171 46L132 65L118 58L68 73L42 66L-80 94Z"/>
      <path v-if="clouds" fill="var(--st-cloud)" opacity=".66" d="M258 116L410 85L519 106L607 109L519 113L433 106L423 110L416 104Z"/>
    </g>
    <g v-if="scene.storm" class="st-lightning">
      <ellipse cx="357" cy="134" rx="222" ry="142" :fill="paint('mist')"/>
      <path fill="#fff" d="M439 0L322 98L383 76L287 215L401 64L344 83Z"/>
      <path d="M340 90L282 96L277 120L244 128L216 178M359 120L398 105L397 128L442 118L479 143" stroke="#caffff" stroke-width="2.5" fill="none"/>
    </g>
    <path fill="var(--st-peak)" d="M0 182L126 130L138 135L214 163L250 148L270 151L325 130L379 153L403 143L522 162L586 122L661 140L674 131L718 140L772 112L920 157V328H0Z"/>
    <path fill="var(--st-ridge)" d="M0 206L116 164L170 168L193 161L268 173L318 162L360 179L498 167L536 179L591 181L653 164L665 172L729 149L797 162L852 148L920 155V355H0Z"/>
    <g v-if="background">
      <g v-for="n in 19" :key="n" :transform="'translate('+(n*52-60)+' '+(208+Math.sin(n*27)*24)+') scale(.89 .87)'">
        <use :href="ref('roof')" :color="n%3?'var(--st-wall)':'var(--st-architecture)'"/>
        <path v-if="n%3===1" fill="var(--st-shadow)" d="M0 1H61V14H0ZM0 30H61V37H0Z"/>
        <path v-if="n%3" class="st-bulb" :class="n%2?'st-b':'st-c'" d="M5 25H17V39H5ZM27 50H39V65H27ZM5 76H17V89H5Z"/>
      </g>
    </g>
    <component :is="view" :s="scene" :ink="ink" :mini="!!mini"/>
    <Streetlife :s="scene" :ink="ink" :mini="!!mini"/>
    <g v-if="scene.rain">
      <rect x="-220" y="-360" width="1380" height="870" :fill="paint('rain')" opacity=".39" class="st-downpour"/>
      <rect v-if="!mini&&scene.storm" x="-220" y="-360" width="1380" height="870" :fill="paint('rain')" opacity=".21" class="st-downpour st-fast"/>
    </g>
    <rect v-if="!mini" width="920" height="460" :fill="paint('texture')" opacity=".27" style="mix-blend-mode:soft-light"/>
  </svg>
</template>

<style src="./scenery.css"></style>
