<script setup lang="ts">
/* Colour Mode Toggle, Shared Preference With The Painted Theme Transition. */
const { isDarkModeActive, toggleThemePainted } = useThemeTransition()
const { player } = usePlayer()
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
          <span class="inline-flex items-center gap-3 text-sm font-extrabold tabular-nums">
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
          <UButton size="sm"
            class="arena-button-hover"
            :icon="isDarkModeActive ? 'i-lucide-sun' : 'i-lucide-moon'"
            color="neutral"
            variant="ghost"
            aria-label="Ganti tema gelap dan terang"
            @click="toggleThemePainted"
          />
        </div>
      </nav>
    </header>

    <main class="mx-auto max-w-[1040px] px-3 py-6 sm:px-4">
      <slot />
    </main>
  </div>
</template>
