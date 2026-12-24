<script setup lang="ts">
import type {StreetState} from './model'
import type {InkSet} from './ink'
import Generator from './Generator.vue'
import People from './People.vue'
defineProps<{s:StreetState;ink:InkSet;mini:boolean}>()
</script>

<template>
  <g>
    <path d="M0 298L920 288V460H0Z" fill="var(--st-walk)"/>
    <use :href="ink.ref('palm')" transform="translate(86 118) scale(1.13)" color="var(--st-leaf)"/>
    <use :href="ink.ref('tree')" transform="translate(843 73) scale(1.26 1.17)"/>
    <path d="M0 343L298 315L636 314L920 330V358L562 327L0 365Z" fill="var(--st-shadow)" opacity=".55"/>
    <path fill="var(--st-shadow)" d="M127 343V126L279 60L731 57V344Z"/>
    <path fill="var(--st-plaster)" d="M267 59H734V349H267Z"/>
    <path :fill="ink.paint('masonry')" opacity=".6" d="M127 343V126L279 60L731 57V344Z"/>
    <path fill="var(--st-paint)" d="M111 126L270 50H746V70H268L111 135ZM161 253H265V264H160Z"/>
    <path d="M133 165L259 128V340H164Z" fill="var(--st-glass)"/>
    <path d="M143 175L221 157V245H143Z" class="st-bulb st-b"/>
    <path d="M146 190L230 163M145 216L227 195M150 239L230 225M171 157V251M198 150V253" stroke="#121631" stroke-width="4"/>
    <path d="M310 340V142H695V340Z" fill="#161834"/>
    <path d="M317 268V178H684V268Z" class="st-bulb st-b"/>
    <path d="M338 269V186H535V269Z" fill="#f39046"/>
    <ellipse cx="432" cy="226" rx="160" ry="90" :fill="ink.paint('glow')" opacity=".65"/>
    <path stroke="#6e3c40" fill="none" stroke-width="6" d="M366 188V266M530 186V265M630 189V268M287 238H685"/>
    <path d="M545 249H663V337H545Z" fill="#0b2336"/>
    <path d="M552 248H656V308H552Z" fill="#66b8bd"/>
    <path v-for="(y,i) in [255,280]" :key="y" :d="'M560 '+y+'H654'" stroke="#1f4347" stroke-width="17" stroke-dasharray="9 6"/>
    <path d="M560 249H650M559 274H651" stroke="#fcdb5b" stroke-width="4" stroke-dasharray="9 6"/>
    <People transform="translate(437 298) scale(-.74 .74)" :who="3" shirt="#ffd975"/>
    <path d="M296 261H555V340H296Z" fill="#51253c"/>
    <path d="M287 255H549V272H289Z" fill="#f99840"/>
    <path v-for="x in [320,360,400,440,480,520]" :key="x" :transform="'translate('+x+' 278)'" d="M0 0H25V52H0Z" fill="#dd4430"/>
    <g transform="translate(357 248)">
      <path d="M-37 5H53L60 0H-39Z" fill="#121a30"/>
      <path d="M-22 -2Q-10 -16 6 -9Q25 -15 36 -3Z" fill="#f4c559"/>
      <path d="M-21 -5H38" stroke="#beda48" stroke-width="3"/>
      <path class="st-steam" d="M0 -12Q16 -25 -2 -38M16 -13Q4 -20 24 -38" stroke="#fff1d8" fill="none" stroke-width="4"/>
    </g>
    <path d="M203 140L730 134L746 189H189Z" fill="#db2833"/>
    <path v-for="n in 9" :key="n" :transform="'translate('+(n*59+133)+' 0)'" d="M4 144L35 142L25 187H-3Z" fill="#fce2a1"/>
    <path d="M188 183H753V195H189Z" fill="var(--st-dark)" opacity=".7"/>
    <path d="M237 72H723V149H237Z" fill="#201734"/>
    <rect x="244" y="80" width="471" height="60" rx="4" fill="none" stroke="#ec3731" stroke-width="4"/>
    <path d="M250 84H710M250 133H710" class="st-powered" stroke="#ffd59a" stroke-width="4" stroke-dasharray="4 12"/>
    <text x="480" y="125" font-size="46" text-anchor="middle" letter-spacing="2.5" :fill="s.mode==='full'?'#ffe082':'#8e6771'">MILANESAS</text>
    <path v-for="x in [234,691]" :key="x" :transform="'translate('+x+' 179)'" d="M0 0H12V174H0Z" fill="var(--st-dark)"/>
    <path fill="var(--st-road)" d="M0 430L920 385V460H0Z"/>
    <path d="M0 424L920 383" stroke="var(--st-paint)" stroke-width="9"/>
    <People transform="translate(506 365) scale(-1 1)" :who="4"/>
    <People v-if="!s.rain" transform="translate(402 378) scale(1.01)" :who="1"/>
    <People transform="translate(244 405) scale(-1.04 1.04)" :who="2" :seat="true" :drink="true"/>
    <path fill="var(--st-dark)" d="M106 326H192V335H157V396H181V403H121V395H143V335H106Z"/>
    <ellipse cx="147" cy="328" rx="45" ry="6" fill="var(--st-paint)"/>
    <Generator transform="translate(626 372) scale(1.13)" :running="s.mode!=='full'"/>
    <use :href="ink.ref('lantern')" transform="translate(815 154) scale(1.09)"/>
    <path stroke="var(--st-dark)" stroke-width="3" d="M0 2Q496 88 922 0M0 10Q193 90 375 48" fill="none"/>
    <use :href="ink.ref('tree')" transform="translate(29 88) scale(1.37 1.38)"/>
    <g v-if="!mini">
      <path d="M0 401Q76 341 108 392L136 460H0ZM753 460L836 367Q900 355 920 409V460Z" fill="var(--st-leaf)"/>
      <path d="M4 389L16 354L27 380L66 328L56 384L103 363L93 398ZM825 431L861 374L854 385L864 350L888 396L906 369L914 414Z" fill="var(--st-midleaf)"/>
    </g>
  </g>
</template>
