<script setup lang="ts">
defineProps<{running:boolean}>()
</script>
<template>
  <g>
    <ellipse rx="72" ry="8" fill="#070e22" opacity=".66"/>
    <path d="M-53 -12Q-108 -1 -66 2L-127 5L-153 -6" stroke="var(--st-dark)" stroke-width="4" fill="none"/>
    <circle cx="-39" cy="-7" r="11" fill="#0a1323"/><circle cx="40" cy="-7" r="11" fill="#0a1323"/>
    <g :class="{motor:running}">
      <path d="M-49 -7V-50H50V-7Z" fill="#161c37"/>
      <path d="M-45 -10V-52H45V-10Z" fill="#ec7536"/>
      <path d="M-42 -40H44V-11H-42Z" fill="#373647"/>
      <path d="M10 -34H37V-15H10Z" fill="#0c1935"/>
      <circle cx="17" cy="-26" r="4" fill="#66737a"/><circle cx="29" cy="-26" r="3" :fill="running?'#66ff94':'#8b4544'"/>
      <path d="M-35 -25H1" stroke="#10142b" stroke-width="18" stroke-dasharray="3 3"/>
      <rect x="-51" y="-55" width="104" height="49" rx="7" fill="none" stroke="#16172d" stroke-width="5"/>
      <path d="M-32 -54H-8M3 -54H30" stroke="#ffc84b" stroke-width="3"/>
    </g>
    <g v-if="running" transform="translate(60 -35)">
      <path class="st-steam" d="M0 4Q12 2 8 -13Q10 -30 21 -23Q9 -12 20 -7Q16 9 0 4Z" fill="#aca0aa"/>
    </g>
  </g>
</template>
<style scoped>
.motor{animation:motor .14s linear infinite alternate}
@keyframes motor{to{transform:translateY(-1.3px)}}
</style>
