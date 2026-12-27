import type { Script } from '../../family/scripts'
import { grito } from './entidades'

const home = {
  home: 'sur', where: 'en el Sur',
  shout: grito, previousShout: '¡EDET LA CONCHA DE LA LORA!',
  repeatCut: [
    ['mama', '¿Otra vez se cortó? ¿Qué dice EDETA?'],
    ['fede', 'Que llame a TRANSNOHAY. De ahí me pasaron a TRANSENERO.'],
    ['mama', '¿Y el ERSIESTA?'],
    ['fede', 'Que llame bajito porque recién se duerme el interventor.'],
    ['mama', 'EDETA, LA CONCHA DE LA LORA.'],
    ['fede', 'Mamá, en el grupo no se grita.'],
  ],
} as const
export const tucumanFamily: Record<string, Script> = {
  'guardia-diciembre': {
    ...home,
    farewellAt: 810,
    opening: ['fede', 'Le cambié el nombre al grupo porque Mamá le había puesto «familia sin el del gas».'],
    talks: [
      {
        at: 0, id: 'helado', from: 'mama',
        text: 'Acá en el Sur ya ni corre aire. Compré un kilo de helado para cuando salgás. ¿Lo dejo en casa?',
        plan: ['Ma, repartan el helado. No sé cuánto va a durar la luz.', 'Fede ya estaba con la cuchara en la mano.', 'Repartimos entre las dos casas. Tu prima te guardó un vasito de limón en la conservadora.'],
        hour: ['Guardámelo, Ma. En una hora vamos a tener luz en casa.', 'Te creo. El de limón va al fondo.', 'Tal cual me dijiste. Hay luz y tu helado sigue duro como piedra.', 'Pasó la hora y todavía no tenemos luz en toda la cuadra. Decime si no sabés, mi amor.'],
        quiet: 'Lo compartimos con los de al lado. Cuando salgás, avisá que ponemos la pava.',
      },
      {
        at: 430, id: 'cena', from: 'fede',
        text: 'Che, estoy por salir a buscar sánguches por la Alem. ¿Vamos a cenar en la galería o llevo la mesa al patio?',
        plan: ['Al patio. No cuenten con el ventilador. ¿Me guardás uno?', 'Completo con ají. Si vamos a transpirar, que sea por algo.', 'Tu sánguche está envuelto. Mamá se instaló en el patio y ya invitó a tres vecinas.'],
        hour: ['Dejá la mesa adentro, en una hora te aseguro luz.', 'Anoto la hora porque después decís que te invento cosas.', 'Una hora clavada y tenemos luz. ¿Cómo hacés? ¿Tenés un botón con nuestra foto?', 'Ya pasó la hora y no hay luz en toda la cuadra. Me toca mover la mesa con los platos puestos.'],
        quiet: 'Nos fuimos al patio igual. Si estás de paso hay un sánguche con tu nombre.',
      },
    ],
    beats: [
      [154, 'mama', 'Fede colgó un repasador mojado en la ventana. El repasador se secó y Fede sigue mojado.'],
      [530, 'fede', 'Se borró el cerro. Ya entré la ropa, salvo la camiseta del vecino que todavía no aterrizó.'],
      [675, 'mama', 'Es casi la una. Si te toca quedarte hasta el relevo, llevate la llave. Voy a cerrar el portón.'],
    ],
    firstCut: [
      'Federico, no grités que te leo igual.',
      'Perdón, Ma. Se apagó el ventilador y yo quedé en tres.',
    ],
    off: 'Se volvió a cortar, justo cuando iba a enchufar el ventilador del comedor.',
    limited: 'En esta vereda hay luz salteada. Tu tía cruzó con la licuadora.',
    full: '¡Volvió! Me avisó la radio de la cocina, que quedó a todo volumen.',
    farewell: ['Dejé prendida la luz del pasillo para que encontrés la llave.', 'Te dejo la linterna en la repisa, al lado de la llave.'],
  },
  navidad: {
    ...home,
    farewellAt: 450,
    opening: ['mama', 'La mesa larga entra en la vereda si Fede corre la moto. Hace veinte minutos le estoy pidiendo que corra la moto.'],
    talks: [
      {
        at: 0, id: 'horno', from: 'fede',
        text: 'Ya la corrí. Ahora quiere saber si mete las empanadas en el horno eléctrico o las llevo al horno de la tía.',
        plan: ['Llevalas a la tía, así hay margen para el resto del barrio.', 'Salgo con dos bandejas y una lista. Que después nadie diga que faltó una.', 'La tía hizo otra tanda para la gente de guardia. De las tuyas respondo por cuatro.'],
        hour: ['Que las arme tranquila. En una hora hay luz para el horno.', 'Dice Mamá que de tranquilidad le queda poca. Lleva dos días cocinando.', 'Hay luz, ya va al horno la primera tanda. Te separé las que tienen más repulgue.', 'Pasó la hora y el horno ya no sirve de plan. Arranco para lo de la tía con las bandejas.'],
        quiet: 'Las llevé a la tía. Ahora estoy cuidando el horno porque dijo «ya vengo».',
      },
      {
        at: 233, id: 'brindis', from: 'mama',
        text: 'Te queremos ver aunque sea por teléfono antes de las doce. ¿Guardamos batería o dejamos el celular cargando?',
        plan: ['Guarden batería. Si no entra la llamada, mándenme un abrazo escrito.', 'Te mando uno ahora, por si acaso. ❤️', 'Hicimos una foto los tres. Bueno, vos sos la foto que tenemos pegada en la heladera.'],
        hour: ['Déjenlo enchufado. De acá a una hora vamos a tener luz.', 'Bueno, lo pongo junto a la ventana así agarra señal.', 'Estamos con luz. Cargó hasta 93 y Fede dice que con eso te podemos llamar hasta Reyes.', 'Pasó la hora y en casa todavía no podemos contar con la luz. Te mando un beso antes de quedarme sin batería.'],
        quiet: 'Ya sé que estás con mucho trabajo. Te dejamos un lugar en la punta de la mesa.',
      },
    ],
    beats: [
      [121, 'fede', 'Nos sobran tres sillas pero faltan dos patas. Estoy haciendo ingeniería.'],
      [327, 'mama', 'Tu hermano le puso las uvas al vitel toné. Dice que es para no confundir las fuentes.'],
      [360, 'mama', '¡Feliz Navidad, mi amor! Levantamos el vaso por vos y por todos los que siguen de guardia.'],
      [362, 'fede', 'La moto volvió a estar en el medio de la mesa. No sé cómo pasó.'],
    ],
    firstCut: [
      'Federico, bajá la voz que es Nochebuena.',
      'Perdón, Ma. ¿El arbolito se apagó solo o también lo retaste?',
    ],
    off: 'Se apagó todo en casa. Por las dudas, la ensalada de frutas la tengo yo.',
    limited: 'Acá hay ventanas con luz y otras sin nada. Nos juntamos en la mesa de la esquina.',
    full: '¡Volvió en toda la cuadra! El arbolito arrancó en modo boliche.',
    farewell: ['Quedó tu plato en la heladera, atrás de la sidra.', 'Te guardamos una porción en la conservadora de la tía.'],
  },
  cerro: {
    ...home,
    farewellAt: 450,
    opening: ['fede', 'Hoy el cerro se tomó franco. Desde la terraza se ve hasta la soga y nada más.'],
    talks: [
      {
        at: 0, id: 'lluvia', from: 'mama',
        text: 'Tu hermano quiere lavar las camisetas del club. ¿Se podrá terminar el lavado o mejor lo dejamos para mañana?',
        plan: ['Mañana, Ma. Con ese cielo yo no te prometo nada.', 'Gracias. Le voy a mostrar tu mensaje para que no me discuta.', 'Cancelaron la práctica. Tu hermano agradece haber guardado la ropa seca.'],
        hour: ['En una hora va a haber luz, Ma. Se las podés lavar.', 'Si en una hora se puede, que las lave él. Yo ya me senté.', 'Una hora y tenemos luz, como me dijiste. Tu hermano aprendió qué significa centrifugar.', 'Ya pasó la hora y la luz sigue floja. Tu hermano anda ofreciendo camisetas prestadas.'],
        quiet: 'Las camisetas quedaron en el canasto. Con la lluvia de ahora no hay dónde secar nada.',
      },
      {
        at: 220, id: 'club', from: 'fede',
        text: 'En el club juntaron frazadas. Mamá ofrece el comedor para ordenarlas. ¿Les digo que vengan a casa?',
        plan: ['Mejor armen las bolsas en el club. En casa no sé cómo vamos a estar.', 'Dale. Le digo que mande los rótulos que hizo.', 'Ya salieron las bolsas. Los rótulos de Mamá dicen hasta quién tiene que devolver la bolsa.'],
        hour: ['Que vengan, en una hora tenemos luz en casa.', 'Bueno, preparo la mesa y los hago pasar por el costado.', 'Tenemos luz como dijiste. Entraron catorce frazadas y un perro que no era de acá.', 'Me hiciste invitar a medio club y pasó la hora sin luz plena. Volvemos con las cosas al salón.'],
        quiet: 'Resolvimos en el club. Mamá fue con dos bolsas y se volvió con un perro.',
      },
    ],
    beats: [
      [95, 'mama', '¡Qué manera de llover! El del fondo tocó el timbre para devolvernos un balde que le cayó del techo.'],
      [177, 'fede', 'Hoy aprendí que la ventana del comedor cierra perfecto siempre que no llueva.'],
      [355, 'mama', 'El perro del vecino vino a casa siguiendo la bolsa del pan. Tu hermano dice que ya lo podemos anotar en el club.'],
    ],
    firstCut: [
      '¡Federico! No grités que te oyen hasta en San Javier.',
      'Ah, ¿por eso se metió el perro abajo de la mesa? Yo le echaba la culpa al trueno.',
    ],
    off: 'Se cortó de nuevo. El perro del vecino se metió abajo de nuestra mesa.',
    limited: 'Volvieron algunas casas. El vecino del fondo pregunta si ya puede ir a buscar el balde.',
    full: '¡Volvió la luz en la cuadra! Ahora se ve cuánta agua entró por la ventana.',
    farewell: ['Dejé la galería encendida. Cuando llegués vas a ver dónde están los charcos.', 'Dejé tus zapatillas secas junto a la puerta. El pasillo está oscuro.'],
  },
  clasico: {
    ...home,
    farewellAt: 390,
    opening: ['mama', 'Tu hermano puso la tele en la galería y seis reposeras en la vereda. Somos dos.'],
    talks: [
      {
        at: 0, id: 'previa', from: 'fede',
        text: 'Invité a los changos. ¿Nos va a dar la luz para ver el clásico en casa o busco la radio de papá?',
        plan: ['Buscá la radio, Fede. No te puedo asegurar luz en la previa.', 'La encontré. Papá le pegó una etiqueta que dice «NO TOCAR EL DIAL».', 'Estamos con la previa en la radio de papá. Mamá se sabe de memoria hasta los avisos del almacén.'],
        hour: ['En una hora tenés luz para la previa. Te doy mi palabra.', 'Captura de pantalla hecha. Que conste en el acta del grupo.', 'Tenías razón. Hay luz y ya se ve el Monumental. Mamá se quedó con la mejor reposera.', 'Una hora y sin luz pareja todavía. Ahora voy a tener que pedir la radio del vecino.'],
        quiet: 'Por las dudas traje la radio. Voy a necesitar un alargue de paciencia para aguantar a los vecinos.',
      },
      {
        at: 138, id: 'clasico', from: 'mama',
        text: 'Están todos discutiendo si se quedan acá o siguen en el club. Quieren ver los goles hasta en la repetición. ¿Qué les digo?',
        plan: ['Que vayan al club. No voy a saltear al resto para darles luz.', 'Bien. Si alguno se queja lo mando a hablar conmigo.', 'Se fueron al club. Fede dejó una reposera en la puerta para que a la vuelta sepa cuál es su casa.'],
        hour: ['Que se queden. En una hora te prometo luz para ver las jugadas.', 'Se quedan. El de enfrente ya se vino con el banquito.', 'Hay luz y ya están todos gritando. Cumpliste con lo tuyo. Ahora falta que se pongan de acuerdo en si fue penal.', 'Pasó una hora y la cuadra sigue con cortes. Me preguntan por vos. Les dije que estás jugando en otra cancha.'],
        quiet: 'Cada uno terminó escuchando una radio distinta. Hay que festejar cinco veces cada jugada.',
      },
    ],
    beats: [
      [112, 'fede', 'A ocho minutos de arrancar descubrimos que el control remoto estaba en la heladera.'],
      [167, 'fede', 'Cero a cero. Mamá hizo el cambio del entretiempo. Sale el mate, entra el sánguche.'],
      [231, 'mama', 'Uno a uno y los dos vecinos se fueron contentos. Acordate de avisar si venís a comer.'],
      [315, 'fede', 'Terminó el partido y ahora somos nueve personas tratando de cerrar una reposera.'],
    ],
    firstCut: [
      'Federico, no grités que los del fondo creen que fue gol.',
      'Ma, estoy en la tele. Se apagó y ahora es un espejo.',
    ],
    off: 'Otro corte en el Sur. Por suerte la radio de papá anda a pilas.',
    limited: 'En la esquina tienen tele y en la otra punta escuchan el relato desde la vereda.',
    full: '¡Volvió la luz! Gritaron tanto que los del fondo preguntaron de quién era el gol.',
    farewell: ['Te dejamos la repetición grabada y una milanesa para la vuelta.', 'La radio de papá quedó en la mesa. Todavía tiene pilas.'],
  },
  madrugada: {
    ...home,
    farewellAt: 330,
    opening: ['mama', '¿Estás ahí? Ya sé que son las doce. Te escribo bajito.'],
    talks: [
      {
        at: 0, id: 'tanque', from: 'mama',
        text: 'Arriba no sale agua. ¿Espero que vuelva la luz para la bomba del edificio o traemos unos bidones de la tía?',
        plan: ['Traigan los bidones por las dudas. La luz sola no te asegura agua.', 'Bueno. Llamo al de abajo así traemos para él también.', 'Ya hay agua para las tres familias. Fede quiere cobrar el viaje en tortillas.'],
        hour: ['En una hora vamos a tener luz. El agua puede demorar más.', 'Te entendí. Espero una hora y si hace falta traemos los bidones.', 'Ya tenemos luz, tal como me dijiste. Del agua le voy a preguntar al encargado.', 'Una hora después seguimos sin servicio parejo. Hubiera preferido que me digas que no sabías.'],
        quiet: 'La tía mandó los bidones. Dormí algo si podés.',
      },
      {
        at: 151, id: 'abuela', from: 'fede',
        text: 'La abuela se despertó y quiere venir a casa a escuchar a la locutora. ¿La traigo o me quedo con ella en lo de la tía?',
        plan: ['Quedate allá con la radio a pilas. Decile que le mando un beso.', 'Le di el beso. Quiere saber si sos vos quien habla en la radio.', 'Se durmió con la radio en la mano. Si le bajo el volumen me dice «estoy escuchando».'],
        hour: ['Traela. Te prometo que en una hora hay luz en casa.', 'Voy por la campera porque insiste en que a la madrugada refresca.', 'Hay luz. La abuela anda convencida de que vos sos quien elige los temas en la radio.', 'Se cumplió la hora y sigue el corte en parte del barrio. Me vuelvo con la abuela y la campera.'],
        quiet: 'Al final me quedé con la abuela. Te manda un beso enorme.',
      },
    ],
    beats: [
      [74, 'fede', 'Mamá me mandó un audio de tres minutos al oído para no despertarme. Estoy en la misma pieza.'],
      [126, 'mama', 'Fede, si estás leyendo, traé el repelente de la galería.'],
      [285, 'mama', 'Ya pasó el primer colectivo. No me vas a creer pero me quedé despierta esperando que llegués.'],
    ],
    firstCut: [
      'Federico, bajá la voz. A esta hora se duerme.',
      'perdón ma. ¿así en minúscula se escucha menos?',
    ],
    off: 'Se apagó la luz del pasillo y ahora se escucha hasta el reloj del vecino.',
    limited: 'Los departamentos del frente tienen luz. El encargado está contando quiénes faltan.',
    full: '¡Volvió en todo el edificio! Nadie aplaudió por la hora. Bueno, yo un poquito sí.',
    farewell: ['Ya prendimos la cafetera. El primer café es tuyo.', 'Tenemos un termo lleno. Golpeá dos veces que el timbre no anda.'],
  },
  blackout: {
    ...home,
    farewellAt: 570,
    opening: ['fede', 'Se apagó hasta el cartel de la farmacia de la esquina. Desde el balcón no se ve una sola ventana.'],
    talks: [
      {
        at: 0, id: 'familias', from: 'mama',
        text: 'Los de la cuadra me preguntan a qué hora vuelve. No quiero decirles cualquier cosa. ¿Qué les contesto?',
        plan: ['Ma, deciles que vamos por etapas. Prefiero no dar una hora.', 'Eso quería saber. Voy a anotar las casas que avisen primero.', 'Anotamos calle por calle. El muchacho del kiosco se quedó con la lista por si a nosotros se nos va la señal.'],
        hour: ['Deciles que en una hora te aseguro luz en casa.', '¿Seguro? Bueno. Les aclaro que me hablás de casa solamente.', 'Se cumplió la hora y tenemos luz. Dejamos la galería abierta para los que tengan que cargar el teléfono.', 'Pasó una hora y sigue faltando luz. A los vecinos les dije que no era un parte oficial. A mí decime la verdad.'],
        quiet: 'Les dije que iban por etapas. Ya sé que tenés toda una ciudad llamando.',
      },
      {
        at: 273, id: 'cargadores', from: 'fede',
        text: 'En la vereda juntamos seis teléfonos casi sin batería. ¿Espero con los cargadores o me voy hasta el club a pedir ayuda?',
        plan: ['Pasá por el club, Fede. Primero tiene que volver la guardia.', 'Dale. Le pongo un papelito a cada teléfono porque hay cuatro iguales.', 'Conseguí dos baterías portátiles. Mamá usó la primera carga para preguntarme dónde había puesto el papelito.'],
        hour: ['Esperá. De acá a una hora vamos a tener luz para cargar todo.', 'Me quedo. Anoto los turnos acá en el reverso de la boleta.', 'Justo a tiempo. Hay luz y arrancaron a cargar los seis. Te debo un café.', 'Se cumplió la hora y todavía hay cortes. Voy al club. La próxima no me digas una hora si no llegás.'],
        quiet: 'Nos alcanzaron una batería del club. Vamos por turnos.',
      },
    ],
    beats: [
      [116, 'mama', 'En septiembre me reí de la radio que guarda tu hermano. Hoy la tenemos en el medio de la mesa.'],
      [244, 'fede', 'Pasaron las doce. Alguien se acordó de que ayer era el día de los enamorados y les regaló dos velas a los del fondo.'],
      [399, 'mama', 'En diciembre te pregunté por el helado. Hoy quiero saber si en la central están comiendo algo.'],
      [528, 'fede', 'Le devolví la radio a Mamá. No le toqué el dial. Eso queda entre nosotros.'],
    ],
    firstCut: [
      'Federico, dejá de gritar en el grupo.',
      'Se apagó hasta el cartel de la farmacia, Ma. Lo único que quedó prendido es el Bloq Mayús.',
    ],
    off: 'Se volvió a cortar acá. Tenemos las linternas a mano. Seguí con lo tuyo.',
    limited: 'Hay luz en una punta del pasaje. Los de allá nos están haciendo señas.',
    full: '¡Volvió! Se encendieron todas las ventanas del pasaje, una atrás de otra. Mamá te manda un beso.',
    farewell: ['La luz de la galería queda prendida. Ahora faltás vos.', 'Ya se ve el día por la ventana aunque siga el corte. Te esperamos con el desayuno.'],
  },
}

/** Esta memoria se entrega sólo en el chat privado al comenzar la guardia siguiente. */
const callbacks:Record<string,[strong:string,weak:string]>={
  'guardia-diciembre':['El otro día te acordaste de nosotros en plena guardia. Hoy guardé dos potecitos de helado en lo de tu tía.', 'Con lo del helado aprendí, hijo. Si no sabés la hora, decime eso nomás.'],
  navidad:['Todavía me acuerdo de tu mensaje de Navidad. Te leí en voz alta y Fede quiso brindar otra vez.', 'Después de esa Nochebuena prefiero que no me pongas hora. Mandame un audio cuando podás.'],
  cerro:['Cuando nos escribiste en la tormenta respiré tranquila. Hoy miramos el partido en casa.', 'La noche de la lluvia miré el teléfono hasta tarde. Hoy no me dejés con la duda.'],
  clasico:['Te hiciste un huequito en medio de semejante clásico. Hoy el mate te lo llevo yo.', 'Ya pasó el clásico, hijo. Ahora contame cómo estás vos.'],
  madrugada:['En esa guardia de madrugada te acordaste de nosotros. Ahora te toca a vos, avisame si querés que te lleve algo.', 'La última madrugada me quedé esperando. Hoy aunque sea mandame un puntito.'],
}

export function familyMemory(episode:string,bond?:number){
  const lines=callbacks[episode]
  if(!lines||bond===undefined)return
  return bond>=72?lines[0]:bond<60?lines[1]:undefined
}
