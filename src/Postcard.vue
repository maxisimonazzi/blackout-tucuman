<script setup lang="ts">
import {computed,useId} from 'vue'

const props=defineProps<{chapter:number}>()
const prefix='postcard-'+useId()+'-'
const id=(name:string)=>prefix+name
const link=(name:string)=>'#'+id(name)
const paint=(name:string)=>'url('+link(name)+')'
const colors=[
  ['#da4621','#ff8b31','#ffe486','#25183b'],
  ['#0d375c','#226d91','#ffad75','#090f2c'],
  ['#172141','#525b9d','#7ae5d8','#060d23'],
  ['#111632','#1a506f','#ff9171','#060b23'],
  ['#171d45','#333875','#fb7553','#090e21'],
  ['#030921','#0f2b55','#4b88a5','#020414'],
]
const ink=computed(()=>colors[props.chapter]??colors[0])
// Contorno urbano fijo. Ningún dibujo depende del azar de la simulación.
const buildings=Array.from({length:42},(_,i)=>({
  x:i*11, y:Math.floor(12*Math.sin(i*21.7)+9*Math.cos(i*i*1.3)),
}))
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" class="blackout-postcard" viewBox="0 0 460 144"
    preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id('sky')" x2="0" y2="1">
        <stop :stop-color="ink[0]"/><stop offset=".46" :stop-color="ink[1]"/>
        <stop offset=".77" :stop-color="ink[2]"/><stop offset="1" :stop-color="ink[3]"/>
      </linearGradient>
      <radialGradient :id="id('gold')">
        <stop stop-color="#fff1ae"/><stop offset=".23" stop-color="#ffb33e" stop-opacity=".95"/>
        <stop offset="1" stop-color="#ff6612" stop-opacity="0"/>
      </radialGradient>
      <radialGradient :id="id('spark')">
        <stop stop-color="#fff"/><stop offset=".12" stop-color="#beffff" stop-opacity=".9"/>
        <stop offset="1" stop-color="#257aff" stop-opacity="0"/>
      </radialGradient>
      <pattern :id="id('print')" width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 0h.5v.5H0zM1 2a1 1 0 1 0 2 0 1 1 0 1 0-2 0" :fill="ink[3]"/>
      </pattern>
      <filter :id="id('paper')" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".76" numOctaves="3" seed="15" stitchTiles="stitch"/>
        <feColorMatrix type="matrix" values="2.8 0 0 0 -.9  2.8 0 0 0 -.9  2.8 0 0 0 -.9  0 0 0 0 1"/>
      </filter>
      <pattern :id="id('paperTile')" width="100" height="100" patternUnits="userSpaceOnUse">
        <rect width="100" height="100" :filter="paint('paper')"/>
      </pattern>
      <g :id="id('palm')" fill="currentColor">
        <path d="M-8 102Q2 45 -1 0L3 -1Q8 58 3 102Z"/>
        <path v-for="n in 8" :key="n" :transform="'rotate('+(n*34-156)+') scale('+(1+Math.sin(n)*.3)+' .9)'"
          d="M0 1Q-10 -35 -33 -32L-26 -31L-29 -29L-19 -28L-26 -26L-16 -25L-22 -22L-13 -21L-17 -18L-10 -18L-11 -13L-6 -12L-8 -8Z"/>
        <path d="M-2 1Q-23 -12 -24 20L-20 13V17L-16 9L-15 12L-9 6L-9 10Z M1 3Q16 -20 28 20L20 10L20 15L14 8L12 10L8 6L7 9Z"/>
      </g>
      <g :id="id('star')" fill="currentColor">
        <path d="M0 -9L1 -1L7 0L1 1L0 9L-1 1L-7 0L-1 -1Z"/>
      </g>
      <g :id="id('skyline')" fill="currentColor">
        <path v-for="(b,i) in buildings" :key="i" :transform="'translate('+b.x+' '+b.y+')'"
          d="M0 72V0H2V-2H3V-5H7V-1H11V0H12V72Z"/>
      </g>
    </defs>
    <rect width="460" height="144" :fill="paint('sky')"/>

    <!-- Plaza Independencia al sol de la siesta -->
    <g v-if="chapter===0">
      <circle cx="164" cy="78" r="146" :fill="paint('gold')"/>
      <path v-for="i in 15" :key="i" :transform="'translate(164 78) rotate('+(i*13-105)+')'"
        fill="#ffe06c" opacity=".2" d="M0 0L-9 -176H10Z"/>
      <circle cx="164" cy="78" r="57" fill="#fff4a1"/>
      <path fill="#fb6930" opacity=".6" d="M0 38L129 41L60 42ZM131 57L318 53L350 60ZM95 68L165 71L25 74Z"/>
      <path fill="#da5535" d="M0 90L58 78L74 80L123 61L129 63L137 61L147 67L171 76L185 74L216 85L239 79L315 90L306 140H0Z"/>
      <path fill="#962f43" d="M0 85L38 77L58 82L74 81L110 92L148 86L170 89L188 86L214 91L352 134H0Z"/>
      <use :href="link('skyline')" transform="translate(0 103) scale(1 .52)" color="#632a41"/>
      <path fill="none" stroke="#692139" stroke-width="1.6" d="M121 31q5 -1 7 3q2 -5 8 -5M142 23q3 -2 5 2q2 -4 6 -5M164 46q4 -2 6 2q3 -5 7 -4"/>
      <defs>
        <g :id="id('arcade')">
          <path fill="#ffc550" d="M0 0H22V39H0Z"/>
          <path fill="#5a203b" d="M2 39V12A9 9 0 0 1 20 12V39Z"/>
          <path fill="#af4144" d="M5 39V15Q5 6 16 7Q7 10 8 17V39Z"/>
          <path fill="none" stroke="#e0783f" d="M11 5V35M2 14H20M3 31H20"/>
          <path fill="#592340" d="M0 30H22V39H0Z"/>
          <path stroke="#ff9952" stroke-width="5" stroke-dasharray="1 2" d="M1 34H22"/>
          <path fill="#ffdb76" d="M-2 0H4V2H2V7H3V31H4V36H-2Z"/>
          <path fill="#c35440" d="M2 2H4V9H3V29H2Z"/>
        </g>
        <g :id="id('tower')">
          <path fill="#59203b" d="M-16 78V0L-14 -14L-9 -19H9L14 -14L16 0V78Z"/>
          <path fill="#ffb048" d="M-21 -2L-18 -5L-15 -17L-10 -21H11L-13 -15L-15 -6H-9L-7 -2ZM-13 5H14V42H-13Z"/>
          <path fill="#301733" d="M-17 4H17V7H-17ZM-9 33V19Q0 4 9 19V33H2V15H-2V33Z"/>
          <path fill="#db5b39" d="M-17 33H17V38H-17ZM-18 43H18V45H-18Z"/>
          <path d="M0 -28V-18" stroke="#462036" stroke-width="1.3"/>
          <circle cy="0" r="7" fill="#ffcd5b"/><circle r="4.5" fill="#812644"/>
        </g>
      </defs>
      <g transform="translate(305 5)">
        <path d="M-117 140V77H117V140Z" fill="#662340"/>
        <path d="M-118 67H118V108H-118Z" fill="#e9763a"/>
        <use v-for="n in 10" :key="n" :href="link('arcade')" :x="-132+22*n" y="70"/>
        <path d="M-116 70V64H-109V59H-108V62H109V59H111V65H116V70ZM-117 108H117L121 112H-118Z" fill="#ffe186"/>
        <path d="M-118 67H118M-116 114H116" stroke="#6c2137" stroke-width="2"/>
        <path d="M-90 60H90" stroke="#ffd778" stroke-width="5" stroke-dasharray="2 3"/>
        <path d="M-94 57H94" stroke="#fff4a2" stroke-width="1.2"/>
        <use :href="link('tower')" x="-102" y="67"/>
        <use :href="link('tower')" x="102" y="67"/>
        <path fill="#261a38" d="M-35 61L-34 44L-31 42Q-30 16 -7 13L-7 10L-3 8L0 0L3 8L7 10V13Q31 17 31 42L34 44L35 61Z"/>
        <path fill="#e46b3b" d="M-33 44L-30 41Q-31 19 -6 13Q-23 20 -22 42L-20 44ZM-17 43Q-18 20 -4 14Q-15 26 -13 43ZM-1 42V15Q3 25 3 42Z"/>
        <path fill="#fff383" d="M-33 44L-30 42Q-29 19 -8 14Q-26 21 -26 42ZM-36 44H34L37 46H-37Z"/>
        <path stroke="#ffa147" stroke-width="6" stroke-dasharray="2 6" d="M-31 51H32"/>
        <path fill="#8c3045" d="M-43 59H43L48 72V111H-48V72Z"/>
        <path fill="#ff9a3d" d="M-47 74L-42 67H-38L-31 59L-23 60L-19 55L0 48L19 55L23 60L31 59L38 67H42L47 74Z"/>
        <path d="M-40 70L-27 62L-23 65L-18 59L0 53L18 59L23 65L27 62L40 70Z" fill="#762b3e"/>
        <path fill="none" stroke="#ffdf78" stroke-width="2" d="M-43 70H43M-46 75H46M-25 62L0 50L25 62"/>
        <circle cy="62" r="6.5" fill="#ffce68"/><circle cy="62" r="4.8" fill="#672038"/>
        <path stroke="#ffd57b" d="M0 58V62L3 64"/>
        <use v-for="n in 3" :key="n" :href="link('arcade')" :x="-55+22*n" y="76"/>
        <path v-for="x in [-38,-32,32,38]" :key="x" :transform="'translate('+x+' 74)'" d="M-4 0H4V5H2V34H4V37H-4V34H-2V5H-4Z" fill="#ffd569"/>
        <path d="M-48 111H48L45 116H-45Z" fill="#ff9d45"/>
        <path d="M-44 105H44V115H-44Z" :fill="paint('print')" opacity=".42"/>
      </g>
      <g color="#461b39">
        <use :href="link('palm')" transform="translate(168 85) scale(.56)"/>
        <use :href="link('palm')" transform="translate(378 93) scale(.55)"/>
      </g>
      <path fill="#832341" d="M0 88Q25 74 48 90Q51 77 72 84Q88 86 89 98Q123 95 128 114Q136 101 154 106Q167 100 184 115L205 139H0ZM353 145Q361 111 382 118Q385 101 400 106Q407 78 421 84Q434 54 460 74V145Z"/>
      <path fill="#201632" d="M0 90Q16 78 29 90Q49 75 71 101Q90 96 103 119Q123 116 126 127Q153 110 169 123Q194 116 201 131L331 138Q351 108 380 130Q405 116 407 101Q426 78 442 84L460 58V144H0Z"/>
      <use :href="link('palm')" transform="translate(42 31) scale(1.5)" color="#201632"/>
      <use :href="link('palm')" transform="translate(441 59) scale(-1.1 1.1)" color="#201632"/>
      <path stroke="#21162d" fill="none" stroke-width="3" d="M116 144V82M106 87Q103 94 116 99Q129 94 126 87"/>
      <g v-for="(x,i) in [106,116,126]" :key="x" :transform="'translate('+x+' '+(i===1?78:83)+')'">
        <circle r="5.2" fill="#21162d"/><circle r="3.1" fill="#ffd477"/>
      </g>
    </g>


    <!-- Nochebuena en la vereda -->
    <g v-else-if="chapter===1">
      <path fill="#e99074" opacity=".5" d="M74 82L229 75L180 71L119 72ZM343 41L240 56L348 49Z"/>
      <circle cx="136" cy="66" r="52" :fill="paint('gold')"/>
      <circle cx="136" cy="66" r="13" fill="#ffeaaf"/>
      <path fill="#78355f" d="M0 95L123 80L153 85L191 75L220 78L278 67L348 82L460 88V144H0Z"/>
      <use :href="link('skyline')" transform="translate(0 96) scale(1 .62)" color="#2e2b50"/>
      <path d="M0 101H460V144H0Z" fill="#192242"/>
      <path d="M19 124L224 108L77 134L238 125L205 144H0Z" fill="#b8494d"/>
      <use :href="link('palm')" transform="translate(99 73) scale(.43)" color="#09112c"/>
      <path fill="#a33d39" d="M374 26L340 45V54L298 65V122H460V0H374Z"/>
      <path fill="#e66a3d" d="M328 29L440 4V144L324 121Z"/>
      <path fill="#fdb451" d="M327 40L438 20V28L327 46ZM308 65L378 56V60L308 68Z"/>
      <path fill="#322245" d="M313 39L318 25L460 -11V21L329 39ZM337 77L364 75V109H337ZM381 49L418 44V135H381Z"/>
      <path fill="#ffbf54" d="M339 79L347 78V103H339ZM351 78L361 77V104H351ZM386 56L413 52V70H386ZM386 74H397V133H386ZM400 74H413V134H400Z"/>
      <path fill="#fff093" d="M339 79L347 78L339 96ZM386 56L413 52L386 66ZM386 74H397L386 113Z"/>
      <path fill="#2c2443" d="M0 25L78 55V118L0 141ZM78 70L105 79V114L77 119Z"/>
      <path fill="#ff9648" d="M14 66L65 78V103L14 106ZM81 86L98 89V101H81Z"/>
      <path stroke="#282043" stroke-width="4" d="M24 68V112M40 65V107M55 69V108M0 82L71 90"/>
      <path fill="#080f2b" d="M0 0H121L100 11L85 8L72 20L67 18L62 25L52 25L39 32L23 30L34 68L19 58L28 144H0ZM460 0H403L392 19L402 27L393 48L405 55L427 46L438 105L425 144H460ZM430 38L380 30L364 19L395 30L444 26Z"/>
      <path fill="#141934" d="M244 9L261 0H384L362 22L348 19L338 28L306 15L283 21L262 10Z"/>
      <g v-for="(start,i) in [-8,-32]" :key="start" :transform="'translate(0 '+start+')'">
        <path :d="i?'M75 0Q170 109 336 12':'M-10 4Q217 106 468 10'" fill="none" stroke="#0a1026" stroke-width="1.8"/>
        <g v-for="j in (i?12:21)" :key="j" :transform="i
          ?'translate('+(76+20*j)+' '+(7+16*j-1.2*j*j)+')'
          :'translate('+(22*j-8)+' '+(7+9.3*j-.426*j*j)+')'">
          <circle cy="4" :r="j%2?15:12" :fill="paint('gold')" opacity=".87"/>
          <path d="M0 -2V3" stroke="#1a1428" stroke-width="2"/>
          <ellipse cy="5" rx="2.5" ry="3.4" :fill="j%3?'#fff6ba':'#ff8b33'"/>
        </g>
      </g>
      <g transform="translate(384 86)">
        <path fill="#0d1731" d="M0 -40L15 -8L10 -10L22 12L15 11L33 41H-31L-17 11L-23 12L-10 -11L-14 -9Z"/>
        <path fill="#125453" d="M0 -37L-3 -11L-11 -10L-5 -7L-11 8L-17 10L-7 13L-18 34L-28 37L-15 10L-21 11L-8 -11L-12 -9Z"/>
        <path fill="none" stroke="#ff6f42" stroke-width="2.5" d="M-9 -13L10 -6M12 -1L-15 9M-13 13L21 26"/>
        <circle cy="-41" r="23" :fill="paint('gold')"/>
        <use :href="link('star')" y="-41" color="#fff4a1"/>
        <circle v-for="i in 19" :key="i" :cx="Math.sin(i*3.5)*i*1.25" :cy="-24+3*i" :r="i%2?2.3:1.5" :fill="i%3?'#ffd666':'#dd3f30'"/>
        <path fill="#ee4334" d="M3 28H20V45H3ZM-25 35H-6V47H-25Z"/>
        <path stroke="#ffd573" stroke-width="3" d="M11 28V46M-18 35V47"/>
      </g>
      <!-- Sillas de caño y mantel a cuadros -->
      <path v-for="(x,i) in [92,151,235,295]" :key="i" :transform="'translate('+x+' 106) rotate('+(i*5-8)+')'"
        d="M-17 23V-12Q-17 -18 -9 -18H11Q16 -18 16 -12V24M-16 -12H16M-16 -7H16M-16 -2H16" fill="none" stroke="#09142d" stroke-width="3.5"/>
      <path d="M101 103H301L430 144H25Z" fill="#ffbc78"/>
      <path stroke="#cb2c39" stroke-width="6" opacity=".8" d="M94 109H319M70 120H355M50 133H392M126 104L89 146M159 104L136 146M187 104L180 146M220 104L230 146M250 104L283 146M281 104L340 146"/>
      <path d="M25 144L57 127L374 126L430 144Z" fill="#af203d" opacity=".65"/>
      <g v-for="(x,i) in [76,207,331]" :key="i" :transform="'translate('+x+' '+(i===1?112:126)+')'">
        <ellipse rx="21" ry="3.5" fill="#412345"/>
        <ellipse cy="-2" rx="19" ry="3" fill="#fff4be"/>
        <path fill="#f38537" d="M-14 -3Q-9 -16 -3 -5Q2 -16 9 -5L14 -3Z"/>
      </g>
      <g v-for="(x,i) in [116,187,284,302]" :key="x" :transform="'translate('+x+' '+(i%2?113:126)+')'">
        <path fill="none" stroke="#fff3bd" stroke-width="1.6" d="M-5 0H5M0 0V-9Q-6 -11 -6 -22H6Q6 -11 0 -9Z"/>
        <path d="M-5 -17H5Q0 -3 -5 -17" fill="#ae2533"/>
      </g>
      <g transform="translate(147 117)">
        <path fill="#073138" d="M-8 0V-28L-3 -34V-48H3V-34L8 -28V0Z"/>
        <path d="M-3 -49H3L4 -37H-4Z" fill="#f55431"/>
        <path fill="#ffca60" d="M-8 -24H8V-7H-8ZM-4 -47H4V-43H-4Z"/>
        <path fill="#f37436" d="M0 -22L5 -16L0 -11L-5 -16Z"/>
      </g>
      <ellipse cx="250" cy="120" rx="26" ry="4" fill="#ffedab"/>
      <path fill="#a2422c" d="M231 119L229 105Q226 89 244 91Q259 81 268 104L266 119Z"/>
      <path fill="#ffedbf" d="M229 104Q224 94 237 90Q244 83 250 89Q265 85 268 103L260 99L252 106L241 98L236 107Z"/>
      <path stroke="#e22534" stroke-width="4" stroke-dasharray="4 3" d="M235 97L252 94L263 100"/>
      <path d="M0 130L41 124L80 144H0ZM460 122L429 122L404 144H460Z" fill="#090f29"/>
    </g>

    <!-- Tormenta sobre San Javier -->
    <g v-else-if="chapter===2">
      <defs>
        <pattern :id="id('rain')" width="63" height="34" patternUnits="userSpaceOnUse">
          <path d="M23 0L12 19M8 13L4 20M26 18L21 27M41 8L28 30M55 2L52 8M58 20L50 34" stroke="#c5feff" stroke-width=".7"/>
        </pattern>
      </defs>
      <ellipse cx="165" cy="69" rx="180" ry="118" :fill="paint('spark')"/>
      <path fill="#32336a" d="M0 76L45 58L61 56L93 42L117 41L143 31L181 34L214 26L206 33L230 32L241 38L260 40L267 48L307 35L369 29L461 49V0H0Z"/>
      <path fill="#121c44" d="M0 44L43 39L70 23L111 18L120 9L165 11L182 4L212 11L230 8L263 25L305 28L356 23L348 31L397 46L428 43L460 57V0H0Z"/>
      <path fill="#929ee2" d="M0 64L67 49L112 47L76 53ZM240 60L283 40L342 37L285 44ZM129 38L161 24L217 25L178 30Z"/>
      <rect width="460" height="120" :fill="paint('rain')" opacity=".39"/>
      <path fill="#53629d" d="M0 119L83 77L95 80L112 74L155 90L187 70L209 69L247 49L278 61L294 60L335 74L372 52L391 51L428 38L460 61V144H0Z"/>
      <path fill="#89dbdf" d="M193 81L247 49L278 61L242 54L210 78L221 64ZM389 65L429 38L403 61L410 47Z"/>
      <path d="M194 -5L156 25L177 21L143 59L154 57L116 102L147 62L136 65L163 28L145 31Z" fill="#fbffff"/>
      <path fill="none" stroke="#b9ffff" stroke-width="1.5" d="M153 30L124 35L117 45L105 47L87 65M147 53L169 46L165 52L185 48L192 56L224 51M145 69L158 66L167 61L161 72L180 70"/>
      <path fill="#234875" d="M0 95L38 79L73 84L96 74L124 91L173 79L192 81L231 69L286 87L301 81L350 90L418 65L460 77V144H0Z"/>
      <path fill="#0f3157" d="M0 116L64 97L98 99L157 89L166 93L205 83L217 87L266 67L277 69L294 59L310 59L319 62L340 61L354 72L377 74L386 84L400 80L460 97V144H0Z"/>
      <path fill="#1d737e" d="M154 117L253 73L266 67L232 91L258 77L230 96L281 74L294 59L310 59L301 66L282 76L240 110L260 85ZM317 65L339 61L355 73L338 68L326 76L338 66Z"/>
      <path fill="#0a1e40" d="M0 117L104 107L128 112L194 99L184 111L228 96L209 111L280 91L298 79L308 82L336 68L389 95L406 86L431 90L460 83V144H0Z"/>
      <path d="M171 118L264 77L299 65H312L343 74L389 99L354 112H177Z" :fill="paint('print')" opacity=".55"/>
      <g transform="translate(303 58)">
        <circle cy="-9" r="34" :fill="paint('spark')"/>
        <path fill="#baf9f2" d="M-9 3V-2H-5L-3 -22L-9 -25L-15 -23L-16 -26L-9 -29L-2 -27Q-6 -33 -1 -34Q4 -34 2 -27L8 -28L11 -36L13 -37L14 -31L13 -22L5 -19L7 -3L10 -2V3Z"/>
        <path fill="#30597d" d="M-2 -3L2 -20L2 -10L5 -20L7 -4L10 -2V3H-7V0ZM-1 -5L-3 -4L-1 -19Z"/>
      </g>
      <path d="M0 82L26 87L41 101L62 97L113 116L196 120L253 111L288 119L343 98L364 100L391 88L430 98L460 85V144H0Z" fill="#050e2b"/>
      <g fill="none" stroke-linecap="round">
        <path d="M70 110L102 116L124 119L163 121L196 119L237 114L257 114L284 120L342 102L372 103L398 97" stroke="#ffd698" stroke-width="2.7" stroke-dasharray="1 8 .5 5 .5 13"/>
        <path d="M85 118L158 127L224 122L256 120L318 115L393 103" stroke="#f1853a" stroke-width="2.3" stroke-dasharray="3 4 1 5 2 10"/>
      </g>
      <path d="M0 119L81 125L120 144H0ZM460 110L390 114L286 144H460Z" fill="#050b1c"/>
      <use :href="link('palm')" transform="translate(36 75) skewX(-18) scale(.99 .9)" color="#030c20"/>
      <path stroke="#040a20" fill="none" stroke-width="3.3" d="M397 145L420 43M399 47L436 56M406 56L429 61"/>
      <path stroke="#040a20" fill="none" d="M461 42Q401 101 289 73M465 45Q412 113 296 86M450 53L401 103L389 145"/>
      <rect width="460" height="144" :fill="paint('rain')" opacity=".33" transform="translate(13 0)"/>
      <path d="M110 13L85 56M114 13L100 37M233 64L206 110M170 0L146 41M372 7L339 62M390 56L357 114M315 103L281 162M137 101L109 149M450 69L423 120M208 8L198 26" stroke="#e8ffff" opacity=".64"/>
    </g>

    <!-- El clásico -->
    <g v-else-if="chapter===3">
      <defs>
        <g :id="id('mast')">
          <path d="M-7 63L-5 0H5L7 63M-6 12L6 25L-6 38L6 51M6 12L-6 25L6 38L-6 51" stroke="#0a1430" stroke-width="2"/>
          <ellipse rx="57" ry="52" :fill="paint('spark')"/>
          <rect x="-22" y="-9" width="44" height="18" fill="#5da9cd"/>
          <path v-for="n in 3" :key="n" d="M-21 0H22" :transform="'translate(0 '+(n*6-12)+')'" stroke="#fffde5" stroke-width="5" stroke-dasharray="5 1"/>
          <use :href="link('star')" x="-9" color="#fff"/>
        </g>
        <pattern :id="id('fans')" width="37" height="15" patternUnits="userSpaceOnUse">
          <path stroke-width="2" stroke="#fff0c9" d="M0 3H36M3 9H36M7 13H36" stroke-dasharray="2 4 1 3 1 2"/>
          <path stroke-width="1.8" stroke="#0c1435" d="M3 2H36M6 8H36M1 12H36" stroke-dasharray="3 1 2 4 1 5"/>
        </pattern>
        <g :id="id('grandstand')">
          <path d="M-4 23Q87 62 231 56V97H0Z" fill="currentColor"/>
          <path d="M-4 23Q87 62 231 56V97H0Z" :fill="paint('fans')"/>
          <path d="M0 38Q116 72 231 67M0 64Q116 86 231 81" fill="none" stroke="#151a39" stroke-width="4"/>
          <path d="M0 29Q108 62 232 58M0 47Q90 71 231 72" fill="none" stroke="#fff8d3" stroke-width="2"/>
          <path d="M135 56L104 91M175 58L159 91M209 58L202 91" stroke="currentColor" stroke-width="6"/>
        </g>
        <g :id="id('supporter')" fill="#03081a">
          <path d="M-17 6L-16 -12L-26 -26L-35 -49L-37 -58L-35 -65L-30 -59L-27 -60L-29 -52L-20 -35L-9 -24L8 -23L24 -36L29 -53L28 -59L34 -63L36 -58L35 -51L31 -30L15 -11L18 6Z"/>
          <circle cy="-29" r="9"/>
        </g>
      </defs>
      <path fill="#ff8356" opacity=".35" d="M121 47L298 35L217 49L251 49L210 66ZM276 21L423 18L341 25Z"/>
      <use :href="link('skyline')" transform="translate(0 72) scale(1 .8)" color="#132142"/>
      <path d="M98 26L146 23L315 127H197ZM361 28L319 23L108 133H260Z" fill="#abecff" opacity=".2"/>
      <use :href="link('mast')" transform="translate(129 23) rotate(-6)"/>
      <use :href="link('mast')" transform="translate(333 23) rotate(6)"/>
      <path d="M196 51H264L269 66H191Z" fill="#141124"/>
      <path stroke="#fff0ca" stroke-width="2" stroke-dasharray="2 3" d="M200 54H260"/>
      <use :href="link('grandstand')" color="#419dcf"/>
      <use :href="link('grandstand')" transform="translate(460 0) scale(-1 1)" color="#d13243"/>
      <path d="M0 102Q230 83 460 102V144H0Z" fill="#2da176"/>
      <path d="M172 93H191L160 144H94ZM230 92H253L281 144H230ZM305 95L337 98L460 138V144H397Z" fill="#61bd7b"/>
      <path d="M81 112L130 96H334L384 112M230 96V144M186 108H273M115 101H143L126 116H79M348 101H320L337 116H381" stroke="#c4f9b5" fill="none"/>
      <ellipse cx="230" cy="108" rx="36" ry="7" fill="none" stroke="#deffcf"/>
      <path stroke="#131d30" stroke-linecap="round" stroke-width="3" d="M198 102h1M255 104h1M294 100h1M170 112h1M235 108h1"/>
      <path fill="#0b1026" d="M0 89L72 103L93 115L124 120L161 132L196 127L221 134L246 130L286 132L301 123L348 121L391 103L460 88V144H0Z"/>
      <g v-for="i in 2" :key="i" :transform="i===1?'':'translate(460 3) scale(-1 1)'">
        <path d="M69 111L76 97H109L102 112M76 97V110M109 97V109" stroke="#fffeda" fill="none" stroke-width="1.6"/>
        <path d="M74 106H105M76 101H108M81 98L77 109M87 98L83 109M93 98L89 109M99 98L95 109M105 98L101 109" fill="none" stroke="#fffeda" opacity=".72"/>
        <circle v-for="n in 9" :key="n" :cx="n*26-14" :cy="103+n*3.8+Math.cos(n)*3" r="9.6" fill="#111634"/>
        <path d="M36 16L81 144M142 70L187 144" stroke="#03071c" stroke-width="3"/>
        <path fill="#fffada" d="M37 18C72 -3 73 39 111 28L128 70C82 82 90 41 53 62Z"/>
        <path :fill="i===1?'#45b8eb':'#ee2138'" d="M37 18C72 -3 73 39 111 28L117 42C77 53 77 12 42 33ZM48 47C85 26 81 67 123 56L128 70C82 82 90 41 53 62Z"/>
        <path :fill="paint('print')" opacity=".55" d="M49 12L63 13L85 59L71 57ZM85 24L93 30L105 69L98 67Z"/>
        <path fill="#f3f0dc" d="M143 70L171 67L197 77V102L164 93Z"/>
        <path :fill="i===1?'#62b6e6':'#da2441'" d="M143 70L171 67L197 77V86L171 78L150 78ZM156 84L169 84L197 93V102L164 93Z"/>
        <use :href="link('supporter')" transform="translate(49 144) scale(.91 1.14)"/>
        <use :href="link('supporter')" transform="translate(120 147) rotate(-12) scale(.92)"/>
        <use :href="link('supporter')" transform="translate(187 151) rotate(13) scale(.62)"/>
        <path d="M35 122Q49 118 61 122L65 145H32ZM111 129L119 126L132 144H116Z" :fill="i===1?'#54ade6':'#d9283f'"/>
        <path d="M42 120V144H48V120ZM54 120L56 145H61L59 121Z" fill="#ffe8c5"/>
        <circle v-for="n in 7" :key="n" :cx="n*33-14" :cy="120+n*5+Math.sin(n*2)*4" r="13" fill="#03081a"/>
        <path :stroke="i===1?'#70d5ff':'#fc492a'" stroke-width="2" d="M152 27L156 23M169 39L173 43M100 81L101 87M204 35L202 31M217 47V41M57 7L60 4M183 54L188 52"/>
      </g>
    </g>

    <!-- Luces de los móviles en la madrugada -->
    <g v-else-if="chapter===4">
      <defs>
        <linearGradient :id="id('asphalt')" x2="0" y2="1">
          <stop stop-color="#ca5470"/><stop offset=".24" stop-color="#383769"/><stop offset="1" stop-color="#080f27"/>
        </linearGradient>
        <g :id="id('block')">
          <path fill="#141535" d="M0 0H71V14H92V48H107V29H125V66H144V53H167V77H190V98L0 144Z"/>
          <path fill="#262347" d="M75 35L109 48V120L75 127ZM144 53L165 66V98L144 105Z"/>
          <path fill="#100e29" d="M0 34L52 21L81 37V129L0 144ZM92 57L135 68V108L92 121Z"/>
          <path fill="#595592" d="M0 34L52 21L81 37L77 37L51 24L0 37ZM81 48L138 66V69L92 60Z"/>
          <path fill="#702440" d="M0 83L70 78V119L0 134ZM98 78L126 80V107L98 115Z"/>
          <path fill="#ff823f" d="M12 86L35 84V117L12 122ZM39 84H60V113L39 116ZM100 80L112 81V107L100 109ZM116 82H122V105L116 107Z"/>
          <path fill="#110b26" d="M0 65L76 68L86 82L0 85ZM16 114L39 108L57 111L75 104V121L9 144Z"/>
          <path d="M0 84L82 81M6 120L67 111M86 79L128 81" stroke="#ffbd58" stroke-width="2.5"/>
          <path d="M14 42L43 35V58L14 61ZM57 40L71 46V63L57 60ZM113 40H119V50H113ZM147 62H154V73H147ZM163 76H168V82H163Z" fill="#5a5487"/>
          <path d="M12 22L51 14M145 58V47H157V57" fill="none" stroke="#0a0d27" stroke-width="3"/>
        </g>
        <g :id="id('pole')">
          <path d="M0 68L-2 -27M-13 -19H12M-13 -12H12M-1 2L12 -8H32" fill="none" stroke="#080c26" stroke-width="2.7"/>
          <circle cx="30" cy="-6" r="27" :fill="paint('gold')"/>
          <ellipse cx="30" cy="-6" rx="6" ry="1.8" fill="#fff4a9"/>
          <path fill="#ffc457" opacity=".25" d="M25 -4L11 47H63L34 -4Z"/>
        </g>
        <g :id="id('truck')">
          <path fill="#030816" d="M-4 40L122 40V49L88 56H20Z"/>
          <path fill="#477eb1" d="M-2 18L15 14L31 -8L80 -8L97 4L98 15L119 19L122 43L91 50H4Z"/>
          <path fill="#bbf7ff" d="M1 18L17 14L33 -8L74 -8L58 17L114 24L73 28L0 25ZM73 39L108 36V39L74 45Z"/>
          <path fill="#091534" d="M19 14L33 -5L63 -5L57 14ZM61 14L68 -4L80 -4L88 13ZM5 29L66 30L62 42H8Z"/>
          <path fill="#2d3a5b" d="M22 12L34 -5H53L44 4L38 2Q32 5 34 11ZM69 9L70 -4H78L82 9Z"/>
          <path d="M22 33H45M24 36H43M28 40H40" stroke="#5e8ba8" stroke-width="2"/>
          <path fill="#04091c" d="M-3 41H73V48L-4 47ZM65 20V16L74 14H79L78 20Z"/>
          <path fill="#ffaa45" d="M72 25L120 29V33L72 30Z"/>
          <path d="M96 15L96 -6H113V18" fill="none" stroke="#0b1639" stroke-width="3"/>
          <path d="M82 -8L126 -4M83 -3L126 1" stroke="#ffb04b" stroke-width="2.2"/>
          <path d="M84 -5L125 -1" stroke="#ffb04b" stroke-width="5" stroke-dasharray="2 6"/>
          <path d="M90 18V41M61 15L62 23H70V45" stroke="#22416e" stroke-width="1.3" fill="none"/>
          <path d="M79 22H85" stroke="#081638" stroke-width="1.5"/>
          <path d="M41 -9L43 -14H75V-8Z" fill="#050d27"/>
          <path d="M44 -11H55M63 -11H74" stroke="#cafff9" stroke-width="4.5"/>
          <ellipse cx="54" cy="-12" rx="59" ry="30" :fill="paint('spark')"/>
          <path d="M13 -11H108" stroke="#dbffff" stroke-width=".8"/>
          <g v-for="x in [82,111]" :key="x">
            <ellipse :cx="x" cy="46" rx="7" ry="10" fill="#03091c"/>
            <ellipse :cx="x+2" cy="46" rx="3" ry="6" fill="#394469"/>
          </g>
          <g v-for="x in [13,55]" :key="x">
            <ellipse :cx="x" cy="33" rx="32" ry="25" :fill="paint('gold')"/>
            <rect :x="x-8" y="30" width="16" height="6" rx="1.5" fill="#fffbe2"/>
            <use :href="link('star')" :x="x" y="33" color="#fff"/>
          </g>
        </g>
      </defs>
      <use :href="link('skyline')" transform="translate(0 87) scale(1 .84)" color="#383866"/>
      <rect y="96" width="460" height="48" :fill="paint('asphalt')"/>
      <use :href="link('block')"/>
      <use :href="link('block')" transform="translate(460 -5) scale(-1 1.06)"/>
      <path d="M189 97L29 145H74L193 98ZM207 98L103 145H147L212 98ZM232 99L242 145H286L238 99Z" fill="#fe8457" opacity=".62"/>
      <path d="M210 97L170 144H197L226 96ZM260 100L270 143H398L363 106Z" fill="#4688dd"/>
      <path d="M257 94L212 144H323L299 111ZM150 96L1 141L53 124Z" fill="#f9c364" opacity=".5"/>
      <path d="M2 16Q126 61 227 53Q295 70 479 1M7 19Q169 90 345 27Q413 65 486 19M24 -3Q119 48 211 52M341 26Q204 94 90 19M341 36L231 86" fill="none" stroke="#080e29" stroke-width="1.3"/>
      <use :href="link('pole')" transform="translate(80 40) scale(1.34)"/>
      <use :href="link('pole')" transform="translate(145 65) scale(.72)"/>
      <use :href="link('pole')" transform="translate(176 75) scale(.46)"/>
      <use :href="link('pole')" transform="translate(376 27) scale(-1.65 1.65)"/>
      <path d="M90 108L0 140H21L113 106ZM146 100L69 143H89L162 99Z" fill="#ffb33e" opacity=".6"/>
      <use :href="link('truck')" transform="translate(164 82) scale(.46)"/>
      <use :href="link('truck')" transform="translate(257 57) scale(1.15)"/>
      <path d="M269 105L231 144H249L278 104ZM313 116L311 144H337L325 117ZM189 106L147 144H160L194 106Z" fill="#ffd88b"/>
      <g v-for="n in 60" :key="n" :transform="'translate('+((n*137.7)%460)+' '+(106+Math.abs(Math.sin(n*56))*38)+')'">
        <path :d="'M0 0h'+(16+Math.cos(n)*16)" :stroke="n%4===0?'#ffc68c':'#0d1538'" :stroke-width="n%3===0?1:2" opacity=".7"/>
      </g>
      <path d="M115 142H172M233 139H262M307 131H330M131 122H158M271 121H295M346 140H408" stroke="#ffefbf" stroke-width="1.7"/>
    </g>

    <!-- La primera ventana -->
    <g v-else>
      <g fill="#b8ffff">
        <circle v-for="i in 72" :key="i" :cx="(i*i*18.51)%460" :cy="(i*23.6)%78" :r="i%7===0?.9:.48" :opacity="i%3?.8:.4"/>
        <use :href="link('star')" transform="translate(209 18) scale(.48)" color="#f5fffd"/>
        <use :href="link('star')" transform="translate(39 43) scale(.42)" color="#f5fffd"/>
        <use :href="link('star')" transform="translate(276 44) scale(.42)" color="#f5fffd"/>
      </g>
      <circle cx="127" cy="39" r="47" :fill="paint('spark')" opacity=".55"/>
      <path d="M133 26A15 15 0 1 0 141 49A17 17 0 0 1 133 26" fill="#d4f6ef"/>
      <path fill="#6294ad" opacity=".42" d="M34 67L153 47L125 55L191 50L163 59L83 62ZM196 74L229 57L296 51L245 64Z"/>
      <path fill="#235275" d="M0 87L44 78L87 88L138 72L148 73L187 59L222 73L247 76L278 68L309 73L350 94L460 72V144H0Z"/>
      <path fill="#14345c" d="M0 94L56 84L123 98L164 81L192 84L216 78L271 86L350 74V144H0Z"/>
      <use :href="link('skyline')" transform="translate(-1 106) scale(1 .78)" color="#0c213f"/>
      <use :href="link('skyline')" transform="translate(-12 127) scale(1.7 1.42)" color="#050f25"/>
      <path d="M25 80L103 112M156 115L291 98" stroke="#518498" stroke-dasharray="1 5" opacity=".7"/>
      <path fill="#020411" d="M0 57H44V75H59V93H72V112H103V127H134V144H0ZM144 145V133H191V124H227V115H254V91H311V145Z"/>
      <path fill="#070c22" d="M274 144V48L346 28L445 44V144Z"/>
      <path fill="#020412" d="M344 144V28L462 39V144Z"/>
      <path d="M267 51L350 27L460 38L459 42L346 31L268 55Z" fill="#020411"/>
      <path d="M275 60L345 41V35L275 55Z" fill="#19355b"/>
      <path d="M273 83L347 72M273 116L347 108" stroke="#152548" stroke-width="3"/>
      <path d="M289 99V89L310 84V105L289 109ZM320 82L339 80V102L320 104ZM279 72V63L291 61V76L279 79ZM301 59L312 56V71L301 75ZM320 54L338 49V66L320 71Z" fill="#030816"/>
      <path fill="#030415" d="M308 42V21Q319 14 338 18V31ZM355 34V20H388V35ZM391 36V9Q401 2 421 5V40Z"/>
      <g stroke="#040518" stroke-width="1.5" fill="none">
        <path d="M363 34V4M352 8L374 4M352 14L374 10M316 40V12M308 13L327 11M44 104V34M32 38H53M32 44H53M32 50H53M63 109V61M53 66H75M53 70H75"/>
        <path d="M36 67Q190 119 308 41M48 77Q181 130 283 77M-1 51Q65 90 111 85"/>
      </g>
      <g v-for="y in [50,84,118]" :key="y" :transform="'translate(0 '+y+')'">
        <path fill="#0b1225" d="M352 0L375 2V23L352 21ZM387 4L413 6V27L387 25ZM426 8L451 10V31L426 29Z"/>
        <path stroke="#030416" stroke-width="2" d="M364 0V24M399 3V28M438 7V31"/>
      </g>
      <ellipse cx="365" cy="64" rx="94" ry="68" :fill="paint('gold')" opacity=".58" style="mix-blend-mode:screen"/>
      <path fill="#ffb032" d="M350 48L377 50V75L350 73Z"/>
      <path fill="#fff9b6" d="M352 50L375 52V73L352 71Z"/>
      <path fill="#c64d19" d="M352 49L359 50L355 65L357 72L351 72ZM375 52L370 50L373 66L371 73L376 73Z"/>
      <path fill="#23131c" d="M360 72V68Q360 65 364 65V63Q362 62 363 58Q365 56 367 58L368 61L367 65L370 68V73Z"/>
      <path d="M350 73L378 76" stroke="#ff7423" stroke-width="2"/>
      <path d="M372 112L349 117L314 145H459L421 126L401 128Z" fill="#010412"/>
    </g>

    <rect width="460" height="144" :fill="paint('paperTile')" opacity=".24" style="mix-blend-mode:soft-light"/>
  </svg>
</template>

<style scoped>
.blackout-postcard { display:block; width:100%; height:auto; isolation:isolate; overflow:hidden; }
</style>
