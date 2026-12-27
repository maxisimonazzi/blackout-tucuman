<script setup lang="ts">
import {
  ArrowRight,
  FastForward,
  Flag,
  Gauge,
  GraduationCap,
  HeartPulse,
  MapPin,
  MessagesSquare,
  Network,
  Newspaper,
  Radio,
  Siren,
  Smartphone,
  Truck,
  Zap,
} from 'lucide-vue-next'
import { formatTime } from '../core'
import type { session } from '../session'
const props = defineProps<{ s: ReturnType<typeof session> }>()
const emit = defineEmits<{ close: [] }>()
const { story, game, city } = props.s
const instructions = [
  {
    icon: Gauge,
    title: 'Cuidá el margen',
    body: 'Si queda en rojo, pausá y limitá un sector. Tenés 5 minutos de tolerancia en toda la guardia. Después, la potencia que falta reduce la recarga de agua y hospital, la confianza y tu puntaje aunque evites un corte. Con 20 minutos de sobrecarga acumulada actúa la protección.',
  },
  {
    icon: Zap,
    title: 'Devolvé la luz por etapas',
    body: 'Compará los minutos sin luz. Al reconectar, muchos equipos arrancan juntos. La previsión incluye ese pico de hasta 15 minutos. Esperá a que baje antes de seguir.',
  },
  {
    icon: Truck,
    title: 'Despachá las cuadrillas',
    body: 'Una avería local necesita reparación. Elegí la zona afectada, enviá un equipo y esperá el aviso. Cuando termine, reconectá el sector desde su ficha.',
  },
  {
    icon: HeartPulse,
    title: 'Cuidá el agua y el hospital',
    body: 'Revisá las reservas y repartí las restricciones. Cada minuto al 50 % equivale a medio minuto de corte. Las decisiones por radio detienen el reloj hasta que respondas.',
  },
]
const keys = [
  ['H', 'Pista de Vero'],
  ['G', 'Misión'],
  ['E', 'Origen de la energía'],
  ['F', 'Familia'],
  ['V', 'Ver la cuadra'],
  ['C', 'Tránsito y señal'],
  ['Enter', 'Comenzar'],
  ['Espacio', 'Pausa o marcha'],
  ['1 · 2 · 4', 'Velocidad'],
  ['T', 'Teléfono'],
  ['U', 'Unifilar'],
  ['R', 'Radio'],
  ['L', 'Sectores'],
  ['M', 'Sonido'],
  ['Esc', 'Cerrar ventana'],
]
</script>
<template>
  <p class="bo-lead">
    Tu guardia va de {{ formatTime(story, 0) }} a {{ formatTime(story, story.duration) }}. Abastecé a la mayor
    cantidad de vecinos posible sin dejar siempre a oscuras al mismo barrio.
  </p>
  <div v-if="s.goal.value" class="bo-guide">
    <GraduationCap :size="19" />
    <div>
      <h3>Pedile una pista a Vero</h3>
      <p>
        Tocá su retrato o apretá H durante el turno. Desde el menú podés repetir la guía en el mapa o
        desactivar las sugerencias automáticas. La práctica de tres minutos es independiente.
      </p>
    </div>
  </div>
  <div v-for="step in instructions" :key="step.title" class="bo-guide">
    <component :is="step.icon" :size="19" />
    <div>
      <h3>{{ step.title }}</h3>
      <p>{{ step.body }}</p>
    </div>
  </div>
  <div class="bo-guide">
    <MapPin :size="19" />
    <div>
      <h3>Recorré el mapa</h3>
      <p>
        Arrastrá para moverte. Usá la rueda, los botones de zoom o dos dedos para acercarte. Tocá un sector
        para operarlo o una referencia para conocer el lugar.
      </p>
    </div>
  </div>
  <div v-if="game.family" class="bo-guide">
    <MessagesSquare :size="19" />
    <div>
      <h3>Hay un mensaje de casa</h3>
      <p>
        Tu familia vive en el Sur. En el teléfono podés contestar, avisar que se organicen o dar tu palabra.
        En una hora comprueban si volvió la luz. El vínculo familiar es independiente de la confianza pública.
        Tocá un sector y elegí Ver la cuadra para mirar desde la calle.
      </p>
    </div>
  </div>
  <div v-if="game.crisis" class="bo-guide">
    <Siren :size="19" />
    <div>
      <h3>Anticipá las demoras</h3>
      <p>
        Con un corte de 10 minutos fallan los semáforos. A los 35 se demoran los mensajes y a los 75 hay
        protestas. Desde Tránsito y señal podés abrir un corredor durante 45 minutos antes de enviar a los
        equipos. La luz plena normaliza la situación por etapas.
      </p>
    </div>
  </div>
  <div v-if="game.crews[0]?.team" class="bo-guide">
    <Truck :size="19" />
    <div>
      <h3>Elegí quién va</h3>
      <p>
        Compará los tiempos de los especialistas o usá el envío rápido. El apoyo de Don Cacho cubre una sola
        salida. Las horas extra aceleran la tarea pero cansan. En Cuadrillas, un descanso de 20 minutos
        recupera al equipo.
      </p>
    </div>
  </div>
  <div class="bo-guide">
    <Smartphone :size="19" />
    <div>
      <h3>Escuchá a los vecinos</h3>
      <p>
        En el teléfono tenés llamadas, noticias, radio y pronóstico. Una cuadra puede seguir apagada aunque el
        sector figure con luz. Mandá un equipo a verificar. Si hay daño puntual, se queda para repararlo.
      </p>
    </div>
  </div>
  <div v-if="city.id === 'tucuman'" class="bo-guide">
    <Newspaper :size="19" />
    <div>
      <h3>Tres miradas sobre la guardia</h3>
      <p>
        En Teléfono → Prensa compará las tapas de La Garcheta, el tucumeño y Sintexto Tucumán. En Entrevistas,
        tocá «¿Qué significan las siglas?» para conocer a las empresas. Seguí la llamada entre las tres y
        llevá sus versiones al ERSIESTA para que te dé un comprobante. También podés consultar el archivo
        real, tocar la ilustración para ir al sector y cambiar de diario al cierre.
      </p>
    </div>
  </div>
  <div class="bo-guide">
    <Radio :size="19" />
    <div>
      <h3>Tu palabra al aire</h3>
      <p>
        Una vez por turno podés prometer luz plena en una hora desde la ficha de un sector restringido. La
        confianza sube 8 puntos si cumplís y baja 8 si fallás.
      </p>
    </div>
  </div>
  <div class="bo-guide">
    <Network :size="19" />
    <div>
      <h3>Operación avanzada</h3>
      <p>
        Elegila en Campaña. Abrí el unifilar con U. Si una estación se calienta, transferí un sector o usá el
        generador. Tras un disparo, esperá que enfríe, rearmala y reconectá por etapas.
      </p>
    </div>
  </div>
  <div class="bo-guide">
    <FastForward :size="19" />
    <div>
      <h3>Adelantá la guardia</h3>
      <p>
        Con la red estable podés saltar hasta la próxima novedad. El reloj se detiene para que decidas. Revisá
        la radio para ver alertas y partes anteriores.
      </p>
    </div>
  </div>
  <div class="bo-guide">
    <Flag :size="19" />
    <div>
      <h3>Después de la misión</h3>
      <p>
        Revisá Misión para ver si apareció otro encargo. Las estrellas se guardan por dificultad y tipo de
        operación. En el menú podés exportar la campaña, y desde la portada también importarla.
      </p>
    </div>
  </div>
  <div class="bo-keys">
    <span v-for="key in keys" :key="key[0]"
      ><kbd>{{ key[0] }}</kbd> {{ key[1] }}</span
    >
  </div>
  <button class="gold bo-full" @click="emit('close')">Entendido <ArrowRight :size="17" /></button>
</template>
