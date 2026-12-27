/** Inspección local de la entrega. No comunica valores, no limpia ni sube archivos. */
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { gunzipSync } from 'node:zlib'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'

const localName = process.env.USERNAME || process.env.USER || ''
const profile = /(?:[A-Z]:[\\/]+Users[\\/]+|\/(?:Users|home)\/)[^\\/\s]+[\\/]/i
const email = /[\w.+-]@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/i
const media = /\.(png|jpe?g|webp|gif|svg|mp3|ogg|wav|glb|gltf|webm|mp4|avif)$/i
const skipMedia = /\.(blend\d*|7z|zip|rar|tar|gz|psd|mov|pdf|sqlite\d?|bak|log|map|pfx|key|pem)$/i
const reserved = /(?:^|\/)(?:\.env(?:\..*)?|\.git|\.ssh|\.aws|\.npmrc|desktop\.ini|thumbs\.db|\.DS_Store|id_rsa|id_ed25519|blackout[-_.]copia.*\.json)$/i

export function privacyFlags(name, bytes) {
  const flags=[]
  const value=bytes.toString('latin1')
  const isMedia=media.test(name)
  if (skipMedia.test(name)||reserved.test(name)||/Blackout-\d{4}-\d{2}-\d{2}T.*\.json$/i.test(name)) flags.push('revisar archivo privado o contenedor')
  if (profile.test(value)||profile.test(name)) flags.push('ruta de perfil')
  if (localName.length>=5 && !['runner','administrador','administrator','usuario','default','usuario1'].includes(localName.toLowerCase()) &&
    (name.toLowerCase().includes(localName.toLowerCase()) || value.toLowerCase().includes(localName.toLowerCase())))
    flags.push('nombre de la cuenta local')
  if ((value.includes('@') && email.test(value))||email.test(name)) flags.push('dirección de correo')
  if (/(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[\w]{60,}|sk-(?:proj-)?[\w-]{40,})/.test(value))
    flags.push('posible credencial')
  if (isMedia && /caBX|c2pa|trainedAlgorithmicMedia|openai|blender|xpacket|Exif\x00|eXIf|<dc:creator|<x:xmpmeta/i.test(value))
    flags.push('metadatos de autoría o creación')
  if (/\.png$/i.test(name)&&/(?:iTXt|tEXt|zTXt)/.test(value)) flags.push('texto adicional en PNG')
  if (/\.mp3$/i.test(name) && (value.slice(-128,-125)==='TAG' ||
      (value.startsWith('ID3') && /TPE[1-4]|TCOM|TXXX|WXXX|APIC|COMM|PRIV|GEOB|TOWN/.test(value.slice(0,10+bytes.subarray(6,10).reduce((n,b)=>128*n+(b&127),0))))))
    flags.push('etiquetas privadas de audio')
  return flags
}

export function audit() {
  let count=0,embedded=0,issues=0
  function inspect(name,data) {
    count++
    for(const flag of privacyFlags(name,data)){
      issues++
      const safe=localName ? name.replaceAll(localName,'[cuenta]') : name
      console.error('Revisar · '+(privacyFlags(name,Buffer.alloc(0)).length?'archivo '+count+' '+extname(safe):safe)+' · '+flag)
    }
    if (/\.(css|html|js)$/i.test(name)){
      const raw=data.toString()
      for(const [,type,body] of raw.matchAll(/data:(?:image|audio)\/(png|jpe?g|svg\+xml|webp|mpeg|mp3|wav|ogg);base64,([a-zA-Z0-9+/=]+)/g)){
        embedded++
        inspect('recurso-'+embedded+'.'+(type==='mpeg'?'mp3':type.split('+')[0]),Buffer.from(body,'base64'))
      }
      if (name==='Jugar.html'){
        const payload=raw.match(/window\.__LOCAL_FILES__=(\{.*?\})<\/script>/s)
        if(!payload)throw Error('No se pudo revisar el contenido del portátil.')
        const files=Object.entries(JSON.parse(payload[1]))
        if(!files.length)throw Error('El portátil está vacío.')
        for(const [file,body] of files){
          embedded++
          inspect('portátil/'+file,gunzipSync(Buffer.from(body,'base64'),{maxOutputLength:64*1024*1024}))
        }
      }
    }
  }
  const files=new Set(['Jugar.html'])
  for(const entry of readdirSync('dist',{recursive:true,withFileTypes:true})){
    if(entry.isDirectory())continue
    files.add(entry.parentPath.replaceAll('\\','/')+'/'+entry.name)
  }
  if(existsSync('.git')){
    const list=execFileSync('git',['--no-optional-locks','ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'})
    for(const file of list.split('\0'))if(file&&existsSync(file))files.add(file)
  }
  for(const file of files){
    if(!lstatSync(file).isFile())throw Error('Se encontró un enlace o archivo no regular. Revisá la entrega.')
    if(file.startsWith('dist/')&&!/^dist\/(?:assets\/|geo\/|voz\/|(?:index\.html|sw\.js|rayo(?:-\d+\.png|\.svg)|LICENCIAS\.txt|manifest\.webmanifest|compartir\.png|[\w-]+\.mp3)$)/.test(file))
      throw Error('Hay un archivo no previsto en la distribución web.')
    inspect(file,readFileSync(file))
  }
  if(issues)throw Error('Privacidad · '+issues+' coincidencias. Verificá los archivos antes de distribuir.')
  console.log('Privacidad · '+count+' archivos y recursos verificados, incluidos '+embedded+' incrustados. Sin coincidencias.')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) audit()
