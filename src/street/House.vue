<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
import People from './People.vue'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>

<template>
  <g>
    <path fill="var(--st-shadow)" d="M0 316V214L99 207L254 229V348H0ZM777 310V150H920V360H777Z"/>
    <path fill="var(--st-plaster)" d="M0 182L204 228V344H0Z"/>
    <path fill="var(--st-paint)" d="M0 176L204 225V233L0 190Z"/>
    <path fill="var(--st-glass)" d="M0 219L95 233V320H0ZM115 242L159 247V331H115Z"/>
    <path class="st-bulb st-b" d="M8 224L92 237V284L8 280ZM119 247L136 250V278H119ZM140 251L156 253V280H140Z"/>
    <path stroke="var(--st-dark)" stroke-width="3.5" d="M14 215V291M30 221V292M46 226V295M62 228V297M78 229V300"/>
    <path d="M0 337H920V460H0Z" fill="var(--st-walk)"/>
    <path d="M200 338L317 273H786L888 384H205Z" fill="var(--st-plaster)"/>
    <path d="M0 334L322 354L296 387L0 401ZM920 339L702 361L817 404H920Z" fill="var(--st-shadow)"/>
    <path d="M0 406L920 394V460H0Z" fill="var(--st-road)"/>
    <path d="M0 404L920 392V400L0 411Z" fill="var(--st-paint)"/>
    <path d="M0 381L920 379M20 394L210 325M151 393L316 328M301 398L378 334M416 398L446 339M542 397L537 341M661 391L603 331M783 394L666 335M868 399L749 340"
      fill="none" stroke="var(--st-dark)" opacity=".34" stroke-width="2"/>
    <use :href="ink.ref('palm')" transform="translate(788 87) scale(.96 1.5)" color="var(--st-leaf)"/>
    <use :href="ink.ref('palm')" transform="translate(159 176) scale(.58 .9)" color="var(--st-midleaf)"/>
    <g fill="var(--st-dark)">
      <path d="M664 141V56H746V135ZM680 65V38H727V83Z"/>
      <path d="M532 130V15M508 28L560 17M508 35L560 25M525 14V34M549 9V27" stroke="var(--st-dark)" stroke-width="3"/>
    </g>
    <!-- Frente con galería, tanque, chapa y postigos de madera -->
    <path fill="var(--st-paint)" d="M222 159L619 99L829 123V354L219 340Z"/>
    <path fill="var(--st-plaster)" d="M216 154L621 98V344H215Z"/>
    <path :fill="ink.paint('masonry')" opacity=".4" d="M229 176L605 151V329H230Z"/>
    <path fill="var(--st-shadow)" d="M198 154L625 88L838 115V128L625 106L207 167Z"/>
    <path d="M306 121L560 77L609 83L614 90L295 143Z" fill="var(--st-hot)"/>
    <path d="M405 109L402 129M427 105L425 126M449 100L449 123M473 97L473 120M493 93L495 118M514 89L517 114M540 83L543 108" stroke="#502342" stroke-width="6"/>
    <path fill="var(--st-wall)" d="M183 177L586 124L653 128L810 140L850 168L608 166L178 193Z"/>
    <path d="M180 179L605 124L815 139" stroke="var(--st-paint)" stroke-width="6" fill="none"/>
    <path d="M174 191L605 162L853 167V178L611 175L176 205Z" fill="var(--st-bark)"/>
    <path d="M222 202L820 176L796 207L250 242Z" fill="var(--st-dark)" opacity=".54"/>
    <g v-for="(x,n) in [255,663]" :key="x" :transform="'translate('+x+' '+(n?209:229)+')'">
      <path d="M-7 -6H123V92H-7Z" fill="var(--st-shadow)"/>
      <path class="st-bulb" :class="n===1?'st-b':''" d="M1 1H115V86H1Z"/>
      <path d="M1 1H45L28 37L33 81H1ZM116 1H81L95 37L90 81H116Z" fill="#8a3441"/>
      <path d="M0 22H117M57 0V89M19 -3V91M39 -3V91M75 -3V91M96 -3V91" stroke="var(--st-dark)" stroke-width="4"/>
      <path fill="#17535a" d="M-26 -3L-7 -6V91L-26 86ZM121 -7L141 -2V95L121 92Z"/>
      <path stroke="#0e3140" stroke-width="13" stroke-dasharray="2 4" d="M-17 3V82M130 4V88"/>
    </g>
    <path d="M420 355V201H607V356Z" fill="#121831"/>
    <path class="st-bulb st-c" d="M446 350V215H594V351Z"/>
    <path d="M448 350V224L490 231V350Z" fill="#883746"/>
    <path d="M474 346H600V310H480Z" fill="#623049"/>
    <path d="M498 230H585V289H498Z" fill="#10152d"/>
    <path v-if="s.special==='match'" class="st-powered st-c" fill="#30af73" d="M503 235H580V281H503Z"/>
    <g v-if="s.special==='match'" class="st-powered">
      <path d="M503 238H579V278H503ZM541 238V278" stroke="#ffffff" stroke-width="1.7" fill="none"/>
      <circle cx="541" cy="258" r="8" stroke="white" fill="none"/>
      <circle cx="525" cy="251" r="3" fill="#fef7cc"/><circle cx="553" cy="262" r="3" fill="#df3645"/>
    </g>
    <path v-else class="st-powered" fill="var(--st-screen)" d="M503 235H580V281H503ZM534 281H545V289H534Z"/>
    <path fill="var(--st-bark)" d="M190 199L206 197V354H190ZM612 167H636V366H612ZM813 166H833V349H813Z"/>
    <path stroke="var(--st-paint)" stroke-width="4" d="M194 204V346M616 182V365M816 173V343"/>
    <path d="M626 348H811V366H623ZM234 337L584 345V358H234Z" fill="var(--st-architecture)"/>
    <g transform="translate(560 340)">
      <path fill="#1b263a" d="M-21 0L-10 -6L-4 -8V-62H4V-7L24 0Z"/>
      <g transform="translate(0 -71)">
        <circle r="32" fill="#173047" stroke="#a9c4c7" stroke-width="2"/>
        <g :class="{'st-spin':s.mode==='full'}">
          <path v-for="i in 3" :key="i" :transform="'rotate('+i*120+')'" d="M-1 0Q-32 -29 -6 -29Q15 -29 5 -4Z" fill="#6ad1d1"/>
        </g>
        <path v-for="i in (mini?4:10)" :key="i" :transform="'rotate('+i*18+')'" d="M-30 0H30" stroke="#121631" stroke-width="1.3"/>
        <circle r="7" fill="#f1cb85"/>
      </g>
    </g>
    <g v-if="s.special==='holiday'">
      <path d="M188 176Q397 256 620 154Q727 218 829 158" stroke="#171028" fill="none" stroke-width="2"/>
      <g v-for="n in 19" :key="n" :transform="n<=13?'translate('+(195+n*31)+' '+(181+10.6*n-.965*n*n)+')':'translate('+(633+(n-14)*34)+' '+(164+13*(n-14)-2.4*(n-14)**2)+')'">
        <circle class="st-powered" r="19" :fill="ink.paint('glow')"/>
        <circle class="st-bulb" cy="3" r="4"/>
      </g>
    </g>
    <path d="M0 25C262 116 620 55 920 13M0 50Q344 185 920 22M0 65Q209 101 410 76" stroke="var(--st-dark)" stroke-width="3" fill="none"/>
    <use :href="ink.ref('tree')" transform="translate(123 88) scale(1.21 1.24)"/>
    <use :href="ink.ref('tree')" transform="translate(875 85) scale(1.19 1.16)"/>
    <g transform="translate(402 375)">
      <ellipse cy="3" rx="173" ry="15" fill="#0c1530" opacity=".51"/>
      <path d="M-34 2L-21 -46M25 1L19 -46" stroke="#312136" stroke-width="6"/>
      <path d="M-42 -40V-47L-27 -54H33L44 -48V-40Z" fill="#f0b859"/>
      <path v-if="s.special==='holiday'" d="M-57 -52H60V-18H-57Z" fill="#cf3240"/>
      <g v-if="s.mode!=='full'">
        <rect x="-21" y="-77" width="41" height="26" rx="4" fill="#191c38"/>
        <path d="M-18 -75L-40 -119M-8 -69H17" stroke="#e5c291" stroke-width="2.5"/>
        <circle cx="-10" cy="-63" r="7" fill="#70535a"/>
        <circle cx="11" cy="-63" r="3.5" fill="#ff9930"/>
        <path d="M22 -52V-80H33V-52Z" fill="#ffe383"/>
        <circle cx="29" cy="-66" r="61" :fill="ink.paint('glow')"/>
      </g>
      <path v-else d="M-11 -53V-85L-8 -97H6L10 -85V-53Z" fill="#15485b"/>
    </g>
    <People transform="translate(308 373) scale(1.23)" :seat="true" :drink="true" :lit="s.mode==='off'"/>
    <People :transform="s.mode==='full'?'translate(483 365) scale(-.96 .96)':'translate(501 381) scale(-1.17 1.17)'"
      :seat="s.mode!=='full'" :who="1" :shirt="s.special==='match'?'#6ccfe6':undefined"/>
    <g transform="translate(703 382)">
      <ellipse cy="4" rx="62" ry="7" fill="var(--st-dark)" opacity=".69"/>
      <path d="M-19 -4L11 -46L23 -86M23 -2L-24 -46" stroke="#c7a58e" fill="none" stroke-width="5"/>
      <path d="M-28 -47L20 -46L31 -88L-13 -87Z" fill="#1c7080"/>
      <path d="M-19 -82L22 -83M-23 -69L20 -70M-25 -56L19 -57" stroke="#f5d67c" stroke-width="6"/>
      <path d="M-29 -47L28 -46V-37H-30Z" fill="#ffb654"/>
      <g transform="translate(-4 -48)" fill="#19162d">
        <path d="M4 3Q31 1 18 -17Q13 -24 1 -26L4 -34L-5 -28L-11 -29L-19 -35L-19 -21Q-22 -16 -15 -11L-15 2Z"/>
        <path d="M11 0Q30 0 28 -16Q26 -32 37 -26" stroke="#19162d" stroke-width="4.5" fill="none"/>
        <path d="M-17 -21H-12M-8 -21H-4" stroke="#f8bb51" stroke-width="2"/>
      </g>
    </g>
    <path d="M0 440Q109 406 199 428L318 460H0ZM685 460L789 429L920 420V460Z" fill="var(--st-dark)" opacity=".56"/>
  </g>
</template>
