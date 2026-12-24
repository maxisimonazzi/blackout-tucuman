<script setup lang="ts">
defineProps<{ who?: 'mama' | 'fede' | 'vos' }>()
</script>

<template>
  <svg class="home-avatar" viewBox="0 0 72 72" aria-hidden="true">
    <template v-if="!who">
      <path fill="#60c3b3" d="M0 0h72v72H0z"/>
      <circle cx="49" cy="18" r="12" fill="#ffdf86"/>
      <path fill="#348379" d="m-2 35 14-16 12 8 10-11 8 3 18 13 13-5v42H-2Z"/>
      <path fill="#176457" d="M0 47Q39 21 72 38V72H0Z"/>
      <path fill="#ffd88f" d="M12 38 33 23l23 13v24H12z"/>
      <path fill="#d77751" d="M7 40 31 20q2-2 4 0l28 18-4 5-26-16-23 17z"/>
      <path fill="#784041" d="m11 43 22-17 25 16v4L33 30 11 47Z"/>
      <path fill="#f7a067" d="m36 32 20 13v15H36z"/>
      <path fill="#3d3b4a" d="M19 43h10v17H19zm17 1h14v10H36z"/>
      <path fill="#fff0a3" d="M38 46h4v6h-4zm6 0h4v6h-4z"/>
      <path fill="#32644d" d="M0 55q3-9 10-6t5 10h38q-4-10 6-9t14-7v29H0Z"/>
      <path fill="#ffd386" d="M19 59h11l11 13H23z"/>
      <path fill="#fff4e6" d="M29 34a2 2 0 0 1 4-1 2 2 0 0 1 4 1q0 2-4 5-4-3-4-5"/>
    </template>
    <template v-else-if="who==='mama'">
      <path fill="#e49783" d="M0 0h72v72H0z"/>
      <circle cx="26" cy="10" r="37" fill="#f3b771"/>
      <path fill="#533341" d="M12 49C0 36 17 29 12 19 12 4 43-2 52 12c12 1 8 14 12 24q8 16-10 20T12 49"/>
      <path fill="#2d626e" d="M5 72q4-18 20-19h22q15 2 19 19z"/>
      <path fill="#d98263" d="M29 48h14v8q-7 12-14 0z"/>
      <path fill="#ffbc8b" d="M17 32c-8-6-6 9 1 8C22 60 51 55 53 40q10-2 3-10l-3 2Q50 23 37 15q-4 9-20 12Z"/>
      <path d="M16 24q7-1 15-9M47 14q8 3 9 11" stroke="#cd9071" stroke-width="2" stroke-linecap="round" fill="none"/>
      <g stroke="#3a2937" stroke-width="2" fill="none">
        <circle cx="27" cy="33" r="6"/><circle cx="44" cy="33" r="6"/>
        <path d="M33 32h5m-17-1-6-2m35 2 6-2M25 33q2-3 4 0m13 0q2-3 4 0"/>
      </g>
      <circle cx="15" cy="41" r="2.4" fill="#ffe581"/><circle cx="56" cy="41" r="2.4" fill="#ffe581"/>
      <path fill="#a64448" d="M29 42q7 3 14-1-4 12-14 1"/><path fill="#fff8da" d="M30 42q6 3 12-1-1 6-12 1"/>
      <path d="m25 54 10 9-12 2zm22 0-10 9 12 2z" fill="#ffebbd"/>
    </template>
    <template v-else>
      <path fill="#5086aa" d="M0 0h72v72H0z"/>
      <circle cx="47" cy="19" r="31" fill="#7abbd2"/>
      <path fill="#314462" d="M5 72q2-15 20-19h22q19 3 22 19z"/>
      <path fill="#be684e" d="M28 44h16v10l-8 9-8-9Z"/>
      <path fill="#e99968" d="M17 28q18-16 36 0v5q9-5 6 5-1 3-6 3-3 14-17 14T17 40q-8 0-5-8l5 1z"/>
      <path fill="#3e2730" d="M16 36C15 30 8 27 15 21 7 9 24 15 23 8q9-8 17 0 7-6 13 2 15 2 6 15t-6 11l-2-13q-9-5-19-3t-13 6z"/>
      <path fill="#2d303a" d="M14 25C11-1 51-1 56 20l9 4-4 3q-23-7-47 1z"/>
      <path fill="#f8b94f" d="M40 7h-7l-4 8h5l-1 5 10-10h-5z"/>
      <path fill="#573033" d="M18 36q6 11 12 5 7-3 12 0 7 5 12-6-1 21-18 21T18 36"/>
      <path d="M27 32v3m17-3v3" stroke="#382431" stroke-width="3.6" stroke-linecap="round"/>
      <path fill="#fff1d3" d="M30 44q7 2 12 0-5 8-12 0"/>
      <path fill="#efba52" d="m25 53 11 8 11-8 3 1-14 12-14-12z"/>
    </template>
  </svg>
</template>

<style scoped>
.home-avatar{width:42px;height:42px;flex:none;border-radius:50%;overflow:hidden;box-shadow:0 0 0 1px #eefff02b}
</style>
