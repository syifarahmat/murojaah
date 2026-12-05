<script setup lang="ts">
useHead({ title: 'Koleksi Kartu Hadiah ~ Murojaah' })

/* Reward Card Shape, One Achievement Target Per Card. */
interface RewardCard {
  name: string
  requirement: string
  icon: string
}

/* Six Reward Card Targets, All Locked Until Their Own Requirement Is Met. */
const rewardCards: RewardCard[] = [
  { name: 'Langkah Pertama', requirement: 'Selesaikan satu surah apa pun untuk pertama kali.', icon: 'i-lucide-footprints' },
  { name: 'Hafalan Tanpa Salah', requirement: 'Selesaikan satu sesi tanpa satu pun ketukan salah.', icon: 'i-lucide-badge-check' },
  { name: 'Tuntas Surah Al-Ikhlas', requirement: 'Tuntaskan Surah Al-Ikhlas sampai selesai.', icon: 'i-lucide-book-open' },
  { name: 'Tuntas Surah Al-Falaq', requirement: 'Tuntaskan Surah Al-Falaq sampai selesai.', icon: 'i-lucide-book-open' },
  { name: 'Tuntas Surah An-Nas', requirement: 'Tuntaskan Surah An-Nas sampai selesai.', icon: 'i-lucide-book-open' },
  { name: 'Bintang 5', requirement: 'Kumpulkan 5 bintang dari sesi arena.', icon: 'i-lucide-star' }
]

/* Honest Collection Count, No Saved Progress Exists Yet. */
const collectedCardCount = 0
</script>

<template>
  <div>
    <!-- Reward Cards Heading. -->
    <div class="mb-6">
      <h1 class="font-display text-3xl font-semibold">
        Koleksi Kartu Hadiah
      </h1>
      <p class="mt-1 text-zinc-500 dark:text-zinc-400">
        Kartu terbuka otomatis setelah capaian nyata di arena. {{ collectedCardCount }} dari {{ rewardCards.length }} kartu terkumpul.
      </p>
    </div>

    <!-- Honest Notice That No Progress Is Saved Yet. -->
    <UAlert
      color="neutral"
      variant="subtle"
      icon="i-lucide-lock"
      title="Belum Ada Kartu Terkumpul"
      description="Belum ada progres tersimpan, jadi semua kartu masih terkunci. Mainkan satu surah di arena untuk mulai mengumpulkan kartu."
      class="mb-8"
    />

    <!-- Reward Card Grid, Every Card Locked. -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <UCard v-for="rewardCard in rewardCards" :key="rewardCard.name" class="arena-tactile-card opacity-90">
        <div class="flex flex-col items-center gap-3 py-4 text-center">
          <span class="flex size-16 items-center justify-center rounded-full bg-zinc-100 ring-2 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700">
            <UIcon :name="rewardCard.icon" class="size-8 text-zinc-400 dark:text-zinc-500" />
          </span>
          <div>
            <p class="font-display text-lg font-semibold">
              {{ rewardCard.name }}
            </p>
            <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {{ rewardCard.requirement }}
            </p>
          </div>
          <UBadge color="neutral" variant="subtle" icon="i-lucide-lock">
            Terkunci
          </UBadge>
        </div>
      </UCard>
    </div>

    <!-- Call To Action Back To The Arena. -->
    <div class="mt-8 flex justify-center">
      <UButton class="arena-tactile-button arena-tactile-button-emerald" icon="i-lucide-play" to="/">
        Mulai Murojaah
      </UButton>
    </div>
  </div>
</template>
