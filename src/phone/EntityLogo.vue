<script setup lang="ts">
import type { Entidad } from '../content/tucuman/entidades'
defineProps<{ id: Entidad }>()
</script>

<template>
  <svg class="entity-logo" :data-logo="id" aria-hidden="true" viewBox="0 0 48 48" fill="none">
    <!-- Una boleta en forma de E, partida por el rayo. -->
    <g v-if="id === 'edeta'">
      <path fill="#f47817" d="M7 4h35l-5 10H16v5h15l-6 10h-9v5h20l-6 10H7z" />
      <path fill="#36414a" stroke="white" stroke-width="1.5" d="M33 8h11L33 23h9L21 46l6-17h-9z" />
    </g>
    <!-- Las dos mitades de una línea que nunca se encuentran. -->
    <g v-else-if="id === 'transnohay'">
      <path d="M3 40 11 8l8 32m10 0 8-32 8 32M6 29h10m16 0h10M3 18h15m12 0h15" stroke="#19588a" stroke-width="3.6" stroke-linejoin="round" />
      <path d="m27 3-8 20h7l-6 22 12-27h-7z" fill="#009786" />
    </g>
    <!-- Un almanaque de enero en la red de alta tensión. -->
    <g v-else-if="id === 'transenero'">
      <path fill="#224b8f" d="M1 24 24 1l23 23-23 23z" />
      <path fill="#fff" d="M12 15h24v19H12z" />
      <path stroke="#68caf2" stroke-width="3.5" d="M12 17h24m-18-5v5m12-5v5" />
      <path stroke="#224b8f" stroke-width="3.2" d="m20 24 5-2v10" />
    </g>
    <!-- El sol duerme en una hamaca. -->
    <g v-else>
      <circle cx="21" cy="22" r="15" fill="#ffca13" />
      <path d="M2 18q17 24 44-1Q23 66 2 18" fill="#0782bb" stroke="white" stroke-width="1.75" />
      <path d="M12 20q3 4 6 0m5 0q3 4 6 0m3-14h9l-9 9h9" stroke="#193954" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />
    </g>
  </svg>
</template>

<style scoped>
.entity-logo { display: block; width: 100%; height: auto; flex: none }
</style>
