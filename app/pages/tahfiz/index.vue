<script setup lang="ts">
/* Surah Summary Shape Returned By The Juz 30 List Endpoint. */
interface SurahSummary {
  surah: number
  nameLatin: string
  nameArabic: string
  ayahCount: number
  wordCount: number
}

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

/* Tikrar Repetition Mode, Loop Repeats The Ayah Until Stopped. */
type TikrarMode = '3' | '5' | '10' | 'loop'

/* Tikrar Mode Choice Shape For The Repetition Selector. */
interface TikrarModeChoice {
  value: TikrarMode
  label: string
}

/* Playback Speed Choice Shape For The Speed Selector. */
interface SpeedChoice {
  value: number
  label: string
}

/* Arabic Indic Digits For The Ayah Number Badges. */
const ARABIC_INDIC_DIGITS: string[] = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

/* Basmalah Text Shown Above The Current Ayah, Except At Taubah. */
const BASMALAH_TEXT = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'

/* Peek Duration In Milliseconds For The Three Second Ayah Peek. */
const PEEK_DURATION_MILLISECONDS = 3000

/* Tikrar Repetition Choices From The Reference, Three Five Ten And Loop. */
const tikrarModeChoiceList: TikrarModeChoice[] = [
  { value: '3', label: 'Ulang 3x' },
  { value: '5', label: 'Ulang 5x' },
  { value: '10', label: 'Ulang 10x' },
  { value: 'loop', label: 'Loop' }
]

/* Playback Speed Choices From The Reference, Slow And Normal. */
const speedChoiceList: SpeedChoice[] = [
  { value: 0.85, label: '0.85x' },
  { value: 1.0, label: '1.0x' }
]

/* Qari Name From The Reference, The Only Reciter In This App. */
const RECITER_NAME = 'Mishary Rashid Alafasy'

/* Fetch The Juz 30 Surah List From The Server Endpoint. */
const { data: surahList, pending: isSurahListLoading, error: surahListError } = await useFetch<SurahSummary[]>('/api/quran/juz/30')

/* Selected Surah Defaults To An Nas, The Last Surah Of Juz 30. */
const selectedSurahNumber = ref(114)
const selectedTikrarMode = ref<TikrarMode>('3')
const selectedSpeed = ref(1.0)
const currentAyahIndex = ref(0)
const isPlaying = ref(false)
const currentRepetition = ref(0)
const listenedAyahNumbers = ref<number[]>([])
const isAyahTextVisible = ref(false)
const isAyahTextPinned = ref(false)
const isSurahFullyListened = ref(false)
const audioSourceUrl = ref('')
const audioFallbackToRemoteSourceActive = ref(false)
const playbackStatusMessage = ref('')
const microphoneStatusMessage = ref('')
const peekTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const audioElement = ref<HTMLAudioElement | null>(null)

/* Fetch The Selected Surah From The Server Endpoint. */
const { data: surahDetail, pending: isSurahLoading, error: surahError } = await useFetch<SurahDetail>(() => `/api/quran/surah/${selectedSurahNumber.value}`)

/* Current Ayah Derived From The Loaded Surah And The Ayah Index. */
const currentAyah = computed(() => surahDetail.value?.ayahs[currentAyahIndex.value] ?? null)

/* Total Ayahs In The Selected Surah. */
const totalAyahCount = computed(() => surahDetail.value?.ayahs.length ?? 0)

/* Basmalah Is Shown For Every Juz 30 Surah Except At Taubah. */
const showBasmalah = computed(() => selectedSurahNumber.value !== 9)

/* Repetition Target Is Empty For Loop Mode, Which Repeats Until Stopped. */
const repetitionTarget = computed(() => selectedTikrarMode.value === 'loop' ? null : Number(selectedTikrarMode.value))

/* Repetition Status Line, Loop Mode Shows An Open Ended Counter. */
const repetitionStatusLabel = computed(() => {
  if (!isPlaying.value && currentRepetition.value === 0) {
    return 'Belum memutar'
  }
  if (repetitionTarget.value === null) {
    return `Putaran ${currentRepetition.value} ~ Loop`
  }
  return `Putaran ${currentRepetition.value} dari ${repetitionTarget.value}`
})

/* Listening Progress As A Percentage Of Listened Ayahs. */
const listeningProgressPercentage = computed(() => {
  const totalAyahs = totalAyahCount.value
  return totalAyahs === 0 ? 0 : Math.round((listenedAyahNumbers.value.length / totalAyahs) * 100)
})

/* Check Whether One Ayah Number Was Already Listened Through. */
function isAyahListened(ayahNumber: number): boolean {
  return listenedAyahNumbers.value.includes(ayahNumber)
}

/* Convert A Latin Number To Arabic Indic Numerals For Ayah Badges. */
function toArabicIndicNumerals(value: number): string {
  return String(value).split('').map((digit) => ARABIC_INDIC_DIGITS[Number(digit)] ?? digit).join('')
}

/* Stop Any Playing Audio And Clear The Playing State. */
function stopAyahAudio() {
  audioElement.value?.pause()
  isPlaying.value = false
  currentRepetition.value = 0
  playbackStatusMessage.value = ''
}

/* Clear A Pending Peek Timer When The Peek Ends Early. */
function clearPeekTimer() {
  if (peekTimer.value) {
    clearTimeout(peekTimer.value)
    peekTimer.value = null
  }
}

/* Reset The Session State When A New Surah Is Loaded. */
function resetTahfizSession() {
  stopAyahAudio()
  clearPeekTimer()
  currentAyahIndex.value = 0
  listenedAyahNumbers.value = []
  isAyahTextVisible.value = false
  isAyahTextPinned.value = false
  isSurahFullyListened.value = false
  audioFallbackToRemoteSourceActive.value = false
  const firstAyah = surahDetail.value?.ayahs[0] ?? null
  audioSourceUrl.value = firstAyah ? (firstAyah.audioLocalPath ?? firstAyah.audioUrl) : ''
}

/* Mark One Ayah As Listened, Without Duplicates. */
function markAyahListened(ayahNumber: number) {
  if (!listenedAyahNumbers.value.includes(ayahNumber)) {
    listenedAyahNumbers.value = [...listenedAyahNumbers.value, ayahNumber]
  }
}

/* Wait Until Audio Metadata Is Ready Before Seeking To A Start Position. */
function waitForAudioMetadata() {
  return new Promise<void>((resolveMetadata) => {
    const targetAudioElement = audioElement.value
    if (!targetAudioElement || targetAudioElement.readyState > 0) {
      resolveMetadata()
      return
    }
    targetAudioElement.addEventListener('loadedmetadata', () => resolveMetadata(), { once: true })
    targetAudioElement.addEventListener('error', () => resolveMetadata(), { once: true })
  })
}

/* Play The Current Ayah Audio From The Beginning At The Selected Speed. */
async function playCurrentAyahAudio() {
  const targetAudioElement = audioElement.value
  const targetAyah = currentAyah.value
  if (!targetAudioElement || !targetAyah) {
    return
  }
  try {
    await waitForAudioMetadata()
    targetAudioElement.playbackRate = selectedSpeed.value
    targetAudioElement.currentTime = 0
    await targetAudioElement.play()
    isPlaying.value = true
    currentRepetition.value = Math.max(currentRepetition.value, 1)
    playbackStatusMessage.value = `Memutar Ayat ${targetAyah.number}`
  }
  catch (audioPlaybackError) {
    if (audioFallbackToRemoteSourceActive.value) {
      return
    }
    audioFallbackToRemoteSourceActive.value = true
    audioSourceUrl.value = targetAyah.audioUrl
    await nextTick()
    targetAudioElement.load()
    await waitForAudioMetadata()
    targetAudioElement.playbackRate = selectedSpeed.value
    targetAudioElement.currentTime = 0
    await targetAudioElement.play().catch(() => undefined)
    isPlaying.value = true
    currentRepetition.value = Math.max(currentRepetition.value, 1)
  }
}

/* Start Tikrar Playback For The Current Ayah From The First Repetition. */
function handlePlayRequest() {
  currentRepetition.value = 1
  playCurrentAyahAudio()
}

/* Pause Tikrar Playback Without Resetting The Repetition Counter. */
function handlePauseRequest() {
  audioElement.value?.pause()
  isPlaying.value = false
  playbackStatusMessage.value = 'Dijeda'
}

/* Stop Tikrar Playback And Reset The Repetition Counter. */
function handleStopRequest() {
  stopAyahAudio()
}

/* Advance To The Next Ayah Or Finish The Surah After The Last Ayah. */
function advanceAfterAyahListened() {
  const targetSurah = surahDetail.value
  const targetAyah = currentAyah.value
  if (!targetSurah || !targetAyah) {
    return
  }
  markAyahListened(targetAyah.number)
  if (currentAyahIndex.value >= targetSurah.ayahs.length - 1) {
    stopAyahAudio()
    isSurahFullyListened.value = true
    playbackStatusMessage.value = 'Surah selesai didengarkan'
    return
  }
  selectAyah(currentAyahIndex.value + 1)
  currentRepetition.value = 1
  playCurrentAyahAudio()
}

/* Handle One Audio Ended Event, Repeating Or Advancing By Tikrar Mode. */
function handleAudioEnded() {
  const targetAyah = currentAyah.value
  if (!targetAyah || !isPlaying.value) {
    return
  }
  if (repetitionTarget.value === null) {
    currentRepetition.value += 1
    playCurrentAyahAudio()
    return
  }
  if (currentRepetition.value < repetitionTarget.value) {
    currentRepetition.value += 1
    playCurrentAyahAudio()
    return
  }
  advanceAfterAyahListened()
}

/* Switch To The Remote Audio Source When The Local File Fails To Load. */
function handleAudioError() {
  const targetAyah = currentAyah.value
  if (audioFallbackToRemoteSourceActive.value || !targetAyah || !audioSourceUrl.value.startsWith('/audio/')) {
    return
  }
  audioFallbackToRemoteSourceActive.value = true
  audioSourceUrl.value = targetAyah.audioUrl
  if (isPlaying.value) {
    playCurrentAyahAudio()
  }
}

/* Select One Ayah By Index, Stopping Playback And Resetting Repetitions. */
function selectAyah(ayahIndex: number) {
  const targetAyah = surahDetail.value?.ayahs[ayahIndex] ?? null
  if (!targetAyah) {
    return
  }
  stopAyahAudio()
  clearPeekTimer()
  isAyahTextVisible.value = isAyahTextPinned.value
  currentAyahIndex.value = ayahIndex
  audioFallbackToRemoteSourceActive.value = false
  audioSourceUrl.value = targetAyah.audioLocalPath ?? targetAyah.audioUrl
}

/* Select One Surah From The Picker And Reload Its Detail. */
function selectSurah(surahNumber: number) {
  if (surahNumber === selectedSurahNumber.value) {
    return
  }
  selectedSurahNumber.value = surahNumber
}

/* Reveal The Ayah Text For Three Seconds, Then Hide It Again. */
function handlePeekRequest() {
  clearPeekTimer()
  isAyahTextVisible.value = true
  peekTimer.value = setTimeout(() => {
    if (!isAyahTextPinned.value) {
      isAyahTextVisible.value = false
    }
    peekTimer.value = null
  }, PEEK_DURATION_MILLISECONDS)
}

/* Pin Or Unpin The Ayah Text So It Stays Visible While Practising. */
function handleAyahTextToggle() {
  isAyahTextPinned.value = !isAyahTextPinned.value
  isAyahTextVisible.value = isAyahTextPinned.value
  if (isAyahTextPinned.value) {
    clearPeekTimer()
  }
}

/* Show The Recording Unavailable Status, Without Requesting Microphone Access. */
function handleMicrophoneRequest() {
  microphoneStatusMessage.value = 'Rekaman suara belum aktif'
}

/* Change The Tikrar Mode And Restart The Repetition Counter. */
function handleTikrarModeChange(modeValue: TikrarMode) {
  selectedTikrarMode.value = modeValue
  if (isPlaying.value) {
    currentRepetition.value = 1
  }
}

/* Change The Playback Speed And Apply It To The Running Audio. */
function handleSpeedChange(speedValue: number) {
  selectedSpeed.value = speedValue
  if (audioElement.value) {
    audioElement.value.playbackRate = speedValue
  }
}

/* Reset The Session When The Surah Detail Loads Or Changes. */
watch(surahDetail, resetTahfizSession, { immediate: true })

/* Stop Audio And Clear The Peek Timer When Leaving The Page. */
onUnmounted(() => {
  stopAyahAudio()
  clearPeekTimer()
})
</script>

<template>
  <div>
    <!-- Hidden Audio Element For Tikrar Ayah Playback. -->
    <audio
      ref="audioElement"
      :src="audioSourceUrl"
      preload="auto"
      class="hidden"
      @ended="handleAudioEnded"
      @error="handleAudioError"
    />

    <!-- Page Heading With The Free Lives Label From The Reference. -->
    <div class="mb-6">
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="text-3xl font-bold">
          Uji Hafalan
        </h1>
        <UBadge color="warning" variant="soft" size="lg">
          Juz Amma Bebas Nyawa
        </UBadge>
      </div>
      <p class="mt-1 text-zinc-500 dark:text-zinc-400">
        Dengarkan ayat berulang dengan Mode Tikrar, lalu setor hafalanmu lewat mikrofon.
      </p>
    </div>

    <!-- Recording Unavailable Notice, Shown Before Anything Else. -->
    <UAlert
      color="info"
      icon="i-lucide-mic-off"
      title="Rekaman suara belum aktif"
      description="Penilaian suara memakai model tartil yang masih disiapkan, jadi tombol mikrofon belum merekam apa pun."
      class="mb-6"
    />

    <!-- Loading State While The Surah List Is Fetched. -->
    <div v-if="isSurahListLoading" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <USkeleton v-for="skeletonIndex in 6" :key="skeletonIndex" class="h-28" />
    </div>

    <!-- Error State When The Surah List Cannot Be Loaded. -->
    <UAlert
      v-else-if="surahListError || !surahList"
      color="error"
      title="Daftar surah gagal dimuat"
      description="Periksa server lalu muat ulang halaman ini."
      class="mb-6"
    />

    <!-- Surah Picker, One Card Per Surah In Juz 30. -->
    <div v-else class="mb-6">
      <h2 class="mb-3 font-display text-lg font-semibold">
        Pilih Surah Juz 30
      </h2>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <UCard
          v-for="surahSummary in surahList"
          :key="surahSummary.surah"
          class="arena-tactile-card cursor-pointer transition"
          :class="surahSummary.surah === selectedSurahNumber ? 'arena-tactile-card-selected' : ''"
          @click="selectSurah(surahSummary.surah)"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                Surah {{ surahSummary.surah }}
              </p>
              <p class="mt-1 text-lg font-bold">
                {{ surahSummary.nameLatin }}
              </p>
              <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {{ surahSummary.ayahCount }} ayat &middot; {{ surahSummary.wordCount }} kata
              </p>
            </div>
            <span class="font-quran text-3xl text-emerald-700 dark:text-emerald-400" dir="rtl">
              {{ surahSummary.nameArabic }}
            </span>
          </div>
          <p v-if="surahSummary.surah === selectedSurahNumber" class="mt-3 inline-flex items-center gap-1 text-sm font-bold text-emerald-700 dark:text-emerald-400">
            <UIcon name="i-lucide-check-circle-2" />
            Surah dipilih
          </p>
        </UCard>
      </div>
    </div>

    <!-- Loading State While The Selected Surah Is Fetched. -->
    <div v-if="isSurahLoading" class="space-y-4">
      <USkeleton class="h-10 w-64" />
      <USkeleton class="h-48" />
    </div>

    <!-- Error State When The Selected Surah Cannot Be Loaded. -->
    <UAlert
      v-else-if="surahError || !surahDetail"
      color="error"
      title="Surah gagal dimuat"
      description="Nomor surah tidak ditemukan."
    />

    <!-- Tahfiz Player For The Selected Surah. -->
    <div v-else class="space-y-4">
      <!-- Mushaf Card With The Current Ayah, Peek, And Tikrar Controls. -->
      <UCard class="arena-tactile-card">
        <div class="arena-board-banner">
          <span>{{ surahDetail.surah }}. {{ surahDetail.nameLatin }}</span>
          <span class="font-quran text-2xl" dir="rtl">
            {{ surahDetail.nameArabic }}
          </span>
        </div>

        <!-- Ayah Progress And Listening Progress. -->
        <div class="mt-4 flex flex-wrap items-center gap-3">
          <UBadge color="neutral" variant="soft" size="lg">
            Ayat {{ (currentAyah?.number ?? 0) }} dari {{ totalAyahCount }}
          </UBadge>
          <UBadge v-if="currentAyah && isAyahListened(currentAyah.number)" color="success" variant="soft" size="lg">
            Sudah didengarkan
          </UBadge>
          <div class="min-w-40 flex-1">
            <UProgress :model-value="listeningProgressPercentage" :max="100" color="success" size="md" aria-label="Progres mendengarkan" />
          </div>
          <span class="text-sm font-bold tabular-nums text-muted">
            {{ listeningProgressPercentage }} persen didengarkan
          </span>
        </div>

        <!-- Basmalah Above The Current Ayah, Except At Taubah. -->
        <p v-if="showBasmalah" class="mt-4 text-center font-quran text-2xl" dir="rtl">
          {{ BASMALAH_TEXT }}
        </p>

        <!-- Current Ayah Arabic Text, Hidden Until Peeked Or Pinned. -->
        <div class="mt-4 rounded-2xl bg-[#fffdf5] p-5 text-center ring-2 ring-inset ring-[#587368] dark:bg-[#182230] dark:ring-[#475569]">
          <template v-if="isAyahTextVisible && currentAyah">
            <p class="font-quran text-3xl leading-loose sm:text-4xl" dir="rtl">
              {{ currentAyah.textUthmani }}
            </p>
            <span class="mt-2 inline-flex min-w-9 items-center justify-center rounded-full border-2 border-emerald-500 bg-[#283548] px-2 py-1 text-base font-bold text-white">
              {{ toArabicIndicNumerals(currentAyah.number) }}
            </span>
          </template>
          <template v-else>
            <UIcon name="i-lucide-eye-off" class="text-4xl text-muted" />
            <p class="mt-2 font-semibold text-muted">
              Ayat disembunyikan untuk latihan hafalan
            </p>
            <p class="mt-1 text-sm text-muted">
              Ketuk Intip 3 Detik untuk melihat ayat sebentar
            </p>
          </template>
        </div>

        <!-- Current Ayah Translation, Always Visible As A Listening Guide. -->
        <p v-if="currentAyah" class="mt-4 text-center text-base font-semibold">
          {{ currentAyah.translationId }}
        </p>

        <!-- Peek And Pin Controls For The Ayah Text. -->
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          <UButton class="arena-tactile-button arena-tactile-button-gold" icon="i-lucide-eye" @click="handlePeekRequest">
            Intip 3 Detik
          </UButton>
          <UButton
            class="arena-tactile-button arena-tactile-button-secondary"
            :icon="isAyahTextPinned ? 'i-lucide-eye-off' : 'i-lucide-eye'"
            @click="handleAyahTextToggle"
          >
            {{ isAyahTextPinned ? 'Sembunyikan Ayat' : 'Tampilkan Ayat' }}
          </UButton>
        </div>

        <!-- Tikrar Mode Selector. -->
        <div class="mt-6">
          <p class="mb-2 font-display text-base font-semibold">
            Mode Tikrar
          </p>
          <div class="flex flex-wrap gap-2">
            <UButton
              v-for="tikrarChoice in tikrarModeChoiceList"
              :key="tikrarChoice.value"
              :class="selectedTikrarMode === tikrarChoice.value ? 'arena-tactile-button arena-tactile-button-emerald' : 'arena-tactile-button arena-tactile-button-secondary'"
              @click="handleTikrarModeChange(tikrarChoice.value)"
            >
              {{ tikrarChoice.label }}
            </UButton>
          </div>
        </div>

        <!-- Playback Speed Selector. -->
        <div class="mt-4">
          <p class="mb-2 font-display text-base font-semibold">
            Kecepatan
          </p>
          <div class="flex flex-wrap gap-2">
            <UButton
              v-for="speedChoice in speedChoiceList"
              :key="speedChoice.value"
              :class="selectedSpeed === speedChoice.value ? 'arena-tactile-button arena-tactile-button-emerald' : 'arena-tactile-button arena-tactile-button-secondary'"
              @click="handleSpeedChange(speedChoice.value)"
            >
              {{ speedChoice.label }}
            </UButton>
          </div>
        </div>

        <!-- Qari Label, The Only Reciter In This App. -->
        <p class="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-muted">
          <UIcon name="i-lucide-audio-lines" class="text-lg" />
          Qari ~ {{ RECITER_NAME }}
        </p>

        <!-- Tikrar Playback Controls. -->
        <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
          <UTooltip text="Ayat sebelumnya">
            <UButton
              class="arena-tactile-button arena-tactile-button-secondary"
              icon="i-lucide-chevron-left"
              aria-label="Ayat sebelumnya"
              :disabled="currentAyahIndex <= 0"
              @click="selectAyah(currentAyahIndex - 1)"
            />
          </UTooltip>
          <UButton
            v-if="!isPlaying"
            class="arena-tactile-button arena-tactile-button-emerald"
            icon="i-lucide-play"
            @click="handlePlayRequest"
          >
            Putar Tikrar
          </UButton>
          <UButton
            v-else
            class="arena-tactile-button arena-tactile-button-emerald"
            icon="i-lucide-pause"
            @click="handlePauseRequest"
          >
            Jeda
          </UButton>
          <UButton class="arena-tactile-button arena-tactile-button-secondary" icon="i-lucide-square" @click="handleStopRequest">
            Berhenti
          </UButton>
          <UTooltip text="Ayat berikutnya">
            <UButton
              class="arena-tactile-button arena-tactile-button-secondary"
              icon="i-lucide-chevron-right"
              aria-label="Ayat berikutnya"
              :disabled="currentAyahIndex >= totalAyahCount - 1"
              @click="selectAyah(currentAyahIndex + 1)"
            />
          </UTooltip>
        </div>
        <p class="mt-3 text-center text-sm font-bold tabular-nums text-muted">
          {{ repetitionStatusLabel }}
          <span v-if="playbackStatusMessage"> ~ {{ playbackStatusMessage }}</span>
        </p>
      </UCard>

      <!-- Microphone Section With The Large Record Button. -->
      <UCard class="arena-tactile-card">
        <div class="py-2 text-center">
          <h2 class="font-display text-xl font-semibold">
            Setor Hafalan
          </h2>
          <p class="mt-1 text-sm text-muted">
            Lafalkan ayat yang sedang dipilih, lalu sistem memeriksa hafalanmu
          </p>
          <div class="mt-5 flex justify-center">
            <UTooltip text="Rekaman suara belum aktif">
              <UButton
                icon="i-lucide-mic"
                size="lg"
                class="tahfiz-microphone-button"
                aria-label="Rekam hafalan"
                @click="handleMicrophoneRequest"
              />
            </UTooltip>
          </div>
          <p v-if="microphoneStatusMessage" class="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-bold text-amber-800 dark:bg-amber-900 dark:text-amber-200">
            <UIcon name="i-lucide-triangle-alert" />
            {{ microphoneStatusMessage }}
          </p>
          <p v-else class="mt-4 text-sm text-muted">
            Ketuk mikrofon untuk mulai merekam
          </p>
        </div>
      </UCard>

      <!-- Surah Completion Card After Every Ayah Was Listened Through. -->
      <UCard v-if="isSurahFullyListened" class="arena-tactile-card">
        <div class="py-4 text-center">
          <UIcon name="i-lucide-badge-check" class="text-5xl text-emerald-500" />
          <h2 class="mt-3 font-display text-2xl font-semibold">
            Surah Selesai Didengarkan
          </h2>
          <p class="mt-2 text-muted">
            Kamu sudah mendengarkan seluruh {{ totalAyahCount }} ayat {{ surahDetail.nameLatin }} dengan Mode Tikrar
          </p>
          <p class="mt-2 text-sm text-muted">
            Hadiah 1 nyawa untuk surah Juz 30 yang selesai dicatat setelah penyimpanan progres tersedia
          </p>
          <div class="mt-5 flex flex-wrap justify-center gap-2">
            <UButton class="arena-tactile-button arena-tactile-button-emerald" icon="i-lucide-rotate-ccw" @click="resetTahfizSession">
              Ulangi Surah
            </UButton>
            <UButton class="arena-tactile-button arena-tactile-button-secondary" icon="i-lucide-home" to="/">
              Kembali ke Hub
            </UButton>
          </div>
        </div>
      </UCard>

      <!-- Ayah List With Listening Marks, Tap To Jump To An Ayah. -->
      <UCard class="arena-tactile-card">
        <h2 class="mb-3 font-display text-lg font-semibold">
          Daftar Ayat
        </h2>
        <div class="space-y-2">
          <button
            v-for="(listAyah, listAyahIndex) in surahDetail.ayahs"
            :key="listAyah.number"
            type="button"
            :class="listAyahIndex === currentAyahIndex ? 'tahfiz-ayah-row tahfiz-ayah-row-active' : 'tahfiz-ayah-row'"
            @click="selectAyah(listAyahIndex)"
          >
            <span class="flex min-w-0 flex-1 items-start gap-3 text-left">
              <span class="mt-1 inline-flex min-w-9 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500 bg-[#283548] px-2 py-1 text-sm font-bold text-white">
                {{ toArabicIndicNumerals(listAyah.number) }}
              </span>
              <span class="min-w-0">
                <span class="block font-quran text-xl leading-relaxed" dir="rtl">{{ listAyah.textUthmani }}</span>
                <span class="mt-1 block text-sm text-muted">{{ listAyah.translationId }}</span>
              </span>
            </span>
            <UIcon
              v-if="isAyahListened(listAyah.number)"
              name="i-lucide-check-circle-2"
              class="shrink-0 text-xl text-emerald-500"
            />
          </button>
        </div>
        <p class="mt-4 text-xs text-muted">
          Audio ~ {{ RECITER_NAME }} ~ Quran.com
        </p>
      </UCard>
    </div>
  </div>
</template>

<style scoped>
/* Large Round Microphone Button, Tactile Emerald With A Thick Bottom Edge. */
.tahfiz-microphone-button {
  width: 96px;
  height: 96px;
  border-radius: 9999px;
  background: var(--reference-emerald);
  color: #ffffff;
  border: 3px solid var(--reference-emerald-dark);
  border-bottom-width: 6px;
  box-shadow: 0 6px 0 rgba(16, 42, 34, 0.15);
  transition: transform 0.1s ease, border-bottom-width 0.1s ease;
}
.tahfiz-microphone-button:active {
  transform: translateY(3px);
  border-bottom-width: 3px;
}

/* Ayah List Row, Full Width Button With A Soft Hover State. */
.tahfiz-ayah-row {
  display: flex;
  width: 100%;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 12px;
  border-radius: 14px;
  border: 2px solid transparent;
  background: transparent;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.tahfiz-ayah-row:hover {
  background: var(--reference-mushaf);
}

/* Active Ayah Row, Emerald Border Marks The Ayah Being Practised. */
.tahfiz-ayah-row-active {
  border-color: var(--reference-emerald);
  background: var(--reference-mushaf);
}
</style>
