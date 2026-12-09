<script setup lang="ts">
usePageMeta('Iqro Jilid', 'Belajar membaca huruf hijaiyah lewat Iqro jilid 1 sampai 6.')
/* Page Counts Per Volume: Volume One Has 31 Pages, Volumes Two To Six Have 30 Each. */
const pageCountByVolume: Record<number, number> = {
  1: 31,
  2: 30,
  3: 30,
  4: 30,
  5: 30,
  6: 30
}

const route = useRoute()

/* Volume Number Taken From The Route Path. */
const volumeNumber = computed(() => Number(route.params.jilid))

/* Page Count For The Current Volume, Zero When The Volume Does Not Exist. */
const pageCount = computed(() => pageCountByVolume[volumeNumber.value] ?? 0)

/* Current Volume Exists Only When Its Page Count Is Known. */
const volumeExists = computed(() => pageCount.value > 0)

/* Page Numbers For The Current Volume. */
const pageNumbers = computed(() => Array.from({ length: pageCount.value }, (_unused, index) => index + 1))

/* Selected Reading Page Taken From The Query String, Zero When None Is Selected. */
const selectedPage = computed(() => {
  const requestedPage = Number(route.query.halaman ?? 0)
  if (Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= pageCount.value) {
    return requestedPage
  }
  return 0
})

/* Previous And Next Page Numbers For The Reader Navigation. */
const previousPage = computed(() => selectedPage.value > 1 ? selectedPage.value - 1 : 0)
const nextPage = computed(() => selectedPage.value > 0 && selectedPage.value < pageCount.value ? selectedPage.value + 1 : 0)
</script>

<template>
  <div>
    <!-- Error State For An Unknown Volume Number. -->
    <div v-if="!volumeExists">
      <UAlert
        color="error"
        title="Jilid tidak ditemukan"
        description="Iqro hanya punya Jilid 1 sampai Jilid 6."
        class="mb-6"
      />
      <UButton to="/iqro" icon="i-lucide-arrow-left" class="arena-tactile-button arena-tactile-button-secondary">
        Kembali ke Daftar Jilid
      </UButton>
    </div>

    <div v-else>
      <!-- Volume Heading. -->
      <div class="mb-6">
        <NuxtLink to="/iqro" class="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 dark:text-emerald-400">
          <UIcon name="i-lucide-arrow-left" />
          Semua Jilid
        </NuxtLink>
        <h1 class="mt-2 font-display text-3xl font-bold">
          Iqro Jilid {{ volumeNumber }}
        </h1>
        <p class="mt-1 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
          {{ pageCount }} halaman ~ pilih halaman untuk dibuka.
        </p>
      </div>

      <!-- Reading Panel Shown When A Page Is Selected. -->
      <UCard v-if="selectedPage > 0" class="arena-tactile-card mb-6">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="font-display text-xl font-bold">
              Jilid {{ volumeNumber }} ~ Halaman {{ selectedPage }}
            </h2>
            <p class="mt-1 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
              Halaman {{ selectedPage }} dari {{ pageCount }}
            </p>
          </div>
          <NuxtLink :to="`/iqro/${volumeNumber}`" class="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 dark:text-emerald-400">
            <UIcon name="i-lucide-x" />
            Tutup
          </NuxtLink>
        </div>

        <!-- Honest Empty State: No Iqro Reading Content Exists Yet. -->
        <UAlert
          color="info"
          variant="subtle"
          icon="i-lucide-info"
          title="Konten menyusul"
          description="Materi baca Iqro untuk halaman ini belum ada datanya, jadi belum bisa ditampilkan. Materi tidak dikarang dan tidak disalin dari mana pun."
          class="mt-4"
        />

        <!-- Page Navigation And A Disabled Mark Complete Button With Its Reason. -->
        <div class="mt-5 flex flex-wrap items-center gap-3">
          <UButton
            v-if="previousPage > 0"
            :to="`/iqro/${volumeNumber}?halaman=${previousPage}`"
            icon="i-lucide-arrow-left"
            class="arena-tactile-button arena-tactile-button-secondary"
          >
            Halaman {{ previousPage }}
          </UButton>
          <UTooltip text="Tersedia setelah konten Iqro tersedia">
            <UButton icon="i-lucide-check" class="arena-tactile-button arena-tactile-button-secondary" disabled>
              Tandai Selesai
            </UButton>
          </UTooltip>
          <UButton
            v-if="nextPage > 0"
            :to="`/iqro/${volumeNumber}?halaman=${nextPage}`"
            icon="i-lucide-arrow-right"
            class="arena-tactile-button arena-tactile-button-secondary"
          >
            Halaman {{ nextPage }}
          </UButton>
        </div>
      </UCard>

      <!-- Page List, One Card Per Page. -->
      <div class="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
        <NuxtLink
          v-for="pageNumber in pageNumbers"
          :key="pageNumber"
          :to="`/iqro/${volumeNumber}?halaman=${pageNumber}`"
        >
          <UCard
            class="arena-tactile-card arena-card-hover text-center transition hover:border-emerald-500 hover:shadow-md"
            :class="selectedPage === pageNumber ? 'border-emerald-600 ring-2 ring-emerald-500' : ''"
          >
            <p class="text-xs font-bold text-zinc-500 dark:text-zinc-400">
              Halaman
            </p>
            <p class="font-display text-2xl font-bold tabular-nums">
              {{ pageNumber }}
            </p>
          </UCard>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
