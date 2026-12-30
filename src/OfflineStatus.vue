<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { CircleCheck } from 'lucide-vue-next'
import offline from './offline.json'

const portable = Boolean(window.__LOCAL_FILES__)
const ready = ref(portable)

if (!portable && import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workers = navigator.serviceWorker
  let reply: MessagePort | undefined
  let timeout: number | undefined

  function cancelCheck() {
    window.clearTimeout(timeout)
    reply?.close()
    reply = undefined
  }

  function check() {
    cancelCheck()
    const worker = workers.controller
    if (!worker || worker.scriptURL !== new URL(offline.script, location.href).href) {
      ready.value = false
      return
    }
    const { port1, port2 } = new MessageChannel()
    reply = port1
    function finish(available: boolean) {
      if (reply !== port1) return
      cancelCheck()
      ready.value = workers.controller === worker && available
    }
    port1.onmessage = ({ data }) => finish(data === true)
    timeout = window.setTimeout(() => finish(false), offline.timeoutMs)
    try {
      worker.postMessage(offline.check, [port2])
    } catch {
      port2.close()
      finish(false)
    }
  }

  function controllerChanged() {
    ready.value = false
    check()
  }

  onMounted(() => {
    workers.addEventListener('controllerchange', controllerChanged)
    window.addEventListener('focus', check)
    window.addEventListener('offline', check)
    check()
  })
  onUnmounted(() => {
    cancelCheck()
    workers.removeEventListener('controllerchange', controllerChanged)
    window.removeEventListener('focus', check)
    window.removeEventListener('offline', check)
  })
}
</script>

<template>
  <span class="offline-status" role="status">
    <span v-if="ready" class="offline-ready">
      <CircleCheck :size="16" aria-hidden="true" />
      <span>Disponible sin conexión</span>
    </span>
  </span>
</template>
