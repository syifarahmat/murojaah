<script setup lang="ts">
/* Colour Mode Toggle, Shared Preference With The Painted Theme Transition. */
const { isDarkModeActive, toggleThemePainted } = useThemeTransition()
const { player } = usePlayer()
const logOut = useLogOut()

/* Account Menu Groups, Navigation First And Log Out Alone At The Bottom. */
const accountMenuItems = computed(() => [
  [{ label: player.value?.email ?? 'Akun', type: 'label' as const }],
  [
    { label: 'Profil', icon: 'i-lucide-user-round', to: '/profile' },
    { label: 'Marka dan Progres', icon: 'i-lucide-bookmark', to: '/?tab=marka' },
    { label: 'Koleksi Kartu Hadiah', icon: 'i-lucide-layers', to: '/cards' },
    { label: 'Peringkat dan Statistik', icon: 'i-lucide-trophy', to: '/ranking' },
    { label: 'Toko dan Power Up', icon: 'i-lucide-shopping-bag', to: '/shop' },
    { label: 'Riwayat Transaksi', icon: 'i-lucide-receipt', to: '/transactions' },
    { label: 'Pengingat', icon: 'i-lucide-bell', to: '/reminders' },
    { label: 'Uji Hafalan', icon: 'i-lucide-mic', to: '/tahfiz' }
  ],
  [{ label: 'Keluar', icon: 'i-lucide-log-out', color: 'error' as const, onSelect: logOut }]
])
</script>

<template>
  <div class="page-canvas min-h-screen text-[#102a22] dark:text-[#f8fafc]">
    <!-- Top Header With Logo, Player Stats Placeholders, And Theme Toggle. -->
    <header class="site-header-panel mx-auto w-full lg:max-w-[1280px]">
      <!-- Floating Rounded Decor Shapes Behind The Header Content. -->
      <ArenaPanelDecor />
      <nav class="mx-auto flex min-h-14 max-w-[1040px] items-center justify-between gap-2 px-3 py-1.5 sm:min-h-15 sm:gap-3 sm:px-4 sm:py-2">
        <NuxtLink to="/" class="flex items-center gap-2">
          <span class="font-display text-2xl font-semibold text-[#157a4b] dark:text-[#10b981]">Murojaah</span>
        </NuxtLink>

        <div class="flex items-center gap-2 sm:gap-4">
          <!-- Player Stats Come From The Single Player Snapshot Shared With Shop And Arena. -->
          <span class="arena-header-stats text-sm font-extrabold tabular-nums">
            <span class="inline-flex items-center gap-1">
              <UIcon name="i-lucide-flame" class="text-orange-500" />
              {{ player?.streakCount ?? 0 }} hari
            </span>
            <span class="inline-flex items-center gap-1">
              <UIcon name="i-lucide-star" class="text-amber-500" />
              {{ player?.stars ?? 0 }}
            </span>
            <span class="inline-flex items-center gap-1">
              <UIcon name="i-lucide-heart" class="text-rose-500" />
              {{ player?.lives ?? 0 }}
            </span>
          </span>
          <!-- Theme And Account Buttons Share The Arena Header Button Style. -->
          <div class="flex items-center gap-2">
            <UButton
              class="arena-header-button"
              :icon="isDarkModeActive ? 'i-lucide-sun' : 'i-lucide-moon'"
              aria-label="Ganti tema gelap dan terang"
              @click="toggleThemePainted"
            />
            <!-- Account Menu With Navigation Links And Log Out At The Bottom. -->
            <UDropdownMenu :items="accountMenuItems" :content="{ align: 'end' }" :modal="false">
              <UButton
                class="arena-header-button"
                icon="i-lucide-circle-user-round"
                aria-label="Menu akun"
              />
            </UDropdownMenu>
          </div>
        </div>
      </nav>
    </header>

    <main class="mx-auto max-w-[1040px] px-3 py-6 sm:px-4">
      <slot />
    </main>
  </div>
</template>
