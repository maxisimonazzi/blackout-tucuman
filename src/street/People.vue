<script setup lang="ts">
import {computed} from 'vue'
const props=defineProps<{who?:number;seat?:boolean;drink?:boolean;patient?:boolean;lit?:boolean;shirt?:string}>()
const palette=[
 ['#f49a6f','#773036','#f45440','#64263a','#efa469'],
 ['#c16b45','#291731','#2e969a','#193861','#f8ae73'],
 ['#e49a63','#e6bb83','#dd972a','#4e3157','#ef9974'],
 ['#9c5039','#231632','#4561a2','#273456','#ac5d43'],
 ['#efac75','#48223b','#b93552','#213963','#fec293'],
]
const i=computed(()=>props.who??0)
const c=computed(()=>palette[i.value%palette.length])
</script>

<template>
  <!-- El origen está en los pies. El personaje mira hacia la derecha. -->
  <g :style="{'--st-skin':c[0],'--st-hair':c[1],'--st-shirt':shirt||c[2],'--st-pants':c[3],'--st-cheek':c[4]}">
    <ellipse cy="2" rx="38" ry="5.5" fill="#040f2b" opacity=".52"/>
    <g v-if="seat">
      <path d="M-40 -97L-20 -43L34 -41L6 -94Z" fill="#ecb947"/>
      <path d="M-38 -92L4 -90M-34 -80L9 -78M-29 -68L14 -66" stroke="#da2240" stroke-width="6"/>
      <path d="M-20 -40L30 -40L35 -33L-18 -33Z" fill="#e88639"/>
      <path d="M-34 -1L21 -52M24 0L-17 -47L-41 -95M1 -96L25 -44L0 -5" stroke="#aeaeba" stroke-width="4" fill="none" stroke-linejoin="round"/>
      <path d="M-12 -40L30 -42L34 -8H23L19 -26H-10Z" fill="var(--st-pants)"/>
      <path d="M21 -10L35 -12L46 -4L46 -1L23 -2Z" fill="#241431"/>
      <path d="M-12 -39L17 -37L19 -11L10 -7L3 -27L-18 -26Z" fill="var(--st-skin)"/>
      <path d="M-20 -46H17L18 -23H-12Q-25 -27 -20 -46Z" fill="var(--st-pants)"/>
      <path d="M8 -9L18 -11L30 -4V0H9Z" fill="#211534"/>
    </g>
    <g v-else>
      <path d="M-18 -58L18 -59L24 -6H13L2 -43L-6 -38L-9 -8L-20 -4Z" fill="var(--st-pants)"/>
      <path d="M-18 -59L-5 -55L-15 -11H-19ZM4 -49L11 -50L20 -8H14Z" fill="#030c24" opacity=".4"/>
      <path d="M-22 -1L-20 -9L-10 -10L0 -5L1 -1ZM14 -1L13 -9H25L32 -4V-1Z" fill="#12112d"/>
    </g>
    <g :transform="seat?'translate(-7 17) skewX(8)':''">
      <g class="st-shift" :style="{'animation-delay':(-i*1.4)+'s'}">
        <path d="M10 -92L21 -79L36 -73L33 -66L12 -72L3 -84Z" fill="var(--st-skin)"/>
        <path d="M-8 -111H5V-99L14 -94L-8 -86L-15 -95L-8 -100Z" fill="var(--st-skin)"/>
        <path d="M-22 -91L-12 -99Q-6 -93 5 -99Q22 -93 17 -72L21 -55H-21L-17 -77L-25 -81Z" fill="var(--st-shirt)"/>
        <path fill="#261631" opacity=".23" d="M-23 -88L-9 -89L-15 -70L-4 -59H-21L-16 -76L-25 -81Z"/>
        <path d="M-18 -82L-17 -69L-8 -59L-21 -60Z" fill="var(--st-shirt)"/>
        <path d="M-26 -79L-13 -80L-10 -67L12 -62L9 -55L-17 -59Z" fill="var(--st-skin)"/>
        <path d="M-25 -82L-12 -85L-11 -77L-25 -75Z" fill="var(--st-shirt)"/>
        <g v-if="drink" transform="translate(11 -60)">
          <path d="M-4 -13H8Q14 -3 4 3Q-6 3 -4 -13Z" fill="#622739"/>
          <path d="M-4 -11H9M1 -13L-5 -24" stroke="#ece2ae" stroke-width="2.6"/>
        </g>
        <g class="st-head">
          <path v-if="i%2===0" d="M-4 -130Q-26 -130 -23 -108L-27 -98L-12 -96L-6 -107Z" fill="var(--st-hair)"/>
          <path d="M-13 -120Q-12 -134 6 -130L12 -123L13 -117L17 -112L13 -111Q12 -100 1 -102L-10 -109Z" fill="var(--st-skin)"/>
          <path d="M-11 -111Q-19 -115 -14 -127Q-7 -139 3 -134Q17 -136 16 -125L12 -123L4 -125L0 -118L-5 -117L-7 -107Z" fill="var(--st-hair)"/>
          <circle cx="-6" cy="-114" r="4" fill="var(--st-skin)"/>
          <path v-if="i%2===1" d="M-4 -114L1 -110H12V-105Q3 -97 -4 -105Z" fill="var(--st-hair)"/>
          <path v-else d="M-11 -131Q-24 -142 -27 -129Q-29 -119 -14 -122Z" fill="var(--st-hair)"/>
          <circle cx="8" cy="-118" r="1.5" fill="#20132f"/>
          <path d="M6 -109L10 -108" stroke="#642439" stroke-width="1.3"/>
          <path v-if="lit" d="M12 -124L14 -116L17 -112L12 -109V-116Z" fill="#ffd48b"/>
          <path v-if="patient" d="M-13 -115L12 -112L11 -104L-4 -109Z" fill="#b8f3f0"/>
        </g>
      </g>
    </g>
    <path v-if="seat" d="M-35 0L19 -50M20 -1L-19 -51L-39 -96M-24 -55H20" fill="none" stroke="#ffe4ac" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</template>

<style scoped>
.st-head{animation:street-look 5.4s ease-in-out infinite;transform-origin:0 -103px}
@keyframes street-look{0%,48%,100%{transform:rotate(0)}57%,65%{transform:rotate(7deg)}}
</style>
