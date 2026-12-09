<script setup lang="ts">
usePageMeta('Iqro', 'Belajar membaca huruf hijaiyah lewat Iqro jilid 1 sampai 6.')
/* Iqro Volume With Its Number And Page Count. */
interface IqroVolume {
  jilid: number
  pageCount: number
}

/* Six Volumes, 181 Pages In Total: Volume One Has 31 Pages, The Rest Have 30 Each. */
const iqroVolumes: IqroVolume[] = [
  { jilid: 1, pageCount: 31 },
  { jilid: 2, pageCount: 30 },
  { jilid: 3, pageCount: 30 },
  { jilid: 4, pageCount: 30 },
  { jilid: 5, pageCount: 30 },
  { jilid: 6, pageCount: 30 }
]

/* Total Page Count Across All Six Volumes. */
const totalPageCount = computed(() => iqroVolumes.reduce((total, iqroVolume) => total + iqroVolume.pageCount, 0))
</script>

<template>
  <div>
    <!-- Iqro Heading. -->
    <div class="mb-6">
      <h1 class="font-display text-3xl font-bold">
        Iqro'
      </h1>
      <p class="mt-1 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
        Belajar membaca Al Quran dari Jilid 1 sampai Jilid 6 ~ {{ totalPageCount }} halaman, gratis.
      </p>
    </div>

    <!-- Honest Note That The Iqro Reading Content Has Not Been Built Yet. -->
    <UAlert
      color="info"
      variant="subtle"
      icon="i-lucide-info"
      title="Konten menyusul"
      description="Struktur dan navigasi Jilid dan halaman sudah siap, tetapi materi baca Iqro belum ada datanya, jadi halaman baca menampilkan status Konten menyusul."
      class="mb-6"
    />

    <!-- One Card Per Volume With Its Page Count. -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <NuxtLink
        v-for="iqroVolume in iqroVolumes"
        :key="iqroVolume.jilid"
        :to="`/iqro/${iqroVolume.jilid}`"
      >
        <UCard class="arena-tactile-card arena-card-hover transition hover:border-emerald-500 hover:shadow-md">
          <div class="flex min-h-32 flex-col justify-between gap-2">
            <span class="flex items-center justify-between gap-2">
              <span class="inline-flex size-6.5 items-center justify-center rounded-full bg-emerald-100 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                {{ iqroVolume.jilid }}
              </span>
              <UIcon name="i-lucide-book-open" class="size-5 text-emerald-700 dark:text-emerald-400" />
            </span>
            <span class="block">
              <span class="font-display block text-base font-bold text-highlighted">Jilid {{ iqroVolume.jilid }}</span>
              <span class="block text-xs font-semibold text-muted">{{ iqroVolume.pageCount }} halaman</span>
            </span>
            <span class="flex items-center justify-between gap-2">
              <UBadge color="success" variant="soft" size="sm">Gratis</UBadge>
              <UIcon name="i-lucide-lock-open" class="size-3.5 text-emerald-700 dark:text-emerald-400" aria-label="Iqro terbuka" />
            </span>
          </div>
        </UCard>
      </NuxtLink>
    </div>
  </div>
</template>
