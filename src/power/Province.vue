<script setup lang="ts">
import { computed } from 'vue'
import type { distribution } from './distribution'

const props = defineProps<{ flow: ReturnType<typeof distribution>; calm: boolean }>()
// Las fichas y las líneas son un esquema de flujos de la partida.
const sites = [
  { id: 'cadillal', label: 'El Cadillal', x: 12, y: 40, mark:'M136 65H171L226 146', kind:'water' },
  { id: 'independencia', label: 'Independencia', x: 12, y: 121, mark:'M136 146H226', kind:'gas' },
  { id: 'pueblo', label: 'Pueblo Viejo', x: 12, y: 203, mark:'M136 228H170L226 146', kind:'water' },
  { id: 'escaba', label: 'Escaba', x: 12, y: 274, mark:'M136 299H196L226 146', kind:'water' },
  { id: 'national', label: 'Red nacional', x: 324, y: 24, mark:'M386 74V107L309 185', kind:'national' },
  { id: 'bracho', label: 'El Bracho', x: 324, y: 252, mark:'M386 252V229L309 185', kind:'gas' },
] as const
const description = computed(() => sites.map(s => s.label+' '+props.flow[s.id]+' MW').join(', '))
</script>

<template>
 <svg viewBox="0 0 460 342" role="img" :aria-label="'Aportes simulados a San Miguel y Yerba Buena. '+description" :class="{still:calm || !flow.supply}">
   <defs>
     <linearGradient id="fu-land" x2=".95" y2=".4">
       <stop stop-color="#285056"/><stop offset=".56" stop-color="#192e3d"/><stop offset="1" stop-color="#233a49"/>
     </linearGradient>
     <pattern id="fu-grid" width="28" height="28" patternUnits="userSpaceOnUse">
       <path d="M0 28V0H28" fill="none" stroke="#688eab" stroke-opacity=".16"/>
     </pattern>
     <pattern id="fu-hills" width="16" height="22" patternUnits="userSpaceOnUse">
       <path d="M-2 20L6 7L14 20M8 12L12 5L18 15" fill="none" stroke="#54a195" stroke-width="1.2"/>
     </pattern>
     <radialGradient id="fu-light">
       <stop stop-color="#fce09b" stop-opacity=".66"/><stop offset="1" stop-color="#ffd947" stop-opacity="0"/>
     </radialGradient>
   </defs>
   <rect width="460" height="342" fill="#0a1620"/>
   <rect width="460" height="342" fill="url(#fu-grid)"/>
   <path fill="url(#fu-land)" stroke="#587787" stroke-width="1.2" d="M125 15L170 28L193 20L213 38L223 25L259 30L276 22L293 42L314 36L331 44L351 64L344 95L352 116L349 150L335 178L306 193L298 206L276 211L253 232L249 258L230 281L221 296L211 318L172 321L156 305L141 305L140 284L161 274L160 262L137 251L149 221L135 205L135 185L119 192L105 176L110 147L94 132L124 113L118 92L129 80L130 57L115 35Z"/>
   <path fill="url(#fu-hills)" opacity=".42" d="M127 23L175 43L188 54L219 42L235 54L203 78L189 124L181 137L201 158L172 187L188 201L172 227L196 282L188 309L153 298L174 273L158 242L150 219L141 180L114 162L131 120L146 80Z"/>
   <path fill="none" stroke="#3d85af" opacity=".67" stroke-width="2.5" d="M233 30Q225 48 239 66T232 99Q246 121 239 150Q230 169 239 184T244 205Q235 223 260 227L284 232"/>
   <text x="16" y="22" class="cap">TUCUMÁN</text>
   <g v-for="site in sites" :key="site.id" :class="[site.kind,{off: !flow[site.id]}]">
     <path class="base" :d="site.mark"/><path class="flow" :d="site.mark"/>
     <g :transform="`translate(${site.x},${site.y})`">
       <rect width="124" height="50" rx="7" fill="#0b1824" stroke="currentColor" stroke-opacity=".52"/>
       <text x="10" y="19">{{site.label}}</text>
       <text x="10" y="39" class="power">{{flow[site.id]}} MW</text>
       <path v-if="site.kind==='gas'" d="M102 40V29L107 32V28L112 31V25H115V40ZM105 23H111M109 20H114" class="glyph"/>
       <path v-else-if="site.kind==='water'" d="M98 32q2 -3 5 0t5 0t5 0t5 0M98 37q2 -3 5 0t5 0t5 0t5 0" class="glyph"/>
       <path v-else d="M100 39l6 -12h6l6 12M103 34h12M109 24v9" class="glyph"/>
     </g>
   </g>
   <g :class="flow.link?'linked':'off'">
     <path class="base" d="M309 185L226 146"/><path class="flow" d="M309 185L226 146"/>
     <circle cx="309" cy="185" r="13" fill="#102334" stroke="currentColor" stroke-width="1.7"/>
     <g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="306" cy="185" r="5"/><circle cx="312" cy="185" r="5"/></g>
     <text x="364" y="154" class="key">Enlace</text>
     <text x="364" y="173" class="power">{{flow.link}} MW</text>
   </g>
   <circle v-if="flow.supply" cx="226" cy="146" r="33" fill="url(#fu-light)"/>
   <circle cx="226" cy="146" r="13" stroke="#ffdf76" fill="#14222e"/>
   <path fill="#ffe195" d="M228 136L219 147H225L223 156L233 144H227Z"/>
   <g class="metro">
     <rect x="161" y="84" width="130" height="41" rx="7" fill="#ffe085"/>
     <text x="226" y="101">San Miguel</text>
     <text x="226" y="117">y Yerba Buena</text>
     <path fill="#ffe085" d="M220 125h12l-6 6Z"/>
   </g>
   <text x="443" y="329" text-anchor="end" class="cap">ESQUEMA FICTICIO</text>
 </svg>
</template>

<style scoped>
svg{width:100%;display:block;font:650 14px Inter,sans-serif;letter-spacing:-.3px}
text{fill:#e6f0f7}
.power{font:600 15px var(--mono);fill:currentColor}
.key,.linked .power,.off .power{paint-order:stroke;stroke:#102331;stroke-width:4px}
.cap{font:500 11px var(--mono);letter-spacing:1.6px;fill:#9ab2c6}
.metro text{fill:#16222a;text-anchor:middle;font-weight:820}
.water{color:#74d6fa}.gas{color:#ffc268}.national{color:#c1b3ff}.linked{color:var(--green)}.off{color:#a1afbd}
.base,.flow,.glyph{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.base{stroke-width:4;opacity:.28}.flow{animation:travel 3s linear infinite;stroke-width:2.5;stroke-dasharray:4 11}
.glyph{stroke-width:1.6}
.still .flow,.off .flow{animation:none}
@keyframes travel{to{stroke-dashoffset:-60}}
@media(prefers-reduced-motion:reduce){.flow{animation:none}}
</style>
