import {resource} from './geo/atlas'
export const broadcasts=[
  {
    "title": "Una y media en la capital",
    "text": "Es la una y media en Tucumán. A esta hora, hasta la sombra busca sombra. Si se te corta la luz, mandanos tu barrio y la esquina.",
    "file": "fm-1.mp3",
    "duration": 9.12
  },
  {
    "title": "La mesa en la vereda",
    "text": "Buenas tardes, somos Efe Eme del Parque. En el pasaje ya sacaron la mesa a la vereda. Falta saber si llegamos al brindis con la sidra fría.",
    "file": "fm-2.mp3",
    "duration": 11.19
  },
  {
    "title": "Se borró San Javier",
    "text": "Mirá para el oeste. Rocío, contanos cómo viene la lluvia por Marcos Paz.",
    "file": "fm-3.mp3",
    "duration": 5.86
  },
  {
    "title": "Dos camisetas, una radio",
    "text": "Del Monumental a La Ciudadela, hoy no se habla de otra cosa. Vos poné la camiseta que quieras, pero dejame la radio prendida hasta que vuelvas a casa.",
    "file": "fm-4.mp3",
    "duration": 11.25
  },
  {
    "title": "La cuadra de enfrente",
    "text": "Ya pasó la medianoche. Acá en la radio tenemos luz. En la cuadra de enfrente nos hacen señas con una linterna. ¿A vos ya te volvió?",
    "file": "fm-5.mp3",
    "duration": 11.23
  },
  {
    "title": "La ciudad a oscuras",
    "text": "Se apagó la ciudad. Seguimos al aire con el grupo de emergencia. Beto, si nos estás escuchando allá en el sur, avisame cuando se prenda la primera ventana.",
    "file": "fm-6.mp3",
    "duration": 11.27
  },
  {
    "title": "Hasta la próxima, Tucumán",
    "text": "Son las seis de la mañana. Desde la vereda ya se ve el cerro. A quienes pasaron el verano de guardia, gracias por quedarse del otro lado. Esto fue FM del Parque. Hasta la próxima, Tucumán.",
    "file": "fm-cierre.mp3",
    "duration": 17.5
  }
]
let context:AudioContext|undefined
export async function playBroadcast(index:number):Promise<()=>void>{
 const file=broadcasts[index]?.file
 if(!file)throw new Error('Parte sin audio')
 const ac=context??=new AudioContext()
 if(ac.state!=='running')await ac.resume()
 const data=await resource(file)
 const src=ac.createBufferSource()
 src.buffer=await ac.decodeAudioData(data.buffer)
 src.connect(ac.destination);src.start()
 return ()=>{try{src.stop()}catch{}src.disconnect()}
}
