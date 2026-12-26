/** Empaqueta la web local y un segundo archivo autónomo para Windows y otros escritorios. */
import fs from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
const dir=path.resolve('dist')
const read=(name)=>fs.readFileSync(path.join(dir, name))
const write=(name,value)=>fs.writeFileSync(path.join(dir,name),value)
const attributions=['vue','lucide-vue-next','@fontsource/barlow-condensed','@fontsource/ibm-plex-mono','@fontsource-variable/inter']
const licenses=attributions.map(name=>name+'\n\n'+fs.readFileSync(path.join('node_modules',name,'LICENSE'),'utf8')).join('\n\n')
write('LICENCIAS.txt',licenses)
const assets=fs.readdirSync(dir,{recursive:true,withFileTypes:true})
  .filter(d=>d.isFile()&&d.name!=='sw.js')
  .map(d=>path.relative(dir,path.join(d.parentPath,d.name)).replaceAll('\\','/')).sort()
const digest=createHash('sha256')
for(const file of assets) digest.update(file).update(read(file))
const version=digest.digest('hex').slice(0,14)
const cacheFiles=assets.map(f=>'./'+f)
const worker=`// Generado por tools/package.mjs. Las cachés pertenecen a esta ruta.
const prefix="blackout:"+self.registration.scope+":"
const key=prefix+${JSON.stringify(version)}
const files=${JSON.stringify(cacheFiles)}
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
})`
write('sw.js',worker)
let html=read('index.html').toString('utf8')
// La entrada de Vite es la autoridad incluso si alguien empaqueta un dist anterior.
function entry(pattern,ext) {
  const paths=Array.from(html.matchAll(pattern),m=>m[1].replace(/^\.\//,''))
  if(paths.length!==1||!paths[0].endsWith(ext)||!assets.includes(paths[0]))
    throw new Error('La edición portátil requiere una sola entrada de Vite válida para '+ext)
  return paths[0]
}
const js=entry(/<script\b(?=[^>]*\btype="module")[^>]*\bsrc="([^"]+)"/gi,'.js')
const css=entry(/<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"]+)"/gi,'.css')
const local=Object.fromEntries(assets.filter(f=>f.startsWith('geo/')||f.endsWith('.mp3')).map(f=>[f,gzipSync(read(f),{level:9}).toString('base64')]))
const script=read(js).toString('utf8').replace(/<\/script/gi,'<\\/script')
const styles=read(css).toString('utf8')
if(/url\((?!['"]?data:)/.test(styles))throw new Error('Hay recursos externos en la hoja de estilos de la edición portátil.')
html=html
  .replace(/<link[^>]+rel="manifest"[^>]*>/,'')
  .replace(/<link[^>]+rel="stylesheet"[^>]*>/,()=>'<style>'+styles+'</style>')
  .replace(/<script type="module"[^>]*><\/script>/,'')
  .replace('./rayo.svg','data:image/svg+xml;base64,'+read('rayo.svg').toString('base64'))
  .replace('</body>',()=>'<script>window.__LOCAL_FILES__='+JSON.stringify(local)+'</script>\n<script type="module">'+script+'</script>\n<!-- Licencias de terceros\n'+licenses.replaceAll('--','—')+'\n-->\n</body>')
fs.writeFileSync('Jugar.html',html)
console.log('Versión web en dist/ · '+assets.length+' archivos. Archivo portátil Jugar.html · '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB.')
