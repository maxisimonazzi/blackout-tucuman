import type { InterviewCopy } from './interviews'
import type { Outlet } from './newsroom'

export type Company = 'edeta' | 'transnohay' | 'transenero'
type Turn = InterviewCopy['dialogue'][number]
export interface CompanyInterview extends InterviewCopy {
  id: Company
  referral: {
    to: Company
    challenge: string
    comeback: Turn
  }
}

interface Report {
  voice: (hora: string, vereda: string, arde: string) => string
  light: string
  service: string
  balance: string
  temp: string
  teams: string
  wait: string
  match: boolean
  outage: boolean
  restored: boolean
  deficit: boolean
}

const line = (q: string, a: string): Turn => ({ q, a })

/** Sátira. Los voceros reciben el parte público y desconocen la causa de las fallas. */
export function companyInterviews(report: Report): CompanyInterview[] {
  const { voice, light, service, balance, temp, teams, wait, match, outage, restored, deficit } = report
  return [
    {
      id: 'edeta', role: 'Vocera de EDETA',
      headline: voice('EDETA pide revisar la entrega de energía de TRANSNOHAY',
        'EDETA apunta a TRANSNOHAY. ¿Qué verificó el Gobierno?',
        '¡Para la boleta es acá, para la luz es en otra ventanilla!'),
      lead: service + ' Le preguntamos a la distribuidora por la última cuadra del recorrido.',
      dialogue: [
        line(voice('¿Qué parte del servicio puede garantizar EDETA?',
          '¿Por qué la Provincia tendría que aceptar la explicación de EDETA?',
          outage ? '¿A quién puteamos hoy, entonces?' : '¿A quién le reclamamos si se corta a la siesta?'),
          outage ? '¿Y qué quiere que reparta si TRANSNOHAY me manda menos de lo que le pido? Pregúnteles cuánto entregaron.'
            : restored ? 'Ahora que volvió, todos dicen que hicieron su parte. Pídale a TRANSNOHAY la hora a la que nos entregó la energía.'
              : 'Nosotros repartimos lo que nos llega. Si a la siesta falta, pregúntele a TRANSNOHAY cuánto nos mandó.'),
        line(voice('¿Qué puede confirmar de la red en los barrios?',
          '¿Y quién revisa el tendido que sí depende de ustedes?',
          '¿La camioneta está en la calle o sigue en la foto del comunicado?'),
          teams + ' Puedo mandar un móvil a revisar la cuadra. A buscar megavatios en la caja de la camioneta, difícil.'),
        line(voice('¿Cómo se explica la diferencia entre dos veredas?',
          'El Gobierno habla de promedios. ¿Qué le dice usted a la vereda que espera?',
          '¿Por qué el de enfrente prende el aire y yo lo escucho desde la reposera?'),
          light + ' Dos veredas pueden tener circuitos distintos. Páseme el número de servicio suyo, el del vecino ya me lo sé.'),
        line(voice('¿Puede pedir que revisen la próxima factura?',
          'Si la tarifa se actualiza, ¿quién le actualiza el reclamo al vecino?',
          '¿La boleta también viene por TRANSNOHAY?'),
          voice('El reclamo lo recibo yo. Para confirmar un reintegro me falta el informe de transporte.',
            'Se lo actualizo ahora mismo. Donde decía «pendiente» le va a figurar «pendiente de informe».',
            'No, esa sale de acá. Tenemos un grupo electrógeno exclusivo para la impresora.')),
      ],
      referral: {
        to: 'transnohay',
        challenge: voice('TRANSENERO pide revisar la distribución. ¿Qué responde EDETA?',
          'TRANSENERO señala a EDETA. ¿Qué explicación le dieron a la Provincia?',
          '¡TRANSENERO nos mandó de vuelta al barrio! ¿Ahora sí se hacen cargo?'),
        comeback: line('TRANSNOHAY nos pasó a TRANSENERO y TRANSENERO nos devolvió a usted. ¿Se acuerda de mí?',
          outage ? '¡Cómo no! Para reclamar por la vuelta que le hicieron dar, marque uno. Para la vuelta de la luz, siga esperando.'
            : 'Claro que me acuerdo. ¿Vio que el servicio funciona? Le pasamos la llamada por tres empresas y ni una vez se le cortó.'),
      },
    },
    {
      id: 'transnohay', role: 'Jefe de turno de TRANSNOHAY',
      headline: voice('TRANSNOHAY solicita los registros de ingreso a la red regional',
        'TRANSNOHAY señala a TRANSENERO. ¿Quién coteja los dos partes?',
        match ? '¡Pase de primera! TRANSNOHAY se la toca a TRANSENERO' : '¡Del NOA con escala en Buenos Aires! TRANSNOHAY pasa la llamada'),
      lead: `El termómetro marca ${temp}. ${balance} Atiende el encargado de la red regional.`,
      dialogue: [
        line(voice('¿De qué depende la entrega en la región?',
          '¿Qué le contestan al Gobierno cuando pide explicaciones por el transporte?',
          outage || restored ? '¿La luz se quedó a mitad de camino o qué pasó?' : '¿Qué garantía tengo de que el aire me aguanta la siesta?'),
          outage ? 'EDETA mira lo que sale de acá. Yo miro lo que entra. Si TRANSENERO afloja en la entrada, ¿de dónde saco yo la diferencia?'
            : restored ? 'Ahora coincide lo que entra con lo que sale. Para saber qué pasó antes, que TRANSENERO muestre su registro de entrada.'
              : 'Acá tenemos una entrada y una salida. La salida me la controlan todos. A la entrada la maneja TRANSENERO. Llámelos a ellos.'),
        line(voice('¿Cómo se comprueba si faltó energía a la entrada?',
          '¿El ente recibió las dos mediciones o se quedó con la palabra de ustedes?',
          '¿Hay algún papelito que pruebe eso?'),
          voice('Hay que comparar los registros del mismo minuto. Con el promedio de la hora puede perderse el corte de una cuadra.',
            'El ente nos pidió el dato minuto a minuto. Le mandamos el promedio de la hora. Así hasta el que atiende el teléfono parece rápido.',
            'Sí. Dice «hay que esperar». Cuando tengamos la otra planilla ya le podemos decir qué estamos esperando.')),
        line(voice('¿Qué indica el margen de la central en este momento?',
          '¿Puede el Gobierno usar el margen de ahora para explicar toda la guardia?',
          match ? '¿Cómo viene el tanteador de los megavatios?' : outage && !deficit
            ? 'Si los números dan, ¿por qué tengo el ventilador de adorno?' : 'Tradúzcame el numerito del tablero al castellano.'),
          balance + (deficit ? ' En este minuto se pide más de lo disponible. La cuenta no dice en qué tramo empezó el problema.'
            : ' Es la cuenta de este minuto. Si baja el consumo porque se corta un barrio, también mejora el margen.')),
        line(voice('¿Quién tiene que enviar el próximo informe?',
          '¿Qué plazo le puso la Provincia a ese intercambio de informes?',
          '¿Y si los meto a todos en un grupo de WhatsApp?'),
          voice('Espero la planilla de TRANSENERO. Ellos, por lo visto, esperan que les confirme que la estoy esperando.',
            'Nos pidieron que lo hagamos a la brevedad. Nos vendría bien que alguien traduzca eso a minutos.',
            'Ya hay uno. Se llama «Urgente verano». Desde marzo que estamos votando qué día nos juntamos.')),
      ],
      referral: {
        to: 'transenero',
        challenge: voice('EDETA cuestiona lo que entrega TRANSNOHAY. ¿Coinciden sus mediciones?',
          'EDETA los señala. ¿Quién le muestra al ente lo que entró y lo que salió?',
          'EDETA dice que ustedes mandan poco. ¿Se les achicó el cable?'),
        comeback: line('TRANSENERO nos derivó a EDETA y EDETA a ustedes. ¿Le suena ese recorrido?',
          'Perfecto. Ya tengo la hora de salida y la de entrada de su llamada. Ahora me faltarían las de la energía.'),
      },
    },
    {
      id: 'transenero', role: 'Vocero de TRANSENERO',
      headline: voice('TRANSENERO pide analizar cómo se reparte la carga en los barrios',
        'TRANSENERO apunta a EDETA. ¿Quién controla a la distribuidora?',
        '¡La tensión es alta y la culpa vuelve a la cuadra!'),
      lead: `${light} Fuimos a preguntar hasta dónde llega el informe de alta tensión.`,
      dialogue: [
        line(voice('¿Qué puede explicar el parte de alta tensión sobre una cuadra?',
          '¿Alcanza su informe para que la Provincia dé por cerrado un reclamo?',
          '¿Desde allá arriba se ve el foquito de mi cocina?'),
          outage ? 'En mi pantalla veo la red de alta tensión. A qué barrio le bajaron la llave lo sabe EDETA. Que le expliquen ellos cómo repartieron la carga.'
            : restored ? 'A mí me figura normal. Qué llave tocaron para que volviera en su cuadra se lo tiene que preguntar a EDETA.'
              : 'Desde acá vemos la red grande. Cuando se junten todos los aires a la siesta, pregunte en EDETA cómo van a repartir la carga.'),
        line(voice('¿Qué información falta para ubicar el origen de una interrupción?',
          '¿Por qué debería conformarse el ente con un informe que termina antes del barrio?',
          '¿Ustedes llegan hasta Tucumán o hasta donde les conviene?'),
          'Yo le doy la hora de cada novedad en nuestra red. Júntela con la de TRANSNOHAY y la de EDETA. Si me trae una sola, le puedo contar tres historias.'),
        line(voice('¿Qué lugar ocupa la espera de los usuarios en esa comparación?',
          '¿Quién le explica al vecino que su espera desaparece en el promedio?',
          '¿En la planilla entra la siesta entera o la redondean?'),
          wait + ' A mí me piden segundos. Al que espera en la vereda le conviene llevar la cuenta por su lado.'),
        line(voice('¿Quién puede dar una hora para cada domicilio?',
          '¿Va a pedirle al Gobierno que publique las tres versiones juntas?',
          match ? '¿Para el segundo tiempo ya se van a poner de acuerdo?' : '¿Cómo que TRANSENERO se toma enero?'),
          voice('Le paso el contacto de EDETA. Si ya habló con ellos, dígales que va de parte nuestra.',
            'Les puedo mandar nuestra parte. Cuando se pongan de acuerdo en el título del informe conjunto, avíseme.',
            match ? 'Para el segundo tiempo le consigo una repetición. La jugada se la tiene que explicar EDETA.'
              : 'Es rotativo. En enero se va el que sabe qué pasó y en febrero se va el que tiene la clave. En marzo le contesto.')),
      ],
      referral: {
        to: 'edeta',
        challenge: voice('TRANSNOHAY pide el registro de alta tensión. ¿Qué permite saber?',
          'TRANSNOHAY los señala. ¿Qué puede comprobar la Provincia con el parte de ustedes?',
          'TRANSNOHAY dice que el problema viene de arriba. ¿Más arriba que ustedes quién queda?'),
        comeback: line('EDETA nos pasó a TRANSNOHAY y TRANSNOHAY nos mandó otra vez con usted. ¿Hasta dónde llega su responsabilidad?',
          'Hasta donde termina nuestra línea. La de ustedes, por lo que veo, da toda la vuelta y vuelve a sonar acá.'),
      },
    },
  ]
}

export function roundHeadline(outlet: Outlet, offline: number) {
  if (outlet === 'hora') return 'Tres empresas, tres versiones y un mismo reclamo'
  if (outlet === 'vereda') return 'Las tres se pasan la culpa. ¿Quién las controla?'
  return offline ? '¡La llamada volvió antes que la luz!' : '¡Dimos toda la vuelta sin cortar la llamada!'
}

export function regulatorReply(outlet: Outlet): Turn {
  if (outlet === 'hora') return line('Trajimos las tres versiones. ¿Cómo se determina qué pasó?',
    'Voy a pedirles los registros del mismo minuto. Si me mandan tres resúmenes distintos vamos a terminar haciendo otra ronda.')
  if (outlet === 'vereda') return line('Las tres se señalan entre sí. ¿El ente las va a sentar en la misma mesa?',
    'Ya mandamos las invitaciones. Cada empresa puso en copia a la que, según ella, tendría que venir en su lugar.')
  return line('¡Tres llamadas y un sello de «Pase a mañana»! ¿A qué hora se despierta el ERSIESTA?',
    'Bajá la voz, chango. Por atenderte ya perdí media siesta. Si me hacés buscar el expediente, mañana voy a tener que dormir doble.')
}
