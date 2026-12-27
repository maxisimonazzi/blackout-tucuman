// Generado por tools/package.mjs. Las cachés pertenecen a esta ruta.
const prefix="blackout:"+self.registration.scope+":"
const key=prefix+"f6f40f577c19a0"
const files=["./LICENCIAS.txt","./assets/index-DGjVlGPG.js","./assets/style-CyJIHjq_.css","./central.mp3","./compartir.png","./festejo.mp3","./fm-1.mp3","./fm-2.mp3","./fm-3.mp3","./fm-4.mp3","./fm-5.mp3","./fm-6.mp3","./fm-cierre.mp3","./geo/OSM.md","./geo/cascos.json","./geo/distritos-smt.geojson","./geo/limites.json","./geo/san-javier.bin","./geo/sectores.json","./geo/tucuman.json","./index.html","./manifest.webmanifest","./rayo-192.png","./rayo-512.png","./rayo.svg","./voz/again.mp3","./voz/back.mp3","./voz/busy.mp3","./voz/clock-red.mp3","./voz/clock.mp3","./voz/crews.mp3","./voz/deficit.mp3","./voz/deficit2.mp3","./voz/deficit3.mp3","./voz/discover-energy.mp3","./voz/discover-mission.mp3","./voz/dispatch.mp3","./voz/energy.mp3","./voz/fault.mp3","./voz/fault2.mp3","./voz/fuel.mp3","./voz/full.mp3","./voz/grid-cool.mp3","./voz/grid-group.mp3","./voz/grid-limit.mp3","./voz/grid-next.mp3","./voz/grid-ok.mp3","./voz/grid-pair.mp3","./voz/grid-reset.mp3","./voz/grid-restore.mp3","./voz/grid-stop.mp3","./voz/grid-train.mp3","./voz/grid-transfer.mp3","./voz/grid.mp3","./voz/heat.mp3","./voz/inspect.mp3","./voz/isolated.mp3","./voz/limit.mp3","./voz/limit2.mp3","./voz/list.mp3","./voz/mission.mp3","./voz/no-link.mp3","./voz/partial.mp3","./voz/phone.mp3","./voz/phone2.mp3","./voz/preview.mp3","./voz/recovered.mp3","./voz/recovered2.mp3","./voz/reserve.mp3","./voz/reset.mp3","./voz/restore.mp3","./voz/restore2.mp3","./voz/result.mp3","./voz/resume.mp3","./voz/route.mp3","./voz/sent.mp3","./voz/urban.mp3","./voz/wait.mp3","./voz/working.mp3","./voz/zone.mp3"]
self.addEventListener('install',event=>event.waitUntil(
  caches.open(key).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return
  event.respondWith((async()=>{
    const cache=await caches.open(key)
    // La precarga usa URL simples. Las etiquetas crossorigin pueden añadir Origin en la recarga.
    // Buscar con la misma URL simple preserva las variantes precargadas de estos recursos estáticos.
    const hit=await cache.match(event.request.mode==='navigate'?'./index.html':event.request.url,{ignoreSearch:true})
    return hit||fetch(event.request)
  })())
})