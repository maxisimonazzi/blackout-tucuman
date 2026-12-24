<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
import Generator from './Generator.vue'
import People from './People.vue'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>
<template>
  <g>
    <path fill="var(--st-walk)" d="M0 291H920V460H0Z"/>
    <path d="M0 301L837 305L920 357L0 367Z" fill="var(--st-shadow)" opacity=".54"/>
    <path d="M0 402L920 443V461H0Z" fill="var(--st-road)"/>
    <path d="M0 401L920 441" stroke="var(--st-paint)" stroke-width="5"/>
    <use :href="ink.ref('palm')" transform="translate(106 145) scale(.85 1.1)" color="var(--st-leaf)"/>
    <use :href="ink.ref('palm')" transform="translate(237 202) scale(.73)" color="var(--st-leaf)"/>
    <use :href="ink.ref('lantern')" transform="translate(223 195) scale(.61)"/>
    <!-- Antigua galería de Villa Marcos Paz -->
    <path d="M337 332V105L682 29L911 86V366Z" fill="var(--st-plaster)"/>
    <path d="M337 333V105L683 29V350Z" fill="var(--st-paint)"/>
    <path d="M337 333V101L683 29V350Z" :fill="ink.paint('masonry')" opacity=".32"/>
    <path d="M322 98L680 18L918 72V92L683 40L321 117Z" fill="var(--st-wall)"/>
    <path d="M333 131L687 60L896 108" stroke="#733a43" stroke-width="5" fill="none"/>
    <path d="M405 110L644 62V139L405 164Z" fill="#004647"/>
    <path d="M413 115L634 72V132L413 157Z" stroke="#8ed7ad" stroke-width="2" fill="none"/>
    <text transform="translate(519 132) skewY(-9)" text-anchor="middle" font-size="44" letter-spacing="4" :fill="s.mode==='full'?'#fff5b7':'#8e9897'">CAFÉ</text>
    <path v-for="n in 3" :key="n" :transform="'translate('+(263+135*n)+' 0)'" d="M-52 328L-51 223Q-51 158 1 157Q54 153 54 220V334Z" fill="#15303d"/>
    <g v-for="n in 3" :key="'arch'+n" :transform="'translate('+(263+135*n)+' 0)'">
      <path class="st-bulb" :class="n===1?'st-b':'st-c'" d="M-43 316V219Q-42 169 0 169Q44 169 44 219V319Z"/>
      <path d="M-51 219H55M-41 270H45M0 162V330M-39 182L0 219L41 181" fill="none" stroke="#0e2837" stroke-width="6"/>
      <path d="M-51 315H56V333H-52Z" fill="#205952"/>
    </g>
    <path d="M654 145L910 177V199L654 161Z" fill="#a93e37"/>
    <path d="M737 147L899 176V317L737 301Z" fill="var(--st-shadow)"/>
    <path d="M748 161L891 185V289L748 271Z" class="st-bulb st-b"/>
    <path d="M780 160V277M850 170V285M749 202L892 227" fill="none" stroke="#142c3e" stroke-width="5"/>
    <path d="M742 268L897 286" stroke="#e8964f" stroke-width="4" stroke-dasharray="3 6"/>
    <use :href="ink.ref('tree')" transform="translate(848 106) scale(1.19 1.14)"/>
    <g fill="none" stroke="var(--st-dark)" stroke-width="3">
      <path d="M0 -24Q294 213 628 12M4 -26Q163 169 374 91"/>
    </g>
    <g v-for="n in 12" :key="'bulb'+n" :transform="'translate('+(42*n+.204*n*n)+' '+(-24+33.86*n-2.235*n*n)+')'">
      <path d="M0 -4V9" stroke="#11213a" stroke-width="3"/>
      <circle class="st-powered" :class="n%2?'st-b':'st-c'" cy="11" r="28" :fill="ink.paint('glow')"/>
      <circle cy="11" r="6" class="st-bulb" :class="n%2?'st-b':'st-c'"/>
    </g>
    <g transform="translate(330 361)">
      <path d="M-4 0V-244H4V0Z" fill="#6f4042"/>
      <path d="M-156 -168Q-141 -218 -1 -237Q114 -226 156 -170L150 -159H-148Z" fill="#0e6b63"/>
      <path d="M-102 -169Q-94 -217 -2 -236Q-52 -204 -53 -168ZM0 -236Q44 -218 52 -168H99Q78 -219 0 -236Z" fill="#fff4c8"/>
      <path d="M-155 -169H156V-155Q129 -140 102 -156Q76 -140 52 -155Q23 -140 0 -155Q-24 -140 -52 -155Q-78 -142 -102 -155Q-126 -140 -155 -155Z" fill="#115459"/>
      <path d="M-102 -168H-52V-155Q-78 -142 -102 -155ZM52 -168H102V-156Q76 -140 52 -155Z" fill="#e2c389"/>
      <ellipse cy="3" rx="114" ry="8" fill="var(--st-dark)" opacity=".32"/>
    </g>
    <People transform="translate(261 373) scale(1.04)" :who="4" seat/>
    <People transform="translate(419 379) scale(-1.03 1.03)" :who="1" seat/>
    <g transform="translate(340 377)">
      <path d="M-32 0L-6 -14V-58H6V-13L37 0Z" fill="#281931"/>
      <ellipse cy="-60" rx="61" ry="8" fill="#854245"/>
      <ellipse cy="-64" rx="61" ry="8" fill="#ffd886"/>
      <path d="M-34 -80H-18V-65H-33ZM11 -81H25L24 -66H12Z" fill="#fff1cf"/>
      <path d="M-18 -77Q-7 -73 -18 -69M24 -77Q33 -76 25 -69" fill="none" stroke="#fff1cf" stroke-width="3"/>
      <path d="M-3 -66V-87L0 -92V-99H7V-91L10 -86V-65Z" fill="#19a89e"/>
      <path class="st-steam" d="M-26 -84Q-18 -92 -26 -105M16 -86Q10 -92 15 -104" stroke="#fff9d8" stroke-width="3" fill="none"/>
    </g>
    <People transform="translate(525 368) scale(-1.14 1.14)" :who="3" shirt="#f2e7c0"/>
    <path d="M474 285H533" stroke="#123046" stroke-width="6"/>
    <path d="M485 282V266H499V282M510 282V258H517V282" fill="#f7e4bd"/>
    <Generator v-if="s.mode!=='full'" transform="translate(651 354) scale(.92)" running/>
    <path fill="var(--st-leaf)" d="M0 381Q87 332 108 387Q194 338 211 400Q260 369 281 418L403 460H0ZM599 460L641 413Q706 382 746 399Q783 334 815 378Q869 321 920 363V460Z"/>
    <path v-for="x in [60,127,203,693,752,859]" :key="x" :transform="'translate('+x+' '+(396+Math.sin(x)*15)+')'" d="M-30 23L-48 -7L-15 5L-25 -20L-2 -3L14 -28L14 -3L38 -12L24 21Z" fill="var(--st-midleaf)"/>
    <circle v-for="n in (mini?6:28)" :key="'flower'+n" :cx="n%2?683+n*8:41+n*7" :cy="382+Math.sin(n*3.6)*12" r="5" fill="#ee6880"/>
    <use :href="ink.ref('tree')" transform="translate(16 87) scale(1.48 1.36)"/>
  </g>
</template>
