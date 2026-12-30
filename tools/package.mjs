/** Empaqueta la web local y un segundo archivo autónomo para Windows y otros escritorios. */
import fs from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import offline from '../src/offline.json' with { type: 'json' }
const dir = path.resolve('dist')
const read = (name) => fs.readFileSync(path.join(dir, name))
const write = (name, value) => fs.writeFileSync(path.join(dir, name), value)
const attributions = [
  'vue',
  'lucide-vue-next',
  '@fontsource/barlow-condensed',
  '@fontsource/ibm-plex-mono',
  '@fontsource-variable/inter',
]
const licenses =
  [
    fs.readFileSync('LICENSE', 'utf8'),
    ...attributions.map(
      (name) => name + '\n\n' + fs.readFileSync(path.join('node_modules', name, 'LICENSE'), 'utf8'),
    ),
  ]
    .join('\n\n')
    .replaceAll('\r\n', '\n')
    .trimEnd() + '\n'
if (fs.readFileSync('LICENCIAS.txt', 'utf8').replaceAll('\r\n', '\n') !== licenses)
  throw new Error('Actualizá LICENCIAS.txt para reflejar las versiones instaladas.')
write('LICENCIAS.txt', licenses)
// La web usa recursos propios. El portátil solo ejecuta los dos bloques generados en esta compilación.
function withPolicy(html, scripts = []) {
  const portable = scripts.length > 0
  const hashes = scripts.map(
    (text) => "'sha256-" + createHash('sha256').update(text.replace(/\r\n?/g, '\n')).digest('base64') + "'",
  )
  const rules = [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    portable ? 'script-src ' + hashes.join(' ') : "script-src 'self'",
    portable ? "style-src 'unsafe-inline'" : "style-src 'self' 'unsafe-inline'",
    portable ? 'img-src data:' : "img-src 'self' data:",
    'font-src data:',
    portable ? "connect-src 'none'" : "connect-src 'self'",
    ...(portable ? [] : ["worker-src 'self'", "manifest-src 'self'"]),
  ]
  const charset = '<meta charset="utf-8">'
  if (!html.includes(charset)) throw Error('Falta la declaración UTF-8 antes de la política de recursos.')
  return html.replace(
    charset,
    charset +
      '\n    <meta http-equiv="Content-Security-Policy" data-blackout content="' +
      rules.join('; ') +
      '">',
  )
}
// Al volver a empaquetar dist, la política web previa no debe pasar al portátil.
let html = read('index.html')
  .toString('utf8')
  .replace(/^[ \t]*<meta http-equiv="Content-Security-Policy" data-blackout [^>]+>\r?\n/gm, '')
  .replace(/^[ \t]*<meta property="og:url" [^>]+>\r?\n/gm, '')
let web = html
if (process.env.BLACKOUT_PUBLIC_URL) {
  const url = new URL(process.env.BLACKOUT_PUBLIC_URL)
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    /[<>"&]/.test(url.href)
  )
    throw new Error('Indicá la carpeta pública HTTPS de BLACKOUT sin datos personales ni parámetros.')
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  web = html
    .replace(
      /(<meta (?:property="og:image"|name="twitter:image") content=")[^"]+"/g,
      (_, prefix) => prefix + new URL('compartir.png', url).href + '"',
    )
    .replace('</head>', '<meta property="og:url" content="' + url.href + '">\n  </head>')
}
write('index.html', withPolicy(web))
const assets = fs
  .readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && d.name !== offline.script)
  .map((d) => path.relative(dir, path.join(d.parentPath, d.name)).replaceAll('\\', '/'))
  .sort()
const digest = createHash('sha256')
for (const file of assets) digest.update(file).update(read(file))
const version = digest.digest('hex').slice(0, 14)
const cacheFiles = assets.map((f) => './' + f)
const worker = `// Generado por tools/package.mjs. Las cachés pertenecen a esta ruta.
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
// Solo el worker que controla la portada conoce la lista de su propia versión.
self.addEventListener('message',event=>{
  const port=event.ports[0]
  if(event.data!==${JSON.stringify(offline.check)}||!port)return
  event.waitUntil((async()=>{
    try {
      const cache=await caches.open(key)
      const urls=new Set((await cache.keys()).map(request=>request.url))
      port.postMessage(files.every(path=>urls.has(new URL(path,self.registration.scope).href)))
    } catch {
      port.postMessage(false)
    }
  })())
})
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
write(offline.script, worker)
// La entrada de Vite es la autoridad incluso si alguien empaqueta un dist anterior.
function entry(pattern, ext) {
  const paths = Array.from(html.matchAll(pattern), (m) => m[1].replace(/^\.\//, ''))
  if (paths.length !== 1 || !paths[0].endsWith(ext) || !assets.includes(paths[0]))
    throw new Error('La edición portátil requiere una sola entrada de Vite válida para ' + ext)
  return paths[0]
}
const js = entry(/<script\b(?=[^>]*\btype="module")[^>]*\bsrc="([^"]+)"/gi, '.js')
const css = entry(/<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"]+)"/gi, '.css')
const local = Object.fromEntries(
  assets
    .filter((f) => f.startsWith('geo/') || f.endsWith('.mp3'))
    .map((f) => [f, gzipSync(read(f), { level: 9 }).toString('base64')]),
)
const payload = 'window.__LOCAL_FILES__=' + JSON.stringify(local)
const script = read(js)
  .toString('utf8')
  .replace(/<\/script/gi, '<\\/script')
const styles = read(css).toString('utf8')
if (/url\((?!['"]?data:)/.test(styles))
  throw new Error('Hay recursos externos en la hoja de estilos de la edición portátil.')
html = html
  .replace(/^[ \t]*<meta (?:property="og:|name="twitter:)[^>]+>\r?\n/gm, '')
  .replace(/<link[^>]+rel="manifest"[^>]*>/, '')
  .replace(/<link[^>]+rel="stylesheet"[^>]*>/, () => '<style>' + styles + '</style>')
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace('./rayo.svg', 'data:image/svg+xml;base64,' + read('rayo.svg').toString('base64'))
  .replace(
    '</body>',
    () =>
      '<script>' +
      payload +
      '</script>\n<script type="module">' +
      script +
      '</script>\n<!-- Licencias de BLACKOUT y terceros\n' +
      licenses.replaceAll('--', '—') +
      '\n-->\n</body>',
  )
html = withPolicy(html, [payload, script])
fs.writeFileSync('Jugar.html', html)
console.log(
  'Versión web en dist/ · ' +
    assets.length +
    ' archivos. Archivo portátil Jugar.html · ' +
    (Buffer.byteLength(html) / 1048576).toFixed(2) +
    ' MiB.',
)
