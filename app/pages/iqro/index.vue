<script setup lang="ts">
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
        <UCard class="arena-tactile-card transition hover:border-emerald-500 hover:shadow-md">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-display text-lg font-bold">
                Jilid {{ iqroVolume.jilid }}
              </p>
              <p class="mt-1 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                {{ iqroVolume.pageCount }} halaman
              </p>
            </div>
            <UBadge color="success" variant="subtle">
              Gratis
            </UBadge>
          </div>
          <div class="mt-4 flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-400">
            <UIcon name="i-lucide-book-open" />
            Buka Jilid {{ iqroVolume.jilid }}
          </div>
        </UCard>
      </NuxtLink>
    </div>
  </div>
</template>
