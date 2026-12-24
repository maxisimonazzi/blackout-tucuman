<script setup lang="ts">
import type {InkSet} from './ink'
defineProps<{ink:InkSet;taxi?:boolean;service?:'repair'|'medic';lit:boolean}>()
</script>
<template>
  <g>
    <ellipse rx="103" ry="9" fill="#08122d" opacity=".7"/>
    <path v-if="service" d="M-96 -17V-82L-88 -90L37 -88L66 -47L90 -40L98 -17Z" fill="#d4e0db"/>
    <path v-else d="M-94 -19V-39L-74 -48L-42 -71H26L60 -45L87 -41L95 -16Z" :fill="taxi?'#fbebcb':'#ee5435'"/>
    <path :d="service?'M16 -79H34L55 -47H16Z':'M-65 -45L-40 -65H22L49 -45Z'" fill="#101936"/>
    <path d="M-94 -32H96L98 -14H-96Z" :fill="service?'#507d95':taxi?'#beaf9f':'#ae3041'"/>
    <path v-if="taxi" d="M-14 -65L-10 -45M-21 -73H11" stroke="#242138" stroke-width="6"/>
    <path v-if="taxi" d="M-82 -37H77" stroke="#22263c" stroke-width="5" stroke-dasharray="5 4"/>
    <path d="M47 -43L27 -49Q19 -58 8 -53L6 -46Z" fill="#2c3f5a"/>
    <path v-if="service" d="M-98 -42H65" :stroke="service==='medic'?'#11a29f':'#f18632'" stroke-width="9"/>
    <path v-if="service==='medic'" d="M-58 -79H-45V-71H-35V-59H-45V-51H-58V-59H-67V-71H-58Z" fill="#c52f47"/>
    <path v-if="service==='repair'" d="M-54 -80H-33L-50 -67H-39L-62 -47L-57 -60H-66Z" fill="#2a3552"/>
    <g v-if="service" transform="translate(8 -91)">
      <path d="M-15 0V-6H15V0Z" :fill="service==='repair'?'#ffa347':'#53c1e1'"/>
      <ellipse class="st-twinkle" rx="50" ry="25" :fill="ink.paint(service==='repair'?'glow':'mist')"/>
    </g>
    <g v-for="x in [-60,60]" :key="x" :transform="'translate('+x+' -15)'">
      <circle r="17" fill="#10112a"/><circle r="9" fill="#576e7b"/><circle r="5" fill="#121a38"/>
    </g>
    <path d="M78 -39L90 -36L94 -29H80Z" fill="#ffedc1"/>
    <path d="M-95 -37H-87V-27H-95Z" fill="#d22339"/>
    <g v-if="lit">
      <ellipse cx="85" cy="-33" rx="39" ry="29" :fill="ink.paint('glow')"/>
      <path d="M92 -30L216 8H129Z" fill="#ffeaa1" opacity=".23"/>
    </g>
  </g>
</template>
