<script setup lang="ts">
usePageMeta('Peringkat dan Statistik', 'Lihat skor, akurasi, combo, dan istiqomah belajarmu.')

/* Ranking Payload From The Server, Aggregated From Saved Sessions Only. */
interface RankingPayload {
  totalScore: number
  accuracyPercentage: number
  completedSurahCount: number
  maximumCombo: number
  streakCount: number
  calendar: { date: string, isToday: boolean, isActive: boolean }[]
}

/* Saved Session Row Recorded With The Surah Played At That Time. */
interface SessionRow {
  id: string
  surahNameLatin: string
  mode: string
  level: number
  score: number
  maximumCombo: number
  wordCount: number
  starsEarned: number
  isCompleted: boolean
  createdAt: string
}

const { data: ranking } = await useFetch<RankingPayload>('/api/ranking', { server: false })
const { data: sessionList } = await useFetch<SessionRow[]>('/api/sessions', { server: false, default: () => [] })

const personalStatistics = computed(() => [
  { label: 'Total Skor', value: String(ranking.value?.totalScore ?? 0), icon: 'i-lucide-trophy', iconClass: 'text-amber-500' },
  { label: 'Akurasi', value: `${ranking.value?.accuracyPercentage ?? 0}%`, icon: 'i-lucide-target', iconClass: 'text-emerald-600 dark:text-emerald-400' },
  { label: 'Surah Tuntas', value: String(ranking.value?.completedSurahCount ?? 0), icon: 'i-lucide-book-open', iconClass: 'text-sky-500' },
  { label: 'Combo Tertinggi', value: String(ranking.value?.maximumCombo ?? 0), icon: 'i-lucide-zap', iconClass: 'text-orange-500' }
])
const streakDayCount = computed(() => ranking.value?.streakCount ?? 0)

/* Seven Day Calendar Labels Built From The Server Dates In The Player Time Zone. */
const weekdayFormatter = new Intl.DateTimeFormat('id-ID', { weekday: 'short', timeZone: 'Asia/Jakarta' })
const calendarDays = computed(() => (ranking.value?.calendar ?? []).map((calendarDay) => {
  const calendarDate = new Date(`${calendarDay.date}T12:00:00+07:00`)
  return { weekday: weekdayFormatter.format(calendarDate), dateNumber: Number(calendarDay.date.slice(8)), isToday: calendarDay.isToday, isActive: calendarDay.isActive }
}))

const modeLabelByMode: Record<string, string> = { arrangeayah: 'Susun Ayat', arrangemeaning: 'Susun Arti' }
const sessionHistoryColumns = [
  { accessorKey: 'createdAt', header: 'Tanggal' },
  { accessorKey: 'surahNameLatin', header: 'Nama Surah' },
  { accessorKey: 'mode', header: 'Mode' },
  { accessorKey: 'score', header: 'Skor' },
  { accessorKey: 'maximumCombo', header: 'Combo' },
  { accessorKey: 'wordCount', header: 'Jumlah Kata' },
  { accessorKey: 'result', header: 'Hasil' }
]
const sessionRows = computed(() => (sessionList.value ?? []).map((session) => ({
  ...session,
  createdAt: new Date(session.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }),
  mode: `${modeLabelByMode[session.mode] ?? session.mode} Level ${session.level}`,
  maximumCombo: `x${session.maximumCombo}`,
  result: session.isCompleted ? `${session.starsEarned} bintang` : 'Nyawa habis'
})))
</script>

<template>
  <div>
    <!-- Ranking Heading. -->
    <div class="mb-6">
      <h1 class="font-display text-3xl font-semibold">
        Peringkat dan Statistik
      </h1>
      <p class="mt-1 text-zinc-500 dark:text-zinc-400">
        Statistik pribadi dari sesi murojaah kamu.
      </p>
    </div>

    <!-- Personal Statistics From Saved Sessions. -->
    <div class="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <UCard v-for="personalStatistic in personalStatistics" :key="personalStatistic.label" class="arena-tactile-card">
        <div class="flex items-center gap-3">
          <span class="flex size-11 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
            <UIcon :name="personalStatistic.icon" :class="`size-6 ${personalStatistic.iconClass}`" />
          </span>
          <div>
            <p class="text-sm text-zinc-500 dark:text-zinc-400">
              {{ personalStatistic.label }}
            </p>
            <p class="text-2xl font-bold tabular-nums">
              {{ personalStatistic.value }}
            </p>
          </div>
        </div>
      </UCard>
    </div>

    <!-- Streak With Seven Day Calendar. -->
    <h2 class="mb-4 font-display text-xl font-semibold">
      Istiqomah
    </h2>
    <UCard class="arena-tactile-card mb-8">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <span class="flex size-11 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/40">
            <UIcon name="i-lucide-flame" class="size-6 text-orange-500" />
          </span>
          <div>
            <p class="text-sm text-zinc-500 dark:text-zinc-400">
              Streak Saat Ini
            </p>
            <p class="text-2xl font-bold tabular-nums">
              {{ streakDayCount }} hari
            </p>
          </div>
        </div>
        <p class="max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          Mainkan satu sesi setiap hari untuk menjaga streak tetap menyala.
        </p>
      </div>
      <div class="mt-6 grid grid-cols-7 gap-2">
        <div
          v-for="calendarDay in calendarDays"
          :key="calendarDay.dateNumber"
          class="flex flex-col items-center gap-1 rounded-lg border border-zinc-200 px-1 py-3 dark:border-zinc-700"
          :class="calendarDay.isToday ? 'ring-2 ring-emerald-500' : ''"
        >
          <span class="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {{ calendarDay.weekday }}
          </span>
          <span class="text-lg font-bold tabular-nums">
            {{ calendarDay.dateNumber }}
          </span>
          <UIcon
            :name="calendarDay.isActive ? 'i-lucide-flame' : 'i-lucide-circle'"
            :class="calendarDay.isActive ? 'text-orange-500' : 'text-zinc-300 dark:text-zinc-600'"
          />
          <span v-if="calendarDay.isToday" class="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Hari Ini
          </span>
        </div>
      </div>
    </UCard>

    <!-- Session History From Saved Sessions. -->
    <h2 class="mb-4 font-display text-xl font-semibold">
      Riwayat Sesi
    </h2>
    <UCard class="arena-tactile-card">
      <UTable :data="sessionRows" :columns="sessionHistoryColumns">
        <template #empty>
          <UEmpty
            icon="i-lucide-history"
            title="Belum Ada Sesi"
            description="Mainkan satu surah di arena dan riwayat sesi akan tampil di sini dengan surah dan skor yang benar."
          >
            <template #actions>
              <UButton class="arena-tactile-button arena-tactile-button-emerald" icon="i-lucide-play" to="/">
                Mulai Murojaah
              </UButton>
            </template>
          </UEmpty>
        </template>
      </UTable>
    </UCard>
  </div>
</template>
