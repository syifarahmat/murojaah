<script setup lang="ts">
usePageMeta('Koleksi Kartu Hadiah', 'Kumpulkan kartu hadiah dengan menuntaskan surat dan mengumpulkan bintang.')

/* Reward Card Shape From The Server, Collected Only When Its Own Rule Is Met. */
interface RewardCard {
  key: string
  name: string
  requirement: string
  icon: string
  isCollected: boolean
}

const { data: rewardCardList } = await useFetch<RewardCard[]>('/api/cards', { server: false, default: () => [] })
const rewardCards = computed(() => rewardCardList.value ?? [])
const collectedCardCount = computed(() => rewardCards.value.filter((rewardCard) => rewardCard.isCollected).length)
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

    <!-- Notice Shown Only While No Card Is Collected. -->
    <UAlert
      v-if="collectedCardCount === 0"
      color="neutral"
      variant="subtle"
      icon="i-lucide-lock"
      title="Belum Ada Kartu Terkumpul"
      description="Semua kartu masih terkunci. Mainkan satu surah di arena untuk mulai mengumpulkan kartu."
      class="mb-8"
    />

    <!-- Reward Card Grid, Each Card Shows Its Own State. -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <UCard v-for="rewardCard in rewardCards" :key="rewardCard.key" class="arena-tactile-card" :class="rewardCard.isCollected ? 'arena-tactile-card-selected' : 'opacity-90'">
        <div class="flex flex-col items-center gap-3 py-4 text-center">
          <span class="flex size-16 items-center justify-center rounded-full ring-2" :class="rewardCard.isCollected ? 'bg-amber-100 ring-amber-400 dark:bg-amber-900/40' : 'bg-zinc-100 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700'">
            <UIcon :name="rewardCard.icon" class="size-8" :class="rewardCard.isCollected ? 'text-amber-500' : 'text-zinc-400 dark:text-zinc-500'" />
          </span>
          <div>
            <p class="font-display text-lg font-semibold">
              {{ rewardCard.name }}
            </p>
            <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {{ rewardCard.requirement }}
            </p>
          </div>
          <UBadge :color="rewardCard.isCollected ? 'success' : 'neutral'" variant="subtle" :icon="rewardCard.isCollected ? 'i-lucide-check' : 'i-lucide-lock'">
            {{ rewardCard.isCollected ? 'Terkumpul' : 'Terkunci' }}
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
