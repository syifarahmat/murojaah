<script setup lang="ts">
import { JUZ_SUMMARY_LIST, FREE_JUZ_NUMBER, type JuzSummary } from '~/utils/juzmetadata'
import { DEVELOPMENT_UNLOCK_ALL } from '~/utils/developmentunlock'

const { player } = usePlayer()

/* Average Stars Of One Juz Card From The Shared Star Statistics. */
function getAverageStarsOfCard(juzSummary: JuzSummary): number {
  return getAverageStarsOfJuz(player.value?.starRecords, juzSummary.surahStart, juzSummary.surahEnd)
}

/* Unlock Upsell Dialog State For Locked Juz Cards. */
const isUpsellOpen = ref(false)
function openUpsellDialog() {
  isUpsellOpen.value = true
}
</script>

<template>
  <div>
    <!-- Thirty Juz Cards, Every Juz Is Open While The Development Unlock Flag Is On. -->
    <div class="grid grid-cols-2 gap-2.5 min-[600px]:grid-cols-3 min-[600px]:gap-3 min-[900px]:grid-cols-4 min-[900px]:gap-3.5">
      <template v-for="juzSummary in JUZ_SUMMARY_LIST" :key="juzSummary.juz">
        <NuxtLink
          v-if="juzSummary.juz === FREE_JUZ_NUMBER || DEVELOPMENT_UNLOCK_ALL"
          :to="`/?tab=surat&juz=${juzSummary.juz}`"
          class="arena-tactile-card arena-card-hover flex min-h-36 flex-col justify-between p-3 transition hover:border-emerald-600"
        >
          <span class="flex items-center justify-between gap-2">
            <span class="inline-flex size-6.5 items-center justify-center rounded-full bg-emerald-100 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              {{ juzSummary.juz }}
            </span>
            <span class="font-quran text-xl text-emerald-700 dark:text-emerald-400" dir="rtl" lang="ar">
              {{ juzSummary.nameArabic }}
            </span>
          </span>
          <span class="block">
            <span class="font-display block text-base font-bold text-highlighted">{{ juzSummary.name }}</span>
            <span class="block text-xs font-semibold text-muted">Surat {{ juzSummary.surahStart }} sampai {{ juzSummary.surahEnd }}</span>
          </span>
          <span class="flex items-center justify-between gap-2 text-xs font-bold text-muted">
            <span class="flex flex-col gap-0.5">
              <span>{{ juzSummary.ayahCount }} ayat</span>
              <span class="tabular-nums">Rata rata {{ getAverageStarsOfCard(juzSummary).toLocaleString('id-ID', { maximumFractionDigits: 1 }) }} bintang</span>
            </span>
            <span class="flex flex-col items-end gap-1">
              <UIcon name="i-lucide-lock-open" class="size-3.5 text-emerald-700 dark:text-emerald-400" />
              <StarRatingDisplay :stars="Math.round(getAverageStarsOfCard(juzSummary))" :label="`Rata rata bintang juz ${getAverageStarsOfCard(juzSummary).toFixed(1)} dari 3`" />
            </span>
          </span>
        </NuxtLink>
        <button
          v-else
          type="button"
          class="arena-tactile-card arena-card-hover flex min-h-36 flex-col justify-between bg-muted p-3 text-left text-muted transition hover:border-emerald-600"
          @click="openUpsellDialog"
        >
          <span class="flex items-center justify-between gap-2">
            <span class="inline-flex size-6.5 items-center justify-center rounded-full border border-accented bg-elevated text-xs font-extrabold text-muted">
              {{ juzSummary.juz }}
            </span>
            <UIcon name="i-lucide-lock" class="size-4 text-muted" />
          </span>
          <span class="block">
            <span class="font-display block text-base font-bold text-highlighted">{{ juzSummary.name }}</span>
            <span class="font-quran block text-lg" dir="rtl" lang="ar">{{ juzSummary.nameArabic }}</span>
            <span class="block text-xs font-semibold text-muted">Surat {{ juzSummary.surahStart }} sampai {{ juzSummary.surahEnd }} · {{ juzSummary.ayahCount }} ayat</span>
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            <UIcon name="i-lucide-lock" class="size-3.5" />
            Buka Seluruh 30 Juz
          </span>
        </button>
      </template>
    </div>

    <!-- Unlock Upsell Dialog For Locked Juz Cards. -->
    <JuzUpsellModal v-model="isUpsellOpen" />
  </div>
</template>
