import {test} from 'node:test'
import assert from 'node:assert/strict'
import {privacyFlags} from '../tools/privacy.mjs'

test('Privacidad señala perfiles, correos, copias y credenciales sin imprimir su contenido',()=>{
  for(const sample of [
    ['ficha.md',['C:','Users','demo','carpeta'].join('\\')],
    ['datos.json',['prueba','example.invalid'].join('@')],
    ['.env.local',''],
    ['Blackout-2026-12-26T13-11-19.json','{}'],
    ['datos.js','ghp_'+'a'.repeat(36)],
    ['recurso.blend',''],
  ]){
    const errors=privacyFlags(sample[0],Buffer.from(sample[1]))
    assert.ok(errors.length)
    if(sample[1].length>5)assert.ok(!errors.join('').includes(sample[1]))
  }
})

test('Privacidad revisa metadatos de imagen y etiquetas de audio',()=>{
  for(const key of ['caBX','iTXt','eXIf','tEXt','zTXt','Blender','trainedAlgorithmicMedia']){
    assert.ok(privacyFlags('imagen.png',Buffer.from(key)).length>0)
  }
  const mp3=tag=>Buffer.concat([Buffer.from('ID3'),Buffer.from([4,0,0,0,0,0,4]),Buffer.from(tag)])
  assert.ok(privacyFlags('clip.mp3',mp3('TPE1')).length>0)
  assert.deepEqual(privacyFlags('clip.mp3',mp3('TSSE')),[])
  assert.deepEqual(privacyFlags('texto.md',Buffer.from('Guardia con Vero')),[])
})
