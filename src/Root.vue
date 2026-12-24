<script setup lang="ts">
import { shallowRef } from 'vue'
import App from './App.vue'
import {initialRun, type Playback} from './campaign'

// Recrear la sesión completa impide que una cuadrilla, el reloj o la cámara pasen al siguiente turno.
const current=shallowRef<Playback>({run:initialRun(),start:false,resume:false})
let sequence=0
function launch(playback:Playback){
  sequence++
  current.value=playback
}
</script>
<template>
  <App :key="sequence" :playback="current" @launch="launch"/>
</template>
