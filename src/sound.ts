import {resource} from './geo/atlas'
import {storageRead,storageWrite} from './saves/storage'
import {ref} from 'vue'
import {isCue,sequence,type Cue} from './coach/narration'

export function soundSystem(){
 const enabled=ref(storageRead('sound')!=='off')
 let audio:AudioContext|undefined, room:AudioBufferSourceNode|undefined,gain:GainNode|undefined
 let loading=false,disposed=false
 let celebration:AudioBufferSourceNode|undefined, cheer:AudioBuffer|undefined, serial=0
 let lastCheer=-Infinity
 // Vero comparte el contexto de la central. Una orden nueva invalida también
 // la descarga anterior, aunque el navegador aún no haya decodificado la voz.
 const voiceEnabled=ref(storageRead('vero.voice')!=='off')
 const savedLevel=Number(storageRead('vero.volume')??80)
 const voiceLevel=ref(Number.isFinite(savedLevel)?Math.min(100,Math.max(0,savedLevel)):80)
 const autoPause=ref(storageRead('vero.pause')!=='off')
 const speaking=ref<Cue>()
 const variant=sequence()
 let speech:AudioBufferSourceNode|undefined, voiceGain:GainNode|undefined,turn=0,lastTake:Cue|undefined,lastCue:Cue|undefined
 const cache=new Map<Cue,AudioBuffer>()
 function mix(active:boolean){
   if(audio&&gain)gain.gain.setTargetAtTime(active ? .024 : .1,audio.currentTime,.05)
 }
 function stopVoice(){
   turn++
   if(speech){
     speech.onended=null
     try{speech.stop()}catch{ /* El audio ya había terminado. */ }
     speech.disconnect()
     speech=undefined
   }
   speaking.value=undefined
   mix(false)
 }
 async function speak(cue:string,repeat=false){
   stopVoice()
   if(!isCue(cue)||disposed||!enabled.value||!voiceEnabled.value||!voiceLevel.value||document.hidden)return
   const key=repeat&&lastTake&&lastCue===cue?lastTake:variant(cue)
   lastCue=cue
   lastTake=key
   const ticket=turn
   try{
     const ac=audio??=new AudioContext()
     if(ac.state!=='running')await ac.resume()
     if(ticket!==turn||ac.state!=='running')return
     let buffer=cache.get(key)
     if(!buffer){
       const data=await resource('voz/'+key+'.mp3')
       if(ticket!==turn)return
       buffer=await ac.decodeAudioData(data.buffer)
       if(ticket!==turn)return
       if(cache.size>=8)cache.delete(cache.keys().next().value!)
       cache.set(key,buffer)
     }
     if(document.hidden||ticket!==turn||disposed)return
     if(!voiceGain){voiceGain=ac.createGain();voiceGain.connect(ac.destination)}
     voiceGain.gain.value=voiceLevel.value/100
     const node=ac.createBufferSource()
     node.buffer=buffer
     node.connect(voiceGain)
     node.onended=()=>{if(ticket===turn)stopVoice()}
     speech=node
     speaking.value=key
     mix(true)
     node.start()
   }catch{if(ticket===turn)stopVoice()}
 }
 function toggleVoice(){
   voiceEnabled.value=!voiceEnabled.value
   storageWrite('vero.voice',voiceEnabled.value?'on':'off')
   if(!voiceEnabled.value)stopVoice()
 }
 function volume(value:number){
   if(!Number.isFinite(value))return
   voiceLevel.value=Math.max(0,Math.min(100,Math.round(value)))
   storageWrite('vero.volume',String(voiceLevel.value))
   if(voiceGain&&audio)voiceGain.gain.setTargetAtTime(voiceLevel.value/100,audio.currentTime,.015)
   if(!voiceLevel.value)stopVoice()
 }
 function togglePause(){
   autoPause.value=!autoPause.value
   storageWrite('vero.pause',autoPause.value?'on':'off')
 }
 async function on(){
   if(disposed||!enabled.value||document.hidden)return
   try {
     audio??=new AudioContext()
     if(audio.state!=='running')await audio.resume()
     if(disposed||room||loading)return
     loading=true
     gain=audio.createGain()
     gain.gain.value=speaking.value ? .024 : .10
     gain.connect(audio.destination)
     const bytes=await resource('central.mp3')
     const buffer=await audio.decodeAudioData(bytes.buffer)
     if(disposed)return
     room=audio.createBufferSource();room.buffer=buffer;room.loop=true
     room.connect(gain);room.start()
   }catch{ /* Los controles también dan respuesta visual. */ }
   finally{loading=false}
 }
 function hush(){
   serial++
   celebration?.stop()
   celebration=undefined
 }
 async function celebrate(){
   const ac=audio
   if(!ac||ac.state!=='running'||disposed||!enabled.value||document.hidden||performance.now()-lastCheer<11500)return
   const token=++serial
   try{
     cheer??=await ac.decodeAudioData((await resource('festejo.mp3')).buffer)
     if(serial!==token||disposed||!enabled.value||document.hidden||ac.state!=='running')return
     const source=ac.createBufferSource(),volume=ac.createGain()
     source.buffer=cheer
     volume.gain.value=.32
     source.connect(volume);volume.connect(ac.destination)
     source.onended=()=>{source.disconnect();volume.disconnect();if(celebration===source)celebration=undefined}
     lastCheer=performance.now();celebration=source
     source.start(ac.currentTime+.14)
   }catch{ /* El retorno también se anuncia en el mapa. */ }
 }
 function sleep(){stopVoice();hush();if(audio&&audio.state==='running')void audio.suspend()}
 function toggle(){
   enabled.value=!enabled.value
   storageWrite('sound',enabled.value?'on':'off')
   if(enabled.value)void on().then(()=>cue('key'));else sleep()
 }
 function cue(type:'key'|'alert'|'radio'|'done'|'cut'){
   if(!audio||audio.state!=='running'||!enabled.value||document.hidden||(speaking.value&&type==='radio'))return
   const ac=audio
   const pip=(base:number,end:number,seconds:number,volume:number,delay=0)=>{
     const osc=ac.createOscillator(), env=ac.createGain(), at=ac.currentTime+delay
     osc.type=type==='alert'?'triangle':'sine'
     osc.frequency.setValueAtTime(base,at);osc.frequency.exponentialRampToValueAtTime(end,at+seconds)
     env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(volume,at+.008)
     env.gain.exponentialRampToValueAtTime(.0001,at+seconds)
     osc.connect(env);env.connect(ac.destination);osc.start(at);osc.stop(at+seconds+.005)
   }
   if(type==='key')pip(870,390,.068,.043)
   if(type==='alert'){pip(520,495,.19,.105);pip(520,495,.19,.09,.20)}
   if(type==='radio'){pip(1470,1460,.075,.038);pip(925,945,.105,.027,.077)}
   if(type==='done')pip(490,1000,.24,.06)
   if(type==='cut')pip(245,59,.37,.095)
 }
 function dispose(){
   disposed=true
   stopVoice()
   cache.clear()
   hush()
   room?.stop()
   if(audio&&audio.state!=='closed')void audio.close()
 }
 return {enabled,toggle,on,sleep,cue,celebrate,hush,dispose,speak,stopVoice,voiceEnabled,voiceLevel,volume,toggleVoice,speaking,autoPause,togglePause}
}
