<script setup lang="ts">
/* Word Shape Inside One Ayah, Including The Alafasy Audio Slice Timing. */
interface SurahWord {
  position: number
  textUthmani: string
  audioSource: string
  audioFromMs: number
  audioToMs: number
  translationId: string
  transliteration: string
}

/* Ayah Shape Inside One Surah, With Words And Meaning Chunks. */
interface SurahAyah {
  number: number
  textUthmani: string
  translationId: string
  words: SurahWord[]
  artiChunks: string[]
  audioUrl: string
  audioLocalPath?: string
}

/* Full Surah Shape Returned By The Surah Detail Endpoint. */
interface SurahDetail {
  surah: number
  nameLatin: string
  nameArabic: string
  meaningId: string
  ayahCount: number
  wordCount: number
  juz: number
  ayahs: SurahAyah[]
}

/* Surah Number Comes From The Query Parameter, Defaulting To An-Nas When Missing. */
const route = useRoute()
const selectedSurahNumber = computed(() => Number(route.query.surah) || 114)

/* Fetch The Selected Surah From The Server Endpoint. */
const { data: surahDetail, pending: isSurahLoading, error: surahError } = await useFetch<SurahDetail>(() => `/api/quran/surah/${selectedSurahNumber.value}`)
</script>

<template>
  <div>
    <!-- Back Link To The Juz 30 Hub. -->
    <NuxtLink to="/" class="inline-flex items-center gap-1 text-sm text-emerald-600 hover:underline dark:text-emerald-400">
      <UIcon name="i-lucide-arrow-left" />
      Kembali ke Juz 30
    </NuxtLink>

    <!-- Loading State While The Surah Is Fetched. -->
    <div v-if="isSurahLoading" class="mt-6 space-y-4">
      <USkeleton class="h-10 w-64" />
      <USkeleton class="h-24" />
      <USkeleton class="h-24" />
    </div>

    <!-- Error State When The Surah Cannot Be Loaded. -->
    <UAlert
      v-else-if="surahError || !surahDetail"
      class="mt-6"
      color="error"
      title="Surah gagal dimuat"
      description="Nomor surah tidak ditemukan di Juz 30."
    />

    <!-- Surah Detail With The Full Ayah List. -->
    <div v-else class="mt-6">
      <div class="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 class="text-3xl font-bold">
            {{ surahDetail.nameLatin }}
          </h1>
          <p class="mt-1 text-zinc-500 dark:text-zinc-400">
            {{ surahDetail.meaningId }} &middot; {{ surahDetail.ayahCount }} ayat &middot; {{ surahDetail.wordCount }} kata
          </p>
        </div>
        <span class="font-quran text-4xl text-emerald-700 dark:text-emerald-400" dir="rtl">
          {{ surahDetail.nameArabic }}
        </span>
      </div>

      <div class="space-y-4">
        <UCard v-for="surahAyah in surahDetail.ayahs" :key="surahAyah.number" class="arena-tactile-card arena-card-hover">
          <div class="flex items-start justify-between gap-3">
            <p class="flex-1 font-quran text-center text-2xl leading-loose" dir="rtl">
              {{ surahAyah.textUthmani }}
            </p>
            <UBadge color="neutral" variant="soft">
              {{ surahAyah.number }}
            </UBadge>
          </div>
          <p class="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            {{ surahAyah.translationId }}
          </p>
          <!-- Word Chips With Per Word Indonesian Meaning. -->
          <div class="mt-3 flex flex-wrap gap-2">
            <UBadge
              v-for="surahWord in surahAyah.words"
              :key="surahWord.position"
              color="neutral"
              variant="outline"
              :title="surahWord.translationId"
            >
              <span class="font-quran" dir="rtl">{{ surahWord.textUthmani }}</span>
              &middot; {{ surahWord.translationId }}
            </UBadge>
          </div>
        </UCard>
      </div>
    </div>
  </div>
</template>
