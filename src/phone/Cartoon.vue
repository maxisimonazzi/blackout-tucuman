<script setup lang="ts">
import {computed} from 'vue'
import {cartoon} from './inbox'
import type {Metrics} from '../core'
const p=defineProps<{cityId:string;storyId:string;metrics:Metrics}>()
const quip=computed(()=>cartoon(p.cityId,p.storyId,p.metrics))
const night=computed(()=>p.metrics.coverage<55 || ['clear','storm'].includes(p.metrics.weather))
</script>

<template>
  <figure class="comic" :class="{night}">
    <svg viewBox="0 0 334 166" aria-hidden="true" preserveAspectRatio="xMinYMax meet">
      <circle cx="64" cy="104" r="54" fill="#ffdf80" opacity=".86"/>
      <g opacity=".22" fill="currentColor">
        <path d="M0 76h22v32h18V92h35v2h65v22h20V80h25v12h33v22h22V74h51v21h43v71H0Z"/>
        <path v-for="i in 10" :key="i" :d="`M${i*32-8} 0l-13 256h1z`"/>
      </g>
      <path fill="none" stroke="#172738" stroke-width="4" d="M-2 124Q145 169 341 119M-2 145Q160 179 349 137"/>
      <!-- El pájaro de la guardia toma mate desde un cable del barrio. -->
      <g stroke="#192337" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">
        <path d="M56 116l-1 19m16-17v20m-20-1q4-7 10 0m5 1q5-6 10 1" fill="none"/>
        <path fill="#244969" d="M38 89L9 109q-3 3 3 4l22 5L8 130l47-5 14-23Z"/>
        <path fill="#449ba0" d="M37 59C44 33 94 36 99 67L96 90C110 128 72 136 49 122C16 105 33 80 37 59Z"/>
        <ellipse cx="74" cy="103" rx="20" ry="19" fill="#ffeac3" stroke="none"/>
        <g fill="#fff6db">
          <ellipse cx="85" cy="65" rx="12" ry="16"/>
          <ellipse cx="66" cy="65" rx="13" ry="16"/>
        </g>
        <path d="M53 61l24-3m-1 1 19-4" stroke-width="3.4"/>
        <path d="M73 69l.1-3m15 3 .1-3" stroke-width="5"/>
        <path fill="#e88b40" d="M75 83q7 15 19-1Z"/>
        <path fill="#ffd060" d="M73 81q12-16 29 1l-26 3Z"/>
        <path fill="#fa6543" d="M33 50C40 4 93 15 96 43Q58 42 33 50Z"/>
        <path fill="#ffb550" d="M32 49Q60 35 110 44Q99 52 29 54Z"/>
        <path d="M65 21q-9 4-12 21" fill="none" stroke="#bd443c" stroke-width="2"/>
        <path d="M38 91C17 101 47 123 71 116L54 97" fill="#25667d"/>
        <path fill="#b46639" d="M78 104h20q9 18-5 22H82q-13-9-4-22Z"/>
        <ellipse cx="88" cy="104" rx="11" ry="3" fill="#c4cb52"/>
        <path d="M89 104L103 90" stroke="#a5f4ed"/>
        <path fill="#449ba0" d="M55 108q12-12 24 3l-6 2 3 5q-16 1-21-10Z"/>
        <path fill="#f7f3df" d="M109 74l11-12V26q2-14 16-14h176q13 1 13 15v73q0 16-14 16H136q-16 0-16-14V78Z"/>
      </g>
    </svg>
    <figcaption><strong>{{quip[0]}}</strong><span>{{quip[1]}}</span></figcaption>
    <span class="byline">PÍO · HUMOR</span>
  </figure>
</template>

<style scoped>
.comic{position:relative;overflow:hidden;background:linear-gradient(25deg,#ffbb6e,#ee724a);aspect-ratio:334/166;color:#201730;margin:0;container-type:inline-size}
.comic.night{background:linear-gradient(20deg,#626e85,#364478);color:#bbcef7}
.comic svg{width:100%;height:100%;display:block}
.comic figcaption{position:absolute;inset:9% 6% 32% 40%;display:flex;align-items:flex-start;justify-content:center;flex-direction:column;gap:1.2cqw;color:#182638;font:600 4.12cqw/1.12 Inter,sans-serif;text-align:left;letter-spacing:-.04em;text-wrap:pretty}
.comic strong{font-weight:890;font-size:4.7cqw}
.byline{position:absolute;bottom:3.7%;right:3%;padding:.18em .5em;letter-spacing:.1em;color:white;font:500 2.7cqw var(--mono);background:#132636;border-radius:3px}
</style>
