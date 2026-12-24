<script setup lang="ts">
import {computed} from 'vue'
import type {Metrics} from '../core'

const props=defineProps<{metrics:Metrics}>()
const palette={
  sun:['#d7724b','#ffc069','#ee9b70','#c76550','#814260','#483960','#1d2845'],
  cloud:['#495579','#e59c89','#b78189','#896985','#594974','#353c66','#192845'],
  storm:['#1f294e','#72577e','#574877','#4d4870','#3b385c','#2a3050','#141a36'],
  rain:['#294664','#6b98ab','#62879a','#48698b','#414d74','#293e5f','#142135'],
  clear:['#152a5a','#925f83','#704c7f','#413770','#383362','#262549','#121934'],
}
const ink=computed(()=>palette[props.metrics.weather])
const wet=computed(()=>['storm','rain'].includes(props.metrics.weather))
const towers=Array.from({length:39},(_,i)=>({
  x:i*9-2,h:8+((i*31%17)+((i*i+17)%13))*.73,lit:((i+5)*31)%99,
}))
</script>

<template>
  <svg class="ps-scene" viewBox="0 0 340 108" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="ps-horizon" x1="0" y1="0" x2="0" y2="1">
        <stop :stop-color="ink[0]"/><stop offset=".67" :stop-color="ink[1]"/>
      </linearGradient>
      <linearGradient id="ps-fade">
        <stop stop-color="#071223" stop-opacity=".91"/>
        <stop offset=".55" stop-color="#071223" stop-opacity=".57"/>
        <stop offset="1" stop-color="#071223" stop-opacity=".02"/>
      </linearGradient>
    </defs>
    <path fill="url(#ps-horizon)" d="M0 0h340v108H0z"/>
    <g v-if="metrics.weather==='clear'">
      <path fill="#f3edd6" d="M280 13A16 16 0 1 0 300 34A17 17 0 0 1 280 13"/>
      <path v-for="n in 20" :key="n" fill="#fff" :d="`M${n*79%340} ${n*17%47}h1.4v1.4h-1.4z`"/>
    </g>
    <g v-else-if="!wet">
      <circle cx="270" cy="37" r="30" fill="#ffe8aa" opacity=".27"/>
      <circle cx="270" cy="37" r="21" fill="#fff3bd"/>
      <path fill="#fff5bf" opacity=".63" d="M173 26q14-1 17-5q8-7 14 1q9-1 24 4ZM246 41q9-5 16-2q11-8 17-2q6-6 19 0l42 4Z"/>
    </g>
    <path v-if="wet" fill="#1d294c" opacity=".65" d="M0 45Q100 17 191 35Q201 22 212 24Q235 11 254 24Q264 15 280 23Q288 3 340 13V0H0Z"/>
    <path v-if="metrics.weather==='storm'" fill="#fff8c9" d="M277 14l-8 20h8l-22 33 12-28h-9Z"/>
    <path :fill="ink[2]" d="M0 62q118-39 200-7l21-6 12 1 16-4 17 3 28-8 33 4 13-6v69H0z"/>
    <path :fill="ink[3]" d="M0 60l66-5 62 13 48-16 14 1 11-4 22 4 12 3 9 8 38-1 34-6 24 1v50H0Z"/>
    <path :fill="ink[4]" d="M0 62l41 1 51-10 16 2 10-1 10-4 7 2 14-5 12 3 3-2 35 9 15 10 40 7 86-11v45H0Z"/>
    <path :fill="ink[5]" d="M0 71l70-16 53 17 19-8 40 4 22-4 20 5 11 7 24-4 43-13 38 8v41H0Z"/>
    <g :fill="ink[5]">
      <path d="M293 63l4-22 4 22h-1l-3-17-3 17ZM296 44v-7h2v7Z"/>
      <path stroke="currentColor" :style="{color:ink[5]}" d="M293 56l7-4m-6 0 6 6m3-12h-12"/>
      <circle cx="297" cy="36" r="1.3" fill="#ffd984"/>
    </g>
    <g v-for="t in towers" :key="t.x" :transform="'translate('+t.x+','+(104-t.h)+')'">
      <rect :fill="ink[6]" width="10" :height="t.h+6"/>
      <path v-if="t.lit<metrics.coverage" fill="#ffd28a" opacity=".9" d="M2 3h2v2H2zm4 0h1v2H6zm0 5h2v2H6z"/>
    </g>
    <g v-if="wet" opacity=".37">
      <path v-for="i in 36" :key="i" stroke="#b7d6f2" stroke-width=".9" :d="`M${(i*138)%345} ${(i*73)%95}l-3 7`"/>
    </g>
    <path fill="url(#ps-fade)" d="M0 0h340v108H0z"/>
  </svg>
</template>

<style scoped>
.ps-scene{position:absolute;inset:0;width:100%;height:100%;display:block}
</style>
