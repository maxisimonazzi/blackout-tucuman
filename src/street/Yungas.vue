<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
import People from './People.vue'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>
<template>
  <g>
    <path d="M0 292L78 168L97 156L106 162L144 151L185 187L205 180L280 200L338 176L400 194L433 161L472 155L489 142L568 159L620 150L703 163L749 142L815 154L920 126V372H0Z" fill="var(--st-wall)"/>
    <path d="M0 251L139 176L205 229L285 213L333 229L443 160L475 167L411 250L335 266L0 319Z" fill="var(--st-ridge)"/>
    <path d="M0 286L157 234L238 249L325 211L379 224L455 158L475 156L521 128L533 132L559 118L582 120L598 139L648 149L709 183L766 175L781 194L866 176L920 187V387H0Z" fill="var(--st-midleaf)"/>
    <path d="M0 298L70 255L117 249L198 256L232 265L271 245L346 227L326 253L426 206L395 230L488 191L546 146L561 124L588 131L650 155L699 181L756 177L795 198L840 191L920 205V399H0Z" fill="var(--st-leaf)"/>
    <path d="M308 246L414 197L448 179L464 159L471 162L515 133L500 158L525 142L483 188L478 172L433 214L423 207L403 225L381 227L359 244ZM554 127L481 205L522 181L493 214L562 171L532 180L553 149ZM590 134L652 153L706 195L633 171L648 187L621 167L584 147Z" fill="var(--st-leaflit)" opacity=".85"/>
    <path d="M386 264L544 182L575 124L644 169L914 210V341H371Z" :fill="ink.paint('dots')"/>
    <g transform="translate(568 123)">
      <ellipse cy="-20" rx="58" ry="61" class="st-powered" :fill="ink.paint('mist')" opacity=".5"/>
      <path d="M-13 4V-3H-8L-5 -32L-15 -36L-23 -34L-25 -39L-14 -43L-3 -39Q-8 -51 -1 -52Q6 -52 2 -40L10 -41L17 -56L21 -55L21 -48L17 -32L7 -29L12 -3L17 -1V4Z" fill="#a9cdcf"/>
      <path d="M-10 4V-1L-5 -4L-2 -27L-1 -4L5 -24L5 -32L19 -41L17 -32L7 -29L12 -3L17 -1V4Z" fill="#39516d"/>
    </g>
    <path fill="var(--st-shadow)" d="M0 278L92 266L213 257L339 281L461 259L528 274L611 245L724 248L803 228L920 257V389H0Z"/>
    <g v-for="n in 28" :key="n" :transform="'translate('+(n*35-52)+' '+(267+Math.sin(n*13.7)*16)+') scale(.55 .46)'">
      <path d="M0 124V14L23 0L65 16V116Z" fill="var(--st-plaster)"/>
      <path d="M-3 14L23 -6L67 15L63 20L22 5L0 19Z" fill="var(--st-dark)"/>
      <path d="M4 27H19V45H4ZM40 29H56V47H40Z" class="st-bulb" :class="n%2?'st-b':'st-c'"/>
    </g>
    <path d="M920 250L815 218L729 217L645 197L559 179L626 164M653 327L515 315L464 284L401 265L513 221L534 224" fill="none" stroke="#97bdac" stroke-width="4" opacity=".65"/>
    <path d="M920 250L815 218L729 217L645 197L559 179L626 164M653 327L515 315L464 284L401 265L513 221L534 224" fill="none" stroke="#ffbe51" stroke-width="4.4" stroke-linecap="round" stroke-dasharray=".3 16" class="st-powered st-b"/>
    <path d="M108 319L284 315L411 328L551 310L709 318L806 292" stroke="#eef6e7" fill="none" stroke-dasharray=".1 135" stroke-width="4.7" stroke-linecap="round" class="st-mountainroute"/>
    <path d="M0 272L141 308L206 317L367 342L558 370L658 342L840 296L920 282V460H0Z" fill="var(--st-leaf)"/>
    <path d="M0 368L322 378L643 384L920 347V460H0Z" fill="var(--st-walk)"/>
    <path v-for="n in 12" :key="n" :transform="'translate('+(n*88-58)+' 0)'" d="M0 313H9V389H0Z" fill="var(--st-bark)"/>
    <path d="M0 313H920M0 349H920" stroke="var(--st-bark)" stroke-width="9"/>
    <path d="M0 310H920" stroke="var(--st-paint)" stroke-width="2.5"/>
    <use :href="ink.ref('tree')" transform="translate(93 103) scale(1.64 1.29)"/>
    <use :href="ink.ref('palm')" transform="translate(837 85) scale(1.32 1.7)" color="var(--st-leaf)"/>
    <use :href="ink.ref('lantern')" transform="translate(707 166) scale(.92)"/>
    <People transform="translate(316 394) scale(.97)" :who="4"/>
    <People transform="translate(380 392) scale(-1 1)" :who="1"/>
    <g v-if="s.rain" transform="translate(352 244)">
      <path d="M0 -13V83Q-6 98 -12 84" stroke="#201732" stroke-width="4" fill="none"/>
      <path d="M-81 34Q-62 -12 0 -10Q60 -10 81 34Q59 25 40 33Q20 23 0 33Q-20 23 -41 33Q-59 25 -81 34Z" fill="#f45532"/>
      <path d="M-41 33Q-32 -2 0 -10Q30 -1 40 33Q20 23 0 33Q-20 23 -41 33Z" fill="#ffbe51"/>
    </g>
    <path d="M0 352Q70 334 104 372Q165 370 180 409L321 460H0ZM660 460L745 412Q853 328 920 372V460Z" fill="var(--st-dark)"/>
    <path d="M0 452L71 387L62 424L86 401L81 428L128 415L93 454ZM742 460L801 387L788 430L859 351L821 429L873 406L849 439L920 419V460Z" fill="var(--st-midleaf)"/>
  </g>
</template>
<style scoped>
.st-mountainroute{animation:st-climb 11s linear infinite}
@keyframes st-climb{to{stroke-dashoffset:135.1}}
</style>
