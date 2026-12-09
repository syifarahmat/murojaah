<script setup lang="ts">
/* Bot Preview Props: Chosen Body Color And Headwear Name. */
defineProps<{
  botColor: string
  headwear: string
}>()
</script>

<template>
  <!-- Simple CSS And SVG Bot Drawing, Original Shape, No Reference Image Copied. -->
  <svg viewBox="0 0 200 200" role="img" aria-label="Pratinjau bot" class="h-auto w-full">
    <!-- Antenna With A Ball In The Bot Color. -->
    <line x1="100" y1="34" x2="100" y2="16" stroke="#94a3b8" stroke-width="5" stroke-linecap="round" />
    <circle cx="100" cy="12" r="7" :fill="botColor" />

    <!-- Hijab Frame Drawn Around The Face Opening. -->
    <path
      v-if="headwear === 'Hijab'"
      fill-rule="evenodd"
      fill="#f9a8d4"
      d="M48 124 L48 66 Q48 20 100 20 Q152 20 152 66 L152 124 L136 124 L136 72 Q136 42 100 42 Q64 42 64 72 L64 124 Z"
    />

    <!-- Bot Head. -->
    <rect x="55" y="30" width="90" height="70" rx="24" :fill="botColor" />

    <!-- Peci Putih: White Half Dome Cap. -->
    <path v-if="headwear === 'Peci Putih'" d="M58 44 Q58 16 100 16 Q142 16 142 44 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" />

    <!-- Kopyah: Tall Black Songkok Cap. -->
    <rect v-if="headwear === 'Kopyah'" x="60" y="10" width="80" height="30" rx="10" fill="#111827" />

    <!-- Topi Cap: Dome Cap With A Brim To The Right. -->
    <g v-if="headwear === 'Topi Cap'">
      <path d="M56 46 Q56 16 100 16 Q144 16 144 46 Z" fill="#334155" />
      <rect x="98" y="42" width="54" height="10" rx="5" fill="#334155" />
    </g>

    <!-- Koboi: Wide Brim Cowboy Hat With A Dome. -->
    <g v-if="headwear === 'Koboi'">
      <ellipse cx="100" cy="44" rx="58" ry="10" fill="#92400e" />
      <path d="M68 44 Q68 12 100 12 Q132 12 132 44 Z" fill="#b45309" />
    </g>

    <!-- Bucket: Bucket Hat With A Round Brim. -->
    <g v-if="headwear === 'Bucket'">
      <ellipse cx="100" cy="46" rx="52" ry="9" fill="#65a30d" />
      <path d="M70 46 L76 16 Q100 8 124 16 L130 46 Z" fill="#84cc16" />
    </g>

    <!-- Peci Emas: Gold Half Dome Cap From The Shop. -->
    <path v-if="headwear === 'Peci Emas'" d="M58 44 Q58 16 100 16 Q142 16 142 44 Z" fill="#facc15" stroke="#ca8a04" stroke-width="2" />

    <!-- Eyes With Highlights. -->
    <circle cx="82" cy="66" r="7" fill="#102a22" />
    <circle cx="118" cy="66" r="7" fill="#102a22" />
    <circle cx="84.5" cy="63.5" r="2.5" fill="#ffffff" />
    <circle cx="120.5" cy="63.5" r="2.5" fill="#ffffff" />

    <!-- Cheeks And Smile. -->
    <circle cx="70" cy="80" r="6" fill="#fda4af" opacity="0.7" />
    <circle cx="130" cy="80" r="6" fill="#fda4af" opacity="0.7" />
    <path d="M86 84 Q100 94 114 84" stroke="#102a22" stroke-width="4" fill="none" stroke-linecap="round" />

    <!-- Bot Arms. -->
    <rect x="34" y="118" width="14" height="44" rx="7" :fill="botColor" />
    <rect x="152" y="118" width="14" height="44" rx="7" :fill="botColor" />

    <!-- Bot Body With A Lighter Belly Panel. -->
    <rect x="52" y="112" width="96" height="64" rx="20" :fill="botColor" />
    <rect x="72" y="126" width="56" height="36" rx="12" fill="#ffffff" opacity="0.25" />

    <!-- Bot Feet. -->
    <rect x="66" y="178" width="26" height="12" rx="6" fill="#334155" />
    <rect x="108" y="178" width="26" height="12" rx="6" fill="#334155" />

    <!-- Kacamata Keren: Dark Sunglasses Drawn On Top Of The Eyes. -->
    <g v-if="headwear === 'Kacamata Keren'">
      <rect x="68" y="56" width="30" height="20" rx="8" fill="#111827" />
      <rect x="102" y="56" width="30" height="20" rx="8" fill="#111827" />
      <rect x="96" y="62" width="8" height="4" fill="#111827" />
    </g>
  </svg>
</template>
