<script setup lang="ts">
import {computed} from 'vue'
import {Activity, Building2, CloudSun, Droplet, HardHat, HeartPulse, RadioTower, UsersRound} from 'lucide-vue-next'
const props=defineProps<{name:string}>()
// Una paleta y una silueta propias para cada voz recurrente.
const faces:Record<string,string[]> = {
  Vero:['#4fb2bf','#e7a27f','#382436','#f4b448'],
  Rocío:['#d48a98','#edb18d','#4c2433','#253c57'],
  Beto:['#d8af6a','#c87c59','#342332','#335267'],
  Marta:['#ada5df','#e9ad88','#e8d9c6','#744861'],
  Lili:['#86c3ad','#bd7351','#342335','#f1ede8'],
  Guille:['#6295c1','#ebad80','#613539','#884343'],
  Nico:['#90a9c2','#da946a','#402838','#5db7da'],
  Intendente:['#bccacb','#dea077','#55525a','#253747'],
}
const who=computed(()=>props.name.split(' · ')[0])
const colors=computed(()=>faces[who.value])
const role=computed(()=>{
  const n=who.value
  if (/Cuadrilla|Avería/.test(n)) return {icon:HardHat,bg:'#563a1e',color:'#ffcd7a'}
  if (/FM |Radio/.test(n)) return {icon:RadioTower,bg:'#372554',color:'#c7a5ff'}
  if (/Observatorio/.test(n)) return {icon:CloudSun,bg:'#274058',color:'#abdcff'}
  if (/agua|Agua/.test(n)) return {icon:Droplet,bg:'#163a54',color:'#83d3ff'}
  if (/Sanitaria|Guardia/.test(n)) return {icon:HeartPulse,bg:'#532b3d',color:'#ff91ac'}
  if (/Red|vecino/.test(n)) return {icon:UsersRound,bg:'#203d39',color:'#86e1cb'}
  if (/Comercio|Gobierno|Defensa/.test(n)) return {icon:Building2,bg:'#30364b',color:'#b9c4ef'}
  return {icon:Activity,bg:'#20384c',color:'#85e0f2'}
})
</script>

<template>
  <span class="phone-avatar" aria-hidden="true">
    <svg v-if="colors" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <path :fill="colors[0]" d="M0 0h64v64H0z"/>
      <circle cx="50" cy="10" r="32" fill="#fcf0c3" opacity=".22"/>
      <g :fill="colors[2]">
        <path v-if="who==='Rocío'" d="M8 52Q12 39 11 29C10 12 21 7 34 8C54 8 54 27 55 37L59 57Z"/>
        <g v-if="who==='Vero' || who==='Marta'">
          <ellipse cx="31" cy="32" rx="21" ry="23"/>
          <circle cx="39" cy="12" r="10"/>
        </g>
        <circle v-if="who==='Lili'" cx="18" cy="18" r="14"/>
      </g>
      <path :fill="colors[3]" d="M4 68C7 51 14 49 26 47H38C49 49 58 51 60 68Z"/>
      <path :fill="colors[1]" d="M25 40h14v8q-6 10-14 0z"/>
      <path fill="#411a2a" opacity=".24" d="M25 42h14v4l-14 3z"/>
      <g :fill="colors[1]">
        <circle cx="16" cy="31" r="4"/><circle cx="48" cy="31" r="4"/>
        <path d="M16 26Q16 11 32 11Q48 11 48 26V31Q48 45 32 46Q16 44 16 31Z"/>
      </g>
      <path fill="#8a3641" opacity=".18" d="M19 25C21 13 36 14 43 22Q34 32 42 39Q45 39 48 33Q48 46 32 46L24 44Q12 35 19 25Z"/>
      <g :fill="colors[2]">
        <path v-if="who==='Guille'||who==='Intendente'||who==='Beto'||who==='Nico'" d="M14 32Q12 18 18 13C23 6 35 7 42 6L40 9Q50 11 49 31L45 22C39 20 37 17 37 17Q29 23 19 21L16 31Z"/>
        <path v-else-if="who==='Marta'" d="M13 31Q7 18 18 13C18 6 29 4 32 9C48 4 55 18 48 31L44 21Q39 22 34 17Q26 25 18 23L17 30Z"/>
        <path v-else d="M14 32C8 21 16 8 27 9C40 5 52 14 49 33L45 27Q40 25 38 17Q32 25 18 26L17 32Z"/>
      </g>
      <g v-if="who==='Beto'||who==='Guille'" :fill="colors[2]">
        <path d="M16 29Q19 39 25 37Q32 34 39 37Q46 37 48 29V36C46 53 16 52 16 36Z"/>
      </g>
      <g fill="#2d1c30">
        <ellipse cx="25" cy="30" rx="1.55" ry="2.1"/><ellipse cx="39" cy="30" rx="1.55" ry="2.1"/>
        <path d="M22 27Q25 24 29 27Q26 26 22 27M36 27Q40 24 43 27Q39 26 36 27"/>
      </g>
      <path d="M32 31L30 34L33 34" stroke="#9c5342" stroke-width="1.1" opacity=".74" fill="none"/>
      <path d="M27 37Q32 39 37 37Q32 43 27 37Z" fill="#fff3d6"/>
      <g v-if="who==='Marta'||who==='Intendente'||who==='Rocío'" stroke="#312844" stroke-width="1.7" fill="none">
        <circle cx="24" cy="30" r="5.4"/><circle cx="40" cy="30" r="5.4"/><path d="M29 29H35M18 29L15 27M46 29L49 27"/>
      </g>
      <g v-if="who==='Vero'" stroke="#183046" fill="none">
        <path d="M13 31V24A19 18 0 0 1 51 24V31" stroke-width="3"/>
        <path d="M13 28V35M51 28V35" stroke-width="6" stroke-linecap="round"/>
        <path d="M51 34Q49 41 38 41" stroke-width="2"/>
        <rect x="35" y="39" rx="2" width="7" height="4" fill="#283e50"/>
      </g>
      <path v-if="who==='Lili'" d="M40 54h8m-4-4v8" stroke="#da3a52" stroke-width="3"/>
      <path v-if="who==='Nico'" d="M19 50v17m13-13v14m13-18v17" stroke="white" stroke-width="5"/>
      <path v-if="who==='Intendente'" d="M24 47l8 6-7 5-5-10zm16 0-8 6 7 5 5-10" fill="white"/>
      <path v-if="who==='Beto'" d="M13 22Q16 6 31 6Q47 7 50 22ZM10 22Q21 16 44 20Q31 26 10 25Z" fill="#41674e"/>
    </svg>
    <span v-else :style="{background:role.bg,color:role.color}"><component :is="role.icon" :size="21" stroke-width="1.8"/></span>
  </span>
</template>

<style scoped>
.phone-avatar{flex:none;display:inline-flex;width:42px;height:42px;border-radius:50%;overflow:hidden;background:#233048}
.phone-avatar>span,.phone-avatar>svg{display:flex;align-items:center;justify-content:center;width:100%;height:100%}
</style>
