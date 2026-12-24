import {resource} from './geo/atlas'
import {storageRead,storageWrite} from './ui'
import {ref} from 'vue'

export function soundSystem(){
 const enabled=ref(storageRead('sound')!=='off')
 let audio:AudioContext|undefined, room:AudioBufferSourceNode|undefined,gain:GainNode|undefined
 let loading=false,disposed=false
 let celebration:AudioBufferSourceNode|undefined, cheer:AudioBuffer|undefined, serial=0
 let lastCheer=-Infinity
 async function on(){
   if(disposed||!enabled.value||document.hidden)return
   try {
     audio??=new AudioContext()
     if(audio.state!=='running')await audio.resume()
     if(disposed||room||loading)return
     loading=true
     gain=audio.createGain()
     gain.gain.value=.10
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
 function sleep(){hush();if(audio&&audio.state==='running')void audio.suspend()}
 function toggle(){
   enabled.value=!enabled.value
   storageWrite('sound',enabled.value?'on':'off')
   if(enabled.value)void on().then(()=>cue('key'));else sleep()
 }
 function cue(type:'key'|'alert'|'radio'|'done'|'cut'){
   if(!audio||audio.state!=='running'||!enabled.value||document.hidden)return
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
   hush()
   room?.stop()
   if(audio&&audio.state!=='closed')void audio.close()
 }
 return {enabled,toggle,on,sleep,cue,celebrate,hush,dispose}
}
