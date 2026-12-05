<script setup lang="ts">
import { DEVELOPMENT_UNLOCK_ALL } from '~/utils/developmentunlock'

/* Surah Metadata Shape Returned By The All Surahs List Endpoint. */
interface SurahMetadata {
  number: number
  nameArabic: string
  nameLatin: string
  meaningId: string
  ayahCount: number
  revelationPlace: string
  juz: number
}

/* Game Mode Values Accepted By The Arena Route Query. */
type GameMode = 'arrangeayah' | 'arrangemeaning'

/* Hub Tab Values Synced With The Tab Query Parameter. */
type HubTab = 'surat' | 'juz' | 'iqro' | 'marka'

/* Level Choice Shape, With The Reference Level Names. */
interface LevelChoice {
  level: number
  name: string
  description: string
}

/* Iqro Volume Shape, Six Volumes Holding 181 Pages In Total. */
interface IqroVolume {
  volume: number
  pageCount: number
}

/* Free Content Is Al Fatihah Plus Every Surah In Juz 30. */
const FREE_SURAH_NUMBER = 1
const JUZ_THIRTY_FIRST_SURAH = 78
const TOTAL_SURAH_COUNT = 114

/* Level Choices, Named After The Reference Level Names. */
const levelChoiceList: LevelChoice[] = [
  { level: 1, name: 'Bayangan Tipis', description: 'Kata bayangan terlihat sebagai petunjuk' },
  { level: 2, name: 'Tanpa Bayangan', description: 'Kotak kosong, terjemahan masih terlihat' },
  { level: 3, name: 'Buta Hafalan', description: 'Terjemahan disembunyikan' }
]

/* Iqro Volumes, Volume One Holds 31 Pages And Volumes Two To Six Hold 30 Each. */
const iqroVolumeList: IqroVolume[] = [
  { volume: 1, pageCount: 31 },
  { volume: 2, pageCount: 30 },
  { volume: 3, pageCount: 30 },
  { volume: 4, pageCount: 30 },
  { volume: 5, pageCount: 30 },
  { volume: 6, pageCount: 30 }
]

/* Fetch The 114 Surah Metadata Entries From The Server Endpoint. */
const { data: surahMetadataList, pending: isSurahListLoading, error: surahListError } = await useFetch<SurahMetadata[]>('/api/quran/surahs')

/* Active Tab Comes From The Tab Query Parameter, Defaulting To Surat. */
const route = useRoute()
const router = useRouter()
const hubTabList: { value: HubTab, label: string }[] = [
  { value: 'surat', label: 'Surat' },
  { value: 'juz', label: 'Juz' },
  { value: 'iqro', label: 'Iqro\'' },
  { value: 'marka', label: 'Marka & Progres' }
]
const activeHubTab = computed<HubTab>(() => {
  const requestedTab = route.query.tab
  const matchedTab = hubTabList.find((hubTab) => hubTab.value === requestedTab)
  return matchedTab?.value ?? 'surat'
})

/* Switch Tab By Replacing Only The Tab Query Parameter. */
function switchHubTab(targetTab: HubTab) {
  router.replace({ query: { ...route.query, tab: targetTab } })
}

/* Search Matches Latin Name, Arabic Name, Meaning, Or Surah Number. */
const surahSearchKeyword = ref('')
function normalizeSearchText(searchText: string) {
  return searchText.toLowerCase().replace(/[\s\-'’]+/g, '')
}
const filteredSurahList = computed(() => {
  const normalizedKeyword = normalizeSearchText(surahSearchKeyword.value)
  if (!normalizedKeyword) {
    return surahMetadataList.value ?? []
  }
  return (surahMetadataList.value ?? []).filter((surahMetadata) => {
    const searchableText = normalizeSearchText(`${surahMetadata.nameLatin} ${surahMetadata.nameArabic} ${surahMetadata.meaningId} ${surahMetadata.number}`)
    return searchableText.includes(normalizedKeyword)
  })
})

/* Every Surah Is Free While The Development Unlock Flag Is On, Otherwise Only Al Fatihah And Juz 30. */
function isSurahFree(surahNumber: number) {
  return DEVELOPMENT_UNLOCK_ALL || surahNumber === FREE_SURAH_NUMBER || surahNumber >= JUZ_THIRTY_FIRST_SURAH
}

/* Game Setup Dialog State For The Selected Surah. */
const isGameSetupOpen = ref(false)
const selectedSurah = ref<SurahMetadata | null>(null)
const selectedGameMode = ref<GameMode>('arrangeayah')
const selectedLevel = ref(1)
function openGameSetup(surahMetadata: SurahMetadata) {
  selectedSurah.value = surahMetadata
  selectedGameMode.value = 'arrangeayah'
  selectedLevel.value = 1
  isGameSetupOpen.value = true
}

/* Play Link Follows The Arena Route Contract For Each Mode. */
const playLink = computed(() => {
  const surahNumber = selectedSurah.value?.number ?? TOTAL_SURAH_COUNT
  if (selectedGameMode.value === 'arrangemeaning') {
    return `/play/arrangemeaning/?surah=${surahNumber}&level=${selectedLevel.value}`
  }
  return `/play/?surah=${surahNumber}&sub_session=1&mode=arrangeayah&level=${selectedLevel.value}`
})

/* Unlock Upsell Dialog State For Locked Surahs And Locked Juz. */
const isUpsellOpen = ref(false)
function openUpsellDialog() {
  isUpsellOpen.value = true
}
</script>

<template>
  <div>
    <!-- Hero Heading With The Free Account Note And The Unlock Button. -->
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-3xl font-bold">
          Selamat Belajar
        </h1>
        <p v-if="DEVELOPMENT_UNLOCK_ALL" class="mt-1 text-sm font-semibold text-muted">
          Mode pengembangan: semua 114 surat dan 30 juz terbuka.
        </p>
        <p v-else class="mt-1 text-sm font-semibold text-muted">
          Akun Gratis: Surat Al-Fatihah dan Juz 30 terbuka. Beli sekali untuk buka 114 surat selamanya.
        </p>
      </div>
      <button v-if="!DEVELOPMENT_UNLOCK_ALL" type="button" class="arena-tactile-button arena-tactile-button-gold" @click="openUpsellDialog">
        Buka 30 Juz
      </button>
    </div>

    <!-- Tahfiz Banner, Voice Based Hafalan Test Separate From The Game. -->
    <NuxtLink to="/tahfiz/" class="arena-tactile-card mb-4 flex items-center justify-between gap-3 p-4">
      <div>
        <p class="font-display text-base font-bold text-primary">
          Uji Hafalan ~ Rekam Suara dan Tikrar
        </p>
        <p class="mt-0.5 text-sm font-semibold text-muted">
          Setor hafalan per ayat lewat mikrofon, terpisah dari Quran Play
        </p>
      </div>
      <span class="arena-tactile-button arena-tactile-button-emerald shrink-0 !min-h-10 px-3.5 py-1.5 text-sm">Buka</span>
    </NuxtLink>

    <!-- Hub Tabs, Synced With The Tab Query Parameter. -->
    <div class="mb-4 flex gap-1 rounded-full bg-elevated p-1 ring-1 ring-inset ring-accented" role="tablist" aria-label="Tab Hub">
      <UButton size="sm"
        v-for="hubTab in hubTabList"
        :key="hubTab.value"
        :color="activeHubTab === hubTab.value ? 'primary' : 'neutral'"
        :variant="activeHubTab === hubTab.value ? 'solid' : 'ghost'"
        class="flex-1 rounded-full font-display"
        role="tab"
        :aria-selected="activeHubTab === hubTab.value"
        @click="switchHubTab(hubTab.value)"
      >
        {{ hubTab.label }}
      </UButton>
    </div>

    <!-- Surat Tab, Resume Strip, Search, And The 114 Surah Grid. -->
    <div v-if="activeHubTab === 'surat'">
      <!-- Resume Strip, First Hafalan Starts With An Nas. -->
      <div class="mb-3 flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-600/40 bg-emerald-50 p-3.5 dark:border-emerald-500/40 dark:bg-emerald-950/50">
        <div class="min-w-0">
          <p class="text-xs font-extrabold">
            Mulai hafalan pertama
          </p>
          <p class="font-display mt-0.5 truncate text-base font-bold">
            Surat 114 · An-Nas
          </p>
        </div>
        <UButton to="/play/?surah=114&sub_session=1&mode=arrangeayah&level=1" class="arena-tactile-button arena-tactile-button-emerald" trailing-icon="i-lucide-chevron-right">
          Mulai
        </UButton>
      </div>

      <!-- Surah Search By Latin Name, Arabic Name, Meaning, Or Number. -->
      <UInput
        v-model="surahSearchKeyword"
        icon="i-lucide-search"
        size="lg"
        placeholder="Cari surat An-Nas, Al-Mulk, Yasin, nomor surat..."
        aria-label="Cari dari 114 Surat Al-Quran"
        class="arena-tactile-input mb-3 w-full"
      />

      <!-- Loading State While The Surah List Is Fetched. -->
      <div v-if="isSurahListLoading" class="grid grid-cols-2 gap-2.5 min-[600px]:grid-cols-3 min-[600px]:gap-3 min-[900px]:grid-cols-4 min-[900px]:gap-3.5">
        <USkeleton v-for="skeletonIndex in 8" :key="skeletonIndex" class="h-32 rounded-2xl" />
      </div>

      <!-- Error State When The Surah List Cannot Be Loaded. -->
      <UAlert
        v-else-if="surahListError"
        color="error"
        title="Daftar surah gagal dimuat"
        description="Periksa server lalu muat ulang halaman ini."
      />

      <!-- Empty Search Result, Honest And Without Invented Content. -->
      <UAlert
        v-else-if="filteredSurahList.length === 0"
        color="neutral"
        title="Tidak ada surah yang cocok"
        description="Coba kata kunci lain, misalnya nama latin, nama Arab, arti, atau nomor surah."
      />

      <!-- Surah Cards, One Card Per Surah, Locked Surahs Show A Lock. -->
      <div v-else class="grid grid-cols-2 gap-2.5 min-[600px]:grid-cols-3 min-[600px]:gap-3 min-[900px]:grid-cols-4 min-[900px]:gap-3.5">
        <button
          v-for="surahMetadata in filteredSurahList"
          :key="surahMetadata.number"
          type="button"
          class="arena-tactile-card flex min-h-32 flex-col justify-between p-3 text-left transition hover:border-emerald-600"
          :class="isSurahFree(surahMetadata.number) ? '' : 'bg-muted text-muted'"
          @click="isSurahFree(surahMetadata.number) ? openGameSetup(surahMetadata) : openUpsellDialog()"
        >
          <span class="flex items-center justify-between gap-2">
            <span class="inline-flex size-6.5 items-center justify-center rounded-full text-xs font-extrabold" :class="isSurahFree(surahMetadata.number) ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' : 'border border-accented bg-elevated text-muted'">
              {{ surahMetadata.number }}
            </span>
            <span v-if="isSurahFree(surahMetadata.number)" class="font-quran text-xl text-emerald-700 dark:text-emerald-400" dir="rtl" lang="ar">
              {{ surahMetadata.nameArabic }}
            </span>
            <UIcon v-else name="i-lucide-lock" class="size-4 text-muted" />
          </span>
          <span class="block">
            <span class="font-display block text-base font-bold text-highlighted">{{ surahMetadata.nameLatin }}</span>
            <span class="block text-xs font-semibold text-muted">{{ surahMetadata.meaningId }}</span>
          </span>
          <span v-if="isSurahFree(surahMetadata.number)" class="flex items-center justify-between gap-2 text-xs font-bold text-muted">
            <span>Juz {{ surahMetadata.juz }} · {{ surahMetadata.ayahCount }} ayat</span>
            <span class="inline-flex gap-0.5" aria-label="Belum ada bintang">
              <UIcon v-for="starIndex in 3" :key="starIndex" name="i-lucide-star" class="size-3.5 text-muted" />
            </span>
          </span>
          <span v-else class="flex items-center justify-between gap-2 text-xs font-bold text-muted">
            <span>Juz {{ surahMetadata.juz }}</span>
            <span>{{ surahMetadata.ayahCount }} ayat</span>
          </span>
        </button>
      </div>
    </div>

    <!-- Juz Tab, Thirty Juz Cards, Only Juz 30 Is Playable. -->
    <div v-else-if="activeHubTab === 'juz'">
      <p v-if="DEVELOPMENT_UNLOCK_ALL" class="mb-3 text-sm font-semibold text-muted">
        Semua 30 juz terbuka dimainkan di mode pengembangan.
      </p>
      <p v-else class="mb-3 text-sm font-semibold text-muted">
        Juz 30 gratis dimainkan. Juz 1 sampai 29 dibuka dengan paket Buka Seluruh 30 Juz.
      </p>
      <JuzCardGrid />
    </div>

    <!-- Iqro Tab, Six Volumes Holding 181 Pages In Total, All Free. -->
    <div v-else-if="activeHubTab === 'iqro'">
      <p class="mb-3 text-sm font-semibold text-muted">
        Iqro 1 sampai 6 ~ 181 halaman ~ Gratis untuk semua.
      </p>
      <div class="grid grid-cols-2 gap-2.5 min-[600px]:grid-cols-3 min-[600px]:gap-3 min-[900px]:grid-cols-4 min-[900px]:gap-3.5">
        <NuxtLink
          v-for="iqroVolume in iqroVolumeList"
          :key="iqroVolume.volume"
          :to="`/iqro/?jilid=${iqroVolume.volume}`"
          class="arena-tactile-card flex min-h-32 flex-col justify-between p-3 transition hover:border-emerald-600"
        >
          <span class="flex items-center justify-between gap-2">
            <span class="inline-flex size-6.5 items-center justify-center rounded-full bg-emerald-100 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              {{ iqroVolume.volume }}
            </span>
            <UIcon name="i-lucide-book-open" class="size-5 text-emerald-700 dark:text-emerald-400" />
          </span>
          <span class="block">
            <span class="font-display block text-base font-bold text-highlighted">Iqro {{ iqroVolume.volume }}</span>
            <span class="block text-xs font-semibold text-muted">{{ iqroVolume.pageCount }} halaman</span>
          </span>
          <span>
            <UBadge color="success" variant="soft" size="sm">Gratis</UBadge>
          </span>
        </NuxtLink>
      </div>
    </div>

    <!-- Marka And Progress Tab, Honest Empty State, No Invented Progress. -->
    <div v-else-if="activeHubTab === 'marka'">
      <div class="arena-tactile-card p-6 text-center">
        <UIcon name="i-lucide-bookmark" class="mx-auto size-10 text-muted" />
        <p class="font-display mt-3 text-xl font-bold">
          Belum ada progres
        </p>
        <p class="mx-auto mt-1 max-w-md text-sm font-semibold text-muted">
          Mainkan surah pertama untuk melihat bintang, marka, dan progres di sini.
        </p>
        <div class="mx-auto mt-5 grid max-w-md grid-cols-3 gap-3">
          <div class="rounded-2xl bg-elevated p-3 ring-1 ring-inset ring-accented">
            <p class="font-display text-2xl font-bold tabular-nums">
              0
            </p>
            <p class="mt-0.5 text-xs font-bold text-muted">
              Bintang
            </p>
          </div>
          <div class="rounded-2xl bg-elevated p-3 ring-1 ring-inset ring-accented">
            <p class="font-display text-2xl font-bold tabular-nums">
              0
            </p>
            <p class="mt-0.5 text-xs font-bold text-muted">
              Surah Tuntas
            </p>
          </div>
          <div class="rounded-2xl bg-elevated p-3 ring-1 ring-inset ring-accented">
            <p class="font-display text-2xl font-bold tabular-nums">
              0
            </p>
            <p class="mt-0.5 text-xs font-bold text-muted">
              Hari Istiqomah
            </p>
          </div>
        </div>
        <UButton class="arena-tactile-button arena-tactile-button-emerald mt-5" @click="switchHubTab('surat')">
          Mulai Murojaah
        </UButton>
      </div>
    </div>

    <!-- Game Setup Dialog, Mode And Level Choice Before Playing. -->
    <UModal v-model:open="isGameSetupOpen" :title="selectedSurah ? selectedSurah.nameLatin : 'Pilih Permainan'">
      <template #body>
        <div v-if="selectedSurah" class="space-y-5">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-sm font-semibold text-muted">
                Juz {{ selectedSurah.juz }} · {{ selectedSurah.ayahCount }} ayat · {{ selectedSurah.meaningId }}
              </p>
            </div>
            <span class="font-quran text-3xl text-emerald-700 dark:text-emerald-400" dir="rtl" lang="ar">
              {{ selectedSurah.nameArabic }}
            </span>
          </div>
          <div>
            <p class="mb-2 text-sm font-extrabold">
              Mode Permainan
            </p>
            <div class="grid grid-cols-2 gap-2">
              <UButton :class="selectedGameMode === 'arrangeayah' ? 'arena-tactile-button arena-tactile-button-emerald w-full' : 'arena-tactile-button arena-tactile-button-secondary w-full'" @click="selectedGameMode = 'arrangeayah'">
                Susun Ayat
              </UButton>
              <UButton :class="selectedGameMode === 'arrangemeaning' ? 'arena-tactile-button arena-tactile-button-emerald w-full' : 'arena-tactile-button arena-tactile-button-secondary w-full'" @click="selectedGameMode = 'arrangemeaning'">
                Susun Arti
              </UButton>
            </div>
          </div>
          <div>
            <p class="mb-2 text-sm font-extrabold">
              Level
            </p>
            <div class="grid grid-cols-3 gap-2">
              <UButton
                v-for="levelChoice in levelChoiceList"
                :key="levelChoice.level"
                :class="selectedLevel === levelChoice.level ? 'arena-tactile-button arena-tactile-button-gold w-full' : 'arena-tactile-button arena-tactile-button-secondary w-full'"
                @click="selectedLevel = levelChoice.level"
              >
                <span class="flex flex-col items-center leading-tight">
                  <span class="font-display font-bold">Level {{ levelChoice.level }}</span>
                  <span class="text-xs font-semibold">{{ levelChoice.name }}</span>
                </span>
              </UButton>
            </div>
            <p class="mt-2 text-xs font-semibold text-muted">
              {{ levelChoiceList.find((levelChoice) => levelChoice.level === selectedLevel)?.description }}
            </p>
          </div>
        </div>
      </template>
      <template #footer>
        <UButton class="arena-tactile-button arena-tactile-button-secondary" @click="isGameSetupOpen = false">
          Batal
        </UButton>
        <UButton :to="playLink" class="arena-tactile-button arena-tactile-button-emerald" trailing-icon="i-lucide-play">
          Mulai
        </UButton>
      </template>
    </UModal>

    <!-- Unlock Upsell Dialog, Shared With The Juz List Page. -->
    <JuzUpsellModal v-model="isUpsellOpen" />
  </div>
</template>
