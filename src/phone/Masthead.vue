<script setup lang="ts">
import {papers,type Outlet} from './newsroom'
defineProps<{paper:Outlet}>()
</script>

<template>
  <span class="press-name" :data-brand="paper" role="img" :aria-label="papers[paper]">
    <span v-if="paper==='hora'" class="garcheta">{{papers.hora}}</span>
    <template v-else-if="paper==='vereda'">
      <svg viewBox="0 0 310 51" class="tucumeno" fill="currentColor" aria-hidden="true" focusable="false">
        <title>el tucumeño</title>
        <g fill="#45c7d0">
          <path fill-rule="evenodd" d="M26 44H15C4 44 1 40 1 29V25C1 15 5 11 15 11C25 11 29 15 29 25V30H8C8 36 10 38 16 38H28ZM8 25H22C22 19 20 17 15 17C10 17 8 19 8 25Z"/>
          <path d="M33 1H40V30L33 44Z"/>
        </g>
        <path d="M53 5V12H65V18H53V32Q53 38 59 38H65L63 44H57Q46 44 46 34V18H43L50 5Z"/>
        <path d="M69 12H77V33Q77 39 83 39H84Q91 39 91 33V12H99V33Q99 45 84 45Q69 45 69 33Z"/>
        <path d="M128 12L126 18H118Q111 18 111 26V30Q111 38 118 38H128L126 44H117Q103 44 103 31V25Q103 12 117 12Z"/>
        <path d="M132 12H140V33Q140 39 146 39H147Q154 39 154 33V12H162V33Q162 45 147 45Q132 45 132 33Z"/>
        <path d="M167 44V23Q167 11 180 11Q187 11 190 15Q194 11 201 11Q213 11 213 23V44H205V23Q205 17 199 17Q194 17 194 23V44H186V23Q186 17 180 17Q175 17 175 23V44Z"/>
        <path fill-rule="evenodd" d="M242 44H231C220 44 217 40 217 29V25C217 15 221 11 231 11C241 11 245 15 245 25V30H224C224 36 226 38 232 38H244ZM224 25H238C238 19 236 17 231 17C226 17 224 19 224 25Z"/>
        <path d="M249 44V23Q249 11 264 11Q278 11 278 23V44H270V23Q270 17 264 17Q257 17 257 23V44Z"/>
        <path d="M254 7Q257 1 263 4T273 2" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>
        <path fill-rule="evenodd" d="M282 25Q282 11 296 11Q310 11 310 25V31Q310 45 296 45Q282 45 282 31ZM289 25V31Q289 39 296 39Q303 39 303 31V25Q303 17 296 17Q289 17 289 25Z"/>
      </svg>
    </template>
    <span v-else class="sintexto">Sintexto <small>Tucumán</small></span>
  </span>
</template>

<style scoped>
.press-name{display:inline-flex;justify-content:center;align-items:center;vertical-align:middle;width:100%;max-width:100%;line-height:1;white-space:nowrap}
.garcheta{font:900 1em/1 Georgia,serif;letter-spacing:-.048em;transform:scaleX(1.1);color:#0067ae;text-transform:uppercase;-webkit-text-stroke:.018em}
.tucumeno{width:6.9em;max-width:92%;display:block;color:white;overflow:visible}
.sintexto{display:inline-flex;align-items:baseline;letter-spacing:-.06em;color:white;font:700 1.1em/.98 Georgia,serif}
.sintexto small{font:700 .36em/1 Inter,sans-serif;text-transform:uppercase;letter-spacing:.055em;margin-left:.62em}
</style>
