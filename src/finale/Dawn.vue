<script setup lang="ts">
import {computed,useId} from 'vue'

const props=defineProps<{offline?:number; calm:boolean}>()
const id='dawn-'+useId()
const paint=(part:string)=>'url(#'+id+'-'+part+')'
// La vista apunta al oeste. El amanecer ilumina la cara oriental del cerro.
const lamps=computed(()=>props.offline===undefined ? .26 : props.offline===0 ? .68 : props.offline>=100000 ? .08 : .34)
const blocks=Array.from({length:34},(_,i)=>({
  x:i*32-16, y:250-Math.round((1+Math.cos(i*166))*30+(i%4===0?52:0)),
  width:28+i*7%14, roof:i%4, tone:['#38416b','#484469','#5b4564','#313b5d'][i%4],
  windows:Array.from({length:16},(_,j)=>({
    x:4+(j%3)*8,y:9+Math.floor(j/3)*14,on:Math.abs(Math.sin(i*72.612+j*876.23))
  })),
}))
</script>

<template>
  <svg viewBox="0 0 1000 440" class="horizon" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" :class="{still:calm}" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id+'-sky'" x2=".1" y2="1">
        <stop stop-color="#343774"/><stop offset=".18" stop-color="#9e6290"/><stop offset=".32" stop-color="#f38f80"/>
        <stop offset=".46" stop-color="#fed290"/><stop offset="1" stop-color="#cedcff"/>
      </linearGradient>
      <linearGradient :id="id+'-fog'" x2="0" y2="1">
        <stop stop-color="#fe9a72" stop-opacity=".48"/><stop offset=".4" stop-color="#f4917a" stop-opacity=".22"/>
        <stop offset=".82" stop-color="#201e50" stop-opacity=".02"/>
      </linearGradient>
      <radialGradient :id="id+'-flare'">
        <stop stop-color="#fff6c4" stop-opacity=".95"/><stop offset=".36" stop-color="#ffd77a" stop-opacity=".64"/><stop offset="1" stop-color="#ffc091" stop-opacity="0"/>
      </radialGradient>
      <pattern :id="id+'-dots'" width="4" height="4" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r=".8" fill="#191432" opacity=".45"/>
      </pattern>
      <g :id="id+'-palm'" fill="currentColor">
        <path d="M-4 98Q4 42 -1 0L2 0Q10 52 3 98Z"/>
        <path v-for="n in 10" :key="n" :transform="'rotate('+(n*29-156)+') scale('+(1+Math.cos(n)*.28)+' .85)'"
          d="M0 3Q-18 -50 -50 -41L-43 -42L-48 -39L-37 -40L-42 -36L-33 -37L-33 -33L-23 -32L-28 -29L-18 -26L-21 -23L-13 -21L-11 -15Z"/>
      </g>
    </defs>
    <rect width="1000" height="440" :fill="paint('sky')"/>
    <circle cx="795" cy="164" r="208" :fill="paint('flare')"/>
    <g fill="#f7efda">
      <circle v-for="n in 24" :key="n" :cx="(n*367)%983" :cy="(n*537)%85" :r=".35+n%3*.34" :opacity="1-(n%3)*.22"/>
      <path d="M455 49q8 2 8 9q1-8 9-9q-8 0-9-8q-1 8-8 8"/>
    </g>
    <g class="haze" fill="#ffdfb0" opacity=".46">
      <path d="M-116 81Q68 65 134 87q50-8 118 14q20-3 77 9q-191-24-445-29M440 97q83-5 126-4q99-10 152 2q-89-3-278 2M893 66q76-6 91-20q73-4 90 3v18Z"/>
      <path d="m317 65 88 5-17 1zm356 9 90-7 22 3zm-130 37 61-6 165 2z"/>
    </g>
    <path fill="#b1687c" d="M0 148l79-13 43 13 59-11 65 5 22-12 17 2 18-5 44 11 74-12 46 5 34-12 28-1 28 11 15-8 46 11 74 2 74-11 61 18 36-20 36 8 101-19v149H0Z"/>
    <path fill="#694c78" d="M0 128l29-3 48-19 35 2 41 14 43-1 48 14 35 5 46-9 68 13 27-8 45 8 45 7 91-12 26 3 54-19 29 0 35-10 45 5 31-6 22 7 65 1 18 8 28 1 46-16v123H0Z"/>
    <!-- El Cristo de San Javier, contra la línea del cerro. -->
    <g fill="#463d63">
      <path d="M718 126l6-9 8-1 3-24-16-2-5-8 3-2 6 6 13-1q5-5 10 0l14-5 3-7 3 2-2 10-17 8 1 21 8 1 8 11Z"/>
      <ellipse cx="741" cy="80" rx="4.2" ry="5"/>
      <path d="M0 156q155-21 178-15t130 10q68 25 184 22l19-4 45 2 120-34 44-12 65-6 55 30 81 8 79-17v190H0Z"/>
    </g>
    <g opacity=".8" fill="#2f365c">
      <path v-for="n in 55" :key="n" :transform="'translate('+(n*19-34)+' '+(199-(n*37)%38)+')'" d="M0 0h17v63H0zM4-5h8v6H4Z"/>
    </g>
    <g v-for="block in blocks" :key="block.x" :transform="'translate('+block.x+' '+block.y+')'">
      <path v-if="block.roof===0" stroke="#444264" stroke-width="1.4" d="M12 2v-21m-7 6h15m-11-4h8"/>
      <path v-if="block.roof===2" fill="#384164" d="M12 0v-10q7-4 14 0V0z"/>
      <rect :width="block.width" height="192" :fill="block.tone"/>
      <rect :x="block.width-6" width="6" height="180" fill="#e07e76" opacity=".4"/>
      <rect v-for="w in block.windows" :key="w.x+'-'+w.y" :x="w.x" :y="w.y" width="4.4" height="6.5" :fill="w.on<lamps?'#ffd690':'#192948'" :opacity=".88-w.y*.005"/>
    </g>
    <rect y="118" width="1000" height="239" :fill="paint('fog')"/>
    <path fill="#1d2949" d="M0 239h42v-23h34v50h62v-28h70v21h70v25h126v-16h62v9h117v-25h61v37h75v-38h85v19h60v-36h57v63h79v146H0Z"/>
    <g fill="#172238">
      <circle v-for="n in 38" :key="n" :cx="n*28-44" :cy="297-(n*53)%30" :r="16+n%5*2"/>
    </g>
    <g color="#162038">
      <use :href="'#'+id+'-palm'" transform="translate(147 196) scale(1.3)"/>
      <use :href="'#'+id+'-palm'" transform="translate(549 231) scale(.94)"/>
      <use :href="'#'+id+'-palm'" transform="translate(962 148) scale(1.9)"/>
      <use :href="'#'+id+'-palm'" transform="translate(872 227) scale(.87)"/>
    </g>
    <rect width="1000" height="440" :fill="paint('dots')" opacity=".28"/>
    <g stroke="#1d213c" stroke-width="2" fill="none">
      <path d="M-42 37Q210 194 520 91T1056-9M-42 78Q243 206 520 95T1056 37" opacity=".72"/>
      <path d="M527 88l7-12 4 4 5 1-4 1-2 9-15 8zM559 81l10-13 9 6-6 1-5 9-17 4z" fill="#1d213c"/>
    </g>
    <path fill="#0b162a" d="M0 313h1000v127H0z"/>
    <path fill="#5d4057" d="M0 313h1000v17H0z"/>
    <path stroke="#faaf80" stroke-width="2" d="M0 313h1000"/>
    <g transform="translate(830 282)">
      <ellipse cx="4" cy="40" rx="55" ry="5" fill="#172339"/>
      <path d="M-23-26h46v16q21 18 9 39q-7 14-32 14q-25 0-32-14q-12-21 9-39z" fill="#442b41"/>
      <path d="M-25-19q22 6 50 0v-9h-50Z" fill="#bb7e6e"/>
      <ellipse cy="-27" rx="25" ry="4" fill="#201d35" stroke="#ffda8c" stroke-width="2"/>
      <path d="M-1-26l26-41 11-6" fill="none" stroke="#624458" stroke-width="6" stroke-linecap="round"/>
      <path d="M-1-28l26-41 11-6M-21-11Q-44 8-27 31" fill="none" stroke="#fbc48c" stroke-width="2.5"/>
      <path d="M-35 7q33 7 69 0v11q-32 7-68 0z" fill="#8f5251"/>
      <path class="vapour" d="M-12-36q8-9-1-20t-1-24" stroke="#fff0cb" opacity=".7" fill="none" stroke-width="3" stroke-linecap="round"/>
    </g>
  </svg>
</template>

<style scoped>
.horizon{display:block;width:100%;height:100%}
.horizon:not(.still) .vapour{animation:steam 3.7s ease-in-out infinite}
.horizon:not(.still) .haze{animation:drift 65s linear infinite alternate}
@keyframes steam{0%{transform:translateY(8px);opacity:0}34%{opacity:.8}100%{transform:translateY(-17px);opacity:0}}
@keyframes drift{to{transform:translateX(86px)}}
@media(prefers-reduced-motion:reduce){.horizon .vapour,.horizon .haze{animation:none!important}}
</style>
